// Trophée 3D qui tourne dans les écrans (Coupe TCHIN-TCHIN, Coupe du Monde de Maracana), rendu avec PlayCanvas.
// Un seul canevas et une seule scène servent à tous les écrans : le canevas passe d'un écran à l'autre,
// et le rendu s'arrête dès que l'écran n'est plus visible. L'image fixe reste en place tant que le modèle
// se charge, et si le navigateur ne peut pas ouvrir un second contexte WebGL.
//
// ATTENTION : PlayCanvas garde « l'application en cours » dans une variable globale, que le moteur utilise
// pour toute entité créée sans application précisée. Elle est réécrite à la création de chaque application
// ET au début de chaque image de sa boucle (AppBase.tick). Une seconde application qui tournerait ferait donc
// rattacher à sa scène les entités créées par le jeu. Cette scène est par conséquent :
//   - préparée AVANT l'application du jeu (voir scene.ts), qui reprend ainsi la place « en cours » ;
//   - jamais démarrée : on ne lance pas sa boucle (app.start), on appelle nous-mêmes update() et render(),
//     qui ne touchent pas à cette variable, et seulement quand un écran la montre ;
//   - construite avec des entités qui reçoivent leur application explicitement.
import * as pc from 'playcanvas'
import { MeshoptDecoder } from 'meshoptimizer'
import { localAsset } from '../streams.ts'
import { goldShader } from '../cup/ceremony.ts'

export type TrophyKind = 'maracana' | 'tchin'
/** yaw : angle de départ en degrés ; spin : degrés par seconde. */
const MODELS: Record<TrophyKind, { url: string; yaw: number; spin: number }> = {
  maracana: { url: 'maracana/trophy.glb', yaw: -24, spin: 26 },
  tchin: { url: 'cup/trophy.glb', yaw: -18, spin: 26 },
}
const FOV = 22
const MARGIN = 1.12

class Stage {
  readonly canvas = document.createElement('canvas')
  private app: pc.Application
  private cam: pc.Entity
  private holder: pc.Entity
  private models = new Map<TrophyKind, pc.Entity | null | 'loading'>()
  private kind: TrophyKind = 'maracana'
  private host: HTMLElement | null = null
  private yaw = 0
  private clock = 0
  private visible = false
  private frame = 0
  private last = 0
  private size = ''
  private lost = false
  /** Une image à redessiner (utile quand le trophée ne tourne pas). */
  private dirty = true
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    pc.meshoptInitialize({ decoder: MeshoptDecoder })
    this.canvas.id = 'trophyStage'
    this.canvas.setAttribute('aria-hidden', 'true')
    this.canvas.className = 'trophyCanvas'
    const app = this.app = new pc.Application(this.canvas, { graphicsDeviceOptions: { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false } })
    app.setCanvasFillMode(pc.FILLMODE_NONE)
    app.graphicsDevice.maxPixelRatio = Math.min(2, window.devicePixelRatio || 1)
    app.scene.ambientLight = new pc.Color(.36, .38, .42)
    const make = (name: string) => new pc.Entity(name, app)
    this.cam = make('trophyCam')
    this.cam.addComponent('camera', { clearColor: new pc.Color(0, 0, 0, 0), fov: FOV, nearClip: .05, farClip: 30 })
    app.root.addChild(this.cam)
    const key = make('trophyKey')
    key.addComponent('light', { type: 'directional', intensity: 2.2, color: new pc.Color(1, .95, .88) })
    key.setEulerAngles(40, 35, 0)
    const rim = make('trophyRim')
    rim.addComponent('light', { type: 'directional', intensity: 1.1, color: new pc.Color(.7, .85, 1) })
    rim.setEulerAngles(-20, -140, 0)
    this.holder = make('trophyHolder')
    app.root.addChild(key)
    app.root.addChild(rim)
    app.root.addChild(this.holder)
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.stop() })
  }

  get usable() { return !this.lost }

  /** Place le trophée dans `host` ; `live` s'ajoute à `host` dès que le modèle s'affiche. */
  mount(host: HTMLElement, kind: TrophyKind) {
    if (this.lost) return
    if (this.host && this.host !== host) this.host.classList.remove('live')
    this.host = host
    this.kind = kind
    this.size = ''
    this.dirty = true
    this.yaw = MODELS[kind].yaw
    host.classList.remove('live')
    host.appendChild(this.canvas)
    this.run()
    void this.load(kind).then(model => {
      if (!model || this.host !== host || this.kind !== kind) return
      this.show(kind)
      this.dirty = true
      this.resize(true)
      host.classList.add('live')
    })
  }

  private async load(kind: TrophyKind) {
    const known = this.models.get(kind)
    if (known && known !== 'loading') return known
    if (known === 'loading') return new Promise<pc.Entity | null>(done => {
      const wait = () => { const m = this.models.get(kind); m === 'loading' ? setTimeout(wait, 120) : done(m ?? null) }
      wait()
    })
    this.models.set(kind, 'loading')
    const app = this.app
    return new Promise<pc.Entity | null>(done => {
      const asset = new pc.Asset('trophy-' + kind, 'container', { url: localAsset(MODELS[kind].url) })
      app.assets.add(asset)
      asset.on('error', (err: unknown) => { console.warn('Trophée 3D', kind, err); this.models.set(kind, null); done(null) })
      asset.on('load', () => {
        const model = (asset.resource as pc.ContainerResource).instantiateRenderEntity({ castShadows: false, receiveShadows: false })
        if (kind === 'tchin') this.restyle(model)
        // Le trophée est centré à l'origine et ramené à une unité de haut : tous les modèles se cadrent pareil.
        model.syncHierarchy()
        const boxes = (model.findComponents('render') as pc.RenderComponent[]).flatMap(r => r.meshInstances)
        const box = new pc.BoundingBox()
        boxes.forEach((m, i) => i ? box.add(m.aabb) : box.copy(m.aabb))
        const scale = 1 / Math.max(.0001, box.halfExtents.y * 2)
        const pivot = new pc.Entity('trophy-' + kind, app)
        pivot.addChild(model)
        model.setLocalScale(scale, scale, scale)
        model.setLocalPosition(-box.center.x * scale, -box.center.y * scale, -box.center.z * scale)
        pivot.enabled = false
        this.holder.addChild(pivot)
        this.models.set(kind, pivot)
        done(pivot)
      })
      app.assets.load(asset)
    })
  }

  /** Le trophée TCHIN-TCHIN est fait pour le soir du stade : même dorure que sa remise, sans les rubans animés. */
  private restyle(model: pc.Entity) {
    const seen = new Set<pc.StandardMaterial>()
    for (const part of model.findComponents('render') as pc.RenderComponent[]) {
      for (const mesh of part.meshInstances) {
        const mat = mesh.material as pc.StandardMaterial
        if (seen.has(mat)) continue
        seen.add(mat)
        mat.shaderChunksVersion = '2.25'
        if (mat.metalness > .3) {
          mat.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set('combinePS', goldShader)
          mat.metalness = .11
        } else { mat.emissive.copy(mat.diffuse); mat.emissiveIntensity = .36 }
        mat.update()
      }
    }
  }

  private show(kind: TrophyKind) {
    for (const [k, m] of this.models) if (m && m !== 'loading') m.enabled = k === kind
  }

  /** Boucle de dessin propre à ce trophée : elle ne tourne que tant qu'un écran le montre. */
  private run() {
    if (this.frame || this.lost) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(now => this.step(now))
  }

  private stop() {
    if (this.frame) cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  /** Cadre le trophée : une unité de haut, entier dans la hauteur et la largeur de l'écran. */
  private resize(force = false) {
    const host = this.host
    if (!host) return
    const w = host.clientWidth, h = host.clientHeight
    const key = w + 'x' + h
    if (!force && key === this.size) return
    this.size = key
    this.dirty = true
    if (w < 8 || h < 8) return
    this.app.graphicsDevice.resizeCanvas(w, h)
    const half = Math.tan(FOV * Math.PI / 360)
    const distance = Math.max(.5 * MARGIN / half, .36 * MARGIN / (half * (w / h)))
    this.cam.setPosition(0, .04, distance)
    this.cam.lookAt(0, 0, 0)
  }

  private step(now: number) {
    this.frame = 0
    const host = this.host
    if (!host || this.lost) return
    const dt = Math.min(.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.clock += dt
    // Écran fermé, caché ou remplacé : la boucle s'arrête, il ne reste aucun coût.
    if (this.clock > .2 || !this.visible) {
      this.clock = 0
      this.visible = host.isConnected && host.getClientRects().length > 0 && !document.hidden
    }
    if (!this.visible) return void window.setTimeout(() => this.run(), 400)
    if (host.classList.contains('live')) {
      this.resize()
      const still = this.reduced.matches
      if (!still) this.yaw += MODELS[this.kind].spin * dt
      const model = this.models.get(this.kind)
      if (model && model !== 'loading') this.holder.setEulerAngles(0, this.yaw, 0)
      // Mouvement réduit : le trophée reste immobile et ne se redessine que s'il le faut.
      if (!still || this.dirty) {
        this.app.update(dt)
        this.app.render()
        this.dirty = false
      }
    }
    this.run()
  }
}

let stage: Stage | null | undefined

/** À appeler une fois, juste avant de créer l'application du jeu. Sans WebGL supplémentaire : les images fixes restent. */
export function prepareTrophyStage() {
  if (stage !== undefined) return
  try { stage = new Stage() } catch (error) { console.warn('Trophée 3D indisponible', error); stage = null }
}

/** Met le trophée 3D dans `host` (un bloc qui garde son image fixe en repli). */
export function mountTrophy(host: HTMLElement | null, kind: TrophyKind) {
  if (host && stage?.usable) stage.mount(host, kind)
}

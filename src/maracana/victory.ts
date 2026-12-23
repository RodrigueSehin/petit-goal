// Cérémonie de victoire de la Coupe du Monde de Maracana : dans la scène 3D de la finale, le capitaine de la
// nation soulève le trophée et ses cinq coéquipiers arrivent en courant (cup/ceremony.ts, comme à la Coupe
// TCHIN-TCHIN). Par-dessus : feux d'artifice et confettis (ceux de la Coupe TCHIN-TCHIN), nation, score de
// la finale. Une photo souvenir reprend l'image de la scène.
import { bi } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import type { createScene } from '../scene.ts'
import type { Match } from '../match.ts'
import { decorate } from '../cup/victory.ts'
import { moveFocus } from '../cup/desk.ts'
import { nationName } from './nations.ts'
import { nationById } from './draw.ts'
import { flagUrl } from './flagArt.ts'
import type { WorldCup } from './competition.ts'
import { measure } from '../audience.ts'
import './victory.css'

type Stage = Awaited<ReturnType<typeof createScene>>
/** Instant où le capitaine a soulevé le trophée (s), et instant de la pose de photo (la même durée qu'à la Coupe TCHIN-TCHIN). */
const LIFT = 3.43
const READY = 5.5

export class WorldVictory {
  private root = document.createElement('dialog')
  private exit: () => void
  private elapsed = 0
  private lifted = false
  private cup!: WorldCup
  /** Camp de la nation victorieuse dans le match de la finale (0 ou 1). */
  private side = 0
  private shot?: HTMLCanvasElement
  private snap!: HTMLButtonElement
  private confetti!: HTMLCanvasElement

  constructor(exit: () => void) {
    this.exit = exit
    this.root.id = 'worldWin'
    document.body.append(this.root)
    this.root.oncancel = e => { e.preventDefault(); this.continue() }
  }

  get active() { return this.root.open }

  start(cup: WorldCup, side = 0) {
    this.cup = cup
    this.side = side
    this.elapsed = 0
    this.lifted = false
    this.shot = undefined
    const nation = nationById(cup.nation)!
    const final = cup.rounds.at(-1)![0]
    const d = this.root
    d.className = ''
    d.innerHTML = `<canvas aria-hidden="true"></canvas>
      <div class="wwText">
        <h2>${bi('Champions du monde !', 'World champions!')}</h2>
        <p class="wwNation"><img src="${flagUrl(nation.flag)}" alt=""><strong>${nationName(nation)}</strong></p>
        <p class="wwFinal">${bi('Finale', 'Final')} · ${this.score(final)}</p>
        <div class="wwActions">
          <button id="wwPhoto" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>${bi('Photo souvenir', 'Save photo')}</button>
          <button id="wwContinue">${bi('Passer', 'Skip')}</button>
        </div>
      </div>`
    this.confetti = d.querySelector('canvas')!
    this.snap = d.querySelector<HTMLButtonElement>('#wwPhoto')!
    this.snap.onclick = () => void this.download()
    d.querySelector<HTMLButtonElement>('#wwContinue')!.onclick = () => this.continue()
    d.setAttribute('aria-label', bi('Remise du trophée de la Coupe du Monde de Maracana', 'Maracana World Cup trophy ceremony'))
    d.showModal()
    d.querySelector<HTMLButtonElement>('#wwContinue')!.focus({ preventScroll: true })
  }

  /** Pour les essais : se placer à cet instant de la remise (secondes). */
  seek(t: number) { this.elapsed = Math.max(0, t) }

  /** Score de la finale vu de la nation du joueur, avec les tirs au but éventuels. */
  private score(f: WorldCup['rounds'][number][number]) {
    const mine = f.a === this.cup.nation
    const other = nationName(nationById(mine ? f.b : f.a)!)
    const s = f.score!, p = f.pens
    const side = (v: [number, number]) => mine ? `${v[0]} – ${v[1]}` : `${v[1]} – ${v[0]}`
    return `${side(s)}${p ? ` (${side(p)} ${bi('t.a.b.', 'pens')})` : ''} ${bi('contre', 'against')} ${other}`
  }

  private continue() {
    if (this.elapsed < READY) { this.elapsed = READY; return }
    this.root.close()
    this.root.replaceChildren()
    this.shot = undefined
    this.exit()
  }

  key(e: KeyboardEvent) {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      moveFocus(this.root, /Left|Up/.test(e.key) ? -1 : 1, 0)
    }
    if (e.key === 'Escape') e.preventDefault()
  }

  frame(scene: Stage, m: Match, input: ControlsState, dt: number, reduced: boolean, cheer: () => void) {
    if (input.back || input.pause) this.continue()
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX || input.navY, 0)
    if (!this.active) return
    const quiet = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
    this.elapsed = Math.max(quiet ? READY : 0, this.elapsed + dt)
    const t = this.elapsed
    this.root.classList.toggle('quiet', quiet)
    // La scène 3D : arrivée de l'équipe, trophée soulevé, pose de photo.
    const ready = scene.ceremony(m, t, quiet, this.side)
    if (t >= LIFT && !this.lifted) {
      this.lifted = true
      this.root.classList.add('lifted')
      cheer()
    }
    if (t >= READY && !this.root.classList.contains('ready')) {
      this.root.classList.add('ready')
      this.root.querySelector('#wwContinue')!.textContent = bi('Continuer', 'Continue')
    }
    const layer = this.confetti
    if (!quiet && this.lifted) {
      if (layer.width !== innerWidth || layer.height !== innerHeight) { layer.width = innerWidth; layer.height = innerHeight }
      const ctx = layer.getContext('2d')!
      ctx.clearRect(0, 0, layer.width, layer.height)
      decorate(ctx, t - LIFT, layer.width, layer.height)
    }
    if (ready && !this.shot) scene.app.once('postrender', () => {
      if (!this.active) return
      // Lire le framebuffer immédiatement, avant son effacement par WebGL.
      const pitch = document.querySelector<HTMLCanvasElement>('#pitch')!
      const canvas = document.createElement('canvas')
      canvas.width = pitch.width; canvas.height = pitch.height
      canvas.getContext('2d')!.drawImage(pitch, 0, 0)
      this.shot = canvas
      this.snap.hidden = false
    })
  }

  /** Photo souvenir : l'image de la scène, les confettis, la nation, le score. */
  private async download() {
    const shot = this.shot
    if (!shot) return
    measure({ name: 'share' })
    const nation = nationById(this.cup.nation)!
    const flag = await new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = fail
      img.src = flagUrl(nation.flag)
    })
    const w = shot.width, h = shot.height
    const photo = document.createElement('canvas')
    photo.width = w; photo.height = h
    const ctx = photo.getContext('2d')!
    ctx.drawImage(shot, 0, 0)
    decorate(ctx, 2.24, w, h)
    const size = Math.min(h, w * .84)
    const bar = ctx.createLinearGradient(0, 0, 0, h)
    bar.addColorStop(0, '#022132e8'); bar.addColorStop(.16, '#02213200')
    bar.addColorStop(.8, '#02213200'); bar.addColorStop(1, '#021a2b')
    ctx.fillStyle = bar; ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.shadowColor = '#031922'; ctx.shadowBlur = 6
    ctx.fillStyle = '#ffde58'; ctx.font = `${size * .066}px "Permanent Marker"`
    ctx.fillText(bi('Champions du monde !', 'World champions!'), w / 2, h * .057, w * .94)
    const name = nationName(nation).toUpperCase()
    ctx.font = `${size * .043}px Anton`
    const fw = size * .06, gap = size * .02, tx = ctx.measureText(name).width
    const x0 = w / 2 - (fw + gap + tx) / 2
    ctx.drawImage(flag, x0, h * .91 - fw * .375, fw, fw * .75)
    ctx.fillStyle = '#fff8dc'; ctx.textAlign = 'left'
    ctx.fillText(name, x0 + fw + gap, h * .91, w * .8)
    ctx.textAlign = 'center'; ctx.fillStyle = '#7bf4d8'; ctx.font = `bold ${size * .032}px "Barlow Condensed"`
    ctx.fillText('PETIT POTO   ★   ' + bi('COUPE DU MONDE DE MARACANA', 'MARACANA WORLD CUP') + '   ·   ' +
      bi('FINALE ', 'FINAL ') + this.score(this.cup.rounds.at(-1)![0]).toUpperCase(), w / 2, h * .962, w * .96)
    const link = document.createElement('a')
    link.download = 'Petit-Poto-Maracana-' + nation.id.toUpperCase() + '-Champions.png'
    link.href = photo.toDataURL('image/png')
    link.click()
  }
}

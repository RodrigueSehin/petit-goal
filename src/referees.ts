// Arbitres visibles de la Maracana : deux arbitres de champ, un de chaque côté du terrain, qui
// suivent le ballon le long de la ligne de touche, et l'arbitre suppléant assis à sa table au milieu
// de la touche (chrono et fautes). Figurines simples, dans le style anguleux du public des tribunes.
import * as pc from 'playcanvas'
import type { Match } from './match.ts'

const BLACK = '#17171c', STRIPE = '#f1e04a', SKIN = '#7a4630', SOCK = '#17171c', SHOE = '#0b0b0e'
// Couleurs du geste de l'arbitre (bleu, jaune, rouge) par gravité de la décision.
const GESTURE = ['#3f8cff', '#ffd400', '#e0242b']

type Part = pc.Entity
interface Figure { root: Part; hips: Part; legs: [Part, Part]; arms: [Part, Part]; held: Part; phase: number; x: number; z: number; yaw: number }

function material(color: string) {
  const m = new pc.StandardMaterial()
  m.diffuse.fromString(color)
  m.gloss = .2
  m.update()
  return m
}

export function createReferees(app: pc.Application) {
  const mats = new Map<string, pc.StandardMaterial>()
  const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, m = material(c)); return m }
  const root = new pc.Entity('Arbitres')
  app.root.addChild(root)
  const shape = (parent: Part, type: 'box' | 'sphere', color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const e = new pc.Entity(type)
    e.addComponent('render', { type, material: mat(color), castShadows: true })
    parent.addChild(e)
    e.setLocalPosition(x, y, z)
    e.setLocalScale(sx, sy, sz)
    return e
  }
  /** Un membre pivotant à son sommet (épaule ou hanche). */
  const limb = (parent: Part, x: number, y: number, length: number, color: string, end: string) => {
    const pivot = new pc.Entity('Pivot')
    parent.addChild(pivot)
    pivot.setLocalPosition(x, y, 0)
    shape(pivot, 'box', color, 0, -length / 2, 0, .13, length, .14)
    shape(pivot, 'box', end, 0, -length - .03, .03, .12, .07, .19)
    return pivot
  }
  function figure(name: string): Figure {
    const body = new pc.Entity(name)
    root.addChild(body)
    const hips = new pc.Entity('Bassin')
    body.addChild(hips)
    hips.setLocalPosition(0, .92, 0)
    const legs: [Part, Part] = [limb(hips, -.1, 0, .86, SOCK, SHOE), limb(hips, .1, 0, .86, SOCK, SHOE)]
    shape(hips, 'box', BLACK, 0, .02, 0, .36, .2, .22)
    // Maillot noir à bandes, tête, cheveux courts, sifflet.
    shape(hips, 'box', BLACK, 0, .36, 0, .42, .52, .25)
    for (const s of [-1, 1]) shape(hips, 'box', STRIPE, s * .16, .38, .005, .06, .48, .26)
    shape(hips, 'box', SKIN, 0, .67, 0, .11, .1, .11)
    shape(hips, 'sphere', SKIN, 0, .83, 0, .25, .28, .25)
    shape(hips, 'box', BLACK, 0, .93, -.02, .26, .09, .26)
    shape(hips, 'box', STRIPE, 0, .55, .14, .05, .05, .04)
    const arms: [Part, Part] = [limb(hips, -.27, .6, .58, BLACK, SKIN), limb(hips, .27, .6, .58, BLACK, SKIN)]
    // Carton tenu dans la main droite, caché hors des décisions.
    const held = shape(arms[1], 'box', GESTURE[0], 0, -.68, .06, .1, .14, .02)
    held.enabled = false
    return { root: body, hips, legs, arms, held, phase: 0, x: 0, z: 0, yaw: 0 }
  }
  const field = [figure('Arbitre de champ nord'), figure('Arbitre de champ sud')]
  // Table de l'arbitre suppléant et figurine assise, au milieu de la touche côté caméra.
  const bench = figure('Arbitre suppléant')
  const table = new pc.Entity('Table de marque')
  root.addChild(table)
  shape(table, 'box', '#20324d', 0, .38, 0, 1.6, .76, .6)
  shape(table, 'box', '#f77f00', 0, .5, .31, 1.5, .18, .02)
  shape(table, 'box', '#0c1424', -.4, .82, 0, .38, .1, .26)
  let gesture = 0, kind: 'grade' | 'refused' | 'penalty' | null = null, grade = 0

  function place(f: Figure, x: number, z: number, yaw: number) {
    f.root.setLocalPosition(x, 0, z)
    f.root.setLocalEulerAngles(0, yaw, 0)
  }

  function update(m: Match, dt: number, visible: boolean) {
    const on = visible && m.maracana
    root.enabled = on
    if (!on) return
    const X = m.pitch.halfLength, Z = m.pitch.halfWidth, b = m.ball
    for (const e of m.events) {
      if (e === 'grade' && m.lastCard) { kind = 'grade'; grade = m.lastCard.grade; gesture = 2.2 }
      else if (e === 'refused') { kind = 'refused'; gesture = 2 }
      else if (e === 'penalty') { kind = 'penalty'; gesture = 1.8 }
    }
    gesture = Math.max(0, gesture - dt)
    if (!gesture) kind = null
    field.forEach((f, i) => {
      const side = i ? 1 : -1
      // Chaque arbitre suit le ballon sur sa touche, un peu en retrait vers son camp.
      const tx = Math.max(3 - X, Math.min(X - 3, b.x + (i ? -2.5 : 2.5))), tz = side * (Z + .9)
      const dx = tx - f.x, step = Math.max(-6 * dt, Math.min(6 * dt, dx * Math.min(1, 3 * dt)))
      if (!f.z) { f.x = tx; f.z = tz }
      f.x += step
      f.z = tz
      const speed = Math.abs(step) / Math.max(dt, 1e-3)
      f.phase += dt * (2 + speed * 2.2)
      const swing = Math.min(1, speed / 4) * 34 * Math.sin(f.phase)
      // Regard vers le ballon.
      const target = Math.atan2(b.x - f.x, b.z - f.z) * 180 / Math.PI
      f.yaw += (((target - f.yaw + 540) % 360) - 180) * Math.min(1, 6 * dt)
      place(f, f.x, f.z, f.yaw)
      f.legs[0].setLocalEulerAngles(swing, 0, 0)
      f.legs[1].setLocalEulerAngles(-swing, 0, 0)
      f.hips.setLocalPosition(0, .92 + Math.abs(Math.sin(f.phase)) * .03 * Math.min(1, speed / 3), 0)
      // Gestes : carton levé, bras croisés au-dessus de la tête pour un but refusé, bras tendu vers le centre.
      const near = !i ? b.z < 0 : b.z >= 0
      const acting = gesture > 0 && (near || kind !== 'grade')
      if (acting && kind === 'grade') {
        f.arms[1].setLocalEulerAngles(180, 0, 0); f.arms[0].setLocalEulerAngles(-swing * .6, 0, 0)
        f.held.enabled = true
        f.held.render!.material = mat(GESTURE[grade] ?? GESTURE[0])
      } else if (acting && kind === 'refused') {
        const wave = 20 * Math.sin(gesture * 14)
        f.arms[0].setLocalEulerAngles(170, 0, -30 + wave); f.arms[1].setLocalEulerAngles(170, 0, 30 - wave)
        f.held.enabled = false
      } else if (acting && kind === 'penalty') {
        f.arms[1].setLocalEulerAngles(95, 0, 0); f.arms[0].setLocalEulerAngles(-swing * .6, 0, 0)
        f.held.enabled = false
      } else {
        f.arms[0].setLocalEulerAngles(-swing * .7, 0, 0); f.arms[1].setLocalEulerAngles(swing * .7, 0, 0)
        f.held.enabled = false
      }
    })
    // Le suppléant reste assis derrière la table, tourné vers le terrain.
    table.setLocalPosition(0, 0, Z + 2.6)
    place(bench, 0, Z + 3.1, 180)
    bench.hips.setLocalPosition(0, .55, 0)
    bench.legs[0].setLocalEulerAngles(80, 0, 0); bench.legs[1].setLocalEulerAngles(80, 0, 0)
    bench.arms[0].setLocalEulerAngles(40, 0, 0)
    bench.arms[1].setLocalEulerAngles(gesture && kind === 'grade' ? 150 : 45, 0, 0)
  }
  return { update, hide() { root.enabled = false } }
}

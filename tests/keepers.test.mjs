import {delivered} from './delivery.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, PITCH } from '../src/match.ts'

const create = (difficulty = 1, options = {}) => new Match({
  rule: 'timed', control: 'team', seed: 7, difficulty, ...options,
})
const tick = (m, keys = {}) => m.update(1 / 120, {
  x: 0, z: 0, shoot: false, swap: false, pass: false, sprint: false, ...keys,
})

function advance(m, steps, keys = {}) {
  const events = []
  for (let i = 0; i < steps; i++) {
    tick(m, keys)
    events.push(...m.events)
  }
  return events
}

// Banc de tir. Une trajectoire libre part de l’axe vers une cible sur la ligne.
// Les six joueurs de champ sont éloignés du tir. Position, réaction, contact,
// plongeon, but et rebond sont entièrement calculés par la simulation courante.
function launch(m, d, target, speed = 16.5, sign = 1, height = 2.5) {
  for (const p of m.players) {
    if (m.isKeeper(p.id)) continue
    Object.assign(p, { x: p.id - 2, z: p.id % 2 === 0 ? 6 : -6, think: 3 })
  }
  const norm = Math.hypot(d, target)
  m.owner = -1
  Object.assign(m.ball, {
    x: sign * (PITCH.halfLength - d), z: 0, vx: sign * speed * d / norm, vz: target * speed / norm, vy: height,
  })
}

function track(m) {
  let dive = 0
  for (let i = 0; i < 200; i++) {
    tick(m)
    for (const id of [2, 5]) {
      const extension = m.keeperDive(id)
      assert.ok(extension >= -1 && extension <= 1)
      if (Math.abs(extension) > Math.abs(dive)) dive = extension
    }
    if (m.events.length) return { event: m.events[0], dive }
  }
  assert.fail('Aucune issue dans les 200 pas du banc de tir')
}

test('La Santé par défaut, trois joueurs de champ par camp et un gardien en grande cage', () => {
  const standard = new Match()
  assert.equal(standard.options.rule, 'timed')
  assert.equal(standard.goalHalfWidth, PITCH.goalHalfWidth)
  assert.equal(standard.crossbar, PITCH.crossbar)
  for (const [rule, width, height, keepers] of [
    ['three', 2.5, 1.1, []], ['mini', 1.65, 0.85, []],
    ['timed', 5.8, 2.6, [2, 5]], ['sunday', 5.8, 2.6, [2, 5]],
  ]) {
    const m = create(1, { rule })
    assert.deepEqual(m.players.map(p => p.team), keepers.length ? [0, 0, 0, 1, 1, 1, 0, 1] : [0, 0, 0, 1, 1, 1])
    assert.equal(2 * m.goalHalfWidth, width)
    assert.equal(m.crossbar, height)
    assert.equal(m.hasKeepers, keepers.length > 0)
    assert.equal(m.keeper, -1)
    assert.deepEqual(m.players.filter(p => m.isKeeper(p.id)).map(p => p.id), keepers)
    assert.equal(m.isKeeper(-1), false)
    assert.equal(m.keeperDive(-1), 0)
    assert.equal(m.keeperRelease, 0)
  }
})

test('poteaux et barre arrêtent les frappes à la limite de chaque cage', () => {
  for (const rule of ['three', 'mini', 'timed', 'sunday']) {
    for (const edge of [-1, 0, 1]) {
      const m = create(1, { rule })
      m.owner = -1
      Object.assign(m.ball, {
        x: m.pitch.halfLength - 0.19, z: edge * m.goalHalfWidth, y: edge ? 0.3 : m.crossbar, vx: 12,
      })
      tick(m)
      assert.deepEqual(m.events, ['post'])
      assert.ok(m.ball.vx < 0)
    }
  }
})

test('le pressing et le changement de défenseur laissent les deux gardiens dans leur surface', () => {
  for (const rule of ['timed', 'sunday']) {
    const m = create(1, { rule })
    m.owner = 3
    Object.assign(m.players[3], { x: -5, z: 2, think: 4 })
    Object.assign(m.ball, { x: -5.61, z: 2 })
    for (let i = 0; i < 100; i++) {
      tick(m, { x: -1, swap: i % 12 === 0, pass: i === 15 })
      assert.ok([0, 1, 6].includes(m.active))
      assert.ok(m.players[2].x < -16 && m.players[5].x > 16)
      assert.ok(Math.abs(m.players[2].z) < 2.5 && Math.abs(m.players[5].z) < 2.5)
    }
    assert.ok(m.players[2].z > 0.2)
    assert.ok(m.players[2].fx > 0 && m.players[5].fx < 0)
  }
})

test('un arrêt contrôlé donne trois secondes de relance puis le gardien humain pose le ballon au pied', () => {
  const m = create()
  launch(m, 5, 0, 15, -1)
  assert.deepEqual(track(m), { event: 'save', dive: 0 })
  assert.equal(m.owner, 2)
  assert.equal(m.active, 2)
  assert.equal(m.keeperRelease, 3)
  assert.equal(m.keeper, -1)
  const time = m.time
  assert.deepEqual(advance(m, 359), [])
  assert.ok(m.keeperRelease > 0 && m.keeperRelease < 0.01)
  assert.ok(m.catchPose > 0 && !m.keeperRoaming(2))
  tick(m)
  assert.deepEqual(m.events, [])
  assert.equal(m.keeperRelease, 0)
  assert.equal(m.catchPose, 0)
  assert.equal(m.owner, 2)
  assert.equal(m.active, 2)
  assert.equal(m.receiver, -1)
  assert.ok(m.keeperRoaming(2))
  assert.ok(Math.abs(m.time - time - 3) < 1e-8)
  const x = m.players[2].x
  assert.deepEqual(advance(m, 36, { x: 1 }), [])
  assert.ok(m.players[2].x > x + 0.75 && m.ball.x > m.players[2].x)
  assert.equal(m.ball.y, m.pitch.radius)
})

test('après un arrêt, la passe relance au pied et le tir dégage sans dépenser le boost', () => {
  for (const shoot of [false, true]) {
    const m = create()
    launch(m, 5, 0, 15, -1)
    assert.equal(track(m).event, 'save')
    Object.assign(m.players[0], { x: -9, z: 3 })
    Object.assign(m.players[1], { x: -8, z: -4 })
    const expected = m.passPreview(1, 1)
    tick(m, { x: 1, z: 1, shoot, pass: !shoot })
    assert.deepEqual(m.events, ['pass'])
    assert.equal(m.receiver, expected)
    assert.equal(m.active, expected)
    assert.equal(m.keeperRelease, 0)
    assert.ok(m.ball.vx > 0)
    assert.ok(shoot ? m.ball.vy > 5 : m.ball.vy < 1)
    assert.equal(m.boostCooldown, 0)
    assert.equal(m.boosted, false)
  }
})

test('un partenaire peut viser son gardien en retrait, sans le solliciter sur une passe neutre', () => {
  const m = create()
  assert.equal(m.passPreview(0, 0), 1)
  assert.equal(m.passPreview(-1, 0), 2)
  tick(m, { x: -1, pass: true })
  assert.equal(m.receiver, 2)
  for (let i = 0; i < 190 && m.owner < 0; i++) {
    tick(m)
    assert.ok(!m.events.includes('save'))
  }
  assert.equal(m.owner, 2)
  assert.equal(m.active, 2)
  assert.ok(m.players[2].x < -16)
  assert.equal(m.keeperRelease, 0)
  assert.equal(m.catchPose, 0)
  assert.ok(m.keeperRoaming(2))
})

test('les gardiens autonomes relancent seuls et le contrôle individuel reste au joueur 0', () => {
  for (const sign of [-1, 1]) {
    const m = create(1, { control: 'solo' })
    launch(m, 5, 0, 15, sign)
    assert.equal(track(m).event, 'save')
    assert.equal(m.owner, sign < 0 ? 2 : 5)
    assert.equal(m.keeperRelease, 0)
    assert.equal(m.active, 0)
    assert.ok(advance(m, 106).includes('pass'))
    assert.equal(m.active, 0)
    assert.ok(sign * m.ball.vx < 0)
    assert.ok(!m.isKeeper(m.receiver))
  }
})

test('le plongeon est orienté en Z monde, la parade repousse le ballon et le gardien se relève', () => {
  for (const sign of [-1, 1]) {
    for (const edge of [-1, 1]) {
      const m = create()
      launch(m, 8, 1.2 * edge, 16.5, sign)
      const { event, dive } = track(m)
      assert.equal(event, 'save')
      assert.ok(dive * edge > 0.6)
      assert.equal(m.owner, -1)
      assert.equal(m.keeperRelease, 0)
      assert.ok(m.ball.vx * sign < 0 && m.ball.vz * edge > 0)
      assert.ok(!advance(m, 42).includes('save'))
      assert.equal(m.keeperDive(sign > 0 ? 5 : 2), 0)
    }
  }
})

test('un gardien déplacé ou déjà dépassé ne peut pas arrêter le tir à distance', () => {
  for (const d of [0.6, 4]) {
    const m = create(2)
    launch(m, d, 0)
    if (d === 4) m.players[5].z = 2.4
    assert.equal(track(m).event, 'goal')
    assert.deepEqual(m.score, [1, 0])
  }
})

test('un duel de penalty suspend les rôles permanents sans ajouter de joueur', () => {
  const m = create()
  assert.ok(m.startShootoutForTesting())
  m.series.skip();m.update(1/120)
  assert.equal(m.keeper, 5)
  assert.equal(m.players.length, 8)
  assert.ok(m.hasKeepers && m.penaltyActive)
  assert.equal(m.isKeeper(2), false)
  assert.equal(m.isKeeper(5), false)
  tick(m, { x: 1 })
  assert.ok(m.penaltyAim > 2.3 && m.penaltyAim < 2.72)
  assert.equal(m.ball.x, PITCH.spot)
  assert.equal(m.keeperRelease, 0)
})

test('les tirs cadrés étalonnent la réaction de chaque niveau sans tirage sur l’arrêt', () => {
  const totals = []
  for (const difficulty of [0, 1, 2]) {
    let stops = 0, powerful = 0
    for (const distance of [4, 6, 8, 10]) {
      for (let i = -25; i <= 25; i++) {
        const outcomes = []
        for (const seed of [17, 31415]) {
          const m = create(difficulty, { seed })
          launch(m, distance, i / 10)
          const outcome = track(m)
          assert.ok(['save', 'goal'].includes(outcome.event))
          outcomes.push(outcome)
        }
        assert.deepEqual(outcomes[0], outcomes[1])
        if (outcomes[0].event === 'save') stops++
        const power = create(difficulty)
        launch(power, distance, i / 10, 24.8, 1, 4.95)
        const result = track(power)
        assert.ok(['save', 'goal'].includes(result.event))
        if (result.event === 'save') {
          powerful++
          assert.equal(power.owner, -1)
        }
      }
    }
    assert.ok(stops > 204 * 0.35 && stops < 204 * 0.8)
    assert.ok(powerful > 0 && powerful < stops)
    totals.push(stops)
    console.log('Niveau', difficulty, 'sur 204 tirs cadrés, arrêts ordinaires et puissants', stops, powerful)
  }
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2])
})

function sendOut(m, team, edge, lateral = false) {
  m.owner = team * 3
  const p = m.players[m.owner]
  Object.assign(p, {
    x: lateral ? 2 : edge * (PITCH.halfLength - 0.34), z: lateral ? edge * (PITCH.halfWidth - 0.34) : 4,
    fx: lateral ? 0 : edge, fz: lateral ? edge : 0, think: 1,
  })
  Object.assign(m.ball, { x: lateral ? 2 : edge * (PITCH.halfLength + PITCH.radius - 0.01), z: lateral ? edge * (PITCH.halfWidth + PITCH.radius - 0.01) : 4 })
  tick(m)
  assert.deepEqual(m.events, ['out'])
  delivered(m)
}

test('les sorties de but reviennent aux gardiens, y compris en individuel', () => {
  for (const team of [0, 1]) {
    for (const control of ['solo', 'team']) {
      const m = create(1, { control })
      const dir = team === 0 ? 1 : -1
      sendOut(m, 1 - team, -dir)
      assert.equal(m.restartKind, 'goalKick')
      assert.equal(m.restartTeam, team)
      assert.equal(m.restartPlayer, team * 3 + 2)
      assert.equal(m.keeper, -1)
      assert.equal(m.keeperRelease, 0)
      const human = team === 0 && control === 'team'
      const time = m.time
      if (human) {
        assert.equal(m.active, 2)
        assert.equal(m.restartTime, 4)
        tick(m, { shoot: true })
        assert.ok(m.ball.vy > 4)
        assert.equal(m.boostCooldown, 0)
      } else {
        if (control === 'solo') assert.equal(m.active, 0)
        assert.ok(m.restartTime < 1.66)
        for (let i = 0; i < 203 && m.restartKind; i++) tick(m)
      }
      assert.deepEqual(m.events, ['pass'])
      assert.equal(m.time, time)
      assert.equal(m.restartKind, null)
      assert.ok(m.ball.vx * dir > 0)
      assert.equal(m.players[m.receiver].team, team)
      assert.ok(!m.isKeeper(m.receiver))
    }
  }
})

test('touches et corners mobilisent les joueurs de champ et gardent chaque cage occupée', () => {
  for (const edge of [-1, 1]) {
    for (const lateral of [false, true]) {
      const m = create(1, { rule: 'sunday' })
      sendOut(m, edge > 0 ? 1 : 0, edge, lateral)
      assert.equal(m.restartKind, lateral ? 'throw' : 'corner')
      assert.ok(!m.isKeeper(m.restartPlayer))
      assert.ok(m.players[2].x < -15 && m.players[5].x > 15)
      const team = m.restartTeam
      for (let i = 0; i < 300 && m.restartKind; i++) tick(m, { pass: true, x: team === 0 ? -1 : 1 })
      assert.deepEqual(m.events, ['pass'])
      assert.equal(m.players[m.receiver].team, team)
      assert.ok(!m.isKeeper(m.receiver))
    }
  }
})

test('après une prise, le pressing se replace sans intercepter chaque relance au pied du gardien', () => {
  const m = create(2)
  launch(m, 5, 0, 15, -1)
  assert.equal(track(m).event, 'save')
  Object.assign(m.players[3], { x: -19.22, z: 0, think: 0 })
  assert.deepEqual(advance(m, 359), [])
  assert.ok(m.players[3].x > -16)
  tick(m, { pass: true })
  assert.deepEqual(m.events, ['pass'])
  assert.ok(!advance(m, 14).includes('tackle'))
  assert.ok(m.ball.vx > 0)
})

test('un but rétablit la formation à huit, avec un gardien dans chaque surface', () => {
  const m = create(1)
  launch(m, 4, 1.8)
  assert.equal(track(m).event, 'goal')
  advance(m, 432)
  assert.equal(m.phase, 'play')
  assert.equal(m.owner, 3)
  assert.equal(m.players.length, 8)
  assert.ok(m.players[2].x < -15 && m.players[5].x > 15)
  assert.equal(m.keeperDive(5), 0)
  assert.equal(m.keeperRelease, 0)
})

test('la commande de tir ouvre les angles et le gardien peut repousser un véritable boost', () => {
  for (const boost of [false, true]) {
    for (const z of [0.19, 1, -1]) {
      const m = create()
      Object.assign(m.players[0], { x: m.pitch.halfLength - 8, z: 0 })
      Object.assign(m.ball, { x: m.pitch.halfLength - 7.39, z: 0 })
      for (const id of [3, 4]) Object.assign(m.players[id], { x: 5, z: id === 3 ? 6 : -6, think: 3 })
      tick(m, { shoot: true, boost, z })
      assert.deepEqual(m.events, boost ? ['kick', 'boost'] : ['kick'])
      const { event } = track(m)
      assert.equal(m.boosted, false)
      if (z === 0.19) {
        assert.equal(event, 'save')
        assert.equal(m.owner, boost ? -1 : 5)
        assert.deepEqual(m.score, [0, 0])
        if (boost) assert.ok(m.boostCooldown > 11)
      } else {
        assert.equal(event, 'goal')
        assert.deepEqual(m.score, [1, 0])
      }
    }
  }
})

test('six mètres, un appui entre deux pas conserve le partenaire visé',()=>{
  for(const z of [1,-1]){
    const m=create()
    sendOut(m,1,-1)
    const expected=z>0?0:1
    const keys={x:0,z,pass:true,swap:false,shoot:false,sprint:false}
    m.update(1/144,keys)
    assert.equal(m.restartKind,'goalKick')
    tick(m)
    assert.equal(m.receiver,expected)
  }
})

test('la prise humaine reste visible avant la pose, la prise autonome conserve son geste court', () => {
  for (const control of ['team', 'solo']) {
    const m = create(1, { control })
    const human = control === 'team'
    launch(m, 5, 0, 15, -1)
    assert.equal(track(m).event, 'save')
    assert.equal(m.catchPose, 1)
    const start = human ? 326 : 55
    const end = human ? 360 : 89
    advance(m, start)
    assert.equal(m.catchPose, 1)
    assert.ok(m.ball.y > 0.95)
    const middle = Math.floor((start + end) / 2)
    advance(m, middle - start)
    assert.ok(m.catchPose > 0 && m.catchPose < 1)
    advance(m, end - middle)
    assert.equal(m.catchPose, 0)
    assert.equal(m.keeperRoaming(2), human)
  }
})

// Partir du vrai coup d’envoi. Les trois attaquants rouges restent à distance
// pour pouvoir distinguer la fin de la relance d’une récupération adverse.
function backPass(rule = 'timed', control = 'team') {
  const m = create(1, { rule, control })
  m.players[3].think = m.players[4].think = m.players[7].think = 12
  tick(m, { x: -1, pass: true })
  assert.deepEqual(m.events, ['pass'])
  assert.equal(m.receiver, 2)
  for (let i = 0; i < 200 && m.owner < 0; i++) {
    tick(m)
    assert.ok(!m.events.includes('save'))
  }
  assert.equal(m.owner, 2)
  assert.equal(m.active, control === 'team' ? 2 : 0)
  assert.equal(m.keeperRoaming(2), control === 'team')
  assert.equal(m.catchPose, 0)
  assert.equal(m.keeperRelease, 0)
  // Le changement de possession réveille normalement les défenseurs.
  m.players[3].think = m.players[4].think = m.players[7].think = 12
  return m
}

test('à la réception d’une passe au pied, Yvan peut conduire immédiatement avec la direction seule', () => {
  for (const rule of ['timed', 'sunday']) {
    const m = backPass(rule)
    const p = m.players[2]
    const x = p.x
    tick(m, { x: 1 })
    assert.ok(p.x > x && p.vx > 0)
    assert.deepEqual(advance(m, 40, { x: 1 }), [])
    assert.ok(p.x > x + 0.85)
    assert.equal(m.active, 2)
    assert.equal(m.owner, 2)
    assert.equal(m.keeperRelease, 0)
    assert.equal(m.ball.y, m.pitch.radius)
    assert.ok(m.ball.x > p.x && m.ball.x < p.x + 1)
  }
})

test('maintenir la visée de la passe en retrait ne conduit pas dans sa cage, recentrer rend la marche arrière', () => {
  for (const fps of [30, 60, 144]) {
    for (const sprint of [false, true]) {
      const m = create()
      const p = m.players[2]
      const frame = (x, pass = false) => m.update(1 / fps, {
        x, z: 0, sprint, pass, shoot: false, swap: false,
      })
      frame(-1, true)
      for (let i = 0; i < 2 * fps && m.owner !== 2; i++) frame(-1)
      assert.ok(m.keeperRoaming(2))
      assert.equal(m.owner, 2)
      const received = p.x
      for (let i = 0; i < Math.ceil(fps * 0.6); i++) {
        frame(-1)
        assert.equal(m.owner, 2)
        assert.equal(m.phase, 'play')
        assert.ok(m.ball.x > -m.pitch.halfLength + m.pitch.radius)
      }
      assert.deepEqual(m.score, [0, 0])
      assert.ok(p.x >= received - 0.05)
      // Le gardien doit pouvoir reculer volontairement après un retour au neutre.
      for (let i = 0; i < Math.ceil(fps * 0.04); i++) frame(0)
      const x = p.x
      for (let i = 0; i < Math.ceil(fps * 0.06); i++) frame(-1)
      assert.ok(p.vx < 0 && p.x < x - 0.03)
      assert.equal(m.owner, 2)
    }
  }
})

test('isolé après une passe en retrait, le gardien peut garder la balle au pied puis passer ou tirer', () => {
  for (const shoot of [false, true]) {
    const m = backPass()
    const time = m.time
    assert.deepEqual(advance(m, 600), [])
    assert.ok(m.time - time >= 4.99)
    assert.equal(m.owner, 2)
    assert.equal(m.active, 2)
    assert.equal(m.keeperRelease, 0)
    assert.ok(m.keeperRoaming(2))
    const target = m.passPreview(0, 1)
    assert.ok([0, 1, 6].includes(target))
    tick(m, { pass: !shoot, shoot, z: 1 })
    assert.deepEqual(m.events, [shoot ? 'kick' : 'pass'])
    assert.equal(m.owner, -1)
    assert.equal(m.receiver, shoot ? -1 : target)
    assert.ok(m.ball.vx > 0)
    assert.equal(m.boostCooldown, 0)
  }
})

test('une passe en retrait au gardien humain reste disputable dans sa surface', () => {
  const m = backPass()
  advance(m, 60, { x: 1 })
  const p = m.players[2]
  assert.ok(p.x < m.pitch.boxDepth - m.pitch.halfLength)
  Object.assign(m.players[3], { x: p.x + 1, z: p.z, think: 1 })
  tick(m)
  assert.deepEqual(m.events, ['tackle'])
  assert.equal(m.owner, 3)
  tick(m)
  assert.ok([0, 1, 6].includes(m.active))
})

test('en individuel, la passe en retrait laisse Yvan autonome et il relance au pied après 850 ms', () => {
  const m = backPass('timed', 'solo')
  assert.deepEqual(advance(m, 101), [])
  tick(m)
  assert.deepEqual(m.events, ['pass'])
  assert.ok([0, 1, 6].includes(m.receiver))
  assert.equal(m.active, 0)
  assert.equal(m.keeperRoaming(2), false)
})

test('les relances à 144 Hz visent le bon couloir et les joueurs rejoignent la balle en courant', () => {
  let trials = 0
  for (const difficulty of [0, 1, 2]) {
    for (const edge of [-1, 1]) {
      for (const z of [-1, 0, 1]) {
        const x = z === 0 ? 1 : 0
        for (const gesture of ['pass', 'shoot', 'lob', 'through', 'boost']) {
          for (let seed = 0; seed < 12; seed++) {
            const m = create(difficulty, { seed })
            m.owner = 3
            Object.assign(m.players[3], { x: 0.34 - m.pitch.halfLength, z: edge * 4, fx: -1, think: 1 })
            Object.assign(m.ball, { x: -m.pitch.halfLength - 0.17, z: edge * 4 })
            tick(m)
            assert.equal(m.restartKind, 'goalKick')
            delivered(m)
            const target = m.passPreview(x, z)
            assert.equal(target, z === 0 ? 6 : z === edge ? 0 : 1)
            m.update(1 / 144, {
              x, z, shoot: gesture === 'shoot' || gesture === 'boost',
              pass: gesture === 'pass', boost: gesture === 'boost', lob: gesture === 'lob',
              through: gesture === 'through', swap: false, sprint: false,
            })
            assert.equal(m.restartKind, 'goalKick')
            tick(m)
            assert.equal(m.receiver, target)
            assert.equal(m.active, target)
            assert.equal(m.boosted, gesture === 'boost')
            const runner = m.players[target]
            for (let j = 0; j < 240 && m.owner < 0; j++) {
              const { x, z } = runner
              const previous = { ...m.ball }
              tick(m)
              assert.ok(Math.hypot(runner.x - x, runner.z - z) < 0.075)
              assert.ok(Math.hypot(m.ball.x - previous.x, m.ball.z - previous.z) < 0.25)
            }
            assert.equal(m.owner, target)
            trials++
          }
        }
      }
    }
  }
  assert.equal(trials, 1080)
})

test('un joueur vraiment placé dans le couloir peut couper Flèche', () => {
  for (const z of [-1, 1]) {
    const m = create(2)
    sendOut(m, 1, -1)
    const target = m.players[m.passPreview(0, z)]
    const length = Math.hypot(target.x - m.ball.x, target.z - m.ball.z)
    const x = target.x + Math.min(3.4, Math.max(1.1, 0.22 * length))
    Object.assign(m.players[3], { x: (m.ball.x + x) / 2, z: (m.ball.z + target.z) / 2, think: 3 })
    tick(m, { shoot: true, boost: true, z })
    assert.equal(m.receiver, target.id)
    for (let i = 0; i < 130 && m.owner < 0; i++) tick(m)
    assert.equal(m.owner, 3)
    assert.equal(m.boosted, false)
    assert.deepEqual(m.events, ['tackle'])
  }
})

test('la prise à la main autorise la visée et le dégagement orienté entre deux pas', () => {
  for (const z of [-1, 1]) {
    const m = create()
    launch(m, 5, 0, 15, -1)
    assert.equal(track(m).event, 'save')
    Object.assign(m.players[0], { x: -8, z: 6 })
    Object.assign(m.players[1], { x: -7, z: -6 })
    advance(m, 18)
    assert.ok(m.catchPose > 0 && m.ball.y > 0.9)
    const target = m.passPreview(0, z)
    assert.equal(target, z > 0 ? 0 : 1)
    const before = { ...m.ball }
    m.update(1 / 144, { x: 0, z, pass: false, shoot: true, swap: false, sprint: false })
    tick(m)
    assert.equal(m.receiver, target)
    assert.ok(m.ball.vz * z > 0)
    assert.ok(Math.abs(m.ball.y - before.y) < 0.15)
    assert.equal(m.catchPose, 0)
  }
})

test('à la prise, viser ou garder le sprint du défenseur ne fait pas partir le gardien', () => {
  for (const rule of ['timed', 'sunday']) {
    const m = create(1, { rule })
    launch(m, 5, 0, 15, -1)
    for (let i = 0; i < 75 && m.owner < 0; i++) tick(m, { sprint: true, x: 1 })
    assert.equal(m.owner, 2)
    const p = m.players[2]
    const x = p.x
    advance(m, 31, { sprint: true, x: 1 })
    assert.equal(m.keeperRoaming(2), false)
    assert.equal(m.catchPose, 1)
    assert.equal(p.x, x)
    tick(m, { z: -1 })
    assert.ok(m.passPreview(0, -1) >= 0)
    assert.ok(m.keeperRelease > 0)
    tick(m, { sprint: true, x: 1 })
    assert.ok(m.keeperRoaming(2) && m.isKeeper(2))
    assert.ok(!m.keeperRoaming(5) && !m.keeperRoaming(-1))
    assert.equal(m.keeperRelease, 0)
    assert.equal(m.catchPose, 0)
    advance(m, 18, { x: 1 })
    assert.ok(p.x > x + 0.2 && p.x < x + 0.8)
    assert.ok(m.ball.y < 0.2)
  }
})

test('sur six mètres, le gardien peut aussi prendre la balle au pied puis avancer sans relance imposée', () => {
  const m = create()
  sendOut(m, 1, -1)
  const p = m.players[2]
  const { x, z } = p
  advance(m, 12, { z: -1 })
  assert.equal(m.restartKind, 'goalKick')
  assert.equal(p.x, x)
  tick(m, { sprint: true, x: 1 })
  assert.deepEqual(m.events, [])
  assert.equal(m.restartKind, null)
  assert.ok(m.keeperRoaming(2))
  assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05)
  advance(m, 40, { x: 1 })
  assert.ok(p.x > x + 0.8)
  assert.equal(m.owner, 2)
  assert.equal(m.active, 2)
  assert.equal(m.keeperRelease, 0)
  assert.ok(m.time > 0.3)
})

test('Changer seul pose la balle après une prise ou sur six mètres, même entre deux pas à 144 Hz', () => {
  for (const rule of ['timed', 'sunday']) {
    for (const sixMetres of [false, true]) {
      const m = create(1, { rule })
      if (sixMetres) {
        sendOut(m, 1, -1)
        assert.equal(m.restartKind, 'goalKick')
      } else {
        launch(m, 5, 0, 15, -1)
        assert.equal(track(m).event, 'save')
      }
      const p = m.players[2]
      const { x, z } = p
      advance(m, 60, { z: -1 })
      assert.equal(m.keeperRoaming(2), false)
      assert.ok(m.passPreview(0, -1) >= 0)
      if (!sixMetres) assert.ok(m.ball.y > 0.95 && m.keeperRelease > 2.4)
      const height = m.ball.y
      m.update(1 / 144, { x: 0, z: 0, swap: true, sprint: false, pass: false, shoot: false })
      assert.equal(m.keeperRoaming(2), false)
      tick(m)
      assert.deepEqual(m.events, [])
      assert.equal(m.owner, 2)
      assert.equal(m.active, 2)
      assert.equal(m.receiver, -1)
      assert.equal(m.restartKind, null)
      assert.equal(m.keeperRelease, 0)
      assert.equal(m.catchPose, 0)
      assert.ok(m.keeperRoaming(2))
      assert.ok(Math.abs(m.ball.y - height) < 0.15)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05)
      assert.deepEqual(advance(m, 36, { x: 1 }), [])
      assert.ok(p.x > x + 0.75)
      assert.equal(m.ball.y, m.pitch.radius)
      assert.equal(m.owner, 2)
    }
  }
})

test('une sortie de but humaine sans action conserve son délai de quatre secondes et sa relance', () => {
  const m = create()
  sendOut(m, 1, -1)
  const time = m.time
  assert.deepEqual(advance(m, 479), [])
  assert.equal(m.restartKind, 'goalKick')
  assert.equal(m.keeperRoaming(2), false)
  assert.ok(m.restartTime > 0 && m.restartTime < 0.01)
  tick(m)
  assert.deepEqual(m.events, ['pass'])
  assert.equal(m.owner, -1)
  assert.equal(m.restartKind, null)
  assert.equal(m.active, m.receiver)
  assert.equal(m.time, time)
})

function openTraining(id, x, seed = 7, held = false) {
  const m = create(2, { seed })
  assert.ok(m.placeForTraining(id, x, 0, held))
  for (const p of m.players) {
    if (p.id === id) continue
    Object.assign(p, { x: p.id * 3, z: p.id % 2 ? 7 : -7 })
    m.trainingSpeed[p.id] = 0
  }
  return m
}

test('une seule impulsion suffit pour traverser le milieu, passer puis rentrer en courant sans saut de position', () => {
  const m = openTraining(2, -19, 7, true)
  const p = m.players[2]
  assert.equal(m.keeperRoaming(2), false)
  for (let i = 0; i < 720; i++) {
    const { x, z } = p
    tick(m, { x: 1, sprint: i === 0 })
    assert.equal(m.owner, 2)
    assert.equal(m.active, 2)
    assert.ok(m.keeperRoaming(2))
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05)
    assert.ok(Math.hypot(m.ball.x - p.x, m.ball.z - p.z) < 1)
  }
  assert.ok(p.x > 4 && m.ball.x > p.x)
  const receiver = m.passPreview(0, 1)
  tick(m, { pass: true, z: 1 })
  assert.deepEqual(m.events, ['pass'])
  assert.equal(m.receiver, receiver)
  assert.ok([0, 1, 6].includes(m.active))
  for (let i = 0; i < 650 && m.keeperRoaming(2); i++) {
    const { x, z } = p
    tick(m)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05)
  }
  assert.ok(!m.keeperRoaming(2))
  assert.ok(p.x < -19 && Math.abs(p.z) < 0.5)
  assert.equal(m.owner, receiver)
})

test('en conduite le gardien peut tirer au but, ou utiliser sa passe Flèche', () => {
  for (const boost of [false, true]) {
    const m = openTraining(2, 13)
    assert.ok(m.keeperRoaming(2))
    const receiver = m.passPreview(0, 1)
    tick(m, { shoot: true, boost, z: 1 })
    if (boost) {
      assert.deepEqual(m.events, ['pass', 'boost'])
      assert.equal(m.boostPlayer, 2)
      assert.equal(m.receiver, receiver)
      assert.ok(m.boostCooldown > 11)
    } else {
      assert.deepEqual(m.events, ['kick'])
      assert.equal(m.receiver, -1)
      assert.equal(m.boostCooldown, 0)
      assert.ok(advance(m, 75).includes('goal'))
      assert.equal(m.goalPlayer, 2)
      assert.deepEqual(m.score, [1, 0])
    }
  }
})

test('après perte dans le camp adverse, retour du gardien et tir lointain de l’IA dans la cage délaissée', () => {
  const m = openTraining(2, 3.7)
  const keeper = m.players[2]
  const rival = m.players[3]
  advance(m, 60)
  Object.assign(rival, { x: keeper.x + 1, z: 0.1 })
  m.trainingSpeed[3] = 1
  tick(m)
  assert.deepEqual(m.events, ['tackle'])
  assert.equal(m.owner, 3)
  assert.ok(m.keeperRoaming(2))
  const x = keeper.x
  for (let i = 0; i < 160 && m.owner === 3; i++) tick(m)
  assert.ok([0, 1, 6].includes(m.active))
  assert.ok(keeper.x < x - 0.2 && keeper.x > -8)
  assert.deepEqual(m.events, ['kick'])
  assert.ok(m.ball.x > -1 && m.ball.vx < -20)
  assert.equal(m.keeperDive(2), 0)
})

test('une frappe axiale peut passer au-dessus du gardien et sous la barre de 2,60 m', () => {
  const m = openTraining(0, 6.7, 482)
  Object.assign(m.players[5], { x: 20.08, z: 0 })
  m.trainingSpeed[5] = 1
  tick(m, { shoot: true, z: 0.19 })
  let overhead = false
  for (let i = 0; i < 160 && m.phase === 'play'; i++) {
    tick(m)
    if (Math.abs(m.ball.x - m.players[5].x) < 0.18) {
      assert.ok(Math.abs(m.ball.z - m.players[5].z) < 0.15)
      assert.ok(m.ball.y > 1.95 && m.ball.y + m.pitch.radius < m.crossbar)
      overhead = true
    }
    assert.ok(!m.events.includes('save'))
  }
  assert.ok(overhead)
  assert.deepEqual(m.events, ['goal'])
})

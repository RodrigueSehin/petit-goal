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
// Les quatre joueurs de champ sont éloignés du tir. Position, réaction, contact,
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

test('La Santé par défaut, trois dimensions de buts et trois joueurs par camp', () => {
  const standard = new Match()
  assert.equal(standard.options.rule, 'timed')
  assert.equal(standard.goalHalfWidth, PITCH.goalHalfWidth)
  assert.equal(standard.crossbar, PITCH.crossbar)
  for (const [rule, width, height, keepers] of [
    ['three', 2.5, 1.1, []], ['mini', 1.65, 0.85, []],
    ['timed', 4.8, 1.9, [2, 5]], ['sunday', 4.8, 1.9, [2, 5]],
  ]) {
    const m = create(1, { rule })
    assert.deepEqual(m.players.map(p => p.team), [0, 0, 0, 1, 1, 1])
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
        x: 17.81, z: edge * m.goalHalfWidth, y: edge ? 0.3 : m.crossbar, vx: 12,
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
      assert.ok(m.active === 0 || m.active === 1)
      assert.ok(m.players[2].x < -13 && m.players[5].x > 13)
      assert.ok(Math.abs(m.players[2].z) < 2.5 && Math.abs(m.players[5].z) < 2.5)
    }
    assert.ok(m.players[2].z > 0.2)
    assert.ok(m.players[2].fx > 0 && m.players[5].fx < 0)
  }
})

test('un arrêt contrôlé donne trois secondes pour la relance et déclenche ensuite une passe automatique', () => {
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
  tick(m)
  assert.deepEqual(m.events, ['pass'])
  assert.equal(m.keeperRelease, 0)
  assert.equal(m.owner, -1)
  assert.ok(m.active < 2 && m.active === m.receiver)
  assert.ok(m.ball.vx > 0)
  assert.ok(Math.abs(m.time - time - 3) < 1e-8)
})

test('après un arrêt, la passe relance au pied et le tir dégage sans dépenser le boost', () => {
  for (const shoot of [false, true]) {
    const m = create()
    launch(m, 5, 0, 15, -1)
    assert.equal(track(m).event, 'save')
    Object.assign(m.players[0], { x: -6, z: 3 })
    Object.assign(m.players[1], { x: -5, z: -4 })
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
  assert.ok(m.players[2].x < -13)
  assert.equal(m.keeperRelease, 3)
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
  assert.equal(m.keeper, 5)
  assert.equal(m.players.length, 6)
  assert.ok(m.hasKeepers && m.penaltyActive)
  assert.equal(m.isKeeper(2), false)
  assert.equal(m.isKeeper(5), false)
  tick(m, { x: 1 })
  assert.ok(m.penaltyAim > 1.8 && m.penaltyAim < 2.22)
  assert.equal(m.ball.x, PITCH.spot)
  assert.equal(m.keeperRelease, 0)
})

test('les tirs cadrés étalonnent la réaction de chaque niveau sans tirage sur l’arrêt', () => {
  const totals = []
  for (const difficulty of [0, 1, 2]) {
    let stops = 0, powerful = 0
    for (const distance of [4, 6, 8, 10]) {
      for (let i = -20; i <= 20; i++) {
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
    assert.ok(stops > 164 * 0.35 && stops < 164 * 0.8)
    assert.ok(powerful > 0 && powerful < stops)
    totals.push(stops)
    console.log('Niveau', difficulty, 'sur 164 tirs cadrés, arrêts ordinaires et puissants', stops, powerful)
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
      assert.ok(m.players[2].x < -12 && m.players[5].x > 12)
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
  Object.assign(m.players[3], { x: -16.22, z: 0, think: 0 })
  assert.deepEqual(advance(m, 359), [])
  assert.ok(m.players[3].x > -13)
  tick(m)
  assert.deepEqual(m.events, ['pass'])
  assert.ok(!advance(m, 14).includes('tackle'))
  assert.ok(m.ball.vx > 0)
})

test('un but rétablit la formation à six, avec un gardien dans chaque surface', () => {
  const m = create(1)
  launch(m, 4, 1.8)
  assert.equal(track(m).event, 'goal')
  advance(m, 432)
  assert.equal(m.phase, 'play')
  assert.equal(m.owner, 3)
  assert.equal(m.players.length, 6)
  assert.ok(m.players[2].x < -12 && m.players[5].x > 12)
  assert.equal(m.keeperDive(5), 0)
  assert.equal(m.keeperRelease, 0)
})

test('la commande de tir ouvre les angles et le gardien peut repousser un véritable boost', () => {
  for (const boost of [false, true]) {
    for (const z of [0.19, 1, -1]) {
      const m = create()
      Object.assign(m.players[0], { x: 10, z: 0 })
      Object.assign(m.ball, { x: 10.61, z: 0 })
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

test('le gardien pose la balle au sol avant la relance et ne saisit pas une passe en retrait',()=>{
  const m=create()
  launch(m,5,0,15,-1)
  assert.equal(track(m).event,'save')
  assert.equal(m.catchPose,1)
  advance(m,72)
  assert.ok(m.catchPose>0&&m.catchPose<1)
  advance(m,20)
  assert.equal(m.catchPose,0)
  const back=create()
  tick(back,{x:-1,pass:true})
  for(let j=0;j<190&&back.owner<0;j++)tick(back)
  assert.equal(back.owner,2)
  assert.equal(back.catchPose,0)
})

test('les relances à 144 Hz visent le bon couloir et les joueurs rejoignent la balle en courant', () => {
  let trials = 0
  for (const difficulty of [0, 1, 2]) {
    for (const edge of [-1, 1]) {
      for (const z of [-1, 1]) {
        for (const gesture of ['pass', 'shoot', 'lob', 'through', 'boost']) {
          for (let seed = 0; seed < 12; seed++) {
            const m = create(difficulty, { seed })
            m.owner = 3
            Object.assign(m.players[3], { x: -17.66, z: edge * 4, fx: -1, think: 1 })
            Object.assign(m.ball, { x: -18.17, z: edge * 4 })
            tick(m)
            assert.equal(m.restartKind, 'goalKick')
            const target = m.passPreview(0, z)
            assert.equal(target, z === edge ? 0 : 1)
            m.update(1 / 144, {
              x: 0, z, shoot: gesture === 'shoot' || gesture === 'boost',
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
  assert.equal(trials, 720)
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

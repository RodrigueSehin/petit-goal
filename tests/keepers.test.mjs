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
    x: sign * (14 - d), z: 0, vx: sign * speed * d / norm, vz: target * speed / norm, vy: height,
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

test('Petit Goal par défaut, trois dimensions de buts et trois joueurs par camp', () => {
  const standard = new Match()
  assert.equal(standard.options.rule, 'three')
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
        x: 13.81, z: edge * m.goalHalfWidth, y: edge ? 0.3 : m.crossbar, vx: 12,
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
      assert.ok(m.players[2].x < -10.7 && m.players[5].x > 10.7)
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
    tick(m, { x: 1, z: 1, shoot, boost: shoot, pass: !shoot })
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
  assert.ok(m.players[2].x < -10.7)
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
  assert.equal(m.ball.x, 10.7)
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
    x: lateral ? 2 : edge * 13.66, z: lateral ? edge * 7.66 : 4,
    fx: lateral ? 0 : edge, fz: lateral ? edge : 0, think: 1,
  })
  Object.assign(m.ball, { x: lateral ? 2 : edge * 14.17, z: lateral ? edge * 8.17 : 4 })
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
        tick(m, { shoot: true, boost: true })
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
  Object.assign(m.players[3], { x: -12.22, z: 0, think: 0 })
  assert.deepEqual(advance(m, 359), [])
  assert.ok(m.players[3].x > -10.7)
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
      Object.assign(m.players[0], { x: 6, z: 0 })
      Object.assign(m.ball, { x: 6.61, z: 0 })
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

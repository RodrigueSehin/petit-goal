import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, side } from '../src/match.ts'

const game = (rule = 'timed', difficulty = 1, seed = 7) =>
  new Match({ rule, difficulty, seed, control: 'team' })
const tick = (m, k = {}, dt = 1 / 120) => m.update(dt, {
  x: 0, z: 0, sprint: false, pass: false, shoot: false, swap: false, ...k,
})

test('trois joueurs de champ dans les quatre règles, les gardiens viennent en plus', () => {
  for (const rule of ['timed', 'sunday', 'mini', 'three']) {
    const m = game(rule)
    const big = rule === 'timed' || rule === 'sunday'
    assert.equal(m.players.length, big ? 8 : 6)
    assert.equal(m.trainingSpeed.length, m.players.length)
    for (const team of [0, 1]) {
      const members = m.players.filter(p => p.team === team)
      const field = members.filter(p => !m.isKeeper(p.id))
      const ids = team === 0 ? [0, 1, big ? 6 : 2] : [3, 4, big ? 7 : 5]
      assert.deepEqual(field.map(p => p.id), ids)
      assert.ok(members.every(p => side(p.id) === team))
      assert.equal(members.filter(p => m.isKeeper(p.id)).length, Number(big))
    }
    assert.ok(m.awaitingKickoff)
    assert.equal(m.placeForTraining(7, 0, 0), false)
    assert.equal(m.placeForTraining(6, 0, 0), big)
    if (big) assert.ok(m.canBoost && m.active === 6 && m.owner === 6)
  }
})

test('LN peut orienter sa première passe vers chacun des trois coéquipiers', () => {
  for (const [x,z,id] of [[-1,0,2],[0,-1,1],[0,1,6]]) {
    const m = game()
    assert.equal(m.passPreview(x,z), id)
    tick(m, { x, z, pass: true })
    assert.equal(m.receiver, id)
    assert.equal(m.active, id)
    for (let i = 0; i < 220 && m.owner < 0; i++) tick(m, {x,z})
    assert.equal(m.owner, id)
    assert.equal(m.active, id)
    assert.ok(m.canBoost && m.passPreview(0,0) >= 0)
    if (id === 6) {
      tick(m, { shoot: true, boost: true })
      assert.deepEqual(m.events, ['kick','boost'])
      assert.equal(m.boostPlayer, 6)
    }
  }
})

test('après la passe en retrait, les huit directions répondent sans sprint ni relance imposée', () => {
  for (const fps of [30, 60, 144]) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    if (!x && !z) continue
    const m = game('sunday', 2)
    tick(m, { x: -1, pass: true }, 1 / fps)
    for (let i = 0; i < fps * 2 && m.owner !== 2; i++) tick(m, { x: -1 }, 1 / fps)
    assert.ok(m.keeperRoaming(2) && m.owner === 2 && m.keeperRelease === 0)
    // Le recul tout droit exige un recentrage. Une diagonale est un
    // nouveau choix et doit répondre aussitôt, même sur un clavier.
    if (x === -1 && !z) tick(m, {}, 1 / fps)
    const p = m.players[2], origin = { x: p.x, z: p.z }
    for (let step = 0; step < fps * 0.1; step++) tick(m, { x, z }, 1 / fps)
    if (x) assert.ok((p.x - origin.x) * x > 0.1)
    if (z) assert.ok((p.z - origin.z) * z > 0.1)
    assert.ok(m.active === 2 && m.owner === 2)
  }
})

test('Nono et Grâce peuvent obtenir un penalty, même si le tacleur porte lui aussi un nouvel indice', () => {
  for (const team of [0, 1]) {
    const m = game('timed', 2, 0)
    const dir = team === 0 ? 1 : -1
    const attacker = m.players[6 + team], defender = m.players[7 - team]
    m.owner = attacker.id
    m.active = 6
    Object.assign(attacker, { x: dir * 16.9, z: 0, fx: dir, fz: 0, think: 0.7 })
    Object.assign(m.ball, { x: dir * 17.51, z: 0 })
    Object.assign(defender, { x: dir * 15.46, z: 0, fx: dir, fz: 0, vx: dir * 5.8 })
    for (let i = 0; i < 35 && !m.restartKind; i++) tick(m, { shoot: team === 1 && i === 0 })
    assert.equal(m.restartKind, 'penalty')
    assert.equal(m.restartTeam, team)
    assert.equal(m.restartPlayer, attacker.id)
    assert.equal(m.keeper, team === 0 ? 5 : 2)
    assert.equal(m.active, team === 0 ? attacker.id : m.keeper)
    assert.ok(m.players.every(p => Number.isFinite(p.x + p.z)))
  }
})

test('en séance, les trois joueurs de champ passent avant chaque gardien, puis le cycle reprend', () => {
  const m = new Match({rule:'timed',difficulty:1,seed:404,control:'team',classicPenalties:true})
  m.score.fill(1)
  assert.ok(m.startShootoutForTesting())
  const shooters = []
  for (let i = 0; i < 720 && m.phase !== 'end'; i++) {
    const id = m.restartPlayer
    if (m.restartKind === 'penalty') {
      const positions = m.players.map(p => [p.x,p.z].join(','))
      assert.equal(new Set(positions).size, 8)
      assert.ok(m.players.every(p => Number.isFinite(p.x + p.z)))
      assert.equal(side(id), m.restartTeam)
      assert.notEqual(side(id), side(m.keeper))
    }
    tick(m, m.restartTeam === 0 ? {x: 1, shoot: true} : {}, 0.25)
    if (m.events.includes('kick')) shooters.push(id)
  }
  assert.deepEqual(shooters, [0,3,1,4,6,7,2,5,0,3,1,4,6,7,2,5,0,3,1,4])
  assert.deepEqual(m.penaltyShots,[10,10])
  assert.equal(m.phase, 'end')
})

function outside(m, owner, line, edge) {
  m.owner = owner
  const touch = line === 'z'
  const limit = touch ? m.pitch.halfWidth : m.pitch.halfLength
  const x = touch ? 0 : edge * (limit - 0.34)
  const z = touch ? edge * (limit - 0.34) : 4
  Object.assign(m.players[owner], {x,z,fx:touch ? 0 : edge,fz:touch ? edge : 0,think:1})
  Object.assign(m.ball, {x,z,[line]:edge * (limit + 0.17)})
  tick(m)
  assert.deepEqual(m.events,['out'])
}

test('touches et corners, deux appels distincts pour Nono et Grâce, gardiens en place', () => {
  for (const team of [0,1]) for (const kind of ['throw','corner']) {
    const m = game()
    const edge = team ? -1 : 1, id = 6 + team
    Object.assign(m.players[id], { x: kind === 'throw' ? 0 : edge * 19, z: kind === 'throw' ? edge * 10 : 4 })
    outside(m, 7 - team, kind === 'throw' ? 'z' : 'x', edge)
    assert.equal(m.restartKind, kind)
    assert.equal(m.restartPlayer, id)
    assert.equal(m.restartTeam, team)
    const calls = m.players.filter(p => p.team === team && p.id !== id && !m.isKeeper(p.id))
    assert.equal(calls.length, 2)
    assert.ok(Math.abs(calls[0].x - calls[1].x) > 2)
    assert.ok(m.players[2].x < -19 && m.players[5].x > 19)
    for (let i = 0; i < 300 && m.restartKind; i++) tick(m, {pass:true})
    assert.deepEqual(m.events, ['pass'])
    assert.ok(calls.some(p => p.id === m.receiver))
  }
})

test('six mètres, le couloir central atteint Nono des deux côtés de la cage', () => {
  for (const edge of [-1,1]) for (const level of [0,1,2]) {
    const m = game('timed',level)
    m.owner = 7
    Object.assign(m.players[7], {x:-20.66,z:4*edge,fx:-1,fz:0,think:1})
    Object.assign(m.ball, {x:-21.17,z:4*edge})
    tick(m)
    assert.equal(m.restartKind,'goalKick')
    assert.equal(m.passPreview(1,0),6)
    tick(m,{pass:true,x:1})
    assert.equal(m.receiver,6)
    for(let i=0;i<240&&m.owner<0;i++)tick(m)
    assert.equal(m.owner,6)
    assert.equal(m.active,6)
  }
})

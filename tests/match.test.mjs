import test from 'node:test'
import assert from 'node:assert/strict'
import { DURATION, EXTRA_TIME, Match, PITCH } from '../src/match.ts'

const create = (options = {}) => new Match({ difficulty: 1, control: 'team', rule: 'three', seed: 7, ...options })
const input = (keys = {}) => ({ x: 0, z: 0, pass: false, shoot: false, sprint: false, swap: false, ...keys })

function advance(m, seconds, keys = {}, fps = 60) {
  const actions = []
  for (let frame = 0; frame < Math.round(seconds * fps); frame++) {
    m.update(1 / fps, input(keys))
    actions.push(...m.events)
  }
  return actions
}

// Situation d’entraînement. Le jeu doit ensuite calculer le tir, le but et la remise au centre.
function shootOnEmptyGoal(m) {
  m.owner = m.active = 0
  Object.assign(m.players[0], { x: 8, z: 0 })
  Object.assign(m.ball, { x: 8.6, z: 0 })
  for (const p of m.players.slice(3)) Object.assign(p, { x: p.id, z: p.id % 2 ? -6 : 6 })
  m.update(1 / 60, input({ shoot: true }))
  assert.deepEqual(m.events, ['kick'])
  assert.equal(m.owner, -1)
  assert.ok(m.players[0].kick > 0 && m.ball.vx > 0 && m.ball.vy > 0)
  assert.deepEqual(advance(m, 0.45), ['goal'])
  assert.equal(m.phase, 'goal')
  assert.ok(m.ball.x >= PITCH.halfLength + PITCH.radius)
  assert.equal(m.scorer, 0)
}

test('3 contre 3, caméra latérale, joueur actif et accélération', () => {
  const m = create()
  assert.deepEqual(m.players.map(p => p.team), [0, 0, 0, 1, 1, 1])
  assert.equal(m.active, m.owner)
  assert.equal(m.ball.y, 0.18)
  const slow = create()
  const x = m.players[0].x
  advance(m, 0.25, { x: 1, sprint: true })
  advance(slow, 0.25, { x: 1 })
  assert.ok(m.players[0].x > slow.players[0].x && slow.players[0].x > x)
  assert.ok(m.ball.x > m.players[0].x)
})

test('le pas fixe donne la même trajectoire à 30, 60 et 144 images/s', () => {
  function scenario(fps) {
    const m = create()
    const actions = advance(m, 0.5, { x: 1, z: 0.58, sprint: true }, fps)
    actions.push(...advance(m, 10, {}, fps))
    return [m.players, m.ball, m.score, m.active, m.owner, m.time, actions]
  }
  assert.deepEqual(scenario(30), scenario(60))
  assert.deepEqual(scenario(144), scenario(60))
})

test('un appui bref avant le premier pas de simulation ne se perd pas', () => {
  const m = create()
  m.update(0.002, input({ pass: true }))
  assert.deepEqual(m.events, [])
  m.update(0.007, input())
  assert.deepEqual(m.events, ['pass'])
  m.update(1 / 30)
  assert.deepEqual(m.events, [])
})

test('la passe choisit le bon partenaire et le suit même si la direction reste appuyée', () => {
  for (const z of [-1, 1]) {
    const m = create()
    const id = z < 0 ? 1 : 2
    m.update(1 / 60, input({ z, pass: true }))
    assert.deepEqual(m.events, ['pass'])
    assert.equal(m.owner, -1)
    assert.equal(m.active, id)
    assert.equal(m.receiver, id)
    advance(m, 0.8, { z })
    assert.equal(m.owner, id)
    assert.equal(m.receiver, -1)
  }
})

test('contrôle individuel, appel de balle et absence de bascule', () => {
  const m = create({ control: 'solo' })
  m.update(1 / 60, input({ pass: true, z: -1 }))
  advance(m, 0.7)
  assert.equal(m.owner, 1)
  assert.equal(m.active, 0)
  m.update(1 / 60, input({ pass: true, swap: true }))
  const actions = [...m.events, ...advance(m, 0.32)]
  assert.ok(actions.includes('pass'))
  assert.equal(m.receiver, 0)
  assert.equal(m.active, 0)
})

test('changement manuel en défense, pressing et tacle', () => {
  const m = create()
  m.owner = 3
  m.update(1 / 60, input({ swap: true }))
  assert.notEqual(m.active, 0)
  const p = m.players[m.active]
  m.update(1 / 60, input({ pass: true }))
  assert.ok(p.press > 0)
  m.update(1 / 60, input({ shoot: true }))
  assert.ok(p.lunge > 0 && p.cooldown > 0)
})

test('un but est compté une seule fois, puis les adversaires engagent', () => {
  const m = create()
  shootOnEmptyGoal(m)
  const time = m.time
  advance(m, 1)
  assert.equal(m.time, time)
  assert.deepEqual(m.score, [1, 0])
  assert.deepEqual(advance(m, 0.8), [])
  assert.equal(m.phase, 'play')
  assert.equal(m.owner, 3)
  assert.equal(m.active, 0)
  assert.deepEqual(m.score, [1, 0])
})

test('premier à trois, 2-0 exact du dimanche et match au chrono sont distincts', () => {
  for (const [rule, initial, expected] of [
    ['three', [1, 0], 'play'], ['three', [2, 1], 'end'],
    ['sunday', [1, 0], 'end'], ['sunday', [2, 1], 'play'],
    ['timed', [2, 1], 'play'],
  ]) {
    const m = create({ rule })
    m.score.splice(0, 2, ...initial)
    shootOnEmptyGoal(m)
    const actions = advance(m, 1.9)
    assert.equal(m.phase, expected, rule)
    if (expected === 'end') {
      assert.deepEqual(actions, ['end'])
      const before = [...m.score]
      assert.deepEqual(advance(m, 0.6, { shoot: true }), [])
      assert.deepEqual(m.score, before)
    }
  }
})

test('les deux poteaux, la barre et les limites du terrain renvoient la balle', () => {
  for (const side of [-1, 1]) {
    for (const [z, y] of [[1.75, 0.18], [-1.75, 0.18], [0.5, 1.39]]) {
      const m = create()
      m.owner = -1
      Object.assign(m.ball, { x: 13.81 * side, z, y, vx: 10 * side })
      m.update(1 / 60)
      assert.deepEqual(m.events, ['post'])
      assert.deepEqual(m.score, [0, 0])
      assert.ok(m.ball.vx * side < 0)
    }
    const m = create()
    m.owner = -1
    Object.assign(m.ball, { x: 2, z: 7.81 * side, vz: 6 * side })
    m.update(1 / 60)
    assert.ok(m.ball.vz * side < 0)
  }
})

test('le ballon entier doit franchir la ligne de but', () => {
  const m = create()
  m.owner = -1
  Object.assign(m.ball, { x: -14.02, vx: -4 })
  m.update(1 / 60)
  assert.equal(m.phase, 'play')
  m.update(0.08)
  assert.equal(m.phase, 'goal')
  assert.deepEqual(m.score, [0, 1])
  assert.equal(m.scorer, 1)
})

test('la prolongation au but en or peut aussi se terminer par un nul', () => {
  for (const sudden of [false, true]) {
    const m = create({ rule: 'timed' })
    // Avancer le chronomètre sur une situation stable en maintenant la balle au milieu.
    for (let i = 0; i < DURATION * 4; i++) {
      for (const p of m.players.slice(3)) Object.assign(p, { x: 9 + p.id * 0.8, z: 0 })
      m.update(0.25)
    }
    assert.equal(m.time, DURATION)
    assert.equal(m.phase, 'play')
    if (sudden) {
      shootOnEmptyGoal(m)
      advance(m, 2)
      assert.deepEqual(m.score, [1, 0])
    } else {
      for (let i = 0; i < EXTRA_TIME * 4; i++) {
        for (const p of m.players.slice(3)) Object.assign(p, { x: 9 + p.id * 0.8, z: 0 })
        m.update(0.25)
      }
      assert.deepEqual(m.score, [0, 0])
      assert.equal(m.time, DURATION + EXTRA_TIME)
    }
    assert.equal(m.phase, 'end')
  }
})

test('les IA pressent à des vitesses différentes, frappent, marquent et terminent un vrai match', () => {
  let previous = 0
  for (const difficulty of [0, 1, 2]) {
    const m = create({ difficulty })
    advance(m, 0.32)
    const speed = -m.players[3].vx
    assert.ok(speed > previous)
    previous = speed
    const actions = advance(m, 115)
    assert.ok(actions.includes('tackle'))
    assert.ok(actions.includes('pass'))
    assert.ok(actions.includes('kick'))
    assert.equal(actions.filter(event => event === 'goal').length, 3)
    assert.equal(m.phase, 'end')
    assert.deepEqual(m.score, [0, 3])
  }
})

test('en défense, la direction de la commande de changement sélectionne le côté demandé', () => {
  for (const z of [-1, 1]) {
    const m = create()
    m.owner = 3
    m.update(1 / 60, input({ z, swap: true }))
    assert.equal(m.active, z < 0 ? 1 : 2)
    advance(m, 0.35)
    assert.equal(m.active, z < 0 ? 1 : 2)
  }
})

test('une passe en travers ne traverse pas un défenseur placé dans sa course', () => {
  const m = create()
  Object.assign(m.players[3], { x: -1.2, z: -1.2 })
  m.update(1 / 60, input({ pass: true, z: -1 }))
  assert.equal(m.receiver, 1)
  const events = advance(m, 0.22)
  assert.ok(events.includes('tackle'))
  assert.equal(m.owner, 3)
  assert.equal(m.receiver, -1)
  assert.equal(m.score[0], 0)
})

test('une commande de tir juste avant la réception permet la reprise en première intention', () => {
  const m = create()
  m.update(1 / 60, input({ pass: true, z: -1 }))
  advance(m, 0.4)
  assert.equal(m.owner, -1)
  m.update(1 / 60, input({ shoot: true }))
  assert.ok(advance(m, 0.25).includes('kick'))
  assert.ok(m.players[1].kick > 0)
})

// Campagne longue facultative, reproductible sans affichage ni contrôleur.
if (process.env.PETIT_GOAL_SOAK === '1') {
  test('180 matchs au chrono, sans entrée humaine et sans erreur numérique', () => {
    for (const control of ['team', 'solo']) {
      for (const difficulty of [0, 1, 2]) {
        const goals = [0, 0]
        for (let seed = 0; seed < 30; seed++) {
          const m = create({ control, difficulty, seed, rule: 'timed' })
          for (let frame = 0; frame < 360 * 60 && m.phase !== 'end'; frame++) {
            m.update(1 / 60)
            assert.ok(m.players.every(p => Number.isFinite(p.x + p.z + p.vx + p.vz + p.fx + p.fz)))
            assert.ok(Number.isFinite(m.ball.x + m.ball.y + m.ball.z))
            assert.ok(m.active >= 0 && m.active < 3)
            if (control === 'solo') assert.equal(m.active, 0)
          }
          assert.equal(m.phase, 'end')
          goals[0] += m.score[0]
          goals[1] += m.score[1]
        }
        console.log(control, difficulty, 'buts cumulés', goals)
      }
    }
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { layout } from '../src/layout.ts'

const idle = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }
const create = (rule, seed = 7) => new Match({ difficulty: 1, control: 'team', rule, seed })

test('Maracana : 6 contre 6, sans gardien, sur 44 × 22 avec des cages de 3 × 2', () => {
  const m = create('maracana')
  assert.equal(m.players.length, 12)
  assert.equal(m.players.filter(p => p.team === 0).length, 6)
  assert.equal(m.players.filter(p => p.team === 1).length, 6)
  assert.equal(m.hasKeepers, false)
  assert.equal(m.pitch.halfLength * 2, 44)
  assert.equal(m.pitch.halfWidth * 2, 22)
  assert.equal(m.pitch.goalHalfWidth * 2, 3)
  assert.equal(m.pitch.crossbar, 2)
  assert.equal(layout.size, 6)
  assert.equal(m.rules.halves, true)
})

test('Maracana : 90 secondes de jeu sans valeur invalide ni joueur hors du terrain', () => {
  const m = create('maracana')
  let outside = 0, goals = 0
  for (let i = 0; i < 120 * 90; i++) {
    const keys = i < 240 ? { ...idle, x: 1 } : { ...idle, pass: i % 90 === 0, shoot: i % 400 === 0 }
    m.update(1 / 120, keys)
    for (const e of m.events) if (e === 'goal') goals++
    for (const p of m.players) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z), 'position finie')
      outside = Math.max(outside, Math.abs(p.x) - m.pitch.halfLength, Math.abs(p.z) - m.pitch.halfWidth)
    }
    assert.ok(Number.isFinite(m.ball.x) && Number.isFinite(m.ball.z), 'ballon fini')
  }
  assert.ok(outside < 0.6, `joueur hors du terrain de ${outside}`)
  assert.ok(goals > 0, 'au moins un but en 90 s')
})

test('Le 3 contre 3 reprend ses repères après un match de Maracana', () => {
  create('maracana')
  const m = create('mini')
  assert.equal(layout.size, 3)
  assert.equal(m.players.length, 6)
})

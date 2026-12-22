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

import { inZone, outOfZone } from '../src/maracanaZones.ts'

test('Maracana : la zone de 6 m suit l\'ouverture de la cage, comme au handball', () => {
  const X = 22, post = 1.5
  assert.ok(inZone(20, 0, 1, X, post, 6), '2 m devant la cage')
  assert.ok(!inZone(15.5, 0, 1, X, post, 6), '6,5 m devant la cage')
  assert.ok(inZone(21, 5, 1, X, post, 6), 'sur le côté, à 3,5 m du montant')
  assert.ok(!inZone(21, 8, 1, X, post, 6), 'à 6,5 m du montant')
  assert.ok(inZone(-20, 0, -1, X, post, 6), 'cage de gauche')
  const out = outOfZone(20, 0, 1, X, post, 6.4)
  assert.ok(Math.abs(out.x - (X - 6.4)) < 1e-9 && out.z === 0, 'projeté sur le bord')
})

test('Maracana : un défenseur dans sa zone de 6 m provoque un penalty central', () => {
  const m = create('maracana')
  m.update(1 / 60, { ...idle, x: 1 })
  for (let i = 0; i < 120 * 3; i++) m.update(1 / 120, idle)
  const defender = m.players.find(p => p.team === 1)
  defender.x = 21; defender.z = 0
  let foul = false
  for (let i = 0; i < 20; i++) {
    m.update(1 / 120, idle)
    if (m.events.includes('zone')) foul = true
  }
  assert.ok(foul, 'entrée en zone signalée')
  assert.equal(m.restartKind, 'penalty')
  assert.equal(m.ball.x, 0, 'tiré depuis le centre')
  assert.equal(m.restartTeam, 0, 'accordé à l\'équipe adverse')
})

test('Maracana : le penalty central se joue sans valeur invalide et se termine', () => {
  const m = create('maracana')
  m.update(1 / 60, { ...idle, x: 1 })
  for (let i = 0; i < 120 * 3; i++) m.update(1 / 120, idle)
  const defender = m.players.find(p => p.team === 1)
  defender.x = 21; defender.z = 0
  let ended = false
  for (let i = 0; i < 120 * 30; i++) {
    m.update(1 / 120, { ...idle, shoot: m.restartKind === 'penalty' })
    for (const p of m.players) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z))
    if (m.phase === 'goal' || (!m.restartKind && !m.penaltyActive && i > 240)) { ended = true; break }
  }
  assert.ok(ended, 'le penalty se résout')
})

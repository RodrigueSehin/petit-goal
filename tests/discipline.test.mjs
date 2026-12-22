import test from 'node:test'
import assert from 'node:assert/strict'
import { Discipline, GRADE, OUT_SECONDS } from '../src/discipline.ts'
import { Match } from '../src/match.ts'

const idle = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }

test('Discipline : la faute technique compte pour l\'équipe, deux avertissements valent une exclusion', () => {
  const d = new Discipline(12)
  d.give(1, 0, GRADE.tech, 10, 1)
  d.give(2, 0, GRADE.tech, 20, 1)
  d.give(7, 1, GRADE.tech, 25, 1)
  assert.deepEqual(d.teamFouls, [2, 1])
  assert.equal(d.isAway(1), false)
  assert.equal(d.give(3, 0, GRADE.warn, 30, 1).length, 1)
  const second = d.give(3, 0, GRADE.warn, 80, 1)
  assert.deepEqual(second.map(c => c.grade), [GRADE.warn, GRADE.out])
  assert.equal(d.isAway(3), true)
  d.newHalf()
  assert.deepEqual(d.teamFouls, [0, 0])
})

test('Discipline : le décompte de l\'exclusion rend le corps au jeu', () => {
  const d = new Discipline(12)
  d.give(4, 0, GRADE.out, 5, 1)
  assert.equal(d.away[4], OUT_SECONDS)
  let back = []
  for (let t = 0; t < OUT_SECONDS * 60 + 5 && !back.length; t++) back = d.tick(1 / 60)
  assert.deepEqual(back, [4])
  assert.equal(d.isAway(4), false)
})

function duel() {
  const m = new Match({ difficulty: 1, control: 'team', rule: 'maracana', seed: 7 })
  m.update(1 / 60, { ...idle, x: 1 })
  for (let i = 0; i < 120 * 3; i++) m.update(1 / 120, idle)
  const victim = m.players.find(p => p.team === 1 && p.id !== 11)
  const tackler = m.players[m.active]
  victim.x = 0; victim.z = 0; victim.vx = victim.vz = 0
  Object.assign(m.ball, { x: -.5, z: 0, vx: 0, vz: 0, y: .2 })
  m.owner = victim.id
  tackler.x = -1.3; tackler.z = 0; tackler.fx = 1; tackler.fz = 0
  return { m, victim, tackler }
}

test('Maracana : un tacle est une faute, le porteur garde le ballon et le tacleur est sanctionné', () => {
  const { m, victim, tackler } = duel()
  let carded = false
  for (let i = 0; i < 120 * 2 && !carded; i++) {
    m.update(1 / 120, { ...idle, shoot: i < 30, x: 1 })
    if (m.events.includes('grade')) carded = true
  }
  assert.ok(carded, 'sanction délivrée')
  assert.equal(m.lastCard.id, tackler.id)
  assert.equal(m.lastCard.grade, GRADE.tech)
  assert.equal(m.discipline.teamFouls[tackler.team], 1)
  assert.notEqual(m.players[m.owner]?.team, tackler.team, 'le ballon n\'est pas pris')
  assert.equal(m.discipline.isAway(tackler.id), false)
})

test('Maracana : une exclusion retire le joueur du terrain pendant le décompte', () => {
  const { m, tackler } = duel()
  // Deux avertissements en glissade, déclenchés directement par le moteur.
  m.discipline.give(tackler.id, tackler.team, GRADE.out, 0, 1)
  for (let i = 0; i < 120; i++) m.update(1 / 120, idle)
  assert.ok(Math.abs(tackler.z) > m.pitch.halfWidth, 'à la zone de remplacement')
  assert.notEqual(m.active, tackler.id, 'ne reste pas le joueur actif')
  const near = m.players.filter(p => p.team === tackler.team && !m.discipline.isAway(p.id))
  assert.equal(near.length, 5)
})

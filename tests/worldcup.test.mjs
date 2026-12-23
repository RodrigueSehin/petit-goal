import test from 'node:test'
import assert from 'node:assert/strict'
import { startCup, record, nextMatch, standings, qualifiers, winner, simulate } from '../src/maracana/competition.ts'
import { drawGroups } from '../src/maracana/draw.ts'

const seeded = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)

function run(seed, results) {
  const rand = seeded(seed)
  const cup = startCup('civ', 1, 0, drawGroups(rand))
  let played = 0
  for (let guard = 0; guard < 20 && nextMatch(cup); guard++) {
    const r = results(played++)
    record(cup, r.score, r.pens ?? null, rand)
  }
  return { cup, played }
}

test('Coupe du Monde : 36 matchs de poule puis 15 de phase finale, un champion', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const { cup } = run(seed, i => ({ score: [i % 3, 1] }))
    assert.equal(cup.stage, 'done')
    assert.ok(cup.champion)
    assert.equal(cup.fixtures.flat().filter(f => f.score).length, 36)
    assert.deepEqual(cup.rounds.map(r => r.length), [8, 4, 2, 1])
    assert.ok(cup.rounds.flat().every(f => winner(f)), 'chaque match de phase finale a un vainqueur')
    const r16 = cup.rounds[0].flatMap(f => [f.a, f.b])
    assert.equal(new Set(r16).size, 16)
  }
})

test('Coupe du Monde : gagner tous ses matchs mène au titre', () => {
  const { cup, played } = run(5, () => ({ score: [4, 0] }))
  assert.equal(cup.champion, 'civ')
  assert.equal(played, 3 + 4)
  assert.equal(cup.out, false)
})

test('Coupe du Monde : perdre ses trois matchs élimine et la suite se joue sans le joueur', () => {
  const { cup, played } = run(9, () => ({ score: [0, 3] }))
  assert.equal(played, 3)
  assert.equal(cup.out, true)
  assert.equal(cup.stage, 'done')
  assert.notEqual(cup.champion, 'civ')
  const g = cup.groups.findIndex(g => g.includes('civ'))
  assert.equal(standings(cup, g).at(-1).id, 'civ')
})

test('Coupe du Monde : classements et meilleurs troisièmes', () => {
  const { cup } = run(3, () => ({ score: [2, 2] }))
  for (let g = 0; g < 6; g++) {
    const rows = standings(cup, g)
    assert.equal(rows.length, 4)
    assert.ok(rows.every(r => r.played === 3))
    for (let i = 1; i < 4; i++) assert.ok(rows[i - 1].points >= rows[i].points)
  }
  const q = qualifiers(cup)
  assert.equal(q.seeds.length, 16)
  assert.equal(q.thirds.length, 4)
})

test('Coupe du Monde : une égalité en phase finale se règle aux tirs au but', () => {
  const rand = seeded(11)
  for (let i = 0; i < 200; i++) {
    const r = simulate('civ', 'qat', rand, true)
    if (r.score[0] === r.score[1]) assert.ok(r.pens && r.pens[0] !== r.pens[1])
    else assert.equal(r.pens, null)
  }
  const { cup } = run(7, i => i < 3 ? { score: [3, 0] } : { score: [1, 1], pens: [4, 3] })
  assert.equal(cup.rounds[0].find(f => f.a === 'civ' || f.b === 'civ').pens !== null, true)
})

import { Match } from '../src/match.ts'
import { matchRules } from '../src/matchRules.ts'

test('Maracana : la séance de tirs au but se joue sans gardien jusqu\'à un vainqueur', () => {
  const m = new Match({ difficulty: 1, control: 'team', rule: 'maracana', seed: 4, rules: matchRules('maracana', { penalties: true }, true) })
  assert.ok(m.startShootoutForTesting(), 'séance lancée')
  assert.equal(m.hasKeepers, false)
  const idle = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }
  for (let i = 0; i < 120 * 240 && m.phase !== 'end'; i++) {
    m.update(1 / 120, { ...idle, shoot: i % 60 === 0 }, { ...idle, shoot: i % 70 === 0 })
    for (const p of m.players) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z))
  }
  assert.equal(m.phase, 'end')
  assert.notEqual(m.penaltyScore[0], m.penaltyScore[1])
})

test('Palmarès : une coupe terminée compte, un titre est inscrit pour la nation', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  try {
    const { addCup, loadRecords } = await import('../src/maracana/records.ts')
    const won = run(5, () => ({ score: [4, 0] })).cup
    const lost = run(9, () => ({ score: [0, 3] })).cup
    addCup(won)
    addCup(won)
    addCup(lost)
    const r = loadRecords()
    assert.equal(r.played, 3)
    assert.equal(r.titles.civ, 2)
    assert.equal(r.finals, 2)
  } finally { delete globalThis.localStorage }
})

import { venueOf } from '../src/maracana/competition.ts'
import { STADIUMS, chooseStadium } from '../src/stadiums.ts'

test('Terrains : un terrain différent à chaque match, la finale au Palais du Maracana', () => {
  const ids = STADIUMS.map(s => s.id)
  assert.ok(ids.includes('salle'))
  const rand = seeded(21)
  const cup = startCup('civ', 1, 0, drawGroups(rand))
  const seen = []
  while (nextMatch(cup)) {
    const v = venueOf(cup, ids, 'salle')
    const last = nextMatch(cup).knockout && nextMatch(cup).round === 3
    assert.equal(v === 'salle', last, 'la salle est réservée à la finale')
    if (seen.length) assert.notEqual(v, seen.at(-1), 'jamais deux fois de suite le même terrain')
    seen.push(v)
    record(cup, [3, 0], null, rand)
  }
  assert.equal(seen.length, 7)
  assert.equal(new Set(seen).size, 7)
  for (let i = 0; i < 200; i++) assert.notEqual(chooseStadium('random'), 'salle')
})

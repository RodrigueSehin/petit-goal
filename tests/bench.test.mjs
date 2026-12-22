import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { Bench } from '../src/maracana/bench.ts'
import { nationSquads, matchPair } from '../src/maracana/squads.ts'
import { playNations, member, getLineup } from '../src/squads.ts'
import { GRADE, OUT_SECONDS } from '../src/discipline.ts'
import { startCup, record, startersOf } from '../src/maracana/competition.ts'
import { drawGroups } from '../src/maracana/draw.ts'

const idle = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }
function setup(starters) {
  playNations(matchPair(nationSquads[0], nationSquads[2]), starters ? [starters, [0, 1, 2, 3, 4, 5]] : undefined)
  const m = new Match({ difficulty: 1, control: 'team', rule: 'maracana', seed: 5 })
  m.update(1 / 60, { ...idle, x: 1 })
  return m
}

test('Endurance : courir et sprinter fatiguent, un joueur fatigué court moins vite', () => {
  try {
    const m = setup()
    const p = m.players[m.active]
    for (let i = 0; i < 120 * 40; i++) m.update(1 / 120, { ...idle, x: i % 600 < 300 ? 1 : -1, sprint: true })
    assert.ok(m.stamina[p.id] < 0.95, 'endurance entamée : ' + m.stamina[p.id])
    assert.ok(m.stamina.every(e => e >= 0 && e <= 1))
  } finally { playNations(null) }
})

test('Remplacement : le remplaçant prend le poste avec sa fraîcheur, le joueur sortant récupère au banc', () => {
  try {
    const m = setup()
    const bench = new Bench([], [false, false])
    m.stamina[2] = 0.3
    const out = getLineup(0)[2]
    assert.ok(bench.substitute(m, 0, 2, 7))
    assert.equal(getLineup(0)[2], 7)
    assert.equal(member(2).name, nationSquads[0].players[7].name)
    assert.equal(m.stamina[2], 1)
    assert.ok(m.techniques[2], 'geste du remplaçant')
    assert.equal(bench.energy[0][out], 0.3)
    bench.update(m, 60)
    assert.ok(bench.energy[0][out] > 0.3, 'récupération au banc')
    assert.equal(bench.substitute(m, 0, 3, 7), false, 'déjà sur le terrain')
  } finally { playNations(null) }
})

test('Exclusion : au bout du décompte, un remplaçant entre et le joueur exclu ne revient pas', () => {
  try {
    const m = setup()
    const bench = new Bench([], [false, false])
    const excluded = getLineup(0)[1]
    m.discipline.give(1, 0, GRADE.out, 0, 1)
    bench.update(m, 0)
    // La mi-temps et l'engagement suspendent le décompte : on relance le jeu au besoin.
    for (let i = 0; i < 120 * (OUT_SECONDS + 60) && getLineup(0)[1] === excluded; i++) {
      m.update(1 / 120, m.awaitingKickoff ? { ...idle, x: 1 } : idle)
      bench.update(m, 1 / 120)
    }
    assert.notEqual(getLineup(0)[1], excluded, 'un remplaçant est entré')
    assert.ok(bench.barred[0].has(excluded))
    assert.ok(bench.sentOff.has(excluded))
  } finally { playNations(null) }
})

test('IA : un joueur à bout est remplacé par un remplaçant frais', () => {
  try {
    const m = setup()
    const bench = new Bench([], [false, true])
    const before = getLineup(1).slice()
    for (let slot = 0; slot < 6; slot++) m.stamina[6 + slot] = 0.2
    bench.update(m, 1 / 120)
    assert.notDeepEqual(getLineup(1), before)
  } finally { playNations(null) }
})

test('Suspension : un joueur exclu manque le match suivant de la coupe', () => {
  const cup = startCup('civ', 1, 0, drawGroups(() => 0.3))
  record(cup, [1, 0], null, () => 0.4, [2])
  assert.deepEqual(cup.suspended, { 2: 1 })
  assert.ok(!startersOf(cup, 9).includes(2), 'suspendu hors des titulaires')
  record(cup, [1, 0], null, () => 0.4, [])
  assert.deepEqual(cup.suspended, {})
  assert.ok(startersOf(cup, 9).includes(2))
})

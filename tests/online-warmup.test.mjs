import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { applyFixture, selectedFixture } from '../src/fixture.ts'
import { enterRule, selectedStadium, setStadium } from '../src/squadPicker.ts'
import { STADIUMS } from '../src/stadiums.ts'

test('Un échauffement ou une recherche annulée garde le choix Terrain surprise', t => {
  const before = selectedStadium()
  t.after(() => setStadium(before))
  setStadium('random')
  assert.ok(STADIUMS[selectedFixture().ground])
  assert.equal(selectedStadium(), 'random')
})

test('Duel · l’affiche choisie par l’hôte remplace les valeurs par défaut du mode', t => {
  t.after(() => enterRule('timed'))
  enterRule('mini')
  const setup = selectedFixture()
  assert.deepEqual(setup, {home:11,away:12,ground:11})
  enterRule('timed')
  assert.deepEqual(selectedFixture(), {home:0,away:1,ground:10})
  assert.ok(applyFixture(setup))
  assert.equal(selectedStadium(), 'quartier')
  assert.equal(applyFixture({...setup,away:16}), false)
  assert.deepEqual(selectedFixture(), setup)
})

const dt = 1 / 120
const input = keys => ({x:0,z:0,pass:false,shoot:false,sprint:false,swap:false,...keys})
const create = rule => {
  const m = new Match({rule, stadium:'chezln', control:'team', difficulty:1, seed:7})
  m.startWarmup()
  return m
}

for (const rule of ['timed','mini']) {
  test(`Échauffement ${rule} · une seule équipe, passes et changement de joueur`, () => {
    const m = create(rule)
    assert.ok(m.warmup && m.training)
    assert.equal(m.awaitingKickoff, false)
    assert.equal(m.secondActive, -1)
    const home = m.players.filter(p => !p.team)
    assert.equal(home.filter(p => !m.isKeeper(p.id)).length, 3)
    assert.equal(home.filter(p => m.isKeeper(p.id)).length, rule === 'timed' ? 1 : 0)
    const rivals = m.players.filter(p => p.team)
    assert.ok(rivals.every(p => p.x > m.pitch.halfLength))
    for (const z of [-1,1]) {
      const sender = m.owner
      m.update(dt, input({pass:true,z}))
      const target = m.receiver
      assert.notEqual(target, sender)
      assert.equal(m.players[target].team, 0)
      assert.equal(m.active, target)
      for (let i=0; i<180 && m.owner<0; i++) m.update(dt)
      assert.equal(m.owner, target)
    }
    assert.ok(rivals.every(p => !p.vx && !p.vz && !p.think))
  })

  test(`Échauffement ${rule} · but vide, filet animé puis nouvel essai sans score`, () => {
    const m = create(rule)
    const report = structuredClone(m.report.data)
    for (let i=0; i<360; i++) m.update(dt, input({x:1,sprint:true}))
    assert.ok(m.ball.x > 12)
    m.update(dt, input({shoot:true}))
    assert.deepEqual(m.events, ['kick'])
    for (let i=0; i<120 && !m.warmupGoalTime; i++) {
      m.update(dt)
      assert.equal(m.events.length, 0)
    }
    assert.ok(m.ball.x > m.pitch.halfLength)
    assert.equal(m.warmupGoalTime, .65)
    assert.equal(m.phase, 'play')
    for (let i=0; i<78; i++) m.update(dt)
    assert.equal(m.warmupGoalTime, 0)
    assert.equal(m.ball.x, 0)
    assert.equal(m.owner, 0)
    m.update(dt, input({shoot:true}))
    assert.ok(m.events.includes('kick'))
    assert.deepEqual(m.score, [0,0])
    assert.deepEqual(m.report.data, report)
  })

  test(`Échauffement ${rule} · sorties rejouées sans ramasseur, attente au-delà de trois minutes`, () => {
    const m = create(rule)
    for (const edge of [{z:m.pitch.halfWidth+1},{x:m.pitch.halfLength+1,z:5}]) {
      m.update(dt, input({shoot:true}))
      Object.assign(m.ball, edge)
      m.update(dt)
      assert.equal(m.owner, 0)
      assert.equal(m.restartKind, null)
      assert.equal(m.retrieval, null)
      assert.equal(m.warmupGoalTime, 0)
    }
    for (let i=0; i<730; i++) m.update(.25)
    assert.equal(m.time, 0)
    assert.equal(m.phase, 'play')
    assert.equal(m.owner, 0)
    assert.equal(m.shootout, false)
    const real = new Match(m.options)
    assert.equal(real.warmup, false)
    assert.ok(real.awaitingKickoff)
    assert.ok(real.players.every(p => Math.abs(p.x) < real.pitch.halfLength))
  })
}

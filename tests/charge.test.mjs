import {delivered} from './delivery.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { Charge } from '../src/charge.ts'

const keys = input => ({ x: 0, z: 0, shoot: false, pass: false, swap: false, sprint: false, shootHeld: false, ...input })
function keeperBall() {
  const m = new Match({ difficulty: 1, rule: 'timed', seed: 7, control: 'team' })
  m.owner = 3
  Object.assign(m.players[3], { x: 0.34 - m.pitch.halfLength, z: 4, fx: -1, think: 1 })
  Object.assign(m.ball, { x: -m.pitch.halfLength - 0.17, z: 4 })
  m.update(1 / 120)
  assert.equal(m.restartKind, 'goalKick')
  delivered(m)
  return m
}

test('à 30, 60 et 144 Hz, le maintien produit une seule spéciale à 580 ms', () => {
  for (const fps of [30, 60, 144]) {
    const m = new Match()
    const power = new Charge()
    const pulses = []
    for (let i = 0; i < fps; i++) {
      const action = power.apply(m, keys({ shoot: i === 0, shootHeld: true }), 1 / fps)
      if (action.shoot) pulses.push([i + 1, action.boost])
      m.update(1 / fps, action)
    }
    assert.deepEqual(pulses, [[Math.ceil(fps * 0.58), true]])
    assert.ok(m.boostCooldown > 11)
    assert.equal(power.value, 0)
  }
})

test('sur sortie de but, un appui court dégage et un maintien déclenche Flèche dans le couloir annoncé', () => {
  for (const hold of [false, true]) {
    for (const z of [-1, 0, 1]) {
      const m = keeperBall(), power = new Charge()
      assert.ok(m.canBoost)
      const x = z === 0 ? 1 : 0
      const target = m.passPreview(x, z)
      assert.equal(target, z === 0 ? 6 : z > 0 ? 0 : 1)
      const events = []
      for (let i = 0; i < 110 && m.restartKind; i++) {
        const held = hold || i === 0
        const action = power.apply(m, keys({ x: held ? x : 0, z: held ? z : 0, shoot: i === 0, shootHeld: held }), 1 / 144)
        m.update(1 / 144, action)
        events.push(...m.events)
      }
      assert.deepEqual(events, hold ? ['pass', 'boost'] : ['pass'])
      assert.equal(m.receiver, target)
      assert.equal(m.active, target)
      assert.equal(m.boosted, hold)
      assert.equal(m.boostCooldown > 11, hold)
      assert.equal(m.canBoost, false)
    }
  }
})

test('la charge est indisponible au penalty et à la touche, une passe annule la charge en cours', () => {
  const pen = new Match()
  pen.startShootoutForTesting()
  const touch = new Match({ rule: 'three', difficulty: 1, control: 'team' })
  touch.startThrowForTesting()
  for (const m of [pen, touch]) {
    assert.equal(m.canBoost, false)
    const action = new Charge().apply(m, keys({ shoot: true, shootHeld: true }), 1 / 60)
    assert.ok(action.shoot && !action.boost)
  }
  const power = new Charge(), m = keeperBall()
  power.apply(m, keys({ shoot: true, shootHeld: true }), 0.2)
  const pass = power.apply(m, keys({ shoot: true, shootHeld: true, pass: true }), 0.4)
  assert.ok(pass.pass && !pass.shoot && !pass.boost)
  assert.equal(power.value, 0)
})

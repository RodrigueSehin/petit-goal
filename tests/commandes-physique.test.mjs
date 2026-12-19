import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'

const idle = { x: 0, z: 0, pass: false, shoot: false, sprint: false, swap: false }
const game = (rule = 'timed') => new Match({ rule, difficulty: 1, control: 'team', duo: 'versus', seed: 56 })

// À 144 Hz, la deuxième image déclenche le premier pas physique.
function playOnce(hz, command, rule = 'timed', restart = '') {
  const m = game(rule)
  m.restart(1)
  if (restart === 'penalty') m.penalty(1)
  else if (restart) m.out(restart, 1)
  m.update(1 / hz, idle, { ...idle, ...command })
  if (hz > 120) {
    assert.equal(m.events.length, 0)
    m.update(1 / hz, idle, idle)
  }
  return m
}

test('J2 · relâcher le stick entre deux pas conserve le destinataire et la trajectoire', () => {
  for (const rule of ['timed', 'mini']) {
    const preview = game(rule)
    preview.restart(1)
    const target = preview.passPreview(0, .9, true)
    assert.notEqual(target, preview.passPreview(0, 0, true))
    for (const type of ['pass', 'lob', 'through']) {
      const cmd = { [type]: true, z: .9 }
      const m = playOnce(144, cmd, rule)
      assert.deepEqual(m.events, ['pass'])
      assert.equal(m.receiver, target)
      assert.deepEqual(m.ball, playOnce(120, cmd, rule).ball)
    }
  }
})

test('J2 · la visée de la frappe ne maintient pas le déplacement après le relâchement', () => {
  for (const boost of [false, true]) {
    const cmd = { shoot: true, boost, z: .9 }
    const m = playOnce(144, cmd)
    assert.deepEqual(m.events, boost ? ['kick', 'boost'] : ['kick'])
    assert.deepEqual(m.ball, playOnce(120, cmd).ball)
    assert.equal(m.players[3].dz, 0)
    m.update(1 / 120, idle, idle)
    assert.deepEqual(m.events, [])
  }
})

test('J2 · la touche, la relance et le penalty direct gardent la visée de validation', () => {
  for (const [kind, cmd] of [
    ['throw', { pass: true, x: 1 }],
    ['goalKick', { pass: true, z: -.9 }],
    ['penalty', { shoot: true, x: .8 }]
  ]) {
    const live = playOnce(120, cmd, 'timed', kind)
    const released = playOnce(144, cmd, 'timed', kind)
    assert.equal(released.throwAim, live.throwAim, kind)
    assert.equal(released.receiver, live.receiver, kind)
    assert.deepEqual(released.ball, live.ball, kind)
  }
})

for (const seat of [0, 1]) {
  const away = seat ? 1 : -1
  const defense = () => {
    const m = game()
    m.restart(1 - seat)
    const p = m.players[seat ? m.secondActive : m.active]
    const attack = { ...idle, x: away }
    const tick = input => {
      const command = { ...idle, ...input }
      m.update(1 / 120, seat ? attack : command, seat ? command : attack)
    }
    return { m, p, tick }
  }

  test(`J${seat + 1} · seul un recul marqué interrompt le pressing assisté`, () => {
    const { p, tick } = defense()
    tick({ pass: true })
    for (const cmd of [{}, { x: away * .25 }, { z: 1 }, { x: -away }]) {
      tick(cmd)
      assert.ok(p.press > 0 && p.dx * away < 0)
    }
    tick({ x: away })
    assert.equal(p.press, 0)
    assert.ok(p.dx * away > 0)
    tick({})
    assert.equal(p.dx, 0)
  })

  test(`J${seat + 1} · le pressing prime sur un recul déjà maintenu au moment de l’appui`, () => {
    const { p, tick } = defense()
    tick({ pass: true, x: away })
    for (let i = 0; i < 16; i++) {
      tick({ x: away * .95, z: .05 })
      assert.ok(p.press > 0 && p.dx * away < 0)
    }
    tick({})
    tick({ x: away })
    assert.equal(p.press, 0)
    assert.ok(p.dx * away > 0)
  })

  test(`J${seat + 1} · annuler le pressing ne relance pas la course héritée du changement`, () => {
    const { m, tick } = defense()
    const id = seat ? 4 : 1
    const p = m.players[id]
    p.vx = -away
    tick({ pick: id, pass: true })
    assert.ok(p.press > 0 && p.dx * away < 0)
    tick({ x: away })
    assert.equal(p.press, 0)
    assert.ok(p.dx * away > 0)
  })

  test(`J${seat + 1} · le recul ne désengage pas un tacle`, () => {
    const { p, tick } = defense()
    tick({ shoot: true })
    tick({ x: away })
    assert.ok(p.lunge > 0 && p.press > 0 && p.dx * away < 0)
  })
}

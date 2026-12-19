import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { STADIUMS, puddles } from '../src/stadiums.ts'

const match = (rule, stadium = 'douala') => new Match({rule, stadium, difficulty:1, control:'team', seed:1999})
const forward = {x:1, z:0, sprint:true, pass:false, shoot:false, swap:false}

test('Douala · les quatre flaques freinent progressivement le porteur, davantage au sprint', () => {
  for (const rule of ['mini', 'timed']) for (const [x,z,rx] of puddles) {
    const losses = []
    for (const sprint of [false,true]) {
      const game = match(rule), runner = game.players[0]
      game.placeForTraining(0, x-rx-1.5, z)
      game.trainingSpeed.fill(0,1)
      const dry = .9 * (sprint ? 5.8 : 4.35)
      let low = dry
      for (let tick=0; tick<300 && runner.x<x+rx+.4; tick++) {
        const before = runner.vx, offset = runner.x-x
        game.update(1/120, {...forward,sprint})
        if (offset < -rx) continue
        assert.ok(Math.abs(runner.vx-before)<.05, 'aucun à-coup au bord')
        if (offset < -.1) assert.ok(runner.vx<=before)
        if (offset > .1) assert.ok(runner.vx>=before)
        low = Math.min(low,runner.vx)
      }
      assert.ok(runner.x > x+rx)
      assert.equal(runner.z,z)
      assert.equal(game.owner,0)
      assert.equal(runner.vx,dry)
      losses.push(1-low/dry)
    }
    assert.ok(losses[0]>.03 && losses[1]>losses[0]+.02 && losses[1]<.13)
  }
})

test('Douala · mêmes appuis des deux côtés, demi-tour et arrêt possibles dans l’eau', () => {
  const [x,z] = puddles[0]
  const game = match('timed')
  game.owner = -1
  const speeds = []
  for (const id of [0,1,3]) {
    const p = game.players[id], sign = id===3 ? -1 : 1
    Object.assign(p, {x,z, dx:0, dz:5.8*sign, vx:0, vz:5.8*sign})
    for (let n=0;n<4;n++) game.move(p)
    speeds.push(sign*p.vz)
    p.dz *= -1
    for (let n=0;n<20;n++) game.move(p)
    assert.ok(sign*p.vz<0)
    p.dz = 0
    for (let n=0;n<10;n++) game.move(p)
    assert.equal(p.vz,0)
    assert.equal(p.x,x)
  }
  assert.ok(speeds[0]<5.8)
  assert.equal(new Set(speeds).size,1)
})

test('Douala · le freinage attend le retour au sol après une esquive sautée', () => {
  const [x,z] = puddles[0], game = match('timed')
  game.owner = -1
  const runner = game.players[0]
  Object.assign(runner,{x,z,dx:5.8,vx:5.8,jump:true,dodge:.2})
  game.move(runner)
  assert.equal(runner.vx,5.8)
  runner.dodge = 0
  game.move(runner)
  assert.ok(runner.vx < 5.8)
})

test('Ailleurs, courir aux coordonnées des flaques ne change pas la vitesse du terrain', () => {
  for (const {id,run} of STADIUMS) {
    if (id==='douala') continue
    const game = match('mini',id)
    const runner = game.players[1]
    for (const [x,z] of puddles) {
      Object.assign(runner,{x,z,dx:5.8,vx:5.8*run})
      game.move(runner)
      assert.equal(runner.vx,5.8*run,id)
    }
  }
})

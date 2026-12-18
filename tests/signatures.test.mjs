import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, PITCH, side } from '../src/match.ts'
import { SIGNATURES } from '../src/signatures.ts'
const create = (seed = 7, rule = 'timed') => new Match({ difficulty: 2, seed, control: 'team', rule })
const keys = input => ({ x: 0, z: 0, shoot: false, pass: false, swap: false, sprint: false, shootHeld: false, ...input })
function tick(m, input = {}, dt = 1 / 120) { m.update(dt, keys(input)) }

function kick(m, id) {
  for (const p of m.players) {
    if (!m.isKeeper(p.id)) Object.assign(p, {
      x: (p.team === 0 ? -1 : 1) * (8 + (p.id >= 6 ? 2 : p.id % 3)), z: p.id >= 6 ? -2.4 : p.id % 3 ? 6 : -6,
      vx: 0, vz: 0, dx: 0, dz: 0, fx: p.team === 0 ? 1 : -1, fz: 0, think: 2,
    })
  }
  const dir = side(id) === 0 ? 1 : -1
  const keeper = m.isKeeper(id)
  const x = dir * (keeper ? 0.92 - m.pitch.halfLength : m.pitch.halfLength - 8)
  m.owner = id
  if (side(id) === 0) m.active = id
  Object.assign(m.players[id], { x, z: 0, think: 0, vx: 0, vz: 0 })
  Object.assign(m.ball, { x: x + dir * 0.61, z: 0, y: PITCH.radius, vx: 0, vy: 0, vz: 0 })
  tick(m, side(id) === 0 ? { shoot: true, boost: true, z: 0.65 } : {})
}

function redAction(id, seed) {
  const m = create(seed)
  for (const p of m.players.filter(q => q.team === 1)) p.think = 10
  // Engager pour que les quatre secondes préalables aux spéciales s'écoulent.
  tick(m, { x: 1 })
  for (let i = 0; i < 17; i++) m.update(0.25)
  kick(m, id)
  return m
}

test('les huit signatures ont des noms uniques et des effets décrits pour la présentation', () => {
  assert.equal(SIGNATURES.length, 8)
  assert.equal(new Set(SIGNATURES.map(s => s.name)).size, 8)
  for (const s of SIGNATURES) {
    assert.ok(s.name.length && s.effect.length)
    assert.match(s.color, /^#[0-9a-f]{6}$/i)
  }
})

test('Tonnerre et Banane se distinguent par la vitesse et la courbure réelles', () => {
  const curve = id => {
    const m = create(0)
    kick(m, id)
    assert.deepEqual(m.events, ['kick', 'boost'])
    assert.equal(m.boostPlayer, id)
    assert.ok(m.boosted && !m.canBoost)
    const { vx, vz } = m.ball
    for (let i = 0; i < 21; i++) tick(m)
    assert.ok(m.boosted && m.ball.x > 13)
    return { vx, curve: Math.abs(m.ball.vz - vz) }
  }
  const powerful = curve(0), bent = curve(1)
  assert.ok(powerful.vx > bent.vx + 3)
  assert.ok(powerful.curve > 1 && bent.curve > 2.5 * powerful.curve)
})

test('Flèche lance le coéquipier choisi, au but comme sur le terrain', () => {
  for (const rule of ['timed', 'sunday', 'three', 'mini']) {
    const m = create(0, rule)
    kick(m, 2)
    assert.deepEqual(m.events, ['pass', 'boost'])
    assert.equal(m.boostPlayer, 2)
    assert.equal(m.active, m.receiver)
    assert.equal(m.receiver, 1)
    const destination = m.receiver
    let top = 0
    for (let i = 0; i < 210 && m.owner < 0; i++) {
      tick(m)
      top = Math.max(top, m.ball.y)
    }
    assert.ok(top < 0.4)
    assert.equal(m.owner, destination)
    assert.equal(m.boosted, false)
  }
})

test('les adversaires déclenchent Canon, Feuille morte, Cloche et Vrille sur leur propre recharge', () => {
  // Chercher une décision de l’IA parmi des parties déterministes, sans
  // remplacer le générateur de nombres ni appeler une méthode privée.
  const ai = id => {
    const alternatives = Array.from({ length: 16 }, (_, seed) => redAction(id, seed))
    const m = alternatives.find(m => m.events.includes('boost'))
    assert.ok(m && alternatives.some(m => !m.events.includes('boost')))
    assert.equal(m.boostPlayer, id)
    assert.equal(m.boostCooldown, 0)
    assert.ok(m.boosted)
    return m
  }
  const direct = ai(3)
  assert.ok(direct.ball.vx < -27 && direct.ball.vy < 3)
  assert.deepEqual(direct.events, ['kick', 'boost'])
  const twist = ai(7)
  assert.ok(twist.ball.vx < -22 && twist.ball.vy > 3)
  assert.deepEqual(twist.events, ['kick', 'boost'])
  const lob = ai(4)
  assert.ok(lob.ball.vy > 5)
  let early = 0, late = 0
  for (let i = 0; i < 36; i++) {
    const vy = lob.ball.vy
    tick(lob)
    if (i === 4) early = (vy - lob.ball.vy) * 120
    if (i === 34) late = (vy - lob.ball.vy) * 120
  }
  assert.ok(early > 9 && early < 10 && late > 30)
  const high = ai(5)
  assert.deepEqual(high.events, ['pass', 'boost'])
  const receiver = high.receiver
  let ymax = 0
  for (let i = 0; i < 250 && high.owner < 0; i++) {
    tick(high)
    ymax = Math.max(ymax, high.ball.y)
  }
  assert.ok(ymax > 3)
  assert.equal(high.owner, receiver)
  assert.equal(high.boosted, false)
})

test('la Rasante reste basse et la Vrille enroule du côté inverse de la Banane', () => {
  function sample(id) {
    const {match,release} = Match.showcase(id)
    release()
    const start = match.ball.vz
    let height = 0
    for (let i = 0; i < 36; i++) {
      tick(match)
      assert.ok(match.boosted)
      height = Math.max(height, match.ball.y)
    }
    return {curve: match.ball.vz - start, height, speed: Math.abs(match.ball.vx)}
  }
  const ground = sample(6), twist = sample(7), bent = sample(1)
  assert.ok(ground.height < 0.26 && ground.speed > 25)
  assert.ok(twist.curve > 5 && bent.curve < -5)
  assert.ok(twist.height > 1 && twist.speed > bent.speed)
})

test('la recharge verte est commune, le second porteur peut toujours jouer un tir ordinaire', () => {
  const m = create(0)
  kick(m, 2)
  for (let i = 0; i < 200 && m.owner < 0; i++) tick(m)
  assert.equal(m.owner, 1)
  assert.ok(m.boostCooldown > 11 && !m.canBoost)
  tick(m, { shoot: true, boost: true })
  assert.deepEqual(m.events, ['kick'])
  assert.equal(m.boosted, false)
})

test('les huit aperçus déclenchent une seule fois le geste du personnage, sur un terrain indépendant',()=>{
  const original = new Match()
  const start = JSON.stringify(original)
  for (let id=0;id<8;id++) {
    const { match, release } = Match.showcase(id)
    assert.equal(match.owner,id)
    assert.equal(match.boosted,false)
    release()
    release()
    assert.equal(match.boostPlayer,id)
    const pass = id===2||id===5
    assert.deepEqual(match.events,[pass?'pass':'kick','boost'])
    const x = match.ball.x
    for(let j=0;j<220&&match.boosted&&match.phase==='play';j++) match.update(1/120)
    assert.ok(Math.abs(match.ball.x-x)>7)
    if(pass) assert.equal(match.owner,id===2?1:4)
  }
  assert.equal(JSON.stringify(original),start)
})

import { Showcase } from '../src/showcase.ts'
test('la galerie laisse voir le contrôle ou l’impact des huit spéciales à toute cadence',()=>{
  for(const rate of [13,30,60,144]){
    for(let id=0;id<8;id++){
      const clip=new Showcase(id)
      let peak=0,frames=0,landed=false
      while(!clip.finished && frames++ < 7*rate){
        clip.update(1/rate)
        assert.ok(clip.charge>=0&&clip.charge<=1)
        peak=Math.max(peak,clip.netTime)
        if(clip.match.owner===(id===2?1:4))landed=true
      }
      assert.ok(clip.finished&&frames<6*rate)
      if(id===2||id===5)assert.ok(landed)
      else if(id!==1)assert.ok(peak>.55)
    }
  }
})

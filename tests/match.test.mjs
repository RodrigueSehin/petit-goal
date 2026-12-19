import {overhead,projectTop} from '../src/camera.ts'
import {delivered,watchDelivery} from './delivery.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BOOST_COOLDOWN, CELEBRATION, DURATION, Match, PITCH, SMALL_PITCH } from '../src/match.ts'

const create = (options = {}) => new Match({ difficulty: 1, control: 'team', rule: 'mini', seed: 7, ...options })
const input = (keys = {}) => ({ x: 0, z: 0, pass: false, shoot: false, sprint: false, swap: false, ...keys })
// Pour les scénarios d’IA, une seule poussée vers le but à chaque engagement vert.
const firstTouch = m => m.awaitingKickoff ? input({ x: 1 }) : undefined

function advance(m, seconds, keys = {}, fps = 60) {
  const actions = []
  for (let frame = 0; frame < Math.round(seconds * fps); frame++) {
    m.update(1 / fps, input(keys))
    actions.push(...m.events)
  }
  return actions
}

// Situation d’entraînement. Le jeu doit ensuite calculer le tir, le but et la remise au centre.
function shootOnEmptyGoal(m) {
  m.owner = m.active = 0
  Object.assign(m.players[0], { x: m.pitch.halfLength - 6, z: 0 })
  Object.assign(m.ball, { x: m.pitch.halfLength - 5.4, z: 0 })
  for (const p of m.players.filter(q => q.team === 1)) Object.assign(p, { x: p.id, z: p.id % 2 ? -6 : 6 })
  m.update(1 / 60, input({ shoot: true }))
  assert.deepEqual(m.events, ['kick'])
  assert.equal(m.owner, -1)
  assert.ok(m.players[0].kick > 0 && m.ball.vx > 0 && m.ball.vy > 0)
  assert.deepEqual(advance(m, 0.45), ['goal'])
  assert.equal(m.phase, 'goal')
  assert.ok(m.ball.x >= m.pitch.halfLength + PITCH.radius)
  assert.equal(m.scorer, 0)
}

test('3 contre 3, caméra latérale, joueur actif et accélération', () => {
  const m = create()
  assert.deepEqual(m.players.map(p => p.team), [0, 0, 0, 1, 1, 1])
  assert.equal(m.active, m.owner)
  assert.equal(m.ball.y, 0.18)
  const slow = create()
  const x = m.players[0].x
  advance(m, 0.25, { x: 1, sprint: true })
  advance(slow, 0.25, { x: 1 })
  assert.ok(m.players[0].x > slow.players[0].x && slow.players[0].x > x)
  assert.ok(m.ball.x > m.players[0].x)
})

test('le pas fixe donne la même trajectoire à 30, 60 et 144 images/s', () => {
  function scenario(fps) {
    const m = create()
    const actions = advance(m, 0.5, { x: 1, z: 0.58, sprint: true }, fps)
    actions.push(...advance(m, 10, {}, fps))
    return [m.players, m.ball, m.score, m.active, m.owner, m.time, actions]
  }
  assert.deepEqual(scenario(30), scenario(60))
  assert.deepEqual(scenario(144), scenario(60))
})

test('un appui bref avant le premier pas de simulation ne se perd pas', () => {
  const m = create()
  m.update(0.002, input({ pass: true }))
  assert.deepEqual(m.events, [])
  m.update(0.007, input())
  assert.deepEqual(m.events, ['pass'])
  m.update(1 / 30)
  assert.deepEqual(m.events, [])
})

test('la passe choisit le bon partenaire et le suit même si la direction reste appuyée', () => {
  for (const z of [-1, 1]) {
    const m = create()
    const id = z < 0 ? 1 : 2
    m.update(1 / 60, input({ z, pass: true }))
    assert.deepEqual(m.events, ['pass'])
    assert.equal(m.owner, -1)
    assert.equal(m.active, id)
    assert.equal(m.receiver, id)
    advance(m, 0.8, { z })
    assert.equal(m.owner, id)
    assert.equal(m.receiver, -1)
  }
})

test('Chez LN • temps du départ du ballon à la prise de balle, sur les deux terrains', () => {
  function travel(rule, distance, action) {
    const m = create({rule, stadium:'chezln'})
    m.placeForTraining(0, -distance / 2 - .61, 0)
    Object.assign(m.players[1], {x:distance / 2, z:0})
    // Dégager le couloir. Le receveur garde son déplacement automatique.
    for (const p of m.players.slice(2)) Object.assign(p, {x:p.id - 6, z:p.team ? -8 : 8})
    m.update(1 / 120, input({x:1, [action]:true}))
    assert.equal(m.receiver, 1)
    let ticks = 1
    while (ticks < 240 && m.owner === -1) {
      m.update(1 / 120)
      ticks++
    }
    assert.equal(m.owner, 1)
    return ticks / 120
  }
  for (const rule of ['timed','mini']) {
    const times = [5, 6, 7, 8, 10, 15, 20].map(d => travel(rule,d,'pass'))
    const expected = [.44, .52, .57, .60, .72, .90, 1.03]
    for (const [i,t] of times.entries()) {
      assert.ok(Math.abs(t - expected[i]) < .025, rule+' '+times)
      if (i) assert.ok(t > times[i-1])
    }
    assert.ok(Math.abs(travel(rule,10,'through') - .75) < .025)
    assert.ok(Math.abs(travel(rule,10,'lob') - 1.05) < .025)
  }
})

test('sprint, petits appuis, demi-tour et freinage conservent la balle au pied', () => {
  for (const reverse of [false, true]) {
    const m = create({ difficulty: 0 })
    const p = m.players[0]
    const reaches = []
    const reach = () => Math.hypot(m.ball.x - p.x, m.ball.z - p.z)
    for (let i = 0; i < 72; i++) {
      m.update(1 / 120, input({ sprint: true, x: 1 }))
      if (i > 24) reaches.push(reach())
    }
    assert.ok(Math.max(...reaches) - Math.min(...reaches) > 0.15)
    assert.ok(p.vx > 5)
    const start = p.x
    advance(m, 0.067, { x: reverse ? -1 : 0 }, 120)
    assert.ok(p.vx > 1 && p.vx < 3)
    if (reverse) assert.ok(reach() < 0.55)
    advance(m, 0.15, { x: reverse ? -1 : 0 }, 120)
    assert.ok(p.x - start < 0.4 && reach() < 0.82)
    if (reverse) assert.ok(p.fx < -0.95 && p.vx < -2 && m.ball.x < p.x)
    else assert.equal(p.vx, 0)
    assert.equal(m.owner, p.id)
  }
})

test('le contrôle oriente le premier appui et le ballon selon la direction à la réception', () => {
  for (const x of [-1, 1]) {
    const m = create()
    m.update(1 / 120, input({ pass: true, z: -1 }))
    for (let i = 0; i < 120 && m.owner === -1; i++) m.update(1 / 120, input({ x }))
    assert.equal(m.owner, 1)
    const p = m.players[1]
    assert.ok(p.vx * x > 0)
    advance(m, 0.16, { x })
    assert.ok(p.fx * x > 0.9 && (m.ball.x - p.x) * x > 0.35)
  }
})

test('le repère de passe correspond à tous les types de passe et disparaît hors possession', () => {
  for (const type of ['pass', 'through', 'lob']) {
    for (const z of [-1, 0, 1]) {
      const m = create()
      const target = m.passPreview(0, z)
      assert.ok(target === 1 || target === 2)
      assert.equal(m.passPreview(0, z), target)
      assert.deepEqual(m.events, [])
      m.update(0.002, input({ [type]: true, z }))
      m.update(0.007, input())
      assert.deepEqual(m.events, ['pass'])
      assert.equal(m.receiver, target)
      assert.equal(m.passPreview(0, z), -1)
    }
  }
  const solo = create({ control: 'solo' })
  solo.owner = 1
  assert.equal(solo.passPreview(0, 1), -1)
  solo.owner = 3
  assert.equal(solo.passPreview(0, 1), -1)
  assert.ok(solo.startThrowForTesting())
  assert.equal(solo.passPreview(0, 1), -1)
  assert.equal(shootout(2).passPreview(0, 1), -1)
})

test('la passe en profondeur lance le partenaire au-delà de sa position initiale', () => {
  const run = type => {
    const m = create()
    const runner = m.players[1]
    Object.assign(runner, { x: 4, z: -3, vx: 2.5, vz: -1 })
    for (const q of m.players.filter(q => q.team === 1)) Object.assign(q, { x: 12, z: q.id, think: 3 })
    m.update(1 / 120, input({ [type]: true, z: -1 }))
    assert.equal(m.active, 1)
    for (let i = 0; i < 120 && m.owner < 0; i++) m.update(1 / 120)
    assert.equal(m.owner, 1)
    return runner.x
  }
  assert.ok(run('through') > run('pass') + 1.1)
})

test('une passe lobée franchit le défenseur qui interceptait la passe au sol', () => {
  for (const lob of [false, true]) {
    const m = create()
    Object.assign(m.players[3], { x: -2.25, z: -2.225, think: 2 })
    m.update(1 / 120, input({ pass: true, lob, z: -1 }))
    let apex = m.ball.y
    for (let i = 0; i < 165 && m.owner < 0; i++) {
      m.update(1 / 120)
      apex = Math.max(apex, m.ball.y)
    }
    assert.equal(m.owner, lob ? 1 : 3)
    if (lob) {
      assert.ok(apex > 1.6 && m.ball.y > 0.65)
      advance(m, 0.18)
      assert.equal(m.ball.y, PITCH.radius)
    } else assert.ok(apex < 0.25)
  }
})

test('un soutien ouvre la ligne devant le porteur et le second couvre son côté opposé', () => {
  const run = blocked => {
    const m = create()
    for (const p of m.players.filter(q => q.team === 1)) p.think = 5
    if (blocked) Object.assign(m.players[3], { x: 1.6, z: -2.3 })
    m.update(1 / 120, firstTouch(m))
    advance(m, 2.5 - 1 / 120, {}, 120)
    const [p, runner, cover] = m.players
    assert.ok(runner.x > p.x + 2 && cover.x < p.x - 2)
    assert.ok(runner.z < -2 && cover.z > 2)
    return runner.z
  }
  assert.ok(run(true) < run(false) - 1.5)
})

test('un choc épaule contre épaule amortit la vitesse normale et conserve celle le long du contact', () => {
  const m = create()
  const p = m.players[0], q = m.players[3]
  Object.assign(p, { x: -0.42, vx: 4, vz: 2 })
  Object.assign(q, { x: 0.42, vx: -4, vz: 2, dx: -4, dz: 2, think: 1 })
  m.update(1 / 120, input({ x: 1, z: 0.5 }))
  const dx = q.x - p.x, dz = q.z - p.z
  assert.ok(Math.hypot(dx, dz) >= 0.83 - 1e-8)
  assert.ok(Math.abs((p.vx - q.vx) * dx + (p.vz - q.vz) * dz) < 1e-8)
  assert.ok(p.vz > 1.8 && q.vz > 1.8)
  assert.deepEqual(m.events, [])
})

test('le niveau débutant laisse plus de temps à l’engagement et temporise en duel', () => {
  const delay = (difficulty, duel) => {
    const m = create({ difficulty })
    if (duel) for (const p of m.players.filter(q => q.team === 1)) p.think = 5
    m.update(1 / 120, firstTouch(m))
    if (duel) {
      advance(m, 2.1 - 1 / 120, {}, 120)
      Object.assign(m.players[3], { x: 0.98, z: 0, think: 0 })
    }
    let frames = duel ? 0 : 1
    while (m.owner === 0 && frames < 480) { m.update(1 / 120); frames++ }
    assert.equal(m.players[m.owner]?.team, 1)
    return frames / 120
  }
  assert.ok(delay(0, false) > delay(1, false) + 0.6)
  assert.ok(delay(0, true) > delay(1, true) + 0.35)
})

test('contrôle individuel, appel de balle et absence de bascule', () => {
  const m = create({ control: 'solo' })
  m.update(1 / 60, input({ pass: true, z: -1 }))
  advance(m, 0.7)
  assert.equal(m.owner, 1)
  assert.equal(m.active, 0)
  m.update(1 / 60, input({ pass: true, swap: true }))
  const actions = [...m.events, ...advance(m, 0.32)]
  assert.ok(actions.includes('pass'))
  assert.equal(m.receiver, 0)
  assert.equal(m.active, 0)
})

test('changement manuel en défense, pressing et tacle', () => {
  const m = create()
  m.owner = 3
  m.active = 1
  m.update(1 / 60, input({ swap: true }))
  assert.equal(m.active, 0)
  const p = m.players[m.active]
  m.update(1 / 60, input({ pass: true }))
  assert.ok(p.press > 0)
  m.update(1 / 60, input({ shoot: true }))
  assert.ok(p.lunge > 0 && p.cooldown > 0)
})

test('un but est compté une seule fois, puis les adversaires engagent', () => {
  const m = create()
  shootOnEmptyGoal(m)
  const time = m.time
  assert.equal(CELEBRATION, 3.55)
  advance(m, CELEBRATION - 0.35)
  assert.equal(m.time, time)
  assert.deepEqual(m.score, [1, 0])
  assert.deepEqual(advance(m, 0.35), [])
  assert.equal(m.phase, 'play')
  assert.equal(m.owner, 3)
  assert.equal(m.active, 0)
  assert.deepEqual(m.score, [1, 0])
})

test('à 2–0 le jeu continue, seul Petit Goal se termine au troisième but', () => {
  for (const [rule, initial, expected] of [
    ['mini', [1, 0], 'play'], ['mini', [2, 1], 'end'], ['mini', [2, 2], 'end'],
    ['timed', [1, 0], 'play'], ['timed', [2, 1], 'play'],
  ]) {
    const m = create({ rule })
    m.score.splice(0, 2, ...initial)
    shootOnEmptyGoal(m)
    const actions = advance(m, CELEBRATION)
    assert.equal(m.phase, expected, rule)
    assert.ok(m.time < DURATION && !m.shootout)
    assert.deepEqual(m.score, [initial[0] + 1, initial[1]])
    if (expected === 'end') {
      assert.deepEqual(actions, ['end'])
      const before = [...m.score]
      assert.deepEqual(advance(m, 0.6, { shoot: true }), [])
      assert.deepEqual(m.score, before)
    }
  }
})

test('les deux poteaux et la barre renvoient la balle', () => {
  for (const side of [-1, 1]) {
    const post = create().goalHalfWidth - 0.05
    for (const [z, y] of [[post, PITCH.radius], [-post, PITCH.radius], [0.5, create().crossbar - 0.06]]) {
      const m = create()
      m.owner = -1
      Object.assign(m.ball, { x: 17.81 * side, z, y, vx: 10 * side })
      m.update(1 / 60)
      assert.deepEqual(m.events, ['post'])
      assert.deepEqual(m.score, [0, 0])
      assert.ok(m.ball.vx * side < 0)
    }
  }
})

test('le ballon entier doit franchir la ligne de but', () => {
  const m = create()
  m.owner = -1
  Object.assign(m.ball, { x: -18.02, vx: -4 })
  m.update(1 / 60)
  assert.equal(m.phase, 'play')
  m.update(0.08)
  assert.equal(m.phase, 'goal')
  assert.deepEqual(m.score, [0, 1])
  assert.equal(m.scorer, 1)
})

test('les deux matchs durent 180 secondes, seule une égalité dans La Santé ouvre une séance', () => {
  assert.equal(DURATION, 180)
  for (const rule of ['timed', 'mini']) {
    for (const equality of [false, true]) {
      const m = create({ rule })
      m.score[0] = 1
      if (equality) m.score[1] = 1
      // Engager au premier pas puis garder le ballon au milieu, sans raccourci.
      for (let i = 0; i < DURATION * 4; i++) {
        for (const p of m.players.filter(q => q.team === 1)) Object.assign(p, { x: 9 + p.id * 0.8, z: 0 })
        if (i === 0) m.update(1 / 120, firstTouch(m))
        m.update(i === 0 ? 0.25 - 1 / 120 : 0.25)
        if (i < DURATION * 4 - 1) {
          assert.equal(m.shootout, false)
          assert.equal(m.phase, 'play')
        }
      }
      assert.equal(m.time, DURATION)
      const shootout = rule === 'timed' && equality
      assert.equal(m.shootout, shootout)
      assert.equal(m.series.intro, shootout)
      assert.equal(m.restartKind,null)
      if(m.series.intro){
        m.series.skip()
        m.update(1/120)
        assert.equal(m.restartKind,'penalty')
      }
      assert.equal(m.phase, shootout ? 'play' : 'end')
      if (!shootout) {
        assert.deepEqual(m.events, ['end'])
        assert.deepEqual(advance(m, 4.5, { shoot: true }), [])
        assert.equal(m.time, DURATION)
        assert.equal(m.spot, null)
        assert.deepEqual(m.penaltyShots, [0, 0])
      }
      assert.deepEqual(m.score, [1, Number(equality)])
    }
  }
})

test('Petit Goal compte le but adverse au dernier pas, célèbre puis termine sans réengager', () => {
  for (const [start, final] of [[[2, 1], [2, 2]], [[1, 2], [1, 3]]]) {
    const m = create()
    m.score.splice(0, 2, ...start)
    m.elapsed = DURATION * 120 - 1
    m.owner = -1
    m.lastKick = 3
    Object.assign(m.ball, { x: -m.pitch.halfLength - 0.15, vx: -10 })
    m.update(1 / 120)
    assert.deepEqual(m.events, ['goal'])
    assert.equal(m.time, DURATION)
    assert.deepEqual(m.score, final)
    assert.deepEqual(advance(m, CELEBRATION), ['end'])
    assert.equal(m.phase, 'end')
    assert.ok(!m.shootout && !m.series.intro && !m.awaitingKickoff)
  }
})

test('le raccourci de développement respecte les règles et ne peut pas réinitialiser une séance', () => {
  assert.equal(create({ rule: 'mini' }).startShootoutForTesting(), false)
  const m = create({ rule: 'timed' })
  m.score[0] = 1
  assert.equal(m.startShootoutForTesting(), false)
  assert.equal(m.time, 0)
  m.score[1] = 1
  assert.equal(m.startShootoutForTesting(), true)
  assert.equal(m.startShootoutForTesting(), false)
  assert.ok(m.shootout&&m.series.intro)
  for(let i=0;i<504;i++)m.update(1/120)
  assert.ok(m.shootout && m.penaltyActive)
  assert.equal(m.time, 180)
  assert.deepEqual(m.events, ['penalty'])
})

function shootout(seed, difficulty = 1) {
  const m = create({ rule: 'timed', seed, difficulty, classicPenalties:true })
  m.score[0] = m.score[1] = 1
  assert.ok(m.startShootoutForTesting())
  return m
}

test('les IA pressent à des vitesses différentes, frappent, marquent et terminent un vrai match', () => {
  let previous = 0
  for (const difficulty of [0, 1, 2]) {
    const m = create({ difficulty })
    m.update(1 / 60, firstTouch(m))
    advance(m, 0.32 - 1 / 60)
    const speed = -m.players[3].vx
    assert.ok(speed > previous)
    previous = speed
    // La cage de 1,65 m exige davantage de tentatives au niveau Débutant.
    const actions = []
    for (let i = 0; i < 180 * 60 && m.phase !== 'end'; i++) {
      m.update(1 / 60, firstTouch(m))
      actions.push(...m.events)
    }
    assert.ok(actions.includes('tackle'))
    assert.ok(actions.includes('pass'))
    assert.ok(actions.includes('kick'))
    assert.equal(actions.filter(event => event === 'goal').length, 3)
    assert.equal(m.phase, 'end')
    assert.deepEqual(m.score, [0, 3])
  }
})

test('en défense, la direction du stick droit sélectionne le côté demandé', () => {
  for (const z of [-1, 1]) {
    const m = create()
    m.owner = 3
    m.update(1 / 60, input({ flick:{x:0,z} }))
    assert.equal(m.active, z < 0 ? 1 : 2)
    advance(m, 0.35)
    assert.equal(m.active, z < 0 ? 1 : 2)
  }
})

test('une passe en travers ne traverse pas un défenseur placé dans sa course', () => {
  const m = create()
  Object.assign(m.players[3], { x: -1.2, z: -1.2 })
  m.update(1 / 60, input({ pass: true, z: -1 }))
  assert.equal(m.receiver, 1)
  const events = advance(m, 0.22)
  assert.ok(events.includes('tackle'))
  assert.equal(m.owner, 3)
  assert.equal(m.receiver, -1)
  assert.equal(m.score[0], 0)
})

test('une commande de tir juste avant la réception permet la reprise en première intention', () => {
  const m = create()
  m.update(1 / 60, input({ pass: true, z: -1 }))
  advance(m, 0.4)
  assert.equal(m.owner, -1)
  m.update(1 / 60, input({ shoot: true }))
  assert.ok(advance(m, 0.25).includes('kick'))
  assert.ok(m.players[1].kick > 0)
})

// Campagne longue par défaut, reproductible sans affichage ni contrôleur.
if (process.env.PETIT_GOAL_SOAK !== '0') {
  test('180 matchs au chrono, engagements et relances manuelles après une prise, aucune erreur numérique', () => {
    for (const control of ['team', 'solo']) {
      for (const difficulty of [0, 1, 2]) {
        const goals = [0, 0]
        let releases = 0, completed = 0
        const signatures = Array(8).fill(0)
        for (let seed = 0; seed < 30; seed++) {
          const m = create({ control, difficulty, seed, rule: 'timed' })
          let awaiting = -1, touchStart = -1,lastAuto=-500,sky
          const lineup = m.players.slice(),checkDelivery=watchDelivery()
          for (let frame = 0; frame < 360 * 60 && m.phase !== 'end'; frame++) {
            const previous = m.owner
            assert.equal(m.players.length,8)
            assert.ok(m.players.every((p,k)=>p===lineup[k] && p.team===Number(k===3||k===4||k===5||k===7)))
            assert.ok(!('yellow' in m) && !('ban' in m))
            // Le gardien humain pose désormais le ballon au bout de trois
            // secondes. Commander explicitement une relance après chaque arrêt.
            const release = m.keeperRelease > 0 && m.keeperRelease <= 2.2
            m.update(1 / 60, release ? input({pass:true}) : firstTouch(m))
            if(!m.shootout&&!m.penaltyActive&&m.phase==='play'){
              const ratio=seed%2===0?16/9:390/844
              sky=overhead(m,ratio,sky,.12)
              for(const p of [m.ball,m.players[m.active]]){
                const q=projectTop(sky,ratio,p)
                assert.ok(q.x>0&&q.x<1&&q.y>0&&q.y<1)
              }
            }
            const sw=m.switches[0]
            if(sw.auto>lastAuto){
              assert.ok(sw.auto-lastAuto>=30)
              assert.ok(sw.auto-sw.manual>=60)
              lastAuto=sw.auto
            }
            if(m.events.includes('trick')&&m.trick)assert.equal(m.players[m.trick.actor].team,1)
            checkDelivery(m,frame)
            assert.ok(m.attendants.length===6)
            if(m.phase==='play'&&!m.restartKind&&!m.penaltyActive){
              assert.ok(Math.abs(m.ball.x)<m.pitch.halfLength+1,'aucun ballon abandonné au fond')
            }
            assert.ok(!m.events.includes('card') && !m.events.includes('foul'))
            if(m.events.includes('penalty'))assert.ok(m.shootout)
            if(m.restartKind==='throw'){
              if(touchStart<0)touchStart=frame
              assert.ok(frame-touchStart<360,'touche bloquée au-delà de 6 s')
            }else touchStart=-1
            if (m.events.includes('boost')) signatures[m.boostPlayer]++
            if (m.events.includes('pass')) {
              awaiting = previous === 2 && m.hasKeepers ? m.receiver : -1
              if (awaiting >= 0) releases++
            }
            if (m.events.includes('out') || m.events.includes('goal')) awaiting = -1
            if (awaiting >= 0 && m.owner >= 0) {
              if (m.owner === awaiting) completed++
              awaiting = -1
            }
            assert.ok(m.players.every(p => Number.isFinite(p.x + p.z + p.vx + p.vz + p.fx + p.fz)))
            assert.ok(Number.isFinite(m.ball.x + m.ball.y + m.ball.z))
            assert.equal(m.players[m.active]?.team, 0)
            if (control === 'solo') assert.equal(m.active, 0)
          }
          assert.equal(m.phase, 'end')
          goals[0] += m.score[0]
          goals[1] += m.score[1]
        }
        assert.ok(completed > releases * 0.75)
        assert.ok(signatures[3] > 0 && signatures[4] > 0)
        console.log(control, difficulty, 'buts cumulés', goals, 'relances vertes', completed, '/', releases, 'spéciales', signatures)
      }
    }
  })
}

// Sortie provoquée en conduite de balle. L’indice du dernier porteur détermine
// le bénéficiaire de chaque remise, y compris dans le cas d’un corner.
function sendOut(m, owner, boundary, sign) {
  m.owner = owner
  const lateral = boundary === 'z'
  const p = m.players[owner]
  Object.assign(p, {
    x: lateral ? 2 : sign * (m.pitch.halfLength - 0.34), z: lateral ? sign * (m.pitch.halfWidth - 0.34) : 4,
    fx: lateral ? 0 : sign, fz: lateral ? sign : 0,
  })
  Object.assign(m.ball, {
    x: lateral ? 2 : sign * (m.pitch.halfLength + PITCH.radius - 0.01), z: lateral ? sign * (m.pitch.halfWidth + PITCH.radius - 0.01) : 4,
  })
  m.update(1 / 60)
  assert.deepEqual(m.events, ['out'])
  assert.equal(m.owner, m.restartPlayer)
  assert.equal(m.players[m.owner].team, m.restartTeam)
  delivered(m)
}

test('deux lignes de touche, horloge arrêtée et lancer à la main vers un partenaire', () => {
  for (const edge of [-1, 1]) {
    const m = create({ rule: 'timed' })
    sendOut(m, 3, 'z', edge)
    assert.equal(m.restartKind, 'throw')
    assert.equal(m.restartTeam, 0)
    const thrower = m.restartPlayer
    assert.ok(m.players[thrower].z * edge > m.pitch.halfWidth)
    assert.equal(m.ball.y, 1.85)
    const time = m.time
    const pos = { ...m.ball }, delay = m.restartTime
    advance(m, 2, { z: 1 })
    assert.equal(m.time, time)
    assert.deepEqual(m.ball, pos)
    assert.ok(Math.abs(m.restartTime-(delay-2))<1e-7)
    assert.equal(m.throwWindup, 0)
    m.update(1 / 120, input(edge > 0 ? { pass: true } : { shoot: true }))
    assert.deepEqual(m.events, [])
    for (let i = 1; i <= 57; i++) {
      assert.equal(m.restartKind, 'throw')
      assert.equal(m.restartTime, 0)
      assert.equal(m.restartPlayer, thrower)
      assert.equal(m.owner, thrower)
      assert.equal(m.time, time)
      assert.equal(m.thrower, -1)
      assert.equal(m.throwTime, 0)
      assert.ok(Math.abs(m.throwWindup - i / 120 / 0.48) < 1e-8)
      assert.deepEqual(m.ball, pos)
      m.update(1 / 120)
    }
    assert.deepEqual(m.events, ['pass'])
    assert.equal(m.throwWindup, 0)
    assert.equal(m.time, time)
    assert.equal(m.throwTime, 0.34)
    assert.equal(m.ball.x, m.players[thrower].x)
    assert.equal(m.ball.y, 1.94)
    assert.equal(m.ball.z, edge * (m.pitch.halfWidth - 0.12))
    assert.equal(m.thrower, thrower)
    assert.ok(m.throwTime > 0 && m.ball.vy > 0 && m.ball.vz * edge < 0)
    assert.equal(m.restartKind, null)
    const receiver = m.receiver
    assert.ok(m.players[receiver]?.team === 0 && receiver !== thrower)
    for (let i = 0; i < 41; i++) {
      const z = m.players[thrower].z
      m.update(1 / 120)
      assert.ok(Math.abs(m.players[thrower].z - z) < 0.025, 'retour continu sur le terrain')
    }
    assert.ok(Math.abs(m.players[thrower].z) <= m.pitch.halfWidth - 0.34)
    advance(m, 0.6)
    assert.equal(m.owner, receiver)
    assert.equal(m.thrower, -1)
  }
})

test('touche humaine automatique en moins de 6 s, ramassage compris, et reprise autonome de l’IA', () => {
  const m = create()
  sendOut(m, 5, 'z', 1)
  assert.ok(m.restartTime<=4 && m.restartTime>=2.5)
  advance(m, m.restartTime-.07)
  assert.equal(m.restartKind, 'throw')
  assert.deepEqual(advance(m, 0.1), [])
  assert.ok(m.throwWindup > 0 && m.throwWindup < 0.1)
  assert.deepEqual(advance(m, 0.5), ['pass'])
  const other = create()
  sendOut(other, 0, 'z', -1)
  assert.equal(other.restartTeam, 1)
  assert.equal(other.restartKind, 'throw')
  const delay = other.restartTime
  assert.deepEqual(advance(other, delay + 0.24), [])
  assert.ok(Math.abs(other.throwWindup - 0.5) < 0.02)
  assert.deepEqual(advance(other, 0.28), ['pass'])
  assert.equal(other.restartKind, null)
})

test('touche de démonstration sur les deux côtés, destinataire et puissance verrouillés dès la validation', () => {
  assert.equal(create({ rule: 'timed' }).startThrowForTesting(), false)
  for (const edge of [1, -1]) {
    const m = create()
    assert.ok(edge === 1 ? m.startThrowForTesting() : m.startThrowForTesting(-1))
    assert.equal(m.restartKind, 'throw')
    assert.equal(m.restartTeam, 0)
    assert.equal(m.restartTime, 4)
    assert.equal(m.ball.x, 0)
    assert.equal(Math.sign(m.ball.z), edge)
    assert.deepEqual(m.events, ['out'])
    assert.equal(m.startThrowForTesting(-edge), false)
    const fast = edge === 1
    m.update(1 / 120, input({ x: edge, shoot: fast, pass: !fast }))
    assert.ok(m.throwWindup > 0)
    assert.equal(m.startThrowForTesting(-edge), false)
    const opposite = { x: -edge, shoot: !fast, pass: fast, swap: true, boost: true }
    assert.deepEqual(advance(m, 57 / 120, opposite, 120), ['pass'])
    const q = m.players[m.receiver]
    assert.ok(q.x * edge > 0)
    assert.equal(m.throwWindup, 0)
    assert.equal(m.startThrowForTesting(-edge), false)
    const d = Math.hypot(m.ball.x - q.x, m.ball.z - q.z)
    const travel = (0.64 + d * 0.036) * (fast ? 0.9 : 1)
    assert.ok(Math.abs(Math.hypot(m.ball.vx, m.ball.vz) - d * 1.05 / travel) < 1e-8)
    assert.equal(m.boostCooldown, 0)
    advance(m, 1)
    assert.ok(m.startThrowForTesting(-edge))
    assert.equal(Math.sign(m.ball.z), -edge)
  }
})

test('le contrôle de fin au chrono ne peut pas interrompre un lancer déjà engagé', () => {
  const m = create({ rule: 'timed' })
  sendOut(m, 3, 'z', 1)
  m.update(1 / 60, input({ pass: true }))
  assert.equal(m.startShootoutForTesting(), false)
  assert.equal(m.restartKind, 'throw')
  assert.deepEqual(advance(m, 0.5), ['pass'])
})

test('une balle encore sur la ligne reste en jeu puis donne une touche sans rebond', () => {
  const m = create()
  m.owner = -1
  Object.assign(m.ball, { x: 2, z: 10.02, vz: 5 })
  m.update(1 / 60)
  assert.equal(m.restartKind, null)
  assert.ok(m.ball.vz > 0)
  m.update(0.05)
  assert.equal(m.restartKind, 'throw')
})

test('corner ou sortie de but selon le dernier toucher, sur les deux côtés', () => {
  for (const sign of [-1, 1]) {
    for (const owner of [0, 3]) {
      const m = create()
      sendOut(m, owner, 'x', sign)
      const defending = sign > 0 ? 1 : 0
      const corner = m.players[owner].team === defending
      assert.equal(m.restartKind, corner ? 'corner' : 'goalKick')
      assert.equal(m.restartTeam, corner ? 1 - defending : defending)
      assert.equal(m.ball.y, PITCH.radius)
      assert.ok(m.ball.x * sign > 12)
      assert.equal(Math.abs(m.ball.z) > 7, corner)
      if (m.restartTeam === 0) {
        m.update(1 / 60, input({ shoot: true }))
        assert.deepEqual(m.events, ['pass'])
        assert.ok(m.ball.vx * sign < 0 && m.ball.vy > 0)
      } else assert.ok(advance(m, 1.7).includes('pass'))
      assert.equal(m.restartKind, null)
    }
  }
})

test('Petit Goal, cage libre de 1,65 × 0,85 m et victoire au troisième but', () => {
  const mini = create({ rule: 'mini' })
  assert.equal(mini.goalHalfWidth * 2, 1.65)
  assert.equal(mini.crossbar, 0.85)
  assert.equal(mini.keeper, -1)
  // La balle doit passer tout entière entre les poteaux et sous la barre.
  for (const [z, y, result] of [
    [0.64, 0.18, 'goal'], [0.65, 0.18, 'post'], [1.03, 0.18, 'goalKick'],
    [0.1, 0.66, 'goal'], [0.1, 0.88, 'post'], [0.1, 1.18, 'goalKick'],
  ]) {
    const m = create()
    m.owner = -1
    Object.assign(m.ball, { x: 18.1, z, y, vx: 8 })
    m.update(1 / 60)
    if (result === 'goalKick') assert.equal(m.restartKind, 'goalKick')
    else assert.deepEqual(m.events, [result])
  }
  mini.score[0] = 2
  shootOnEmptyGoal(mini)
  assert.equal(mini.goalPlayer, 0)
  advance(mini, CELEBRATION)
  assert.equal(mini.phase, 'end')
})

function challenge(m, attacking, x, z, { gap = 1.44, clean = false, speed = 5.8 } = {}) {
  const dir = attacking === 0 ? 1 : -1
  const carry = m.players[attacking * 3]
  const defender = m.players[(1 - attacking) * 3]
  m.owner = carry.id
  Object.assign(carry, { x: dir * x, z, fx: dir, fz: 0, think: 0.7 })
  Object.assign(m.ball, { x: dir * (x + 0.61), z })
  const approach = clean ? -dir : dir
  Object.assign(defender, { x: carry.x - approach * gap, z, fx: approach, vx: approach * speed })
  const events = []
  for (let i = 0; i < 35 && !m.restartKind; i++) {
    // Les Verts taclent par la commande. Les Rouges décident seuls.
    m.update(1 / 120, input({ shoot: attacking === 1 && i === 0 }))
    events.push(...m.events)
  }
  return events
}

test('un tacle de dos dans la surface laisse jouer les deux équipes', () => {
  for (const team of [0, 1]) {
    for (const rule of ['mini', 'timed']) {
      const m = create({ rule, difficulty: 2, seed: 0 })
      assert.ok(!challenge(m, team, m.pitch.halfLength - 4.1, 0).includes('penalty'))
      assert.equal(m.restartKind,null)
    }
  }
})

test('exclure tacles propres, contacts déjà établis, chocs lents et incidents hors de la bonne surface', () => {
  for (const [x, z, options] of [
    [10.2, 0, {}], [13.15, 0, {}], [13.9, 4.9, {}], [-13.9, 0, {}],
    [13.9, 0, { clean: true }], [13.9, 0, { gap: 0.82 }], [13.9, 0, { gap: 0.83 }],
    [13.9, 0, { gap: 0.88, speed: 0 }],
  ]) {
    const m = create({ difficulty: 2 })
    assert.ok(!challenge(m, 1, x, z, options).includes('penalty'))
    assert.equal(m.restartKind, null)
    assert.ok(!m.shootout && !m.penaltyActive)
  }
})

test('séance de 6 tirs alternés, orientation des buts, tireurs et gardiens', () => {
  const m = shootout(2)
  const shooters = []
  const results = []
  for (let i = 0; i < 60 * 65 && m.phase !== 'end'; i++) {
    const team = m.restartTeam
    const shooter = m.restartPlayer
    if (m.restartKind === 'penalty') {
      const sign = team === 0 ? 1 : -1
      assert.ok(m.ball.x * sign > 0)
      assert.ok(Math.abs((m.ball.x - m.players[shooter].x) * sign - 0.8) < 1e-8)
      assert.equal(m.players[shooter].z, -0.45 * sign)
      assert.ok(m.players[m.keeper].x * sign > m.ball.x * sign)
      assert.equal(m.players[m.keeper].team, 1 - team)
      assert.equal(m.active, team === 0 ? shooter : m.keeper)
    }
    m.update(1 / 60, input(team === 0 ? { x: 1, shoot: true } : {}))
    if (m.events.includes('kick')) {
      shooters.push(shooter)
      assert.equal(m.players[shooter].z, 0)
      assert.equal(Math.sign(m.ball.vx), team === 0 ? 1 : -1)
    }
    for (const e of m.events) if (e === 'goal' || e === 'miss') results.push(e)
  }
  assert.deepEqual(shooters, [0, 3, 1, 4, 6, 7])
  assert.deepEqual(m.penaltyShots, [3, 3])
  assert.equal(results.length, 6)
  assert.deepEqual(m.penaltyScore, [3, 2])
  assert.deepEqual(m.score, [1, 1])
  assert.ok(m.shootout && !m.penaltyActive)
  assert.equal(m.phase, 'end')
})

test('la mort subite attend la réponse adverse, limite à dix paires en cas de nul', () => {
  // Avec 5,80 m d'ouverture la graine 0 départage les équipes en trois
  // paires. Garder ce cas et rejouer la cinquième paire avec la graine 59.
  for (const [seed, pairs, score] of [[7, 4, [3, 2]], [0, 3, [2, 3]], [59, 5, [3, 4]], [404, 10, [8, 8]]]) {
    const m = shootout(seed)
    for (let i = 0; i < 4 * 180 && m.phase !== 'end'; i++) {
      m.update(0.25, input(m.restartTeam === 0 ? { x: 1, shoot: true } : {}))
    }
    assert.deepEqual(m.penaltyShots, [pairs, pairs])
    assert.deepEqual(m.penaltyScore, score)
    assert.deepEqual(m.score, [1, 1])
    assert.ok(m.shootout && !m.penaltyActive)
    assert.equal(m.phase, 'end')
  }
})

test('pendant une séance, un gardien humain placé sur le bon côté peut arrêter une frappe', () => {
  const m = shootout(14, 2)
  m.update(1 / 60, input({ x: -1, shoot: true }))
  for (let i = 0; i < 240 && m.restartTeam !== 1; i++) m.update(1 / 60)
  assert.equal(m.restartTeam, 1)
  assert.equal(m.active, m.keeper)
  const keeper = m.players[m.keeper]
  const events = []
  for (let i = 0; i < 210 && !m.missTime && m.phase === 'play'; i++) {
    m.update(1 / 60, input({ x: -Math.sign(m.penaltyAim - keeper.z) }))
    events.push(...m.events)
  }
  assert.ok(Math.abs(keeper.z) > 0.2)
  assert.deepEqual(events, ['kick', 'tackle', 'miss'])
  assert.equal(m.penaltyScore[1], 0)
  assert.deepEqual(m.score, [1, 1])
})

test('tir spécial disponible au départ, trajectoire courbe, recharge en temps de jeu et tir ordinaire pendant la recharge', () => {
  const m = create()
  assert.equal(m.boostCooldown, 0)
  const strike = () => {
    m.active = m.owner = 0
    Object.assign(m.players[0], { x: 10, z: 0, vx: 0, vz: 0 })
    Object.assign(m.ball, { x: 10.6, z: 0 })
    for (const p of m.players.filter(q => q.team === 1)) Object.assign(p, { x: p.id, z: p.id % 2 ? -6 : 6 })
    m.update(1 / 60, input({ shoot: true, boost: true }))
  }
  strike()
  assert.deepEqual(m.events, ['kick', 'boost'])
  // La frappe doit passer sous la barre à 85 cm avec le ballon entier.
  assert.ok(m.boosted && m.ball.vx > 23 && m.ball.vy > 2.6)
  assert.ok(m.boostCooldown > BOOST_COOLDOWN - 0.02)
  const vz = m.ball.vz
  advance(m, 0.15)
  assert.ok(m.ball.y > 0.5 && Math.abs(m.ball.vz - vz) > 1)
  let apex = m.ball.y
  for (let i = 0; i < 36; i++) {
    m.update(1 / 120)
    apex = Math.max(apex, m.ball.y)
  }
  assert.ok(apex > 0.55 && apex + m.pitch.radius < m.crossbar)
  assert.equal(m.phase, 'goal')
  assert.equal(m.goalPlayer, 0)
  assert.equal(m.boosted, false)
  const left = m.boostCooldown
  advance(m, CELEBRATION - 0.8)
  assert.equal(m.boostCooldown, left)
  advance(m, 0.9)
  strike()
  assert.deepEqual(m.events, ['kick'])
  assert.ok(!m.boosted && m.ball.vx < 20)
  advance(m, CELEBRATION + 0.6)
  for (let i = 0; i < 48; i++) {
    m.owner = 0
    for (const p of m.players.filter(q => q.team === 1)) Object.assign(p, { x: 12, z: (p.id - 4) * 4 })
    m.update(0.25)
  }
  assert.equal(m.boostCooldown, 0)
  strike()
  assert.ok(m.events.includes('boost'))
})

test('terrains de 42 × 24 m avec gardiens et 36 × 20 m sans gardiens, penalty à 7 m', () => {
  for (const rule of ['timed', 'mini']) {
    const m = create({ rule })
    const pitch = m.hasKeepers ? PITCH : SMALL_PITCH
    assert.deepEqual([m.pitch.halfLength * 2, m.pitch.halfWidth * 2], m.hasKeepers ? [42, 24] : [36, 20])
    assert.equal(m.pitch.halfLength, pitch.halfLength)
    assert.equal(m.pitch.halfWidth, pitch.halfWidth)
    assert.equal(m.pitch.goalHalfWidth, m.goalHalfWidth)
    assert.equal(m.pitch.crossbar, m.crossbar)
    assert.equal(m.pitch.halfLength - m.pitch.spot, 7)
    assert.equal(m.pitch.boxDepth, 5)
    assert.equal(m.pitch.boxHalfWidth, 4.5)
    m.owner = -1
    Object.assign(m.ball, { x: 14.2, z: 8.2, vz: 4 })
    m.update(0.1)
    assert.equal(m.restartKind, null)
    assert.equal(m.phase, 'play')
    assert.ok(!challenge(create({ rule, difficulty: 2 }), 1, m.pitch.spot, 0).includes('penalty'))
  }
})

test('le tireur du corner revient en courant sur les deux côtés', () => {
  for (const edge of [-1, 1]) {
    const m = create()
    sendOut(m, edge === 1 ? 3 : 0, 'x', edge)
    assert.equal(m.restartKind, 'corner')
    const p = m.players[m.restartPlayer]
    for (let i = 0; i < 210 && m.restartKind; i++) m.update(1 / 120, input({ pass: true }))
    assert.equal(m.restartKind, null)
    for (let i = 0; i < 35; i++) {
      const { x, z } = p
      m.update(1 / 120)
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.06)
    }
    assert.ok(Math.abs(p.x) < m.pitch.halfLength && Math.abs(p.z) < m.pitch.halfWidth)
  }
})

test('l’atelier conserve les références, met chaque Vert en jeu et remet les compteurs à zéro', () => {
  const m = create({ rule: 'timed' })
  const ball = m.ball
  const roster = [...m.players]
  for (const id of [-1, 3, 0.5, NaN]) assert.equal(m.placeForTraining(id, 0, 0), false)
  assert.equal(m.placeForTraining(1, Infinity, 0), false)
  assert.equal(m.training, false)
  assert.ok(m.startShootoutForTesting())
  for (const id of [1, 0, 2]) {
    assert.ok(m.placeForTraining(id, 3, 2))
    assert.equal(m.training, true)
    assert.equal(m.time, 0)
    assert.equal(m.startShootoutForTesting(), false)
    assert.equal(m.time, 0)
    assert.equal(m.phase, 'play')
    assert.equal(m.restartKind, null)
    assert.equal(m.shootout, false)
    assert.equal(m.penaltyActive, false)
    assert.deepEqual(m.score, [0, 0])
    assert.equal(m.active, id)
    assert.equal(m.owner, id)
    assert.equal(m.ball, ball)
    assert.ok(m.players.every((p, i) => p === roster[i]))
    assert.deepEqual([ball.x, ball.z, ball.y], [3.61, 2, m.pitch.radius])
    assert.ok(m.canBoost)
    assert.equal(m.dribblePhase, 0)
    advance(m, 0.1, { x: 1 })
    assert.ok(m.dribblePhase > 0 && m.dribblePhase < 2 * Math.PI)
    m.update(1 / 60, input({ shoot: true, boost: true }))
    assert.ok(m.boostCooldown > 11)
  }
})

test('un entraînement dure au-delà de trois minutes, sans déplacement des mannequins ni tirs au but', () => {
  const m = create({ rule: 'timed' })
  m.trainingSpeed.fill(0)
  m.trainingSpeed[0] = 1
  m.placeForTraining(0, -1, 0)
  const start = m.players.map(p => [p.x, p.z])
  const events = advance(m, DURATION + 2, {}, 4)
  assert.deepEqual(events, [])
  assert.deepEqual(m.players.map(p => [p.x, p.z]), start)
  assert.equal(m.phase, 'play')
  assert.equal(m.time, 0)
  assert.equal(m.shootout, false)
  assert.equal(m.owner, 0)
  m.trainingSpeed[3] = 0.5
  advance(m, 0.5)
  assert.ok(m.players[3].x < start[3][0] - 0.5)
  assert.ok(Math.hypot(m.players[3].vx, m.players[3].vz) <= 2.25 + 1e-8)
  m.trainingSpeed[3] = 0
  const frozen = m.players[3]
  Object.assign(frozen, { x: m.players[0].x + 0.84, z: 0 })
  const x = frozen.x
  advance(m, 1, { x: 1, sprint: true })
  assert.equal(frozen.x, x)
  assert.ok(m.players[0].x <= x - 0.82)
  assert.equal(m.owner, 0)
})

test('l’engagement vert attend sans limite, même face au pressing et au bruit de manette', () => {
  for (const rule of ['mini', 'timed']) {
    for (const control of ['team', 'solo']) {
      for (const difficulty of [0, 1, 2]) {
        const m = create({ rule, control, difficulty })
        assert.ok(m.awaitingKickoff)
        const players = structuredClone(m.players)
        const ball = { ...m.ball }
        assert.deepEqual(advance(m, DURATION + 1, {}, 4), [])
        const noise = { x: 0.12, z: -0.1, sprint: true, swap: true, camera: true, pause: true }
        assert.deepEqual(advance(m, 5, noise), [])
        assert.ok(m.awaitingKickoff)
        assert.deepEqual(m.players, players)
        assert.deepEqual(m.ball, ball)
        assert.equal(m.time, 0)
        assert.equal(m.owner, 0)
        assert.equal(m.active, 0)
        assert.equal(m.phase, 'play')
        assert.equal(m.shootout, false)
        assert.deepEqual(m.score, [0, 0])
      }
    }
  }
})

test('la première action est exécutée à l’engagement et le chrono part au même pas', () => {
  for (const fps of [30, 60, 144]) {
    for (const action of ['x', 'z', 'pass', 'lob', 'through', 'shoot', 'boost']) {
      const m = create({ rule: 'timed' })
      const target = m.passPreview(0, 0)
      const movement = action === 'x' || action === 'z'
      const gesture = movement ? { [action]: 0.7 } : { [action]: true, shoot: action === 'shoot' || action === 'boost' }
      const x = m.players[0].x
      m.update(1 / fps, input(gesture))
      // À 144 Hz le premier pas est plus long qu’une image. N’envoyer
      // l’impulsion de passe ou de tir qu’une fois, mais tenir la direction.
      if (m.awaitingKickoff) m.update(1 / fps, input(movement ? gesture : {}))
      assert.equal(m.awaitingKickoff, false)
      assert.ok(m.time > 0 && m.time <= 1 / 30)
      if (movement) {
        assert.equal(m.owner, 0)
        assert.ok(action === 'x' ? m.players[0].x > x : m.players[0].z > 0)
      } else if (action === 'shoot' || action === 'boost') {
        assert.deepEqual(m.events, action === 'boost' ? ['kick', 'boost'] : ['kick'])
        assert.ok(m.ball.vx > 0)
      } else {
        assert.deepEqual(m.events, ['pass'])
        assert.equal(m.receiver, target)
      }
      advance(m, 0.4)
      assert.ok(m.time >= 0.4 && !m.awaitingKickoff)
    }
  }
})

test('après un but rouge, la remise au centre protège à nouveau la balle et la recharge', () => {
  for (const rule of ['timed', 'mini']) {
    const m = create({ rule })
    m.update(1 / 60, input({ shoot: true, boost: true }))
    assert.equal(m.awaitingKickoff, false)
    Object.assign(m.ball, { x: -m.pitch.halfLength - 0.15, y: 0.2, z: 0, vx: -10, vz: 0, vy: 0 })
    m.update(1 / 120)
    assert.equal(m.phase, 'goal')
    assert.equal(m.scorer, 1)
    assert.equal(m.awaitingKickoff, false)
    const time = m.time, remaining = m.boostCooldown
    assert.ok(remaining > 0)
    advance(m, CELEBRATION + 20)
    assert.equal(m.phase, 'play')
    assert.ok(m.awaitingKickoff)
    assert.equal(m.owner, 0)
    assert.equal(m.time, time)
    assert.equal(m.boostCooldown, remaining)
    assert.deepEqual(m.score, [0, 1])
    m.update(1 / 60, input({ pass: true }))
    assert.deepEqual(m.events, ['pass'])
    assert.ok(!m.awaitingKickoff && m.boostCooldown < remaining && m.time > time)
  }
})

test('les Rouges réengagent seuls et la protection laisse jouer les exercices et les démonstrations', () => {
  const m = create({ rule: 'timed' })
  shootOnEmptyGoal(m)
  advance(m, CELEBRATION)
  assert.equal(m.owner, 3)
  assert.equal(m.awaitingKickoff, false)
  const time = m.time
  advance(m, 0.2)
  assert.ok(m.time > time && m.ball.x < 0)
  const training = create({ rule: 'timed' })
  training.placeForTraining(0, -0.61, 0)
  assert.equal(training.awaitingKickoff, false)
  const before = training.players[3].x
  advance(training, 0.3)
  assert.ok(training.players[3].x < before)
  for (let i = 0; i < 8; i++) assert.equal(Match.showcase(i).match.awaitingKickoff, false)
  const touch = create()
  assert.ok(touch.startThrowForTesting())
  assert.equal(touch.awaitingKickoff, false)
  assert.equal(shootout(23).awaitingKickoff, false)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { BOOST_COOLDOWN, CELEBRATION, DURATION, Match, PITCH } from '../src/match.ts'

const create = (options = {}) => new Match({ difficulty: 1, control: 'team', rule: 'three', seed: 7, ...options })
const input = (keys = {}) => ({ x: 0, z: 0, pass: false, shoot: false, sprint: false, swap: false, ...keys })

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
  Object.assign(m.players[0], { x: 8, z: 0 })
  Object.assign(m.ball, { x: 8.6, z: 0 })
  for (const p of m.players.slice(3)) Object.assign(p, { x: p.id, z: p.id % 2 ? -6 : 6 })
  m.update(1 / 60, input({ shoot: true }))
  assert.deepEqual(m.events, ['kick'])
  assert.equal(m.owner, -1)
  assert.ok(m.players[0].kick > 0 && m.ball.vx > 0 && m.ball.vy > 0)
  assert.deepEqual(advance(m, 0.45), ['goal'])
  assert.equal(m.phase, 'goal')
  assert.ok(m.ball.x >= PITCH.halfLength + PITCH.radius)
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
  m.update(1 / 60, input({ swap: true }))
  assert.notEqual(m.active, 0)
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
  advance(m, 2.46)
  assert.equal(m.time, time)
  assert.deepEqual(m.score, [1, 0])
  assert.deepEqual(advance(m, 0.35), [])
  assert.equal(m.phase, 'play')
  assert.equal(m.owner, 3)
  assert.equal(m.active, 0)
  assert.deepEqual(m.score, [1, 0])
})

test('premier à trois, 2-0 exact du dimanche et match au chrono sont distincts', () => {
  for (const [rule, initial, expected] of [
    ['three', [1, 0], 'play'], ['three', [2, 1], 'end'],
    ['sunday', [1, 0], 'end'], ['sunday', [2, 1], 'play'],
    ['timed', [2, 1], 'play'],
  ]) {
    const m = create({ rule })
    m.score.splice(0, 2, ...initial)
    shootOnEmptyGoal(m)
    const actions = advance(m, CELEBRATION)
    assert.equal(m.phase, expected, rule)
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
    for (const [z, y] of [[1.75, 0.18], [-1.75, 0.18], [0.5, 1.39]]) {
      const m = create()
      m.owner = -1
      Object.assign(m.ball, { x: 13.81 * side, z, y, vx: 10 * side })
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
  Object.assign(m.ball, { x: -14.02, vx: -4 })
  m.update(1 / 60)
  assert.equal(m.phase, 'play')
  m.update(0.08)
  assert.equal(m.phase, 'goal')
  assert.deepEqual(m.score, [0, 1])
  assert.equal(m.scorer, 1)
})

test('à 180 secondes, seuls les modes chronométrés à égalité ouvrent une séance', () => {
  for (const rule of ['timed', 'sunday', 'three', 'mini']) {
    for (const equality of [false, true]) {
      const m = create({ rule })
      m.score[0] = 1
      if (equality) m.score[1] = 1
      // Garder le ballon au milieu sans raccourci sur le temps de jeu.
      for (let i = 0; i < DURATION * 4; i++) {
        for (const p of m.players.slice(3)) Object.assign(p, { x: 9 + p.id * 0.8, z: 0 })
        m.update(0.25)
        if (i < DURATION * 4 - 1) assert.equal(m.shootout, false)
      }
      assert.equal(m.time, DURATION)
      const timed = rule === 'timed' || rule === 'sunday'
      assert.equal(m.shootout, timed && equality)
      assert.equal(m.restartKind, timed && equality ? 'penalty' : null)
      assert.equal(m.phase, timed && !equality ? 'end' : 'play')
      assert.deepEqual(m.score, [1, Number(equality)])
    }
  }
})

test('le raccourci de développement respecte les règles et ne peut pas réinitialiser une séance', () => {
  for (const rule of ['three', 'mini']) assert.equal(create({ rule }).startShootoutForTesting(), false)
  const m = create({ rule: 'sunday' })
  m.score[0] = 1
  assert.equal(m.startShootoutForTesting(), false)
  assert.equal(m.time, 0)
  m.score[1] = 1
  assert.equal(m.startShootoutForTesting(), true)
  assert.equal(m.startShootoutForTesting(), false)
  assert.ok(m.shootout && m.penaltyActive)
  assert.equal(m.time, 180)
  assert.deepEqual(m.events, ['penalty'])
})

function shootout(seed, difficulty = 1) {
  const m = create({ rule: 'timed', seed, difficulty })
  m.score[0] = m.score[1] = 1
  assert.ok(m.startShootoutForTesting())
  return m
}

test('les IA pressent à des vitesses différentes, frappent, marquent et terminent un vrai match', () => {
  let previous = 0
  for (const difficulty of [0, 1, 2]) {
    const m = create({ difficulty })
    advance(m, 0.32)
    const speed = -m.players[3].vx
    assert.ok(speed > previous)
    previous = speed
    const actions = advance(m, 115)
    assert.ok(actions.includes('tackle'))
    assert.ok(actions.includes('pass'))
    assert.ok(actions.includes('kick'))
    assert.equal(actions.filter(event => event === 'goal').length, 3)
    assert.equal(m.phase, 'end')
    assert.deepEqual(m.score, [0, 3])
  }
})

test('en défense, la direction de la commande de changement sélectionne le côté demandé', () => {
  for (const z of [-1, 1]) {
    const m = create()
    m.owner = 3
    m.update(1 / 60, input({ z, swap: true }))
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

// Campagne longue facultative, reproductible sans affichage ni contrôleur.
if (process.env.PETIT_GOAL_SOAK === '1') {
  test('180 matchs au chrono, sans entrée humaine et sans erreur numérique', () => {
    for (const control of ['team', 'solo']) {
      for (const difficulty of [0, 1, 2]) {
        const goals = [0, 0]
        for (let seed = 0; seed < 30; seed++) {
          const m = create({ control, difficulty, seed, rule: 'timed' })
          for (let frame = 0; frame < 360 * 60 && m.phase !== 'end'; frame++) {
            m.update(1 / 60)
            assert.ok(m.players.every(p => Number.isFinite(p.x + p.z + p.vx + p.vz + p.fx + p.fz)))
            assert.ok(Number.isFinite(m.ball.x + m.ball.y + m.ball.z))
            assert.ok(m.active >= 0 && m.active < 3)
            if (control === 'solo') assert.equal(m.active, 0)
          }
          assert.equal(m.phase, 'end')
          goals[0] += m.score[0]
          goals[1] += m.score[1]
        }
        console.log(control, difficulty, 'buts cumulés', goals)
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
    x: lateral ? 2 : sign * 13.66, z: lateral ? sign * 7.66 : 4,
    fx: lateral ? 0 : sign, fz: lateral ? sign : 0,
  })
  Object.assign(m.ball, {
    x: lateral ? 2 : sign * 14.17, z: lateral ? sign * 8.17 : 4,
  })
  m.update(1 / 60)
  assert.deepEqual(m.events, ['out'])
  assert.equal(m.owner, m.restartPlayer)
  assert.equal(m.players[m.owner].team, m.restartTeam)
}

test('deux lignes de touche, horloge arrêtée et lancer à la main vers un partenaire', () => {
  for (const edge of [-1, 1]) {
    const m = create({ rule: 'timed' })
    sendOut(m, 3, 'z', edge)
    assert.equal(m.restartKind, 'throw')
    assert.equal(m.restartTeam, 0)
    const thrower = m.restartPlayer
    assert.ok(m.players[thrower].z * edge > 8)
    assert.equal(m.ball.y, 1.85)
    const time = m.time
    const pos = { ...m.ball }
    advance(m, 2, { z: 1 })
    assert.equal(m.time, time)
    assert.deepEqual(m.ball, pos)
    assert.ok(m.restartTime > 1.9 && m.restartTime < 2.1)
    m.update(1 / 60, input(edge > 0 ? { pass: true } : { shoot: true }))
    assert.deepEqual(m.events, ['pass'])
    assert.equal(m.thrower, thrower)
    assert.ok(m.throwTime > 0 && m.ball.vy > 0 && m.ball.vz * edge < 0)
    assert.equal(m.restartKind, null)
    const receiver = m.receiver
    assert.ok(receiver >= 0 && receiver < 3 && receiver !== thrower)
    advance(m, 0.94)
    assert.equal(m.owner, receiver)
    assert.equal(m.thrower, -1)
  }
})

test('touche humaine automatique après 4 s et reprise autonome de l’IA', () => {
  const m = create()
  sendOut(m, 5, 'z', 1)
  advance(m, 3.93)
  assert.equal(m.restartKind, 'throw')
  assert.deepEqual(advance(m, 0.1), ['pass'])
  const other = create()
  sendOut(other, 0, 'z', -1)
  assert.equal(other.restartTeam, 1)
  assert.equal(other.restartKind, 'throw')
  assert.ok(advance(other, 1.75).includes('pass'))
  assert.equal(other.restartKind, null)
})

test('une balle encore sur la ligne reste en jeu puis donne une touche sans rebond', () => {
  const m = create()
  m.owner = -1
  Object.assign(m.ball, { x: 2, z: 8.02, vz: 5 })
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

test('mini, hauteur et largeur réduites, cage libre et victoire au troisième but', () => {
  const mini = create({ rule: 'mini' })
  assert.equal(mini.goalHalfWidth * 2, 1.65)
  assert.equal(mini.crossbar, 0.85)
  assert.equal(mini.keeper, -1)
  for (const [z, y] of [[1.2, 0.18], [0.1, 1.18]]) {
    for (const rule of ['three', 'mini']) {
      const m = create({ rule })
      m.owner = -1
      Object.assign(m.ball, { x: 14.1, z, y, vx: 8 })
      m.update(1 / 60)
      if (rule === 'mini') assert.equal(m.restartKind, 'goalKick')
      else assert.equal(m.phase, 'goal')
    }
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

test('un tacle grave de dos dans la bonne surface donne un penalty aux Verts comme aux Rouges', () => {
  for (const team of [0, 1]) {
    for (const rule of ['three', 'mini', 'timed', 'sunday']) {
      const m = create({ rule, difficulty: 2, seed: 0 })
      assert.deepEqual(challenge(m, team, 11.6, 0), ['penalty'])
      assert.equal(m.restartKind, 'penalty')
      assert.equal(m.restartTeam, team)
      assert.equal(m.players[m.keeper].team, 1 - team)
      assert.equal(Math.abs(m.ball.x), 10.7)
      assert.equal(m.ball.z, 0)
      assert.equal(m.active, team === 0 ? m.restartPlayer : m.keeper)
      assert.ok(m.penaltyActive && !m.shootout)
    }
  }
})

test('exclure tacles propres, contacts déjà établis, chocs lents et incidents hors de la bonne surface', () => {
  for (const [x, z, options] of [
    [10.2, 0, {}], [10.85, 0, {}], [11.6, 4, {}], [-11.6, 0, {}],
    [11.6, 0, { clean: true }], [11.6, 0, { gap: 0.82 }], [11.6, 0, { gap: 0.83 }],
    [11.6, 0, { gap: 0.88, speed: 0 }],
  ]) {
    const m = create({ difficulty: 2 })
    assert.ok(!challenge(m, 1, x, z, options).includes('penalty'))
    assert.equal(m.restartKind, null)
    assert.ok(!m.shootout && !m.penaltyActive)
  }
})

test('un penalty en match crédite le score courant ou donne une sortie de but, sans toucher aux compteurs de séance', () => {
  for (const seed of [0, 1]) {
    const m = create({ rule: 'timed', seed, difficulty: 2 })
    challenge(m, 0, 11.6, 0)
    const before = m.time
    assert.equal(m.startShootoutForTesting(), false)
    m.update(1 / 60, input({ x: 1, shoot: true }))
    assert.equal(m.startShootoutForTesting(), false)
    assert.ok(m.penaltyActive)
    assert.equal(m.restartKind, null)
    const events = advance(m, 0.5)
    assert.equal(m.time, before)
    if (seed === 0) {
      assert.ok(events.includes('goal'))
      assert.ok(!m.penaltyActive)
      assert.deepEqual(m.score, [1, 0])
      advance(m, CELEBRATION)
      assert.equal(m.owner, 3)
    } else {
      assert.ok(events.includes('miss') && m.penaltyActive)
      assert.deepEqual(m.score, [0, 0])
      advance(m, 1.25)
      assert.equal(m.restartKind, 'goalKick')
      assert.equal(m.restartTeam, 1)
    }
    assert.ok(!m.penaltyActive && !m.shootout)
    assert.equal(m.phase, 'play')
    assert.equal(m.keeper, -1)
    assert.deepEqual(m.penaltyShots, [0, 0])
    assert.deepEqual(m.penaltyScore, [0, 0])
  }
})

test('un penalty peut conclure le 2-0 du dimanche ou égaliser avant une séance indépendante', () => {
  for (const rule of ['sunday', 'timed']) {
    const m = create({ rule, difficulty: 2, seed: 0 })
    m.score[rule === 'sunday' ? 0 : 1] = 1
    challenge(m, 0, 11.6, 0)
    m.update(1 / 60, input({ x: 1, shoot: true }))
    advance(m, CELEBRATION + 0.5)
    if (rule === 'sunday') {
      assert.equal(m.phase, 'end')
      assert.deepEqual(m.score, [2, 0])
      assert.ok(!m.shootout)
    } else {
      assert.equal(m.phase, 'play')
      assert.deepEqual(m.score, [1, 1])
      assert.ok(m.startShootoutForTesting())
      assert.equal(m.restartPlayer, 0)
      assert.deepEqual(m.penaltyShots, [0, 0])
      assert.deepEqual(m.penaltyScore, [0, 0])
    }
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
  assert.deepEqual(shooters, [0, 3, 1, 4, 2, 5])
  assert.deepEqual(m.penaltyShots, [3, 3])
  assert.equal(results.length, 6)
  assert.deepEqual(m.penaltyScore, [3, 2])
  assert.deepEqual(m.score, [1, 1])
  assert.ok(m.shootout && !m.penaltyActive)
  assert.equal(m.phase, 'end')
})

test('la mort subite attend la réponse adverse, limite à dix paires en cas de nul', () => {
  for (const [seed, pairs, score] of [[7, 4, [3, 2]], [0, 5, [3, 4]], [404, 10, [8, 8]]]) {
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
    Object.assign(m.players[0], { x: 6, z: 0, vx: 0, vz: 0 })
    Object.assign(m.ball, { x: 6.6, z: 0 })
    for (const p of m.players.slice(3)) Object.assign(p, { x: p.id, z: p.id % 2 ? -6 : 6 })
    m.update(1 / 60, input({ shoot: true, boost: true }))
  }
  strike()
  assert.deepEqual(m.events, ['kick', 'boost'])
  assert.ok(m.boosted && m.ball.vx > 23 && m.ball.vy > 4)
  assert.ok(m.boostCooldown > BOOST_COOLDOWN - 0.02)
  const vz = m.ball.vz
  advance(m, 0.15)
  assert.ok(m.ball.y > 0.6 && Math.abs(m.ball.vz - vz) > 1)
  advance(m, 0.3)
  assert.equal(m.phase, 'goal')
  assert.equal(m.goalPlayer, 0)
  assert.equal(m.boosted, false)
  const left = m.boostCooldown
  advance(m, 2)
  assert.equal(m.boostCooldown, left)
  advance(m, 0.9)
  strike()
  assert.deepEqual(m.events, ['kick'])
  assert.ok(!m.boosted && m.ball.vx < 20)
  advance(m, CELEBRATION + 0.6)
  for (let i = 0; i < 48; i++) {
    m.owner = 0
    for (const p of m.players.slice(3)) Object.assign(p, { x: 12, z: (p.id - 4) * 4 })
    m.update(0.25)
  }
  assert.equal(m.boostCooldown, 0)
  strike()
  assert.ok(m.events.includes('boost'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { xpFor, levelOf, xpToReach, levelProgress, dailyChallenges, weeklyChallenge, weekOf, DAILY_MATCH_XP } from '../src/career/progress.ts'
import { loadCareer, recordMatch, challengesOf, cleanPseudo } from '../src/career/store.ts'

const match = (over = {}) => ({ mode: 'mini', result: 'win', goals: 3, conceded: 1, assists: 2, combos: 1, day: '2026-12-23', teams: ['Cocody', 'Têtus'], ...over })

test('XP : un match joué, la victoire, les buts, passes, combos et la cage inviolée', () => {
  assert.equal(xpFor(match()).total, 20 + 50 + 30 + 16 + 5)
  assert.equal(xpFor(match({ result: 'loss', goals: 0, conceded: 0, assists: 0, combos: 0 })).total, 20 + 15)
  assert.equal(xpFor(match({ mode: 'worldcup', goals: 0, assists: 0, combos: 0 })).total, 20 + 50 + 15)
})

test('Niveaux : 100 XP pour le niveau 2, puis 200 de plus, etc.', () => {
  assert.deepEqual([0, 99, 100, 299, 300, 4500].map(levelOf), [1, 1, 2, 2, 3, 10])
  assert.equal(xpToReach(10), 4500)
  const p = levelProgress(150)
  assert.equal(p.level, 2); assert.equal(p.ratio, .25)
})

test('Défis : trois du jour identiques pour tous, un de la semaine', () => {
  const a = dailyChallenges('2026-12-23')
  assert.equal(a.length, 3); assert.equal(new Set(a.map(c => c.id)).size, 3)
  assert.deepEqual(dailyChallenges('2026-12-23').map(c => c.id), a.map(c => c.id))
  assert.equal(weekOf('2026-12-23'), '2026-S52')
  assert.equal(weekOf('2026-01-01'), '2026-S01')
  assert.equal(weeklyChallenge('2026-12-21').id, weeklyChallenge('2026-12-27').id, 'même semaine du lundi au dimanche')
})

test('Carrière : un match ajoute XP, POTO COINS, totaux, historique et avance les défis', () => {
  const career = loadCareer({ getItem: () => null })
  const reward = recordMatch(career, match())
  assert.ok(reward.xp >= xpFor(match()).total)
  assert.equal(career.totals.matches, 1); assert.equal(career.totals.wins, 1); assert.equal(career.totals.goals, 3)
  assert.equal(career.history.length, 1)
  assert.ok(career.coins >= 12)
  const { daily, weekly } = challengesOf(career, '2026-12-23')
  assert.equal(daily.length, 3)
  assert.ok(weekly.value >= 0)
  // Un défi réussi n'est récompensé qu'une fois.
  const done = daily.filter(c => c.done).length
  recordMatch(career, match())
  assert.ok(challengesOf(career, '2026-12-23').daily.filter(c => c.done).length >= done)
})

test('Carrière : l’XP de match est plafonnée par jour', () => {
  const career = loadCareer({ getItem: () => null })
  let last
  for (let i = 0; i < 40; i++) last = recordMatch(career, match({ goals: 10, assists: 10, combos: 5 }))
  assert.equal(career.days['2026-12-23'].xp, DAILY_MATCH_XP)
  assert.equal(last.capped, true)
  assert.equal(career.history.length, 40)
  for (let i = 0; i < 20; i++) recordMatch(career, match())
  assert.equal(career.history.length, 50, 'historique limité à 50 matchs')
})

test('Pseudo : nettoyé et limité à 16 caractères', () => {
  assert.equal(cleanPseudo('  <b>Rodrigue_10</b> '), 'bRodrigue_10b')
  assert.equal(cleanPseudo('Kouamé du Plateau 2026').length, 16)
})

import { unlocked, buy, levelUnlocks, lockOf } from '../src/career/unlocks.ts'

test('Déblocages : par niveau ou en POTO COINS, jamais pour le teint', () => {
  const career = loadCareer({ getItem: () => null })
  for (let shade = 1; shade <= 10; shade++) assert.equal(unlocked(career, 'shade', shade), true, 'teint libre')
  assert.equal(unlocked(career, 'hair', 'afro'), true)
  assert.equal(unlocked(career, 'hair', 'locks'), false)
  career.xp = xpToReach(5)
  assert.equal(unlocked(career, 'hair', 'locks'), true, 'débloqué au niveau 5')
  assert.equal(unlocked(career, 'hair', 'cornrows'), false)
  assert.equal(buy(career, 'hair', 'cornrows'), false, 'pas assez de POTO COINS')
  career.coins = 100
  assert.equal(buy(career, 'hair', 'cornrows'), true)
  assert.equal(career.coins, 40)
  assert.equal(unlocked(career, 'hair', 'cornrows'), true)
  assert.equal(buy(career, 'hair', 'cornrows'), false, 'déjà acheté')
  assert.equal(buy(career, 'hair', 'locks'), false, 'les éléments de niveau ne s’achètent pas')
  assert.equal(lockOf('theme', 'or').coins, 150)
  assert.deepEqual(levelUnlocks(2, 3).map(u => u.id).sort(), ['accessory:headband', 'hair:crête'])
})

test('Déblocages : passer un niveau en fin de match annonce ce qui se débloque', () => {
  const career = loadCareer({ getItem: () => null })
  career.xp = xpToReach(3) - 10
  const reward = recordMatch(career, match())
  assert.equal(reward.before, 2)
  assert.ok(reward.after >= 3)
  assert.ok(reward.unlocks.includes('hair:crête'))
})

test('XP : un match contre un ami sur un autre appareil rapporte un bonus', () => {
  const duo = xpFor(match({ mode: 'duo', goals: 0, assists: 0, combos: 0 }))
  assert.equal(duo.total, 20 + 50 + 15)
  assert.ok(duo.parts.some(([label]) => /ami|friend/.test(label)))
})

test('Fin de match : XP du côté joué, jamais pour l’entraînement ni l’écran partagé', async () => {
  const fs = await import('node:fs')
  const main = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
  // L'invité d'un match à deux tient l'équipe 1 : score, passes et combos sont lus de son côté.
  assert.match(main, /return duo\.ranked\?duo\.ranked\.side:-1/)
  assert.match(main, /if\(mode!=='training'&&side>=0\)/)
  assert.match(main, /goals:m\.score\[side\],conceded:m\.score\[other\]/)
})

test('Divisions : points de saison, et descente d’une division à la saison suivante', async () => {
  const { divisionOf, rankOf, seasonName } = await import('../src/career/divisions.ts')
  assert.deepEqual([0, 14, 15, 45, 90, 150, 400].map(rankOf), [0, 0, 1, 2, 3, 4, 4])
  const start = divisionOf(0, 100)
  assert.equal(start.division.id, 'or', 'Diamant la saison passée : on repart en Or')
  assert.equal(start.relegated, true)
  assert.equal(start.missing, 90)
  assert.equal(divisionOf(95, 100).division.id, 'diamant')
  assert.equal(divisionOf(200, 0).next, undefined)
  assert.equal(divisionOf(10, 0).relegated, false)
  assert.match(seasonName('2027-T1'), /1 · 2027/)
})

test('Récompenses : titres gardés, couronne et maillots seulement s’ils sont gagnés', async () => {
  const { mergeAwards, keepEarned, bestAward, awardBadge, validAward } = await import('../src/career/rewards.ts')
  const { avatarSvg } = await import('../src/career/avatar.ts').catch(() => ({}))
  const list = []
  const added = mergeAwards(list, [{ kind: 'weekend', period: '2027-01-08', rank: 2 }, { kind: 'king', period: '2027-01', quartier: 0 }, { kind: 'king', period: '2027-01', quartier: 0 }, { kind: 'roi', period: 'x' }])
  assert.equal(added.length, 2, 'doublons et titres inconnus ignorés')
  assert.equal(mergeAwards(list, [{ kind: 'king', period: '2027-01', quartier: 0 }]).length, 0)
  assert.equal(validAward({ kind: 'weekend', period: '2027-01-08', rank: 4 }), false)
  const profile = { crown: true, jersey: 'champion' }
  keepEarned(profile, list)
  assert.deepEqual(profile, { crown: true, jersey: 'quartier' }, 'roi : couronne gardée ; pas champion : maillot retiré')
  keepEarned(profile, [])
  assert.equal(profile.crown, false)
  assert.equal(bestAward(list).kind, 'king')
  assert.match(awardBadge(list[1]).title, /Yopougon/)
  void avatarSvg
})

test('Carrière : titres relus et nettoyés au chargement', () => {
  const raw = JSON.stringify({ v: 1, profile: { pseudo: 'Ama', crown: true, jersey: 'king' }, awards: [{ kind: 'champion', period: '2027-T1' }, 'faux'] })
  const c = loadCareer({ getItem: () => raw })
  assert.deepEqual(c.awards, [{ kind: 'champion', period: '2027-T1' }])
  assert.equal(c.profile.crown, false, 'pas roi : pas de couronne')
  assert.equal(c.profile.jersey, 'quartier')
})

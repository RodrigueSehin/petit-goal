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

test('Coupe d’Abidjan : « Jouer pour mon quartier » ouvre Deux joueurs sur l’onglet En ligne', async () => {
  const fs = await import('node:fs')
  const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
  const profile = read('../src/career/profile.ts'), main = read('../src/main.ts'), duo = read('../src/duo.ts')
  assert.match(profile, /Jouer pour mon quartier/)
  assert.match(profile, /if \(btn\.dataset\.play != null\) \{ this\.close\(\); return this\.playOnline\(\) \}/)
  assert.match(main, /new CareerDesk\(document\.querySelector\('#setup \.brand'\),\(\)=>duo\.openOnline\(\)\)/)
  assert.match(duo, /openOnline\(\)\{\s*this\.open\(true\)\s*this\.tabs\('online'\)/)
  // Sans profil en ligne, le bouton propose d'abord de le mettre en ligne.
  assert.match(profile, /Mettre mon profil en ligne pour jouer/)
})

test('Calendrier : mêmes dates que le serveur, en cours avant à venir, fêtes et horizon', async () => {
  const { calendar, weekendWindow, cupRounds, seasonWindow, when } = await import('../src/career/calendar.ts')
  const server = await import('../neon/lib/periods.mjs')
  const cup = await import('../neon/lib/cup.mjs')
  const iso = w => [w.from?.toISOString() ?? w.since.toISOString(), (w.to ?? w.until).toISOString()]
  // Pendant le week-end (samedi), le serveur et le jeu parlent du même tournoi.
  for (const at of ['2027-01-09T12:00:00Z', '2027-01-10T23:00:00Z', '2026-12-26T10:00:00Z'])
    assert.deepEqual(iso(weekendWindow(new Date(at))), iso(server.weekendOf(new Date(at))))
  // Saisons et tours de la coupe.
  for (const at of ['2027-02-14T10:00:00Z', '2026-12-23T10:00:00Z', '2027-10-01T00:00:00Z'])
    assert.deepEqual(iso(seasonWindow(new Date(at))), iso(server.seasonOf(new Date(at))))
  assert.deepEqual(cupRounds(new Date('2027-02-01T00:00:00Z')).map(iso), cup.roundWindows('2027-02').map(iso))

  const now = new Date('2026-12-23T12:00:00Z')
  const list = calendar(now)
  assert.ok(list.length > 0 && list.length <= 9)
  assert.ok(list.every(e => e.to > now), 'rien de terminé')
  const firstUpcoming = list.findIndex(e => e.from > now)
  assert.ok(list.slice(firstUpcoming).every(e => e.from > now) && list.slice(0, firstUpcoming).every(e => e.from <= now), 'les événements en cours d’abord')
  const kinds = new Set(list.map(e => e.kind))
  for (const k of ['weekend', 'cup', 'kings', 'season', 'holiday']) assert.ok(kinds.has(k), k)
  const christmas = list.find(e => e.id === 'christmas-2026')
  assert.equal(christmas.from.toISOString(), '2026-12-25T00:00:00.000Z')
  assert.match(when(christmas, now), /Dans 2 j|In 2 d/)
  assert.equal(list.find(e => e.kind === 'weekend').from.toISOString(), '2026-12-25T18:00:00.000Z')
  // La fête de l'indépendance (7 août) n'apparaît que dans l'horizon de 75 jours.
  assert.equal(calendar(now).some(e => e.id.startsWith('independence')), false)
  assert.equal(calendar(new Date('2027-07-01T00:00:00Z')).some(e => e.id === 'independence-2027'), true)
})

test('Boutique : catalogue complet, prix fixes, achat unique, niveau jamais acheté, essai sans effet', async () => {
  const { shopItems, shopState, buy, wear, worn, lockOf, unlocked } = await import('../src/career/unlocks.ts')
  const items = shopItems()
  assert.equal(items.length, 19, 'tout ce qui est verrouillé est en vente')
  assert.ok(items.every(i => (i.coins !== undefined) !== (i.level !== undefined)), 'un prix en POTO COINS ou un niveau, pas les deux')
  assert.deepEqual([...new Set(items.map(i => i.field))], ['hair', 'dye', 'face', 'accessory', 'band', 'theme'], 'rangé par catégorie')
  assert.ok(items.filter(i => i.field === 'face').every(i => Number.isInteger(i.value)))

  const career = loadCareer({ getItem: () => JSON.stringify({ v: 1, coins: 100, xp: 0 }) })
  const cornrows = items.find(i => i.key === 'hair:cornrows'), bleu = items.find(i => i.key === 'dye:#2f6fd6'), locks = items.find(i => i.key === 'hair:locks')
  assert.deepEqual([shopState(career, cornrows), shopState(career, bleu), shopState(career, locks)], ['buy', 'buy', 'level'])
  // Un article réservé à un niveau ne s'achète pas, même avec assez de pièces.
  assert.equal(buy(career, locks.field, locks.value), false)
  assert.equal(career.coins, 100)
  // Un achat dépense exactement le prix affiché, une seule fois.
  assert.equal(buy(career, cornrows.field, cornrows.value), true)
  assert.equal(career.coins, 100 - lockOf('hair', 'cornrows').coins)
  assert.equal(buy(career, cornrows.field, cornrows.value), false)
  assert.equal(career.coins, 40, 'pas de deuxième débit')
  assert.deepEqual([shopState(career, cornrows), shopState(career, bleu)], ['yours', 'poor'])
  assert.equal(buy(career, bleu.field, bleu.value), false)
  assert.equal(career.coins, 40, 'trop cher : rien n’est débité')
  // Porter exige de posséder l'article ; un thème se porte comme une coiffure.
  assert.equal(wear(career, locks), false)
  assert.equal(career.profile.look.hair, undefined)
  assert.equal(wear(career, cornrows), true)
  assert.equal(career.profile.look.hair, 'cornrows')
  assert.equal(worn(career, cornrows), true)
  career.xp = 400
  const pagne = items.find(i => i.key === 'theme:pagne')
  assert.equal(unlocked(career, pagne.field, pagne.value), true, 'niveau atteint : à lui sans payer')
  assert.equal(wear(career, pagne), true)
  assert.equal(career.profile.theme, 'pagne')
})

test('Boutique : jamais de hasard ni d’argent réel, achats comptés sans nom d’article', async () => {
  const fs = await import('node:fs')
  const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
  for (const f of ['../src/career/shop.ts', '../src/career/unlocks.ts']) assert.doesNotMatch(read(f).replace(/\/\/.*$/gm, ''), /Math\.random|randomInt|crypto\.getRandom/, f + ' : aucun tirage au sort')
  const shop = read('../src/career/shop.ts'), profile = read('../src/career/profile.ts')
  assert.match(shop, /Aucun tirage au sort, aucun achat avec de l’argent réel/)
  assert.match(profile, /\['shop', bi\('Boutique', 'Shop'\)\]/)
  // Achat en deux temps, puis un seul compteur anonyme : ni l'article, ni le prix ne partent.
  assert.match(profile, /else if \(verb === 'ask'\) this\.shop\.confirm = key/)
  assert.match(profile, /measure\(\{ name: 'buy' \}\)/)
})

test('Sauvegarde du profil : export puis import redonnent la même carrière', async () => {
  const { exportCareer, importCareer } = await import('../src/career/store.ts')
  const c = loadCareer({ getItem: () => null })
  c.profile.pseudo = 'Zoé Kouamé'; c.coins = 42
  recordMatch(c, match())
  const text = exportCareer(c)
  assert.ok(text.startsWith('PP1:'))
  assert.deepEqual(importCareer(text), loadCareer({ getItem: () => JSON.stringify(c) }))
  assert.equal(importCareer('PP1:\n' + text.slice(4).replace(/(.{20})/g, '$1\n')).profile.pseudo, 'Zoé Kouamé', 'les retours à la ligne sont ignorés')
})

test('Sauvegarde du profil : un texte abîmé ou étranger est refusé, une valeur invalide est corrigée', async () => {
  const { exportCareer, importCareer } = await import('../src/career/store.ts')
  for (const bad of ['', 'bonjour', 'PP1:', 'PP1:!!!', 'PP1:' + btoa('pas du json'), 'PP1:' + btoa('{"v":2}')]) assert.equal(importCareer(bad), null, bad)
  const c = loadCareer({ getItem: () => null })
  c.xp = -50; c.profile.pseudo = '<b>x</b>'
  const back = importCareer(exportCareer(c))
  assert.equal(back.xp, 0); assert.equal(back.profile.pseudo, 'bxb')
})

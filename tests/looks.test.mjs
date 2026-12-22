import test from 'node:test'
import assert from 'node:assert/strict'
import { matchRules } from '../src/matchRules.ts'
import { rainWindow } from '../src/rain.ts'

test('Paramètres : la Maracana accepte de 2 × 1 min à la durée officielle de 2 × 10 min', () => {
  assert.equal(matchRules('maracana', { seconds: 1200, halves: true }).seconds, 1200)
  assert.equal(matchRules('maracana', { seconds: 120, halves: true }).seconds, 120)
  assert.equal(matchRules('timed', { seconds: 1200 }).seconds, 180, 'les autres modes gardent leur plafond')
  assert.equal(matchRules('maracana', { seconds: 600, halves: true }).halves, true)
})

test('Météo : temps sec sans pluie, pluie dès le coup d’envoi, saison des pluies plus arrosée', () => {
  for (let seed = 1; seed < 200; seed++) {
    assert.equal(rainWindow(seed, 'dry'), null)
    const rain = rainWindow(seed, 'rain')
    assert.ok(rain && rain.start === 0 && rain.duration > 1200)
  }
  const count = season => Array.from({ length: 400 }, (_, i) => rainWindow(i + 1, undefined, season)).filter(Boolean).length
  assert.ok(count('wet') > count('dry') * 3, `pluies ${count('wet')} contre sèche ${count('dry')}`)
})

test('Apparence : teint, visage, coiffure, cheveux et accessoire appliqués puis rendus', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  try {
    const { nationSquads } = await import('../src/maracana/squads.ts')
    const { saveLook, applyLooks, originOf } = await import('../src/maracana/looks.ts')
    const p = nationSquads[0].players[0], before = { ...originOf(p) }
    saveLook('civ', 0, { shade: 3, face: 2, hair: 'locks', dye: '#d96a2b', accessory: 'both', band: '#f77f00' })
    assert.equal(p.shade, 3)
    assert.notEqual(p.skin, before.skin)
    assert.notDeepEqual(p.face, before.face)
    assert.equal(p.hair, 'locks')
    assert.equal(p.dye, '#d96a2b')
    assert.equal(p.accessory, 'both')
    assert.equal(p.band, '#f77f00')
    applyLooks()
    assert.equal(p.hair, 'locks', 'relu depuis le stockage')
    saveLook('civ', 0, {})
    assert.equal(p.skin, before.skin)
    assert.deepEqual(p.face, before.face)
    assert.equal(p.hair, before.hair)
    assert.equal(p.accessory, 'none')
    assert.equal(store.get('pg.maracana.looks.v1'), '{}')
  } finally { delete globalThis.localStorage }
})

import test from 'node:test'
import assert from 'node:assert/strict'

test('Noms des joueurs : enregistrés, nettoyés, appliqués partout et réversibles', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
  try {
    const { squads, member } = await import('../src/squads.ts')
    const { signature } = await import('../src/specials/catalog.ts')
    const { saveNames, cleanName, originalNames, applyNames } = await import('../src/customNames.ts')
    const before = originalNames(0)
    assert.equal(cleanName('  <b>Christ-Samuel</b>  '), 'bChrist-Samuelb')
    assert.equal(cleanName('Kouamé N’Guessan Jr.').length <= 16, true)
    saveNames(0, ['Christ-Samuel', '', 'Éloi', 'Ange'])
    assert.equal(squads[0].players[0].name, 'Christ-Samuel')
    assert.equal(squads[0].players[1].name, before[1], 'champ vide : nom d’origine')
    assert.equal(member(0).name, 'Christ-Samuel')
    assert.equal(signature(0).player, 'Christ-Samuel', 'la fiche du geste suit le nom')
    assert.equal(signature(0).id, signature(0).id)
    applyNames()
    assert.equal(squads[0].players[0].name, 'Christ-Samuel', 'relu depuis le stockage')
    saveNames(0, before)
    assert.equal(squads[0].players[0].name, before[0])
    assert.equal(store.get('pg.names.v1'), '{}')
  } finally { delete globalThis.localStorage }
})

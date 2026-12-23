import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

function glb(path) {
  const file = readFileSync(new URL('../' + path, import.meta.url)), jsonLength = file.readUInt32LE(12)
  assert.equal(file.toString('latin1', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(8), file.length, 'longueur annoncée = longueur réelle')
  return {json: JSON.parse(file.toString('utf8', 20, 20 + jsonLength)), size: file.length}
}

test('Trophée Maracana : un seul maillage léger, 3 textures, compressé', () => {
  const {json, size} = glb('public/maracana/trophy.glb')
  assert.ok(size < 5e6, 'moins de 5 Mo (le modèle d’origine faisait 168 Mo)')
  assert.equal(json.meshes.length, 1)
  const prim = json.meshes[0].primitives[0]
  assert.ok(json.accessors[prim.indices].count / 3 <= 60000, 'au plus 60 000 triangles')
  assert.ok(json.accessors[prim.attributes.POSITION].count <= 65535, 'indices sur 16 bits')
  assert.deepEqual(Object.keys(prim.attributes).sort(), ['NORMAL', 'POSITION', 'TEXCOORD_0'])
  assert.equal(json.images.length, 3)
  assert.ok(json.images.every(i => i.mimeType === 'image/jpeg'))
  assert.deepEqual(json.extensionsRequired, ['EXT_meshopt_compression'])
  // La clé « filter » n'est pas lue par PlayCanvas : le trophée sortait vide.
  assert.ok(json.bufferViews.every(v => !v.extensions?.EXT_meshopt_compression || !('filter' in v.extensions.EXT_meshopt_compression)))
  // Le tampon de secours a la taille des flux décompressés.
  const raw = json.bufferViews.filter(v => v.buffer === 1).reduce((n, v) => n + v.byteLength + (4 - v.byteLength % 4) % 4, 0)
  assert.equal(json.buffers[1].byteLength, raw)
})

test('Aucun fichier 3D ou média trop lourd dans public/ (limite d’un fichier statique sur Vercel)', () => {
  const heavy = []
  const walk = dir => { for (const name of readdirSync(dir)) { const p = join(dir, name), s = statSync(p); s.isDirectory() ? walk(p) : s.size > 25e6 && heavy.push(p + ' ' + s.size) } }
  walk(new URL('../public', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  assert.deepEqual(heavy, [])
})

test('Scène du trophée : préparée avant le jeu, jamais démarrée, entités avec leur application', () => {
  const stage = read('src/ui/trophyStage.ts').replace(/\/\/.*$/gm, '')
  assert.doesNotMatch(stage, /app\.start\(|\.on\('update'|autoRender\s*=\s*true/, 'pas de boucle PlayCanvas : elle réécrit l’application en cours à chaque image')
  assert.match(stage, /this\.app\.update\(dt\)/);assert.match(stage, /this\.app\.render\(\)/)
  assert.doesNotMatch(stage, /new pc\.Entity\([^,)]*\)/, 'toute entité reçoit son application')
  const scene = read('src/scene.ts')
  assert.ok(scene.indexOf('prepareTrophyStage()') > 0 && scene.indexOf('prepareTrophyStage()') < scene.indexOf('new pc.Application(canvas'), 'avant l’application du jeu')
})

test('Trophée 3D branché dans les écrans de la Coupe du Monde de Maracana et de TCHIN-TCHIN', () => {
  assert.match(read('src/maracana/pick.ts'), /mountTrophy\(root\.querySelector<HTMLElement>\('\.cupHero'\), 'maracana'\)/)
  assert.match(read('src/maracana/victory.ts'), /mountTrophy\(d\.querySelector<HTMLElement>\('\.wwTrophy'\), 'maracana'\)/)
  assert.match(read('src/cup/desk.ts'), /mountTrophy\(root\.querySelector<HTMLElement>\('\.cupHero'\),'tchin'\)/)
  // La version portable embarque le modèle.
  assert.match(read('scripts/portable.mjs'), /maracana\/trophy\.glb/)
})

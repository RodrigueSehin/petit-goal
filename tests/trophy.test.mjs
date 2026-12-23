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

test('Trophée 3D tournant branché dans les écrans de choix de la Coupe du Monde de Maracana et de TCHIN-TCHIN', () => {
  assert.match(read('src/maracana/pick.ts'), /mountTrophy\(root\.querySelector<HTMLElement>\('\.cupHero'\), 'maracana'\)/)
  // À la victoire, le trophée est dans la scène 3D (remise des trophées) et non plus dans un bloc de la page.
  assert.doesNotMatch(read('src/maracana/victory.ts'), /mountTrophy|wwTrophy/)
  assert.match(read('src/cup/desk.ts'), /mountTrophy\(root\.querySelector<HTMLElement>\('\.cupHero'\),'tchin'\)/)
  // La version portable embarque le modèle.
  assert.match(read('scripts/portable.mjs'), /maracana\/trophy\.glb/)
})

test('Remise des trophées : qui entre, de quel côté, avec quel trophée', async () => {
  const {lineup} = await import('../src/cup/podium.ts')
  const ids = l => l.paths.map(p => p.id)
  // Coupe TCHIN-TCHIN : le capitaine et deux coéquipiers (le gardien porte le corps 6), ou deux sans gardien.
  const cup = lineup('cup'), mini = lineup('mini')
  assert.deepEqual([cup.captain, ids(cup), cup.trophy], [0, [1, 6, 2], 'tchin'])
  assert.deepEqual([mini.captain, ids(mini), mini.trophy], [0, [1, 2], 'tchin'])
  assert.deepEqual([mini.paths[1].x, mini.paths[1].slot], [1.25, 2], 'à trois, le joueur de droite prend le trajet intérieur')
  // Coupe du Monde de Maracana : six joueurs, d'un côté ou de l'autre du match.
  for (const [side, first] of [[0, 0], [1, 6]]) {
    const world = lineup('world', side)
    assert.equal(world.captain, first)
    assert.deepEqual(ids(world), [1, 2, 3, 4, 5].map(i => first + i), 'les cinq coéquipiers')
    assert.equal(world.trophy, 'maracana')
    assert.deepEqual(world.paths.map(p => p.slot), [1, 2, 3, 4, 5])
  }
  // Chaque coureur part de derrière et finit devant la caméra, sans deux joueurs au même endroit.
  const world = lineup('world')
  assert.ok(world.paths.every(p => p.z + p.dz < p.z && p.end > 1.5 && p.end < 2.5))
  const spots = new Set(world.paths.map(p => p.x.toFixed(2)))
  assert.equal(spots.size, 5)
  assert.ok(!spots.has('0.00'), 'personne devant le capitaine')
  // Le cadre est plus large à six qu'à trois.
  assert.ok(world.view.span > cup.view.span)
})

test('Remise des trophées : les deux trophées, la scène et la cérémonie de Maracana', () => {
  const ceremony = read('src/cup/ceremony.ts')
  assert.match(ceremony, /tchin:\{url:'cup\/trophy_tchin-tchin\.glb'/)
  assert.match(ceremony, /maracana:\{url:'maracana\/trophy\.glb'/)
  assert.doesNotMatch(ceremony, /goldShader|ribbons|breeze/, 'plus de dorure sur mesure : les trophées sont cuits')
  assert.match(read('src/scene.ts'), /podium\.pose\(elapsed,dt,still,lineup\(m\.maracana\?'world':mini\?'mini':'cup',side\)\)/)
  assert.match(read('src/ui/trophyStage.ts'), /url: 'cup\/trophy_tchin-tchin\.glb'/)
  const victory = read('src/maracana/victory.ts')
  assert.match(victory, /scene\.ceremony\(m, t, quiet, this\.side\)/)
  const main = read('src/main.ts')
  assert.match(main, /worldWin\.frame\(scene,game,input,dt/)
  assert.match(main, /worldWin\.start\(champion,club\(0\)\.short===champion\.nation\.toUpperCase\(\)\?0:1\)/)
  assert.match(main, /scene\.prepareTrophy\('maracana'\)/)
  // Le déclencheur d'essai n'existe qu'en développement local.
  assert.match(main, /if\(import\.meta\.env\.DEV&&localDev&&params\.has\('ceremony'\)\)/)
  // La version portable embarque les deux modèles.
  assert.match(read('scripts/portable.mjs'), /trophy_tchin-tchin\.glb/)
})

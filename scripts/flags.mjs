// Copie les drapeaux des 24 nations de la Coupe du Monde de Maracana depuis flag-icons (MIT)
// vers public/flags/, avec la licence. Seuls ces fichiers sont servis, pas toute la collection.
// Usage : node scripts/flags.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const source = path.join(root, 'node_modules/flag-icons')
const codes = ['ci', 'br', 'fr', 'ar', 'sn', 'ma', 'cm', 'ng', 'es', 'de', 'pt', 'gb-eng', 'gh', 'eg', 'it', 'uy', 'co', 'mx', 'us', 'jp', 'kr', 'sa', 'au', 'qa']
const out = path.join(root, 'public/flags')
fs.mkdirSync(out, { recursive: true })
for (const code of codes) fs.copyFileSync(path.join(source, 'flags/4x3', code + '.svg'), path.join(out, code + '.svg'))
fs.copyFileSync(path.join(source, 'LICENSE'), path.join(root, 'public/licenses/flag-icons.txt'))
console.log(codes.length + ' drapeaux copiés dans public/flags/')

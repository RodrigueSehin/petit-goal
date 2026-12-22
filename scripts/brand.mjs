import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {emblems} from './brand/emblems.mjs'
import {photos,slogans} from './brand/photos.mjs'
import {formats,poster} from './brand/posters.mjs'
import {stadiumById} from '../src/stadiums.ts'

const rows=[]
async function save(path,data,usage){
  const file=join('brand',path)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,data)
  const {width,height}=await sharp(data).metadata()
  rows.push(`| [${path}](${path}) | ${width} × ${height} | ${data.length} | ${usage} |`)
  console.log(file,width+'×'+height)
}

await photos(async (path,data,usage)=>{
  const stadium=stadiumById(path.match(/-(\w+)\.jpg$/)[1])
  await save(path,data,usage+' · '+stadium.name+' ('+stadium.city+')')
})
await emblems(save)
for(const [lang,slogan] of Object.entries(slogans)){
  for(const [key,[,,usage]] of Object.entries(formats)){
    await save('reseaux/'+lang+'/'+key+'.jpg',await poster(key,lang),usage+' · '+slogan)
  }
}

writeFileSync('brand/README.md',`# Petit Poto · Kit de marque

Les logos transparents reprennent le lettrage du menu. Le ballon du O et l’étoile forment l’icône. Les affiches montrent un duel à Yaoundé, sur le terrain de Chez Mado. Les captures en vue de dessus couvrent les dix stades.

Lancer \`npm ci\`, puis \`npm run brand\` à la racine du dépôt avec Node 22.22.2. Si Chromium manque, lancer \`npx playwright-core install chromium\` ou faire pointer \`CHROME_PATH\` vers son exécutable. Le [guide de publication](../docs/seo.md) détaille les formats et les recadrages. La [licence du jeu](../LICENSE) s’applique à ces visuels.

## Inventaire

Les dimensions sont données en pixels, largeur × hauteur. Pour les SVG, elles correspondent à la taille d’affichage par défaut. Les poids sont exprimés en octets.

| Fichier | Dimensions | Octets | Usage |
| --- | ---: | ---: | --- |
${rows.sort().join('\n')}
`)

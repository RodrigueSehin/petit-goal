import {SITE_URL} from '../../src/site.ts'
import {poster} from './posters.mjs'

const name='Petit Poto'
const description='De Biyem-Assi aux toits de Tokyo, choisis ton équipe et joue au foot sur seize terrains. Dribble, frappe et défie un ami ou l’IA dans ton navigateur.'
const theme='#042e32'
const image=SITE_URL+'partage.jpg'
const alt='Petit Poto — Le quartier t’attend ! À Abidjan, un attaquant évite un tacle sur le terrain de Chez Djessi.'
const game={
  '@context':'https://schema.org','@type':'VideoGame',
  name,description,url:SITE_URL,image,inLanguage:'fr',
  genre:['Sport','Football'],gamePlatform:['Navigateur web','Ordinateur','Téléphone'],
  playMode:['https://schema.org/SinglePlayer','https://schema.org/MultiPlayer'],
  numberOfPlayers:{'@type':'QuantitativeValue',minValue:1,maxValue:2},
  publisher:{'@type':'Person',name:'SEHIN'}
}
const manifest={
  id:SITE_URL,name,short_name:name,description,lang:'fr',scope:SITE_URL,start_url:SITE_URL,
  display:'standalone',theme_color:theme,background_color:theme,
  icons:['any','maskable'].flatMap(purpose=>[192,512].map(size=>({
    src:SITE_URL+(purpose==='maskable'?'maskable':'icone')+'-'+size+'.png',
    sizes:size+'x'+size,type:'image/png',purpose
  })))
}
const resources={
  'site.webmanifest':JSON.stringify(manifest,null,2)+'\n',
  'robots.txt':`User-agent: *\nAllow: /\nSitemap: ${SITE_URL}sitemap.xml\n`,
  'sitemap.xml':`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}</loc></url>
</urlset>\n`
}

function metadata(title,dev){
  const base=dev?'/':SITE_URL
  const tags=[
    {tag:'link',attrs:{rel:'canonical',href:SITE_URL}},
    {tag:'link',attrs:{rel:'icon',href:base+'favicon.ico',sizes:'16x16 32x32 48x48'}},
    {tag:'link',attrs:{rel:'icon',href:base+'favicon.svg',type:'image/svg+xml',sizes:'any'}},
    {tag:'link',attrs:{rel:'apple-touch-icon',href:base+'apple-touch-icon.png',sizes:'180x180'}},
    {tag:'script',attrs:{type:'application/ld+json'},children:JSON.stringify(game)}
  ]
  if(!dev)tags.push({tag:'link',attrs:{rel:'manifest',href:SITE_URL+'site.webmanifest'}})
  const meta={
    description,'theme-color':theme,
    'og:title':title,'og:description':description,'og:type':'website','og:url':SITE_URL,'og:site_name':name,
    'og:locale':'fr_FR','og:image':image,'og:image:width':'1200','og:image:height':'630',
    'og:image:type':'image/jpeg','og:image:alt':alt,
    'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
    'twitter:image':image,'twitter:image:alt':alt
  }
  for(const [key,content] of Object.entries(meta)){
    tags.push({tag:'meta',attrs:{[key.startsWith('og:')?'property':'name']:key,content}})
  }
  // La déclaration d’encodage doit rester dans les 1024 premiers octets.
  return tags.map(tag=>({...tag,injectTo:'head'}))
}

// Vite écrit ces balises avant publication. Aucun script client ni appel
// extérieur n'est nécessaire pour que les robots puissent les lire.
export function publication(){
  return {
    name:'petit-goal-publication',
    transformIndexHtml(html,ctx){
      return metadata(html.match(/<title>([^<]+)<\/title>/)[1],!!ctx.server)
    },
    async generateBundle(){
      for(const [fileName,source] of Object.entries(resources))this.emitFile({type:'asset',fileName,source})
      this.emitFile({type:'asset',fileName:'partage.jpg',source:await poster('partage')})
    }
  }
}

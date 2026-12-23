// Fabrique une copie jouable par double-clic. Aucun appel CDN ni serveur requis.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output=join(root,'portable')
const read=(file,encoding='utf8')=>readFileSync(join(root,'dist',file),encoding)
const list=dir=>readdirSync(join(root,'dist',dir)).filter(f=>!f.startsWith('.')).sort()
// Ne déclencher aucune requête externe par double-clic.
let html=read('index.html')
  .replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>/g,'')
  .replace('</head>', '<link rel="icon" href="data:image/svg+xml;base64,'+read('favicon.svg','base64')+'"></head>')
const files={}
files['chez-djess.webp']=read('chez-djess.webp','base64')
// Les anciennes scènes et les fonds de pause de réserve restent hors du jeu.
for(const name of ['motion.glb','town.glb','anims.glb']){
  const id='models/'+name
  files[id]=read(id,'base64')
}
for(const name of ['trophy_tchin-tchin.glb','trophy.webp','spin.webp'])files['cup/'+name]=read('cup/'+name,'base64')
// Trophée 3D de la Coupe du Monde de Maracana (voir art/maracana/trophy.py et ui/trophyStage.ts).
files['maracana/trophy.glb']=read('maracana/trophy.glb','base64')
const voices=list('tribunes').filter(name=>name.endsWith('.mp3'))
if(voices.length!==150)throw new Error('Inventaire des 150 répliques à vérifier')
for(const name of voices)files['tribunes/'+name]=read('tribunes/'+name,'base64')
const bootstrap=`window.__pg={};
for(const [name,raw] of Object.entries(${JSON.stringify(files)})){
 const data=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));
 window.__pg[name]=URL.createObjectURL(new Blob([data],{type:name.endsWith('.mp3')?'audio/mpeg':name.endsWith('.webp')?'image/webp':'model/gltf-binary'}));
}`
html=html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,(_,path)=>'<style>'+read(path)+'</style>')
html=html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,(_,path)=>{
 const content=read(path).replaceAll(/<\/script/gi,'<\\/script')
 return '<script type="module">'+bootstrap+'\n'+content+'\n</script>'
})
const licenses=list('licenses').map(f=>read('licenses/'+f)).join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
html=html.replace('</body>',()=>'<template id="licenses"><pre>'+licenses+'</pre></template></body>')
if(!html.includes('window.__pg')||html.includes('src="./')||html.includes('href="./')) throw new Error('Dépendances non intégrées')
mkdirSync(output,{recursive:true})
writeFileSync(join(output,'Petit-Poto.html'),html)
console.log('Version autonome prête, '+(Buffer.byteLength(html)/1e6).toFixed(2)+' Mo')

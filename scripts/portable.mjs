// Fabrique une copie jouable par double-clic. Aucun appel CDN ni serveur requis.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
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
for(const dir of ['models','illustrations']){
  for(const name of list(dir)){
    if(name==='players.glb'||name==='neighborhood.glb')continue // comparaison A/B servie par le site de développement
    const id=dir+'/'+name
    files[id]=read(id,'base64')
  }
}
if(Object.keys(files).length!==5) throw new Error('Inventaire audiovisuel à vérifier')
if(existsSync(join(root,'dist/tribunes'))){
  for(const file of list('tribunes'))if(file.endsWith('.mp3'))files['tribunes/'+file]=read('tribunes/'+file,'base64')
}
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
writeFileSync(join(output,'Petit-Goal.html'),html)
console.log('Version autonome prête, '+(Buffer.byteLength(html)/1e6).toFixed(2)+' Mo')

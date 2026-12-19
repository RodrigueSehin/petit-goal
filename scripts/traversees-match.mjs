// Traversées maillot / short / peau pendant des matchs simulés, étages du corps actifs, tissu compris.
// Chaque joueur est posé comme dans scene.ts (pose de jeu, couche corps, tissu, appuis) ; une image sur `pas`
// est relevée et ses surfaces extérieures sont croisées arête contre triangle (scripts/intersections.mjs).
//
//   node --experimental-strip-types scripts/traversees-match.mjs            quatre matchs, environ 3 500 poses
//   SEED=73 IMAGES=600 node --experimental-strip-types scripts/traversees-match.mjs   un match, plus court
//
// Sortie : les paires de surfaces les plus fréquentes (« surfaces os|os [geste] », en triangles), puis, par geste,
// les poses fautives sur les poses relevées. Le geste est la liste des drapeaux vrais de la pose (`run`, `kick`,
// `hold`…), « repos » si aucun.
import {fileURLToPath} from 'node:url'
import {gltf} from './skin-sample.mjs'
import {crossings} from './intersections.mjs'
import {tailoring} from '../src/tailoring.ts'
import {Match} from '../src/match.ts'
import {joueur,jouer} from '../tests/fixtures/vivant.mjs'

/** Les quatre matchs de la sonde : graine et règle. */
export const MATCHS=[[517,'three'],[73,'timed'],[911,'three'],[29,'sunday']]
const noms=gltf.skins.map(s=>s.joints.map(j=>gltf.nodes[j].name))
const compte=(id,n)=>gltf.meshes.find(v=>v.name==='P'+id+'_'+n).extras.counts[0]

/** Joue les matchs et rend {gestes:{geste:[fautives,poses]}, paires:{clé:triangles}}. */
export function traversees({matchs=MATCHS,images=1500,pas=12}={}){
 const gestes={},paires={}
 for(const [seed,rule] of matchs){
  const m=new Match({difficulty:1,control:'team',rule,seed})
  const rigs=m.players.map(p=>{
   const r=joueur(p.id),gardien=p.id===2||p.id===5
   const part=gardien?'Keeper':'Jersey'
   r.M={j:r.echantillon.mesh(part),s:r.echantillon.mesh('Shorts'),b:r.echantillon.mesh('Skin'),part}
   r.motion=tailoring(r.entity,[r.M.j.morph,r.M.s.morph],{gardien})
   const finir=r.finir
   r.finir=(dt,libre,etat)=>{finir(dt,libre,etat);r.motion(p,dt,r.stride,true)}
   return r
  })
  jouer(m,rigs,images,(r,p,e,f)=>{
   if((f+p.id)%pas)return
   const {j,s,b,part}=r.M,id=p.id
   r.echantillon.update(1/60)   // lit les matrices dans la pose appliquée puis rend la phase de jeu
   const a=crossings(j,compte(id,part),s,compte(id,'Shorts'))
   const c=part==='Keeper'?[]:crossings(j,compte(id,part),b,b.indices.length/3)
   const d=crossings(s,compte(id,'Shorts'),b,b.indices.length/3)
   const geste=Object.entries(e).filter(([,v])=>v).map(([k])=>k).join('+')||'repos'
   const g=gestes[geste]??=[0,0]
   g[1]++
   if(!(a.length+c.length+d.length))return
   g[0]++
   const os=(mesh,tri)=>{
    const acc={}
    for(let k=0;k<3;k++){const v=mesh.indices[3*tri+k];for(let q=4*v;q<4*v+4;q++)if(mesh.weights[q])acc[noms[id][mesh.bones[q]]]=(acc[noms[id][mesh.bones[q]]]||0)+mesh.weights[q]}
    return Object.entries(acc).sort((x,y)=>y[1]-x[1])[0][0].replace(/^P\d_/,'')
   }
   for(const [L,X,A,B] of [['maillot×short',a,j,s],['maillot×peau',c,j,b],['short×peau',d,s,b]])
    for(const x of X){const k=L+' '+os(A,x.i).replace(/\d/,'#')+'|'+os(B,x.j)+' ['+geste+']';paires[k]=(paires[k]||0)+1}
  })
 }
 return {gestes,paires}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const matchs=MATCHS.filter(x=>!process.env.SEED||+process.env.SEED===x[0])
 const {gestes,paires}=traversees({matchs,images:+(process.env.IMAGES||1500),pas:+(process.env.PAS||12)})
 console.log(Object.entries(paires).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([k,v])=>v+' '+k).join('\n'))
 console.log(Object.entries(gestes).map(([k,v])=>k+' '+v[0]+'/'+v[1]).join(' · '))
}

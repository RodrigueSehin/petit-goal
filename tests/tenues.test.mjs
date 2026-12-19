import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bytes,gltf,sample} from '../scripts/skin-sample.mjs'

const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
function radius(mesh,key){
 const points=mesh.loops[key].map(i=>mesh.point(i))
 return mean(points.map((p,i)=>p.distance(points[(i+points.length/2)%points.length])*.5))
}
test('Patrons cousus • budget hors encre, deux niveaux de détail et poids normalisés',()=>{
 assert.ok(bytes.length-1829320<=1500000)
 for(let id=0;id<8;id++){
  const r=sample(id)
  for(const [part,budget] of Object.entries({Jersey:2500,Keeper:2900,Shorts:1500,Socks:600})){
   let high
   for(const suffix of ['','Low']){
    const name=part+suffix
    const asset=gltf.meshes.find(m=>m.name==='P'+id+'_'+name)
    const triangles=asset.extras.counts.slice(0,-1).reduce((a,b)=>a+b,0)
    if(!suffix)high=triangles
    assert.ok(triangles<=(suffix?high/2:budget),name)
    const m=r.mesh(name)
    for(let i=0;i<m.weights.length;i+=4)
      assert.equal(m.weights[i]+m.weights[i+1]+m.weights[i+2]+m.weights[i+3],255)
   }
  }
 }
})
test('Aisance au repos • six ouvertures, distance à la cuisse, au bassin et au deltoïde',()=>{
 const r=sample(0),shirt=r.mesh('Jersey'),short=r.mesh('Shorts'),body=r.mesh('Skin')
 const gap=radius(shirt,'ourlet')-radius(short,'taille1')
 const shoulder=mean([6,18].map(i=>shirt.point(shirt.loops.torse9[i]).distance(body.point(body.loops.torse9[i]))))
 assert.equal(shirt.loops.ourlet.length,24)
 assert.equal(shirt.loops.col.length,24)
 assert.ok(gap>=.025&&shoulder<=.015)
 for(const s of ['L','R']){
  const sleeve=radius(shirt,'revers'+s)-radius(body,'bras'+s+'4')
  const thigh=radius(short,'ouverture'+s)-radius(body,'jambe'+s+'4')
  assert.equal(shirt.loops['revers'+s].length,16)
  assert.equal(short.loops['ouverture'+s].length,16)
  assert.ok(sleeve>=.015&&thigh>=.025)
  console.log(s,'écarts en mètres',{sleeve,thigh,gap,shoulder})
 }
})

import {tailoring} from '../src/tailoring.ts'
import {testFit,testGestes} from '../scripts/fit-probe.mjs'
import {Quat,Vec3} from 'playcanvas'
test('Aisance par zone au repos • appui sur les épaules et la poitrine, espace au ventre et au dos, ligne en A',()=>{
 // Distances du vêtement au corps entier (parties cachées comprises), en
 // millimètres, mesurées par scripts/couture.py à la compilation.
 const a=gltf.meshes.find(m=>m.name==='P0_Jersey').extras.aisance
 console.log('Aisance en millimètres',a)
 // Appui : le tissu repose sur les épaules et la poitrine, puis il pend.
 assert.ok(a.epaule>=4&&a.epaule<=15)
 assert.ok(a.poitrine>=12&&a.poitrine<=26&&a.omoplates>=12&&a.omoplates<=26)
 // Espace visible : le seuil de lecture à la distance de jeu est de 28 mm.
 assert.ok(a.ventre>=40&&a.reins>=40&&a.taille>=55&&a.flanc_diagonale>=28)
 assert.ok(a.ventre>a.poitrine+15&&a.reins>a.omoplates+15)
 // Ligne en A : le tour du maillot croît de l'aisselle à l'ourlet.
 const t=a.tours
 assert.ok(t.flanc<t.ventre&&t.ventre<t.taille&&t.taille<t.ourlet)
 // Col ouvert, posé sur les épaules.
 assert.ok(a.col_cote>=15&&a.col_nuque>=24&&a.col_v>=15)
 // La manche repose près du bras à l'extérieur et s'ouvre devant et derrière.
 assert.ok(a.manche_dehors>=25&&a.manche_dehors<=40&&a.manche_devant>=40&&a.manche_derriere>=40&&a.manche_dedans>=10)
 // Le short pend des hanches et des fesses.
 assert.ok(a.short_devant>=20&&a.short_devant<a.short_dehors&&a.short_dehors<a.short_derriere&&a.short_derriere>=65)
 assert.ok(Math.min(a.ourlet_devant,a.ourlet_cote,a.ourlet_dos)>=45)
})

test('Arêtes du tissu contre peau et short • cinq clips à 60 Hz et 24 matchs à graines fixes',()=>{
 const fit=testFit()
 console.log('Contrôle sur les triangles',fit)
 assert.equal(fit.poses,5*60+24)
 assert.equal(fit.contacts,0)
})
test('Battement des bords du tissu et dépassement sur arrêt net',()=>{
 const r=sample(0),shirt=r.mesh('Jersey'),short=r.mesh('Shorts')
 const motion=tailoring(r.entity,[shirt.morph,short.morph])
 const at=()=>[shirt.point(shirt.loops.ourlet[0]).z,shirt.point(shirt.loops.ourlet[12]).z,
   shirt.point(shirt.loops.reversL[0]).z,short.point(short.loops.ouvertureL[0]).z]
 const rest=at()
 function exercise(speed){
  const rows=[]
  motion({vx:0,vz:0},.2,0,false)
  for(let k=0;k<180;k++){
   const t=k/60
   motion({vx:0,vz:t<2?speed:0},1/60,t*(5+speed*1.47),true)
   r.update()
   rows.push(at().map((v,j)=>v-rest[j]))
  }
  return rows
 }
 const sprint=exercise(5.8),run=exercise(4.35)
 const swing=(rows,j)=>{
  const sequence=rows.slice(45,120).map(row=>row[j])
  return Math.max(...sequence)-Math.min(...sequence)
 }
 const hem=swing(sprint,1),sleeve=swing(run,2),leg=swing(run,3)
 const stop=sprint.slice(120).map(row=>row[0])
 const beyond=Math.max(...stop),settle=(1+stop.findLastIndex(v=>Math.abs(v)>.002))/60
 console.log('Mètres et secondes',{hem,sleeve,leg,beyond,settle})
 assert.ok(hem>=.04&&hem<=.15&&sleeve>=.02&&leg>=.02)
 // Arrêt net : l'ourlet part devant puis revient en oscillant (élan de
 // drape.ts, 1,3 Hz) ; il se pose en 1,1 s au plus.
 assert.ok(beyond>=.03&&settle>=.3&&settle<=1.1)
 motion({vx:0,vz:0},.8,0,true);r.update()
 assert.deepEqual(at(),rest)
})

// ——— Poses de référence : ouvertures, ombres de contact, os de tissu ———
const center=(mesh,key)=>mesh.loops[key].reduce((c,i)=>c.add(mesh.point(i)),new Vec3()).mulScalar(1/mesh.loops[key].length)
const nearest=(a,ka,b,kb)=>Math.min(...a.loops[ka].map(i=>{const p=a.point(i);return Math.min(...b.loops[kb].map(j=>p.distance(b.point(j))))}))
function atelier(id=0,options){
 const r=sample(id),shirt=r.mesh('Jersey'),short=r.mesh('Shorts'),body=r.mesh('Skin')
 const motion=tailoring(r.entity,[shirt.morph,short.morph],options)
 const p={vx:0,vz:0}
 // `jeu` écrit la pose comme le jeu (repère de Body), `corps` retouche les os
 // que la couche laisse au repos dans ce chantier (buste, clavicules).
 const frame=(n,jeu,corps,phase=0)=>{
  for(let i=0;i<n;i++){
   r.corps.reprendre();jeu?.(r)
   r.apply(1/60,{libre:true});corps?.(r)
   motion(p,1/60,phase,true);r.update()
  }
 }
 motion(p,.2,0,false);frame(2)
 return {r,shirt,short,body,motion,frame,p}
}
const poses={
 repos:{},
 'bras levés':{jeu:r=>{for(const l of r.limbs)l.upper.setLocalEulerAngles(-150,0,0)}},
 'bras devant':{jeu:r=>{for(const l of r.limbs){l.upper.setLocalEulerAngles(-70,0,0);l.lower.setLocalEulerAngles(-30,0,0)}}},
 'buste penché':{jeu:r=>r.body.setLocalEulerAngles(22,0,0)},
 'buste tourné':{corps:r=>r.get('Chest').setLocalEulerAngles(0,18,0)},
 'épaules levées':{corps:r=>['L','R'].forEach((s,k)=>r.get('Clavicle'+s).setLocalEulerAngles(0,0,(k?-1:1)*16))},
 'cuisse levée':{jeu:r=>r.limbs[0].leg.setLocalEulerAngles(-70,0,0)}
}
test('Ouvertures sur les poses de référence • col, manches, ourlet et jambes du short restent ouverts',()=>{
 for(const [nom,pose] of Object.entries(poses)){
  const {shirt,short,body,frame}=atelier()
  frame(40,pose.jeu,pose.corps)
  // Écart moyen des rayons, et plus petite distance entre le bord et le corps.
  const col=radius(shirt,'col')-radius(body,'cou0'),colMin=nearest(shirt,'col',body,'cou0')
  const ourlet=radius(shirt,'ourlet')-radius(short,'taille1')
  const mesures={col,colMin,ourlet}
  assert.ok(col>=.02&&colMin>=.012&&ourlet>=.04,nom+' '+JSON.stringify(mesures))
  for(const s of ['L','R']){
   const manche=radius(shirt,'revers'+s)-radius(body,'bras'+s+'4'),mancheMin=nearest(shirt,'revers'+s,body,'bras'+s+'4')
   const jambe=radius(short,'ouverture'+s)-radius(body,'jambe'+s+'4'),jambeMin=nearest(short,'ouverture'+s,body,'jambe'+s+'4')
   Object.assign(mesures,{['manche'+s]:manche,['jambe'+s]:jambe})
   assert.ok(manche>=.025&&mancheMin>=.008&&jambe>=.03&&jambeMin>=.012,nom+' '+s+' '+JSON.stringify({manche,mancheMin,jambe,jambeMin}))
  }
  console.log(nom,Object.fromEntries(Object.entries(mesures).map(([k,v])=>[k,+(v*1000).toFixed(0)])),'mm')
 }
})
test('Ombres de contact • chaque bord porte une ombre placée sur le bord, d\'au moins 2 px à la distance de jeu',()=>{
 for(const [nom,pose] of Object.entries(poses)){
  const {shirt,short,motion,frame}=atelier()
  frame(40,pose.jeu,pose.corps)
  const {peau,short:hem}=motion.bords
  const bord=(data,k)=>({e:new Vec3(data[12*k],data[12*k+1],data[12*k+2]),r:data[12*k+3],a:new Vec3(data[12*k+4],data[12*k+5],data[12*k+6]),l:data[12*k+7]})
  // L'ombre visible va du bord jusqu'à 60 % de la longueur (seuil du shader).
  // 16 mm par pixel sur téléphone (docs/mesures-pixels.md) : 2 px = 32 mm.
  const checks=[[bord(peau,0),center(shirt,'reversL'),.03],[bord(peau,1),center(shirt,'reversR'),.03],
   [bord(peau,2),center(short,'ouvertureL'),.035],[bord(peau,3),center(short,'ouvertureR'),.035],[bord(hem,0),center(shirt,'ourlet'),.03]]
  for(const [k,[b,c,tolerance]] of checks.entries()){
   const d=c.clone().sub(b.e),along=d.dot(b.a)
   assert.ok(b.r>0&&.6*b.l>=.032,nom+' '+k)
   // Le centre du bord est sur le plan de l'ombre et près de son axe.
   assert.ok(Math.abs(along)<=tolerance&&d.sub(b.a.clone().mulScalar(along)).length()<=tolerance,nom+' '+k+' '+along+' '+d.length())
  }
  // Col : le haut du col est au niveau du plan, l'ombre est dedans.
  const col=bord(peau,4)
  for(const i of shirt.loops.col){
   const d=shirt.point(i).sub(col.e)
   const s=d.dot(col.a)+peau[12*4+11]*Math.abs(d.dot(new Vec3(peau[12*4+8],peau[12*4+9],peau[12*4+10])))
   assert.ok(Math.abs(s)<=.03,nom+' col '+s)
  }
 }
})
test('Os de tissu • l\'ourlet glisse sur le short quand le buste tourne, l\'épaule du maillot suit la clavicule',()=>{
 const {r,shirt,short,body,frame}=atelier()
 const hem=i=>shirt.point(shirt.loops.ourlet[i]).clone(),belt=i=>short.point(short.loops.taille1[i]).clone()
 const rest=[0,6,12,18].map(hem),still=belt(6)
 // 15° de contre-rotation du buste : l'ourlet suit le buste, le short reste.
 const slide=[]
 for(let k=0;k<40;k++){frame(1,null,r=>r.get('Chest').setLocalEulerAngles(0,15,0));slide.push(hem(6).distance(rest[1]))}
 const settled=slide.at(-1),half=(1+slide.findIndex(v=>v>=.5*settled))/60
 console.log('Glissement de l\'ourlet à 15° (mm)',+(settled*1000).toFixed(1),'• demi-réponse (s)',+half.toFixed(3))
 assert.ok(settled>=.04&&settled<=.075&&belt(6).distance(still)<1e-6)
 // Le tissu arrive après le buste : entre 60 et 180 ms pour la moitié du chemin.
 assert.ok(half>=.06&&half<=.18)
 frame(60)
 assert.ok(hem(6).distance(rest[1])<5e-4)
 // Clavicule levée de 20° : l'épaule du maillot monte avec la peau, sans retard.
 const top=()=>shirt.point(shirt.loops.torse9[6]).clone(),skin=()=>body.point(body.loops.torse9[6]).clone()
 const t0=top(),s0=skin(),gap0=t0.y-s0.y
 frame(1,null,r=>r.get('ClavicleL').setLocalEulerAngles(0,0,20))
 const rise=top().y-t0.y,under=skin().y-s0.y
 console.log('Épaule du maillot (mm)',+(rise*1000).toFixed(1),'• peau',+(under*1000).toFixed(1))
 assert.ok(rise>=.025&&top().y-skin().y>=gap0-.004)
 // À la descente, le tissu retombe après l'épaule : 40 à 120 ms.
 frame(20,null,r=>r.get('ClavicleL').setLocalEulerAngles(0,0,20))
 const high=top().y,fall=[]
 for(let k=0;k<30;k++){frame(1);fall.push(top().y)}
 const late=(1+fall.findIndex(v=>v<=(high+t0.y)/2))/60
 console.log('Retombée de l\'épaule du maillot, demi-réponse (s)',+late.toFixed(3))
 assert.ok(late>=.04&&late<=.12&&Math.abs(fall.at(-1)-t0.y)<5e-4)
})
test('Niveau léger • pas de particules, charnières et pilotes sans retard',()=>{
 const {r,shirt,frame,p}=atelier(0,{leger:true})
 const hem=i=>shirt.point(shirt.loops.ourlet[i]).clone(),rest=[hem(6),hem(12)]
 frame(1,null,r=>r.get('Chest').setLocalEulerAngles(0,15,0))
 // Sans retard : l'ourlet est à sa place dès la première image.
 assert.ok(hem(6).distance(rest[0])>=.04)
 frame(1)
 assert.ok(hem(6).distance(rest[0])<1e-6)
 // En course, l'ourlet bat par ses charnières, dans les mêmes bornes.
 p.vz=5.8
 let low=Infinity,high=-Infinity
 for(let k=0;k<90;k++){frame(1,null,null,k/60*13.5);const z=hem(12).z-rest[1].z;low=Math.min(low,z);high=Math.max(high,z)}
 assert.ok(high-low>=.03&&high-low<=.15,String(high-low))
})
test('Traversées sur les gestes élargis • touche ballon derrière la tête, bras levés, buste tourné, clavicules, bassin, frappe, garde ; maillot de gardien compris',()=>{
 const fit=testGestes()
 console.log('Gestes élargis',fit)
 assert.ok(fit.poses>=260)
 assert.equal(fit.contacts,0)
})
test('Plis de tension • nuls au repos, pilotés par le bras en avant, le buste tourné et le buste penché',()=>{
 const {motion,frame}=atelier()
 frame(5)
 assert.deepEqual([...motion.plis],[0,0,0,0])
 // Bras gauche tendu devant à 75° : le dessin du côté gauche seulement.
 frame(30,r=>r.limbs[0].upper.setLocalEulerAngles(-75,0,0))
 assert.ok(motion.plis[0]>.8&&motion.plis[1]===0,String(motion.plis[0]))
 frame(30)
 // Buste tourné de 18° d'un côté puis de l'autre : diagonales, signe du côté.
 frame(40,null,r=>r.get('Chest').setLocalEulerAngles(0,18,0))
 assert.ok(motion.plis[2]>.5)
 frame(40,null,r=>r.get('Chest').setLocalEulerAngles(0,-18,0))
 assert.ok(motion.plis[2]<-.5)
 // Buste penché : plis du ventre.
 frame(20,r=>r.body.setLocalEulerAngles(22,0,0))
 assert.ok(motion.plis[3]>.9)
})
test('Match simulé • traversées maillot, short et peau, couche corps et tissu actifs, plafonds par geste',async()=>{
 // Un des quatre matchs de scripts/traversees-match.mjs (graine 73), une pose sur douze par joueur.
 // Plafonds atteints au tour « traversées » (19 décembre 2026) ; avant lui (14f6483) : course 32/616, repos 10/117, garde 1/224.
 const {traversees}=await import('../scripts/traversees-match.mjs')
 const {gestes}=traversees({matchs:[[73,'timed']]})
 const plafonds={repos:1,run:7,'kick+run':2,hold:3,'keep+guarding':0,'keep+guarding+dive':0,'caught+guarding':0,toss:0}
 for(const [geste,max] of Object.entries(plafonds)){
  const [fautives,poses]=gestes[geste]??[0,0]
  assert.ok(fautives<=max,geste+' '+fautives+'/'+poses+' (plafond '+max+')')
 }
 const total=Object.values(gestes).reduce((n,[f])=>n+f,0)
 assert.ok(total<=17,'total '+total)
})

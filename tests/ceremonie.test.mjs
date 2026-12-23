// Remise de la coupe (src/cup/ceremony.ts) posée sur le squelette 0.10 : elle passe par la couche corps comme
// frame(), les mains du capitaine restent sur le socle, le buste ne saute pas, la pose de la photo est stable.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GraphNode,Mat4,Vec3} from 'playcanvas'
import {joueur} from './fixtures/vivant.mjs'
import {winnerCeremony,lineup} from '../src/cup/ceremony.ts'
import {handOffset} from '../src/throw.ts'
import {tailoring} from '../src/tailoring.ts'
import {CLAVICULE} from '../src/corps/epaules.ts'
import {PLI_MIN} from '../src/corps/secondaire.ts'

// La cérémonie lit la taille de la fenêtre pour sa caméra et l'adresse du modèle de la coupe.
globalThis.innerWidth??=1280;globalThis.innerHeight??=720;globalThis.window??={}
const deg=180/Math.PI,v=new Vec3(),w=new Vec3(),inverse=new Mat4()
// Scène minimale : pas de moteur de rendu, la coupe est un nœud vide que la cérémonie place elle-même.
function plateau(n=8){
 const horloge={t:0},appels=Array(n).fill(0)
 let capitaine=0
 // Le modèle distribué a huit corps : à la Maracana, les corps 8 à 11 reprennent les corps 0 à 3 (de champ).
 const rigs=Array.from({length:n},(_,i)=>Object.assign(joueur(i<8?i:i-8),{lod(){},mood(){},grip(){},cloth:null,hair:null,locks(){},gaze(){}}))
 // Hors navigateur, une racine active remplace celle de l'application (comme tests/fixtures/rigs.mjs).
 const scene=new class extends GraphNode{get enabled(){return true}}()
 for(const r of rigs)scene.addChild(r.entity)
 const ombres=rigs.map(()=>new GraphNode())
 for(const o of ombres)scene.addChild(o)
 const app={root:scene,graphicsDevice:{scope:{resolve:()=>({setValue(){}})}},assets:{loadFromUrlAndFilename(){}}}
 const cam=new GraphNode();cam.camera={fov:0}
 // Paume du capitaine dans le repère de sa main, relevée en phase de jeu : la couche répartit ensuite la torsion
 // de l'avant-bras, la paume suit l'os de la main.
 const paumes=[new Vec3(),new Vec3()]
 const incarner=(r,id,p,dt,libre=false,virage=0,regard=null,etat={},coupure=false)=>{
  appels[id]++
  if(id===capitaine)for(let k=0;k<2;k++){
   r.limbs[k].lower.getWorldTransform().transformPoint(handOffset(k?-1:1),v)
   inverse.copy(r.get('Hand'+'LR'[k]).getWorldTransform()).invert().transformPoint(v,paumes[k])
  }
  r.corps.appliquer(dt,{id,horloge:horloge.t,vitesse:{x:p.vx,z:p.vz},allure:r.run,phase:r.stride,virage,cap:r.angle,regard,libre,coupure,etat})
 }
 const podium=winnerCeremony(app,cam,new GraphNode(),rigs,ombres,incarner)
 // Les deux trophées : la coupe TCHIN-TCHIN et celle de la Coupe du Monde de Maracana.
 const tr={tchin:podium.prepare('tchin'),maracana:podium.prepare('maracana')},coupe=tr.tchin.root
 // Comme scene.ts : l'horloge avance de la durée de l'image, donc pas du tout en mouvement réduit.
 // monde : camp de la nation victorieuse à la Maracana (0 ou 1), sinon la Coupe TCHIN-TCHIN.
 const jouer=(t,fixe=false,mini=false,monde=-1)=>{
  capitaine=monde>=0?monde*6:0
  const dt=podium.advance(t,fixe);horloge.t+=dt
  podium.pose(t,dt,fixe,lineup(monde>=0?'world':mini?'mini':'cup',Math.max(0,monde)))
 }
 // Écart entre la paume du capitaine et l'angle du socle que la cérémonie vise.
 const prise=(k,kind='tchin')=>{
  const {root,grip}=tr[kind]
  rigs[capitaine].get('Hand'+'LR'[k]).getWorldTransform().transformPoint(paumes[k],v)
  root.getWorldTransform().transformPoint(w.set(grip.x*(k?-1:1),grip.y,grip.z),w)
  return v.distance(w)
 }
 return {rigs,coupe,jouer,appels,prise,ombres,cam,tr}
}
const tangage=n=>{n.getWorldTransform().transformVector(v.set(0,0,1),v);return -Math.asin(Math.max(-1,Math.min(1,v.y)))*deg}
function pli(r,k){
 const s='LR'[k]
 r.get('Arm'+s).getWorldTransform().transformVector(v.copy(r.get('Forearm'+s).getLocalPosition()).normalize(),v)
 r.get('Forearm'+s).getWorldTransform().transformVector(w.copy(r.get('Hand'+s).getLocalPosition()).normalize(),w)
 return Math.acos(Math.max(-1,Math.min(1,v.normalize().dot(w.normalize()))))*deg
}

test('Remise de la coupe • chaque personnage posé passe par la couche corps, une fois par image',()=>{
 const {rigs,jouer,appels}=plateau()
 for(let f=0;f<=360;f++){
  jouer(f/60)
  for(const i of [0,1,2,6])assert.equal(rigs[i].corps.jeu,false,'joueur '+i+' resté en phase de jeu à '+(f/60).toFixed(2)+' s')
 }
 assert.deepEqual(appels,[361,361,361,0,0,0,361,0])
 // Le fichier ne garde aucun appel direct à l'ancienne nuque ni à la couche : tout passe par `incarner`.
 const source=readFileSync(new URL('../src/cup/ceremony.ts',import.meta.url),'utf8')
 assert.doesNotMatch(source,/\.neck\(|\.appliquer\(/)
 assert.equal(source.match(/incarner\(r,/g).length,2)
})

test('Remise Petit Poto • trois vainqueurs et leurs ombres, avec le capitaine au centre de la photo',t=>{
 const {rigs,jouer,appels,ombres,cam,prise}=plateau()
 const taille=[innerWidth,innerHeight]
 t.after(()=>{[globalThis.innerWidth,globalThis.innerHeight]=taille})
 // Un podium classique a laissé le quatrième joueur et son ombre visibles.
 jouer(0,true)
 for(let f=0;f<=360;f++){
  jouer(f/60,false,true)
  for(const [i,r] of rigs.entries()){
   assert.equal(r.entity.enabled,i<3)
   assert.equal(ombres[i].enabled,i<3)
   if(i<3)assert.equal(ombres[i].getPosition().x,r.entity.getPosition().x)
  }
 }
 assert.deepEqual(appels,[362,362,362,0,0,0,1,0])
 for(const [width,height] of [[1280,720],[390,844]]){
  globalThis.innerWidth=width;globalThis.innerHeight=height
  jouer(0,true,true)
  const view=new Mat4().copy(cam.getWorldTransform()).invert()
  const horizontal=p=>{
   const local=view.transformPoint(p,new Vec3())
   return local.x/(-local.z*Math.tan(cam.camera.fov/2/deg)*width/height)
  }
  assert.ok(Math.abs(horizontal(new Vec3(0,1.37,0)))<1e-5)
  assert.ok(Math.abs(rigs[1].entity.getPosition().x+rigs[2].entity.getPosition().x)<.01)
  for(const r of rigs.slice(0,3))for(const node of [r.head,...r.wrists]){
   assert.ok(Math.abs(horizontal(node.getPosition()))<.95,'joueur hors cadre')
  }
  for(const k of [0,1])assert.ok(prise(k)<.005)
 }
 jouer(0,true)
 assert.ok(rigs[6].entity.enabled&&ombres[6].enabled)
})

test('Remise • en photo directe, les pieds quittent leur dernier appui de match',()=>{
 const {rigs,jouer}=plateau(),r=rigs[0]
 const place=(p,dt,cycle,playing,free,fixed)=>{
  for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,p,dt,free,fixed,()=>0)
 }
 r.entity.setPosition(.28,0,0)
 place({vx:0,vz:0},1/60,0,true,false,true)
 r.cloth=place
 jouer(0,true,true)
 for(const [i,l] of r.feet.entries()){
  assert.ok(Math.abs(l.foot.getPosition().x-(i?-.177:.177))<.015)
  assert.ok(Math.abs(l.lock.height)<.002)
 }
})

test('Remise de la coupe • mains du capitaine sur le socle, coudes et clavicules dans leurs bornes, buste sans saut',()=>{
 const {rigs,coupe,jouer,prise}=plateau(),r=rigs[0]
 let ecart=0,pliMin=180,monte=0,leve=0
 const sauts=[0,0,0,0]
 const precedents=[null,null,null,null]
 for(let f=0;f<=390;f++){
  const t=f/60
  jouer(t)
  for(let k=0;k<2;k++){
   ecart=Math.max(ecart,prise(k))
   pliMin=Math.min(pliMin,pli(r,k))
   r.get('Clavicle'+'LR'[k]).getLocalRotation().getEulerAngles(v)
   monte=Math.max(monte,Math.abs(v.z))
  }
  // Tangage du buste de chaque personnage : aucune marche d'une image à l'autre quand la célébration entre.
  for(const [n,i] of [0,1,2,6].entries()){
   const a=tangage(rigs[i].get('Chest'))
   if(precedents[n]!==null)sauts[n]=Math.max(sauts[n],Math.abs(a-precedents[n]))
   precedents[n]=a
  }
  leve=Math.max(leve,coupe.getPosition().y)
 }
 const saut=Math.max(...sauts)
 console.log('Coupe • paume à',(ecart*1000).toFixed(1),'mm du socle au plus, pli du coude minimal',pliMin.toFixed(1),'°, clavicule',monte.toFixed(1),
  '°, socle levé à',leve.toFixed(2),'m, tangage du buste',sauts.map(x=>x.toFixed(1)).join(' / '),'° par image au plus')
 assert.ok(ecart<.005,'paume à '+ecart+' m du socle')
 assert.ok(pliMin>=PLI_MIN-.5,'coude tendu à '+pliMin)
 assert.ok(monte<=CLAVICULE.fete+3,'clavicule '+monte)
 assert.ok(leve>1.8,'coupe levée à '+leve)
 assert.ok(saut<5,'le buste saute de '+saut+'° en une image')
})

test('Remise de la coupe • coudes séparés et manches couvrantes pendant le saut et sur la photo',()=>{
 const {rigs,jouer}=plateau()
 const joueurs=[1,0,6,2].map(i=>{
  const r=rigs[i],m=r.echantillon,peau=m.mesh('Skin'),maillot=m.mesh(i===2?'Keeper':'Jersey')
  r.cloth=tailoring(r.entity,[maillot.morph],{gardien:i===2})
  return {i,r,m,peau,maillot}
 })
 for(let f=0;f<=360;f++){
  jouer(f/60)
  if(f<132)continue
  let droite=-Infinity
  for(const {i,r,m,peau,maillot} of joueurs){
   const points=r.limbs.flatMap(({upper,lower},k)=>[upper,lower,r.wrists[k]])
   const xs=points.map(n=>n.getPosition().x)
   assert.ok(Math.min(...xs)-droite>.105,'bras voisins trop proches à '+f/60)
   droite=Math.max(...xs)
   const axes=r.limbs.map(({upper,lower},k)=>{
    assert.ok(pli(r,k)<114,'coude trop fermé')
    if(i===0&&f>213)assert.ok(Math.abs(lower.getPosition().x-r.head.getPosition().x)>.24,'coude sur la tempe')
    return lower.getPosition().clone().sub(upper.getPosition()).normalize()
   })
   if(i===2)continue
   m.update()
   // La première rangée de peau visible sous chaque manche est brasL2 / brasR2.
   // Mesurer le recouvrement le long du bras déformé, en mètres.
   for(const [k,s] of ['L','R'].entries()){
    const niveau=(mesh,nom)=>{
     const bord=mesh.loops[nom]
     return bord.reduce((somme,j)=>somme+mesh.point(j).dot(axes[k]),0)/bord.length
    }
    assert.ok(niveau(maillot,'revers'+s)-niveau(peau,'bras'+s+'2')>.015,'bras découvert '+i+s+' à '+f/60)
   }
  }
 }
})

test('Remise de la coupe • en mouvement réduit, la pose de la photo est la même à chaque image',()=>{
 const {rigs,jouer,prise}=plateau()
 const releve=()=>[0,1,2,6].flatMap(i=>['Chest','Head','ForearmL','ForearmR','HandL','HandR'].flatMap(n=>Array.from(rigs[i].get(n).getWorldTransform().data)))
 jouer(0,true)
 const a=releve()
 for(let f=1;f<30;f++)jouer(f/60,true)
 const b=releve()
 let d=0
 for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[i]))
 assert.ok(d<1e-5,'la pose dérive de '+d)
 for(let k=0;k<2;k++)assert.ok(prise(k)<.005)
})

// La remise de la Coupe du Monde de Maracana : six joueurs de champ, d'un côté ou de l'autre du match.
for(const side of [0,1]){
 const base=side*6
 test('Remise Maracana (camp '+side+') • les six vainqueurs seuls, mains sur le socle, bras voisins séparés, cadre de la photo',t=>{
  const {rigs,jouer,appels,ombres,cam,prise,coupe,tr}=plateau(12)
  const taille=[innerWidth,innerHeight]
  t.after(()=>{[globalThis.innerWidth,globalThis.innerHeight]=taille})
  const r=rigs[base]
  let ecart=0,leve=0
  for(let f=0;f<=390;f++){
   const t=f/60
   jouer(t,false,false,side)
   for(const [i,p] of rigs.entries()){
    assert.equal(p.entity.enabled,i>=base&&i<base+6,'corps '+i+' à '+t.toFixed(2)+' s')
    assert.equal(ombres[i].enabled,i>=base&&i<base+6)
    if(i>=base&&i<base+6)assert.equal(p.corps.jeu,false,'joueur '+i+' resté en phase de jeu')
   }
   for(let k=0;k<2;k++)ecart=Math.max(ecart,prise(k,'maracana'))
   leve=Math.max(leve,tr.maracana.root.getPosition().y)
   // Le trophée Maracana est seul visible ; celui de TCHIN-TCHIN reste caché.
   assert.equal(tr.maracana.root.enabled,true);assert.equal(tr.tchin.root.enabled,false)
   if(f>=132){
    // De gauche à droite : le 3e (dehors), le 1er, le capitaine, le 2e, le 4e et le 5e.
    let droite=-Infinity
    for(const i of [3,1,0,2,4,5].map(x=>base+x)){
     const q=rigs[i],xs=q.limbs.flatMap(({upper,lower},k)=>[upper,lower,q.wrists[k]]).map(n=>n.getPosition().x)
     assert.ok(Math.min(...xs)-droite>.105,'bras voisins trop proches (corps '+i+') à '+t.toFixed(2))
     droite=Math.max(...xs)
    }
   }
  }
  assert.deepEqual(appels.map(n=>n>0),appels.map((_,i)=>i>=base&&i<base+6))
  console.log('Maracana camp',side,'• paume à',(ecart*1000).toFixed(1),'mm du socle au plus, socle levé à',leve.toFixed(2),'m')
  assert.ok(ecart<.005,'paume à '+ecart+' m du socle')
  assert.ok(leve>1.8,'trophée levé à '+leve)
  // La photo reste en cadre sur un écran large et sur un téléphone en hauteur.
  for(const [width,height] of [[1280,720],[390,844],[844,390]]){
   globalThis.innerWidth=width;globalThis.innerHeight=height
   jouer(0,true,false,side)
   const view=new Mat4().copy(cam.getWorldTransform()).invert()
   const horizontal=p=>{
    const local=view.transformPoint(p,new Vec3())
    return local.x/(-local.z*Math.tan(cam.camera.fov/2/deg)*width/height)
   }
   for(let k=0;k<6;k++)for(const node of [rigs[base+k].head,...rigs[base+k].wrists])assert.ok(Math.abs(horizontal(node.getPosition()))<.97,'joueur '+k+' hors cadre à '+width+'×'+height)
   for(let k=0;k<2;k++)assert.ok(prise(k,'maracana')<.005)
  }
 })
}

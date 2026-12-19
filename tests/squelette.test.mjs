// Squelette 0.10 : structure, parité de pose avec le squelette d'avant, forme
// et débattement des épaules, torsion de l'avant-bras, jonction cou-tête.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quat,Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {sample,gltf} from '../scripts/skin-sample.mjs'
import {rig as source} from '../scripts/rig-sample.mjs'
import {squelette,TORSION as parts} from '../scripts/squelette.mjs'
import {TORSION,creerCorps,corpsDe} from '../src/corps/index.ts'
import {bras,jambe,atteindre,PORTEE} from '../src/corps/ik.ts'
import {armEase} from '../src/locomotion.ts'
import {celebrate,celebrationVariants} from '../src/celebration.ts'
import {poseKeeper} from '../src/keeperPose.ts'
import {stridePose} from '../src/stride.ts'
import {ancien,nouveau,image,comparer,bilan,anciens} from './fixtures/parite.mjs'

const deg=180/Math.PI
const names=id=>gltf.skins[id].joints.map(k=>gltf.nodes[k].name.replace(/^P\d_/,''))
const parentOf=id=>{
 const up=new Map()
 const visit=n=>{for(const k of n.children??[]){up.set(gltf.nodes[k].name.replace(/^P\d_/,''),n.name.replace(/^P\d_/,''));visit(gltf.nodes[k])}}
 visit(gltf.nodes.find(n=>n.name==='P'+id))
 return name=>up.get(name)
}
const nouveaux=['Pelvis','ClavicleL','ClavicleR','ArmTwistL','ArmTwistR','ForearmTwist1L','ForearmTwist1R','ForearmTwist2L','ForearmTwist2R',
 'Drape','YokeL','YokeR','BackL','BackR','Collar','Bib']

test('Squelette • 66 os par personnage, hiérarchie cible et positions de repos inchangées',()=>{
 assert.deepEqual(TORSION,parts)
 for(let id=0;id<8;id++){
  const list=names(id),parent=parentOf(id)
  assert.equal(list.length,66)
  assert.equal(new Set(list).size,66)
  for(const n of [...anciens,...nouveaux])assert.ok(list.includes(n),n)
  // La table de scripts/squelette.mjs est celle du modèle distribué.
  for(const {cle,parent:p} of squelette(()=>[0,0,0]))assert.equal(parent(cle),p==='Root'?'P'+id:p,cle)
  for(const [child,p] of [['Socket'+'L','Head'],['EyeL','SocketL'],['LightR','SocketR'],['Hair','Head']])assert.equal(parent(child),p)
  // Rotations nulles au repos, seule la tête garde une échelle.
  for(const k of gltf.skins[id].joints){
   const n=gltf.nodes[k]
   assert.equal(n.rotation,undefined)
   assert.equal(n.scale!==undefined,n.name.endsWith('_Head'))
  }
  // Positions monde au repos : celles du squelette d'avant, au micromètre.
  const vieux=ancien(id),neuf=sample(id)
  neuf.corps.reglages.etages=false
  neuf.update()
  neuf.corps.appliquer(0,{id,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard:null,libre:false})
  for(const n of anciens)assert.ok(vieux.get(n).getPosition().distance(neuf.get(n).getPosition())<1e-6,n)
  assert.ok(neuf.get('Pelvis').getPosition().distance(neuf.get('Body').getPosition())<1e-9)
 }
})

test('Poids • os de tissu pour les seuls maillots, ni clavicule ni torsion dans les tenues hors manche longue, short sur le bassin',()=>{
 for(let id=0;id<8;id++){
  const list=names(id),r=sample(id),used={}
  for(const part of ['Skin','Surface','Jersey','JerseyLow','Keeper','KeeperLow','Shorts','ShortsLow','Socks','SocksLow']){
   const m=r.mesh(part),set=used[part]=new Set()
   for(let i=0;i<m.weights.length;i++)if(m.weights[i])set.add(list[m.bones[i]])
  }
  const all=new Set(Object.values(used).flatMap(s=>[...s]))
  // Os de tissu du haut : pondérés par le chantier « tenues », pour le
  // maillot et le maillot de gardien seulement (bas sur Drape, plus sur Body).
  for(const n of ['Drape','YokeL','YokeR','BackL','BackR','Collar','Bib'])
   for(const part of Object.keys(used))assert.equal(used[part].has(n),/^(Jersey|Keeper)/.test(part),part+' '+n)
  for(const part of ['Jersey','JerseyLow','Keeper','KeeperLow'])for(const n of used[part])assert.ok(!/^(Body|Arm[LR])$/.test(n),part+' '+n)
  // Ni clavicule ni torsion dans les tenues, sauf l'avant-bras de la manche longue du gardien : il entoure la peau
  // jusqu'au poignet et se répartit comme elle sur les deux os de torsion de l'avant-bras (intégration).
  for(const part of ['Jersey','JerseyLow','Keeper','KeeperLow','Shorts','ShortsLow','Socks','SocksLow'])
   for(const n of used[part])assert.ok(!/Clavicle|Twist/.test(n)||/^Keeper/.test(part)&&/^ForearmTwist[12][LR]$/.test(n),part+' '+n)
  for(const part of ['Keeper','KeeperLow'])assert.ok(used[part].has('ForearmTwist1L')&&used[part].has('ForearmTwist2R'),part)
  for(const part of ['Shorts','ShortsLow']){assert.ok(used[part].has('Pelvis'));assert.ok(!used[part].has('Body'))}
  // La peau visible suit les clavicules et les os de torsion. Le bas du
  // tronc (Pelvis, Spine) est sous le maillot et le short : retiré du modèle.
  for(const n of ['ClavicleL','ClavicleR','ArmTwistL','ArmTwistR','ForearmTwist1L','ForearmTwist2R','Chest','Neck'])assert.ok(used.Skin.has(n),n)
  assert.ok(!used.Skin.has('Body'))
  assert.ok(used.Surface.has('ForearmTwist2L')&&used.Surface.has('HandL'))
 }
})

test('Couche corps • phase de jeu, application, retour, et modèle sans clavicules',()=>{
 const r=sample(0),c=r.corps,body=r.get('Body')
 // Contrat de base, étages coupés : tests/corps.test.mjs mesure les étages.
 c.reglages.etages=false
 assert.equal(corpsDe(r.entity),c)
 assert.ok(c.actif&&c.jeu)
 // En phase de jeu, le bras se lit et s'écrit dans le repère de Body.
 for(const [k,l] of r.limbs.entries()){
  const p=l.upper.getLocalPosition()
  assert.ok(Math.abs(p.x-(k?-.205:.205))<1e-6&&Math.abs(p.y-.404)<1e-6&&Math.abs(p.z)<1e-6)
  assert.ok(r.get('Clavicle'+'LR'[k]).getPosition().distance(body.getPosition())<1e-6)
 }
 r.entity.setLocalPosition(3,0,-2);r.entity.setLocalEulerAngles(0,37,0)
 r.body.setLocalEulerAngles(12,-8,5)
 r.head.setLocalEulerAngles(-9,31,4)
 r.limbs[0].upper.setLocalPosition(.205,.449,.01)
 r.limbs[0].upper.setLocalEulerAngles(-140,10,25);r.limbs[0].lower.setLocalEulerAngles(-70,8,0)
 const voulu=r.limbs[0].lower.getWorldTransform().clone(),tete=r.head.getWorldTransform().clone()
 const ecrit=r.limbs[0].upper.getLocalRotation().clone()
 c.demande.buste.setFromEulerAngles(2,9,-4)
 r.apply(1/60,{libre:true})
 assert.equal(c.jeu,false)
 // La hiérarchie est en place, le buste a tourné, la pose monde est gardée.
 assert.ok(r.get('ClavicleL').getLocalPosition().distance(new Vec3(.025,.065,.03))<1e-6)
 assert.ok(r.get('Chest').getLocalRotation().equalsApprox(new Quat().setFromEulerAngles(2,9,-4),1e-6))
 for(let k=0;k<16;k++){
  assert.ok(Math.abs(voulu.data[k]-r.limbs[0].lower.getWorldTransform().data[k])<2e-6)
  assert.ok(Math.abs(tete.data[k]-r.head.getWorldTransform().data[k])<2e-6)
 }
 assert.ok(!r.limbs[0].upper.getLocalRotation().equalsApprox(ecrit,1e-4))
 // Une seconde application dans la même image ne change rien.
 const avant=r.limbs[0].upper.getLocalRotation().clone()
 r.apply(1/60,{libre:true})
 assert.ok(r.limbs[0].upper.getLocalRotation().equals(avant))
 // Le retour rend au jeu exactement ce qu'il avait écrit.
 c.reprendre()
 assert.ok(r.limbs[0].upper.getLocalRotation().equals(ecrit))
 assert.ok(r.limbs[0].upper.getLocalPosition().equals(new Vec3(.205,.449,.01)))
 assert.ok(r.get('Chest').getLocalRotation().equals(Quat.IDENTITY)&&c.demande.buste.equals(Quat.IDENTITY))
 // L'ancien modèle source n'a pas de clavicules : la couche reste inerte.
 const old=source(0),inerte=creerCorps(old.entity)
 const p=old.limbs[0].upper.getLocalPosition().clone()
 inerte.reprendre();inerte.appliquer(1/60,{id:0,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard:null,libre:true})
 assert.equal(inerte.actif,false)
 assert.ok(old.limbs[0].upper.getLocalPosition().equals(p))
})

test('Retard des bras • même fraction qu\'avant à 60 Hz, même retard à 30 et 120 Hz',()=>{
 for(const turn of [0,.3,1,2]){
  const frame=.66-.22*Math.min(1,Math.abs(turn))
  assert.ok(Math.abs(armEase(1/60,turn)-frame)<1e-12)
  const left=rate=>{let x=1;for(let i=0;i<rate/10;i++)x*=1-armEase(1/rate,turn);return x}
  assert.ok(Math.abs(left(30)-left(120))<1e-12&&Math.abs(left(60)-left(120))<1e-12)
 }
 assert.equal(armEase(0,0),1)
 // Constantes de temps annoncées : 15 ms en ligne droite, 29 ms en virage serré.
 const tau=turn=>-1/60/Math.log(1-armEase(1/60,turn))
 assert.ok(Math.abs(tau(0)-.01545)<1e-4&&Math.abs(tau(1)-.02874)<1e-4)
})

// ——— Parité de pose ———
const limite={position:1e-4,orientation:2e-4}
function verdict(nom,out,etats){
 console.log('Parité •',nom,{poses:out.poses,positionMaxMm:+(out.position*1000).toFixed(4),os:out.os,orientationMax:+out.orientation.toFixed(6),
  teteMm:+(out.tete*1000).toFixed(4),mainsMm:+(out.mains*1000).toFixed(4),coudesMm:+(out.coudes*1000).toFixed(4),
  genouxMm:+(out.genoux*1000).toFixed(4),semellesMm:+(out.semelles*1000).toFixed(4)},etats??'')
 assert.ok(out.poses>0)
 assert.ok(out.position<limite.position,'position '+out.os+' '+out.position)
 assert.ok(out.orientation<limite.orientation,'orientation '+out.osOrientation+' '+out.orientation)
}
const paire=id=>[ancien(id),nouveau(id)]

test('Parité • repos et cinq allures sur les huit squelettes, virage compris',()=>{
 const out=bilan()
 for(let id=0;id<8;id++)for(const [k,speed] of [0,1.35,3.1,4.35,5.8].entries()){
  const rigs=paire(id),p={id,x:0,z:0,vx:0,vz:speed,fx:0,fz:1}
  for(let f=0;f<60;f++){
   const turn=k===3?.9*Math.sin(f*.11):0
   p.z+=speed/60
   for(const r of rigs){
    r.debut()
    r.entity.setLocalPosition(p.x,0,p.z)
    r.entity.setLocalEulerAngles(0,turn*20,0)
    r.stride+=(5+speed*1.77)/60
    r.body.setLocalEulerAngles(5+speed*2,9*Math.sin(r.stride),4*Math.sin(r.stride))
    r.head.setLocalEulerAngles(-3-speed,-6*Math.sin(r.stride)+40*turn,-2)
    stridePose(r,p,turn,f/60,1/60,false)
    r.graph(speed,r.stride/(2*Math.PI),1/60,turn)
    r.finir(f?1/60:.2,true)
    for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,p,1/60,true,false,()=>0)
   }
   comparer(...rigs,out)
  }
 }
 verdict('allures',out)
 assert.equal(out.poses,8*5*60)
})

test('Parité • quatre matchs simulés : course, frappe, tacle, gardien, touche',()=>{
 const out=bilan(),etats={}
 for(let seed=1;seed<=4;seed++){
  const m=new Match({seed,difficulty:seed%3,control:'team',rule:seed%2?'timed':'sunday'})
  const vieux=m.players.map(p=>ancien(p.id)),neufs=m.players.map(p=>nouveau(p.id))
  for(let f=0;f<60*16;f++){
   const a=m.players[m.active],b=m.ball
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1,own=m.owner===a.id
   const input=m.awaitingKickoff?{x:1,z:0,pass:false,shoot:false,sprint:false,swap:false}:
    {x:own?1:dx/d,z:own?Math.sin(f*.05)*.6:dz/d,pass:own&&f%170===60,shoot:own&&f%90===45||!own&&d<1.6&&f%40===0,sprint:f%300>120,swap:false}
   m.update(1/60,input)
   for(const p of m.players){
    const strain=own&&p.id===a.id?.5+.5*Math.sin(f*.21):0
    const e=image(vieux[p.id],m,p.id,1/60,f/60,f===0,strain)
    image(neufs[p.id],m,p.id,1/60,f/60,f===0,strain)
    for(const k in e)if(e[k])etats[k]=(etats[k]??0)+1
    comparer(vieux[p.id],neufs[p.id],out)
   }
  }
 }
 verdict('matchs',out,etats)
 // L'échantillon couvre bien chaque famille de gestes.
 for(const k of ['run','kick','dueling','slide','keep','guarding','dive','caught','hold','toss'])assert.ok(etats[k]>20,k+' '+etats[k])
})

test('Parité • touche armée puis lancée, prise de balle par IK sur les deux lignes',()=>{
 const out=bilan()
 for(const id of [0,3,4,7])for(const edge of [-1,1]){
  const m=new Match({seed:5,difficulty:1,control:'team',rule:'timed'})
  const p=m.players[id],rigs=paire(id)
  Object.assign(p,{x:2,z:edge*m.pitch.halfWidth,vx:0,vz:0,fx:0,fz:-edge})
  m.restartKind='throw';m.restartPlayer=id;m.owner=id
  for(let f=0;f<80;f++){
   if(f<58)m.throwWindup=f/58
   else{m.restartKind=null;m.restartPlayer=-1;m.owner=-1;m.thrower=id;m.throwTime=.34*(1-(f-58)/22)}
   for(const r of rigs)image(r,m,id,1/60,f/60,f===0)
   comparer(...rigs,out)
  }
 }
 verdict('touche',out)
})

test('Parité • 40 arrêts du gardien et 18 plongeons de penalty',()=>{
 const out=bilan(),tick={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
 let stops=0
 for(let i=0;i<300&&stops<40;i++){
  const m=new Match({rule:i%3?'timed':'sunday',difficulty:i%3,control:'team',seed:10+i})
  for(const p of m.players)if(!m.isKeeper(p.id))Object.assign(p,{x:p.id-2,z:p.id%2?6:-6,think:4})
  const dir=i%2===0?1:-1,d=4.5+(i*1.3180339887)%6,z=(i*2.17)%4-2,speed=12+i*2.581%12,u=speed/Math.hypot(d,z)
  m.owner=-1
  Object.assign(m.ball,{x:dir*(m.pitch.halfLength-d),z:0,vx:dir*d*u,vz:z*u,vy:.1+i*.73%6.9})
  const id=dir>0?5:2,rigs=paire(id)
  let saved=false
  for(let f=0;f<70;f++){
   for(let k=0;k<2;k++){m.update(1/120,tick);saved||=m.events.includes('save')}
   for(const r of rigs)image(r,m,id,1/60,f/60,f===0)
   comparer(...rigs,out)
  }
  if(saved)stops++
 }
 assert.equal(stops,40)
 // Penalty : le gardien désigné est posé par poseKeeper pendant tout le duel.
 const held=new Vec3()
 for(const u of [-1,0,1])for(const v of [-1,0,1])for(const side of [0,1]){
  const m=new Match({difficulty:1,rule:'timed',control:'team',seed:52+side})
  m.penalty(side)
  const s=m.spot,rigs=paire(s.keeper)
  for(let j=0;j<280&&!s.result;j++){
   const attack=j===0?{...tick,shot:{u:.5*u,v:.3+.3*v,power:.8}}:tick
   const guard=s.tick===s.strike-11?{...tick,dive:{u,v}}:tick
   m.update(1/120,side?guard:attack,side?attack:guard)
   if(j%2)continue
   const k=m.players[s.keeper]
   for(const r of rigs){
    r.debut()
    r.entity.setLocalPosition(k.x,0,k.z)
    r.entity.setLocalEulerAngles(0,Math.atan2(k.fx,k.fz)*deg,0)
    r.body.setLocalEulerAngles(14,0,0);r.head.setLocalEulerAngles(-8,0,0)
    for(const [n,l] of r.limbs.entries()){l.leg.setLocalEulerAngles(-30,0,n?-14:14);l.shin.setLocalEulerAngles(45,0,0)}
    assert.equal(poseKeeper(r,m,k,s.tick/120,held,0),true)
    r.finir(1/60,false,{gardien:true,penalty:true})
   }
   comparer(...rigs,out)
  }
 }
 verdict('gardien',out)
})

test('Parité • les cinq célébrations, buteur et partenaires',()=>{
 const out=bilan()
 globalThis.innerWidth??=1920;globalThis.innerHeight??=1080
 const cam={camera:{fov:40},setPosition(){},lookAt(){}}
 assert.equal(celebrationVariants.length,5)
 for(let variant=0;variant<5;variant++){
  const m=new Match({seed:31+variant,difficulty:1,control:'team',rule:'timed'})
  m.scorer=variant%2;m.phase='goal'
  const hero=m.players.find(p=>p.team===m.scorer&&!m.isKeeper(p.id)).id
  const sets=[m.players.map(p=>ancien(p.id)),m.players.map(p=>nouveau(p.id))]
  const shadows=sets.map(set=>set.map(()=>({enabled:true,setPosition(){}})))
  // Les joueurs que celebrate affiche : l'équipe qui a marqué, sans son gardien.
  const montre=i=>m.players[i].team===m.scorer&&!m.isKeeper(i)
  for(let f=0;f<=220;f++){
   for(const [k,set] of sets.entries()){
    for(const r of set)r.debut()
    celebrate(m,set,shadows[k],cam,hero,f/60,10+f/60,variant)
    for(const [i,r] of set.entries())if(montre(i))r.finir(1/60,false,{celebration:true})
   }
   for(const [i,r] of sets[0].entries())if(montre(i))comparer(r,sets[1][i],out)
  }
 }
 verdict('célébrations',out)
 assert.ok(out.poses>=5*221*3)
})

// ——— Épaules ———
const point=(m,loop,i)=>m.point(m.loops[loop][i])
test('Pente des épaules au repos • 20° sur la ligne du maillot, carrure et hauteur inchangées',()=>{
 const mesures=gltf.extras.mesures
 for(let id=0;id<8;id++){
  const r=sample(id)
  // Forme de repos du modèle : étages coupés, sans respiration.
  r.corps.reglages.etages=false;r.update()
  for(const part of ['Jersey','Keeper']){
   const m=r.mesh(part)
   for(const [s,side] of [['L',1],['R',-1]]){
    // Du point de col (rang 10, sur le côté) au sommet de la tête de manche.
    const dehors=side>0?4:12
    const col=point(m,'torse10',side>0?6:18),epaule=point(m,'manche'+s+'0',dehors)
    const pente=Math.atan2(col.y-epaule.y,side*(epaule.x-col.x))*deg
    assert.ok(Math.abs(pente-20)<1.5,part+' '+pente)
    // Le haut de l'emmanchure et l'anneau suivant restent sous la ligne ou sur
    // elle, puis la manche plonge : pente croissante, aucun angle droit.
    const couture=point(m,'torse9',side>0?6:18),delto=point(m,'manche'+s+'1',dehors),bras=point(m,'manche'+s+'2',dehors)
    const pentes=[[col,couture],[couture,epaule],[epaule,delto],[delto,bras]].map(([a,b])=>Math.atan2(a.y-b.y,side*(b.x-a.x))*deg)
    for(let i=1;i<pentes.length;i++)assert.ok(pentes[i]>pentes[i-1]&&pentes[i]-pentes[i-1]<40,pentes.join(' '))
    if(!id&&part==='Jersey'&&side>0)console.log('Épaule du maillot • pente col → épaule',+pente.toFixed(2),'° • segments',pentes.map(v=>+v.toFixed(1)))
   }
   // Le point de col et le haut du col gardent leur hauteur.
   assert.ok(Math.abs(point(m,'torse10',6).y-1.3832)<.0005&&Math.abs(point(m,'torse12',6).y-1.3971)<.0005)
   // Carrure et hauteur : demi-largeur et sommet du vêtement. Le chantier
   // « tenues » a resserré la cloche de la manche courte (0,3933 m → 0,3752 m, puis
   // 0,3733 sans le rabat d'encre au revers,
   // trait d'encre compris) et refait l'avant-bras et le poignet du gardien
   // (0,4165 m → 0,4159 m) ; sommet du col 1,4111 m.
   let large=0,haut=0
   for(let i=0;i<m.points.length;i+=3){large=Math.max(large,Math.abs(m.points[i]));haut=Math.max(haut,m.points[i+1])}
   assert.ok(Math.abs(large-(part==='Jersey'?.3733:.4159))<3e-4&&Math.abs(haut-1.4111)<3e-4,part+' '+large+' '+haut)
  }
 }
 // Peau, mesurée par patron.py sur le patron complet (le deltoïde est sous le maillot).
 console.log('Épaule de la peau • pente base du cou → deltoïde',mesures.pente,'° de',mesures.cou,'à',mesures.deltoide)
 assert.ok(Math.abs(mesures.pente-18)<1.5)
 assert.deepEqual(mesures.cou,[.115,1.3678,0])
 assert.ok(Math.abs(mesures.deltoide[0]-.279)<1e-4)
})

function etat(m,count){
 const p=[]
 for(let i=0;i<m.points.length/3;i++)p.push(m.point(i).clone())
 const n=[]
 for(let t=0;t<count;t++){
  const [a,b,c]=[0,1,2].map(k=>p[m.indices[3*t+k]])
  n.push(new Vec3().cross(b.clone().sub(a),c.clone().sub(a)))
 }
 return {p,n}
}
test('Débattement des clavicules • ±20° sans retournement, l\'épaule monte et avance',()=>{
 const mesures=gltf.extras.mesures
 // Patron complet, raccord de l'épaule compris.
 const seules=['monte','descend','avance','recule'],toutes=Object.keys(mesures.clavicule)
 assert.equal(toutes.length,8)
 for(const k of seules)assert.equal(mesures.clavicule[k].retournes,0,k)
 for(const k of toutes){
  const c=mesures.clavicule[k]
  assert.ok(c.triangles>300&&c.retournes<=2&&c.etirement<2.2&&c.ecrasement>.35,k+' '+JSON.stringify(c))
 }
 assert.ok(mesures.montee>.07&&mesures.montee<.1)
 console.log('Clavicule ±20° sur le patron complet •',Object.fromEntries(toutes.map(k=>[k,mesures.clavicule[k].retournes+' retourné(s), étirement '+mesures.clavicule[k].etirement])))
 console.log('Bras levé sur le patron complet •',Object.fromEntries(Object.entries(mesures.bras).map(([k,v])=>[k,v.retournes+' retourné(s), étirement '+v.etirement+', écrasement '+v.ecrasement])))
 for(const v of Object.values(mesures.bras))assert.ok(v.retournes<=12&&v.etirement<2.3)
 assert.equal(mesures.bras.torsion90.retournes,0)
 // Modèle distribué : peau visible et mains, sur les huit squelettes.
 let pire=1,montee=0
 for(let id=0;id<8;id++){
  const r=sample(id),skin=r.mesh('Skin'),hands=r.mesh('Surface')
  r.update()
  const repos=[etat(skin,skin.indices.length/3),etat(hands,hands.indices.length/3)]
  const epaule=r.limbs[0].upper.getPosition().clone()
  for(const [up,forward] of [[20,0],[-20,0],[0,-20],[0,20],[20,-20],[20,20],[-20,-20],[-20,20]]){
   let haut
   r.update(1/60,undefined,()=>{
    for(const [s,side] of [['L',1],['R',-1]])r.get('Clavicle'+s).setLocalEulerAngles(0,side*forward,side*up)
    haut=r.limbs[0].upper.getPosition().clone()
   })
   if(up===20&&!forward){montee=haut.y-epaule.y;assert.ok(Math.abs(montee-.0615)<.004,String(montee))}
   if(!up&&forward===-20)assert.ok(haut.z-epaule.z>.05)
   for(const [k,m] of [skin,hands].entries()){
    const pose=etat(m,m.indices.length/3)
    for(const [t,n] of pose.n.entries()){
     if(repos[k].n[t].length()<1e-10)continue
     const cos=n.dot(repos[k].n[t])/(n.length()*repos[k].n[t].length())
     // La rotation n'atteint que 20° : une normale qui tourne de plus de 90° est un triangle retourné.
     assert.ok(cos>0,'triangle '+t)
     pire=Math.min(pire,cos)
    }
   }
  }
  for(const s of ['L','R'])r.get('Clavicle'+s).setLocalEulerAngles(0,0,0)
 }
 console.log('Clavicule ±20° sur le modèle distribué • montée de l\'épaule',+montee.toFixed(4),'m, cosinus minimal entre normale posée et normale au repos',+pire.toFixed(3))
})

// ——— Torsion de l'avant-bras ———
function troncon(m,s){
 const rings=[4,5,6,7,8,9,10,11,12,13].map(j=>m.loops['bras'+s+j].map(i=>m.point(i).clone()))
 let v=0
 const tet=(a,b,c)=>{v+=a.dot(new Vec3().cross(b,c))/6}
 const centre=row=>row.reduce((sum,p)=>sum.add(p),new Vec3()).mulScalar(1/row.length)
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<16;i++){
  const a=rings[k][i],b=rings[k][(i+1)%16],c=rings[k+1][i],d=rings[k+1][(i+1)%16]
  tet(a,b,d);tet(a,d,c)
 }
 const first=centre(rings[0]),last=centre(rings.at(-1))
 for(let i=0;i<16;i++){tet(first,rings[0][(i+1)%16],rings[0][i]);tet(last,rings.at(-1)[i],rings.at(-1)[(i+1)%16])}
 const aires=rings.map(row=>{
  const c=centre(row)
  let a=0
  for(let i=0;i<16;i++)a+=new Vec3().cross(row[i].clone().sub(c),row[(i+1)%16].clone().sub(c)).length()/2
  return a
 })
 return {volume:Math.abs(v),aires}
}
test('Torsion de l\'avant-bras • moins de 10 % de volume perdu à 90° de pronation, répartie par tiers',()=>{
 const pires={sans:0,avec:0,rayonSans:0,rayonAvec:0,plie:0}
 for(let id=0;id<8;id++){
  const r=sample(id),m=r.mesh('Skin')
  r.update()
  for(const [k,s] of ['L','R'].entries()){
   const side=k?-1:1,axe=new Vec3(.02*side,-.226,.025).normalize(),repos=troncon(m,s)
   const mesure=(flexion,pronation,gain)=>{
    r.corps.reglages.torsion=gain
    r.limbs[k].lower.setLocalRotation(new Quat().setFromEulerAngles(flexion,0,0).mul(new Quat().setFromAxisAngle(axe,pronation)))
    const main=r.get('Hand'+s)
    r.apply(1/60)
    const monde=main.getWorldTransform().clone(),t=[1,2].map(i=>r.get('ForearmTwist'+i+s).getLocalRotation().clone())
    r.update()
    const pose=troncon(m,s)
    return {perte:1-pose.volume/repos.volume,rayon:1-Math.sqrt(Math.min(...pose.aires.map((a,i)=>a/repos.aires[i]))),monde,t}
   }
   for(const pronation of [90,-90]){
    const sans=mesure(0,pronation,0),avec=mesure(0,pronation,1)
    pires.sans=Math.max(pires.sans,sans.perte);pires.avec=Math.max(pires.avec,avec.perte)
    pires.rayonSans=Math.max(pires.rayonSans,sans.rayon);pires.rayonAvec=Math.max(pires.rayonAvec,avec.rayon)
    assert.ok(avec.perte<.1&&avec.perte<sans.perte/3,avec.perte+' '+sans.perte)
    // La main garde la pose monde écrite par le jeu, à la répartition près.
    for(let i=0;i<16;i++)assert.ok(Math.abs(avec.monde.data[i]-sans.monde.data[i])<1e-5)
    // 0, 1/3, 2/3 et 1 : les deux os de torsion portent un et deux tiers de l'angle.
    for(const [i,q] of avec.t.entries())assert.ok(Math.abs(2*Math.acos(Math.min(1,Math.abs(q.w)))*deg-90*(i+1)/3)<.01)
    for(const q of sans.t)assert.ok(q.equals(Quat.IDENTITY))
    pires.plie=Math.max(pires.plie,mesure(-60,pronation,1).perte)
   }
   r.limbs[k].lower.setLocalRotation(Quat.IDENTITY)
   r.corps.reglages.torsion=0
  }
 }
 console.log('Pronation de 90° • volume perdu sans os de torsion',(100*pires.sans).toFixed(1)+' %, avec',(100*pires.avec).toFixed(1)+
  ' % • rayon minimal perdu sans',(100*pires.rayonSans).toFixed(1)+' %, avec',(100*pires.rayonAvec).toFixed(1)+' % • coude plié à 60°, avec',(100*pires.plie).toFixed(1)+' %')
 assert.ok(pires.sans>.12&&pires.rayonSans>.25)
 assert.ok(pires.avec<.05&&pires.rayonAvec<.05&&pires.plie<.1)
})

// ——— Cou et tête ———
test('Jonction cou-tête • 200 rotations par squelette, mâchoire jointe et aucun triangle retourné',()=>{
 // Enveloppe courante du jeu : lacet ±70°, tangage ±20°, roulis ±10°, buste
 // penché et tourné. Enveloppe extrême : tangage ±32° et roulis ±18°.
 const bilans=[[20,10],[32,18]].map(([tangage,roulis])=>{
  let ouverture=0,pire=1,poses=0,retournes=0,triangles=0
  for(let id=0;id<8;id++){
   const r=sample(id),m=r.mesh('Skin'),{loops}=m
   // Triangles de la nuque : ceux des anneaux du cou, du menton et de la mâchoire.
   const zone=new Set(['cou0','cou1','cou2','cou3','cou4','menton','machoire'].flatMap(k=>loops[k]))
   const faces=[]
   for(let t=0;t<m.indices.length/3;t++)if([0,1,2].every(k=>zone.has(m.indices[3*t+k])))faces.push(t)
   assert.ok(faces.length>=5*64)
   const normales=()=>faces.map(t=>{
    const [a,b,c]=[0,1,2].map(k=>m.point(m.indices[3*t+k]).clone())
    return new Vec3().cross(b.sub(a),c.sub(a))
   })
   // Normale que la rotation mélangée des os du triangle prévoit : une normale
   // posée qui s'y oppose signale un triangle retourné, quelle que soit la pose.
   const v=new Vec3()
   const prevue=(t,n)=>{
    const out=new Vec3()
    for(let k=0;k<3;k++){
     const i=m.indices[3*t+k]
     for(let j=4*i;j<4*i+4;j++)if(m.weights[j])out.addScaled(r.matrices[m.bones[j]].transformVector(n,v),m.weights[j]/255)
    }
    return out
   }
   r.update(0)
   const repos=normales()
   for(let k=0;k<200;k++){
    const t=k/199
    r.body.setLocalEulerAngles(18*Math.sin(5*t),10*Math.sin(9*t),6*Math.cos(7*t))
    r.head.setLocalEulerAngles(tangage*Math.sin(11*t),70*Math.sin(2*Math.PI*t*1.5),roulis*Math.cos(13*t))
    r.corps.demande.buste.setFromEulerAngles(1.2,8.8*Math.sin(17*t),4*Math.cos(17*t))
    r.update(1/60,{libre:k%2===0})
    for(let j=0;j<32;j++)ouverture=Math.max(ouverture,m.point(loops.machoire[j]).distance(m.point(loops.menton[j])))
    for(const [i,n] of normales().entries()){
     const p=prevue(faces[i],repos[i]),cos=n.dot(p)/(n.length()*p.length())
     pire=Math.min(pire,cos)
     if(cos<=0)retournes++
    }
    triangles+=faces.length;poses++
   }
  }
  console.log('Cou-tête • tangage ±'+tangage+'°, roulis ±'+roulis+'° :',poses,'poses, plus longue arête menton-mâchoire',+ouverture.toFixed(4),
   'm,',retournes,'triangles retournés sur',triangles,', cosinus minimal entre normale posée et normale prévue',+pire.toFixed(3))
  return {ouverture,pire,poses,retournes}
 })
 for(const b of bilans){assert.equal(b.poses,1600);assert.ok(b.ouverture<.085)}
 assert.equal(bilans[0].retournes,0)
 assert.ok(bilans[0].pire>.5)
 // Défaut d'avant la 0.10 (80 triangles retournés à l'enveloppe extrême), réglé par la répartition
 // colonne-cou-tête de src/corps/tronc.ts : le cou prend 61 % du tangage et 67 % du roulis.
 assert.equal(bilans[1].retournes,0)
 assert.ok(bilans[1].pire>.4)
})

// ——— Cinématique inverse ———
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w)))*deg
test('IK à deux os • cible atteinte au millimètre, coude du côté du pôle, jamais d\'hyperextension, pose continue',()=>{
 const r=sample(3)
 r.entity.setLocalPosition(4,-.05,-7);r.entity.setLocalEulerAngles(0,128,0)
 r.body.setLocalEulerAngles(14,-9,6)
 const yaw=r.entity.getRotation()
 let pire=0,pliMin=Infinity,essais=0
 for(const [k,l] of r.limbs.entries()){
  const side=k?-1:1,c=bras(l.upper,l.lower,side)
  const epaule=l.upper.getPosition().clone(),longueur=l.lower.getLocalPosition().length()+c.bout.length()
  const poignet=()=>l.lower.getWorldTransform().transformPoint(c.bout)
  const coude=()=>l.lower.getPosition().clone()
  for(const pole of [new Vec3(side*.7,-.7,.15),new Vec3(side,.1,-.3),new Vec3(0,-1,-.4),new Vec3(side*.3,.9,0)]){
   const versPole=yaw.transformVector(pole)
   for(let i=0;i<120;i++){
    // Directions réparties sur la sphère, distances de 30 % à 98 % de la longueur.
    const y=1-2*(i+.5)/120,rayon=Math.sqrt(1-y*y),phi=i*2.39996
    const dir=new Vec3(rayon*Math.cos(phi),y,rayon*Math.sin(phi)),d=longueur*(.3+.68*((i*37)%120)/120)
    const cible=epaule.clone().addScaled(dir,d)
    const res=atteindre(c,cible,versPole)
    essais++
    assert.ok(res.atteinte&&res.etirement===1)
    pire=Math.max(pire,res.ecart,poignet().distance(cible))
    // Le coude part du côté du pôle par rapport à la droite épaule → cible.
    const e=coude().sub(epaule),hors=e.clone().sub(dir.clone().mulScalar(e.dot(dir)))
    const cote=versPole.clone().sub(dir.clone().mulScalar(versPole.dot(dir)))
    if(cote.length()>.05&&hors.length()>.005)assert.ok(hors.dot(cote)>0)
    // Pli : toujours dans le même sens, jamais en dessous de la marge de portée.
    const haut=e.clone().normalize(),bas=poignet().sub(coude()).normalize()
    assert.ok(Math.abs(Math.acos(Math.max(-1,Math.min(1,haut.dot(bas))))-res.flexion)<1e-3)
    pliMin=Math.min(pliMin,res.flexion*deg)
    // Charnière : l'axe du pli est le même pour les deux os, sans torsion au coude.
    const axe=new Vec3().cross(haut,bas).normalize()
    const hautAxe=l.upper.getRotation().transformVector(c.charniere),basAxe=l.lower.getRotation().transformVector(c.charniere)
    const ua=hautAxe.clone().sub(haut.clone().mulScalar(hautAxe.dot(haut))).normalize()
    const ub=basAxe.clone().sub(bas.clone().mulScalar(basAxe.dot(bas))).normalize()
    assert.ok(ua.dot(axe)>.999&&ub.dot(axe)>.999)
    assert.equal(l.upper.getLocalScale().y,1)
   }
  }
  // Hors de portée : le bras s'arrête à 98,5 % de sa longueur, vers la cible.
  const loin=epaule.clone().add(yaw.transformVector(new Vec3(side*.6,.3,1.4)))
  const res=atteindre(c,loin,yaw.transformVector(new Vec3(side,-.5,0)))
  assert.equal(res.atteinte,false)
  assert.ok(Math.abs(poignet().distance(epaule)-PORTEE*longueur)<1e-4)
  assert.ok(poignet().sub(epaule).normalize().dot(loin.clone().sub(epaule).normalize())>.99999)
  assert.ok(res.flexion*deg>15&&res.ecart>.5)
  // Avec allongement permis, la même cible lointaine reste hors de portée mais une cible à 110 % est atteinte.
  const proche=epaule.clone().addScaled(loin.clone().sub(epaule).normalize(),1.1*PORTEE*longueur)
  const etire=atteindre(c,proche,yaw.transformVector(new Vec3(side,-.5,0)),{etirement:1.25})
  assert.ok(etire.atteinte&&etire.ecart<2e-3&&etire.etirement>1.09&&etire.etirement<1.11,JSON.stringify(etire))
  atteindre(c,proche,yaw.transformVector(new Vec3(side,-.5,0)))
  assert.equal(l.upper.getLocalScale().y,1)
  // Continuité : la cible décrit une boucle qui sort de la portée et croise
  // l'axe du pôle, sans qu'aucun os ne saute.
  const pole=yaw.transformVector(new Vec3(side*.2,-1,.1))
  const boucle=pas=>{
   let saut=0,avantHaut,avantBas
   for(let i=0;i<=pas;i++){
    const t=i/pas*2*Math.PI
    const cible=epaule.clone().add(yaw.transformVector(new Vec3(side*(.12+.3*Math.cos(t)),-.25+.38*Math.sin(t),.2+.33*Math.sin(2*t))))
    atteindre(c,cible,pole)
    const a=l.upper.getRotation().clone(),b=l.lower.getRotation().clone()
    if(avantHaut)saut=Math.max(saut,angle(a,avantHaut),angle(b,avantBas))
    avantHaut=a;avantBas=b
   }
   return saut
  }
  // Une pose continue tourne quatre fois moins quand le pas est quatre fois plus court.
  const saut=boucle(400),fin=boucle(1600)
  assert.ok(saut<20&&fin<saut/3,'sauts '+saut+' '+fin)
  // Pôle aligné avec l'axe : la dernière direction du coude est gardée.
  const droit=epaule.clone().addScaled(pole.clone().normalize(),.4)
  atteindre(c,droit.clone().add(new Vec3(.002,0,0)),pole)
  const garde=l.lower.getPosition().clone()
  atteindre(c,droit,pole)
  assert.ok(l.lower.getPosition().distance(garde)<.02)
  // Poids partiel : à mi-chemin entre la pose écrite et la solution.
  l.upper.setLocalEulerAngles(-20,0,side*10);l.lower.setLocalEulerAngles(-30,0,0)
  const ecrit=l.upper.getLocalRotation().clone()
  atteindre(c,droit,pole,{poids:.5})
  const moitie=l.upper.getLocalRotation().clone()
  atteindre(c,droit,pole)
  assert.ok(Math.abs(angle(ecrit,moitie)-angle(moitie,l.upper.getLocalRotation()))<.5)
  console.log('IK bras',side>0?'gauche':'droit','• écart maximal',(pire*1000).toFixed(4),'mm sur',essais,'cibles, pli minimal',pliMin.toFixed(1),'°, rotation maximale par pas de 5 mm',saut.toFixed(2),'° et par pas de 1,25 mm',fin.toFixed(2),'°')
 }
 assert.ok(pire<1e-3)
 assert.ok(pliMin>15)
 // Jambe : la cheville sur sa cible, le genou vers l'avant.
 for(const l of r.limbs){
  const c=jambe(l.leg,l.shin),hanche=l.leg.getPosition().clone(),avant=yaw.transformVector(new Vec3(0,0,1))
  for(let i=0;i<40;i++){
   const cible=hanche.clone().add(yaw.transformVector(new Vec3(.1*Math.sin(i),-.45-.3*((i*7)%10)/10,.25*Math.cos(i*.7))))
   const res=atteindre(c,cible,avant)
   assert.ok(res.atteinte&&res.ecart<1e-3)
   const genou=l.shin.getPosition().clone().sub(hanche),axe=cible.clone().sub(hanche).normalize()
   assert.ok(genou.sub(axe.clone().mulScalar(genou.dot(axe))).dot(avant)>0)
   // Le tibia se plie vers l'arrière autour de +X, comme dans les poses du jeu.
   const q=l.shin.getLocalRotation()
   assert.ok(q.x*q.w>0)
  }
 }
})

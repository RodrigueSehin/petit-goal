// Corps du gardien (src/corps/gardien.ts) : garde, pas chassés, plongeon,
// réception, relevé, mains sur le ballon. Le squelette est celui du modèle
// distribué, avec la couche corps, le tissu en moins. Les décisions de jeu ne
// changent pas : les 200 penalties de référence rendent les mêmes verdicts.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {keeperFrame,poseKeeper,penaltyClip} from '../src/keeperPose.ts'
import {poserMain,paumeMonde,masque,dansTete,FLANC,LAISSE,RAYON} from '../src/corps/gardien.ts'
import {bras} from '../src/corps/ik.ts'
import {sample} from '../scripts/skin-sample.mjs'
import {nouveau,image} from './fixtures/parite.mjs'
import {joueur} from './fixtures/vivant.mjs'

const tick={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
const deg=180/Math.PI
function gardien(id){
 // Comme dans le jeu : tous les étages du corps actifs (tronc, épaules, torsion répartie), contexte réel.
 const r=joueur(id)
 r.contexte.auto=true
 r.corps.memoire.gardien.actif=true
 r.peau=['Skin','Surface'].map(n=>r.echantillon.mesh(n))
 r.tissu=['Keeper','Shorts','Socks'].map(n=>r.echantillon.mesh(n))
 return r
}
const v=new Vec3()
// Gant devant le visage (boîte de src/corps/gardien.ts), hors de l'instant où il touche le ballon.
const vb=new Vec3()
function caches(r,b,rayon){
 let n=0
 for(const k of [0,1])if(masque(r.corps,k)&&paumeMonde(r.corps,k).distance(vb.set(b.x,b.y,b.z))>=rayon+.08)n++
 return n
}
// Gant, poignet ou avant-bras dans le crâne et la coiffure (sphère de src/corps/gardien.ts),
// hors de l'instant où le gant touche le ballon.
function crane(r,b,rayon){
 let n=0
 for(const k of [0,1])if(dansTete(r.corps,k)>.001&&paumeMonde(r.corps,k).distance(vb.set(b.x,b.y,b.z))>=rayon+.08)n++
 return n
}
// Point le plus bas d'une liste de maillages, pose courante. Rend la phase de jeu.
function plancher(r,listes){
 r.echantillon.update(0)
 return listes.map(meshes=>{
  let bas=9
  for(const m of meshes)for(let k=0;k<m.points.length/3;k++)bas=Math.min(bas,m.point(k,v).y)
  return bas
 })
}
// Mise en place des films du banc (scripts/personnages.mjs) : les autres
// joueurs figés au loin par le mode entraînement, le ballon chez l'adversaire 3.
function attente(control='solo',seed=73){
 const m=new Match({difficulty:1,control,rule:'timed',seed,stadium:'biyem'})
 if(m.series)m.series.intro=false
 m.training=true;m.kickoffPending=false
 for(const q of m.players){
  if(m.trainingSpeed)m.trainingSpeed[q.id]=q.id===2?1:0
  if(q.id!==2)Object.assign(q,{x:-15+4*q.id,z:-10.6,vx:0,vz:0,dx:0,dz:0,fx:0,fz:1,think:9})
 }
 const q=Object.assign(m.players[3],{x:-9,z:0,fx:-1,fz:0})
 m.owner=3;m.receiver=-1;m.active=2
 Object.assign(m.ball,{x:q.x-.5,z:q.z,y:.18,vx:0,vy:0,vz:0})
 return m
}
// Tir libre vers la cage, comme tests/keeperPose.test.mjs, plus excentré.
function tir(i){
 const m=new Match({rule:i%3?'timed':'sunday',difficulty:i%3,control:'team',seed:10+i})
 for(const p of m.players)if(!m.isKeeper(p.id))Object.assign(p,{x:p.id-2,z:p.id%2?9:-9,think:9})
 const dir=i%2===0?1:-1
 const d=6+(i*1.3180339887)%6,z=((i*2.17)%5.2-2.6),speed=13+i*2.581%10
 const u=speed/Math.hypot(d,z)
 m.owner=-1
 Object.assign(m.ball,{x:dir*(m.pitch.halfLength-d),z:0,vx:dir*d*u,vz:z*u,vy:.1+i*.73%5.5})
 return [m,m.players[dir>0?5:2]]
}

test('Garde • semelles au sol, genoux fléchis de 80 à 100°, mains à hauteur de taille devant le corps',()=>{
 for(const id of [2]){
  const m=attente(),p=m.players[id],r=gardien(id)
  let bas=9,haut=-9,genou=[99,-99],mains=[9,-9],avance=9
  for(let f=0;f<150;f++){
   for(let k=0;k<2;k++)m.update(1/120,tick)
   image(r,m,id,1/60,f/60,f===0)
   if(f<20){r.corps.reprendre();continue}
   assert.equal(keeperFrame(m,p,f/60).action,'garde')
   assert.ok(r.get('Body').getPosition().y<.82,'gardien posé par keeperPose')
   for(const [k,l] of r.limbs.entries()){
    const pied=r.feet[k]
    bas=Math.min(bas,pied.lock.height);haut=Math.max(haut,pied.lock.height)
    assert.equal(pied.lock.state,'appui')
    const hanche=l.leg.getPosition(),rotule=l.shin.getPosition(),cheville=pied.foot.getPosition()
    const a=rotule.clone().sub(hanche).normalize(),b=cheville.clone().sub(rotule).normalize()
    const flexion=Math.acos(a.dot(b))*deg
    genou=[Math.min(genou[0],flexion),Math.max(genou[1],flexion)]
    const main=paumeMonde(r.corps,k)
    mains=[Math.min(mains[0],main.y),Math.max(mains[1],main.y)]
    const devant=(main.x-r.get('Body').getPosition().x)*(p.team===0?1:-1)
    avance=Math.min(avance,devant)
   }
   r.corps.reprendre()
  }
  console.log({id,semelles:[bas,haut].map(x=>+(x*1000).toFixed(1)),genou:genou.map(x=>+x.toFixed(1)),mains:mains.map(x=>+x.toFixed(3)),avance:+avance.toFixed(3)})
  assert.ok(bas>=-.0005&&haut<=.004,'semelles '+bas+' '+haut)
  assert.ok(genou[0]>=80&&genou[1]<=100,'genoux '+genou)
  // Bassin à 0,79 m en garde : la taille est entre 0,80 et 1,05 m.
  assert.ok(mains[0]>=.8&&mains[1]<=1.05,'mains '+mains)
  assert.ok(avance>=.25,'mains devant le corps '+avance)
 }
})

test('Pas chassés • l\'appui planté ne glisse pas, aucune semelle sous le sol, le bassin ne suit pas le pied',()=>{
 // Même va-et-vient, étage du gardien actif puis au repos : la correction
 // d'appuis de src/sole.ts est la même, le corps ne doit rien y ajouter.
 const mesure=actif=>{
  const m=attente(),p=m.players[2],r=gardien(2)
  r.corps.memoire.gardien.actif=actif
  let appuis=0,glisse=0,bas=9,bassin=0
  const avant=[null,null]
  for(let f=0;f<240;f++){
   // Le gardien suit un va-et-vient latéral imposé, à 2 m/s au plus.
   const t=f/60
   p.vz=2*Math.cos(t*1.6);p.z=1.25*Math.sin(t*1.6);p.vx=0
   image(r,m,2,1/60,t,f===0)
   assert.ok(r.get('Body').getPosition().y<.82)
   bassin=Math.max(bassin,Math.abs(r.get('Pelvis').getPosition().z-p.z))
   if(f>10)for(const [k,pied] of r.feet.entries()){
    bas=Math.min(bas,pied.lock.height)
    // Vitesse du milieu de la semelle entre deux images d'appui.
    const ici=pied.lock.state==='appui'?pied.lock.center.clone():null
    if(ici&&avant[k]){appuis++;glisse+=ici.distance(avant[k])*60}
    avant[k]=ici
   }
   r.corps.reprendre()
  }
  return {appuis,glisse:+(glisse/appuis).toFixed(4),bas:+(bas*1000).toFixed(1),bassin:+bassin.toFixed(3)}
 }
 const corps=mesure(true),repos=mesure(false)
 console.log({corps,repos})
 assert.ok(corps.appuis>200)
 assert.ok(corps.glisse<=repos.glisse*1.05+.005,'glissement '+corps.glisse+' contre '+repos.glisse)
 assert.ok(corps.bas>=-.0005)
 assert.ok(corps.bassin<.05)
})

test('Plongeons • envol, réception sur le flanc et relevé sans rien sous le sol, à moins de 1,2 m de la simulation',()=>{
 const bilan={tirs:0,plongeons:0,arrets:0,gauche:0,droite:0,peau:9,tissu:9,ecart:0,duree:[9,0],pause:0,couche:9,debout:9,caches:0,crane:0}
 const rigs={2:gardien(2),5:gardien(5)}
 for(let i=0;i<220&&bilan.plongeons<40;i++){
  const [m,p]=tir(i),r=rigs[p.id],mem=r.corps.memoire.gardien
  bilan.tirs++
  let vu=new Set(),debut=-1,fin=-1,cote=0,arret=false,avant,genou=-1
  for(let f=0;f<230;f++){
   const jeu=JSON.stringify(m)
   image(r,m,p.id,1/60,f/60,f===0)
   // Visage dégagé, mesuré sur la pose de l'image (avant l'échantillonnage de la peau).
   if(mem.mesure.phase){bilan.caches+=caches(r,m.ball,RAYON.jeu);bilan.crane+=crane(r,m.ball,RAYON.jeu)}
   // Le rendu ne change rien à la simulation.
   if(f%20===0)assert.equal(JSON.stringify(m),jeu)
   const vol=mem.vol
   if(mem.mesure.phase){
    if(debut<0){debut=f;cote=vol?.s??cote}
    vu.add(mem.mesure.phase)
    bilan.ecart=Math.max(bilan.ecart,mem.mesure.ecart)
    assert.ok(mem.mesure.ecart<=LAISSE+.02,'écart '+mem.mesure.ecart)
    const phase=mem.mesure.phase,y=r.get('Body').getPosition().y
    const [peau,tissu]=plancher(r,[r.peau,r.tissu])
    bilan.peau=Math.min(bilan.peau,peau);bilan.tissu=Math.min(bilan.tissu,tissu)
    assert.ok(peau>=-.004,'peau ou chaussure sous le sol : '+peau+' tir '+i+' image '+f+' '+phase)
    assert.ok(tissu>=-.045,'tissu sous le sol : '+tissu+' tir '+i+' image '+f+' '+phase)
    if(phase==='sol'){bilan.couche=Math.min(bilan.couche,y);assert.ok(Math.abs(y-FLANC)<.002)}
    // Relevé : d'un genou au sol (bassin sous 0,45 m) à debout (au-dessus de 0,7 m).
    if(phase==='relevé'){if(y<.45)genou=f;else if(y>.7&&genou>=0){bilan.debout=Math.min(bilan.debout,(f-genou)/60);genou=-2}}
   }else{
    if(debut>=0&&fin<0)fin=f
    r.corps.reprendre()
   }
   avant=mem.mesure.phase
   for(let k=0;k<2;k++){m.update(1/120,tick);arret||=m.events.includes('save')}
   if(m.phase!=='play'||m.restartKind)break
  }
  if(debut<0)continue
  bilan.plongeons++
  if(arret)bilan.arrets++
  if(cote>0)bilan.gauche++;else bilan.droite++
  // Un plongeon qui va à son terme passe par les quatre phases, dans l'ordre.
  if(fin>0){
   assert.deepEqual([...vu],['envol','réception','sol','relevé'],'tir '+i)
   const duree=(fin-debut)/60
   bilan.duree=[Math.min(bilan.duree[0],duree),Math.max(bilan.duree[1],duree)]
   // Revenu à la pose du jeu : la racine est celle que keeperPose a écrite.
   const e=r.entity.getPosition()
   assert.ok(Math.hypot(e.x-p.x,e.z-p.z)<.31,'retour à la simulation, tir '+i)
  }
 }
 for(const k of ['peau','tissu','ecart','couche','debout'])bilan[k]=+bilan[k].toFixed(3)
 bilan.duree=bilan.duree.map(x=>+x.toFixed(2))
 console.log(bilan)
 assert.equal(bilan.plongeons,40)
 assert.ok(bilan.gauche>=8&&bilan.droite>=8)
 assert.ok(bilan.arrets>=10)
 assert.ok(bilan.duree[0]>=.6,'plongeon le plus court '+bilan.duree[0])
 assert.equal(bilan.caches,0,'gant devant le visage')
 assert.equal(bilan.crane,0,'main dans la tête')
 assert.ok(bilan.debout>=.2,'relevé d\'un genou à debout en '+bilan.debout+' s')
})

test('Plongeon repris par le jeu • ballon au pied ou sortie pendant que le corps est à terre : relevé sans saut de pose',()=>{
 let cas=0,pire=0,long=0
 for(let i=0;i<400&&cas<5;i++){
  const [m,p]=tir(i),r=gardien(p.id),mem=r.corps.memoire.gardien
  let avant=null,depuis=-1,orphelin=false,arret=-1
  for(let f=0;f<260;f++){
   // Comme la laisse du banc de films : le ballon repoussé s'arrête à portée, le gardien le reprend au pied.
   if(arret>=0&&f===arret+14&&mem.vol)Object.assign(m.ball,{x:p.x+(p.team?-.6:.6),z:p.z,y:.18,vx:0,vy:0,vz:0})
   image(r,m,p.id,1/60,f/60,f===0)
   const y=r.get('Body').getPosition().y
   if(mem.orphelin&&mem.vol){
    if(depuis<0)depuis=f
    orphelin=true
    const [peau]=plancher(r,[r.peau])
    assert.ok(peau>=-.004,'peau sous le sol '+peau+' tir '+i+' image '+f)
   }else r.corps.reprendre()
   // Du plongeon à la pose du jeu : le bassin monte de 16 cm par image au plus (65 cm d'un coup sans cette reprise).
   if(orphelin&&avant!==null&&depuis>=0&&f<depuis+30)pire=Math.max(pire,Math.abs(y-avant))
   if(orphelin&&!mem.vol&&depuis>=0){long=Math.max(long,(f-depuis)/60);break}
   avant=y
   for(let k=0;k<2;k++){m.update(1/120,tick);if(arret<0&&m.events.includes('save'))arret=f}
   if(m.phase!=='play'||m.restartKind)break
  }
  if(orphelin)cas++
 }
 console.log({cas,pire:+pire.toFixed(3),long:+long.toFixed(2)})
 assert.ok(cas>=3,'cas trouvés : '+cas)
 assert.ok(pire<.16,'saut du bassin '+pire)
 assert.ok(long<=.4,'relevé orphelin en '+long+' s')
})

test('Mains sur le ballon • écart paume-ballon au contact, arrêts debout, plongeons et prises',()=>{
 const rigs={2:gardien(2),5:gardien(5)}
 const out={arrets:0,prises:0,proche:[],deux:[],tenu:[]}
 for(let i=0;i<400&&out.arrets<100;i++){
  const [m,p]=tir(i),r=rigs[p.id],mem=r.corps.memoire.gardien
  let fait=false
  for(let f=0;f<200&&!fait;f++){
   for(let k=0;k<2&&!fait;k++){m.update(1/120,tick);fait=m.events.includes('save')}
   image(r,m,p.id,1/60,f/60,f===0)
   if(!fait)r.corps.reprendre()
  }
  if(!fait)continue
  out.arrets++
  // À l'image du contact : centre du ballon affiché, paume à un rayon.
  const b=m.ball,centre=new Vec3(b.x,b.y,b.z)
  const ecarts=[0,1].map(k=>Math.abs(paumeMonde(r.corps,k).distance(centre)-RAYON.jeu))
  out.proche.push(Math.min(...ecarts))
  if(m.catchPose){out.prises++;out.deux.push(Math.max(...ecarts))}
  r.corps.reprendre()
  // Ballon tenu contre la poitrine : les deux paumes restent dessus.
  if(m.catchPose)for(let f=0;f<24;f++){
   for(let k=0;k<2;k++)m.update(1/120,tick)
   if(m.owner!==p.id||!m.catchPose||p.kick>0)break
   image(r,m,p.id,1/60,4+f/60,false)
   if(f>12)out.tenu.push(Math.max(...mem.mesure.mains))
   r.corps.reprendre()
  }
 }
 const mm=l=>{const s=[...l].sort((a,b)=>a-b);return {n:s.length,mediane:+(1000*s[s.length>>1]).toFixed(1),p90:+(1000*s[Math.floor(.9*s.length)]).toFixed(1),max:+(1000*s.at(-1)).toFixed(1)}}
 console.log({arrets:out.arrets,prises:out.prises,proche:mm(out.proche),deux:mm(out.deux),tenu:mm(out.tenu)})
 assert.equal(out.arrets,100)
 // La main la plus proche touche le ballon dans neuf arrêts sur dix.
 assert.ok(mm(out.proche).p90<=30,'main la plus proche')
 // Prise : les deux paumes sur le ballon.
 assert.ok(out.prises>=20)
 assert.ok(mm(out.deux).p90<=30,'deux mains à la prise')
 assert.ok(mm(out.tenu).max<=12,'ballon tenu')
})

test('Main posée • paume sur la cible au millimètre, torsion répartie ou non',()=>{
 for(const torsion of [0,1]){
  const r=sample(2),c=r.corps
  c.reglages.torsion=torsion
  c.appliquer(1/60,{id:2,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard:null,libre:false})
  for(const k of [0,1]){
   const s=k?'R':'L',cote=k?-1:1,os=c.os
   const b={cote,haut:os['Arm'+s],bas:os['Forearm'+s],main:os['Hand'+s],chaine:bras(os['Arm'+s],os['Forearm'+s],cote),clavicule:os['Clavicle'+s],
    retenue:os['ArmTwist'+s],tiers:[os['ForearmTwist1'+s],os['ForearmTwist2'+s]],manche:os['Sleeve'+s],
    coude:os['Forearm'+s].getLocalPosition().clone(),poignet:os['Hand'+s].getLocalPosition().clone()}
   const manche=b.manche.getLocalPosition().length()
   for(const [point,vers,doigts] of [
    [new Vec3(cote*.3,1.25,.38),new Vec3(0,-.2,1),new Vec3(0,1,.3)],
    [new Vec3(cote*.25,.9,.3),new Vec3(0,-1,0),new Vec3(0,0,1)],
    [new Vec3(cote*.5,1.5,.1),new Vec3(cote,0,0),new Vec3(0,1,0)],
    [new Vec3(cote*.16,.95,.42),new Vec3(-cote*.3,.3,.8),new Vec3(0,-.7,.6)]]){
    const ecart=poserMain(c,b,point,vers,doigts,new Vec3(cote,-.7,-.2))
    assert.ok(ecart<.0015,'écart '+ecart+' torsion '+torsion)
    assert.ok(paumeMonde(c,k).distance(point)<.0015)
    // La paume regarde l'objet : normale du gant à moins de 25° de la direction demandée.
    const n=b.main.getRotation().transformVector(new Vec3(-cote,0,0))
    assert.ok(n.dot(vers.clone().normalize())>Math.cos(25/deg),'paume '+n.dot(vers.clone().normalize()))
    // Torsion répartie : les deux os de l'avant-bras en portent un et deux tiers.
    const t1=b.tiers[0].getLocalRotation(),t2=b.tiers[1].getLocalRotation()
    const a1=2*Math.acos(Math.min(1,Math.abs(t1.w))),a2=2*Math.acos(Math.min(1,Math.abs(t2.w)))
    if(torsion)assert.ok(Math.abs(a2-2*a1)<1e-3);else assert.ok(a1<1e-6&&a2<1e-6)
    assert.ok(Math.abs(b.manche.getLocalPosition().length()-manche)<1e-6)
    for(const n of [b.haut,b.bas])assert.ok(n.getLocalScale().distance(new Vec3(1,1,1))<1e-6)
   }
  }
 }
})

test('Penalty • 18 plongeons : rien sous le sol, buste relevé, main du dessus en appui, pieds posés par la correction d\'appuis',()=>{
 const tenu=new Vec3(),bilan={peau:9,tissu:9,epaule:9,appui:[9,-9],images:0}
 for(const u of [-1,0,1])for(const haut of [-1,0,1])for(const camp of [0,1]){
  const m=new Match({difficulty:1,rule:'timed',control:'team',seed:52+camp})
  m.penalty(camp)
  const s=m.spot,r=gardien(s.keeper),o=r.corps.memoire.gardien
  for(let j=0;j<420;j++){
   const tireur=j===0?{...tick,shot:{u:.5*u,v:.3+.3*haut,power:.8}}:tick
   const garde=s.tick===s.strike-11?{...tick,dive:{u,v:haut}}:tick
   m.update(1/120,camp?garde:tireur,camp?tireur:garde)
   if(j%2||s.strike<0)continue
   const k=m.players[s.keeper]
   r.debut()
   r.entity.setLocalPosition(k.x,0,k.z)
   r.entity.setLocalEulerAngles(0,Math.atan2(k.fx,k.fz)*deg,0)
   r.body.setLocalEulerAngles(14,0,0);r.head.setLocalEulerAngles(-8,0,0)
   for(const [n,l] of r.limbs.entries()){l.leg.setLocalEulerAngles(-30,0,n?-14:14);l.shin.setLocalEulerAngles(45,0,0)}
   assert.equal(poseKeeper(r,m,k,s.tick/120,tenu,0),true)
   r.finir(1/60,false,{gardien:true,penalty:true})
   for(const f of r.feet)f.lock.place(f.shin,f.foot,f.toe,k,1/60,false,false,()=>0)
   const clip=penaltyClip(s)
   // Couché : l'épaule du dessous au-dessus du sol, la paume du dessus à plat devant la poitrine.
   if(clip.ground>.95&&clip.standUp<.02&&!clip.pump){
    const kb=clip.u>0?0:1
    bilan.epaule=Math.min(bilan.epaule,r.limbs[kb].upper.getPosition().y)
    const paume=paumeMonde(r.corps,1-kb).y
    bilan.appui=[Math.min(bilan.appui[0],paume),Math.max(bilan.appui[1],paume)]
   }
   const [peau,tissu]=plancher(r,[r.peau,r.tissu])
   bilan.peau=Math.min(bilan.peau,peau);bilan.tissu=Math.min(bilan.tissu,tissu);bilan.images++
   assert.ok(peau>=-.004,'peau sous le sol '+peau+' u '+u+' v '+haut+' '+clip.action+' t '+clip.t)
   assert.ok(tissu>=-.03,'tissu sous le sol '+tissu+' u '+u+' v '+haut+' '+clip.action)
  }
 }
 console.log({...bilan,peau:+bilan.peau.toFixed(3),tissu:+bilan.tissu.toFixed(3),epaule:+bilan.epaule.toFixed(3),appui:bilan.appui.map(x=>+x.toFixed(3))})
 assert.ok(bilan.epaule>.05)
 assert.ok(bilan.appui[0]>=.005&&bilan.appui[1]<=.06,'main en appui '+bilan.appui)
})

test('Relance à la main • la paume est derrière le ballon au lâcher, le bras se tend vers la cible, retour à la garde sans saut',()=>{
 // Comme le film gardien-relance : frappe adverse dans l'axe, prise, puis le joueur relance à la main.
 const m=attente('team'),p=m.players[2],r=gardien(2)
 Object.assign(m.players[3],{x:-11.5,z:.4})
 Object.assign(m.ball,{x:-12,z:.4})
 Object.assign(m.players[0],{x:-11,z:5.5,fx:-1,fz:0});Object.assign(m.players[1],{x:-2,z:-4,fx:-1,fz:0})
 let pris=-1,lache=-1,ecart=9,tendu=0,saut=0,images=0
 const avant=[null,null],courant=new Vec3()
 for(let f=0;f<420;f++){
  if(f===24)m.shoot(m.players[3],.2,0)
  const tenir=m.owner===2&&m.catchPose>0
  if(tenir&&pris<0)pris=f
  const passe=pris>0&&f===pris+45
  for(let k=0;k<2;k++)m.update(1/120,passe&&!k?{...tick,x:.6,z:.8,pass:true}:tick)
  image(r,m,2,1/60,f/60,f===0)
  if(p.kick>0&&m.owner!==2){
   if(lache<0){
    lache=f
    // Première image du geste : le ballon vient de quitter les mains.
    const b=m.ball
    ecart=Math.abs(paumeMonde(r.corps,1).distance(courant.set(b.x,b.y,b.z))-RAYON.jeu)
   }
   const epaule=r.limbs[1].upper.getPosition(),coude=r.limbs[1].lower.getPosition(),main=r.get('HandR').getPosition()
   const a=coude.clone().sub(epaule).normalize(),c=main.clone().sub(coude).normalize()
   tendu=Math.max(tendu,180-Math.acos(a.dot(c))*deg)
  }
  // Continuité des bras, du geste jusqu'au retour à la garde.
  if(lache>0&&f<lache+50)for(const [k,l] of r.limbs.entries()){
   const ici=l.upper.getRotation().clone()
   if(avant[k]){saut=Math.max(saut,2*Math.acos(Math.min(1,Math.abs(ici.dot(avant[k]))))*deg);images++}
   avant[k]=ici
  }
  r.corps.reprendre()
 }
 console.log({pris,lache,ecart:+(ecart*1000).toFixed(1),tendu:+tendu.toFixed(1),saut:+saut.toFixed(1),images})
 assert.ok(pris>0&&lache>pris,'prise puis relance')
 // À la première image posée le ballon a déjà volé 1/60 s : la paume le suit à 6 cm près.
 assert.ok(ecart<.06,'paume à '+ecart+' m du ballon au lâcher')
 assert.ok(tendu>150,'bras tendu à '+tendu+'°')
 assert.ok(saut<60,'saut de '+saut+'° entre deux images')
})

// Les 200 penalties de scripts/diagnostic-penalty.mjs (docs/penalty-apres.csv),
// rejoués en posant le gardien à chaque image avec la couche corps.
test('Décisions inchangées • les 200 penalties de référence rendent les mêmes verdicts, corps posé à chaque image',async()=>{
 function el(){return {style:{},dataset:{},setPointerCapture(){},append(){},querySelector:el,classList:{add(){},remove(){}}}}
 Object.assign(globalThis,{document:{body:el(),createElement:el},matchMedia:()=>({matches:false}),innerWidth:812,innerHeight:375})
 const {PenaltyDesk}=await import('../src/shootout/desk.ts')
 const attendu=readFileSync(new URL('../docs/penalty-apres.csv',import.meta.url),'utf8').trim().split('\n').slice(1).map(l=>l.split(',').at(-1))
 assert.equal(attendu.length,200)
 const r=gardien(2),tenu=new Vec3()
 const compte={save:0,goal:0,miss:0}
 let poses=0,cache=0,tete=0
 for(let i=0;i<200;i++){
  const seed=(1017+i*151231)>>>0
  const g=new Match({difficulty:1,control:'team',rule:'timed',seed})
  g.penalty(1)
  const desk=new PenaltyDesk(),s=g.spot
  const {u,v:haut}=s.shot,dx=Math.abs(u)<1/3?0:-Math.sign(u),dy=haut>=.5?1:-1
  const device=['keyboard','xbox','touch'][i%3]
  for(let j=0;j<1200&&!s.result;j++){
   desk.prepare(g,0,device,false)
   let inputs=tick
   if(s.strike>0&&s.tick===s.strike-10){
    if(device==='touch'){
     const e={clientX:600,clientY:180,button:0,pointerType:'touch',pointerId:1,timeStamp:j,preventDefault(){}}
     desk.root.onpointerdown(e)
     desk.root.onpointerup({...e,clientX:600+dx*65,clientY:180-dy*65})
    }else if(device==='xbox')inputs={...tick,x:dx,z:-dy,aimPad:{x:dx,z:-dy,rx:0,rz:0},confirm:true}
    else inputs={...tick,x:dx,z:-dy,shoot:true}
   }
   g.update(1/120,desk.read(g,0,inputs,1/120))
   // Une image sur deux, et un tir sur quatre en entier : le corps est posé comme dans scene.ts.
   if(j%2||i%4)continue
   const k=g.players[s.keeper]
   assert.equal(s.keeper,2)
   r.debut()
   r.entity.setLocalPosition(k.x,0,k.z)
   r.entity.setLocalEulerAngles(0,Math.atan2(k.fx,k.fz)*deg,0)
   r.body.setLocalEulerAngles(14,0,0);r.head.setLocalEulerAngles(-8,0,0)
   for(const [n,l] of r.limbs.entries()){l.leg.setLocalEulerAngles(-30,0,n?-14:14);l.shin.setLocalEulerAngles(45,0,0)}
   assert.equal(poseKeeper(r,g,k,s.tick/120,tenu,0),true)
   r.finir(1/60,false,{gardien:true,penalty:true})
   cache+=caches(r,g.ball,RAYON.penalty);tete+=crane(r,g.ball,RAYON.penalty)
   poses++
  }
  assert.equal(s.result,attendu[i],'penalty '+(i+1))
  compte[s.result]++
 }
 console.log({...compte,poses,cache,tete})
 assert.equal(tete,0,'main dans la tête')
 assert.equal(cache,0,'gant devant le visage')
 assert.deepEqual(compte,{save:148,goal:46,miss:6})
})

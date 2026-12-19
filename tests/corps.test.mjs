// Couche corps : contre-rotation par allure, clavicules, mains tenues,
// répartition de la torsion, coudes, tête, respiration et report de poids.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quat,Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {image,heldBall} from './fixtures/parite.mjs'
import {joueur,courir,jouer} from './fixtures/vivant.mjs'
import {stridePose} from '../src/stride.ts'
import {ALLURES,AMPLITUDES,COU,REGARD} from '../src/corps/tronc.ts'
import {CLAVICULE} from '../src/corps/epaules.ts'
import {PLI_MIN,COUDE,poidsCoude} from '../src/corps/secondaire.ts'
import {sample} from '../scripts/skin-sample.mjs'

const deg=180/Math.PI,v=new Vec3(),w=new Vec3()
const cap=n=>{n.getWorldTransform().transformVector(v.set(0,0,1),v);return Math.atan2(v.x,v.z)*deg}
const pente=n=>{n.getWorldTransform().transformVector(v.set(0,0,1),v);return -Math.asin(Math.max(-1,Math.min(1,v.y)))*deg}
const devers=n=>{n.getWorldTransform().transformVector(v.set(1,0,0),v);return Math.asin(Math.max(-1,Math.min(1,v.y)))*deg}
// Flexion du coude : angle entre l'axe du bras et celui de l'avant-bras, 0 = tendu.
function pli(r,k){
 const s='LR'[k],side=k?-1:1
 r.get('Arm'+s).getWorldTransform().transformVector(v.copy(r.get('Forearm'+s).getLocalPosition()).normalize(),v)
 r.get('Forearm'+s).getWorldTransform().transformVector(w.set(.02*side,-.226,.025).normalize(),w)
 return Math.acos(Math.max(-1,Math.min(1,v.normalize().dot(w.normalize()))))*deg
}
const etendue=list=>({min:Math.min(...list),max:Math.max(...list),demi:(Math.max(...list)-Math.min(...list))/2,
 moyenne:list.reduce((a,b)=>a+b,0)/list.length})
function correlation(a,b){
 const ma=etendue(a).moyenne,mb=etendue(b).moyenne
 let ab=0,aa=0,bb=0
 for(let i=0;i<a.length;i++){ab+=(a[i]-ma)*(b[i]-mb);aa+=(a[i]-ma)**2;bb+=(b[i]-mb)**2}
 return ab/Math.sqrt(aa*bb)
}

test('Contre-rotation • les épaules tournent à l\'opposé du bassin, amplitude par allure, tête stable',()=>{
 const lignes=[]
 for(const [k,vitesse] of ALLURES.entries())for(const id of [0,3,6]){
  const bassin=[],thorax=[],tete=[],devB=[],devT=[]
  courir(id,vitesse,{mesure(r){
   bassin.push(cap(r.get('Pelvis')));thorax.push(cap(r.get('Chest')));tete.push(cap(r.head))
   devB.push(devers(r.get('Pelvis')));devT.push(devers(r.get('Chest')))
  }})
  const b=etendue(bassin).demi,t=etendue(thorax).demi,h=etendue(tete).demi
  if(!id)lignes.push(vitesse+' m/s : bassin ±'+b.toFixed(1)+'°, thorax ±'+t.toFixed(1)+'°, tête ±'+h.toFixed(1)+'°, corrélation '+
   (k?correlation(bassin,thorax).toFixed(2):'—')+', roulis bassin ±'+etendue(devB).demi.toFixed(1)+'° thorax ±'+etendue(devT).demi.toFixed(1)+'°')
  if(!k){assert.ok(b<2&&t<2.5,'repos '+b+' '+t);continue}
  // Amplitudes de la table, à 2,2° près : le cap se mesure en repère monde, buste penché et incliné.
  assert.ok(Math.abs(b-AMPLITUDES.bassin[k])<2.2,'bassin '+vitesse+' '+b)
  assert.ok(Math.abs(t-AMPLITUDES.thorax[k])<2.2,'thorax '+vitesse+' '+t)
  // Opposition : quand le bassin tourne à gauche, le thorax tourne à droite.
  assert.ok(correlation(bassin,thorax)<-.6,'opposition '+vitesse+' '+correlation(bassin,thorax))
  // Le thorax tourne plus que le bassin dès le trot, et la tête reste sous 5°.
  if(k>1)assert.ok(t>b+4)
  assert.ok(h<5,'tête '+vitesse+' '+h)
  // Roulis : l'épaule descend du côté où la hanche monte.
  assert.ok(correlation(devB,devT)<-.5,'roulis '+correlation(devB,devT))
 }
 console.log('Contre-rotation •\n  '+lignes.join('\n  '))
 // Étages coupés : tout le tronc tourne d'un bloc, comme avant.
 const bassin=[],thorax=[]
 courir(0,4.35,{etages:false,mesure(r){bassin.push(cap(r.get('Pelvis')));thorax.push(cap(r.get('Chest')))}})
 assert.ok(correlation(bassin,thorax)>.5)
})

test('Coudes • fermés avec la vitesse, un angle droit au sprint, jamais d\'hyperextension',()=>{
 // Angle entre les axes des deux os : au repos du modèle il vaut déjà 9°.
 // Le coude se ferme devant avec la vitesse et s'ouvre franchement quand le bras passe derrière (relecture du tour 1).
 const cibles=[[20,36],[12,48],[42,100],[36,112],[34,120]],lignes=[],mesures=[]
 for(const [k,vitesse] of ALLURES.entries()){
  const plis=[]
  for(const id of [0,2,5])courir(id,vitesse,{mesure(r){plis.push(pli(r,0),pli(r,1))}})
  const e=etendue(plis)
  lignes.push(vitesse+' m/s : '+e.min.toFixed(0)+' à '+e.max.toFixed(0)+'°')
  mesures.push(e)
 }
 console.log('Flexion du coude •',lignes.join(' ; '))
 for(const [k,e] of mesures.entries()){
  assert.ok(e.min>=cibles[k][0]&&e.max<=cibles[k][1],ALLURES[k]+' '+e.min+' '+e.max)
  assert.ok(e.min>=PLI_MIN)
  // Le coude se ferme d'une allure à la suivante.
  if(k)assert.ok(e.max>mesures[k-1].max)
 }
 // Au sprint le coude passe par l'angle droit et l'avant-bras ouvre derrière, ferme devant.
 const plis=[]
 courir(0,5.8,{mesure(r){plis.push(pli(r,0))}})
 assert.ok(etendue(plis).min<90&&etendue(plis).max>95)
})

test('Clavicules • elles montent, avancent et reculent avec le bras, dans les plafonds',()=>{
 const epaule=(pose,etat={})=>{
  const r=joueur(0),haut=r.limbs[0].upper,droit=r.limbs[1].upper
  r.debut()
  haut.setLocalEulerAngles(...pose);droit.setLocalEulerAngles(pose[0],-pose[1],-pose[2])
  r.contexte.coupure=true
  r.corps.appliquer(1/60,{id:0,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard:null,libre:false,coupure:true,etat})
  const e=r.get('ClavicleL').getLocalEulerAngles(),d=r.get('ClavicleR').getLocalEulerAngles()
  // Symétrie gauche-droite.
  assert.ok(Math.abs(e.z+d.z)<1e-3&&Math.abs(e.y+d.y)<1e-3)
  return {monte:e.z,avance:-e.y,p:haut.getPosition().clone()}
 }
 // Au repos le bras pend à 20° du corps : [0,0,70] le met à l'horizontale sur le côté, [0,0,150] à la verticale.
 const repos=epaule([0,0,0]),leve=epaule([0,0,150]),cote=epaule([0,0,70]),devant=epaule([-90,0,0]),derriere=epaule([60,0,0])
 const fete=epaule([0,0,150],{celebration:true})
 console.log('Clavicule • repos',repos.monte.toFixed(1),'° ; bras levé',leve.monte.toFixed(1),'° soit',((leve.p.y-repos.p.y)*100).toFixed(1),'cm ; bras devant, avance',
  devant.avance.toFixed(1),'° soit',((devant.p.z-repos.p.z)*100).toFixed(1),'cm ; bras derrière, recul',(-derriere.avance).toFixed(1),'° ; bras écarté à l’horizontale, montée',
  cote.monte.toFixed(1),'° recul',(-cote.avance).toFixed(1),'° ; célébration',fete.monte.toFixed(1),'°')
 // Repos : seule la respiration, épaules un peu relâchées.
 assert.ok(Math.abs(repos.monte)<3&&Math.abs(repos.avance)<.5)
 // Bras levé : 4 à 6,5 cm de montée de l'épaule, pas d'avance.
 assert.ok(leve.monte-repos.monte>16&&leve.monte<CLAVICULE.plafond+3)
 assert.ok(leve.p.y-repos.p.y>.04&&leve.p.y-repos.p.y<.065)
 assert.ok(fete.monte>leve.monte+2&&fete.monte<=CLAVICULE.fete+3)
 // Bras devant à l'horizontale : l'épaule avance et monte un peu. Bras derrière : elle recule.
 assert.ok(devant.avance>13&&devant.avance<=CLAVICULE.avance+.01&&devant.p.z-repos.p.z>.035)
 assert.ok(devant.monte-repos.monte>6&&devant.monte-repos.monte<12)
 assert.ok(derriere.avance<-8&&derriere.avance>=-CLAVICULE.plafondRecul-.2&&derriere.p.z<repos.p.z-.02,derriere.avance+' '+(derriere.p.z-repos.p.z))
 // Bras écarté à l'horizontale : demi-montée et léger recul.
 assert.ok(cote.monte-repos.monte>7&&cote.monte<leve.monte-4&&cote.avance<-3&&cote.avance>-8)
 // En course et en match : toujours dans les plafonds, et sans à-coup d'une image à l'autre.
 let pas=0
 const bornes={monte:[0,0],avance:[0,0]}
 const suivre=(r,avant)=>{
  for(const [k,s] of ['L','R'].entries()){
   const e=r.get('Clavicle'+s).getLocalEulerAngles(),side=k?-1:1,monte=side*e.z,avance=-side*e.y
   bornes.monte=[Math.min(bornes.monte[0],monte),Math.max(bornes.monte[1],monte)]
   bornes.avance=[Math.min(bornes.avance[0],avance),Math.max(bornes.avance[1],avance)]
   if(avant[k])pas=Math.max(pas,Math.abs(monte-avant[k][0]),Math.abs(avance-avant[k][1]))
   avant[k]=[monte,avance]
  }
 }
 for(const vitesse of ALLURES){const avant=[];courir(1,vitesse,{mesure:r=>suivre(r,avant)})}
 const course={...bornes,pas}
 assert.ok(course.avance[1]>5&&course.avance[0]<-3,'balancier '+course.avance)
 for(let seed=1;seed<=3;seed++){
  const m=new Match({seed,difficulty:seed%3,control:'team',rule:'timed'}),rigs=m.players.map(p=>joueur(p.id)),avants=rigs.map(()=>[])
  jouer(m,rigs,60*14,(r,p,e,f)=>{if(f>0)suivre(r,avants[p.id])})
 }
 console.log('Clavicule en course • montée',course.monte.map(x=>+x.toFixed(1)),'avance',course.avance.map(x=>+x.toFixed(1)),'pas maximal',+course.pas.toFixed(2),
  '° par image ; avec trois matchs • montée',bornes.monte.map(x=>+x.toFixed(1)),'avance',bornes.avance.map(x=>+x.toFixed(1)),'pas maximal',+pas.toFixed(2),'°')
 // L'épaule descend aussi avec le bras qui recule (CLAVICULE.balancier).
 assert.ok(bornes.monte[0]>-10&&bornes.monte[1]<CLAVICULE.fete+8)
 assert.ok(bornes.avance[0]>-CLAVICULE.plafondRecul-.5&&bornes.avance[1]<CLAVICULE.avance+.5)
 assert.ok(course.pas<6&&pas<12,'à-coup '+course.pas+' '+pas)
})

test('Match simulé • coude jamais en hyperextension, tête jamais retournée, pose continue',()=>{
 let plus=Infinity,cou=0,nuque=0,images=0
 for(let seed=1;seed<=4;seed++){
  const m=new Match({seed,difficulty:seed%3,control:'team',rule:seed%2?'timed':'sunday'}),rigs=m.players.map(p=>joueur(p.id))
  jouer(m,rigs,60*16,(r,p,e)=>{
   images++
   // La touche et la prise allongent le bras vers le ballon : le pli n'y a pas le même sens.
   if(!e.hold&&!e.toss&&!e.caught&&!e.keep&&!e.guarding)for(const k of [0,1])plus=Math.min(plus,pli(r,k))
   // Tête par rapport au buste, cou par rapport au buste : sous les butées anatomiques.
   const t=r.head.getRotation().clone(),b=r.get('Chest').getRotation().clone().invert()
   const n=r.get('Neck').getLocalRotation()
   cou=Math.max(cou,2*Math.acos(Math.min(1,Math.abs(b.mul(t).w)))*deg)
   nuque=Math.max(nuque,2*Math.acos(Math.min(1,Math.abs(n.w)))*deg)
  })
 }
 console.log('Match simulé •',images,'poses, pli minimal du coude',plus.toFixed(1),'°, tête / buste au plus',cou.toFixed(0),'°, cou / buste au plus',nuque.toFixed(0),'°')
 assert.ok(plus>=PLI_MIN-.01,'pli '+plus)
 assert.ok(cou<95&&nuque<50)
})

test('Mains tenues • en touche l\'épaule monte, le poignet reste sur le ballon, la torsion va aux os de torsion',()=>{
 let ecart=0,montee=0,parts=0,torsion=0,tourne=0,etire=[0,0],cote=1,dessous=-1,avantCote=1,avantDessous=1
 for(const id of [0,3,4,7])for(const edge of [-1,1]){
  const poser=etages=>{
   const m=new Match({seed:5,difficulty:1,control:'team',rule:'timed'})
   const p=m.players[id],r=joueur(id,etages),out=[]
   Object.assign(p,{x:2,z:edge*m.pitch.halfWidth,vx:0,vz:0,fx:0,fz:-edge})
   m.restartKind='throw';m.restartPlayer=id;m.owner=id
   for(let f=0;f<58;f++){
    m.throwWindup=f/58
    r.contexte.coupure=f===0
    image(r,m,id,1/60,f/60,f===0)
    const centre=heldBall.clone(),yaw=r.entity.getRotation().clone().invert()
    out.push(['L','R'].map((s,k)=>({paume:yaw.transformVector(r.get('Forearm'+s).getWorldTransform().transformPoint(new Vec3(k?-.045:.045,-.271,.097)).sub(centre)),main:r.get('Hand'+s).getWorldTransform().clone(),rot:r.get('Hand'+s).getRotation().clone(),epaule:r.get('Arm'+s).getPosition().clone(),
     etire:Math.max(r.get('Arm'+s).getLocalScale().y,r.get('Forearm'+s).getLocalScale().y),
     tiers:[1,2].map(i=>r.get('ForearmTwist'+i+s).getLocalRotation().clone()),avant:r.get('Forearm'+s).getLocalRotation().clone()})))
   }
   return out
  }
  const sans=poser(false),avec=poser(true)
  for(const [f,image] of avec.entries())for(const [k,b] of image.entries()){
   const a=sans[f][k],side=k?-1:1
   // Paumes sur les côtés du ballon : même distance au centre que la prise du jeu (qui les met dessous), à 2 cm près,
   // nettement de côté et plus haut. Mesuré dans le repère du joueur.
   if(f>2){
    ecart=Math.max(ecart,Math.abs(b.paume.length()-a.paume.length()))
    cote=Math.min(cote,side*b.paume.x/b.paume.length());dessous=Math.max(dessous,-b.paume.y/b.paume.length())
    avantCote=Math.min(avantCote,side*a.paume.x/a.paume.length());avantDessous=Math.min(avantDessous,-a.paume.y/a.paume.length())
   }
   tourne=Math.max(tourne,2*Math.acos(Math.min(1,Math.abs(a.rot.clone().invert().mul(b.rot).w)))*deg)
   montee=Math.max(montee,b.epaule.y-a.epaule.y)
   etire=[Math.max(etire[0],a.etire),Math.max(etire[1],b.etire)]
   // Tiers : ForearmTwist2 porte le double de ForearmTwist1, autour du même axe.
   const [t1,t2]=b.tiers.map(q=>2*Math.atan2(Math.hypot(q.x,q.y,q.z),q.w)*deg)
   torsion=Math.max(torsion,t2)
   if(t2>3)parts=Math.max(parts,Math.abs(t2-2*t1))
  }
 }
 console.log('Touche • paume à',(ecart*1000).toFixed(1),'mm de la distance de la prise du jeu, part latérale',cote.toFixed(2),'(avant',avantCote.toFixed(2),
  '), part sous le centre',dessous.toFixed(2),'au plus (avant',avantDessous.toFixed(2),'au moins), main tournée de',tourne.toFixed(0),'° au plus, bras allongé de',((etire[0]-1)*100).toFixed(0),
  '% sans les étages et de',((etire[1]-1)*100).toFixed(0),'% avec, épaule montée de',(montee*100).toFixed(1),'cm au plus, torsion répartie jusqu\'à',torsion.toFixed(0),
  '° aux deux tiers, écart aux tiers',parts.toFixed(3),'°')
 assert.ok(ecart<.02&&cote>.8&&dessous<.45&&avantDessous>.6,'paumes '+ecart+' '+cote+' '+dessous)
 // Prendre le ballon par les côtés demande un peu plus de bras que la prise du jeu (TOUCHE.etirement, 6 % au plus).
 assert.ok(etire[1]<=etire[0]+.15,'allongement '+etire)
 assert.ok(montee>.008&&montee<.07,'montée '+montee)
 assert.ok(parts<.05)
})

test('Tête et cou • le cou prend sa part entre le buste et la tête, la tête plonge vers un ballon proche',()=>{
 const r=joueur(0)
 const poser=(tete,regard=null)=>{
  r.debut()
  r.head.setLocalEulerAngles(...tete)
  r.corps.appliquer(1/60,{id:0,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard,libre:false,coupure:true})
  const b=r.get('Chest').getRotation().clone().invert()
  return {cou:new Quat().mul2(b,r.get('Neck').getRotation()).getEulerAngles().clone(),tete:r.head.getRotation().getEulerAngles().clone(),
   buste:r.get('Chest').getRotation().getEulerAngles().clone(),p:r.head.getPosition().clone()}
 }
 const face=poser([0,0,0]),tourne=poser([0,60,0]),baisse=poser([24,0,0]),penche=poser([0,0,16])
 // La tête garde l'orientation écrite par le jeu.
 assert.ok(Math.abs(tourne.tete.y-60)<.5&&Math.abs(baisse.tete.x-face.tete.x-24)<.5&&Math.abs(penche.tete.z-16)<.5)
 // Lacet : le buste et la colonne en prennent 15 %, le cou 35 % du reste.
 assert.ok(Math.abs(tourne.buste.y-9)<.6,'buste '+tourne.buste.y)
 assert.ok(Math.abs(tourne.cou.y-COU.lacet*(60-tourne.buste.y))<1.2,'cou '+tourne.cou.y)
 // Tangage et roulis : la plus grande part au cou.
 assert.ok(Math.abs((baisse.cou.x-face.cou.x)/24-COU.tangage)<.04&&Math.abs(penche.cou.z/16-COU.roulis)<.05)
 // La tête est au bout du cou : elle avance quand il se penche.
 assert.ok(baisse.p.z>face.p.z+.008)
 // Ballon à 1 m, puis à 12 m : la tête plonge pour le premier, à peine pour le second.
 const pres=poser([0,0,0],{x:0,y:.2,z:1}),loin=poser([0,0,0],{x:0,y:.2,z:12})
 console.log('Regard • ballon à 1 m, tête baissée de',(pres.tete.x-face.tete.x).toFixed(1),'° ; à 12 m',(loin.tete.x-face.tete.x).toFixed(1),'°')
 assert.ok(pres.tete.x-face.tete.x>10&&pres.tete.x-face.tete.x<=REGARD.plonge+.01&&loin.tete.x-face.tete.x<2)
})

test('Repos • les épaules respirent, le poids passe d\'une jambe à l\'autre, les pieds ne bougent pas',()=>{
 for(const id of [0,5]){
  const r=joueur(id),p={id,x:0,z:0,vx:0,vz:0},monte=[],bassin=[],epaules=[],ancres=[]
  let glisse=0,cheville=0,haut=0
  for(let f=0;f<60*24;f++){
   r.debut()
   r.entity.setLocalPosition(0,0,0)
   stridePose(r,p,0,f/60,1/60,false)
   r.graph(0,r.stride/(2*Math.PI),1/60,0)
   r.contexte.horloge=f/60;r.contexte.coupure=f===0
   r.finir(1/60,true)
   for(const [k,l] of r.feet.entries()){
    l.lock.place(l.shin,l.foot,l.toe,p,1/60,true,false,()=>0)
    assert.ok(l.lock.locked)
    ancres[k]??=l.lock.center.clone()
    glisse=Math.max(glisse,Math.hypot(l.lock.center.x-ancres[k].x,l.lock.center.z-ancres[k].z))
    haut=Math.max(haut,Math.abs(l.lock.height-.001))
    const lp=l.foot.getLocalPosition()
    cheville=Math.max(cheville,Math.hypot(lp.x,lp.y+.391,lp.z))
   }
   monte.push(r.get('ClavicleL').getLocalEulerAngles().z)
   bassin.push(devers(r.get('Pelvis')));epaules.push(devers(r.get('Chest')))
  }
  const m=etendue(monte),b=etendue(bassin)
  if(!id)console.log('Repos • clavicule de',m.min.toFixed(1),'à',m.max.toFixed(1),'° ; bassin incliné de',b.min.toFixed(1),'à',b.max.toFixed(1),
   '° ; semelle déplacée de',(glisse*1000).toFixed(2),'mm au plus, cheville étirée de',(cheville*1000).toFixed(1),'mm au plus')
  assert.ok(m.max-m.min>2.5&&m.max-m.min<8)
  assert.ok(b.max>2.5&&b.min<-2.5)
  // Les épaules penchent à l'opposé des hanches.
  assert.ok(correlation(bassin,epaules)<-.8)
  assert.ok(glisse<.001&&haut<.0005&&cheville<.006,'pieds '+glisse+' '+haut+' '+cheville)
 }
})

test('Cadence d\'affichage • mêmes amplitudes à 30, 60 et 120 images par seconde',()=>{
 const mesurer=hz=>{
  const thorax=[],clavicule=[],plis=[]
  courir(0,4.35,{hz,mesure(r){thorax.push(cap(r.get('Chest')));clavicule.push(-r.get('ClavicleL').getLocalEulerAngles().y);plis.push(pli(r,0))}})
  return [etendue(thorax).demi,etendue(clavicule).demi,etendue(plis).min,etendue(plis).max]
 }
 const [a,b,c]=[30,60,120].map(mesurer)
 console.log('Cadence • thorax, clavicule, pli minimal et maximal à 30 Hz',a.map(x=>+x.toFixed(1)),'60 Hz',b.map(x=>+x.toFixed(1)),'120 Hz',c.map(x=>+x.toFixed(1)))
 for(const [i,tol] of [1.2,1.2,5,5].entries())assert.ok(Math.abs(a[i]-b[i])<tol&&Math.abs(c[i]-b[i])<tol,i+' '+a[i]+' '+b[i]+' '+c[i])
})

// Volume et sections du bras autour du coude : anneaux 3 à 9 de la peau.
function coude(m,s){
 const rings=[3,4,5,6,7,8,9].map(j=>m.loops['bras'+s+j].map(i=>m.point(i).clone()))
 let vol=0
 const tet=(a,b,c)=>{vol+=a.dot(new Vec3().cross(b,c))/6}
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
 return {volume:Math.abs(vol),aires}
}
test('Forme du coude • la section du coude est gardée de 45 à 120° de flexion',()=>{
 const lignes=[]
 for(const id of [0,3,5])for(const [k,s] of ['L','R'].entries()){
  const r=sample(id),m=r.mesh('Skin'),noms=m.morph.morph.targets.map(t=>t.name),forme=noms.indexOf('Coude'+s)
  assert.ok(forme>=13,'forme Coude'+s)
  // Les formes du visage gardent leurs numéros : celles du coude viennent après les treize du chantier visage
  // (clignement par œil et paupières qui suivent le regard compris).
  assert.deepEqual(noms.slice(0,13),['Smile','Focus','Blink_L','Blink_R','Frown','BrowUp_L','BrowUp_R','BrowDown','Shout','Effort','Surprise','Lid_L','Lid_R'])
  r.update()
  const repos=coude(m,s)
  for(const flexion of [45,75,90,105,120]){
   const mesurer=poids=>{
    r.limbs[k].lower.setLocalEulerAngles(-flexion,0,0)
    m.morph.setWeight(forme,poids)
    r.update()
    const c=coude(m,s)
    return {volume:c.volume/repos.volume,section:Math.min(...c.aires.map((a,i)=>a/repos.aires[i]))}
   }
   const sans=mesurer(0),avec=mesurer(poidsCoude(flexion))
   if(!id&&!k)lignes.push(flexion+'° : section minimale '+(100*sans.section).toFixed(0)+' → '+(100*avec.section).toFixed(0)+' %, volume '+(100*sans.volume).toFixed(0)+' → '+(100*avec.volume).toFixed(0)+' %')
   // Sans la forme, le coude s'écrase comme le calcul le prévoit ; avec, il garde sa section.
   assert.ok(avec.section>sans.section+.04&&avec.volume>sans.volume)
   assert.ok(avec.section>=(flexion<=105?.93:.84)&&avec.section<1.06,flexion+' '+avec.section)
   assert.ok(avec.volume>=(flexion<=105?.94:.92),flexion+' '+avec.volume)
  }
  m.morph.setWeight(forme,0);r.limbs[k].lower.setLocalEulerAngles(0,0,0)
 }
 console.log('Forme du coude •\n  '+lignes.join('\n  '))
 // Loi du poids : nul bras tendu, 1 à la flexion de calage, plafonné.
 assert.equal(poidsCoude(0),0);assert.equal(poidsCoude(-20),0)
 assert.ok(Math.abs(poidsCoude(COUDE.calage)-1)<1e-9&&poidsCoude(170)===COUDE.plafond&&poidsCoude(60)<poidsCoude(75))
})
test('De loin • le bras recule plus loin quand la caméra est à 25 m, sans traversée de plus en match',async()=>{
 const recul=loin=>{
  globalThis.LOIN=loin
  let max=0
  courir(0,5.8,{mesure(r){const a=r.get('ArmL').getPosition(),e=r.get('ForearmL').getPosition();max=Math.max(max,Math.atan2(a.z-e.z,a.y-e.y)*deg)}})
  globalThis.LOIN=undefined
  return max
 }
 const pres=recul(undefined),loin=recul(25)
 const {traversees}=await import('../scripts/traversees-match.mjs')
 globalThis.LOIN=25
 const {gestes}=traversees({matchs:[[73,'timed']]})
 globalThis.LOIN=undefined
 console.log('De loin • bras au plus loin derrière :',pres.toFixed(0),'° de près,',loin.toFixed(0),'° à 25 m ; traversées en course',gestes.run.join('/'),', repos',gestes.repos.join('/'))
 assert.ok(loin>pres+15,'recul '+pres+' '+loin)
 // Mêmes plafonds que de près (tests/tenues.test.mjs).
 assert.ok(gestes.run[0]<=7&&gestes.repos[0]<=1,JSON.stringify(gestes))
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Mat4,Vec3} from 'playcanvas'
import {eyelids,expression,attention,gaze} from '../src/expression.ts'
import {sample} from '../scripts/skin-sample.mjs'

test('Expression • huit visages, transitions amorties et 30 secondes au repos à 60 Hz',()=>{
 let still=0
 for(let id=0;id<8;id++){
  const {morph,values}=sample(id).mesh('Skin')
  const names=morph.morph.targets.map(t=>t.name)
  for(const k of ['Smile','Focus','Effort','Frown','Surprise','Blink_L','Blink_R','BrowUp_L','BrowUp_R'])assert.ok(names.includes(k))
  assert.ok(!names.some(k=>k.startsWith('viseme')))
  const update=expression(morph,id)
  let last=0
  const previous=values.slice()
  for(let i=0;i<1800;i++){
   update(i/60,0,0)
   if(values.some((v,j)=>Math.abs(v-previous[j])>.025)){
    last=i
    previous.set(values)
   }
   still=Math.max(still,i-last)
  }
  update(30,0,0,0,false,true)
  const start=values[names.indexOf('Surprise')]
  assert.ok(start>0&&start<.3)
  for(let i=1;i<=20;i++)update(30+i/60,0,0,0,false,true)
  assert.ok(values[names.indexOf('Surprise')]>.8)
 }
 assert.ok(still<120)
 console.log('Durée maximale avant variation de 0,025 sur une clé faciale',still/60,'s')
})

test('Paupières • fréquence, fermeture et double battement sur 44 séquences de 60 secondes',()=>{
 const counts=[]
 let pairs=0
 for(let id=0;id<44;id++){
  const close=eyelids(id)
  let down=false,cycles=0,last=-100,full=0
  for(let i=0;i<7200;i++){
   const weight=close(i/120)
   assert.ok(weight>=0&&weight<=1)
   if(weight>.25&&!down){
    cycles++
    if(i-last<36)pairs++
    last=i
   }
   full=Math.max(full,weight)
   if(weight<=.25&&down){assert.ok(full>.94);full=0}
   down=weight>.25
  }
  counts.push(cycles)
  assert.ok(cycles>=5&&cycles<=15)
 }
 assert.ok(pairs>0)
 console.log('Clignements par minute',Math.min(...counts),Math.max(...counts),'paires',pairs)
})

test('Regard • sphères articulées, fixation, reflet mobile et poursuite de tête amortie',()=>{
 const look=attention()
 // 16,7° : sous le seuil de 18°, les yeux suivent seuls.
 assert.equal(look(1/60,0,.3,1,true),0)
 const first=look(1/60,0,1,0,false)
 assert.ok(first>0&&first<12)
 let last=0
 for(let i=0;i<90;i++)last=look(1/60,0,1,0,false)
 assert.ok(last>66&&last<=67)
 for(let id=0;id<8;id++){
  const r=sample(id),skin=r.mesh('Skin')
  const sun=new GraphNode(),track=gaze(r.entity,r.head,id)
  const object={x:3,y:0,z:1}
  track(1,sun,object);r.update()
  const local=new Mat4().invert(r.head.getWorldTransform())
  for(const s of ['L','R']){
   const eye=r.get('Eye'+s)
   assert.ok(eye.getLocalEulerAngles().y>7)
   const ring=skin.loops['equateur'+s]
   assert.equal(ring.length,24)
   for(const i of ring){
    const d=local.transformPoint(skin.point(i)).distance(eye.getLocalPosition())
    assert.ok(Math.abs(d-.074)<.0002)
   }
  }
  const initial=r.get('LightL').getLocalEulerAngles().y
  sun.setEulerAngles(0,0,90)
  track(1,sun,object)
  assert.ok(Math.abs(initial-r.get('LightL').getLocalEulerAngles().y)>4)
  track(1.36,sun,{...object,x:-3})
  assert.ok(r.get('EyeL').getLocalEulerAngles().y< -7)
 }
})

test('Profil • l’iris proche garde sa surface et l’autre orbite reste derrière le nez',()=>{
 let minimum=1
 for(let id=0;id<8;id++){
  const r=sample(id),sun=new GraphNode(),track=gaze(r.entity,r.head,id)
  const local=new Mat4().invert(r.head.getWorldTransform())
  const origin=r.head.getPosition()
  for(const sign of [-1,1]){
   const near=r.get(sign===1?'EyeL':'EyeR'),far=r.get(sign===1?'EyeR':'EyeL')
   track(1+sign,sun,{x:-3*sign,y:0,z:1})
   const natural=near.getRotation().clone()
   for(let deg=0;deg<=90;deg+=3){
    const theta=sign*deg*Math.PI/180
    const camera=origin.clone().add(new Vec3(3.65*Math.sin(theta),.15,3.65*Math.cos(theta)))
    track.project(camera)
    // Aire projetée du disque pupillaire par rapport à la vue de face.
    const facing=-near.forward.dot(camera.sub(near.getPosition()).normalize())
    minimum=Math.min(minimum,facing)
    const depth=local.transformPoint(far.getPosition()).z+.074+.0035
    assert.ok(depth<.2)
   }
   track.project()
   assert.ok(Math.abs(natural.dot(near.getRotation()))>.9999)
  }
 }
 console.log('Projection minimale de l’axe des pupilles',minimum)
 assert.ok(minimum>.42)
})

import {cadence,battement,paupiere} from '../src/expression.ts'
const weights=(id)=>{
 const {morph,values}=sample(id).mesh('Skin')
 const names=morph.morph.targets.map(t=>t.name)
 return {update:expression(morph,id),get:k=>values[names.indexOf(k)],names}
}
test('Clignement • 50 ms de fermeture, 30 ms fermé, 150 ms d’ouverture',()=>{
 assert.equal(battement.total,.23)
 let closing=0,shut=0,opening=0
 for(let i=0;i<=230;i++){
  const w=paupiere(i/1000),next=paupiere((i+1)/1000)
  if(w>=.999)shut++
  else if(next>w)closing++
  else if(w>0)opening++
 }
 console.log('Clignement en millisecondes • fermeture',closing,'fermé',shut,'ouverture',opening)
 assert.ok(closing>=46&&closing<=52&&shut>=28&&shut<=34&&opening>=144&&opening<=152)
 // Trois fois plus lent pour la déception.
 assert.ok(paupiere(.3,1.5)>0&&paupiere(.3)===0)
})

test('Micro-mouvements • souffle à 16 par minute au repos, 48 après un sprint, haussement d’un sourcil toutes les 4 à 9 s',()=>{
 assert.ok(Math.abs(cadence(0)*60-16.2)<.1&&Math.abs(cadence(1)*60-48)<.1)
 const rates=[],raises=[]
 for(let id=0;id<8;id++){
  const f=weights(id)
  // Repos : 60 s. Le souffle se lit sur la bouche Souffle, autour de sa moyenne.
  const breathe=(from,seconds,effort,focus)=>{
   const samples=[]
   for(let i=0;i<seconds*60;i++){f.update(from+i/60,0,focus,effort);samples.push(f.get('Souffle'))}
   const mean=samples.reduce((a,b)=>a+b)/samples.length
   let cycles=0
   for(let i=1;i<samples.length;i++)if(samples[i-1]<mean&&samples[i]>=mean)cycles++
   return {rate:cycles/seconds,mean,max:Math.max(...samples),min:Math.min(...samples)}
  }
  const rest=breathe(0,60,0,0)
  assert.ok(rest.rate>.23&&rest.rate<.31,'repos '+rest.rate)
  // Bouche à peine entrouverte : jamais une expression.
  assert.ok(rest.max<.09&&rest.min>=0)
  // Haussements d'un seul sourcil pendant ce repos.
  // L'oscillation courte des sourcils varie de moins de 0,05 en 83 ms ; un haussement monte de 0,25 en 120 ms.
  let last=-1,count=0
  const sums=[]
  for(let i=0;i<3600;i++){
   f.update(60+i/60,0,0,0)
   sums.push(f.get('BrowUp_L')+f.get('BrowUp_R'))
   if(i>=5&&sums[i]-sums[i-5]>.09&&(last<0||i-last>60)){if(last>=0)raises.push((i-last)/60);last=i;count++}
  }
  assert.ok(count>=5&&count<=16,'haussements '+count)
  // Sprint de 8 s : la charge monte, le souffle passe à 0,7 Hz au moins et la bouche s'ouvre.
  for(let i=0;i<480;i++)f.update(120+i/60,0,.6,.49)
  const sprint=breathe(128,10,.49,.6)
  assert.ok(sprint.rate>=.7&&sprint.rate<=.85,'sprint '+sprint.rate)
  assert.ok(sprint.mean>.3)
  assert.ok(f.get('BrowDown')>.5)
  // Récupération : le souffle reste rapide puis redescend en moins de 20 s.
  // (la bouche se referme pendant ce temps : on compte les sommets du souffle, pas les passages par la moyenne)
  let peaks=0,a=0,b=0
  for(let i=0;i<360;i++){
   f.update(138+i/60,0,0,0)
   const c=f.get('Souffle')
   if(i>1&&b>a&&b>=c)peaks++
   a=b;b=c
  }
  const after={rate:peaks/6},later=breathe(164,20,0,0)
  assert.ok(after.rate>=.45,'récupération '+after.rate)
  assert.ok(later.rate<.4,'retour '+later.rate)
  rates.push([rest.rate,sprint.rate,after.rate,later.rate].map(v=>+v.toFixed(2)))
 }
 console.log('Souffle en Hz • repos, sprint, dans les 6 s qui suivent, 26 s après',JSON.stringify(rates[0]),'• intervalle entre deux haussements de sourcil',
  Math.min(...raises).toFixed(1),'à',Math.max(...raises).toFixed(1),'s')
 assert.ok(Math.min(...raises)>3.5&&Math.max(...raises)<10.5)
})

test('Expressions • concentration sans clignement, joie qui plisse les yeux, déception, surprise',()=>{
 for(let id=0;id<8;id++){
  const f=weights(id)
  // Concentration tenue 6 s : aucun clignement, paupières à peine resserrées.
  let most=0
  for(let i=0;i<360;i++){f.update(i/60,0,1,0);if(i>20)most=Math.max(most,f.get('Blink_L'))}
  assert.ok(most<.3,'clignement en concentration '+most)
  assert.ok(f.get('Focus')>.7&&f.get('BrowDown')>.35)
  // Relâchement : un battement dans les 300 ms.
  let blinked=false
  for(let i=0;i<24;i++){f.update(6+i/60,0,0,0);blinked||=f.get('Blink_L')>.9}
  assert.ok(blinked,'battement après la frappe')
  // Joie franche (célébration) : grande bouche ouverte, yeux plissés, sourcils relevés.
  for(let i=0;i<60;i++)f.update(10+i/60,1,0,0)
  assert.ok(f.get('Joie')>.65&&f.get('Smile')<.05&&f.get('Blink_L')>=.15&&f.get('Blink_R')>=.15&&f.get('BrowUp_L')>.15)
  // Menus : le sourire du portrait, sans bouche sculptée.
  for(let i=0;i<60;i++)f.update(11+i/60,.6,0,0)
  assert.ok(Math.abs(f.get('Smile')-.6)<.01&&f.get('Calme')<.01&&f.get('Joie')<.01)
  // Déception : coins de la bouche abaissés, intérieur des sourcils relevé, paupières basses.
  let low=0
  for(let i=0;i<60;i++){f.update(20+i/60,0,0,0,true);low=Math.max(low,f.get('Lid_L'))}
  assert.ok(f.get('Moue')>.9&&f.get('BrowDown')< -.5&&low>.4)
  // Surprise : l'iris est découvert.
  let open=0
  for(let i=0;i<30;i++){f.update(30+i/60,0,0,0,false,true);open=Math.min(open,f.get('Lid_L'))}
  assert.ok(f.get('Surprise')>.8&&open<-.7)
  // Les paupières suivent le regard sans retard, des deux côtés, sauf pendant un clignement.
  let down=0,up=0
  for(let i=0;i<40;i++){f.update(40+i/60,0,0,0,false,false,1);down=Math.max(down,Math.min(f.get('Lid_L'),f.get('Lid_R')))}
  for(let i=0;i<40;i++){f.update(41+i/60,0,0,0,false,false,-.8);up=Math.min(up,f.get('Lid_L'))}
  assert.ok(down>.95&&up<-.75)
  // Sans retard : la consigne est reprise à l'image même.
  f.update(42,0,0,0,false,false,.5);const a=f.get('Lid_L')
  f.update(42+1/60,0,0,0,false,false,-.5)
  assert.ok(a-f.get('Lid_L')>.6*(1-f.get('Blink_L')))
 }
})

test('Bouches • une par action, jamais plus d’une bouche entière à la fois',()=>{
 const mouths=['Joie','Moue','Grimace','Pince','Souffle','Calme']
 for(let id=0;id<8;id++){
  const f=weights(id)
  for(const k of mouths)assert.ok(f.names.includes(k),k)
  const hold=(from,args,seconds=3)=>{let most=0;for(let i=0;i<seconds*60;i++){f.update(from+i/60,...args);most=Math.max(most,mouths.reduce((a,k)=>a+f.get(k),0))};assert.ok(most<1.001,'somme '+most)}
  // Repos : bouche fermée et détendue (plus le sourire sculpté).
  hold(0,[0,0,0],6);assert.ok(f.get('Calme')>.9&&f.get('Smile')<.01)
  // Course soutenue : la bouche s'ouvre au souffle.
  let open=0;for(let i=0;i<360;i++){f.update(10+i/60,0,.73,.49);if(i>180)open=Math.max(open,f.get('Souffle'))}
  assert.ok(open>.8,'souffle '+open)
  // Frappe : lèvres pincées et sourcils bas.
  hold(20,[0,1,.6],1);assert.ok(f.get('Pince')>.6&&f.get('BrowDown')>.4)
  // Tacle, plongeon : grimace, yeux serrés.
  hold(30,[0,.6,0,false,false,0,1],1);assert.ok(f.get('Grimace')>.9&&f.get('Blink_L')>.25&&f.get('BrowDown')>.6)
  // La grimace retombe en moins d'une demi-seconde.
  hold(31,[0,0,0],1);assert.ok(f.get('Grimace')<.05)
 }
})

test('Battements réflexes • à l’effort brusque, à la joie et quand le souffle devient court',()=>{
 for(let id=0;id<8;id++){
  const f=weights(id)
  const shut=(from,args,seconds)=>{let n=0,down=false;for(let i=0;i<seconds*120;i++){f.update(from+i/120,...args);const c=f.get('Blink_L')>.9;if(c&&!down)n++;down=c};return n}
  shut(0,[0,0,0],1)
  assert.ok(shut(1,[0,.6,0,false,false,0,1],.4)>=1,'effort brusque')
  shut(2,[0,0,0],2)
  assert.ok(shut(4,[1,0,0],.6)>=1,'joie')
  // Course : au moins un battement pendant que la charge passe 0,6 (vers 1,7 s de course).
  shut(20,[0,0,0],20)
  assert.ok(shut(40,[0,.64,.43],2.8)>=1,'course')
 }
})

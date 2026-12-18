import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../scripts/skin-sample.mjs'
test('Nuque et visage partagent les 32 arêtes de la mâchoire après skinning sur 800 poses',()=>{
 let largest=0
 for(let id=0;id<8;id++){
  const r=sample(id),{loops,indices,point}=r.mesh('Skin')
  const jaw=loops.machoire
  assert.equal(jaw.length,32)
  for(const [j,index] of jaw.entries()){
   const next=jaw[(j+1)%32]
   let count=0
   for(let i=0;i<indices.length;i+=3){
    const triangle=indices.subarray(i,i+3)
    if(triangle.includes(index)&&triangle.includes(next))count++
   }
   assert.equal(count,2)
  }
  for(let k=0;k<100;k++){
   const yaw=-70+140*k/99
   r.head.setLocalEulerAngles(9*Math.sin(k*.2),yaw,3*Math.cos(k*.1))
   // La couche corps fait suivre la nuque et la colonne.
   r.update(1/60)
   for(let j=0;j<jaw.length;j++){
    const a=point(jaw[j]),b=point(loops.menton[j])
    largest=Math.max(largest,a.distance(b))
   }
  }
 }
 console.log('800 poses, 0 arête ouverte, longueur maximale des faces menton-mâchoire',largest)
 assert.ok(largest<.085)
})

import {hairGeometry,hairTargets,locks} from '../src/haircuts.ts'
import {squads,setSquads} from '../src/squads.ts'
test('Coupes • 44 implantations et dégagement des cols au balancement et en rotation',()=>{
 const shapes=new Set(),cuts=new Set()
 let minimum=1,poses=0
 for(const [team,club] of squads.entries())for(const away of [false,true]){
  const opponent=(team+1)%squads.length
  setSquads(away?opponent:team,away?team:opponent)
  for(const [slot,player] of club.players.entries()){
   const id=(away?[3,4,5,7]:[0,1,2,6])[slot],r=sample(id)
   const jersey=r.mesh(id===2||id===5?'Keeper':'Jersey')
   const pivot=r.hair.getLocalPosition()
   const m=hairGeometry(player,pivot),[a,b]=hairTargets(m,pivot)
   const pos=m.positions
   if(!away)shapes.add(pos.slice(0,120).join(','))
   cuts.add(player.hair)
   const weights=[0,0]
   r.hair.render={meshInstances:[{morphInstance:{setWeight(i,v){weights[i]=v}}}]}
   const shake=locks(r.hair,id)
   for(let k=0;k<60;k++){
    const t=k*Math.PI/30
    r.head.setLocalEulerAngles(15*Math.sin(t),68*Math.cos(t),8*Math.sin(2*t))
    shake(1/60,Math.sin(3*t),Math.cos(2*t));r.update(1/60)
    // La silhouette d’encre et le relèvement de 19,6 mm du gabarit le
    // plus grand sont inclus dans la marge d’exclusion verticale.
    const top=Math.max(...jersey.loops.col.map(i=>jersey.point(i).y))+.031
    const d=r.hair.getWorldTransform().data
    for(let i=0;i<pos.length;i+=3){
     const x=pos[i]+a[i]*weights[0]+b[i]*weights[1]
     const y=pos[i+1]+a[i+1]*weights[0]+b[i+1]*weights[1]
     const z=pos[i+2]+a[i+2]*weights[0]+b[i+2]*weights[1]
     const gap=x*d[1]+y*d[5]+z*d[9]+d[13]-top
     minimum=Math.min(minimum,gap)
    }
    poses++
   }
  }
 }
 console.log('Poses et dégagement vertical minimal en mètres',{poses,minimum})
 assert.equal(cuts.size,12)
 assert.equal(shapes.size,44)
 assert.ok(minimum>0)
})

import {GraphNode} from 'playcanvas'
import {orbite as patron} from '../scripts/orbit.mjs'
import {orbite} from '../src/encre/yeux.ts'
import {gaze,expression,regard} from '../src/expression.ts'
test('Paupières • mêmes nombres dans le modèle (scripts/orbit.mjs) et dans le shader (src/encre/yeux.ts)',()=>{
 assert.deepEqual(orbite,patron)
})

// Mesures faites dans le repère du monde, tête droite : y est la verticale du visage.
function regarder(r,skin,track,mood,degres,clock){
 const names=skin.morph.morph.targets.map(t=>t.name),sun=new GraphNode()
 const origin=r.head.getPosition(),tilt=degres/regard.gain*Math.PI/180
 const object={x:origin.x,y:origin.y+.15-3*Math.tan(tilt),z:origin.z+3}
 // Hors clignement : on avance l'horloge jusqu'à trouver les paupières ouvertes.
 for(let k=0;k<40;k++){
  clock+=.41
  mood(clock,0,0,0,false,false,track(clock,sun,object))
  if(skin.values[names.indexOf('Blink_L')]<.08)break
 }
 r.update()
 const out={clock,pitch:r.get('EyeL').getLocalEulerAngles().x}
 for(const s of ['L','R']){
  const at=name=>skin.loops[name+s].map(i=>skin.point(i))
  const iris=at('iris'),top=Math.max(...iris.map(p=>p.y)),bottom=Math.min(...iris.map(p=>p.y))
  const x=iris.reduce((a,p)=>a+p.x,0)/iris.length
  // Hauteur du bord libre à l'aplomb du centre de l'iris.
  const rim=name=>{
   const row=at(name).sort((a,b)=>a.x-b.x),i=Math.max(1,row.findIndex(p=>p.x>=x))
   const a=row[i-1],b=row[i],k=(x-a.x)/(b.x-a.x)
   return a.y+(b.y-a.y)*k
  }
  const upper=rim('bordHaut'),lower=rim('bordBas')
  out[s]={centre:(top+bottom)/2,upper,lower,couvert:(top-upper)/(top-bottom),dessous:(lower-bottom)/(top-bottom),fente:upper-lower}
 }
 return out
}
test('Couverture de l’iris • la paupière supérieure mord sur l’iris et les deux paupières suivent le regard, de 8° vers le haut à 10° vers le bas',()=>{
 const bilan={repos:[1,0],course:[1,0],haut:[1,0],bas:[1,0],fente:[1,0],dessous:[1,-1]}
 const note=(k,v)=>{bilan[k][0]=Math.min(bilan[k][0],v);bilan[k][1]=Math.max(bilan[k][1],v)}
 for(let id=0;id<8;id++){
  const r=sample(id),skin=r.mesh('Skin')
  for(const s of ['L','R'])for(const k of ['iris','bordHaut','bordBas'])assert.equal(skin.loops[k+s].length,k==='iris'?24:25)
  const track=gaze(r.entity,r.head,id),mood=expression(skin.morph,id)
  let clock=3
  const vues={}
  for(const degres of [-8,-4,0,4,8,10]){
   const v=vues[degres]=regarder(r,skin,track,mood,degres,clock)
   clock=v.clock+2
   // Le générateur de saccades ajoute au plus 1,4° à la consigne.
   assert.ok(Math.abs(v.pitch-degres)<2.2,'regard '+degres+' → '+v.pitch)
   for(const s of ['L','R']){
    note('course',v[s].couvert);note('fente',v[s].fente);note('dessous',v[s].dessous)
    if(degres===0)note('repos',v[s].couvert)
   }
  }
  for(const s of ['L','R']){
   const a=vues[-8][s],b=vues[10][s],iris=b.centre-a.centre
   assert.ok(iris<-.015,'l’iris descend de '+iris)
   note('haut',(b.upper-a.upper)/iris);note('bas',(b.lower-a.lower)/iris)
  }
 }
 const f=v=>v.map(x=>+x.toFixed(3))
 console.log('Part du diamètre de l’iris couverte par la paupière supérieure • au repos',f(bilan.repos),'sur toute la course',f(bilan.course),
  '• par la paupière inférieure',f(bilan.dessous),'• suivi du bord supérieur',f(bilan.haut),'et inférieur',f(bilan.bas),'• fente en mètres',f(bilan.fente))
 // Au repos : 5 à 20 % du diamètre selon l'ouverture propre à chaque visage.
 assert.ok(bilan.repos[0]>.05&&bilan.repos[1]<.2)
 // Jamais de blanc au-dessus de l'iris, jamais plus du quart de l'iris couvert.
 assert.ok(bilan.course[0]>.02&&bilan.course[1]<.26)
 // Suivi : 0,75 en haut, 0,5 en bas (mesuré sur le maillage, bord galbé compris).
 assert.ok(bilan.haut[0]>.6&&bilan.haut[1]<.9)
 assert.ok(bilan.bas[0]>.35&&bilan.bas[1]<.65)
})

test('Cou • élargi sous la mâchoire, sans arête étirée sur 200 rotations par squelette',()=>{
 let etire=1,ecrase=1,poses=0
 const largeurs=[]
 for(let id=0;id<8;id++){
  const r=sample(id),m=r.mesh('Skin'),{loops}=m
  const rings=['cou0','cou1','cou2','cou3','cou4','menton','machoire']
  r.update(0)
  const demi=name=>Math.max(...loops[name].map(i=>Math.abs(m.point(i).x)))
  const w=rings.map(demi)
  if(!id)largeurs.push(...w)
  // Le cou garde 85 mm au moins jusqu'à la mâchoire et la rejoint sans marche de plus de 12 mm.
  if(process.env.PG_AVANT!=='1'){
   for(const v of w)assert.ok(v>.085,'demi-largeur '+v)
   for(let k=1;k<w.length;k++)assert.ok(Math.abs(w[k]-w[k-1])<.012,rings[k]+' '+w[k]+' après '+w[k-1])
  }
  // Arêtes montantes entre anneaux voisins de même résolution.
  const edges=[]
  for(let k=1;k<rings.length;k++){
   const a=loops[rings[k-1]],b=loops[rings[k]]
   if(a.length===b.length)for(let j=0;j<a.length;j++)edges.push([a[j],b[j]])
   const ring=loops[rings[k]]
   for(let j=0;j<ring.length;j++)edges.push([ring[j],ring[(j+1)%ring.length]])
  }
  const length=()=>edges.map(([a,b])=>m.point(a).distance(m.point(b)))
  const rest=length()
  for(let k=0;k<200;k++){
   const t=k/199
   r.body.setLocalEulerAngles(18*Math.sin(5*t),10*Math.sin(9*t),6*Math.cos(7*t))
   r.head.setLocalEulerAngles(20*Math.sin(11*t),70*Math.sin(2*Math.PI*t*1.5),10*Math.cos(13*t))
   r.update(1/60)
   for(const [i,v] of length().entries())if(rest[i]>.004){etire=Math.max(etire,v/rest[i]);ecrase=Math.min(ecrase,v/rest[i])}
   poses++
  }
 }
 console.log('Cou • demi-largeurs rendues au repos, de la base à la mâchoire',largeurs.map(v=>+v.toFixed(3)),'•',poses,'poses, arête la plus étirée ×'+etire.toFixed(2),'la plus écrasée ×'+ecrase.toFixed(2))
 assert.equal(poses,1600)
 // Mesuré : ×1,95 et ×0,49, avec un cou de 87 à 98 mm de demi-largeur. Avant (74 mm au plus
 // étroit, poids inégaux d'un anneau à l'autre) : ×2,09 et ×0,48.
 assert.ok(etire<2.1&&ecrase>.45)
})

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

import {Vec3} from 'playcanvas'
import {lisible} from '../src/expression.ts'
import {modele} from '../src/appearance.ts'
import {member} from '../src/squads.ts'
// Comme dans le jeu : le maillage de la peau porte le rendu, `gaze` y dépose
// le repère des orbites et recule les os des globes.
function vivant(id){
 const r=sample(id),skin=r.mesh('Skin'),node=r.entity.findByName('P'+id+'_Skin')
 const uniforms={}
 const morph={morph:skin.morph.morph,setWeight:skin.morph.setWeight,getWeight:i=>skin.values[i]}
 node.render={meshInstances:[{setParameter(name,data){uniforms[name]=data},morphInstance:morph}]}
 const names=morph.morph.targets.map(t=>t.name)
 return {r,skin,uniforms,names,track:gaze(r.entity,r.head,id),mood:expression(morph,id),key:k=>skin.values[names.indexOf(k)]}
}
test('Reflet • du côté de la lumière, sur l’iris et sous le bord de la paupière, pour huit soleils et trois caméras',()=>{
 let highest=-1,lowest=1,widest=0,margin=1
 for(let id=0;id<8;id++){
  // Maillage non modelé : sans rendu, `gaze` laisse les pivots à leur place de repos.
  const r=sample(id),skin=r.mesh('Skin'),track=gaze(r.entity,r.head,id),mood=expression(skin.morph,id)
  const origin=r.head.getPosition(),ball={x:origin.x,y:origin.y+.1,z:origin.z+4}
  let clock=5
  for(const azimuth of [0,45,90,135,180,225,270,315])for(const [cx,cy] of [[0,0],[2,3],[-3,6]]){
   const sun=new GraphNode()
   sun.setEulerAngles(48,azimuth,0)
   // Deux appels : le premier remet le lissage à zéro, le second pose le reflet.
   clock+=3
   for(let k=0;k<40;k++){
    clock+=.41
    mood(clock,0,0,0,false,false,track(clock,sun,ball))
    if(skin.values[skin.morph.morph.targets.findIndex(t=>t.name==='Blink_L')]<.08)break
   }
   const camera=new Vec3(origin.x+cx,origin.y+cy,origin.z+6)
   track.project(camera)
   r.update()
   // Côté de la lumière : demi-vecteur entre le soleil et la caméra, dans le repère de la tête (droite au repos).
   const half=sun.up.clone().add(camera.clone().sub(origin).normalize()).normalize()
   for(const s of ['L','R']){
    const eye=r.get('Eye'+s).getLocalEulerAngles(),light=r.get('Light'+s).getLocalEulerAngles()
    const yaw=light.y-eye.y,tilt=light.x-eye.x
    widest=Math.max(widest,Math.abs(yaw));highest=Math.max(highest,-tilt);lowest=Math.min(lowest,-tilt)
    if(Math.abs(half.x)>.2)assert.equal(Math.sign(yaw),Math.sign(half.x),'reflet du côté de la lumière')
    // Sommet du grand reflet (rayon 8,7 mm) sous le bord libre, à l'aplomb.
    const top=r.get('Light'+s).getWorldTransform().transformPoint(new Vec3(0,.0087,.076))
    const row=skin.loops['bordHaut'+s].map(i=>skin.point(i)).sort((a,b)=>a.x-b.x)
    const i=Math.max(1,row.findIndex(p=>p.x>=top.x)),a=row[i-1],b=row[i]
    const rim=a.y+(b.y-a.y)*(top.x-a.x)/(b.x-a.x)
    margin=Math.min(margin,rim-top.y)
   }
  }
 }
 console.log('Reflet • écart à l’axe de l’iris : lacet jusqu’à',widest.toFixed(1),'°, de',lowest.toFixed(1),'° (bas) à',highest.toFixed(1),'° (haut)')
 console.log('Reflet • marge minimale entre le sommet du grand reflet et le bord de la paupière',(margin*1000).toFixed(1),'mm')
 assert.ok(margin>.001)
 assert.ok(widest<=regard.refletLacet+.01&&widest>10&&highest<=regard.refletHaut+.01&&lowest>=-regard.refletBas-.01)
})

test('Lisibilité • en plongée et de loin les paupières s’écartent et le globe avance ; de face et de près rien ne bouge',()=>{
 setSquads(0,1)
 const fentes=[]
 for(let id=0;id<8;id++){
  const {r,skin,uniforms,track,mood,key}=vivant(id)
  const origin=r.head.getPosition(),ball={x:origin.x,y:origin.y+.15,z:origin.z+4},sun=new GraphNode()
  const rest=r.get('EyeL').getLocalPosition().clone()
  const pose=(camera,from)=>{
   let clock=from
   for(let k=0;k<90;k++){
    clock+=1/60
    mood(clock,0,0,0,false,false,track(clock,sun,ball))
    track.project(camera)
   }
   // Hors clignement : trois images de suite sans variation de la paupière.
   for(let k=0,calm=0,last=9;k<400&&calm<3;k++){
    clock+=1/60;mood(clock,0,0,0,false,false,track(clock,sun,ball));track.project(camera)
    calm=Math.abs(key('Blink_L')-last)<.004?calm+1:0;last=key('Blink_L')
   }
   return {blink:key('Blink_L'),z:r.get('EyeL').getLocalPosition().z,opening:uniforms.yeuxPli[0]+uniforms.yeuxPli[1],shade:uniforms.yeuxEtat[2]}
  }
  // De face, à 2 m : paupières au repos, globe reculé de 11 mm, ombre entière.
  const near=pose(new Vec3(origin.x,origin.y+.1,origin.z+2),10)
  const shift=modele(.082,.186,.19,member(id))[2]-.19
  assert.ok(near.blink>0&&near.blink<.1)
  assert.ok(Math.abs(near.z-(rest.z+shift-orbite.recul))<1e-5,'recul '+(near.z-rest.z))
  assert.ok(near.shade<.01)
  // Caméra de match : 30° de plongée, 15 m.
  const far=pose(new Vec3(origin.x,origin.y+7.5,origin.z+13),30)
  assert.ok(far.blink<-.45&&far.blink>=-.5,'ouverture '+far.blink)
  assert.ok(Math.abs(far.z-near.z-lisible.avance)<2e-4)
  assert.ok(far.shade>.85&&far.opening>near.opening*1.35)
  // Plongée de près (ralenti, célébration) : ouverture partielle, ombre à moitié.
  const close=pose(new Vec3(origin.x,origin.y+1.2,origin.z+2.1),50)
  assert.ok(close.blink<-.25&&close.blink>far.blink&&close.shade>.3&&close.shade<.5,JSON.stringify(close)+JSON.stringify(far))
  fentes.push([near.opening,close.opening,far.opening].map(v=>Math.round(v*1000)))
  // Les uniformes du shader décrivent l'orbite : centre à 82 mm de l'axe, échelle de la tête comprise.
  const o=uniforms.yeuxOL,x=uniforms.yeuxXL,y=uniforms.yeuxY
  const point=skin.point(skin.loops.bordHautL[12])
  const u=(point.x-o[0])*x[0]+(point.y-o[1])*x[1]+(point.z-o[2])*x[2],h=(point.x-o[0])*y[0]+(point.y-o[1])*y[1]+(point.z-o[2])*y[2]
  // Milieu du bord supérieur : u = 0, hauteur = ouverture courante + base (clignement négatif compris).
  // Le maillage du test n'est pas modelé alors que l'orbite l'est : on retire le déplacement du profil.
  const [mx,my]=modele(.082,.186,.19,member(id))
  const expected=orbite.base+uniforms.yeuxPli[0]-uniforms.yeuxEtat[0]*(.004+.001)-(my-.186)
  assert.ok(Math.abs(u+(mx-.082)/(orbite.demi*mx/.082))<.02,'u '+u)
  assert.ok(Math.abs(h-.0012-expected)<.0025,'bord '+h+' attendu '+expected)
 }
 console.log('Fente des paupières en millimètres (haut + bas, au milieu) • de face à 2 m, plongée à 2,4 m, caméra de match',JSON.stringify(fentes[0]),'…',JSON.stringify(fentes[3]))
})

test('Globes rigides • le pivot de l’œil suit le modelé des 44 profils',()=>{
 let largest=0
 for(const [team,club] of squads.entries()){
  setSquads(team,(team+1)%squads.length)
  for(const id of [0,1,2,6]){
   const {r,track}=vivant(id),rest=r.get('EyeR').getLocalPosition().clone()
   track.project(new Vec3(0,1.6,5))
   const [x,y,z]=modele(-.082,.186,.19,member(id)),now=r.get('EyeR').getLocalPosition()
   assert.ok(Math.abs(now.x-rest.x-(x+.082))<1e-6&&Math.abs(now.y-rest.y-(y-.186))<1e-6&&Math.abs(now.z-rest.z-(z-.19)+orbite.recul)<1e-6)
   assert.ok(r.get('LightR').getLocalPosition().distance(now)<1e-9)
   largest=Math.max(largest,Math.abs(y-.186))
  }
 }
 setSquads(0,1)
 console.log('Déplacement vertical maximal du pivot de l’œil sur les 44 profils',(largest*1000).toFixed(1),'mm')
 assert.ok(largest>.015)
})

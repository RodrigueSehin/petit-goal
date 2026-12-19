// Le volume est ajouté après le transfert des poids. Les deux lèvres d’un
// ourlet ont donc exactement les mêmes poids et les mêmes clés correctives.
const clamp=x=>Math.min(1,Math.max(0,x))
// Épaisseur de la doublure : 5 mm partout, plus un bourrelet près de chaque
// bord pour que la tranche se lise (13 mm à l'ourlet et au short, 10 mm au
// col, 9 mm aux manches où le bras est plus près). `LEVRE` est la largeur
// de la bande concernée, mesurée le long du tissu.
export const LEVRE=.03
export const BORD_ENCRE=.007
const epaisseur={Jersey:[.008,.005,.004],Keeper:[.008,.005,.003],Shorts:[.007,.007,.007]}
function bordure(vertices,outside,rim,normals){
 // Distance de chaque sommet au bord le plus proche, le long des arêtes.
 const near=new Map(),dist=new Map(),which=new Map()
 const link=(a,b)=>{(near.get(a)??near.set(a,new Set()).get(a)).add(b)}
 for(const f of outside)for(let i=0;i<3;i++){link(f[i],f[(i+1)%3]);link(f[(i+1)%3],f[i])}
 const queue=[]
 for(const [a] of rim.values()){dist.set(a,0);queue.push(a)}
 // Les bords se suivent : chaque composante reçoit le rang de son sommet le plus haut.
 const group=new Map(),next=new Map([...rim.values()])
 for(const start of next.keys()){
  if(group.has(start))continue
  const loop=[start]
  for(let i=next.get(start);i!==start&&i!==undefined;i=next.get(i))loop.push(i)
  const y=loop.reduce((s,i)=>s+vertices[i].p[1],0)/loop.length
  const x=loop.reduce((s,i)=>s+Math.abs(vertices[i].p[0]),0)/loop.length
  for(const i of loop)group.set(i,{y,x})
 }
 for(const [a] of rim.values())which.set(a,group.get(a))
 while(queue.length){
  queue.sort((a,b)=>dist.get(b)-dist.get(a))
  const a=queue.pop(),d=dist.get(a)
  if(d>LEVRE)continue
  for(const b of near.get(a)??[]){
   const p=vertices[a].p,q=vertices[b].p,e=d+Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
   if(e<(dist.get(b)??Infinity)){dist.set(b,e);which.set(b,which.get(a));queue.push(b)}
  }
 }
 // Direction qui prolonge le tissu au-delà de chaque sommet du bord : du
 // centre de ses voisins intérieurs vers lui, dans le plan du tissu.
 const beyond=new Map()
 for(const [a] of rim.values()){
  const p=vertices[a].p,n=normals[a],inner=[...near.get(a)].filter(b=>!group.has(b))
  if(!inner.length)continue
  const c=[0,1,2].map(k=>inner.reduce((s,b)=>s+vertices[b].p[k],0)/inner.length)
  const d=p.map((v,k)=>v-c[k]),along=d[0]*n[0]+d[1]*n[1]+d[2]*n[2]
  const t=d.map((v,k)=>v-along*n[k]),l=Math.hypot(...t)
  if(l>1e-6)beyond.set(a,t.map(v=>v/l))
 }
 return {dist,which,beyond}
}
export function solidify(pattern,part,normalsAt){
 const {vertices,triangles,shell,loops}=pattern
 const outside=triangles.slice(0,shell),marks=triangles.slice(shell)
 const normals=normalsAt(vertices.map(v=>v.p),triangles)
 const lining=[],rims=[],rim=new Map()
 const all=vertices.map((v,i)=>({...v,n:normals[i]}))
 const offset=(i,d,tag,c)=>{
  const v=vertices[i],n=normals[i]
  return all.push({...v,p:v.p.map((x,j)=>x+d*n[j]),n:n.map(x=>-x),tag,c:c??v.c})-1
 }
 for(const face of outside)for(let i=0;i<3;i++){
  const a=face[i],b=face[(i+1)%3]
  if(!rim.delete(b+'/'+a))rim.set(a+'/'+b,[a,b])
 }
 const {dist,which,beyond}=part==='Socks'?{dist:new Map(),which:new Map(),beyond:new Map()}:bordure(vertices,outside,rim,normals)
 const inside=new Map(),ink=new Map()
 for(const face of outside)for(const a of face){
  if(inside.has(a))continue
  const d=dist.get(a)??Infinity,near=clamp(1-d/LEVRE),g=which.get(a)
  // Ourlet du maillot (bas), col (haut, près de l'axe) ou manche ; le short
  // a la même lèvre partout.
  const kind=!g?0:g.y<1.05?0:g.x<.2?1:2
  const lip=(epaisseur[part]?.[kind]??0)*near*near*(3-2*near)
  // Doublure en deux tons : claire sur la bande du bord, sombre au fond.
  inside.set(a,offset(a,-.005-lip,d<LEVRE*.75?'bord':'lining',.34))
  const k=offset(a,part==='Socks'?.004:.0075,'ink')
  // Le trait d'encre dépasse de 7 mm chaque bord libre : col, revers, ourlet
  // et jambes du short sont cernés comme la silhouette, vus de face ou d'en haut.
  // Pas au revers de la manche : bras en arrière, ce rabat d'encre dépassait
  // du dessus de la manche en un angle droit et doublait le trait (planche
  // j0-course-manches).
  const t=kind===2&&part!=='Shorts'?null:beyond.get(a)
  if(t)all[k].p=all[k].p.map((x,j)=>x+BORD_ENCRE*t[j])
  ink.set(a,k)
 }
 if(part!=='Socks'){
  for(const [a,b] of rim.values()){
   rims.push([b,a,inside.get(a)],[b,inside.get(a),inside.get(b)])
  }
  for(const face of outside)lining.push(face.map(i=>inside.get(i)).reverse())
 }
 const contours=outside.filter(face=>part!=='Shorts'||face.some(i=>{
  const p=vertices[i].p
  return Math.abs(p[0])>.123||p[1]<.715
 })).map(face=>face.map(i=>ink.get(i)).reverse())
 return {all,loops,panels:[outside,lining,rims,marks,contours]}
}
const pigments=['main','trim','stripe','hem','collar','lining','ink','stroke','bord']
export function dye(v){
 const tag=pigments.indexOf(v.tag)
 if(tag<0)throw Error(v.tag)
 return [Math.round(255*clamp(v.c)),tag,v.row??0,255]
}
export function corrections(part,v){
 const [x,y,z]=v.p
 const ramp=clamp((1.18-y)/.23)
 const edge=clamp(1-Math.abs(y-1.215)/.09)
 const front=clamp(z/.112)
 const arm=/^(arm|long)/.test(v.zone??'')
 const chest=v.zone==='chest'
 // Creux du coude de la manche longue : quand l'avant-bras se replie, le
 // tissu bourre vers l'avant en trois plis au lieu de s'écraser dans le bras.
 const elbow=side=>{
  if(v.zone!=='long'+side)return [0,0,0]
  const bump=[0,0,0,.3,.8,1,.7,.2][v.row]??0,ahead=Math.max(0,Math.cos(v.a??0))**2
  return [0,.004*bump*ahead*Math.sin(2.4*v.row),(.01+.005*Math.cos(2.4*v.row))*bump*ahead]
 }
 if(part==='Jersey'||part==='Keeper')return {
  Overhead:chest?[Math.sign(x)*.009*edge,.052*ramp+.023*edge,-.008*edge*front]
   :arm?[0,.018*edge,Math.sign(z)*.008*edge]:[0,0,0],
  Lean:chest?[0,.01*ramp,.03*front*ramp]:[0,0,0],
  KickL:chest?[0,.125*ramp*front*clamp((x+.09)/.16),.018*ramp*front]:[0,0,0],
  KickR:chest?[0,.125*ramp*front*clamp((.09-x)/.16),.018*ramp*front]:[0,0,0],
  ...(part==='Keeper'?{ElbowL:elbow('L'),ElbowR:elbow('R')}:{})
 }
 if(part==='Shorts'){
  const leg=clamp((.858-y)/.225)
  const stretch=[.004*leg*Math.sign(x),.023*leg*clamp(-z/.1),-.009*leg*(1-front)]
  return {KickL:x>0?stretch:[0,0,0],KickR:x<0?stretch:[0,0,0]}
 }
 return {}
}

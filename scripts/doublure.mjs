// Le volume est ajouté après le transfert des poids. Les deux lèvres d’un
// ourlet ont donc exactement les mêmes poids et les mêmes clés correctives.
const clamp=x=>Math.min(1,Math.max(0,x))
export function solidify(pattern,part,normalsAt){
 const {vertices,triangles,shell,loops}=pattern
 const outside=triangles.slice(0,shell),marks=triangles.slice(shell)
 const normals=normalsAt(vertices.map(v=>v.p),triangles)
 const lining=[],rims=[],rim=new Map()
 const all=vertices.map((v,i)=>({...v,n:normals[i]}))
 const offset=(i,d,tag)=>{
  const v=vertices[i],n=normals[i]
  return all.push({...v,p:v.p.map((x,j)=>x+d*n[j]),n:n.map(x=>-x),tag})-1
 }
 const inside=new Map(),ink=new Map()
 for(const face of outside)for(let i=0;i<3;i++){
  const a=face[i],b=face[(i+1)%3]
  if(!inside.has(a))inside.set(a,offset(a,-.005,'lining'))
  if(!ink.has(a))ink.set(a,offset(a,part==='Socks'?.004:.0075,'ink'))
  if(!rim.delete(b+'/'+a))rim.set(a+'/'+b,[a,b])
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
const pigments=['main','trim','stripe','hem','collar','lining','ink','stroke']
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
 if(part==='Jersey'||part==='Keeper')return {
  Overhead:chest?[Math.sign(x)*.009*edge,.052*ramp+.023*edge,-.008*edge*front]
   :arm?[0,.018*edge,Math.sign(z)*.008*edge]:[0,0,0],
  Lean:chest?[0,.01*ramp,.03*front*ramp]:[0,0,0],
  KickL:chest?[0,.125*ramp*front*clamp((x+.09)/.16),.018*ramp*front]:[0,0,0],
  KickR:chest?[0,.125*ramp*front*clamp((.09-x)/.16),.018*ramp*front]:[0,0,0]
 }
 if(part==='Shorts'){
  const leg=clamp((.858-y)/.225)
  const stretch=[.004*leg*Math.sign(x),.023*leg*clamp(-z/.1),-.009*leg*(1-front)]
  return {KickL:x>0?stretch:[0,0,0],KickR:x<0?stretch:[0,0,0]}
 }
 return {}
}

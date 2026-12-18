// Arêtes contre triangles des surfaces extérieures, dans l’espace déformé.
// Les contacts tangents et les arêtes communes ne sont pas des traversées.
const grid=.06
function ray(p,q,a,b,c){
 const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z
 const u=b.x-a.x,v=b.y-a.y,w=b.z-a.z
 const d=c.x-a.x,e=c.y-a.y,f=c.z-a.z
 const l=y*f-z*e,m=z*d-x*f,n=x*e-y*d
 const det=u*l+v*m+w*n
 if(Math.abs(det)<1e-11)return false
 const i=p.x-a.x,j=p.y-a.y,k=p.z-a.z
 const alpha=(i*l+j*m+k*n)/det
 if(alpha<0||alpha>1)return false
 const g=j*w-k*v,h=k*u-i*w,o=i*v-j*u
 const beta=(x*g+y*h+z*o)/det
 if(beta<0||alpha+beta>1)return false
 const t=(d*g+e*h+f*o)/det
 return t>1e-5&&t<.99999
}
function hit(a,b,c,p,q,r){
 return ray(a,b,p,q,r)||ray(b,c,p,q,r)||ray(c,a,p,q,r)||ray(p,q,a,b,c)||ray(q,r,a,b,c)||ray(r,p,a,b,c)
}
function walk(mesh,n,visit){
 const indices=mesh.indices,points=[]
 const pt=i=>points[i]??=mesh.point(i)
 for(let i=0;i<n*3;i+=3){
  const a=pt(indices[i]),b=pt(indices[i+1]),c=pt(indices[i+2])
  const x0=Math.floor(Math.min(a.x,b.x,c.x)/grid),x1=Math.floor(Math.max(a.x,b.x,c.x)/grid)
  const y0=Math.floor(Math.min(a.y,b.y,c.y)/grid),y1=Math.floor(Math.max(a.y,b.y,c.y)/grid)
  const z0=Math.floor(Math.min(a.z,b.z,c.z)/grid),z1=Math.floor(Math.max(a.z,b.z,c.z)/grid)
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)
   visit(65536*x+256*y+z,i/3,a,b,c)
 }
}
export function crossings(first,n,second,m){
 const grid=new Map(),out=new Map()
 walk(first,n,(k,i,a,b,c)=>{
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push([i,a,b,c])
 })
 walk(second,m,(k,j,p,q,r)=>{
  const candidates=grid.get(k)
  if(candidates)for(const [i,a,b,c] of candidates)if(hit(a,b,c,p,q,r))out.set(i+'/'+j,{i,j,a,p})
 })
 return [...out.values()]
}

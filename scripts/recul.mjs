import * as pc from 'playcanvas'
import {STADIUMS} from '../src/stadiums.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {netDepth} from '../src/net.ts'
import {PITCH} from '../src/match.ts'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
// Coupe du volume libre dans la hauteur d'un joueur et sur toute la largeur du terrain.
// Les polygones du sol et les passants sont exclus, les grilles et les façades sont incluses.
export function survey(){
 const canvas={width:800,height:450},rows=[]
 const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
 try{
  for(const venue of STADIUMS){
   const town=buildTown(app,venue,false)
   for(const sign of [-1,1]){
    let gap=Infinity,side=Infinity,obstacle=''
    const {halfLength:X,halfWidth:Z,crossbar:h,goalHalfWidth:w}=PITCH
    for(const child of town.root.children){
     if(!['Quartier','Brise','Enseignes'].includes(child.name))continue
     const vertices=[]
     child.render.meshInstances[0].mesh.getPositions(vertices)
     const indices=[]
     child.render.meshInstances[0].mesh.getIndices(indices)
     for(let k=0;k<indices.length;k+=3){
      const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3
      if(Math.max(vertices[a+1],vertices[b+1],vertices[c+1])<.08||Math.min(vertices[a+1],vertices[b+1],vertices[c+1])>3.3)continue
      const lo=Math.min(vertices[a+2],vertices[b+2],vertices[c+2]),hi=Math.max(vertices[a+2],vertices[b+2],vertices[c+2])
      if(lo>Z+.001||hi< -Z-.001)continue
      let face=Infinity
      // Couper les arêtes sur les deux lignes latérales avant de mesurer les façades obliques.
      for(const [u,v] of [[a,b],[b,c],[c,a]]){
       const z=vertices[u+2],dz=vertices[v+2]-z
       if(Math.abs(z)<=Z+.001)face=Math.min(face,sign*vertices[u])
       for(const f of [-Z,Z]){
        const t=(f-z)/dz
        if(t>=0&&t<=1)face=Math.min(face,sign*(vertices[u]+t*(vertices[v]-vertices[u])))
       }
      }
      if(face>X&&face-X<gap){gap=face-X;obstacle=child.name}
     }
     for(let i=0;i<vertices.length;i+=3){
      const x=sign*vertices[i],y=vertices[i+1],z=vertices[i+2]
      if(y<.08||y>3.3)continue
      if(Math.abs(z)<=Z+.001&&x>X&&x-X<gap){gap=x-X;obstacle=child.name}
      if(Math.abs(x)<=X&&Math.abs(z)>Z)side=Math.min(side,Math.abs(z)-Z)
     }
    }
    // Le muret de Chez Mado vient du GLB construit dans neighborhood.py.
    if(venue.id==='biyem'){
     const curb=(sign<0?18.52:18.59)*1.5*1.043-X-.11
     if(curb<gap){gap=curb;obstacle='Muret de la boutique'}
    }
    const base=netDepth(w,0),top=netDepth(w,1)
    rows.push({stade:venue.id,but:sign<0?'ouest':'est',largeur:2*w,hauteur:h,haut:top,sol:base,ligneAuFond:base,obstacle,recul:gap,derriere:gap-base,cote:side})
   }
   town.destroy()
  }
 }finally{app.destroy()}
 return rows.map(row=>JSON.parse(JSON.stringify(row,(_,v)=>typeof v==='number'&&isFinite(v)?+v.toFixed(3):v)))
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const rows=survey()
 console.table(rows)
 writeFileSync('docs/recul-'+(process.argv[2]||'apres')+'.json',JSON.stringify(rows,null,2)+'\n')
}

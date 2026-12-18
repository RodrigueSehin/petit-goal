// Sculpture du globe, de la ligne d’implantation des cils et des paupières.
// Chaque cornée est centrée sur le pivot de rotation, dans le repère Head.
const {cos,sin,abs,sqrt,PI}=Math,tau=2*PI
const radius=.074
const ink=[4,2,7],white=[255,241,222],shadow=[173,155,191]
export const center=s=>[.082*s,.186,.115]
export function inset(x,y,z){
 if(z<.083||y<.12||y>.26)return 0
 const d=(abs(x)-.082)/.076,h=(y-.19)/.064
 return .047*Math.max(0,1-.9*d*d)*Math.max(0,1-h**4)
}
export function oldEyes(xyz,color,id){
 const eyes=new Set()
 for(let i=576;i<xyz.length/3;i++){
  if(Math.abs(Math.abs(xyz[3*i])-.023)>.00005||color[4*i]!==947||xyz[3*i+2]<.18||xyz[3*i+1]>.17)continue
  const end=i+([1,4,7].includes(id)?218:212)
  for(;i<end;i++)eyes.add(i)
 }
 if(eyes.size!==([1,4,7].includes(id)?436:424))throw Error('Position des orbites '+id+' '+eyes.size)
 return eyes
}
export function eyes(id,vertex,face,loops){
 const n=24,link=(a,b)=>{
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   face(a[i],b[i],b[j]);face(a[i],b[j],a[j])
  }
 }
 for(const [s,name] of [[1,'L'],[-1,'R']]){
  const origin=center(s),bone='Eye'+name,highlight='Light'+name,socket='Socket'+name
  const iris=[[.98,.41,.08],[.32,.73,.48],[.95,.29,.09],[.97,.57,.1],[.58,.35,.18],[.72,.55,.19],[.49,.45,.19],[.87,.34,.08]][id]
  const pigment=iris.map(c=>Math.round(252*c))
  // Le ménisque et les reflets suivent la pression de la paupière fermée.
  const point=(x,y,z,color,b,blink,normal=[0,0,1])=>{
    if(b===highlight||b===bone)blink=[0,0,-.009]
    return vertex(origin.map((v,i)=>v+[x,y,z][i]),normal,color,b==='Head'?socket:b,blink?'Blink_'+name:'',blink)
  }
  const globe=(x,y,d=0)=>sqrt(Math.max(.00001,(radius+d)**2-x*x-y*y))
  const ring=(angle,color)=>Array.from({length:n},(_,i)=>{
   const a=i*tau/n
   const p=[cos(a)*sin(angle),sin(a)*sin(angle),cos(angle)]
   return point(...p.map(v=>radius*v),typeof color==='function'?color(a):color,bone,null,p)
  })
  const pupil=ring(.208,ink)
  const plug=point(0,0,radius,ink,bone)
  for(let i=0;i<n;i++)face(plug,pupil[i],pupil[(i+1)%n])
  let last=pupil
  const irisColor=a=>pigment.map(v=>Math.round(v*(.61-.38*sin(a))))
  for(const [t,col] of [[.218,ink],[.238,irisColor],[.33,a=>sin(a)<-.1?pigment:irisColor(a)],[.354,ink],[.404,ink],
        [.418,white],[.56,white],[.7,white],[.85,white],[1,white],[1.24,shadow],[1.62,shadow],[2.02,shadow],[2.5,shadow],[PI-.002,shadow]]){
    const next=ring(t,col);link(last,next);last=next
    if(t===1.62)loops['equateur'+name]=next
  }
  // Deux reflets décalés, sur une calotte indépendante du mouvement de l’iris.
  for(const [cx,cy,r] of [[-.011,.011,.0087],[.012,-.016,.0035]]){
   const middle=point(cx,cy,globe(cx,cy,.0035),[255,255,255],highlight)
   const arc=Array.from({length:12},(_,i)=>{
    const a=i*tau/12,x=cx+r*cos(a),y=cy+r*sin(a)
    return point(x,y,globe(x,y,.0035),[255,255,255],highlight)
   })
   for(let i=0;i<12;i++)face(middle,arc[i],arc[(i+1)%12])
  }
  const fullness=[.97,1.11,1,.92,1.08,1.04,.95,1.1][id]
  // Les commissures prolongent les paupières jusqu’à la tempe.
  // La géométrie latérale empêche de voir la sclère hors de l’orbite.
  for(const side of [-1,1]){
    let last
    for(let j=0;j<=6;j++){
      const row=[]
      const x=side*(.062+.003*j)
      for(let k=-9;k<=9;k++){
        const y=.006*k
        const z=globe(x,y,.005)
        row.push(point(x,y,z,j===0&&abs(y-.009*side*s)<.008?ink:[214,0,0],'Head',null,[side*.62,y*.31/radius,.77]))
      }
      if(last)for(let j=0;j<18;j++){
        const a=side===1?last:row,b=side===1?row:last
        face(a[j],b[j],a[j+1]);face(a[j+1],b[j],b[j+1])
      }
      last=row
    }
  }
  for(const upper of [true,false]){
   const sign=upper?1:-1
   const row=(distance,shade,offset)=>{
    return Array.from({length:25},(_,i)=>{
     const u=i/12-1,d=Math.max(0,1-u*u),x=.063*u
     const baseline=.009*s*u-.004
     const opening=(upper?.038:.027)*Math.pow(d,upper?.72:.65)*fullness
     const rim=baseline+sign*opening
     const closed=baseline-.004*d+sign*distance-.001*sign
     const y=rim+sign*distance
     const z=globe(x,y,offset)
     const appear=distance<=.011
     const b=appear?closed:closed+sign*opening*Math.min(1,(distance-.011)/.033)
     const sink=Math.max(0,distance-.035)*.8
     const end=globe(x,b,offset)-sink
     const normal=[x*.43/radius,y*.29/radius,.94]
     return point(x,y,z-sink,shade,'Head',[0,b-y,end-z+sink],normal)
    })
   }
   const band=(a,b)=>{
     for(let j=0;j<24;j++){
       const low=upper?a:b,high=upper?b:a
       face(low[j],low[j+1],high[j]);face(high[j],low[j+1],high[j+1])
     }
   }
   if(upper)band(row(-.008,shadow,.0021),row(.001,shadow,.0021))
   const thick=upper?.009:.0038
   band(row(-.0012,ink,.0043),row(thick,ink,.0043))
   const skin=(v)=>[Math.round(255*v),0,0]
   let last=row(thick-.001,skin(upper?.62:.76),.0038)
   for(const d of [.015,.019,.023,.027,.032,.037,.041,.046,.061]){
    const next=row(d,skin(upper?.78:.99),.0038)
    band(last,next);last=next
   }
  }
 }
}

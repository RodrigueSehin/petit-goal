import * as pc from 'playcanvas'
import { Hinge } from './tailoring.ts'
import { channels, member, type Member } from './squads.ts'

export function hairSwing(id:number){
  switch(member(id).hair){
    case 'cornrows':case 'court':return 0
    case 'taper':case 'crête':return 1.25
    case 'locks':case 'tresses':case 'queue':return 6.45
    case 'chignon':case 'couettes':return 4.85
    default:return 3.34
  }
}
const tau=2*Math.PI
const {sin,cos}=Math
type Point=[number,number,number]
const vec=(p:Point)=>new pc.Vec3(...p)
const up=new pc.Vec3(0,1,0),side=new pc.Vec3(1,0,0)

// Une seule géométrie opaque par coiffure. Les mèches sont construites
// dans le repère de la tête puis transférées autour du pivot du GLB.
export function hairGeometry(m:Member,pivot:pc.Vec3){
  const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[]
  const tint=channels(m.dye).map(v=>Math.max(.004,Math.pow((v/255+.055)/1.055,2.4)))
  const seed=m.face.jaw*23
  const point=(p:pc.Vec3,n:pc.Vec3,t:number,gold=false)=>{
    // Implantation commune, proportions et raie individuelles.
    const rise=Math.max(0,p.y-.28)
    const bias=rise*.16*m.face.jaw
    const side=1+.065*m.face.skull
    positions.push(p.x*side+bias-pivot.x,p.y+rise*.122*m.face.cheeks-pivot.y,
      p.z*(1+.056*m.face.jaw)-pivot.z)
    normals.push(n.x,n.y,n.z)
    if(gold)colors.push(239,125,8,255)
    else colors.push(...tint.map(x=>Math.min(255,Math.round(255*x*t))),255)
  }
  function link(count:number){
    const j=positions.length/3-count
    for(let a=0;a<count;a++){
      const i=j+a,k=j+(a+1)%count
      indices.push(i-count,k-count,i,i,k-count,k)
    }
  }
  function puff([x,y,z]:Point,[w,h,d]:Point,segments:number,bands:number,fibre=0){
    for(let j=0;j<=bands;j++){
      const lat=-Math.PI/2+Math.PI*j/bands
      for(let k=0;k<segments;k++){
        const a=k*tau/segments
        const q=1+fibre*sin(a*7+seed+j)*cos(a*5-j*2)*cos(lat)
        const n=new pc.Vec3(sin(a)*cos(lat),sin(lat),cos(a)*cos(lat))
        const p=new pc.Vec3(x+n.x*w*q,y+n.y*h*q,z+n.z*d*q)
        point(p,n,.86+.38*sin(lat)+.11*sin(a*3+lat*7)+fibre*1.8*cos(j*3+k*5))
      }
      if(j)link(segments)
    }
  }
  function lock(path:Point[],radii:number[],base:number,facets=5,braided=false,band=-1){
    let normal=new pc.Vec3()
    const axis=new pc.Vec3(),binormal=new pc.Vec3()
    for(let j=0;j<path.length;j++){
      const center=vec(path[j])
      axis.sub2(vec(path[Math.min(j+1,path.length-1)]),vec(path[Math.max(j-1,0)])).normalize()
      if(!j)normal.cross(axis,Math.abs(axis.y)<.87?up:side).normalize()
      binormal.cross(axis,normal).normalize()
      normal.cross(binormal,axis).normalize()
      for(let k=0;k<facets;k++){
        const a=k*tau/facets+(braided?.46*(j%2):0)
        const n=normal.clone().mulScalar(cos(a)).addScaled(binormal,sin(a))
        const p=center.clone().addScaled(n,radii[j])
        const shine=(braided?cos(2*a+3*j):cos(a))*.31+.33*n.y+.98
        point(p,n,base*shine,j===band||j===band+1&&band>0)
      }
      if(j)link(facets)
    }
  }
  const style=m.hair
  const tied=['queue','tresses','chignon','couettes'].includes(style)
  if(tied){
    const twin=style==='couettes'
    if(style==='chignon'||twin)for(const dir of twin?[-1,1]:[0]){
      const x=dir*.161,y=twin?.499:.599,z=twin?-.093:-.129
      const r=twin?.136:.178
      puff([x,y,z],[r,r*.91,r],13,7,.132)
      for(let k=0;k<17;k++){
        const a=tau*k/17+seed
        const dx=r*.85*sin(a),dz=r*.85*cos(a)
        const dy=.055*sin(k*3)
        puff([x+dx,y+dy,z+dz],[.047,.064,.051],6,4,.121)
        if(k%3===1)lock([[x+dx,y+.05,z+dz],[x+dx*1.25,y+.079,z+dz*1.22],[x+dx*1.39,y+.043,z+dz*1.32],[x+dx*1.24,y+.033,z+dz*1.26]],[.004,.011,.007,.0005],1.55,4)
      }
    }
    if(style==='queue'||style==='tresses'){
      const braid=style==='tresses',count=braid?14:11
      for(let k=0;k<count;k++){
        const a=tau*k/count,dx=.116*sin(a),dz=.07*cos(a)
        const t=.028*cos(a*3+seed)
        lock([[0,.45,-.14],[dx*.55,.51,-.192],[dx*.81,.524,-.241+dz*.45],
          [dx,.5,-.292+dz],[dx,.44,-.331+dz],[dx,.379,-.345+dz],
          [dx+t,.319,-.358+dz],[dx+t,.266+t,-.386+dz],[dx+.032,.209+t,-.405+dz]],
          braid?[.014,.018,.019,.02,.018,.017,.016,.012,.002]:[.021,.04,.044,.046,.044,.038,.03,.017,.001],
          1+.37*cos(k*4),6,braid,braid&&k%3===0?6:-1)
      }
    }
    for(const sign of [-1,1]){
      const x=.195*sign
      lock([[x*.74,.333,.151],[x,.3,.121],[x*1.08,.223,.102],[x*1.14,.18,.12],[x*1.22,.196,.13]],[.006,.019,.012,.008,.0007],1.5,5,true)
    }
  }else if(style==='cornrows'){
    for(let k=-5;k<=5;k++){
      const a=k*.242,dx=.227*sin(a),dy=cos(a)
      const path:Point[]=[],r=[]
      for(let j=0;j<17;j++){
        const b=.41+j*.193
        path.push([dx*(1-.21*Math.sin(b)),.247+.244*Math.sin(b)*dy,.242*Math.cos(b)*dy-.005])
        r.push((j===0||j===16?.008:.022)+.002*Math.cos(j*3))
      }
      lock(path,r,1.13,6,true)
    }
  }else if(style==='court'||style==='taper'){
    const taper=style==='taper'
    puff([0,.390,.003],[.187,taper?.135:.091,.191],28,9,.052)
    if(taper)for(let k=0;k<25;k++){
      const a=k*2.4+seed,r=.13*Math.sqrt(k/25),x=r*cos(a),z=.02+r*sin(a)
      const h=.576+.025*cos(7*a)-.34*r
      lock([[x-.05,.408,z],[x-.044,h-.069,z],[x-.012,h-.023,z+.009],
        [x+.033,h,z+.026],[x+.065,h-.016,z+.058],[x+.031,h-.024,z+.088]],
        [.029,.044,.046,.034,.017,.001],1.05+.25*cos(k*4),5)
    }
    for(let k=0;k<27;k++){
      const a=tau*k/27,x=.165*sin(a),z=.165*cos(a),y=.415+.013*cos(k*1.94)
      lock([[x*.92,y-.031,z*.9],[x*1.05,y+.009,z*1.05],[x*1.06,y+.022,z*1.06],[x*.93,y+.017,z*.96]],[.01,.014,.011,.001],.92+.6*sin(k*4),4)
    }
  }else if(style==='boucles'||style==='afro'){
    const full=style==='afro',r=full?.247:.215
    puff([0,.368,-.013],[r,.167,r],18,8,.077)
    for(let k=0;k<38;k++){
      const a=k*2.4+seed,l=.31+k*.044,x=r*cos(a)*sin(l),z=r*sin(a)*sin(l)
      const y=.368+.153*cos(l)+.023*sin(k*17.3)
      puff([x,y,z-.01],[.047,.053,.048],6,4,.145)
      if(k%2===0)lock([[x,y+.023,z],[x*1.15,y+.056,z*1.18],[x*1.26,y+.029,z*1.29],[x*1.12,y+.017,z*1.13]],[.002,.01,.007,.0005],1.35,4)
    }
  }else {
    const long=style==='locks',crest=style==='crête'
    for(let i=0;i<22;i++){
      const a=tau*i/22,dx=(crest?.09:.239)*sin(a),dz=.266*cos(a)
      const top=.532+.047*cos(a*5+seed),end=long?.278-.054*sin(a*3)+.067*Math.max(0,cos(a)):crest?top+.021:.364+.023*cos(a*5)
      const w=.031+.008*sin(a*7)
      lock([[0,.425,0],[dx*.47,top-.046,dz*.53],[dx*.78,top-.016,dz*.79],
        [dx,.75*top+.25*end,dz],[dx+.014,.55*top+.45*end,dz*1.06],
        [dx,.29*top+.71*end,dz*1.13],[dx-.019,end,dz*1.06]],
        [.012,w*1.4,w*1.29,w*1.12,w,w*.72,.003],1.02+.38*sin(i*5),6,true,long&&i%7===0?4:-1)
    }
  }
  return {positions,normals,indices,colors}
}
// Assouplir les pointes en fonction de leur distance à la racine.
// Les tresses longues restent derrière la nuque et au-dessus de l’épaule.
export function hairTargets(model:ReturnType<typeof hairGeometry>,pivot:pc.Vec3){
 const a=new Float32Array(model.positions.length),b=new Float32Array(a.length)
 for(let i=0;i<a.length;i+=3){
  const x=model.positions[i]+pivot.x,y=model.positions[i+1]+pivot.y,z=model.positions[i+2]+pivot.z
  const r=Math.hypot(x,z)
  const tip=Math.min(1,Math.max(0,(Math.max(r,y-.26)-.198)/.184))
  const drop=Math.min(.069*tip,Math.max(0,y-.112))
  a[i+1]=drop
  a[i+2]=Math.sign(z)*Math.min(.043*tip,Math.max(0,r-.19))
  b[i]=Math.min(.075*tip,Math.max(0,r-.196))
  b[i+1]=Math.min(.022*tip,Math.max(0,y-drop-.1))*Math.sign(x)
 }
 return [a,b]
}

export function changeHair(mi:pc.MeshInstance,id:number){
  const original=mi.mesh!,pivot=mi.node.getLocalPosition().clone()
  let current:Member|undefined
  return ()=>{
    const player=member(id)
    if(current===player)return
    current=player
    const last=mi.mesh
    const model=hairGeometry(player,pivot)
    const cut=new pc.Mesh(original.device)
    // Coque inversée de trois millimètres pour conserver le profil des mèches.
    const vertexCount=model.positions.length/3,count=model.indices.length
    for(let i=0;i<vertexCount;i++){
      for(let k=3*i;k<3*i+3;k++){
        model.positions.push(model.positions[k]+.0032*model.normals[k])
        model.normals.push(-model.normals[k])
      }
      model.colors.push(3,1,5,255)
    }
    for(let j=0;j<count;j+=3)
      model.indices.push(vertexCount+model.indices[j+2],vertexCount+model.indices[j+1],vertexCount+model.indices[j])
    cut.setPositions(model.positions);cut.setNormals(model.normals)
    cut.setColors32(model.colors);cut.setIndices(model.indices)
    cut.update(pc.PRIMITIVE_TRIANGLES)
    mi.morphInstance=null
    if(hairSwing(id)>0&&typeof document!=='undefined'){
      const targets=hairTargets(model,pivot).map((d,i)=>new pc.MorphTarget({name:i?'Sway':'Loft',deltaPositions:d}))
      cut.morph=new pc.Morph(targets,cut.device)
      mi.morphInstance=new pc.MorphInstance(cut.morph)
    }
    mi.mesh=cut
    if(last&&last!==original)last.destroy()
  }
}
export function locks(node:pc.Entity,id:number){
 const a=new Hinge(3.5,.44,8),b=new Hinge(3,.49,7)
 let acc=0
 return (dt:number,rise:number,swing:number)=>{
  const gain=hairSwing(id)
  if(dt>.12||!gain){a.clear();b.clear();acc=0}
  else acc+=dt
  while(acc+1e-9>=1/120){
   acc-=1/120
   a.solve(gain*rise);b.solve(gain*swing)
  }
  const morph=node.render?.meshInstances[0].morphInstance
  morph?.setWeight(0,a.angle/8)
  morph?.setWeight(1,b.angle/7)
  node.setLocalEulerAngles(a.angle*.53,b.angle*.33,b.angle*.52)
 }
}

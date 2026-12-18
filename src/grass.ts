import * as pc from 'playcanvas'
import { PITCH, type Pitch } from './match.ts'

export const PX=39

const {sin,cos,abs,min,max,sqrt,PI}=Math
const tau=2*PI
function random(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const sat=(n:number)=>max(0,min(n,1))

// Densité commune à la peinture et aux touffes. Les passages vers les buts,
// les bancs et la boutique restent en terre. Les coins sont moins piétinés.
export function verge(x:number,z:number,pitch:Pitch=PITCH){
  const {halfLength:X,halfWidth:Z}=pitch
  const a=abs(x),b=abs(z)
  const side=max(a-X,b-Z)
  if(side< -2.4||side>4.4)return 0
  const corner=sat((a-X+4)*.35)*sat((b-Z+4)*.48)
  const trail=sat((3.8-b)*.56)*sat((a-X+3)*.36)
  const access=sat((3.2-abs(x+.6))*.56)*sat(b-Z+.5)
  const irregular=.28*sin(x*1.36+z*1.8)+.16*cos(3.26*x-3*z)+.11*sin(x*6.2+z*7.7)+.18*cos(x*.86+z*.83)
  const edge=side+irregular+corner*1.5-.25
  return sat(.27+edge*.82)*sat(4.1-side)*sat(3.5-(b-Z))*(1-.98*trail)*(1-.91*access)
}

export function paintField(painter:(w:number,h:number)=>CanvasRenderingContext2D,pitch:Pitch=PITCH){
  const {halfLength:X,halfWidth:Z,spot,boxDepth,boxHalfWidth}=pitch
  const turf=X===PITCH.halfLength
  const c=painter(2560,1536), rand=random(981)
  // Peindre le passage terre / herbe à basse résolution, puis ajouter le grain.
  const base=painter(640,384), d=base.createImageData(640,384)
  for(let i=0;i<640*384;i++){
    const x=(i%640-320)*4/PX,z=((Math.floor(i/640))-192)*4/PX
    const edge=verge(x,z,pitch)
    // Usure devant les cages et sur le couloir central, du trèfle sur les ailes.
    const goals=sat(1-((abs(x)-X+1.3)/4.4)**2-(z/4.1)**2)
    const centre=sat(1-x*x/13-z*z/10)
    const patch=.059*sin(x*1.65+sin(z*3.6))+.045*cos(z*2.35+x*1.41)+.034*sin(x*5-z*4)
    const grass=turf?.95+patch-.94*goals-.44*centre-.11*sat(1-abs(z)/3):0
    const green=sat(max(edge,grass)+(rand()-.5)*min(.52,max(edge,grass)*2))
    const dry=sat(.3+.27*cos(x*.85-z*.66)+.18*sin(z*1.61)+rand()*.29)
    const dust=12*sat(1-abs(z)/5)+6*cos(z*2.17+x*.73)+rand()*18-9
    d.data[4*i]=(199+dust)*(1-green)+(51+dry*58)*green
    d.data[4*i+1]=(113+dust)*(1-green)+(131+dry*51)*green
    d.data[4*i+2]=(67+dust*.73)*(1-green)+(52+dry*16)*green
    d.data[4*i+3]=255
  }
  base.putImageData(d,0,0)
  c.drawImage(base.canvas,0,0,2560,1536)
  for(const n of [16,56,176,580,2048]){
    const canvas=painter(n,n*.75), data=canvas.createImageData(n,n*.75)
    for(let i=0;i<data.data.length;i+=4){
      const light=rand()
      data.data[i]=light>.5?255:67
      data.data[i+1]=light>.5?231:turf?80:38
      data.data[i+2]=light>.5?146:27
      data.data[i+3]=abs(light-.5)*(n===2048?132:55)
    }
    canvas.putImageData(data,0,0)
    c.drawImage(canvas.canvas,0,0,2560,1536)
  }
  c.translate(1280,768);c.scale(PX,PX)
  const oval=(x:number,z:number,a:number,b:number,r:number,color:string)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,z,a,b,r,0,tau);c.fill()
  }
  const haze=(x:number,z:number,r:number,color:string)=>{
    const g=c.createRadialGradient(x,z,0,x,z,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
  }
  // Surfaces de réparation usées et zones de pivot au milieu.
  for(const x of [1-X,X-1,-spot,spot,0]){
    haze(x,0,3.1,'#ffd1816b')
    for(let k=0;k<125;k++){
      const a=x+(rand()-rand())*3,b=(rand()-rand())*4
      oval(a,b,.15+rand()*.54,.025+rand()*.16,rand()-.5,k%3?'#ffd59017':'#a1523418')
    }
  }
  // Semelles en deux parties, bords d'appui et traces du ballon dans la poussière.
  for(let i=0;i<185;i++){
    const x=(rand()-.5)*(2*X+1),z=(rand()-.5)*(2*Z+1),a=rand()*tau
    c.save();c.translate(x,z);c.rotate(a)
    for(let j=0;j<4;j++){
      const u=j*(.5+rand()*.1),v=(j%2?1:-1)*.105
      oval(u-.015,v,.19,.065,.05,'#ffd1892c')
      oval(u+.064,v,.089,.055,.04,'#69332136')
      oval(u-.073,v,.052,.046,0,'#71352331')
      if(rand()<.36)oval(u-.14,v+.022,.205,.031,.15,'#903f2321')
    }
    if(i%3===0){
      c.lineWidth=.045;c.strokeStyle='#773e2a22'
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.44,-.05,.92,.02);c.stroke()
      oval(.92,.02,.15,.113,0,'#793a2731')
      oval(.94,.036,.12,.092,0,'#ffcd842f')
    }
    c.restore()
  }
  // Éclats minéraux, tiges couchées et portées courtes des touffes.
  const blades=['#37592eac','#c2bf59a6','#8b9b34ba','#5e892ebd','#dbbe6c70']
  for(let i=0;i<29500;i++){
    const x=(rand()-.5)*(2*X+8),z=(rand()-.5)*(2*Z+6)
    if(rand()<verge(x,z,pitch)){
      oval(x,z,.075+rand()*.13,.032+rand()*.05,.2,'#2e502774')
      c.strokeStyle=blades[i%5];c.lineWidth=.022;c.beginPath()
      for(let k=0;k<6;k++){
        c.moveTo(x,z);c.lineTo(x+rand()*.23-.09,z+rand()*.19-.095)
      }
      c.stroke()
    }else{
      const s=.008+rand()**5*.059
      oval(x,z,s*1.45,s*.63,rand()*PI,i%2?'#75342054':'#ffe4a355')
      if(s>.048)oval(x+.01,z-.013,s,.012,0,'#ffe7b458')
    }
  }
  if(turf){
    // Brins fins dans la peinture du sol. La zone de jeu reste libre.
    for(let i=0;i<52000;i++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      if(Math.hypot((abs(x)-X+1.3)/4.4,z/4.1)+rand()*.27<.98)continue
      const sweep=.043*sin(x*.91+cos(z*1.7))
      c.strokeStyle=i%3?'#234f353d':'#eaed874a';c.lineWidth=.018
      c.beginPath()
      for(let j=-1;j<=1;j++){
        const u=x+j*.035
        c.moveTo(u,z);c.lineTo(u+sweep+.025*j,z-.046-rand()*.064)
      }
      c.stroke()
    }
  }
  c.lineWidth=.092;c.strokeStyle='#fff0ccde'
  c.strokeRect(-X,-Z,X*2,Z*2); c.beginPath();c.moveTo(0,-Z);c.lineTo(0,Z);c.stroke()
  for (const [x,r] of [[0,2.9],[0,.1],[spot,.09],[-spot,.09]]){
    c.beginPath();c.arc(x,0,r,0,Math.PI*2);c.stroke()
  }
  for(const sign of [-1,1]){
    c.strokeRect(sign*X,-boxHalfWidth,-sign*boxDepth,2*boxHalfWidth)
    c.beginPath();c.arc(sign*(X-boxDepth),0,1.48,sign<0?-Math.PI/2:Math.PI/2,sign<0?Math.PI/2:Math.PI*1.5);c.stroke()
    for (const z of [-Z,Z]) {
      const a=Math.atan2(-z/Z,-sign)
      c.beginPath();c.arc(sign*X,z,.55,a-Math.PI/4,a+Math.PI/4);c.stroke()
    }
  }
  for(let i=0;i<12000;i++){
    c.fillStyle='#ba663f63';c.fillRect((rand()-.5)*(2*X+1),(rand()-.5)*(2*Z+1),rand()*.04,.02)
  }
  // Ombres plus larges sous les manguiers, trouées de lumière sur les bords.
  for(const [xx,zz,r] of [[-18,-9.4,4.5],[-8.2,-11,4],[18.7,-8.9,4.5],
    [-19,2,4.2],[-12,10.9,5.6],[6.8,11.4,4.5],[18.8,9,4.1]]){
    const x=xx*X/18,z=zz*Z/10
    haze(x,z,r*1.3,'#251c4264')
    for(let j=0;j<42;j++){
      const a=rand()*tau,d=sqrt(rand())*r*.88,u=x+cos(a)*d,v=z+sin(a)*d*.71
      haze(u,v,.48+rand()*.85,'#24213b4a')
      for(let i=0;i<23;i++){
        const angle=rand()*tau,l=rand()*.84
        oval(u+cos(angle)*l,v+sin(angle)*l*.73,.07+rand()*.26,.04+rand()*.086,
          angle*.38,rand()<.21?'#ffe39c33':'#24193724')
      }
    }
  }
  return c
}

// Quatre nappes déphasées. Les racines restent au sol, sans réenvoyer
// les sommets au GPU. Les deux rotations et l'échelle donnent x'=x+k*y.
export function breeze(outer:pc.Entity,inner:pc.Entity,k:number){
  const turn=Math.atan(k*.5)*90/PI
  const stretch=Math.hypot(1,k*.5)+k*.5
  outer.setLocalEulerAngles(0,0,45-turn)
  outer.setLocalScale(stretch,1/stretch,1)
  inner.setLocalEulerAngles(0,0,-45-turn)
}
export function makeGrass(app:pc.Application,pitch:Pitch=PITCH,parent:pc.Entity=app.root){
  const {halfLength:X,halfWidth:Z}=pitch
  const rand=random(661)
  const material=new pc.StandardMaterial()
  material.diffuse.set(1,1,1);material.diffuseVertexColor=true
  material.cull=pc.CULLFACE_NONE;material.gloss=.04;material.update()
  const patches=Array.from({length:4},()=>({
    p:[] as number[],n:[] as number[],colors:[] as number[],indices:[] as number[]
  }))
  const green=[0x819832,0x649039,0xa5ad39,0x60954b,0x95ae46,0xb79948]
  const flowers=[0xffd755,0xff845b,0xfff5be,0xf06356]
  const mobile=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0
  for(let i=0;i<(mobile?7550:12100);i++){
    const end=i%3===0
    const x=end?(X+.2+rand()*3.6)*(rand()<.5?-1:1):(rand()-.5)*(2*X+2)
    const z=end?(rand()-.5)*2*Z:(Z+.17+rand()*2.92)*(rand()<.5?-1:1)
    const density=verge(x,z,pitch)
    if(rand()>density*.69 || (z< -Z-1.68&&abs(x)<X+1.4))continue
    const {p,n,colors,indices}=patches[Math.floor(abs(x*.8+z*.43+rand()*.8))%4]
    const scale=sat((max(abs(x)-X,abs(z)-Z)-.12)*1.18)
    const h=(.052+scale*(.071+rand()**2*.178))*(.66+.41*density)
    const color=green[Math.floor(rand()*green.length)]
    const point=(u:number,y:number,v:number,rgb:number,b:number)=>{
      p.push(u,y,v);n.push(0,1,0)
      colors.push(min(255,(rgb>>16)*b),min(255,((rgb>>8)&255)*b),min(255,(rgb&255)*b),255)
    }
    const blade=(a:number,w:number,height:number,l:number)=>{
      const u=cos(a),v=sin(a),start=p.length/3
      const b=.83+rand()*.34
      for(const side of [-1,1])point(x+v*w*side,-.005,z-u*w*side,color,.43*b)
      // Un triangle suffit aux brins courts. Réserver le pli aux hautes herbes.
      if(height<(mobile?.165:.116)){
        point(x+u*l,height,z+v*l,color,1.26*b)
        indices.push(start,start+1,start+2)
        return
      }
      for(const side of [-1,1])point(x+u*l*.34+v*w*.65*side,height*.68,z+v*l*.34-u*w*.65*side,color,.93*b)
      point(x+u*l,height,z+v*l,color,1.36*b)
      indices.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4)
    }
    const a=rand()*tau
    for(let j=0;j<5;j++)blade(a+j*2.4,.011+rand()*.014,h*(.6+rand()*.58),h*(.23+rand()*.57))
    if(h<.178||rand()>.19)continue
    const flower=flowers[Math.floor(rand()*flowers.length)],top=h*1.33
    blade(0,.008,top,0)
    for(let j=0;j<5;j++){
      const u=.046*cos(a+j*tau/5),v=.046*sin(a+j*tau/5)
      const start=p.length/3
      point(x,top,z,0xffbe33,1)
      point(x+u-v*.53,top+.023,z+v+u*.53,flower,1)
      point(x+u+v*.53,top+.023,z+v-u*.53,flower,1)
      indices.push(start,start+1,start+2)
    }
  }
  // Brins courts sur les ailes, à ras des lignes. Les mêmes quatre
  // lots portent la pelouse et le pourtour sans appel de rendu en plus.
  if(X===PITCH.halfLength)for(let i=0;i<(mobile?7300:15500);i++){
    const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
    const wear=sat((Math.hypot((X-abs(x))*.95,z)-2.3)/2.2)*sat(Math.hypot(x,z)*.3)
    if(rand()>wear||abs(x)<.07||abs(z)>Z-.09||abs(x)>X-.09)continue
    const {p,n,colors,indices}=patches[i%4]
    const density=.76+.14*cos(x*2-z*.5)+.08*sin(z*2-x*.67)
    const shade=(.86+rand()*.31)*density
    for(let j=0;j<3;j++){
      const start=p.length/3,a=rand()*tau,h=(.045+rand()*.065)*density
      const dx=.027*cos(a),dz=.027*sin(a),u=x+(j-1)*.044,v=z+rand()*.09
      p.push(u-dx,-.001,v-dz,u+dx,-.001,v+dz,u+.032+dz*2,h,v-dx*2)
      n.push(0,1,0,0,1,0,0,1,0)
      colors.push(51*shade,98*shade,31*shade,255,58*shade,113*shade,41*shade,255,
        153*shade,196*shade,67*shade,255)
      indices.push(start,start+1,start+2)
    }
  }
  const wind=patches.map(({p,n,colors,indices},i)=>{
    const mesh=new pc.Mesh(app.graphicsDevice)
    mesh.setPositions(p);mesh.setNormals(n);mesh.setColors32(new Uint8Array(colors))
    mesh.setIndices(indices);mesh.update()
    const outer=new pc.Entity('Brise '+i),inner=new pc.Entity('Herbes et fleurs')
    parent.addChild(outer);outer.addChild(inner)
    inner.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material)],castShadows:false})
    return {outer,inner}
  })
  return (time:number)=>{
    wind.forEach(({outer,inner},i)=>breeze(outer,inner,.104*sin(time*1.76-i*1.57)+.045*sin(time*3.22+i*.83)))
  }
}

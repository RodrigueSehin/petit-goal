import {GraphNode,Vec3,Mat4} from 'playcanvas'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {stridePose} from '../src/stride.ts'
import {celebrate,celebrationVariants} from '../src/celebration.ts'
import {Match,CELEBRATION} from '../src/match.ts'

// Lire directement les pivots et la semelle du GLB distribué.
const source=readFileSync(new URL('../public/models/players.glb',import.meta.url))
const len=source.readUInt32LE(12)
const gltf=JSON.parse(source.toString('utf8',20,20+len))
function vertices(node) {
  const primitive=gltf.meshes[node.mesh].primitives[0]
  const data=gltf.accessors[primitive.attributes.POSITION]
  const buffer=gltf.bufferViews[data.bufferView]
  const start=28+len+buffer.byteOffset+(data.byteOffset||0)
  return Array.from({length:data.count},(_,i)=>{
    const k=start+i*(buffer.byteStride??12)
    return new Vec3(source.readFloatLE(k),source.readFloatLE(k+4),source.readFloatLE(k+8))
  })
}
function rig(id,full=false) {
  const objects={}
  const build=node=>{
    const obj=objects[node.name]=new GraphNode(node.name)
    if(node.translation) obj.setLocalPosition(...node.translation)
    if(node.scale) obj.setLocalScale(...node.scale)
    for(const child of node.children??[]) obj.addChild(build(gltf.nodes[child]))
    if(full&&node.mesh!==undefined)obj.points=vertices(node)
    else if(node.name.includes('_Shin')) obj.points=vertices(node).filter(p=>p.y<-.29)
    return obj
  }
  const root='P'+id, get=name=>objects[root+'_'+name]
  const entity=build(gltf.nodes.find(n=>n.name===root))
  const limbs=['L','R'].map(s=>({
    leg:get('Thigh'+s), shin:get('Shin'+s), upper:get('Arm'+s), lower:get('Forearm'+s),
    last:new Mat4(), contact:null
  }))
  return {entity,body:get('Body'),head:get('Head'),hair:get('Hair'),limbs,stride:id*2,run:0,mood(){},objects:Object.values(objects)}
}
function surface(limb) {
  const {shin,last,contact}=limb
  const m=shin.getWorldTransform()
  let lowest=Infinity,point
  const now=new Vec3()
  for(const v of shin.points){
    m.transformPoint(v,now)
    if(now.y<lowest){lowest=now.y;point=v}
  }
  const old=contact&&last.transformPoint(contact), next=contact&&m.transformPoint(contact)
  const slip=contact&&lowest<.0001&&next.y<.001?Math.hypot(old.x-next.x,old.z-next.z):0
  last.copy(m)
  limb.contact=lowest<.0001?point:null
  return {lowest,slip}
}
function sample(id,pace,owns=false,heading=0,hz=120) {
  const r=rig(id), dt=1/hz
  const p={id,x:0,z:0,vx:Math.sin(heading)*pace,vz:Math.cos(heading)*pace}
  r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
  let low=10,high=0,peakKnee=0,plant=0,slide=0,flight=0,jump=0,slipTotal=0
  let opposition=0,reach=0,lastX=0,lastY=0,lastZ=0
  for(let i=0;i<2*hz;i++) {
    p.x+=p.vx*dt;p.z+=p.vz*dt
    r.entity.setLocalPosition(p.x,0,p.z)
    stridePose(r,p,0,i*dt,dt,owns)
    let floor=Infinity
    for(const l of r.limbs){
      const {lowest,slip}=surface(l)
      const knee=l.shin.getPosition()
      floor=Math.min(floor,lowest)
      low=Math.min(low,lowest);high=Math.max(high,lowest)
      peakKnee=Math.max(peakKnee,knee.y)
      slide=Math.max(slide,slip)
      slipTotal+=slip
      if(lowest<.001)plant++
      if(l===r.limbs[0]){
        if(i>0)jump=Math.max(jump,Math.hypot(knee.x-lastX,knee.y-lastY,knee.z-lastZ))
        lastX=knee.x;lastY=knee.y;lastZ=knee.z
      }
    }
    flight=Math.max(flight,floor)
    const [left,right]=r.limbs
    const along=v=>v.x*Math.sin(heading)+v.z*Math.cos(heading)
    const hand=limb=>along(limb.lower.getWorldTransform().transformPoint(new Vec3(0,-.263,.095)))
    const lead=along(left.shin.getPosition())-along(right.shin.getPosition())
    opposition+=lead*(hand(left)-hand(right))
    for (const l of r.limbs) {
      const toe=l.shin.getWorldTransform().transformPoint(new Vec3(0,-.437,.19))
      if(toe.y<.34)reach=Math.max(reach,along(toe)-along(p))
    }
  }
  return {opposition,reach,low,high,peakKnee,contact:plant/(4*hz),slide,slipTotal,flight,jump}
}
test('les six modèles gardent les deux pieds au sol pendant la respiration',()=>{
  for(let i=0;i<6;i++){
    const d=sample(i,0,i%2===1,i,60)
    assert.equal(d.contact,1)
    assert.ok(d.high<.0002 && d.low>-.0002)
    assert.ok(d.slide<.001)
  }
})
test('marche, course et sprint : appuis, envol et opposition des bras',()=>{
  for(const [id,pace] of [1.2,2.4,3.4,4.35,5.8,7.4].entries()){
    const d=sample(id,pace,false,id*1.76)
    assert.ok(d.low>-.0002 && d.high<.33,'semelle sur le terrain')
    assert.ok(d.opposition<-.5,'le bras avance en opposition au genou')
    assert.ok(d.contact>.19 && d.contact<.47,'alternance des appuis')
    assert.ok(d.flight<.10 && d.jump<.115,'envol et déplacement du genou bornés')
    assert.ok(d.slide<.005 && d.slipTotal<.03,'appui stable au sol')
    if(pace>4)assert.ok(d.peakKnee>.67 && d.high>.24,'montée du genou au sprint')
  }
})
test('la conduite raccourcit le geste au voisinage de la balle',()=>{
  for(const fps of [30,60,120]){
    const owns=sample(4,5.2,true,-1.2,fps)
    const free=sample(4,5.2,false,-1.2,fps)
    assert.ok(owns.reach>.35 && owns.reach<.46)
    assert.ok(free.reach-owns.reach>.07)
    assert.ok(owns.low>-.001 && owns.flight<.1)
  }
})
test('changements de direction, arrêts, téléportation et nouveau match',()=>{
  const r=rig(3), dt=1/60
  let p={id:3,x:0,z:0,vx:0,vz:0}
  for(let i=0;i<350;i++){
    const heading=i<90?0:Math.min((i-90)*.13,Math.PI)
    const pace=Math.min(5.8,Math.max(0,Math.min(i,190-i)*.4))
    p.vx=Math.sin(heading)*pace;p.vz=Math.cos(heading)*pace
    p.x+=dt*p.vx;p.z+=dt*p.vz
    if(i===137){p={...p,x:-11,z:3}}
    r.entity.setLocalPosition(p.x,0,p.z)
    r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
    const before={...p}
    stridePose(r,p,i>=90&&i<115?.5:0,i*dt,dt,i>105)
    assert.deepEqual(p,before)
    assert.equal(r.entity.getLocalPosition().x,p.x)
    assert.equal(r.entity.getLocalPosition().z,p.z)
    for(const limb of r.limbs){
      const {lowest}=surface(limb)
      assert.ok(lowest>-.001 && lowest<.35,'hauteur de semelle '+lowest)
      if(i>225)assert.ok(lowest<.0002)
    }
  }
})

test('sprint • retour du talon, projection du genou et coude opposé sur les six modèles',()=>{
  for(let id=0;id<6;id++){
    const r=rig(id),p={id,x:0,z:0,vx:0,vz:5.8},dt=1/120
    const peak=[0,0],lead=[0,0],back=[0,0]
    let previous=0,cycles=0
    for(let j=0;j<240;j++){
      p.z+=p.vz*dt
      r.entity.setLocalPosition(0,0,p.z)
      stridePose(r,p,0,j*dt,dt,false)
      if(r.stride<previous)cycles++
      previous=r.stride
      for(const [k,l] of r.limbs.entries()){
        const heel=l.shin.getWorldTransform().transformPoint(new Vec3(0,-.46,-.09))
        peak[k]=Math.max(peak[k],heel.y)
        lead[k]=Math.max(lead[k],l.shin.getPosition().z-p.z)
        back[k]=Math.max(back[k],p.z-l.lower.getPosition().z)
      }
    }
    assert.ok(cycles>=4&&cycles<=5)
    assert.ok(peak.every(v=>v>.58),'le talon remonte pendant la récupération')
    assert.ok(lead.every(v=>v>.375),'les deux genoux avancent')
    assert.ok(back.every(v=>v>.13),'les deux coudes passent derrière le bassin')
  }
})

test('virages alternés • la pointe passe au-dessus du sol pendant la poussée',()=>{
  for(const fps of [30,60,120]){
    const dt=1/fps,r=rig(0),p={id:0,x:0,z:0,vx:0,vz:0}
    for(let j=0;j<fps*6;j++){
      const t=j*dt,heading=Math.sin(t*5)*2.1,pace=5.8*(.64+.36*Math.cos(t*3))
      p.vx=Math.sin(heading)*pace;p.vz=Math.cos(heading)*pace
      p.x+=p.vx*dt;p.z+=p.vz*dt
      r.entity.setLocalPosition(p.x,0,p.z)
      r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
      stridePose(r,p,Math.cos(t*5)*.79,t,dt,j%138<68)
      for(const l of r.limbs)assert.ok(surface(l).lowest>-.001)
    }
  }
})

function studio() {
  const rigs=Array.from({length:6},(_,i)=>rig(i,true))
  const camera=new GraphNode(),shadows=rigs.map(()=>new GraphNode())
  // Hors navigateur, une racine active remplace celle de l'application.
  const stage=new class extends GraphNode {get enabled(){return true}}()
  for(const r of rigs)stage.addChild(r.entity)
  for(const shadow of shadows)stage.addChild(shadow)
  camera.camera={fov:0}
  const m=new Match({rule:'timed',difficulty:1,control:'team',seed:53})
  m.phase='goal'
  return {camera,shadows,rigs,m}
}

function screen(width,height,check){
  const w=globalThis.innerWidth,h=globalThis.innerHeight
  globalThis.innerWidth=width;globalThis.innerHeight=height
  try{check()}finally{
    if(w===undefined)delete globalThis.innerWidth
    else globalThis.innerWidth=w
    if(h===undefined)delete globalThis.innerHeight
    else globalThis.innerHeight=h
  }
}

test('célébrations • buts des deux côtés, cadrage et sol sur les six personnages',()=>{
  const {camera,shadows,rigs,m}=studio()
  const point=new Vec3(),view=new Vec3()
  for(const [w,h] of [[1600,900],[390,844]])screen(w,h,()=>{
    for(let id=0;id<6;id++){
      m.scorer=id<3?0:1
      m.players[id].x=m.scorer?-17:17
      const hero=rigs[id],before=JSON.stringify(m)
      for(const [kind,{time}] of celebrationVariants.entries()){
        assert.ok(time>.69&&time<CELEBRATION)
        for(const t of [time,...Array.from({length:19},(_,k)=>.69+k*(CELEBRATION-.69)/18)]){
          const cue=celebrate(m,rigs,shadows,camera,id,t,t,kind)
          if(kind!==0)assert.equal(cue.drop,0)
          for(let j=0;j<6;j++){
            assert.equal(rigs[j].entity.enabled,m.players[j].team===m.scorer)
            assert.equal(shadows[j].enabled,rigs[j].entity.enabled)
          }
          const inv=new Mat4().invert(camera.getWorldTransform())
          const f=.5/Math.tan(camera.camera.fov*Math.PI/360)
          let floor=Infinity,extent=0
          for(const n of hero.objects){
            if(!n.points)continue
            const matrix=n.getWorldTransform()
            // Semelles, jusqu’au dernier sommet. Échantillon du reste du corps.
            const skip=n.name.includes('_Shin')?1:23
            for(let k=0;k<n.points.length;k+=skip){
              matrix.transformPoint(n.points[k],point)
              inv.transformPoint(point,view)
              floor=Math.min(floor,point.y)
              extent=Math.max(extent,Math.abs(view.x*f*h/(w*view.z)),Math.abs(view.y*f/view.z))
            }
          }
          assert.ok(extent<.5,'cadrage '+[kind,id,w,t,extent])
          assert.ok(floor>-.005,'sol '+[kind,id,w,t,floor])
        }
      }
      assert.equal(JSON.stringify(m),before)
    }
  })
})

test('atelier • quatre plans indépendants du premier instant de lecture',()=>screen(1440,900,()=>{
  const {camera,shadows,rigs,m}=studio()
  m.scorer=0
  function capture(kind){
    const t=celebrationVariants[kind].time
    const cue=celebrate(m,rigs,shadows,camera,0,t,t,kind)
    const pose=rigs[0].objects.flatMap(n=>Array.from(n.getWorldTransform().data))
    assert.ok(pose.every(Number.isFinite))
    return {cue,pose}
  }
  const shots=celebrationVariants.map((_,i)=>capture(i))
  assert.equal(shots.length,4)
  assert.ok(shots[0].cue.drop>.95)
  assert.equal(new Set(shots.map(s=>s.pose.join(','))).size,shots.length)
  for(const i of [1,3,0,2])assert.deepEqual(capture(i),shots[i])
}))

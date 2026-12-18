import {GraphNode,Vec3,Mat4} from 'playcanvas'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {stridePose} from '../src/stride.ts'
import {celebrate,celebrationVariants,celebrationGrip} from '../src/celebration.ts'
import {strikePose} from '../src/strike.ts'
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
test('les huit modèles gardent les deux pieds au sol pendant la respiration',()=>{
  for(let i=0;i<8;i++){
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
test('conduite à 5,2 m/s • les deux chaussures effleurent la balle de la simulation à tour de rôle',()=>{
  for(const [id,hz] of [30,60,120,120,60,30,120,60].entries()){
    const r=rig(id)
    const m=new Match({difficulty:1,rule:'timed',control:'team',seed:5}),p=m.players[id],b=m.ball
    const a=id*1.8,sn=Math.sin(a),cs=Math.cos(a),v=5.2
    Object.assign(p,{x:-sn*8,z:-cs*8,vx:sn*v,vz:cs*v,fx:sn,fz:cs,dx:0,dz:0})
    Object.assign(b,{x:p.x+sn*.61,z:p.z+cs*.61})
    m.owner=id
    const dt=1/hz,center=new Vec3(),world=new Vec3(),steps=[0,0]
    let prev=0,nearest=2
    for(let i=0;i<3*hz;i++){
      // Isoler la loi de conduite à 120 Hz des décisions des autres joueurs.
      for(let j=0;j<120/hz;j++){
        p.x+=p.vx/120;p.z+=p.vz/120
        m.dribble()
      }
      r.entity.setLocalPosition(p.x,0,p.z)
      r.entity.setLocalEulerAngles(0,a*180/Math.PI,0)
      const before={...b}
      stridePose(r,p,0,i*dt,dt,true,undefined,b,m.dribblePhase)
      assert.deepEqual(b,before)
      center.set(b.x,Math.max(.2115,b.y),b.z)
      let hit=0
      for(const [k,l] of r.limbs.entries()){
        const matrix=l.shin.getWorldTransform()
        let distance=2
        for(const point of l.shin.points){
          distance=Math.min(distance,center.distance(matrix.transformPoint(point,world)))
        }
        nearest=Math.min(nearest,distance)
        if(distance<.235)hit=k+1
        const {lowest,slip}=surface(l)
        assert.ok(lowest>-.001&&slip<.007)
      }
      if(hit&&hit!==prev)steps[hit-1]++
      prev=hit
    }
    assert.ok(steps.every(count=>count>=5&&count<=7),'touches par pied '+steps)
    assert.ok(nearest>.198&&nearest<.222,'distance à la surface '+nearest)
  }
})

test('frappes des deux pieds • armé, appui, passage par la cible et reprise de la course',()=>{
  const dt=1/120
  for(let id=0;id<8;id++)for(const pace of [0,4.7])for(const special of [false,true]){
    const r=rig(id),p={id,x:0,z:0,vx:0,vz:pace}
    const foot=id===1||id===4?0:1
    let height=0,reach=0,closest=2
    for(let i=-60;i<=41;i++){
      p.z+=pace*dt
      r.entity.setLocalPosition(0,0,p.z)
      const b={x:0,y:.18,z:p.z+.62+Math.max(0,i)*dt*15,vx:0,vz:15}
      const kick=i<0?0:Math.max(0,.32-i*dt)
      const load=i<0?1+i/60:0
      stridePose(r,p,0,i*dt,dt,i<0,undefined,i<0?b:undefined,p.z*2.3)
      const before=r.limbs[foot].leg.getLocalRotation().clone(),ball={...b}
      strikePose(r,id,kick,load,special,pace/5,b,dt)
      if(id>=6)for(const n of r.objects)assert.ok(n.getWorldTransform().data.every(Number.isFinite),n.name)
      assert.deepEqual(b,ball)
      const heights=r.limbs.map(l=>surface(l).lowest)
      assert.ok(Math.min(...heights)>-.001,'semelles '+[id,pace,i,heights])
      if(i>=5&&i<=13)assert.ok(heights[1-foot]<.015,'appui du tir')
      const toe=r.limbs[foot].shin.getWorldTransform().transformPoint(new Vec3(0,-.407,.19))
      if(i===14&&special&&(id===1||id===7)){
        const axis=r.limbs[foot].shin.getWorldTransform().transformVector(Vec3.BACK)
        assert.ok((id===1?axis.x:-axis.x)>.22,'Banane et Vrille en miroir')
      }
      if(!pace&&i===-1)assert.ok(toe.z<p.z-.39)
      if(i>=2&&i<=7)closest=Math.min(closest,toe.distance(new Vec3(0,.14,p.z+.418)))
      if(i>6){
        height=Math.max(height,toe.y)
        reach=Math.max(reach,toe.z-p.z)
      }
      if(i>=39)assert.deepEqual(before,r.limbs[foot].leg.getLocalRotation())
    }
    assert.ok(closest<.07,'point d’impact '+[id,pace,closest])
    assert.ok(height>.36&&reach>.7,'prolongement du tir '+[id,pace,height,reach])
    if(special&&id===6)assert.ok(height<.43,'pied bas après la Rasante '+height)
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

test('sprint • retour du talon, projection du genou et coude opposé sur les huit modèles',()=>{
  for(let id=0;id<8;id++){
    const r=rig(id),p={id,x:0,z:0,vx:0,vz:5.8},dt=1/120
    const peak=[0,0],lead=[0,0],back=[0,0],hand=[0,0],extension=[0,0]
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
        const palm=l.lower.getWorldTransform().transformPoint(new Vec3(k?-.045:.045,-.271,.097))
        hand[k]=Math.max(hand[k],p.z-palm.z)
        extension[k]=Math.max(extension[k],p.z-l.shin.getPosition().z)
      }
    }
    assert.ok(cycles>=4&&cycles<=5)
    assert.ok(peak.every(v=>v>.58),'le talon remonte pendant la récupération')
    assert.ok(lead.every(v=>v>.375),'les deux genoux avancent')
    assert.ok(back.every(v=>v>.13),'les deux coudes passent derrière le bassin')
    assert.ok(hand.every(v=>v>.28),'les mains prolongent le recul du coude')
    assert.ok(extension.every(v=>v>.14),'la cuisse arrière se déplie en poussée')
  }
})

test('marche • épaules mobiles et coude détendu, main de part et d’autre du bassin',()=>{
  for(let id=0;id<8;id++){
    const r=rig(id),p={id,x:0,z:0,vx:0,vz:1.2}
    let back=0,front=0,shoulder=0
    for(let i=0;i<120;i++){
      p.z+=p.vz/60
      r.entity.setLocalPosition(0,0,p.z)
      stridePose(r,p,0,i/60,1/60,false)
      const {upper,lower}=r.limbs[0]
      const hand=lower.getWorldTransform().transformPoint(new Vec3(.045,-.271,.097))
      const flex=-lower.getLocalEulerAngles().x
      assert.ok(flex>14&&flex<36)
      back=Math.max(back,p.z-hand.z)
      front=Math.max(front,hand.z-p.z)
      shoulder=Math.max(shoulder,Math.abs(upper.getLocalPosition().z))
    }
    assert.ok(back>.09&&front>.34&&shoulder>.009)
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
  const rigs=Array.from({length:8},(_,i)=>rig(i,true))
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

test('célébrations • buts des deux côtés, cadrage et sol sur les huit personnages',()=>{
  const {camera,shadows,rigs,m}=studio()
  const point=new Vec3(),view=new Vec3()
  for(const [w,h] of [[1600,900],[390,844]])screen(w,h,()=>{
    for(let id=0;id<8;id++){
      m.scorer=m.players[id].team
      m.players[id].x=m.scorer?-17:17
      const hero=rigs[id],before=JSON.stringify(m)
      for(const [kind,{time}] of celebrationVariants.entries()){
        assert.ok(time>.69&&time<CELEBRATION)
        for(const t of [time,...Array.from({length:19},(_,k)=>.69+k*(CELEBRATION-.69)/18)]){
          const cue=celebrate(m,rigs,shadows,camera,id,t,t,kind)
          if(kind!==0)assert.equal(cue.drop,0)
          for(let j=0;j<8;j++){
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

test('changement de format • chaque partenaire a son couloir et son ombre, aucun joueur fantôme',()=>{
  const {camera,shadows,rigs}=studio()
  for(const rule of ['timed','mini','sunday','three']){
    const m=new Match({rule,difficulty:1,control:'team',seed:91})
    m.phase='goal'
    const large=rule==='timed'||rule==='sunday'
    for(const scorer of [0,1]){
      m.scorer=scorer
      const hero=large?6+scorer:scorer===0?2:5
      const mates=m.players.filter(p=>p.team===scorer).map(p=>p.id)
      assert.equal(mates.length,large?4:3)
      for(const [w,h] of [[1600,900],[390,844]])screen(w,h,()=>{
        for(const [kind] of celebrationVariants.entries())for(let i=0;i<30;i++){
          const t=.69+i*(CELEBRATION-.69)/29
          celebrate(m,rigs,shadows,camera,hero,t,t,kind)
          const inv=new Mat4().invert(camera.getWorldTransform())
          const f=.5/Math.tan(camera.camera.fov*Math.PI/360)
          for(const [k,r] of rigs.entries()){
            assert.equal(r.entity.enabled,mates.includes(k))
            assert.equal(shadows[k].enabled,r.entity.enabled)
            if(!r.entity.enabled)continue
            const a=r.entity.getPosition(),shadow=shadows[k].getPosition()
            assert.ok(Math.hypot(a.x-shadow.x,a.z-shadow.z)<.001)
            for(const other of mates)if(k<other){
              const b=rigs[other].entity.getPosition()
              assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.79,'couloirs '+[rule,kind,i,k,other])
            }
            if(kind===4){
              const eye=inv.transformPoint(r.head.getPosition())
              assert.ok(Math.abs(eye.x*f*h/(w*eye.z))<.47,'cadrage du groupe')
            }
          }
        }
      })
    }
  }
})

test('atelier • cinq plans indépendants du premier instant de lecture',()=>screen(1440,900,()=>{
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
  assert.equal(shots.length,5)
  assert.ok(shots[0].cue.drop>.95)
  assert.equal(new Set(shots.map(s=>s.pose.join(','))).size,shots.length)
  for(const i of [1,3,0,4,2])assert.deepEqual(capture(i),shots[i])
}))

test('En cadence • trois frappés synchronisés, mains ouvertes puis poing levé',()=>screen(1600,900,()=>{
  const {camera,shadows,rigs,m}=studio()
  for(const hero of [0,4,6,7]){
    m.scorer=m.players[hero].team
    const mates=m.players.filter(p=>p.team===m.scorer).map(p=>p.id)
    for(const beat of [2,4,6]){
      const t=.69+.342*beat
      celebrate(m,rigs,shadows,camera,hero,t,t,4)
      for(const id of mates){
        const palms=rigs[id].limbs.map(({lower},k)=>{
          assert.ok(celebrationGrip(4,t,k,id===hero)<.21)
          return lower.getWorldTransform().transformPoint(new Vec3(k?-.045:.045,-.271,.097))
        })
        assert.ok(palms[0].distance(palms[1])<.095)
      }
    }
    for(const arm of [0,1])assert.ok(celebrationGrip(4,3.45,arm,true)>.74)
  }
}))

test('les gestes de main restent dans la plage du morph Grip',()=>{
  for(const [i] of celebrationVariants.entries())for(let j=0;j<=180;j++){
    const t=.69+j/180*(CELEBRATION-.69)
    for(const hero of [true,false])for(const arm of [0,1]){
      const grip=celebrationGrip(i,t,arm,hero)
      assert.ok(grip>=0&&grip<=1)
    }
  }
})

import { courtyard, rally } from '../src/courtyard.ts'

test('Accueil • neuf touches de balle et une boucle sans saut dans la cour',()=>{
  const rigs=Array.from({length:8},(_,i)=>({...rig(i),grip(){}}))
  const objects=rigs.map(()=>new GraphNode()),ballShadow=new GraphNode()
  const ball=new GraphNode(),camera=new GraphNode()
  camera.camera={}
  const stage=new class extends GraphNode {get enabled(){return true}}()
  for(const r of rigs)stage.addChild(r.entity)
  for(const obj of [...objects,ballShadow])stage.addChild(obj)
  const frame=courtyard(rigs,objects,ball,camera,ballShadow)
  const ids=[0,1,3],contacts=new Set()
  const v=new Vec3()
  let time=0
  frame(0,16/9)
  for(const [i,r] of rigs.entries()){
    assert.equal(r.entity.enabled,ids.includes(i))
    assert.equal(objects[i].enabled,r.entity.enabled)
  }
  assert.equal(ballShadow.enabled,true)
  const first=ball.getPosition().clone()
  for(let i=0;i<9;i++){
    const {who,foot,duration}=rally(time+.000001)
    frame(time,16/9)
    const player=rigs[ids[who]]
    const footNode=player.limbs[foot].shin
    const gap=Math.min(...footNode.points.map(pt=>footNode.getWorldTransform().transformPoint(pt,v).distance(ball.getPosition())))-.2025
    contacts.add(who+'-'+foot)
    assert.ok(Math.abs(gap)<.01,'touche '+i+' • écart chaussure '+gap)
    const start=ball.getPosition().clone()
    frame(time+duration/2,390/844)
    const top=ball.getPosition().clone()
    time+=duration
    frame(time,16/9)
    assert.ok(Math.abs(top.y-(start.y+ball.getPosition().y)/2-9.81*duration**2/8)<.001)
    assert.ok(camera.camera.fov>0&&camera.camera.fov<100)
  }
  assert.equal(contacts.size,6)
  assert.ok(first.distance(ball.getPosition())<.0001)
})

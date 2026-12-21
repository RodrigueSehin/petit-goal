import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {Match} from '../src/match.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {matchShirts} from '../src/squads.ts'
import {audience,crowd,paletteWidth,peopleCount,poseFan,poseState,reaction} from '../src/supporters.ts'
import {makeCostume} from '../src/supporterMesh.ts'
import {buildStands} from '../src/stands.ts'
import {localPerson} from '../src/extras.ts'
const game=stadium=>new Match({seed:71,difficulty:1,control:'team',rule:'timed',stadium})
const pitch=paletteWidth*4
const visible=p=>[p.shape,p.hair,p.habit,p.female,p.glasses,p.print,p.jacket,...p.colors.slice(0,7)].join('/')
const skin=(d,p)=>d.subarray(p.id*pitch,p.id*pitch+16*12)
const palette=()=>new Float32Array(peopleCount*pitch)
test('Public • chaque lieu, deux formats, portraits, couleurs de club et voisins',()=>{
  const shirts=matchShirts().map(x=>parseInt(x.slice(1),16))
  let min=Infinity
  for(const {id} of STADIUMS)for(const small of [false,true]){
    const cast=audience(id,small)
    assert.deepEqual(cast,audience(id,small))
    const fans=cast.filter(p=>!p.child).sort((a,b)=>a.x-b.x),kids=cast.filter(p=>p.child)
    assert.equal(new Set(cast.slice(0,12).map(p=>p.model)).size,12)
    assert.equal(kids.length,6)
    assert.equal(new Set(kids.map(p=>p.hair)).size,6)
    assert.equal(new Set(fans.map(p=>p.shape)).size,6)
    assert.equal(new Set(fans.map(p=>p.female)).size,2)
    const variety=new Set(fans.map(visible)).size
    min=Math.min(min,variety)
    assert.ok(variety>=30,id)
    for(const [j,p] of fans.entries()){
      assert.equal(p.colors[6],shirts[Number(p.x>0)])
      assert.ok(p.z<-(small?12.1:14.1))
      for(const q of fans.slice(j+1,j+4)){
        assert.notEqual(p.model,q.model)
        assert.notEqual(visible(p),visible(q))
        assert.notEqual(p.phase,q.phase)
      }
    }
  }
  console.log('Combinaisons visuelles minimales par stade',min)
})
test('Public • Terrasse de la Riviera, tenues légères aux couleurs de la terrasse et coiffures d’Abidjan',()=>{
  const cast=audience('chezln',false)
  assert.ok(cast.every(p=>!p.jacket))
  assert.ok(cast.some(p=>p.hair==='headwrap'))
  assert.ok(cast.some(p=>p.hair==='braids'))
  const tops=new Set(cast.map(p=>p.colors[2]))
  for(const color of [0x16b7a9,0xe67833,0xffedc5,0x172b45,0xde9a36])assert.ok(tops.has(color))
})
test('Public • les trois géométries, bras et pieds articulés, sol des deux semelles',()=>{
  for(const {id} of STADIUMS){
    const seats=audience(id,false),data=palette()
    for(const p of [...seats.slice(0,12),...seats.slice(36)]){
      poseFan(data,p,poseState(),.8,.017,0,.18,0)
      let previous=Infinity
      for(const lod of [0,1,2]){
        const mesh=makeCostume(p,lod)
        assert.ok(mesh.triangles.length>0&&mesh.triangles.length<previous)
        previous=mesh.triangles.length
        assert.equal(mesh.xyz.length,mesh.normals.length)
        assert.ok(mesh.xyz.every(Number.isFinite)&&mesh.normals.every(Number.isFinite))
        const foot=[Infinity,Infinity],matrices=skin(data,p)
        for(let i=0;i<mesh.uv.length;i+=2){
          const joint=mesh.uv[i]
          if(joint!==11&&joint!==14)continue
          const v=i/2*3,k=joint*12+4,j=Number(joint===14)
          foot[j]=Math.min(foot[j],matrices[k]*mesh.xyz[v]+matrices[k+1]*mesh.xyz[v+1]+matrices[k+2]*mesh.xyz[v+2]+matrices[k+3])
        }
        for(const h of foot)assert.ok(Math.abs(h)<.002,id+' semelle '+h)
      }
    }
  }
})
test('Public • 60 s au repos, chaque tête bouge avant trois secondes et cligne des yeux',()=>{
  for(const {id} of STADIUMS){
    const data=palette()
    for(const p of audience(id,false).slice(0,36)){
      const s=poseState()
      let changed=0,last=0,blinks=0
      for(let frame=0;frame<=720;frame++){
        const prior=s.blink
        poseFan(data,p,s,frame/12,1/12,0,.18,0)
        const angle=skin(data,p)[12+2]
        if(Math.abs(angle-last)>.005){last=angle;changed=frame}
        assert.ok(frame-changed<=36,id+' place '+p.slot)
        if(s.blink>.15&&prior<=.15)blinks++
      }
      assert.ok(blinks>=5&&blinks<=15,String(blinks))
    }
  }
})
test('Public • six réactions à 60 Hz, deux camps, décalage individuel de 0,2 à 0,6 s',()=>{
  const data=palette()
  let low=1,high=0
  for(const {id} of STADIUMS){
    const fans=audience(id,false).slice(0,36)
    const plays=[['goal','score'],['save','save'],['kick','chance'],['boost','special'],['miss','miss'],['post','miss']]
    for(const [action,cue] of plays){
      const m=game(id)
      m.scorer=0
      if(action==='boost'){
        m.boostPlayer=2;m.owner=-1;m.receiver=0;m.events.push('pass','boost')
        assert.equal(reaction(m,false,9),undefined)
        m.events.length=0;m.owner=0
      }else m.events.push(action)
      const pulse=reaction(m,false,10)
      assert.equal(pulse.cue,cue)
      const starts=new Set()
      for(const p of fans){
        const s=poseState()
        let first=0
        for(let k=0;k<=39;k++){
          poseFan(data,p,s,10+k/60,1/60,0,.18,0,pulse)
          if(!first&&s.action>0)first=k/60
        }
        assert.ok(first>=.2&&first<=.6,cue+' '+first)
        starts.add(first)
        low=Math.min(first,low);high=Math.max(first,high)
        if(cue==='score'){
          poseFan(data,p,s,10+p.delay+.31,1/60,0,.18,0,pulse)
          assert.equal(s.jump>0,p.team===0)
        }
      }
      assert.ok(starts.size>=18)
    }
  }
  console.log('Réactions mesurées en secondes',low,high)
})
test('Ramasseurs • contact à deux mains, y compris pour la balle de rechange',()=>{
  const d=palette()
  for(const p of audience('douala',false).slice(36))for(const spare of [false,true]){
    for(const [phase,bend,raise] of [['pickup',1,0],['throw',.3,.47],['throw',0,1]]){
      const c={id:p.id-36,x:7,z:-13.35,fx:.6,fz:.8,phase,bend,raise,speed:0,stride:0}
      poseFan(d,p,poseState(),.3,.017,0,.18,0,undefined,c,spare)
      const bones=skin(d,p)
      const target=[c.x+.36*c.fx,phase==='pickup'?.18:spare?.82+.42*raise:.18+1.06*raise,c.z+.36*c.fz]
      for(const [i,index] of [3,7,11].entries()){
        const middle=(bones[5*12+index]+bones[8*12+index])/2
        assert.ok(Math.abs(middle-target[i])<.0001)
      }
    }
  }
})
test('Public • budget CPU 2 ms, palettes et lots instanciés, destruction du lieu',()=>{
  const canvas={id:'public',width:1080,height:720}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{
    const camera=new pc.Entity('Caméra terrain')
    app.root.addChild(camera)
    camera.addComponent('camera',{fov:42});camera.setPosition(0,3,7);camera.lookAt(0,1,-14)
    const parent=new pc.Entity('Lieu');app.root.addChild(parent)
    for(const [i,role] of ['vendor','wall','rider','driver','passer'].entries())
      localPerson(parent,{role,x:-4+i*2,y:0,z:-17,yaw:0})
    const m=game('london'),publicView=buildStands(app,parent,'london',false)
    const initial=JSON.stringify(m)
    const tick=i=>{publicView.update(i/60,false,m);publicView.display()}
    for(let i=0;i<120;i++)tick(i)
    const samples=[]
    for(let i=120;i<840;i++){
      const start=performance.now();tick(i);samples.push(performance.now()-start)
    }
    const mean=samples.reduce((a,b)=>a+b)/samples.length
    const p95=samples.sort((a,b)=>a-b)[Math.floor(samples.length*.95)]
    console.log('CPU Node, 720 images, moyenne et P95 en ms',mean,p95)
    assert.ok(mean<=2&&p95<=2)
    const lots=publicView.root.children.map(n=>n.render.meshInstances[0]).filter(m=>m.visible)
    assert.ok(lots.some(m=>m.instancingCount>1))
    assert.ok(publicView.data.every(Number.isFinite))
    assert.ok(crowd.slice(0,12).every(p=>p[1]>.96&&p[2]<-13))
    assert.equal(initial,JSON.stringify(m))
    parent.destroy()
    assert.equal(app.root.children.length,1)
  }finally{app.destroy()}
})

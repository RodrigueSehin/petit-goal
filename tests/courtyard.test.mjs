import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Vec3} from 'playcanvas'
import {joueur} from './fixtures/vivant.mjs'
import {courtyard} from '../src/courtyard.ts'
import {rally} from '../src/rally.ts'
import {HOME_STADIUM,stadiumById} from '../src/stadiums.ts'
import {planted,roulis} from '../src/sole.ts'

const ids=[0,1,3]
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

test('Cour • les échanges varient avec le tirage, jamais avec la fréquence de rendu',()=>{
  const run=rally(seeded(33)),skip=rally(seeded(33)),other=rally(seeded(2026))
  const touches=[],visits=[],tricks=ids.map(()=>new Set())
  let t=0
  for(let i=0;i<160;i++){
    const f=run(t),{from,to,duration}=f
    assert.ok(f.t<1e-6)
    if(from.who!==visits.at(-1))visits.push(from.who)
    tricks[from.who].add(from.kind)
    touches.push(from)
    if(from.kind==='around')assert.deepEqual(to,{...from,kind:'foot'})
    assert.deepEqual(run(t+.1),run(t+.1))
    t+=duration
  }
  assert.deepEqual(run(t),skip(t))
  assert.notDeepEqual(run(t),other(t))
  assert.notDeepEqual(touches.slice(0,9),touches.slice(9,18))
  for(let i=0;i+3<=visits.length;i+=3)assert.equal(new Set(visits.slice(i,i+3)).size,3)
  for(const kinds of tricks)assert.equal(kinds.size,4)
})

// motion.glb, couche corps et correction de semelle identiques au jeu.
function court(home=HOME_STADIUM){
  const rigs=Array.from({length:8},(_,i)=>joueur(i))
  const root=new class extends GraphNode{get enabled(){return true}}()
  const shadows=rigs.map(()=>new GraphNode()),ball=new GraphNode(),shade=new GraphNode(),camera=new GraphNode()
  camera.camera={}
  for(const node of [...rigs.map(r=>r.entity),...shadows,shade])root.addChild(node)
  const pose=courtyard(rigs,shadows,ball,camera,shade,home,seeded(33))
  const frame=(t,dt,aspect=16/9)=>{
    for(const r of rigs)r.debut()
    return pose(t,aspect,id=>{
      const r=rigs[id]
      r.contexte.horloge=t;r.contexte.coupure=!t
      r.finir(dt,false)
      for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,{vx:0,vz:0},dt,true,false,()=>0)
    })
  }
  return {frame,rigs,ball,shade,shadows,camera}
}

test('Accueil • la caméra, le trio et le ballon se décalent ensemble devant chaque enseigne',()=>{
  const ln=court(),mado=court(stadiumById('biyem'))
  for(const aspect of [16/9,390/844]){
    for(const [view,x] of [[ln,.65],[mado,9.9]]){
      view.frame(0,0,aspect)
      assert.ok(Math.abs(view.camera.getPosition().x-x)<.001)
    }
    assert.equal(ln.camera.camera.fov,mado.camera.camera.fov)
    for(const node of [view=>view.ball,...ids.map(i=>view=>view.rigs[i].entity)]){
      const dx=node(mado).getPosition().x-node(ln).getPosition().x
      assert.ok(Math.abs(dx-(9.9-.65))<.001)
    }
  }
})

test('Cour • le pied retrouve son appui sans décalage ni inversion du genou',()=>{
  for(const hz of [24,30,60]){
    const {frame,rigs}=court()
    const dt=1/hz
    for(let i=0;i<16*hz;i++){
      frame(i*dt,dt)
      for(const id of ids){
        const r=rigs[id]
        assert.ok(r.feet.some(l=>l.lock.locked),'au moins un appui')
        for(const [k,l] of r.feet.entries()){
          const ankle=l.foot.getPosition(),knee=l.shin.getPosition(),hip=r.limbs[k].leg.getPosition()
          assert.ok(!planted.has(l.shin)&&!roulis.has(l.shin))
          if(l.lock.locked){
            l.anchor??=ankle.clone()
            assert.ok(l.anchor.distance(ankle)<.001,'le pied doit retrouver sa place')
            assert.ok(Math.abs(l.lock.height)<.002)
          }
          if(ankle.y<.14){
            const cross=new Vec3().cross(knee.clone().sub(hip),ankle.clone().sub(knee))
            assert.ok(cross.dot(r.entity.right)>0,'genou plié à l’envers')
            if(l.previous?.y<.14)assert.ok(ankle.distance(l.previous)<1.25*dt,'décalage au sol')
          }
          assert.ok(Math.abs(ankle.distance(knee)-.391)<.002,'cheville détachée du tibia')
          l.previous=ankle.clone()
        }
      }
    }
  }
})

test('Cour • ballon au contact des chaussures, du front et des épaules du modèle livré',()=>{
  const {frame,rigs,ball,shade,shadows,camera}=court()
  const v=new Vec3(),contacts=new Set()
  let t=0
  for(let i=0;i<80;i++){
    const {from,to,duration}=frame(t,.2)
    const r=rigs[ids[from.who]],model=r.echantillon
    assert.ok(shade.enabled)
    for(const [k,actor] of rigs.entries()){
      assert.equal(actor.entity.enabled,ids.includes(k))
      assert.equal(shadows[k].enabled,actor.entity.enabled)
    }
    const mesh=model.mesh(from.kind==='head'?'Skin':from.kind==='shoulder'?'Jersey':'Surface')
    model.update()
    let gap=Infinity
    const start=ball.getPosition().clone()
    for(let j=0;j<mesh.points.length/3;j++)gap=Math.min(gap,mesh.point(j,v).distance(start)-.2025)
    assert.ok(Math.abs(gap)<.01,from.kind+' écart '+gap)
    if(from.kind==='foot')contacts.add(from.who+'-'+from.foot)
    if(from.kind==='around'){
      // Le pied passe à l'extérieur, au-dessus, puis à l'intérieur du ballon.
      for(const u of [.25,.5,.75]){
        frame(t+u*duration,.1)
        const foot=r.feet[from.foot].foot.getPosition()
        const delta=foot.clone().sub(ball.getPosition())
        if(u===.5)assert.ok(delta.y>.31)
        else assert.ok(delta.dot(r.entity.right)*(from.foot?-1:1)*(u<.5?1:-1)>.3)
      }
    }else if(from.kind==='foot'&&to.kind==='foot'){
      frame(t+duration/2,.1,390/844)
      assert.ok(Math.abs(ball.getPosition().y-start.y-9.81*duration**2/8)<.002)
      assert.ok(camera.camera.fov>0&&camera.camera.fov<100)
    }
    t+=duration
  }
  assert.equal(contacts.size,6)
})

test('Cour • la trajectoire dégage les visages et les tibias entre deux touches',()=>{
  const {frame,rigs,ball}=court(),v=new Vec3()
  const bodies=ids.map(id=>rigs[id].echantillon.mesh('Skin'))
  for(let i=0;i<30*25;i++){
    const {from,to}=frame(i/30,1/30)
    for(const who of new Set([from.who,to.who])){
      const mesh=bodies[who],r=rigs[ids[who]],center=ball.getPosition()
      r.echantillon.update()
      let min=Infinity
      for(let k=0;k<mesh.points.length/3;k++)min=Math.min(min,mesh.point(k,v).distance(center))
      assert.ok(min>.1925,'ballon dans le corps à '+i/30+' s')
    }
  }
})

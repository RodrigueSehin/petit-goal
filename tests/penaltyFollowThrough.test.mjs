import test from 'node:test'
import assert from 'node:assert/strict'
import {joueur} from './fixtures/vivant.mjs'
import {Match,side} from '../src/match.ts'
import {newSpot} from '../src/shootout/physics.ts'
import {plant} from '../src/shootout/direction.ts'

// Même squelette, couche corps et semelles que dans scene.ts. Le ralenti
// relit un instant du tir, même si le match connaît déjà le verdict.
function frame(r,m,tick,dt){
  const s=m.spot,dir=s.team?-1:1
  s.tick=s.strike+tick
  r.debut()
  r.entity.setLocalPosition(dir*(m.pitch.spot-.54),-.034,dir*.14)
  r.entity.setLocalEulerAngles(0,dir*90,0)
  r.body.setLocalEulerAngles(8,0,0)
  r.head.setLocalEulerAngles(-5,0,0)
  plant(r,m)
  r.contexte.horloge=tick/120
  r.contexte.coupure=dt===0
  r.finir(dt,false,{penalty:true,frappe:Math.sin(Math.PI*Math.min(1,tick/38.4))})
  for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,{vx:0,vz:0},dt||.2,false,false,()=>0)
}

test('Pénalty · réception du pied de frappe, équilibre et posture des huit tireurs après le verdict',()=>{
  for(let id=0;id<8;id++){
    const r=joueur(id),team=side(id)
    const m=new Match({rule:'timed',difficulty:id%3,control:'team',seed:33})
    for(const [type,result,u,v] of [['placed','save',1,.5],['power','miss',-1,1],['chip','goal',0,0]]){
      const s=m.spot=newSpot(team,id,team?2:5)
      s.strike=190
      s.committed=true
      s.cue=u
      s.shot={type,power:.65,u,v,delayAfterWhistle:1}
      const [shoot,anchor]=r.feet
      let support,landing,peak=0
      for(let tick=0;tick<=216;tick+=2){
        if(tick===(type==='chip'?106:32))s.result=result
        frame(r,m,tick,tick?1/60:0)
        support??=anchor.foot.getPosition().clone()
        assert.ok(anchor.lock.height<.003&&anchor.foot.getPosition().distance(support)<.01,'pied d’appui')
        peak=Math.max(peak,shoot.lock.height)
        if(tick<44)continue
        landing??=shoot.foot.getPosition().clone()
        assert.ok(shoot.lock.height<.003&&shoot.foot.getPosition().distance(landing)<.01,'réception stable')
        if(tick<78)continue
        const hip=r.body.getPosition()
        assert.ok(r.body.up.y>.998&&hip.y>.87,'buste redressé')
        assert.ok((support.x-hip.x)*(landing.x-hip.x)<0&&(support.z-hip.z)*(landing.z-hip.z)<0,'bassin entre les appuis')
      }
      assert.ok(peak>.2&&peak<.55,'la jambe accompagne le tir')
      assert.equal(r.wrists.every(hand=>hand.getPosition().y>1.5),result==='goal')
    }
  }
})

test('Pénalty · le ralenti rejoue la même frappe sans déplacer le joueur ni modifier le match',()=>{
  const m=new Match({rule:'timed',difficulty:1,control:'team',seed:23})
  const s=m.spot=newSpot(0,0,5),r=joueur(0)
  s.strike=160;s.cue=.65;s.committed=true
  const pose=()=>[r.entity,r.body,...r.limbs.map(l=>l.shin)].map(node=>node.getPosition().clone())
  frame(r,m,20,0)
  const reference=pose()
  s.result='save'
  frame(r,m,192,0)
  s.tick=s.strike+20
  const before=JSON.stringify(m)
  frame(r,m,20,0)
  assert.equal(JSON.stringify(m),before)
  pose().forEach((p,i)=>assert.ok(p.distance(reference[i])<.001))
})

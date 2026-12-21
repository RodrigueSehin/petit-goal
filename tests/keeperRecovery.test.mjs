import test from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {poseKeeper,penaltyClip} from '../src/keeperPose.ts'
import {paumeMonde} from '../src/corps/gardien.ts'
import {BALL_RADIUS} from '../src/shootout/physics.ts'
import {Cinema} from '../src/shootout/cinema.ts'
import {joueur} from './fixtures/vivant.mjs'

const idle={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
const dt=1/120
function tir(team,u,chip){
 const m=new Match({rule:'timed',control:'team',difficulty:1,duo:'versus',seed:52})
 m.penalty(team)
 const s=m.spot,shot=chip?{u:u*.72,v:.24,power:.38,type:'chip'}:{u:u*.64,v:.48,power:.6}
 function advance(i){
  const attack=i?idle:{...idle,shot}
  const defend=s.tick===s.strike-11?{...idle,dive:{u,v:0}}:idle
  m.update(dt,team?defend:attack,team?attack:defend)
 }
 return {m,s,advance}
}

test('Pénalty • deux appuis successifs sans patinage, mains libres ou ballon bloqué',()=>{
 for(const team of [0,1])for(const u of [-1,1])for(const chip of [false,true]){
  const {m,s,advance}=tir(team,u,chip)
  const r=joueur(s.keeper),k=m.players[s.keeper],held=new Vec3()
  r.corps.memoire.gardien.actif=true
  r.contexte.auto=true
  let previous,landing,swings=new Set(),frames=0
  for(let i=0;i<=305;i++){
   advance(i)
   if(!s.dive||s.tick<s.dive.tick)continue
   const t=penaltyClip(s).t
   r.debut()
   r.contexte.horloge=s.tick*dt
   poseKeeper(r,m,k,s.tick*dt,held)
   r.contexte.regard=s.contact?.kind==='catch'?held:m.ball
   r.finir(dt,false,{gardien:true,penalty:true})
   for(const f of r.feet)f.lock.place(f.shin,f.foot,f.toe,k,dt,false,false,()=>0)
   if(t<.78)continue
   const label='camp '+team+' côté '+u+' seconde '+t
   const hip=r.body.getPosition().clone()
   const knees=r.feet.map(f=>f.shin.getPosition().clone())
   const feet=r.feet.map(f=>f.foot.getPosition().clone())
   const palms=[0,1].map(j=>paumeMonde(r.corps,j))
   const support=r.feet.map(f=>f.lock.height<.003)
   assert.ok(support.some(Boolean),'aucun appui '+label)
   if(!landing)landing=hip
   if(previous){
    assert.ok(previous.hip.distance(hip)<.025,'saut du bassin '+label)
    for(const j of [0,1]){
     assert.ok(knees[j].y>.075&&knees[j].distance(previous.knees[j])<.05,'genou '+label)
     assert.ok(feet[j].distance(previous.feet[j])<.035,'cheville '+label)
     if(support[j]&&previous.support[j])assert.ok(feet[j].distance(previous.feet[j])<.006,'glissade '+label)
     if(!support[j])swings.add(j)
     assert.ok(palms[j].distance(previous.palms[j])<.08,'gant '+label)
    }
   }
   if(chip&&s.contact){
    assert.equal(s.contact.kind,'catch')
    assert.ok(held.distance(r.head.getPosition())>.30,'ballon dans le cou '+label)
    for(const palm of palms)assert.ok(Math.abs(palm.distance(held)-BALL_RADIUS)<.025,'prise '+label)
   }
   previous={hip,knees,feet,palms,support}
   frames++
  }
  assert.equal(s.contact.kind,chip?'catch':'parry')
  assert.ok(frames>115)
  assert.equal(swings.size,2)
  assert.ok(landing.y<.36&&previous.hip.y>.8&&previous.support.every(Boolean))
  assert.ok(Math.abs(previous.hip.z-landing.z)<.46,'retour glissé vers le centre')
 }
})

test('Pénalty • le gardien finit de se relever avant le ralenti de la parade',()=>{
 for(const chip of [false,true]){
  const {m,s,advance}=tir(0,1,chip)
  const cinema=new Cinema()
  let last=0,replay=0
  for(let i=0;i<600&&m.spot===s;i++){
   advance(i)
   const take=cinema.show(m,dt,false)
   if(take.replay)replay++
   else if(!replay&&s.contact)last=penaltyClip(take.match.spot).t
  }
  assert.equal(s.result,'save')
  assert.ok(last>=1.58,'relevé coupé à '+last+' s')
  assert.ok(replay>100)
 }
})

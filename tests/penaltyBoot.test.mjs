import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {rig} from '../scripts/rig-sample.mjs'
import {Match,side} from '../src/match.ts'
import {BALL_RADIUS,newSpot} from '../src/shootout/physics.ts'
import {plant} from '../src/shootout/direction.ts'

// Les points de la chaussure sont lus sur le modèle de référence players.glb.
// Échantillonner l'instant de frappe pour les deux sens de jeu et les trois
// finitions. Le tireur arrive encore de biais quand son pied atteint la balle.
test('Pénalty · huit tireurs, appui au sol et contact réel du soulier sur les neuf zones',()=>{
  let count=0,separation=0,support=0
  for(let id=0;id<8;id++){
    const r=rig(id)
    const team=side(id),sign=team?-1:1
    const m=new Match({rule:'timed',difficulty:id%3,control:'team',seed:33})
    const s=m.spot=newSpot(team,id,team?2:5)
    s.tick=s.strike=190
    s.committed=true
    const ball=new Vec3(sign*m.pitch.spot,BALL_RADIUS,0)
    for(const type of ['placed','power','chip'])for(const u of [-1,0,1])for(const v of [0,.5,1]){
      s.shot={u,v,type,power:.65,delayAfterWhistle:1}
      s.cue=u
      for(const breath of [-1,0,1]){
        const stance=.32+.14*breath
        const yaw=sign*90+7*u
        r.entity.setLocalPosition(sign*(m.pitch.spot-.54),-.105*stance,sign*.14)
        r.entity.setLocalEulerAngles(0,yaw,0)
        r.body.setLocalEulerAngles(5+9*stance,0,0)
        r.head.setLocalEulerAngles(0,0,0)
        plant(r,m)
        const [strike,anchor]=r.limbs.map(l=>l.shin)
        const hit=strike.getWorldTransform(),rest=anchor.getWorldTransform()
        const distance=Math.min(...strike.points.map(pt=>hit.transformPoint(pt).distance(ball)))
        const ground=Math.min(...anchor.points.map(pt=>rest.transformPoint(pt).y))
        separation=Math.max(separation,Math.abs(distance-BALL_RADIUS))
        support=Math.max(support,Math.abs(ground))
        count++
      }
    }
  }
  console.log('Contact des pénalties', {count,separation,support})
  assert.equal(count,648)
  assert.ok(separation<.015)
  assert.ok(support<.005)
})

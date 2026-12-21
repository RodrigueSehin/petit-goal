// Gardien de match, mêmes articulations et dernière passe sur les poignets
// que dans scene.ts. Le ballon d'affichage et celui du moteur sont distincts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {poseKeeper} from '../src/keeperPose.ts'
import {paumeMonde} from '../src/corps/gardien.ts'
import {BALL_RADIUS} from '../src/shootout/physics.ts'
import {joueur} from './fixtures/vivant.mjs'

const idle={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
for(const team of [0,1]){
  test('Pénalty • le ballon bloqué reste entre les gants, devant le maillot, camp '+team,()=>{
    const keeper=team?2:5,r=joueur(keeper),dt=1/120,dir=team?-1:1
    r.contexte.auto=true
    r.corps.memoire.gardien.actif=true
    for(const v of [.10,.32,.51,.60,.68]){
      const m=new Match({rule:'timed',difficulty:1,control:'team',duo:'versus',seed:802})
      m.penalty(team)
      const s=m.spot,held=new Vec3(),previous=new Vec3()
      const shot={u:0,v,power:.08,delayAfterWhistle:.61,type:'placed'}
      let frames=0,hip
      for(let i=0;i<300&&frames<144;i++){
        const attack=i===0?{...idle,shot}:idle
        const defend=s.tick===s.strike-11?{...idle,dive:{u:0,v:Math.round(2*v-1)}}:idle
        m.update(dt,team?defend:attack,team?attack:defend)
        if(s.strike<0||s.tick<s.strike)continue
        const k=m.players[keeper]
        r.debut()
        r.contexte.horloge=s.tick*dt
        r.contexte.coupure=s.tick===s.strike
        const before={...m.ball}
        assert.ok(poseKeeper(r,m,k,s.tick*dt,held))
        r.contexte.regard=s.contact?held:m.ball
        r.finir(dt,false,{gardien:true,penalty:true})
        assert.deepEqual(m.ball,before)
        if(hip)assert.ok(hip.distance(r.entity.getPosition())<.035,'saut du bassin sur une prise de face')
        hip=r.entity.getPosition().clone()
        if(!s.contact)continue
        assert.equal(s.contact.kind,'catch')
        const context='tir '+v+', image '+frames
        if(!frames)assert.ok(held.distance(new Vec3(m.ball.x,m.ball.y,m.ball.z))<.001,context)
        else assert.ok(previous.distance(held)<.042,'saut du ballon '+context)
        assert.ok(held.distance(r.head.getPosition())>.30,'ballon dans le cou '+context)
        assert.ok((r.entity.getPosition().x-held.x)*dir>.29,'ballon dans le maillot '+context)
        for(const hand of [0,1]){
          const gap=Math.abs(paumeMonde(r.corps,hand).distance(held)-BALL_RADIUS)
          assert.ok(gap<(frames<32?.05:.02),'écart gant '+hand+' de '+gap+' m, '+context)
        }
        previous.copy(held)
        frames++
      }
      assert.equal(frames,144)
    }
  })
}

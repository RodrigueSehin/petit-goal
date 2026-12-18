import test from 'node:test'
import assert from 'node:assert/strict'
import {survey} from '../scripts/recul.mjs'
import {Match} from '../src/match.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {limitX} from '../src/perimeter.ts'
import {netDepth,ballDepth,GoalNet} from '../src/net.ts'
test('20 coupes de stade • zone de dégagement, montants et côté',()=>{
 const cuts=survey()
 assert.equal(cuts.length,20)
 for(const c of cuts){
   assert.equal(c.largeur,5.8)
   assert.equal(c.hauteur,2.6)
   assert.ok(c.obstacle&&c.recul>=Math.max(2.5*c.hauteur,c.cote),c.stade)
   assert.ok(c.derriere>4.5)
 }
})
test('Formats et profondeur, frappes à 34 m/s sur les deux côtés',()=>{
 for(const {id:stadium} of STADIUMS)for(const [rule,w,h,x,z] of [['timed',2.9,2.6,21,12],['mini',.825,.85,18,10],['three',1.25,1.1,18,10]])for(const sign of [-1,1]){
   const m=new Match({rule,stadium,difficulty:1,control:'team',seed:123})
   assert.deepEqual([m.goalHalfWidth,m.crossbar,m.pitch.halfLength,m.pitch.halfWidth],[w,h,x,z])
   m.owner=-1;m.kickoffPending=false
   Object.assign(m.ball,{x:sign*(x-.06),vx:sign*34,z:.06,y:.33})
   m.freeBall()
   assert.equal(m.phase,'goal')
   const net=new GoalNet(sign)
   for(let i=1;i<=120;i++){
     const t=i/120,pulse=net.step(w,h,t,.33,.06,1/120,false)
     const depth=ballDepth(w,h,.33,t,pulse)
     assert.ok(x+depth+.18<limitX(stadium,x))
     assert.ok(depth+.18<=netDepth(w,.33/h)+pulse+.001)
   }
 }
})
test('Un tir londonien hors cadre revient ou donne une remise, jamais un but par derrière',()=>{
 for(const vx of [1,6,22,34])for(const side of [-1,1]){
   const m=new Match({rule:'timed',stadium:'london',difficulty:1,control:'team'})
   m.kickoffPending=false;m.owner=-1
   Object.assign(m.ball,{x:21.22*side,z:4,vx:vx*side,vz:-1,y:.18})
   let reach=0
   for(let i=0;i<900&&Math.abs(m.ball.x)>=21&&!m.restartKind;i++){m.freeBall();reach=Math.max(reach,Math.abs(m.ball.x))}
   if(vx>=22)assert.ok(reach>28)
   assert.equal(m.phase,'play')
   assert.ok(m.restartKind||Math.abs(m.ball.x)<21)
 }
})

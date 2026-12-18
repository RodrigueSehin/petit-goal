import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Match } from '../src/match.ts'
import { assessTackle,measureTackle } from '../src/foul.ts'
import { reference } from '../scripts/reference.mjs'
import { rig } from '../scripts/rig-sample.mjs'
import { Vec3 } from 'playcanvas'
import { duelPose } from '../src/duels.ts'
const init=()=>new Match({rule:'three',difficulty:2,control:'team',seed:4825})
const base={angle:0,first:'ball',blocked:false,late:0,slide:false,both:false,zone:'foot',speed:4.2,inside:false,clearChance:false}
const cases=[
 [{},false,0],
 [{angle:90},false,0],
 [{angle:90,slide:true,speed:5.4},false,0],
 [{slide:true,speed:6.3},true,0],
 [{first:'player'},true,0],
 [{first:'player',angle:90,speed:5.2},true,1],
 [{angle:180,blocked:true},true,0],
 [{angle:180,blocked:true,slide:true},true,1],
 [{late:.151},true,0],
 [{late:.16,slide:true,inside:true},true,1],
 [{late:.14},false,0],
 [{slide:true,zone:'ankle',speed:7},true,2],
 [{both:true,inside:true},true,2],
 [{first:'player',inside:true,clearChance:true},true,1],
 [{first:'player',inside:true,angle:180,blocked:true,clearChance:true},true,2]
]
for(const [n,[data,foul,card]] of cases.entries())test('décision du duel '+(n+1),()=>{
 const t=assessTackle({...base,...data})
 assert.deepEqual([t.foul,t.card,t.penalty],[foul,card,!!data.inside&&foul])
})
test('500 approches automatisées, avec mesures du chemin et du premier contact',()=>{
 const m=init(),[p,,,q]=m.players
 let back=0,punished=0,clean=0,whistled=0
 Object.assign(p,{x:0,z:0,vx:0,vz:0,fx:1,fz:0})
 Object.assign(m.ball,{x:.61,z:0,vx:0,vz:0})
 for(let i=0;i<500;i++){
   const a=((i*137.507)%360)*Math.PI/180,u=Math.cos(a),v=Math.sin(a),speed=2.2+i%37*.095
   Object.assign(q,{x:.83*u,z:.83*v,vx:-u*speed,vz:-v*speed,slide:i%8===0?1:0})
   const t=measureTackle(q,p,m.ball,i%2===0,0,false)
   if(t.angle>135&&t.blocked){back++;if(t.foul)punished++}
   if(t.angle<=135&&t.first==='ball'){clean++;if(t.foul)whistled++}
 }
 assert.ok(back>40&&punished/back>=.95)
 assert.ok(clean>150&&whistled/clean<.2)
})
test('deux jaunes, retour à deux minutes ou après un but encaissé',()=>{
 const m=init(),c={defender:3,card:1,reason:'Retard'}
 m.sanction({...c});assert.equal(m.yellow[3],1)
 m.sanction({...c});assert.equal(m.ban[3],120)
 assert.notEqual(m.nearest(1,m.players[3]),3)
 m.ban[3]=.012
 m.update(1/60,{x:1,z:0});assert.equal(m.excluded(3),false)
 m.sanction({...c,card:2});m.goal(0)
 assert.equal(m.ban[3],0)
})
test('reprise sur coup franc, la frappe est directe',()=>{
 const m=init()
 m.award({defender:3,card:0,attacker:0,x:8,z:1,penalty:false})
 assert.equal(m.restartKind,'freeKick')
 m.update(1/60,{shoot:true,x:1,z:0})
 assert.equal(m.restartKind,null)
 assert.ok(m.ball.vx>10)
})
test('la pointe rencontre la balle sur les poses de contact des deux côtés',()=>{
 let count=0
 for(let i=0;i<100;i++){
  const r=rig(i%8),sign=i%2?-1:1,slide=i%4<2
  const p={x:0,z:0,kick:.2,lunge:.11,slide:slide?.81:0,tackleFoot:sign}
  const target=new Vec3(sign*(.04+(i%11)*.019),.2115,.74+.38*i/99)
  duelPose(r,p,target)
  const shin=r.limbs[sign===1?0:1].shin
  const d=Math.min(...shin.points.map(v=>shin.getWorldTransform().transformPoint(v).distance(target)))
  if(d<.2115)count++
 }
 assert.ok(count>=90,'Contacts '+count+'/100')
})
test('Biyem-Assi, 24 matchs complets sans commande de tacle, mêmes scores et mêmes événements au même pas',()=>{
 const references=JSON.parse(readFileSync(new URL('fixtures/no-lunges-052.json',import.meta.url)))
 assert.equal(references.length,24)
 for(const item of references)assert.deepEqual(reference(item.seed,true),item)
})

test('500 décisions de tacle en matchs IA, trois niveaux alternés',()=>{
 let count=0,back=0,fouls=0,clean=0,wrong=0
 for(let seed=0;seed<160&&count<500;seed++){
   const m=new Match({rule:'timed',control:'team',difficulty:seed%3,seed})
   let last
   for(let frame=0;frame<21600&&m.phase!=='end'&&count<500;frame++){
     m.update(1/60,m.awaitingKickoff?{x:1,z:0}:undefined)
     const c=m.lastChallenge
     if(!c||c===last)continue
     last=c
     count++
     if(c.angle>135&&c.blocked){back++;if(c.foul)fouls++}
     if(c.angle<=135&&c.first==='ball'&&c.late<=.15&&!c.blocked){clean++;if(c.foul)wrong++}
   }
 }
 console.log('Dos bloqués sanctionnés',fouls,'/',back,'· bons tacles sifflés',wrong,'/',clean)
 assert.equal(count,500)
 assert.ok(back>0&&fouls/back>=.95&&clean>0&&wrong/clean<.2)
})

test('aucune divergence du solo avec tacles après ajout des terrains puis de J2',()=>{
 const afterReferee=JSON.parse(readFileSync(new URL('fixtures/biyem-060.json',import.meta.url)))
 assert.equal(afterReferee.length,24)
 for(const row of afterReferee)assert.deepEqual(reference(row.seed,false,true),row)
})

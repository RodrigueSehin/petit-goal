import test from 'node:test'
import assert from 'node:assert/strict'
import { DefencePractice, defenceNames } from '../src/defence.ts'
import { lessons } from '../src/training.ts'
import { Charge } from '../src/charge.ts'
import { touchLabels } from '../src/glyphs.ts'
import { device } from './fixtures/inputs.mjs'

const drill=(index,difficulty=1,source='keyboard')=>new DefencePractice(lessons.length+index,difficulty,source)
const rest={x:0,z:0,pass:false,shoot:false,shootHeld:false,sprint:false,swap:false}

test('Défense · les consignes attendent la première action et suivent le périphérique',()=>{
  assert.equal(defenceNames.length,3)
  for(let i=0;i<defenceNames.length;i++){
    const p=drill(i),m=p.match
    assert.equal(m.owner,3)
    assert.equal(m.active,0)
    const before=JSON.stringify([m.players,m.ball,m.playTick])
    for(let j=0;j<360;j++){
      p.update(1/60,{...rest,x:.1})
      assert.equal(p.observe(1/60),undefined)
    }
    assert.equal(JSON.stringify([m.players,m.ball,m.playTick]),before)
    assert.equal(p.result,'')
    assert.ok(p.hint().includes(['>J<','↑','>K<'][i]))
    p.device='touch'
    assert.ok(p.hint().includes([touchLabels.press,'Stick ↑',touchLabels.tackle][i]))
    p.device='xbox'
    assert.ok(p.hint().includes(['>A<','↑','>B<'][i]))
  }
})

// Utiliser le lecteur de commandes, puis laisser le moteur attribuer le ballon.
function play(index,level,hz,source){
  const p=drill(index,level,source),m=p.match,c=device(m),power=new Charge()
  const dt=1/hz,events=[]
  const pad=source==='xbox'||source==='ps'
  if(source==='ps')c.pad.id='DualSense'
  const x=index===2?1:0,z=index===1?-1:0
  if(pad){c.pad.axes[0]=x;c.pad.axes[1]=z}
  else if(source==='keyboard'&&index)c.key(index===1?'ArrowUp':'ArrowRight')
  let next,successAt
  try{
    for(let frame=0;frame<4*hz;frame++){
      if(index===0&&frame===0||index===2&&frame===Math.round(.55*hz)){
        if(index===2)assert.match(p.hint(),/Maintenant|Now/)
        if(pad)c.pad.buttons[index?1:0].pressed=true
        else if(source==='touch'){c.touch(index?'shoot':'pass');c.lift()}
        else c.key(index?'KeyK':'KeyJ')
      }
      const input=c.read(frame*1000/hz)
      // La fixture tactile fournit les boutons, sans géométrie du stick.
      if(source==='touch')Object.assign(input,{x,z})
      p.update(dt,input,power)
      events.push(...m.events)
      next=p.observe(dt)
      if(p.result)successAt??=frame
      if(next!==undefined){
        assert.ok(frame-successAt>=hz,'conserver le retour de la leçon')
        break
      }
    }
  }finally{c.end()}
  assert.equal(next,p.step+1,p.result)
  assert.ok(p.won)
  assert.equal(m.owner,0)
  assert.deepEqual(events,index===1?['pass','tackle']:['tackle'])
  assert.equal(m.meter[0],index===1?2:0)
  assert.equal(m.players[0].cooldown>0,index===2)
}

for(const source of ['keyboard','xbox','ps','touch']){
  test('Défense · pressing, interception et tacle · '+source,()=>{
    for(const level of [0,1,2])for(const hz of [30,60,144]){
      for(let i=0;i<defenceNames.length;i++)play(i,level,hz,source)
    }
  })
}

test('Défense · une simple course, une passe manquée et un tacle trop tôt relancent la même leçon',()=>{
  for(const [i,input] of [[0,{x:1}],[1,{z:1}],[2,{x:1}],[2,{shoot:true}]]){
    const p=drill(i)
    let next
    for(let frame=0;frame<360&&next===undefined;frame++){
      p.update(1/60,{...rest,...input,shoot:!!input.shoot&&!frame})
      next=p.observe(1/60)
    }
    assert.equal(next,p.step)
    assert.equal(p.won,false)
    assert.ok(p.result)
    assert.equal(p.hint(),p.result)
    if(i===1)assert.equal(p.match.owner,4)
  }
})

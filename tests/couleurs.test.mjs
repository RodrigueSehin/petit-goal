import test from 'node:test'
import assert from 'node:assert/strict'
import {squads,member,getSquads,setSquads,paintDraft} from '../src/squads.ts'
import {kitFor} from '../src/kits.ts'
import {contrast,deltaE} from '../src/contrast.ts'
test('CIEDE2000 • paire de référence Sharma, Wu et Dalal',()=>{
  assert.ok(Math.abs(deltaE([50,2.6772,-79.7751],[50,0,-82.7485])-2.0425)<.0001)
})
test('110 confrontations, 660 paires, gardiens inclus et vision simulée',()=>{
  let delta=Infinity,deut=Infinity,ratio=Infinity,count=0
  for(const a of squads)for(const b of squads){
    if(a===b)continue
    setSquads(a.id,b.id)
    const four=[0,3,2,5].map(i=>kitFor(i,i===2||i===5))
    assert.equal(four[0].shirt,a.primary)
    for(let i=0;i<8;i++)assert.equal(kitFor(i,i===2||i===5).number,member(i).number)
    four.forEach(({shirt},i)=>{
      for(const other of four.slice(i+1)){
        const v=contrast(shirt,other.shirt)
        assert.ok(v.delta>=30&&v.ratio>=1.5&&v.deut>=12,[a.name,b.name,shirt,other.shirt].join(' / '))
        delta=Math.min(v.delta,delta);ratio=Math.min(v.ratio,ratio);deut=Math.min(v.deut,deut);count++
      }
    })
  }
  assert.equal(count,660)
  console.log('Contrastes minimaux',{delta,ratio,deut,count})
})
test('Les tenues du brouillon ne modifient pas la rencontre',()=>{
  setSquads(0,1)
  paintDraft([4,9],()=>assert.deepEqual(getSquads(),[4,9]))
  assert.deepEqual(getSquads(),[0,1])
})

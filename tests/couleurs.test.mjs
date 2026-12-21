import test from 'node:test'
import assert from 'node:assert/strict'
import {squads,member,getSquads,setSquads,paintDraft} from '../src/squads.ts'
import {kitFor} from '../src/kits.ts'
import {personalize} from '../src/shirtPrint.ts'
import {lookBook} from '../src/wardrobe.ts'
import {contrast,deltaE} from '../src/contrast.ts'
test('CIEDE2000 • paire de référence Sharma, Wu et Dalal',()=>{
  assert.ok(Math.abs(deltaE([50,2.6772,-79.7751],[50,0,-82.7485])-2.0425)<.0001)
})
test('Toutes les confrontations, gardiens inclus et vision simulée',t=>{
  const before=getSquads()
  t.after(()=>setSquads(...before))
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
  assert.equal(count,squads.length*(squads.length-1)*6)
  console.log('Contrastes minimaux',{delta,ratio,deut,count})
})
test('Les tenues du brouillon ne modifient pas la rencontre',()=>{
  setSquads(0,1)
  paintDraft([4,9],()=>assert.deepEqual(getSquads(),[4,9]))
  assert.deepEqual(getSquads(),[0,1])
})

test('Tenues de quartier • chaque nuance se distingue des adversaires et des deux gardiens',()=>{
  for(const a of squads)for(const b of squads){
    if(a===b||!(a.key||b.key))continue
    paintDraft([a.id,b.id],()=>{
      const home=[0,1,2,6].map(i=>kitFor(i,false).shirt)
      const away=[3,4,5,7].map(i=>kitFor(i,false).shirt)
      const keepers=[kitFor(2,true).shirt,kitFor(5,true).shirt]
      const check=(x,y)=>{
        const v=contrast(x,y)
        assert.ok(v.delta>=30&&v.ratio>=1.5&&v.deut>=12,[a.name,b.name,x,y].join(' / '))
      }
      for(const x of home)for(const y of away)check(x,y)
      for(const x of [...home,...away])for(const y of keepers)check(x,y)
    })
  }
})

test('Tenues de quartier • coupes personnelles, sans dossard ni numéro sur le bas',()=>{
  const params={},mesh={setParameter:(key,value)=>{params[key]=value}}
  const casual=squads.filter(team=>team.key)
  assert.equal(casual.length,4)
  for(const team of casual)paintDraft([team.id,0],()=>{
    const ids=[0,1,2,6],kits=ids.map(i=>kitFor(i,false))
    assert.equal(new Set(kits.map(k=>k.shirt)).size,4)
    assert.equal(new Set(kits.map(k=>k.clothes.top)).size,4)
    assert.equal(new Set(kits.map(k=>k.clothes.bottom)).size,3)
    assert.ok(kits.some(k=>k.clothes.top==='tank'))
    assert.ok(kits.some(k=>k.clothes.bottom==='joggers'))
    for(const id of ids){
      assert.equal(kitFor(id,true).clothes.top,'plain')
      for(const keeper of [false,true])for(const short of [false,true]){
        personalize(mesh,id,keeper,short)
        assert.equal(params.pgId,0)
        assert.ok(Number.isFinite(params.pgMotif))
      }
    }
    assert.doesNotMatch(lookBook(team,0),/numéro|number/i)
  })
  for(const team of squads.filter(c=>!c.key))paintDraft([team.id,casual[0].id],()=>{
    for(const id of [0,1,2,6])for(const short of [false,true]){
      personalize(mesh,id,id===2,short)
      assert.equal(params.pgId,member(id).number)
      const kit=kitFor(id,id===2)
      assert.equal(kit.clothes,undefined)
      for(const key of ['shorts','socks','shirt','trim'])assert.match(kit[key],/^#[0-9a-f]{6}$/)
    }
    assert.match(lookBook(team,0),/numéro 10|number 10/i)
  })
})

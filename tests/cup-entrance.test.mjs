import test from 'node:test'
import assert from 'node:assert/strict'
import {sideOf} from '../src/squads.ts'
import {busPath,lineupAt,preludeFor,runningTime,shotAt,streetZ,walkers} from '../src/cup/entrance.ts'

test('Avant-match • ouverture et finale uniquement, avec un gros plan du trophée réservé à la finale',()=>{
  assert.deepEqual([undefined,0,1,2,3].map(preludeFor),[undefined,'opening',undefined,undefined,'final'])
  for(const stage of ['opening','final']){
    for(const still of [false,true]){
      let previous
      const shots=[]
      for(let i=0;i<runningTime(stage,still)*60;i++){
        const frame=shotAt(stage,i/60,still)
        if(frame.shot!==previous?.shot)shots.push(frame.shot)
        else if(still)assert.deepEqual(frame,previous)
        previous=frame
      }
      assert.deepEqual(shots,stage==='final'?['convoy','home','away','trophy','teams']:['convoy','home','away','teams'])
    }
    assert.ok(runningTime(stage,true)<runningTime(stage,false))
  }
})

for(const [mode,rule,size] of [['La Santé','timed',4],['Petit Poto','mini',3]]){
  test(mode+' • les deux autocars freinent séparément, chaque joueur emprunte la bonne porte',()=>{
    const arrived=new Set()
    for(let i=0;i<lineupAt*60;i++){
      const t=i/60
      const frame=shotAt('opening',t,false)
      assert.ok(busPath(t,1).x-busPath(t,0).x>10)
      for(const side of [0,1]){
        const coach=busPath(t,side)
        if(coach.open>0)assert.equal(coach.travel,8.4)
        for(let rank=0;rank<size;rank++){
          const player=walkers(frame,false,side,rank,rule)
          assert.equal(sideOf(player.id),side)
          if(!player.visible)continue
          assert.ok(coach.open>.9)
          if(player.door<.6)assert.ok(Math.abs(player.x-coach.x-3.2)<1e-5)
          if(player.z>streetZ+1.25){
            assert.equal(coach.open,1)
            arrived.add(player.id)
          }
        }
      }
    }
    assert.deepEqual([...arrived].sort(),Array.from({length:size*2},(_,i)=>i))
  })

  test(mode+' • les joueurs se rangent sans se croiser et laissent le podium libre',()=>{
    for(const stage of ['opening','final']){
      const end=runningTime(stage,false)
      for(let t=lineupAt;t<end;t+=1/30){
        const shot=shotAt(stage,t,false)
        const players=[]
        for(const side of [0,1])for(let rank=0;rank<size;rank++){
          const p=walkers(shot,stage==='final',side,rank,rule)
          assert.ok(p.visible&&Math.abs(p.x)>=1)
          assert.ok(players.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>.8))
          if(t>end-.25)assert.equal(p.speed,0)
          players.push(p)
        }
        assert.equal(new Set(players.map(p=>p.id)).size,size*2)
      }
    }
  })
}

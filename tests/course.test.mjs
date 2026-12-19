import test from 'node:test'
import assert from 'node:assert/strict'
import {course,chapters} from '../src/course.ts'
import {defenceNames} from '../src/defence.ts'
import {ComboPractice,drills,firstTeam,firstKeeper,freePlay,lessons} from '../src/training.ts'
import {getSquads,setSquads,squads} from '../src/squads.ts'

test('Le parcours passe des bases aux combos puis à la défense sans imposer le catalogue des clubs',()=>{
  const old=getSquads()
  try{
    for(const {id} of squads){
      const pair=[id,(id+1)%squads.length]
      const plan=course(id)
      let step=0
      for(const expected of plan.path){
        assert.equal(step,expected)
        assert.notEqual(step,freePlay)
        assert.ok(plan.caption(step).includes(plan.title(step)))
        if(step>=drills.length&&step<lessons.length){
          const p=new ComboPractice(step,1,'keyboard',pair)
          assert.equal(p.match.techniques[0].team,id)
          assert.deepEqual(getSquads(),pair)
          if(p.kind==='team')assert.match(p.hint(),/30 points/)
        }
        step=plan.next(step)
      }
      assert.equal(plan.next(freePlay-1),drills.length)
      assert.equal(plan.next(firstTeam-1),firstTeam+id)
      assert.equal(plan.next(firstTeam+id),lessons.length)
      assert.deepEqual(plan.path.slice(-defenceNames.length),chapters[2].steps)
      assert.equal(plan.path.length,15)
      assert.equal(step,freePlay)
      assert.equal(chapters[3].steps.length,squads.length)
      assert.equal(chapters[4].steps.length,squads.length)
      assert.equal(plan.next(firstKeeper+id),freePlay)
    }
  }finally{setSquads(...old)}
})

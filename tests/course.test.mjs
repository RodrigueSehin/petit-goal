import test from 'node:test'
import assert from 'node:assert/strict'
import {course,chapters} from '../src/course.ts'
import {defenceNames} from '../src/defence.ts'
import {ComboPractice,drills,firstTeam,firstKeeper,freePlay,lessons} from '../src/training.ts'
import {getSquads,setSquads,squads,techniqueSquads,techniqueClub} from '../src/squads.ts'

test('Les cinq clubs supplémentaires gardent leurs effectifs aux leçons d’attaque et de gardien',t=>{
  const old=getSquads()
  t.after(()=>setSquads(...old))
  for(const [home,away,style] of [[11,12,0],[12,11,1],[13,2,2],[14,4,4],[15,8,8]]){
    const plan=course(home)
    assert.equal(plan.example,firstTeam+style)
    const lesson=new ComboPractice(plan.example,1,'keyboard',[home,away])
    assert.equal(lesson.kind,'team')
    assert.equal(lesson.match.techniques[0].team,style)
    assert.deepEqual(getSquads(),[home,away])
    const keeper=new ComboPractice(firstKeeper+style,1,'keyboard',[home,away])
    assert.equal(keeper.match.techniques[2].player,squads[home].players[2].name)
    assert.deepEqual(getSquads(),[home,away])
  }
})

test('Le parcours passe des bases aux combos puis à la défense sans imposer le catalogue des clubs',()=>{
  const old=getSquads()
  try{
    for(const {id} of squads){
      const pair=[id,(id+1)%squads.length]
      const plan=course(id),style=techniqueClub(id)
      let step=0
      for(const expected of plan.path){
        assert.equal(step,expected)
        assert.notEqual(step,freePlay)
        assert.ok(plan.caption(step).includes(plan.title(step)))
        if(step>=drills.length&&step<lessons.length){
          const p=new ComboPractice(step,1,'keyboard',pair)
          assert.equal(p.match.techniques[0].team,style)
          assert.equal(p.match.techniques[0].club,id)
          assert.deepEqual(getSquads(),pair)
          if(p.kind==='team')assert.match(p.hint(),/30 points/)
        }
        step=plan.next(step)
      }
      assert.equal(plan.next(freePlay-1),drills.length)
      assert.equal(plan.next(firstTeam-1),firstTeam+style)
      assert.equal(plan.next(firstTeam+style),lessons.length)
      assert.deepEqual(plan.path.slice(-defenceNames.length),chapters[2].steps)
      assert.equal(plan.path.length,15)
      assert.equal(step,freePlay)
      assert.equal(chapters[3].steps.length,techniqueSquads.length)
      assert.equal(chapters[4].steps.length,techniqueSquads.length)
      assert.equal(plan.next(firstKeeper+style),freePlay)
    }
  }finally{setSquads(...old)}
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {workshop} from '../src/workshop.ts'

test('chaque plan local place le match dans la bonne phase, dont les deux poses de penalty',()=>{
  const shots=workshop()
  assert.equal(shots.length,19)
  for(const shot of shots){
    const m=shot.create()
    switch(shot.name){
      case 'Prise':case 'Parade':
        assert.ok(m.events.includes('save') && m.hasKeepers)
        if(shot.name==='Prise')assert.ok(m.catchPose===1&&m.keeperRelease>0)
        else assert.ok(m.catchPose===0&&m.keeperDive(2)>.6)
        break
      case 'Course':
        assert.ok(shot.runner)
        assert.equal(m.owner,0)
        break
      case 'Mini':
        assert.equal(m.goalHalfWidth,.825)
        assert.equal(m.hasKeepers,false)
        break
      case 'Jeu':
        assert.equal(m.owner,0)
        assert.ok(m.passPreview(0,0)>0)
        break
      case 'Péno':case 'Frappe':
        assert.ok(m.penaltyActive && m.keeper>=0 && m.shootout)
        assert.equal(shot.stepIn>0,shot.name==='Frappe')
        break
      case 'Touche':case 'Élan':case 'Lâcher':
        assert.equal(m.restartKind,'throw')
        assert.equal(m.throwWindup>0,shot.name!=='Touche')
        break
      default:
        assert.ok(m.phase==='goal' && m.goalPlayer===1 && shot.preview>0)
    }
  }
})

import {nextCelebration} from '../src/goalShow.ts'
test('tirage uniforme sans répétition et aperçu de chaque chorégraphie',()=>{
  assert.deepEqual([...new Set(workshop().filter(p=>p.preview).map(p=>p.variant))],[0,1,2,3,4])
  for(let last=-1;last<5;last++){
    const counts=[0,0,0,0,0]
    for(let i=0;i<120;i++)counts[nextCelebration(last,5,()=>(i+.5)/120)]++
    counts.forEach((n,i)=>assert.equal(n,i===last?0:last<0?24:30))
  }
})

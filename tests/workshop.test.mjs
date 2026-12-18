import {test} from 'node:test'
import assert from 'node:assert/strict'
import {workshop} from '../src/workshop.ts'

test('chaque plan local place le match dans la bonne phase, dont les deux poses de penalty',()=>{
  const shots=workshop()
  assert.equal(shots.length,10)
  for(const shot of shots){
    const m=shot.create()
    switch(shot.name){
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

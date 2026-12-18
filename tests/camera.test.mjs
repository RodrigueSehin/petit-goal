import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {cameraChoice,keepCamera,TOP,viewNames,overhead,projectTop} from '../src/camera.ts'
import {penaltyLens,guardLens} from '../src/penalty.ts'

test('Dessus au lancement, migration du défaut et conservation du choix',()=>{
  const db=new Map(),store={getItem:key=>db.get(key),setItem:(k,v)=>db.set(k,v)}
  assert.equal(cameraChoice(store),TOP)
  db.set('pg.camera','0')
  assert.equal(cameraChoice(store),TOP)
  for(const i of [0,1,2]){
    keepCamera(i,store)
    assert.equal(cameraChoice(store),i);assert.ok(viewNames[i])
  }
  assert.equal(viewNames[TOP],'Vue de dessus')
  assert.ok(guardLens(1.7).distance<0&&penaltyLens(1.7).distance>0)
})
test('Les deux actifs, un ballon aérien et les lignes extrêmes restent dans la vue de dessus',()=>{
  for(const rule of ['timed','sunday','three','mini'])for(const aspect of [375/667,390/844,844/390,768/1024,1.6,16/9]){
    const m=new Match({rule,control:'team',duo:'versus',difficulty:1,seed:4})
    const x=m.pitch.halfLength,z=m.pitch.halfWidth
    let prev
    for(let i=0;i<32;i++){
      Object.assign(m.ball,{x:i%2?x:-x,z:i&2?z:-z,y:i%7})
      Object.assign(m.players[0],{x:i&4?x:-x,z:i&8?z:-z})
      Object.assign(m.players[3],{x:i&16?-x:x,z:-z})
      const cam=overhead(m,aspect,prev,.12)
      for(const p of [m.ball,m.players[0],m.players[3]]){
        const q=projectTop(cam,aspect,p)
        assert.ok(q.x>0&&q.x<1&&q.y>0&&q.y<1)
      }
      prev=cam
    }
  }
})

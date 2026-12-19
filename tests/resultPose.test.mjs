import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Mat4,Vec3} from 'playcanvas'
import {joueur} from './fixtures/vivant.mjs'
import {gltf} from '../scripts/skin-sample.mjs'
import {resultPose} from '../src/resultPose.ts'

// Même ordre que le rendu : corps, pose de résultat, application, appuis fixes.
function frame(r,slot,t,dt,won){
  r.debut()
  resultPose(r,slot,t,1.2*(slot-1.5),-.35,12-8*slot,won)
  r.contexte.horloge=t
  r.contexte.coupure=t===0
  r.finir(dt,false,{celebration:won})
  for(const f of r.feet)f.lock.place(f.shin,f.foot,f.toe,{vx:0,vz:0},dt,false,true,()=>0)
}

test('Bilan • gestes continus et distincts, pieds fixes, aucune célébration à égalité',()=>{
  const poses=[]
  for(const won of [true,false])for(let slot=0;slot<4;slot++){
    const r=joueur(slot)
    let previous,feet
    const peak=[0,0]
    for(let f=0;f<=240;f++){
      frame(r,slot,f/24,1/24,won)
      const points=['HandL','HandR','Head','FootL','FootR'].map(name=>r.get(name).getPosition().clone())
      feet??=points.slice(3)
      for(let k=0;k<2;k++){
        peak[k]=Math.max(peak[k],points[k].y)
        assert.ok(feet[k].distance(points[k+3])<.001,'pied déplacé')
        assert.ok(Math.abs(r.feet[k].lock.height)<.002,'appui perdu')
      }
      if(previous)for(let k=0;k<3;k++){
        assert.ok(previous[k].distance(points[k])<.065,'saut de pose')
      }
      previous=points
    }
    if(won)poses.push(peak.map(h=>h>1.6))
    else assert.ok(Math.max(...peak)<1,'bras levé sur un nul')
  }
  assert.deepEqual(poses,[[true,true],[true,false],[false,false],[false,true]])
})

test('Bilan • les poings levés et le salut plient le coude sans écraser le bras',()=>{
  for(const slot of [0,1,3]){
    const r=joueur(slot),skin=r.echantillon.mesh('Skin')
    for(let f=0;f<96;f++){
      frame(r,slot,f/24,1/24,true)
      for(const {lower} of r.limbs){
        const angle=lower.getLocalEulerAngles()
        assert.ok(angle.x<0&&Math.abs(angle.z)<16,'pli latéral au lieu de la charnière du coude')
      }
      r.echantillon.update()
      for(const s of ['L','R']){
        const ring=skin.loops['bras'+s+'6'].map(i=>skin.point(i))
        const diameter=Math.min(...ring.slice(0,8).map((p,i)=>p.distance(ring[i+8])))
        assert.ok(diameter>.065,'coude aplati à '+diameter+' m')
      }
    }
  }
})

test('Bilan • les mains qui applaudissent se rejoignent sans se traverser',()=>{
  const r=joueur(2),model=r.echantillon,mesh=model.mesh('Surface')
  const names=gltf.skins[r.id].joints.map(j=>gltf.nodes[j].name)
  const hands=[[],[]]
  for(let i=0;i<mesh.points.length/3;i++){
    for(let j=i*4;j<i*4+4;j++){
      const name=names[mesh.bones[j]]
      if(name==='HandL'||name==='HandR')hands[name==='HandL'?0:1].push(i)
    }
  }
  r.grip=(k,v)=>mesh.morph.setWeight(k,v)
  const inverse=new Mat4(),p=new Vec3()
  let closest=Infinity,widest=0
  for(let f=0;f<=120;f++){
    frame(r,2,f/60,1/60,true)
    inverse.copy(r.get('Chest').getWorldTransform()).invert()
    model.update()
    // Doigt le plus proche du plan médian, de chaque côté du thorax.
    const gap=hands.map((indices,k)=>Math.min(...indices.map(i=>
      (k?-1:1)*inverse.transformPoint(mesh.point(i,p),p).x)))
    closest=Math.min(closest,gap[0]+gap[1])
    widest=Math.max(widest,gap[0]+gap[1])
  }
  assert.ok(closest>=0&&closest<.01,'distance minimale '+closest)
  assert.ok(widest>.25,'amplitude insuffisante')
})

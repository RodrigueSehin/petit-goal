import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as pc from 'playcanvas'
import {STADIUMS,wet} from '../src/stadiums.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {localPeople} from '../src/extras.ts'
import {facade} from '../src/stadiumDetails.ts'
import {Scenery,paint} from '../src/scenery.ts'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const hash=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex')
function withScene(run){
  const canvas={id:'stades',width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{run(app)}finally{app.destroy()}
}
test('Décors 0.8 • fiches, trois sources et croquis originaux sans identifiants secrets',()=>{
  const photos=new Set(),plans=new Set()
  for(const {id} of STADIUMS){
    const file=read('docs/stades/'+id+'.md')
    for(const label of ['Palette','Matières','Trois signatures','Cinq animations','Ambiance sonore','Langue'])assert.ok(file.includes(label))
    assert.match(file,/\d{1,2} h \d{2}/)
    assert.equal(file.match(/^- /gm).length,8)
    const board=read('docs/stades/'+id+'/README.md')
    const urls=board.match(/https:\/\/commons\.wikimedia\.org\/wiki\/File%3A[^)\s]+/g)
    assert.equal(urls.length,3)
    urls.forEach(url=>photos.add(url))
    plans.add(hash(read('docs/stades/'+id+'/masses.svg')))
  }
  assert.equal(photos.size,STADIUMS.length*3)
  assert.equal(plans.size,STADIUMS.length)
  for(const name of ['stadiumTown','stadiumDetails','stadiumLayers','stadiumFloor','stadiumFoliage','scenery','extras']){
    const source=read('src/'+name+'.ts')
    assert.doesNotMatch(source,/\b(?:api[_-]?key|secret|access[_-]?token|authorization|bearer)\b|sk-[a-zA-Z0-9_-]{20,}|https?:\/\/|\bfetch\s*\(/i)
  }
})
test('Décors 0.8 • géométries des façades sans la couleur, à dimensions identiques',()=>withScene(app=>{
  const models=new Set(),material=paint()
  for(const {id} of STADIUMS){
    if(['biyem','kribi','dschang'].includes(id))continue
    const solid=new Scenery(),lit=new Scenery()
    facade(solid,lit,id,1,6,3)
    const node=solid.build(app,app.root,'test',material),points=[]
    node.render.meshInstances[0].mesh.getPositions(points)
    assert.ok(points.length>60)
    models.add(hash(points))
    node.destroy()
  }
  material.destroy()
  assert.equal(models.size,STADIUMS.length-3)
}))
test('Décors 0.8 • deux formats par stade, objets par implantation, mouvements observés et couloirs',()=>withScene(app=>{
  const families=new Map(),locations=new Set()
  for(const venue of STADIUMS)for(const small of [false,true]){
    const town=buildTown(app,venue,small),id=venue.id,Z=small?10:12,X=small?18:21
    const {objects,probes}=town.details
    assert.ok(probes.length>=3)
    const anchors=new Set()
    for(const {name,anchor,triangles} of objects){
      assert.ok(triangles>0&&anchor.every(Number.isFinite))
      anchors.add(anchor.join('/'))
      const [x,,z]=anchor
      assert.ok(Math.abs(x)>X+1.65||Math.abs(z)>Z+2.83,id+' '+name+' '+anchor)
      assert.ok(!families.has(name)||families.get(name)===id,name)
      families.set(name,id)
    }
    assert.ok(anchors.size>=40,id)
    assert.ok(town.shared.length/(anchors.size+town.shared.length)<.2,id)
    if(!small)locations.add(hash([...anchors].sort()))
    const actors=localPeople(town.root)
    assert.ok(actors.length>0,id)
    const children=town.root.children
    assert.ok(!children.some(n=>n.name==='Averse'),id+' • pluie permanente dans le décor')
    assert.ok(!children.some(n=>/^Public [01]$/.test(n.name)))
    town.update(.12,.12,.1)
    const initial=children.map(n=>n.getLocalTransform().clone())
    const before=actors.map(a=>a.x)
    town.update(.73,.73,.3)
    const moving=children.filter((e,i)=>e.enabled&&e.render.enabled&&!e.getLocalTransform().equals(initial[i]))
    assert.ok(moving.length>=5,id+' '+moving.map(n=>n.name))
    for(const [i,a] of actors.entries()){
      assert.ok([a.x,a.y,a.z,a.yaw].every(Number.isFinite))
      if(['driver','passer','rider'].includes(a.role))assert.notEqual(a.x,before[i])
    }
    const bytes=children.reduce((sum,e)=>{
      const mesh=e.render.meshInstances[0].mesh
      return sum+mesh.vertexBuffer.numBytes+mesh.indexBuffer[0].numBytes
    },0)
    assert.ok(bytes<1_300_000,id+' '+bytes)
    if(!small)console.log(id,anchors.size,town.shared.length,moving.length,bytes)
    town.destroy()
    assert.equal(app.root.children.length,0)
  }
  assert.equal(locations.size,STADIUMS.length)
}))
test('Décors 0.8 • contrechamp au sud et appui continu des rames en bout de ligne',()=>withScene(app=>{
  for(const venue of STADIUMS){
    const town=buildTown(app,venue,false)
    const vertices=[]
    town.root.findByName('Quartier').render.meshInstances[0].mesh.getPositions(vertices)
    let south=0
    const spans=[Infinity,-Infinity]
    const level=venue.id==='paris'?5.415:.3845
    for(let i=0;i<vertices.length;i+=3){
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2]
      if(z>=30&&y>2&&Math.abs(x)<22)south++
      if(Math.abs(y-level)<.005){
        spans[0]=Math.min(spans[0],x)
        spans[1]=Math.max(spans[1],x)
      }
    }
    assert.ok(south>0,venue.id+' • fond sud absent')
    if(venue.id==='paris'||venue.id==='tokyo'){
      const rail=town.root.findByName('rail').render.meshInstances[0].mesh
      const reach=56+rail.aabb.halfExtents.x
      assert.ok(spans[0]<=-reach&&spans[1]>=reach,venue.id+' • tablier trop court')
    }
    town.destroy()
  }
}))

test('Décors 0.8 • conducteurs dans les cabines et reflets sur l’eau',()=>withScene(app=>{
  for(const venue of STADIUMS.filter(v=>['london','buenos','douala','paris','tokyo'].includes(v.id))){
    const town=buildTown(app,venue,false),actors=localPeople(town.root)
    const train=['paris','tokyo'].includes(venue.id)
    const bus=town.root.findByName(train?'rail':venue.id==='london'?'double':'bus')
    const driver=actors.find(a=>a.role==='driver')
    for(const t of [.02,1.34,6.23,10.1,14.8,22.7]){
      town.update(t,10,0)
      if(venue.id==='douala'){
        const ponds=town.root.children.filter(e=>e.name.startsWith('Reflets de pluie'))
        assert.equal(ponds.length,4)
        for(const patch of ponds){
          const vertices=[]
          patch.render.meshInstances[0].mesh.getPositions(vertices)
          for(let i=0;i<vertices.length;i+=3){
            const p=patch.getWorldTransform().transformPoint(new pc.Vec3(vertices[i],vertices[i+1],vertices[i+2]))
            assert.ok(wet(p.x,p.z)&&p.y>0&&p.y<.02)
          }
        }
      }else{
        const local=bus.getWorldTransform().clone().invert().transformPoint(new pc.Vec3(driver.x,driver.y,driver.z))
        assert.ok(Math.abs(local.x-(train?12.95:2.59))<.001&&Math.abs(local.y-1.19)<.001&&Math.abs(local.z-.39)<.001)
      }
    }
    town.destroy()
  }
}))
test('Décors 0.8 • coordonnées de feuillage dans les quatre brosses, sans débordement',()=>withScene(app=>{
  const brushes=new Set()
  for(const venue of STADIUMS){
    const town=buildTown(app,venue,false),node=town.root.findByName('Feuillages')
    if(node){
      const geometry=node.render.meshInstances[0].mesh,uv=[]
      geometry.getUvs(0,uv)
      assert.equal(uv.length,geometry.vertexBuffer.numVertices*2)
      for(let i=0;i<uv.length;i+=8){
        const tile=(k)=>Math.floor(uv[k]*2)+2*Math.floor(uv[k+1]*2)
        const key=tile(i)
        for(let k=i;k<i+8;k+=2){
          assert.ok(uv[k]>0&&uv[k]<1&&uv[k+1]>0&&uv[k+1]<1)
          assert.equal(tile(k),key)
        }
        brushes.add(key)
      }
    }
    town.destroy()
  }
  // La brosse 2 ne sert qu'aux pins, absents de l'édition Côte d'Ivoire.
  assert.deepEqual([...brushes].sort(),[0,1,3])
}))


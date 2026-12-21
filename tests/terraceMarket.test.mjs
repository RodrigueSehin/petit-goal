import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import * as pc from 'playcanvas'
import sharp from 'sharp'
import {boards} from '../src/terraceMarket.ts'
import {stadiumById} from '../src/stadiums.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {audience} from '../src/supporters.ts'
import {localPeople} from '../src/extras.ts'
import {routes} from '../src/traffic.ts'

function scene(t){
  const canvas={width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  t.after(()=>app.destroy())
  return app
}

test('Chez DJESS • quatre pancartes sur une seule texture, Coiffure Awa plus petite et en retrait',async t=>{
  assert.deepEqual(boards.map(b=>b.name),['Garba Express','Alloco Bar','Bissap Frais','Coiffure Awa'])
  const last=boards.at(-1)
  for(const other of boards.slice(0,-1)){
    assert.ok(last.w<other.w&&Math.abs(last.x)>Math.abs(other.x))
  }

  const app=scene(t)
  // Simuler uniquement la livraison de l’image. Lire les UV du maillage PlayCanvas réel.
  let image
  globalThis.window={}
  globalThis.Image=globalThis.HTMLImageElement=class {constructor(){image=this}}
  t.after(()=>{delete globalThis.Image;delete globalThis.HTMLImageElement;delete globalThis.window})
  const town=buildTown(app,stadiumById('chezln'),false)
  assert.equal(image.src,'./chez-djess.webp')
  const atlas=sharp(fileURLToPath(new URL('../public/chez-djess.webp',import.meta.url)))
  const {width,height}=await atlas.metadata()
  assert.deepEqual([width,height],[512,512])
  Object.assign(image,{width,height})
  image.onload()
  const {mesh,material}=town.root.findByName('Pancartes de la terrasse').render.meshInstances[0]
  assert.equal(material.diffuseMap.getSource(),image)
  assert.equal(material.emissiveMap,material.diffuseMap)
  const uv=[],xyz=[]
  assert.equal(mesh.getUvs(0,uv),16)
  assert.equal(mesh.getPositions(xyz),16)
  for(const [i,board] of boards.entries()){
    const row=height/boards.length
    const top=(i*row+3)/height,bottom=((i+1)*row-3)/height
    assert.deepEqual(uv.slice(8*i,8*i+8),[0,bottom,1,bottom,1,top,0,top],board.name)
    assert.ok(Math.abs(xyz[12*i+3]-xyz[12*i]-board.w)<1e-5)
    // Contraste de la zone de texte seule, sans le logo ni le filet des bords.
    const text=await atlas.clone().extract({left:150,top:i*row+24,width:300,height:row-48}).greyscale().raw().toBuffer()
    assert.ok(Math.max(...text)-Math.min(...text)>80,board.name)
  }
  town.destroy()
  assert.equal(image.onload,null)
})

test('Chez DJESS • la foule laisse libres la porte, les deux étals et la promenade',t=>{
  const app=scene(t)
  const lanes=routes.chezln.filter(r=>r.path<0)
  assert.deepEqual(lanes.map(r=>r.kind).sort(),['cycle','dog'])
  for(const small of [false,true]){
    const town=buildTown(app,stadiumById('chezln'),small)
    const people=localPeople(town.root),vendors=people.filter(p=>p.role==='vendor')
    assert.equal(vendors.length,2)
    assert.ok(vendors[0].x*vendors[1].x<0)
    assert.ok(people.some(p=>p.role==='passer'))
    assert.ok(people.some(p=>p.role==='rider'&&p.cycle))
    for(const fan of audience('chezln',small).filter(p=>!p.child)){
      assert.ok(Math.abs(fan.x)>2)
      for(const v of vendors)assert.ok(Math.abs(fan.x-v.x)>1)
      for(const r of lanes)assert.ok(r.path-fan.z>r.radius+.35,r.label)
    }
    town.destroy()
  }
})

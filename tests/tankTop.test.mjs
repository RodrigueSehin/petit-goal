import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {sample,gltf,read} from '../scripts/skin-sample.mjs'
import {squads,getSquads,setSquads} from '../src/squads.ts'
import {makeInk} from '../src/ink.ts'
import {tankTops} from '../src/tankTop.ts'

// Charger les attributs réels du modèle de jeu dans un tampon PlayCanvas.
function garment(app,id,part){
  const source=sample(id).mesh(part),mesh=new pc.Mesh(app.graphicsDevice)
  mesh.setPositions(source.points)
  mesh.setNormals(read(source.a.NORMAL))
  mesh.setColors32(read(source.a.COLOR_0))
  mesh.setVertexStream(pc.SEMANTIC_BLENDINDICES,source.bones,4,undefined,pc.TYPE_UINT8)
  mesh.setVertexStream(pc.SEMANTIC_BLENDWEIGHT,source.weights,4,undefined,pc.TYPE_UINT8,true)
  mesh.setIndices(source.indices);mesh.update()
  const bones=gltf.skins[id].joints.map(i=>gltf.nodes[i].name)
  mesh.skin=new pc.Skin(app.graphicsDevice,[],bones)
  const node=new pc.Entity('P'+id+'_'+part)
  const material=new pc.StandardMaterial(),instance=new pc.MeshInstance(mesh,material)
  app.root.addChild(node)
  node.addComponent('render',{meshInstances:[instance]})
  return {instance,material,bones,source}
}

function state(mesh){
  const xyz=[],normals=[],joints=[],weights=[],colors=[]
  mesh.getPositions(xyz);mesh.getNormals(normals);mesh.getColors(colors)
  mesh.getVertexStream(pc.SEMANTIC_BLENDINDICES,joints)
  mesh.getVertexStream(pc.SEMANTIC_BLENDWEIGHT,weights)
  return {xyz,normals,joints,weights,colors}
}

test('Débardeurs • les épaules suivent le squelette sur les deux niveaux, le maillot est intégralement réversible',()=>{
  const canvas={width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  const original=getSquads()
  const clubs=['inter','rose'].map(key=>squads.find(c=>c.key===key).id)
  try{
    for(const id of [0,1,3,4])for(const part of ['Jersey','JerseyLow']){
      const {instance,material,bones,source}=garment(app,id,part)
      const paint=makeInk(instance.node)
      setSquads(0,1);paint()
      const initial=state(instance.mesh)
      setSquads(...(id===0||id===4?clubs:[...clubs].reverse()));paint()
      assert.ok(tankTops.has(instance))
      const {xyz,normals,joints,weights,colors}=state(instance.mesh)
      assert.ok(xyz.every(Number.isFinite)&&normals.every(Number.isFinite))
      const end=[[],[]],active=new Set(),rows=read(source.a.COLOR_0)
      const asset=gltf.meshes.find(m=>m.name==='P'+id+'_'+part)
      const lift=read(asset.primitives[0].targets[asset.extras.targetNames.indexOf('Overhead')].POSITION)
      for(let i=0;i<source.points.length/3;i++){
        const start=i*4,side=xyz[i*3]>0?1:0
        const sleeve=source.bones.slice(start,start+4).some(b=>bones[b].startsWith('Sleeve'))
        if(!sleeve)continue
        assert.equal(weights.slice(start,start+4).reduce((a,b)=>a+b,0),255)
        assert.equal(colors[start+3],0)
        for(let k=start;k<start+4;k++)if(weights[k])active.add(bones[joints[k]])
        if(rows[start+2]===6&&rows[start+1]===1)end[side].push(i)
      }
      for(const side of [0,1]){
        for(const name of ['Arm','ArmTwist','Clavicle'])assert.ok(active.has(name+'RL'[side]))
        assert.equal(end[side].length,16)
        for(const i of end[side]){
          // Les bras levés au maximum, la lèvre reste sous le bord de peau
          // à 1,17 m, dans la section du biceps et attachée à l'humérus.
          const [x,y,z]=xyz.slice(3*i,3*i+3).map((v,k)=>v+lift[i*3+k])
          assert.ok(y<1.16&&y>1.1)
          assert.ok(Math.hypot(Math.abs(x)-.263,z)<.05)
          assert.equal(bones[joints[i*4]],'Arm'+'RL'[side])
          assert.equal(weights[4*i],255)
        }
      }
      assert.ok(![...active].some(b=>b.startsWith('Sleeve')))
      paint(id<3?id:-1,id>=3?id:-1)
      assert.equal(tankTops.has(instance),false)
      setSquads(0,1);paint()
      assert.deepEqual(state(instance.mesh),initial)
      instance.node.destroy();material.destroy()
    }
  }finally{setSquads(...original);app.destroy()}
})

test('Tenues de quartier • pantalons et socquettes suivent les deux jambes et rendent le maillage d’origine',()=>{
  const canvas={width:640,height:320}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  const clubs=['inter','rose'].map(key=>squads.find(c=>c.key===key).id)
  const original=getSquads()
  try{
    for(let id=0;id<8;id++)for(const part of ['Socks','SocksLow']){
      const {instance,material,bones}=garment(app,id,part)
      const paint=makeInk(instance.node)
      setSquads(0,1);paint()
      const mesh=instance.mesh,initial=state(mesh)
      for(const pair of [clubs,[...clubs].reverse(),clubs]){
        setSquads(...pair);paint()
        assert.notEqual(instance.mesh,mesh)
        assert.equal(instance.mesh.skin,mesh.skin)
        const {xyz,normals,joints,weights}=state(instance.mesh)
        const player=id<6?id%3:3
        const side=id<3||id===6?0:1
        const long=player===3||player===(pair[side]===clubs[0]?0:1)
        assert.ok(xyz.every(Number.isFinite)&&normals.every(Number.isFinite))
        const ys=xyz.filter((_,j)=>j%3===1)
        assert.ok(Math.min(...ys)<.1)
        assert.equal(Math.max(...ys)>.66,long)
        const limbs=new Set(),indices=[]
        instance.mesh.getIndices(indices)
        assert.ok(indices.every(i=>i<ys.length))
        for(let j=0;j<ys.length;j++){
          const side=xyz[j*3]>0?'L':'R'
          let w=0
          for(let i=4*j;i<4*j+4;i++){
            w+=weights[i]
            if(weights[i]){
              const bone=bones[joints[i]]
              assert.ok(bone==='Shin'+side||bone==='Thigh'+side)
              limbs.add(bone)
            }
          }
          assert.ok(Math.abs(w-1)<1e-6)
        }
        // Le dernier anneau du mollet dépasse le pivot du tibia de 5 mm.
        assert.equal(limbs.size,4)
        assert.equal(weights.some((w,i)=>i%4===0&&w>.99),long)
      }
      setSquads(0,1);paint()
      assert.equal(instance.mesh,mesh)
      assert.deepEqual(state(mesh),initial)
      instance.node.destroy();material.destroy()
    }
  }finally{setSquads(...original);app.destroy()}
})

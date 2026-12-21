import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
import * as pc from 'playcanvas'
import {Match} from '../src/match.ts'
import {pauseMarkup} from '../src/pause.ts'
import {squads,club,member,getSquads,setSquads,channels,shirts} from '../src/squads.ts'
import {badge,postcard} from '../src/badges.ts'
import {STADIUMS,isStreetPitch} from '../src/stadiums.ts'
import {enterRule,fixtureDraft,setStadium,selectedStadium} from '../src/squadPicker.ts'
import {matchBoard} from '../src/signboard.ts'
import {names} from '../src/roster.ts'
import {portraits} from '../src/portraits.ts'
import {makeInk} from '../src/ink.ts'
import {hairGeometry,hairSwing} from '../src/haircuts.ts'
import {sculpt} from '../src/appearance.ts'

test('Affiche • seize clubs mixtes et 64 silhouettes',()=>{
  assert.equal(squads.length,16)
  const people=squads.flatMap(c=>c.players)
  assert.equal(people.length,64)
  for(const key of ['name','skin','face'])assert.equal(new Set(people.map(p=>JSON.stringify(p[key]))).size,64,key)
  for(const club of squads){
    assert.ok(STADIUMS.some(g=>g.id===club.home))
    assert.equal(club.players[2].role,'Gardien')
    assert.equal(new Set(club.players.map(p=>p.gender)).size,2)
    assert.equal(new Set(club.players.map(p=>p.build)).size,4)
    assert.match(badge(club),/^<svg/)
    assert.doesNotMatch(badge(club),/undefined|NaN|href=/)
  }
  assert.equal(new Set(squads.map(badge)).size,16)
  assert.equal(new Set(squads.map(t=>t.pattern)).size,16)
  const ids=getSquads()
  ids[0]=10
  assert.deepEqual(getSquads(),[0,1])
  for(const n of [-1,16,1.1,NaN,null,'4',1])assert.equal(setSquads(n,1),false)
  assert.deepEqual(names,['Kouadio','Aïssata','Éloi','Konan','Amenan','Mamadou','Ange','Affoué'])
})

test('Affiche • chaque terrain a sa vignette de jour, d’après-midi et de nuit',()=>{
  const times=['day','afternoon','dusk']
  for(const period of times){
    const cards=STADIUMS.map(g=>postcard(g.id,period))
    assert.equal(new Set(cards).size,STADIUMS.length)
    for(const card of cards)assert.doesNotMatch(card,/undefined|NaN/)
    assert.match(postcard('chezln',period),/RIVIERA/)
  }
  for(const g of STADIUMS)assert.equal(new Set(times.map(period=>postcard(g.id,period))).size,3)
})

test('Domicile • chaque club a son propre stade, librement sélectionnable depuis chaque camp',t=>{
  t.after(()=>enterRule('timed'))
  assert.equal(new Set(squads.map(t=>t.home)).size,16)
  assert.equal(STADIUMS.filter(g=>isStreetPitch(g.id)).length,4)
  for(const rule of ['mini','timed']){
    enterRule(rule)
    const original=selectedStadium()
    for(const [i,team] of squads.entries()){
      const pitch=STADIUMS.find(g=>g.id===team.home)
      assert.equal(pitch.home,team.name)
      assert.equal(!!team.key,isStreetPitch(pitch.id))
      for(const side of [0,1]){
        const pair=[i,(i+1)%squads.length]
        if(side)pair.reverse()
        setSquads(...pair)
        const draft=fixtureDraft(rule)
        draft.atHome(side)
        assert.equal(draft.ground.id,team.home)
        assert.equal(selectedStadium(),original)
        draft.move(2,1)
        assert.notEqual(draft.ground.id,team.home)
      }
    }
  }
})

test('Affiche • Chez LN ouvre le sélecteur et le retour aux valeurs par défaut attend la validation',()=>{
  assert.equal(selectedStadium(),'chezln')
  const draft=fixtureDraft()
  draft.move(2,1)
  assert.equal(draft.ground.id,'biyem')
  draft.swap()
  assert.ok(draft.commit())
  draft.reset()
  assert.equal(draft.ground.id,'chezln')
  assert.deepEqual(draft.sides,[0,1])
  assert.equal(selectedStadium(),'biyem')
  assert.deepEqual(getSquads(),[1,0])
  assert.ok(draft.commit())
  assert.equal(selectedStadium(),'chezln')
  assert.deepEqual(getSquads(),[0,1])
})

test('Affiche • chaque changement de mode rétablit ses équipes et son terrain, puis les choix restent libres',t=>{
  t.after(()=>enterRule('timed'))
  for(const rule of ['mini','timed','mini']){
    const mini=rule==='mini'
    const teams=mini?[11,12]:[0,1],field=mini?'quartier':'chezln'
    enterRule(rule)
    assert.deepEqual(getSquads(),teams)
    assert.equal(selectedStadium(),field)
    assert.deepEqual([club(0).short,club(1).short],mini?['Inter','Roses']:['Cocody','Têtus'])
    assert.ok(setSquads(...(mini?[0,1]:[12,11])))
    assert.ok(setStadium(mini?'chezln':'quartier'))
    const draft=fixtureDraft(rule)
    draft.reset()
    assert.deepEqual(draft.sides,teams)
    assert.equal(draft.ground.id,field)
    assert.notEqual(selectedStadium(),field)
    assert.ok(draft.commit())
    assert.deepEqual(getSquads(),teams)
    assert.equal(selectedStadium(),field)
    assert.ok(setStadium('random'))
    assert.ok(setSquads(8,6))
  }
})

test('Inter et Rose • six ou huit joueurs, gestes, noms, écussons et fiche de pause',t=>{
  t.after(()=>enterRule('timed'))
  for(const rule of ['mini','timed']){
    assert.ok(setSquads(11,12))
    const match=new Match({rule,stadium:'quartier',control:'team',difficulty:1})
    const page=pauseMarkup(match,'keyboard')
    assert.doesNotMatch(page,/undefined|NaN/)
    assert.equal(match.players.length,rule==='mini'?6:8)
    for(const p of match.players){
      assert.equal(match.techniques[p.id].player,member(p.id).name)
      assert.ok(page.includes(member(p.id).name))
    }
    assert.ok(page.includes('Inter')&&page.includes('Rose'))
  }
})

test('Affiche • brouillon, permutation, validation et changement de terrain sur les 240 paires',()=>{
  const original=[...portraits]
  try{
    for(const h of squads)for(const a of squads)if(h!==a){
      const [x,y]=shirts(h,a).map(channels)
      assert.ok(Math.hypot(...x.map((v,i)=>v-y[i]))>=114)
      assert.ok(setSquads(h.id,a.id))
      assert.equal(club(0),h);assert.equal(club(1),a)
      assert.equal(member(2),h.players[2]);assert.equal(member(7),a.players[3])
      assert.equal(names[1],h.players[1].name)
      assert.equal(names[6],h.players[3].name)
      assert.ok(portraits.every(s=>!(/undefined|NaN|<script/.test(s))))
      assert.equal(new Set(portraits).size,8)
      const board=matchBoard({score:[1,2],time:0,options:{rule:'timed'}},false,'La Santé','Expert')
      assert.ok(board.html.includes(h.short)&&board.html.includes(a.short))
      const draft=fixtureDraft()
      for(const row of [0,1]){
        const seen=new Set()
        for(let i=0;i<squads.length-1;i++){
          draft.move(row,1)
          assert.notEqual(draft.sides[0],draft.sides[1])
          seen.add(draft.sides[row])
        }
        assert.equal(seen.size,squads.length-1)
      }
      draft.swap()
      const grounds=new Set()
      for(let k=0;k<=STADIUMS.length;k++){draft.move(2,1);grounds.add(draft.ground.id)}
      assert.deepEqual(grounds,new Set([...STADIUMS.map(g=>g.id),'random']))
      assert.equal(draft.ground.id,selectedStadium())
      assert.deepEqual(getSquads(),[h.id,a.id])
      draft.move(2,1);assert.ok(draft.commit())
      assert.equal(selectedStadium(),draft.ground.id)
      assert.deepEqual(getSquads(),[a.id,h.id])
    }
    assert.equal(setStadium('ailleurs'),false)
  }finally{
    setSquads(0,1);setStadium('chezln')
  }
  assert.deepEqual(portraits,original)
})

test('Silhouettes • profils de visage, boucles, tresses et pointes restent dans la géométrie de la tête',()=>{
  const shapes=[]
  for(const player of squads.flatMap(t=>t.players)){
    const origin=new pc.Vec3()
    const g=hairGeometry(player,origin)
    // 2 500 triangles au plus hors coque d'encre ; la coque double la masse.
    assert.ok(g.indices.length>0&&g.triangles<=2500&&g.indices.length<=2*3*g.triangles)
    assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite))
    assert.ok(g.indices.every(i=>i>=0&&i<g.positions.length/3))
    for(let i=0;i<g.positions.length;i+=3){
      assert.ok(g.positions[i+1]>.03,'au-dessus du col')
      assert.ok(Math.abs(g.positions[i])<.42)
    }
    assert.ok(g.colors.length===g.positions.length/3*4&&g.colors.every(v=>v>=0&&v<=1))
    shapes.push(sculpt(.019,.132,.212,player).join(','))
  }
  assert.equal(new Set(shapes).size,64)
  assert.ok(hairSwing(1)>hairSwing(0))
})

// Les buffers utilisés sont ceux de la distribution. On écrit dans le vrai
// VertexIterator du moteur, sur un périphérique sans affichage.
test('Teintures • les maillots, les traits et les mèches changent sans accumuler de déformations',async()=>{
  await MeshoptDecoder.ready
  const glb=readFileSync(new URL('../public/models/motion.glb',import.meta.url))
  const size=glb.readUInt32LE(12),doc=JSON.parse(glb.toString('utf8',20,20+size))
  const read=idx=>{
    const acc=doc.accessors[idx],view=doc.bufferViews[acc.bufferView]
    const e=view.extensions.EXT_meshopt_compression,data=new Uint8Array(view.byteLength)
    const offset=28+size+e.byteOffset
    MeshoptDecoder.decodeGltfBuffer(data,e.count,e.byteStride,glb.subarray(offset,offset+e.byteLength),e.mode,e.filter)
    return acc.componentType===5126?new Float32Array(data.buffer):data
  }
  const device=new pc.NullGraphicsDevice(),material=new pc.StandardMaterial(),parts=[]
  for(const node of doc.nodes.filter(n=>n.mesh!=null)){
    const primitive=doc.meshes[node.mesh].primitives[0],entity=new pc.GraphNode(node.name)
    if(node.translation)entity.setLocalPosition(...node.translation)
    const mesh=new pc.Mesh(device)
    mesh.setPositions(read(primitive.attributes.POSITION))
    mesh.setColors32(read(primitive.attributes.COLOR_0))
    mesh.update(pc.PRIMITIVE_TRIANGLES)
    parts.push({entity,meshInstances:[new pc.MeshInstance(mesh,material,entity)]})
  }
  const buffers=()=>Object.fromEntries(parts.map(r=>[r.entity.name,Buffer.from(new Uint8Array(r.meshInstances[0].mesh.vertexBuffer.lock()))]))
  try{
    const dress=makeInk({findComponents:()=>parts})
    dress()
    const original=buffers()
    dress(2,5)
    const guarded=buffers()
    for(const key in original)assert.equal(guarded[key].equals(original[key]),!/^P[25]_(Surface|Keeper|Jersey|Shorts|Socks)(Low)?$/.test(key),key)
    setSquads(10,2)
    dress(2,5)
    const visitors=buffers()
    for(const key in original)assert.ok(!visitors[key].equals(original[key]),key)
    setSquads(0,1);dress()
    const restored=buffers()
    for(const key in original)assert.ok(restored[key].equals(original[key]),key)
  }finally{
    setSquads(0,1)
    for(const p of parts)p.meshInstances[0].destroy()
    device.destroy()
  }
})

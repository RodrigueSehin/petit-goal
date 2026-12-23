import {limitX} from '../src/perimeter.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {Match} from '../src/match.ts'
import {STADIUMS,OPEN_AIR,HOME_STADIUM,MINI_STADIUM,chooseHomeBackdrop,chooseStadium,stadiumById,puddles,wet} from '../src/stadiums.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {animateNeighborhood} from '../src/neighborhood.ts'
import {paintCourt} from '../src/stadiumFloor.ts'
import {earthCourt,laterite} from '../src/laterite.ts'

const game=(stadium,rule='timed')=>new Match({seed:1999,difficulty:1,control:'team',rule,stadium})
const push={x:1,z:0,sprint:true,pass:false,shoot:false,swap:false}
const release=(id,x,z,vy=0)=>{
  const m=game(id)
  m.owner=-1
  Object.assign(m.ball,{x,z,vx:5,vz:0,vy})
  m.advanceBall()
  return m.ball
}
test('Stades • catalogue, couleur, sélection explicite et tirage avant création du match',()=>{
  const keys=new Set(STADIUMS.map(v=>v.id))
  // 16 terrains en plein air et le Palais du Maracana, salle de la finale de la Coupe du Monde.
  assert.equal(keys.size,17)
  assert.equal(STADIUMS[0].name,'Chez Tantie Adjoua')
  assert.equal(STADIUMS[10].name,'Chez DJESS')
  assert.equal(STADIUMS[11].id,'quartier')
  assert.equal(stadiumById('chezln').id,'chezln')
  assert.equal(stadiumById('inconnu').id,'biyem')
  for(const s of STADIUMS){
    assert.match(s.color,/^#[0-9a-f]{6}$/)
    assert.equal(chooseStadium(s.id),s.id)
    assert.ok(keys.has(chooseStadium('random')))
    assert.notEqual(chooseStadium('random'),'salle')
    for(const rule of ['timed','mini'])assert.equal(game(s.id,rule).stadium,s)
    assert.ok(s.home&&s.surface&&s.city&&s.country)
  }
})

test('Stades • Le Terrain Rouge ouvre Petit Poto et reste disponible en La Santé et au tirage Surprise',t=>{
  assert.equal(game(undefined,'mini').stadium,MINI_STADIUM)
  assert.equal(game('quartier','timed').stadium,MINI_STADIUM)
  assert.equal(game('chezln','mini').stadium,HOME_STADIUM)
  assert.equal(MINI_STADIUM.surface,'Terre battue')
  t.mock.method(Math,'random',()=>11.5/OPEN_AIR.length)
  assert.equal(chooseStadium('random'),'quartier')
})

test('Stades • même déroulement par défaut et à Biyem-Assi, avec les constantes historiques',()=>{
  const one=game(undefined),two=game('biyem')
  const b=release('biyem',1,0,-3)
  assert.equal(b.vx,5*(1-1/120*(.3+1.7/5)))
  assert.equal(b.vy,(3+9.81/120)*.46)
  for(let i=0;i<600;i++){
    const keys={...push,pass:i%81===35,shoot:i%130===62}
    one.update(1/60,keys);two.update(1/60,keys)
    if(i%23===0){
      assert.deepEqual(one.players,two.players)
      assert.deepEqual(one.ball,two.ball)
      assert.deepEqual(one.score,two.score)
    }
  }
})

test('Stades • les quatre flaques de New Bell freinent et amortissent sans changer un tir aérien',()=>{
  for(const [x,z,w] of puddles){
    const normal=release('douala',x+w*1.3,z),soaked=release('douala',x,z)
    assert.ok(wet(x,z)&&!wet(x+w*1.3,z))
    assert.ok(soaked.vx<normal.vx)
    assert.ok(release('douala',x,z,-4).vy<.4*release('douala',x+w*1.3,z,-4).vy)
    assert.equal(release('douala',x,z,3).vx,release('biyem',x,z,3).vx)
  }
})

test('Stades • sable, bitume, pavés et course dans les deux formats',()=>{
  assert.ok(release('paris',0,0,-4).vy>release('biyem',0,0,-4).vy)
  assert.ok(release('kribi',0,0,-4).vy<release('biyem',0,0,-4).vy)
  assert.ok(release('kribi',0,0).vx<release('paris',0,0).vx)
  assert.notEqual(release('naples',0,0,-4).vy,release('naples',1,0,-4).vy)
  assert.deepEqual(release('naples',1,0,-4),release('naples',1,0,-4))
  for(const format of ['timed','mini']){
    const sand=game('kribi',format),earth=game('biyem',format)
    for(let i=0;i<26;i++){sand.update(1/60,push);earth.update(1/60,push)}
    assert.ok(sand.players[0].x<earth.players[0].x)
  }
})

test('Stades • les quatre murs de Peckham amortissent le tir, les deux cages restent ouvertes',()=>{
  for(const sign of [-1,1])for(const rule of ['mini','timed']){
    const m=game('london',rule)
    m.owner=-1
    const {halfLength:x,halfWidth:z}=m.pitch
    Object.assign(m.ball,{x:sign*x,z:sign*z,vx:sign*6,vz:sign*12})
    assert.ok(!m.crossedLine(0))
    assert.equal(m.ball.vx,sign*6);assert.equal(m.ball.vz,-sign*12*.76)
    m.ball.x=sign*limitX('london',x)
    assert.ok(m.crossedLine(0))
    assert.equal(m.ball.vx,-sign*6*.76)
    assert.equal(m.restartKind,null)
    Object.assign(m.ball,{x:sign*(x+.2),z:0,vx:sign*3,vz:0})
    assert.ok(m.crossedLine(0))
    assert.equal(m.score[sign>0?0:1],1)
    const normal=game('biyem',rule)
    normal.owner=-1
    Object.assign(normal.ball,{x:0,z:sign*(z+.2),vx:2,vz:4})
    assert.ok(normal.crossedLine(0))
    assert.equal(normal.restartKind,'throw')
  }
})

function nullScene(run){
  const canvas={id:'town',width:1024,height:564}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{run(app)}finally{app.destroy()}
}
test('Stades • géométries, formats de but, foule, rendu allégé et libération des groupes',()=>nullScene(app=>{
  for(const venue of STADIUMS)for(const small of [false,true]){
    const town=buildTown(app,venue,small),m=game(venue.id,small?'mini':'timed')
    const before=JSON.stringify(m)
    const meshes=town.root.children.map(e=>e.render.meshInstances[0].mesh)
    const bytes=meshes.reduce((n,g)=>n+g.vertexBuffer.numBytes+g.indexBuffer[0].numBytes,0)
    assert.ok(bytes<1300000,venue.id+' '+bytes)
    for(const mesh of meshes){
      const positions=[]
      assert.ok(mesh.getPositions(positions)>0)
      assert.ok(positions.every(Number.isFinite))
    }
    town.update(.05,1,.5,m)
    const snapshot=town.root.children.map(c=>c.getLocalPosition().clone())
    town.update(.52,.4,.95,m)
    assert.ok(town.root.children.filter((c,i)=>!c.getLocalPosition().equals(snapshot[i])).length>=3,venue.id)
    for(let i=1;i<=155;i++)town.update(.52+i/30,1,0,m)
    assert.ok(town.root.children.some(c=>!c.enabled),venue.id)
    assert.equal(JSON.stringify(m),before)
    town.destroy()
    assert.equal(app.root.children.length,0)
  }
}))

test('Accueil • les deux décors ont la même probabilité et le match reste chez LN par défaut',()=>{
  assert.equal(chooseHomeBackdrop(0).id,'chezln')
  assert.equal(chooseHomeBackdrop(.499999).id,'chezln')
  assert.equal(chooseHomeBackdrop(.5).id,'biyem')
  assert.equal(chooseHomeBackdrop(.999999).id,'biyem')
  assert.equal(HOME_STADIUM.id,'chezln')
})

for(const home of [chooseHomeBackdrop(.25),chooseHomeBackdrop(.75)])
test('Accueil • retour au décor initial après un match, '+home.name,()=>nullScene(app=>{
  const root=new pc.Entity('centre'),store=new pc.Entity('02 • Chez Mado'),fan=new pc.Entity('Fan0')
  app.root.addChild(root);root.addChild(store);root.addChild(fan)
  const draw=animateNeighborhood(root,app,home),changes=[]
  app.on('stadium:changed',v=>changes.push(v.id))
  const other=home.id==='biyem'?'chezln':'biyem'
  for(const [i,id] of [undefined,home.id,other,'tokyo','tokyo','kribi',undefined,undefined].entries()){
    draw(i,false,id?game(id):undefined)
    assert.equal(app.root.children.length,2)
    assert.equal(store.enabled,(id??home.id)==='biyem')
    assert.ok(fan.enabled)
  }
  assert.deepEqual(changes,[home.id,other,'tokyo','kribi',home.id])
}))

test('Stades • le marquage suit la surface et les dimensions des deux terrains',()=>{
  for(const venue of STADIUMS.slice(1))for(const rule of ['timed','mini']){
    const pitch=game(venue.id,rule).pitch,boxes=[],arcs=[],paint=[]
    const painter=new Proxy({
      canvas:{width:1024,height:768},getImageData:()=>({data:new Uint8ClampedArray(4)}),
      strokeRect(...args){boxes.push(args);paint.push(this.strokeStyle)},
      arc(x,z,r){arcs.push([x,z,r])}
    },{get:(o,k)=>o[k]??(()=>{})})
    paintCourt(painter,pitch,venue,19.5)
    const {halfLength:X,halfWidth:Z,boxHalfWidth:B,boxDepth:D,spot}=pitch
    assert.deepEqual(boxes,[[-X,-Z,2*X,2*Z],[-X,-B,D,2*B],[X,-B,-D,2*B]])
    assert.ok(arcs.some(([x,z,r])=>!x&&!z&&r===2.9))
    for(const side of [-1,1])assert.ok(arcs.some(([x,z])=>x===side*spot&&!z))
    if(['quartier','rose','abidjan','dakar','atlas'].includes(venue.id)){
      // Chaux pâle sur terre, ocre sur sable clair, blanc sur pelouse.
      const brightness=hex=>[1,3,5].reduce((v,i,k)=>v+[.21,.72,.07][k]*parseInt(hex.slice(i,i+2),16),0)
      assert.equal(new Set(paint).size,1)
      const diff=brightness(paint[0])-brightness(venue.soil)
      assert.ok(venue.id==='dakar'?diff< -60:diff>60,venue.id)
    }
  }
})

test('Stades • la craie des quatre terrains de rue reste lisible, irrégulière et localisée',()=>{
  const px=20,width=16,mid=width/2
  for(const venue of STADIUMS){
    const court=earthCourt(venue.id)
    if(!court)continue
    for(const rule of ['timed','mini']){
      // Bande centrée sur la ligne médiane. Le masque est de deux pixels,
      // soit dix centimètres. Le contraste est mesuré avant le grain final.
      const pitch=game(venue.id,rule).pitch,height=2*px*pitch.halfWidth
      const pixels=width*height*4,paint=new Uint8ClampedArray(pixels)
      const ground=new Uint8ClampedArray(pixels).fill(190)
      const c=new Proxy({canvas:{width,height},getImageData:()=>({data:new Uint8ClampedArray(pixels)})},
        {get:(o,k)=>o[k]??(()=>{})})
      let seed=venue.id.charCodeAt(1)*2039
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const blend=laterite(c,pitch,px,rand,court)
      for(let i=0;i<height;i++)for(const col of [mid-1,mid])paint[4*(width*i+col)+3]=255
      blend(ground,paint)
      const coverage=[],offset=[]
      for(let i=0;i<height;i++){
        let ink=0,centre=0
        for(let col=0;col<width;col++){
          const k=4*(width*i+col)
          assert.equal(ground[k+3],190)
          const density=(ground[k+1]-190)/(parseInt(court.chalk.slice(3,5),16)-190)
          if(Math.abs(col-mid+.5)>1.5)assert.equal(ground[k+1],190)
          ink+=density
          centre+=(col-mid+.5)*density
        }
        if(i===0||i===height-1)continue
        assert.ok(ink>.2&&ink<2.1)
        coverage.push(ink)
        offset.push(centre/ink)
      }
      const mean=coverage.reduce((a,b)=>a+b)/(coverage.length*2)
      assert.ok(mean>.45&&mean<.75)
      assert.ok(Math.max(...coverage)-Math.min(...coverage)>.55)
      assert.ok(Math.min(...offset)<-.2&&Math.max(...offset)>.2)
    }
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {device} from './fixtures/inputs.mjs'

const fresh=(type=0)=>{
  const m=new Match({difficulty:1,rule:'timed',seed:3,control:'team'})
  m.owner=type===0?3:-1
  m.receiver=type===1||type===2?4:-1
  Object.assign(m.ball,{x:0,y:type===2?1.9:.18,z:0,vx:[0,-10,0,0,-14,-6][type],vz:type===2?-12:0,vy:0})
  Object.assign(m.players[3],{x:.5,z:0})
  return m
}
// X, Z et vitesse du joueur visé. Ses deux partenaires sont en retard ou
// déjà dépassés. L'ordre varie dans chacune des six familles.
const cases=[
  [0,0,-1.7,.8,0],[0,1,-1.7,-.8,0],[0,6,-1.7,.8,0],[0,1,1.8,.2,0],[0,0,-.5,1.1,0],
  [1,1,-5,1.25,-1],[1,6,-5,-1.25,0],[1,0,-4,1.3,1],[1,1,-4,1,2],[1,6,-5,1.2,-3],
  [2,6,1,-6,0],[2,0,1.1,-5,0],[2,1,1.2,-5,-1],[2,6,1.2,-7,1],[2,0,.8,-6,2],
  [3,0,.9,.8,0],[3,1,-1,.8,0],[3,6,-1.2,.2,0],[3,1,-.7,-1,0],[3,0,-1,-.4,0],
  [4,1,-6,.8,-3],[4,6,-6,1,-3],[4,0,-4,.9,-2],[4,1,-5,.6,-2],[4,6,-7,1,-1],
  [5,6,-4,.7,0],[5,1,-5,-.6,0],[5,0,-3,.5,0],[5,6,-4,1.25,-1],[5,1,-4,-.9,-1]
]
test('30 situations, porteur, passe, centre, balle libre, contre et retour',()=>{
  for(const [type,id,x,z,vx] of cases){
    const m=fresh(type)
    for(const j of [0,1,6])Object.assign(m.players[j],j===id?{x,z,vx}:{x:3+j,z:-1})
    m.update(1/120,{x:0,z:1,swap:true})
    assert.equal(m.active,id)
  }
})
test('10 000 appuis, cycle complet et commande gardien séparée',()=>{
  const m=fresh(),order=m.defensiveOrder()
  for(let i=0;i<10000;i++){
    m.playTick++
    m.chooseDefender(0,{swap:true})
    assert.equal(m.active,order[i%3])
    assert.notEqual(m.active,2)
  }
  m.chooseDefender(0,{keeper:true});assert.equal(m.active,2)
  m.chooseDefender(0,{swap:true});assert.equal(m.active,order[0])
})
test('Changer sur chaque support et sélectionner directement',()=>{
  for(const source of ['keyboard','pad','touch']){
    const m=fresh(),io=device(m)
    m.active=6
    if(source==='keyboard')io.key('KeyL')
    else if(source==='pad')io.pad.buttons[4].pressed=true
    else io.touch('swap')
    m.update(1/120,io.read())
    assert.equal(m.active,0)
    m.update(1/120,{x:0,z:0,pick:1});assert.equal(m.active,1)
    m.update(1/120,{x:0,z:0,pick:5});assert.equal(m.active,1)
    io.end()
  }
})
test('Le stick droit choisit uniquement en défense',()=>{
  for(const attack of [true,false]){
    const m=fresh(),io=device(m)
    if(attack)m.owner=0
    io.pad.axes[3]=1;io.read()
    io.pad.axes[3]=0;m.update(1/120,io.read())
    assert.equal(m.active,attack?0:6)
    assert.equal(!!m.trick,attack)
    io.end()
  }
})
test('Une intervention manuelle protège 500 ms, la suivante peut changer la course après 200 ms',()=>{
  const m=fresh(1)
  Object.assign(m.ball,{z:-8})
  Object.assign(m.players[0],{x:9,z:4})
  Object.assign(m.players[6],{vx:2,vz:1})
  m.update(1/120,{x:-1,z:0,pick:6})
  for(let i=0;i<59;i++){
    m.update(1/120,{x:-1,z:0})
    assert.equal(m.active,6)
    if(i<23)assert.ok(m.players[6].vx>0)
  }
})

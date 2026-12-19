import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../src/match.ts'
import {Charge} from '../src/charge.ts'
import {idle,framePacket,inputPacket,PeerKeys,Playback} from '../src/duoProtocol.ts'

const game=()=>new Match({duo:'versus',control:'team',rule:'timed',difficulty:1,seed:7})
function timeline(delays,missing=0){
  const host=game(),guest=game(),viewer=new Playback(guest)
  host.placeForTraining(0,0,0)
  const packets=[]
  for(let i=0;i<200;i++){
    if(missing&&i%missing===3)continue
    host.time=i*.05
    host.ball.x=host.time*2-10
    packets.push([50*i+delays[i%delays.length],framePacket(host,i+1,0)])
  }
  packets.sort((a,b)=>a[0]-b[0])
  let previous,skips=0,travel=0,total=0,error=0,max=0
  for(let i=0;i<590;i++){
    const now=i*1000/60
    while(packets.length&&packets[0][0]<=now){
      const [t,bytes]=packets.shift()
      viewer.push(bytes,t)
    }
    viewer.draw(guest,now,1/60,idle(),2)
    const x=guest.ball.x
    if(i>=90){
      const delta=(x-previous)*500
      assert.ok(delta>=-1e-4,'ball went backward')
      error+=Math.abs(delta-1000/60)
      total++
      if(delta<.01)skips++
      travel+=now-(x+10)*500
      max=Math.max(max,delta)
    }
    previous=x
  }
  return {skips,error:error/total,lag:travel/total,max}
}
test('Duo · la caméra invitée suit le rythme de jeu malgré les arrivées groupées et les pertes',()=>{
  const a=timeline([48,89,60,97,53,79,44,92,57,84],13)
  assert.ok(a.error<3,JSON.stringify(a))
  assert.ok(a.max<36&&a.skips<12&&a.lag<220,JSON.stringify(a))
})
test('Duo · la lecture résiste aux inversions de paquets et aux pertes répétées',()=>{
  const a=timeline([90,140,64,68,71,134,32,45,60,150,79],10)
  assert.ok(a.error<2.5&&a.skips<14&&a.max<85,JSON.stringify(a))
})
test('Duo · une liaison régulière garde moins de 85 ms de recul de lecture',()=>{
  const a=timeline([30])
  assert.ok(a.lag-30<85&&a.skips===0,JSON.stringify(a))
})
test('Duo · une interruption ne rejoue ni la trajectoire ni le but précédent',()=>{
  const host=game(),guest=game(),viewer=new Playback(guest)
  host.time=1;host.ball.x=-5
  viewer.push(framePacket(host,1,0),0)
  viewer.draw(guest,100,1/60,idle(),2)
  assert.equal(guest.ball.x,-5)
  host.time=2;host.ball.x=4;host.phase='goal';host.score=[1,0]
  viewer.push(framePacket(host,2,0),1200)
  viewer.draw(guest,1200,1/60,idle(),2)
  assert.equal(guest.ball.x,4)
  assert.deepEqual(guest.score,[1,0])
  assert.equal(guest.phase,'goal')
})
test('Duo · la direction du geste survit au retour du stick au neutre dans la même salve',()=>{
  for(const key of ['pass','through','lob','shoot']){
    const buffer=new PeerKeys()
    buffer.accept(inputPacket({...idle(),[key]:true,z:-1},1),30)
    buffer.accept(inputPacket(idle(),2),31)
    const first=buffer.read(32)
    assert.equal(first.z,-1)
    assert.equal(first[key],true)
    assert.deepEqual(buffer.read(40),{...idle(),through:false,lob:false})
    buffer.accept(inputPacket({...idle(),[key]:true,x:1},3),50)
    assert.deepEqual(buffer.read(600),idle())
  }
})

test('Duo · une reconnexion avant la lecture annule la passe précédente',()=>{
  const buffer=new PeerKeys()
  buffer.accept(inputPacket({...idle(),pass:true,z:-1},1),100)
  buffer.accept(inputPacket({...idle(),x:1},2),650)
  const current=buffer.read(656)
  assert.equal(current.pass,false)
  assert.equal(current.x,1)
  assert.equal(current.z,0)
})

test('Duo · une correction de tir pendant la charge remplace la visée initiale',()=>{
  const buffer=new PeerKeys(),host=game()
  host.placeForTraining(0,0,0)
  buffer.accept(inputPacket({...idle(),shoot:true,shootHeld:true,z:-1},1),0)
  buffer.accept(inputPacket({...idle(),shootHeld:true,z:1},2),1)
  buffer.accept(inputPacket(idle(),3),2)
  const shot=new Charge().apply(host,buffer.read(3),1/60)
  assert.ok(shot.shoot)
  assert.equal(shot.z,1)
})

test('Duo · le ralenti d’une attaque collective n’arrête pas le ballon de l’invité',()=>{
  const host=game(),guest=game(),viewer=new Playback(guest)
  host.placeForTraining(0,0,0)
  let previous,skips=0,seq=0
  for(let i=0;i<480;i++){
    const now=i*1000/60,slow=i>=120&&i<210
    if(slow?(i-120)%5===0:i%3===0){
      host.time=(i-Math.max(0,Math.min(i-120,90))*.4)/60
      host.rush=slow?{team:0}:null
      host.ball.x=host.time-5
      viewer.push(framePacket(host,++seq,0),now)
    }
    viewer.draw(guest,now,1/60,idle(),2)
    if(i>=90&&guest.ball.x===previous)skips++
    previous=guest.ball.x
  }
  assert.ok(skips<=2,String(skips))
  assert.ok(host.ball.x-guest.ball.x<.1)
})

test('Duo · la prédiction diagonale ne dépasse pas la vitesse en ligne droite',()=>{
  function distance(x,z){
    const host=game(),guest=game(),viewer=new Playback(guest)
    host.placeForTraining(0,0,0)
    const start=host.players[host.secondActive],keys={...idle(),x,z}
    viewer.push(framePacket(host,1,0),0)
    for(let i=1;i<=6;i++){
      viewer.sent(i,keys)
      viewer.draw(guest,i*1000/60,1/60,keys,2)
    }
    const p=guest.players[start.id]
    return Math.hypot(p.x-start.x,p.z-start.z)
  }
  const straight=distance(1,0)
  assert.ok(straight>.1)
  assert.ok(Math.abs(distance(1,1)-straight)<.002)
})

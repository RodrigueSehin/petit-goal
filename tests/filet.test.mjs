import test from 'node:test'
import assert from 'node:assert/strict'
import { GoalNet, contact, netDepth, ballDepth } from '../src/net.ts'

const near=(value,target)=>assert.ok(Math.abs(value-target)<1e-5,`${value} ≠ ${target}`)
const sizes=[[2.9,2.6],[1.25,1.1],[.825,.85]]
const rest=(net,w,h)=>net.step(w,h,0,0,0,1/60,false)

// Comparer les exemplaires d'une même couture entre toit, fond et flancs.
function seams(base,positions) {
  const first=new Map()
  let count=0
  for(let i=0;i<base.length;i+=3){
    const key=base.subarray(i,i+3).join(',')
    if(first.has(key)){
      const other=first.get(key)
      for(let axis=0;axis<3;axis++)near(positions[i+axis],positions[other+axis])
      count++
    }else first.set(key,i)
  }
  assert.ok(count>80)
}

for(const [w,h] of sizes) {
  test(`filet ${2*w} × ${h} m • le ballon atteint une poche à la hauteur du tir`,()=>{
    for(const side of [-1,1])for(const [y,z] of [[.18,0],[h-.18,w-.18],[h/2,.18-w]]){
      const net=new GoalNet(side)
      rest(net,w,h)
      const base=net.positions.slice()
      assert.equal(net.step(w,h,contact, y,z,1/60,false),0)
      assert.deepEqual(net.positions,base)
      const depth=net.step(w,h,.185, y,z,1/60,false)
      assert.ok(depth>.48&&depth<.73)
      seams(base,net.positions)
      const contactY=Math.min(h-.26,Math.max(.222,y))
      const contactZ=Math.min(w-.26,Math.max(.26-w,z))
      let far=0,center=0
      for(let i=0;i<net.positions.length;i+=3){
        if(Math.abs(side*base[i]-netDepth(w,base[i+1]/h))>1e-5)continue
        const r=Math.hypot(base[i+1]-contactY,base[i+2]-contactZ)
        const offset=side*(net.positions[i]-base[i])
        if(r<.09)center=Math.max(center,offset)
        if(r>Math.min(.85,w*.93))far=Math.max(far,offset)
      }
      near(center,depth)
      assert.ok(far<center*.58)
      assert.ok(net.step(w,h,.48, y,z,1/60,false)<0,'retour élastique du tissu')
      rest(net,w,h)
      assert.deepEqual(net.positions,base)
      assert.equal(net.dirty,true)
      rest(net,w,h)
      assert.equal(net.dirty,false,'aucun transfert de sommets à vide')
    }
  })

  test(`filet ${2*w} × ${h} m • les mailles laissent la place au ballon dans les lucarnes`,()=>{
    const radius=.423/2
    for(const [y,z] of [[.18,w-.18],[h-.18,.18-w],[h-.18,0],[.18,0]]){
      const net=new GoalNet(1)
      // Reproduit la trajectoire visuelle de scene.ts, distincte de la physique du match.
      for(const t of [.065,.09,.12,.185,.215,.24,.27,.32,.38,.46,.59,.68]){
        const pulse=net.step(w,h,t,y,z,1/60,false)
        const by=Math.min(h-.26,Math.max(.222,y-2.1*Math.max(0,t-.15)**2))
        const bx=ballDepth(w,h,by,t,pulse)
        const bz=Math.min(w-.26,Math.max(.26-w,z))
        const p=net.positions
        for(let i=0;i<p.length;i+=3){
          const d2=(p[i]-bx)**2+(p[i+1]-by)**2+(p[i+2]-bz)**2
          assert.ok(d2>=radius**2,'un sommet du filet touche l’intérieur du ballon')
        }
      }
    }
  })

  test(`filet ${2*w} × ${h} m • un poteau transmet le choc au bon côté, puis au fond`,()=>{
    for(const side of [-1,1])for(const flank of [-1,1]){
      const net=new GoalNet(side)
      rest(net,w,h)
      const base=net.positions.slice()
      assert.equal(net.step(w,h,0,h*.55,flank*w,1/60,true),0)
      const tilt=net.angle
      assert.ok(Math.abs(tilt)*h>.015)
      for(let i=0;i<base.length;i+=3){
        // Les coins au fond ne bougent pas avant l'arrivée de l'onde.
        if(Math.abs(base[i]-side*netDepth(w,base[i+1]/h))<1e-5)near(net.positions[i],base[i])
        // La face avant suit exactement la rotation du cadre.
        if(base[i]===0){
          near(net.positions[i],-Math.sin(tilt)*base[i+1])
          near(net.positions[i+1],Math.cos(tilt)*base[i+1])
        }
      }
      rest(net,w,h)
      assert.ok(Math.abs(net.angle)*h>.025&&Math.abs(net.angle)*h<.05)
      for(let j=2;j<6;j++)rest(net,w,h)
      assert.ok(net.angle*tilt<0)
      const p=net.positions
      let nearSide=0,otherSide=0
      for(let i=0;i<base.length;i+=3){
        if(Math.abs(base[i+2])<w-.001)continue
        const offset=Math.abs(p[i+2]-base[i+2])
        if(base[i+2]*flank>0)nearSide=Math.max(nearSide,offset)
        else otherSide=Math.max(otherSide,offset)
      }
      assert.ok(nearSide>.12&&nearSide>2.7*otherSide)
      seams(base,p)
      for(let j=0;j<5;j++)rest(net,w,h)
      let back=0
      for(let i=0;i<p.length;i+=3)if(Math.abs(side*base[i]-netDepth(w,base[i+1]/h))<1e-5)back=Math.max(back,side*(p[i]-base[i]))
      assert.ok(back>.09)
      for(let j=0;j<50;j++)rest(net,w,h)
      assert.deepEqual(p,base)
      near(net.angle,0)
      assert.equal(net.dirty,false)
    }
  })

  test(`filet ${2*w} × ${h} m • la barre déplace le toit à 30 et 60 images/s`,()=>{
    const results=[]
    for(const fps of [30,60]){
      const net=new GoalNet(1)
      rest(net,w,h)
      const base=net.positions.slice()
      for(let i=0;i<fps/10;i++)net.step(w,h,0,h,.04,1/fps,i===0)
      seams(base,net.positions)
      let lift=0
      for(let i=1;i<base.length;i+=3)lift=Math.max(lift,net.positions[i]-base[i])
      // La hauteur de réaction suit la profondeur de la casquette.
      const depth=netDepth(w,1)
      assert.ok(lift>.14*depth&&lift<.27*depth)
      results.push(lift)
    }
    near(results[0],results[1])
  })
}

test('filet • un changement de taille annule les vibrations et recalcule les mailles',()=>{
  const net=new GoalNet(-1)
  net.step(2.4,1.9,0,.63,-1.78,1/60,true)
  const uv=net.uv.slice()
  rest(net,.825,.85)
  assert.equal(net.resized,true)
  assert.notDeepEqual(net.uv,uv)
  const mini=new GoalNet(-1)
  rest(mini,.825,.85)
  assert.deepEqual(net.positions,mini.positions)
  assert.ok(net.indices.every(index=>index<net.positions.length/3))
  assert.ok(net.positions.every(Number.isFinite))
})

test('les petites cages ont un fond oblique, une base profonde et un sommet court',()=>{
  for(const [w,h] of sizes){
    const net=new GoalNet(1)
    rest(net,w,h)
    const depths=[0,0,0]
    for(let i=0;i<net.positions.length;i+=3){
      const y=net.positions[i+1]/h
      for(const j of [0,1,2])if(Math.abs(y-j/2)<1e-5)
        depths[j]=Math.max(depths[j],net.positions[i])
    }
    near(depths[0],.8*h)
    near(depths[1],.62*h)
    near(depths[2],.44*h)
  }
})

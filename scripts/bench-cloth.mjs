// Exécuter depuis la racine avec node --experimental-strip-types scripts/bench-cloth.mjs
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cpus,release} from 'node:os'
import {performance} from 'node:perf_hooks'
import {Vec3} from 'playcanvas'
import {bytes,sample} from './skin-sample.mjs'
import {tailoring} from '../src/tailoring.ts'
import {stridePose} from '../src/stride.ts'

const warmup=360,frames=1440,dt=1/60
const parts=['Jersey','JerseyLow','Keeper','KeeperLow','Shorts','ShortsLow','Socks','SocksLow']
const tmp=new Vec3()

function player(id,lod){
 const r=sample(id)
 const meshes=Object.fromEntries(parts.map(key=>[key,r.mesh(key)]))
 // Comme clothTargets dans le jeu, transmettre aussi les correctifs au
 // deuxième niveau et à l'autre coupe, même s'ils ne sont pas affichés.
 const targets=parts.slice(0,6).map(k=>meshes[k].morph)
 const shirt=(id===2||id===5?'Keeper':'Jersey')+lod
 const visible=[meshes[shirt],meshes['Shorts'+lod],meshes['Socks'+lod]]
 // Niveau lointain : pas de particules, comme dans le jeu au-delà de 26 m.
 return {r,visible,move:tailoring(r.entity,targets,{leger:lod==='Low',gardien:id===2||id===5}),p:{id,x:0,z:0,vx:0,vz:0}}
}

// Hors chronomètre. Les huit joueurs ont des phases décalées, et chacun
// alterne démarrage, sprint, frappe, virage, freinage et bras levés.
function prepare({r,p},frame){
 const k=(frame+p.id*30)%240,t=frame*dt
 const heading=.9*Math.sin(k*Math.PI/120),speed=5.8*Math.max(0,Math.min(1,k/20,(187-k)/13))
 p.vx=speed*Math.sin(heading);p.vz=speed*Math.cos(heading)
 p.x+=p.vx*dt;p.z+=p.vz*dt
 r.entity.setLocalPosition(p.x,0,p.z)
 r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
 stridePose(r,p,.31*Math.cos(k*Math.PI/120),t,dt,false)
 if(k<20)r.body.setLocalEulerAngles(20,0,0)
 if(k>=82&&k<100)r.limbs[Math.floor((frame+p.id*30)/240)%2].leg.setLocalEulerAngles(-88,0,0)
 if(k>=200&&k<227)for(const l of r.limbs)l.upper.setLocalEulerAngles(-132,0,0)
}

// Calcul de contrôle hors GPU. Utiliser tous les sommets des primitives
// affichées, y compris les doublures et l’encre, sans allouer par sommet.
function deform(players){
 let sum=0
 for(const actor of players)for(const m of actor.visible){
  const n=m.points.length/3
  for(let i=0;i<n;i++){
   m.point(i,tmp)
   sum+=tmp.x*.1+tmp.y+tmp.z*.01
  }
 }
 return sum
}
function stats(values){
 const sorted=values.slice().sort()
 return {mean:values.reduce((s,x)=>s+x,0)/values.length,median:sorted[Math.ceil(.5*values.length)-1],p95:sorted[Math.ceil(.95*values.length)-1]}
}
function cpuMs(){
 const {user,system}=process.threadCpuUsage()
 return (user+system)/1000
}
function recorder(){
 const timers=Array.from({length:5},()=>new Float64Array(frames))
 return {
  save(i,start,springs,matrices,stop){
   timers[0][i]=springs-start
   timers[1][i]=matrices-springs
   timers[2][i]=matrices-start
   timers[3][i]=stop-matrices
   timers[4][i]=stop-start
  },
  result(){
   const [solver,matrices,solverAndMatrices,positions,total]=timers.map(stats)
   return {solver,matrices,solverAndMatrices,positions,total}
  }
 }
}
function run(lod){
 const players=Array.from({length:8},(_,id)=>player(id,lod))
 const vertices=players.reduce((n,a)=>n+a.visible.reduce((s,m)=>s+m.points.length/3,0),0)
 const cpu=recorder(),wall=recorder(),active=new Set()
 let checksum=0
 for(let f=0;f<warmup+frames;f++){
  for(const actor of players)prepare(actor,f)
  const start=performance.now(),startCpu=cpuMs()
  // Comme dans le jeu : la couche corps, puis les ressorts du tissu.
  // Contexte du jeu (vitesse, phase, horloge, geste libre) : les étages du corps font leur vrai travail
  // (contre-rotation, clavicules, retards), sans repartir d'une coupure à chaque image.
  for(const a of players){
   a.r.apply(dt,{libre:true,coupure:f===0,vitesse:{x:a.p.vx,z:a.p.vz},phase:a.r.stride,allure:Math.min(1,Math.hypot(a.p.vx,a.p.vz)/4.65),horloge:f*dt})
   a.move(a.p,dt,a.r.stride,true)
  }
  const springs=performance.now(),springsCpu=cpuMs()
  for(const a of players)a.r.update()
  const matrices=performance.now(),matricesCpu=cpuMs()
  const result=deform(players)
  const stop=performance.now(),stopCpu=cpuMs()
  if(f<warmup)continue
  cpu.save(f-warmup,startCpu,springsCpu,matricesCpu,stopCpu)
  wall.save(f-warmup,start,springs,matrices,stop)
  checksum+=result
  for(const a of players){
   const m=a.visible[0]
   for(let j=0;j<m.values.length;j++)if(m.values[j]>0)active.add(m.morph.morph.targets[j].name)
  }
 }
 assert.ok(Number.isFinite(checksum)&&Math.abs(checksum)>1)
 for(const key of ['KickL','KickR','Lean','Overhead'])assert.ok(active.has(key),key)
 return {vertices,checksum:Math.round(checksum),cpuMs:cpu.result(),elapsedMs:wall.result()}
}
console.log(JSON.stringify({
 node:process.version,platform:process.platform,arch:process.arch,kernel:release(),cpu:cpus()[0].model,
 glbSha256:createHash('sha256').update(bytes).digest('hex'),
 players:8,frames,warmup,frameHz:60,springHz:120,high:run(''),low:run('Low')
},null,2))

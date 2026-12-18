import type { Match } from '../match.ts'
import { measuring,particleCount,trailFrames } from '../specials/rays.ts'
import { instance } from '../vfx/index.ts'

// Intervalles réels entre deux trames de jeu. Le delta du moteur peut
// être plafonné et le ralenti modifie le temps simulé.
class Samples {
  count=0
  private total=0
  private bins=new Map<number,number>()

  add(ms:number){
    if(ms<=0)return
    const key=Math.round(ms*10)
    this.total+=ms
    this.count++
    this.bins.set(key,(this.bins.get(key)??0)+1)
  }

  summary(){
    if(!this.count)return '—'
    let rank=Math.ceil(this.count*.95),p95=0
    for(const key of Array.from(this.bins.keys()).sort((a,b)=>a-b)){
      rank-=this.bins.get(key)!
      if(rank<=0){p95=key/10;break}
    }
    const decimal=(v:number)=>v.toFixed(1).replace('.',',')
    return decimal(this.count*1000/this.total)+' i/s · p95 '+decimal(p95)+' ms'
  }
}

function createMeter(){
  const meter=document.createElement('div')
  meter.id='pgBenchmark'
  meter.style.cssText='position:fixed;left:max(2vw,env(safe-area-inset-left));top:24%;z-index:10000;pointer-events:none;user-select:none;white-space:pre;padding:.4em .65em;background:#001e26dc;color:#b6ffe9;border-left:2px solid #62e1c1;border-radius:3px;font:600 clamp(10px,1.4vh,13px)/1.4 system-ui;font-variant-numeric:tabular-nums'
  document.body.append(meter)
  let match:Match|undefined,pens=false
  let series=new Samples(),trail=new Samples()
  let last=0,drawn=0,lastPaint=0,tally=-1,glare=0
  let fifth=''
  document.addEventListener('visibilitychange',()=>{last=0})

  return (m:Match,playing:boolean)=>{
    meter.hidden=!playing
    if(!playing||document.hidden){
      last=0
      return
    }
    const now=performance.now()
    if(match!==m||pens!==m.shootout){
      match=m
      pens=m.shootout
      series=new Samples()
      trail=new Samples()
      last=lastPaint=0
      tally=-1;glare=0
      instance?.pool.resetStats()
      fifth=''
    }
    if(last){
      series.add(now-last)
      if(trailFrames>drawn)trail.add(now-last)
    }
    drawn=trailFrames
    // Compteurs du système d'effets, pour relever les budgets sur chaque appareil.
    const fx=instance?.stats
    if(fx&&fx.additive>glare)glare=fx.additive
    const end=m.phase==='end'
    const shots=m.penaltyShots[0]+m.penaltyShots[1]
    const snapshot=pens&&!fifth&&m.series.history.length>=5
    if(snapshot)fifth='5 premiers tirs · '+series.summary()
    if(shots!==tally||snapshot||end&&last||!end&&now-lastPaint>=400){
      tally=shots
      lastPaint=now
      const header=(pens?'Pénos · '+shots+' tir'+(shots===1?'':'s'):'Jeu')+' · '+series.summary()
      const details=pens?fifth:particleCount+' particules · '+trail.count+' img · '+trail.summary()
      const effects=fx&&instance?'\nEffets · '+fx.particles+' part. · pointe '+fx.peak+' · '+fx.refused+' refus · additif max '+
        Math.round(glare*100)+' % · '+(instance.quality.tier==='high'?'Élevée':'Économie'):''
      meter.textContent=(details?header+'\n'+details:header)+effects
    }
    last=end?0:now
  }
}

// Option locale uniquement. Aucun stockage, aucune requête réseau.
let record:ReturnType<typeof createMeter>|undefined
export function benchmark(m:Match,playing:boolean){
  if(!measuring||!playing&&!record)return
  record??=createMeter()
  record(m,playing)
}

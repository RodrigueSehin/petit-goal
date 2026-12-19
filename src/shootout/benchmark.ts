import type { Match } from '../match.ts'
import { bi,english } from '../i18n.ts'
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

  snapshot(){
    if(!this.count)return null
    let rank=Math.ceil(this.count*.95),p95=0
    for(const key of Array.from(this.bins.keys()).sort((a,b)=>a-b)){
      rank-=this.bins.get(key)!
      if(rank<=0){p95=key/10;break}
    }
    return {fps:this.count*1000/this.total,p95}
  }
}
function summary(sample:ReturnType<Samples['snapshot']>){
  if(!sample)return '—'
  const decimal=(v:number)=>v.toFixed(1).replace('.',bi(',','.'))
  return decimal(sample.fps)+bi(' i/s',' fps')+' · p95 '+decimal(sample.p95)+' ms'
}

function createMeter(){
  const meter=document.createElement('div')
  meter.id='pgBenchmark'
  meter.style.cssText='position:fixed;left:max(2vw,env(safe-area-inset-left));top:24%;z-index:10000;pointer-events:none;user-select:none;white-space:pre;padding:.4em .65em;background:#001e26dc;color:#b6ffe9;border-left:2px solid #62e1c1;border-radius:3px;font:600 clamp(10px,1.4vh,13px)/1.4 system-ui;font-variant-numeric:tabular-nums'
  document.body.append(meter)
  let match:Match|undefined,pens=false
  let series=new Samples(),trail=new Samples()
  let last=0,drawn=0,lastPaint=0,tally=-1,glare=0
  let fifth:ReturnType<Samples['snapshot']>|undefined
  let paintedEnglish=english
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
      fifth=undefined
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
    const snapshot=pens&&fifth===undefined&&m.series.history.length>=5
    if(snapshot)fifth=series.snapshot()
    if(shots!==tally||snapshot||end&&last||!end&&now-lastPaint>=400||paintedEnglish!==english){
      paintedEnglish=english
      tally=shots
      lastPaint=now
      const header=(pens?bi('Pénos','Penalties')+' · '+shots+bi(' tir',' kick')+(shots===1?'':'s'):bi('Jeu','Play'))+' · '+summary(series.snapshot())
      const details=pens?(fifth===undefined?'':bi('5 premiers tirs','First 5 kicks')+' · '+summary(fifth)):
        particleCount+bi(' particules · ',' particles · ')+trail.count+bi(' img · ',' frames · ')+summary(trail.snapshot())
      const effects=fx&&instance?bi('\nEffets · ','\nEffects · ')+fx.particles+bi(' part. · pointe ',' particles · peak ')+fx.peak+' · '+fx.refused+bi(' refus · additif max ',' skipped · max additive ')+
        Math.round(glare*100)+bi(' % · ','% · ')+(instance.quality.tier==='high'?bi('Élevée','High'):bi('Économie','Low')):''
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

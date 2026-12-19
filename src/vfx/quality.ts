import {bi} from '../i18n.ts'
// Réglage de qualité des effets. Auto choisit selon l'appareil puis
// baisse si le débit chute. « Réduire les effets » est indépendant :
// il coupe secousses, éclairs et ralentis sans toucher au nombre de particules.
export type Level='auto'|'high'|'low'
export type Tier='high'|'low'
export type Budget={
  /** Particules vivantes au plus. */ particles:number
  /** Rubans de sillage simultanés. */ ribbons:number
  /** Points gardés par ruban. */ points:number
  /** Part de l'écran couverte par du mélange additif, au plus. */ additive:number
  /** Multiplicateur du nombre de particules demandé par une recette. */ density:number
  /** Effets de tribune (drapeaux, papiers, flashs). */ crowd:number
}
export const BUDGETS:Record<Tier,Budget>={
  high:{particles:640,ribbons:4,points:28,additive:.2,density:1,crowd:1},
  low:{particles:224,ribbons:2,points:16,additive:.09,density:.5,crowd:.35}
}
export const LEVELS:Level[]=['auto','high','low']
export const LABELS:Record<Level,string>={
  auto:'Auto',
  get high(){return bi('Élevée','High')},
  get low(){return bi('Économie','Low')}
}
export const qualityKey='pg.effects.quality'

export type Device={mobile:boolean;cores:number;memory:number}
/** Premier choix d'Auto, avant toute mesure. */
export function deviceTier(d:Device):Tier{
  return d.mobile&&(d.cores<=4||d.memory<=4)?'low':'high'
}

/** Seul le tampon 3D est allégé. Les contrôles et le calque 2D gardent leur résolution. */
export function renderScale(width:number,height:number,dpr:number,mobile:boolean,slow:boolean){
  const scale=Math.min(dpr,mobile?1.42:1.75,Math.sqrt((mobile?1170000:2380000)/(width*height)))
  return mobile&&slow&&scale>1?Math.max(1,scale*.85):scale
}

// Fenêtres de 90 images. Une image « lente » dépasse 20 ms, soit moins
// de 50 images par seconde. Deux fenêtres lentes de suite font baisser
// la qualité. On ne remonte qu'après douze fenêtres propres, deux fois
// au plus par partie, pour éviter le va-et-vient.
const WINDOW=90,SLOW=20,DROP=.4,CLEAN=.03
export function createQuality(level:Level,device:Device){
  let tier:Tier=level==='auto'?deviceTier(device):level
  let frames=0,slow=0,bad=0,good=0,raises=0,reduced=false,constrained=false
  const state={
    get level(){return level},
    get tier(){return tier},
    // Un téléphone démarrant en Économie peut très bien tenir la cadence.
    // Ne baisser sa résolution qu'après deux fenêtres lentes mesurées.
    get lowerResolution(){return constrained&&device.mobile},
    get budget(){return BUDGETS[tier]},
    get reduced(){return reduced},
    set reduced(v:boolean){reduced=v},
    set(next:Level){
      level=next;tier=next==='auto'?deviceTier(device):next
      frames=slow=bad=good=raises=0
      constrained=false
    },
    /** À appeler une fois par image affichée, avec son intervalle réel en millisecondes. */
    sample(ms:number){
      if(level!=='auto'||ms<=0||ms>250)return
      frames++
      if(ms>SLOW)slow++
      if(frames<WINDOW)return
      const part=slow/frames
      frames=slow=0
      if(!constrained){
        bad=part>DROP?bad+1:0
        if(bad>=2){tier='low';constrained=true;bad=good=0}
      }else{
        good=part<CLEAN?good+1:0
        if(good>=12&&raises<2){tier=deviceTier(device);constrained=false;raises++;good=bad=0}
      }
    }
  }
  return state
}
export type Quality=ReturnType<typeof createQuality>

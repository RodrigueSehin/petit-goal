// Caméra et temps des effets : secousse, resserrement du champ, arrêt
// sur image et ralenti de rendu passent tous par ce module, avec des
// intensités nommées et une limite par seconde. Rien ici ne touche à
// l'horloge de la simulation. Module pur.
export type Force='light'|'medium'|'strong'
// Secousse : « trauma » ajouté, l'amplitude suit son carré (Eiserloh, GDC 2016).
export const SHAKE:Record<Force,number>={light:.22,medium:.38,strong:.58}
// Resserrement du champ, en part de l'angle.
export const PUNCH:Record<Force,number>={light:.012,medium:.023,strong:.038}
// Arrêt sur image, en secondes : deux, trois et cinq images à 60 Hz.
export const STOP:Record<Force,number>={light:.034,medium:.05,strong:.083}
export const LIMITS={
  /** Trauma au plus, et pertes par seconde. */ trauma:.8,decay:1.9,
  /** Déclenchements de secousse et d'arrêt sur image par seconde. */ shakes:2,stops:1,
  /** Éclairs par seconde. WCAG 2.3.1 en tolère trois : on s'arrête à deux. */ flashes:2,
  /** Décalage maximal en mètres à 24 m de la caméra, et roulis en degrés. */ metres:.16,roll:1.1,
  /** En vue de dessus, la secousse est réduite et sans roulis. */ top:.35,
  /** Durée du resserrement. */ punch:.3
}
// Bruit de gradient à une dimension, indépendant de tout générateur.
const gradient=(i:number)=>Math.sin(i*157.31+12.987)*1.85
function noise(t:number){
  const n=Math.floor(t),x=t-n
  const w=x*x*x*(x*(6*x-15)+10)
  return gradient(n)*x*(1-w)+gradient(n+1)*(x-1)*w
}
export function createFeel(){
  // État dans un tableau typé : une variable de fermeture en virgule
  // flottante coûterait une allocation à chaque écriture.
  const s=new Float64Array(8)
  const TRAUMA=0,CLOCK=1,ZOOM=2,AGE=3,HOLD=4,SLOW=5,LEFT=6,REFUSED=7
  s[AGE]=1;s[SLOW]=1
  let reduced=false
  // Horodatages des derniers déclenchements, pour les limites par seconde.
  const shakes=new Float64Array(LIMITS.shakes).fill(-9),stops=new Float64Array(LIMITS.stops).fill(-9)
  const flashes=new Float64Array(LIMITS.flashes).fill(-9)
  function allow(log:Float64Array){
    let oldest=0
    for(let i=1;i<log.length;i++)if(log[i]<log[oldest])oldest=i
    if(s[CLOCK]-log[oldest]<1){s[REFUSED]++;return false}
    log[oldest]=s[CLOCK]
    return true
  }
  const out={dx:0,dy:0,roll:0,fov:1}
  return {
    get trauma(){return s[TRAUMA]},
    /** Secondes d'image figée restantes. */
    get hold(){return s[HOLD]},
    /** Facteur de temps appliqué aux effets (1 = normal). */
    get slow(){return s[SLOW]},
    get refused(){return s[REFUSED]},
    get clock(){return s[CLOCK]},
    set reduced(v:boolean){
      reduced=v
      if(v){s[TRAUMA]=0;s[HOLD]=0;s[SLOW]=1;s[LEFT]=0;s[AGE]=1}
    },
    get reduced(){return reduced},
    shake(force:Force){
      if(reduced||!allow(shakes))return false
      s[TRAUMA]=Math.min(LIMITS.trauma,s[TRAUMA]+SHAKE[force])
      return true
    },
    punch(force:Force){
      if(reduced)return false
      s[ZOOM]=PUNCH[force];s[AGE]=0
      return true
    },
    stop(force:Force){
      if(reduced||!allow(stops))return false
      s[HOLD]=STOP[force]
      return true
    },
    /** À appeler avant tout éclair lumineux large. Faux : ne pas le dessiner. */
    flash(){
      return !reduced&&allow(flashes)
    },
    /** Ralenti des effets seulement, pendant `seconds` de temps réel. */
    slowFor(factor:number,seconds:number){
      if(reduced)return false
      s[SLOW]=Math.max(.2,Math.min(1,factor));s[LEFT]=seconds
      return true
    },
    update(dt:number){
      s[CLOCK]+=dt
      s[TRAUMA]=Math.max(0,s[TRAUMA]-LIMITS.decay*dt)
      s[AGE]=Math.min(1,s[AGE]+dt/LIMITS.punch)
      s[HOLD]=Math.max(0,s[HOLD]-dt)
      if(s[LEFT]>0&&(s[LEFT]-=dt)<=0)s[SLOW]=1
    },
    /** Décalage de caméra pour cette image : mètres dans le plan de l'image, roulis en degrés, facteur de champ. */
    offset(top:boolean){
      const k=s[TRAUMA]*s[TRAUMA]*(top?LIMITS.top:1),t=s[CLOCK]*38
      out.dx=noise(t)*k*LIMITS.metres
      out.dy=noise(t+39)*k*LIMITS.metres
      out.roll=top?0:noise(t+14)*k*LIMITS.roll
      out.fov=1-s[ZOOM]*Math.sin(Math.PI*s[AGE])
      return out
    },
    reset(){s[TRAUMA]=0;s[HOLD]=0;s[SLOW]=1;s[LEFT]=0;s[AGE]=1;s[REFUSED]=0;shakes.fill(-9);stops.fill(-9);flashes.fill(-9)}
  }
}
export type Feel=ReturnType<typeof createFeel>

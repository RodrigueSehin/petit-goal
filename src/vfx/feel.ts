// Caméra et temps des effets : secousse, resserrement du champ, arrêt
// sur image et ralenti de rendu passent tous par ce module, avec des
// intensités nommées et une limite par seconde. Rien ici ne touche à
// l'horloge de la simulation. Module pur.
export type Force='light'|'medium'|'strong'
// Secousse : « trauma » ajouté, l'amplitude suit son carré (Eiserloh, GDC 2016).
// Réglé sur clips : sous 0,4 le carré ne déplace pas un pixel en 960 × 540.
export const SHAKE:Record<Force,number>={light:.44,medium:.6,strong:.78}
// Resserrement du champ, en part de l'angle.
export const PUNCH:Record<Force,number>={light:.014,medium:.026,strong:.04}
// Arrêt sur image, en secondes : deux, trois et cinq images à 60 Hz,
// moins deux millièmes pour qu'un arrondi n'ajoute pas une image.
export const STOP:Record<Force,number>={light:.0313,medium:.048,strong:.0813}
export const LIMITS={
  /** Trauma au plus, et pertes par seconde : une secousse forte s'éteint en 0,28 s. */ trauma:.9,decay:2.8,
  /** Déclenchements de secousse et d'arrêt sur image par seconde. */ shakes:2,stops:1,
  /** Éclairs par seconde. WCAG 2.3.1 en tolère trois : on s'arrête à deux. */ flashes:2,
  /** Décalage maximal en mètres à 24 m de la caméra, et roulis en degrés. */ metres:.16,roll:.7,
  /** En vue de dessus, la secousse est réduite et sans roulis. */ top:.35,
  /** Durée du resserrement. */ punch:.3,
  /** Durée d'une secousse dirigée : un aller dans l'axe du choc, puis le retour. */ kick:.24,
  /** Plafond d'un arrêt en images, par seconde demandée : il finit même si le pas de la scène est nul ou ralenti. */ frames:150
}
// Bruit de gradient à une dimension, indépendant de tout générateur.
const gradient=(i:number)=>Math.sin(i*157.31+12.987)*1.85
function noise(t:number){
  const n=Math.floor(t),x=t-n
  const w=x*x*x*(x*(6*x-15)+10)
  return gradient(n)*x*(1-w)+gradient(n+1)*(x-1)*w
}
const clamp=(x:number,a:number,b:number)=>x<a?a:x>b?b:x
export function createFeel(){
  // État dans un tableau typé : une variable de fermeture en virgule
  // flottante coûterait une allocation à chaque écriture.
  const s=new Float64Array(20)
  const TRAUMA=0,CLOCK=1,ZOOM=2,AGE=3,HOLD=4,SLOW=5,LEFT=6,REFUSED=7,
    // Arrêt sur image : 1 = demandé pendant cette image, 2 = image de l'impact en cours d'affichage.
    FRESH=8,FRAMES=9,
    // Secousse dirigée : direction × amplitude dans le plan de l'image, et âge.
    KX=10,KY=11,KAGE=12,
    // Secousse pilotée de l'extérieur (réalisation des tirs au but) : niveau, phase, état de la demande.
    EXT=13,PHASE=14,GATE=15,CALLED=16
  s[AGE]=1;s[SLOW]=1;s[KAGE]=1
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
  // L'image de l'impact est montrée, puis tenue : l'arrêt ne commence qu'à l'image suivante.
  const holding=()=>s[FRESH]===0&&s[HOLD]>0
  function calm(){
    s[TRAUMA]=0;s[HOLD]=0;s[SLOW]=1;s[LEFT]=0;s[AGE]=1;s[FRESH]=0;s[FRAMES]=0
    s[KX]=0;s[KY]=0;s[KAGE]=1;s[EXT]=0;s[GATE]=0;s[CALLED]=0
  }
  const out={dx:0,dy:0,roll:0,fov:1}
  return {
    get trauma(){return s[TRAUMA]},
    /**
     * Secondes d'image figée restantes. Lu après `offset` pendant l'image
     * même de la demande, rend zéro : cette image-là (l'impact) doit être
     * dessinée, c'est elle qui reste à l'écran pendant l'arrêt.
     */
    get hold(){return s[FRESH]===2?0:s[HOLD]},
    /** Vrai : cette image ne doit pas être rendue (la précédente reste à l'écran). */
    get held(){return holding()},
    /** Facteur de temps appliqué aux effets (1 = normal, 0 pendant un arrêt sur image). */
    get slow(){return holding()?0:s[SLOW]},
    get refused(){return s[REFUSED]},
    get clock(){return s[CLOCK]},
    set reduced(v:boolean){
      reduced=v
      if(v)calm()
    },
    get reduced(){return reduced},
    /**
     * Secousse. Sans direction : bruit dans le plan de l'image et léger
     * roulis. Avec `right`,`up` (axe du choc dans le plan de l'image, norme
     * libre) : un seul aller-retour dans cet axe, sans roulis.
     */
    shake(force:Force,right=0,up=0){
      if(reduced||!allow(shakes))return false
      const l=Math.sqrt(right*right+up*up)
      if(l>1e-6){
        const a=SHAKE[force]*SHAKE[force]*LIMITS.metres/l
        s[KX]=right*a;s[KY]=up*a;s[KAGE]=0
        // Un reste de bruit, pour que le retour ne soit pas mécanique.
        s[TRAUMA]=Math.min(LIMITS.trauma,s[TRAUMA]+SHAKE[force]*.45)
      }else s[TRAUMA]=Math.min(LIMITS.trauma,s[TRAUMA]+SHAKE[force])
      return true
    },
    /**
     * Secousse dont l'enveloppe vient d'ailleurs (cinéma des tirs au but) :
     * à rappeler à chaque image avec le niveau 0–1 et l'horloge de la
     * demande. Le départ compte dans la limite par seconde.
     */
    drive(level:number,phase:number){
      s[CALLED]=1
      if(reduced||!(level>0)){s[GATE]=0;s[EXT]=0;return false}
      if(s[GATE]===0)s[GATE]=allow(shakes)?1:2
      if(s[GATE]!==1)return false
      s[EXT]=level>1?1:level;s[PHASE]=phase
      return true
    },
    punch(force:Force){
      if(reduced)return false
      const now=s[AGE]<1?s[ZOOM]*Math.sin(Math.PI*s[AGE]):0
      if(now>0){
        // Un resserrement en cours repart de sa valeur, sans saut du champ.
        s[ZOOM]=Math.max(s[ZOOM],PUNCH[force])
        s[AGE]=Math.asin(Math.min(1,now/s[ZOOM]))/Math.PI
      }else{s[ZOOM]=PUNCH[force];s[AGE]=0}
      return true
    },
    stop(force:Force){
      if(reduced||!allow(stops))return false
      s[HOLD]=STOP[force];s[FRESH]=1;s[FRAMES]=Math.ceil(STOP[force]*LIMITS.frames)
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
      // Une demande extérieure qui n'est plus rappelée s'éteint.
      if(!s[CALLED])s[GATE]=0
      s[CALLED]=0;s[EXT]=0
      if(s[FRESH]){s[FRESH]=0;return}
      if(s[HOLD]>0){
        // Secousse et resserrement attendent la fin de l'arrêt : ils se jouent après lui.
        s[HOLD]=--s[FRAMES]<=0?0:Math.max(0,s[HOLD]-dt)
        if(s[HOLD]>0)return
      }
      s[TRAUMA]=Math.max(0,s[TRAUMA]-LIMITS.decay*dt)
      s[AGE]=Math.min(1,s[AGE]+dt/LIMITS.punch)
      s[KAGE]=Math.min(1,s[KAGE]+dt/LIMITS.kick)
      if(s[LEFT]>0&&(s[LEFT]-=dt)<=0)s[SLOW]=1
    },
    /** Décalage de caméra pour cette image : mètres dans le plan de l'image, roulis en degrés, facteur de champ. */
    offset(top:boolean){
      if(s[FRESH]===1)s[FRESH]=2
      const scale=top?LIMITS.top:1,t=s[CLOCK]*38,p=s[PHASE]*45
      const k=s[TRAUMA]*s[TRAUMA]*scale,e=s[EXT]*SHAKE.strong*SHAKE.strong*scale
      // Aller rapide dans l'axe du choc, retour amorti.
      const u=s[KAGE],push=u<1?Math.sin(Math.PI*Math.sqrt(u))*(1-u)*scale*1.6:0
      const m=LIMITS.metres
      // « + 0 » : jamais de zéro négatif au repos.
      out.dx=clamp((noise(t)*k+noise(p)*e)*m+s[KX]*push,-m,m)+0
      out.dy=clamp((noise(t+39)*k+noise(p+39)*e)*m+s[KY]*push,-m,m)+0
      out.roll=top?0:clamp((noise(t+14)*k+noise(p+14)*e)*LIMITS.roll,-LIMITS.roll,LIMITS.roll)+0
      out.fov=1-s[ZOOM]*Math.sin(Math.PI*s[AGE])
      return out
    },
    reset(){calm();s[REFUSED]=0;shakes.fill(-9);stops.fill(-9);flashes.fill(-9)}
  }
}
export type Feel=ReturnType<typeof createFeel>

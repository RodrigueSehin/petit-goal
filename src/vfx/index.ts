// Système d'effets commun, côté navigateur. scene.ts l'appelle une fois
// par image : le moteur (moteur.ts) lit les moments du match et fait
// vivre particules et rubans ; ici on applique caméra et temps, on
// envoie les deux lots de sommets et on tient le réglage de qualité.
import * as pc from 'playcanvas'
import type { Match } from '../match.ts'
import { preferences } from '../shootout/desk.ts'
import { createQuality,qualityKey,LEVELS,type Level } from './quality.ts'
import { makeView } from './build.ts'
import { createBatches } from './batch.ts'
import { createEngine,type Options } from './moteur.ts'
import type { Stage } from './catalogue.ts'
import { createEcran } from './ecran.ts'

const stored=():Level=>{
  try{const v=localStorage.getItem(qualityKey) as Level|null;return v&&LEVELS.includes(v)?v:'auto'}catch{return 'auto'}
}
/** Dernier système créé, pour les options, le compteur de mesure et le banc de tournage. */
export let instance:ReturnType<typeof createVfx>|null=null

export function createVfx(app:pc.Application,cam:pc.Entity){
  const mobile=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0
  const device={mobile,cores:navigator.hardwareConcurrency||4,memory:(navigator as {deviceMemory?:number}).deviceMemory??8}
  const quality=createQuality(stored(),device)
  const batches=createBatches(app,quality.tier==='low')
  const engine=createEngine(quality)
  const ecran=createEcran()
  const {pool,ribbons,feel,stats,ctx}=engine
  const view=makeView()
  const media=matchMedia('(prefers-reduced-motion:reduce)')
  const dusk=app.graphicsDevice.scope.resolve('pgNight')
  const right=new pc.Vec3(),up=new pc.Vec3(),forward=new pc.Vec3()
  const o:Options={}
  let fresh=false,before=0,shown=true
  // Une image sans appel (menu, galerie, vestiaire) ne doit pas garder les effets du match.
  app.on('prerender',()=>{
    if(!fresh){batches.visible=false;ecran.hide()}
    fresh=false
  })
  const api={
    pool,ribbons,feel,quality,stats,ctx,engine,
    /** Masque ou montre tous les effets (mesure de couverture du banc de tournage). */
    // Rendu de mesure (banc de tournage) : au retour, l'image suivante garde ses effets
    // même si aucune image de match n'est passée entre-temps.
    visible(on:boolean){shown=on;batches.visible=on;ecran.visible(on);if(on)fresh=true},
    setLevel(level:Level){
      quality.set(level)
      try{localStorage.setItem(qualityKey,level)}catch{}
    },
    clear:engine.clear,
    /**
     * Une image d'effets. Rend vrai si l'image doit rester figée
     * (arrêt sur image au rendu : la simulation, elle, a déjà avancé).
     */
    frame(m:Match,dt:number,options:{goal?:number;quiet?:boolean;top?:boolean;charge?:number},stage?:Stage){
      const now=performance.now()
      if(before&&dt>0)quality.sample(now-before)
      before=now
      o.goal=options.goal;o.quiet=options.quiet;o.top=options.top;o.charge=options.charge;o.scene=stage
      o.night=(dusk.value as number)>.64;o.portrait=innerWidth<innerHeight;o.reduced=preferences.motion||media.matches
      engine.step(m,dt,o)
      // Caméra : secousse et resserrement, après le cadrage de la scène.
      const camera=cam.camera!
      const shift=feel.offset(ctx.top)
      if(shift.dx||shift.dy)cam.translateLocal(shift.dx,shift.dy,0)
      if(shift.roll)cam.rotateLocal(0,0,shift.roll)
      if(shift.fov!==1)camera.fov*=shift.fov
      const eye=cam.getPosition()
      right.copy(cam.right);up.copy(cam.up);forward.copy(cam.forward)
      view.ex=eye.x;view.ey=eye.y;view.ez=eye.z
      view.rx=right.x;view.ry=right.y;view.rz=right.z;view.ux=up.x;view.uy=up.y;view.uz=up.z
      view.fx=forward.x;view.fy=forward.y;view.fz=forward.z
      view.w=innerWidth;view.h=innerHeight
      const vertical=camera.horizontalFov?camera.fov/Math.max(.01,camera.aspectRatio):camera.fov
      view.focal=innerHeight/(2*Math.tan(vertical*Math.PI/360))
      engine.draw(view,batches.ink.batch,batches.glow.batch)
      if(shown){batches.visible=true;batches.ink.flush();batches.glow.flush()}
      if(!options.quiet)ecran.frame(ctx,camera,shown)
      fresh=true
      return feel.held
    }
  }
  instance=api
  return api
}

import * as pc from 'playcanvas'
import { type Match } from './match'
import type { Caption } from './sound'
import { clamp,type Layer,type Point } from './vfx/calque/calque.ts'
import { createJeu } from './vfx/calque/jeu.ts'
import { createSpeciales } from './vfx/calque/speciales.ts'
import { penalties } from './vfx/calque/penalties.ts'
import { buts } from './vfx/calque/buts.ts'
import { createInterface } from './vfx/calque/interface.ts'

// Calque 2D par-dessus la 3D. Il ne connaît pas la profondeur : on n'y
// garde que ce qui appartient à l'écran. Les effets du terrain vivent
// dans src/vfx. Chaque famille dessine sa part (src/vfx/calque).
export function createEffects(cam:pc.CameraComponent,rigs:{entity:pc.Entity;head:pc.Entity}[]){
  const c=(document.getElementById('effects') as HTMLCanvasElement).getContext('2d')!
  const world=new pc.Vec3(),screen=new pc.Vec3()
  const project=([x,y,z]:Point)=>{
    cam.worldToScreen(world.set(x,y,z),screen)
    return {x:screen.x,y:screen.y}
  }
  const jeu=createJeu(),speciales=createSpeciales(),ecran=createInterface()
  const l={c,project,rigs,partner:-1,speech:null} as unknown as Layer
  return (m:Match,dt:number,speech:Caption|null,charge:number,time:number,goal:number,reset:boolean,slide?:{x:number,z:number,drop:number,glide:number},contact?:Point,lesson?:number,partner=-1)=>{
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.5), k=clamp(h/740,.63,1.4)
    if(c.canvas.width!==Math.floor(w*dpr)||c.canvas.height!==Math.floor(h*dpr)){
      c.canvas.width=Math.floor(w*dpr);c.canvas.height=Math.floor(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    if(reset||m.restartKind){jeu.reset();speciales.reset()}
    l.m=m;l.dt=dt;l.time=time;l.goal=goal;l.charge=charge;l.w=w;l.h=h;l.k=k
    l.slide=slide;l.contact=contact;l.lesson=lesson;l.partner=partner;l.speech=speech
    jeu.reperes(l)
    speciales.draw(l)
    penalties(l)
    jeu.poussiere(l)
    buts(l)
    ecran.bulles(l)
  }
}

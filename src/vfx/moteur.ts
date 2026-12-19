// Cœur du système d'effets, sans DOM ni PlayCanvas : il lit les moments
// du match, appelle les familles, fait vivre particules et rubans et
// écrit les sommets. index.ts l'habille pour le navigateur ; les tests
// le font tourner tel quel sous Node.
import type { Match } from '../match.ts'
import { createPool } from './pool.ts'
import { createRibbons } from './ribbons.ts'
import { createFeel } from './feel.ts'
import { createMoments,kindIndex } from './moments.ts'
import { makeRng } from './rng.ts'
import type { Quality } from './quality.ts'
import { build,type Batch,type Stats,type View } from './build.ts'
import { uv } from './atlas.ts'
import { familles,recette,cue,expire,type Ctx,type At,type Stage } from './catalogue.ts'
import './formes.ts'
import './familles/index.ts'

export type Options={
  /** Âge du but affiché, 0 hors but. */ goal?:number
  /** Prise de vue sans effets (galerie, études). */ quiet?:boolean
  top?:boolean;night?:boolean;portrait?:boolean;charge?:number;reduced?:boolean
  /** Mise en scène ; absente dans les tests du moteur seul. */ scene?:Stage
}
const blank=():Stage=>({view:1,hero:-1,variant:0,bx:0,by:0,bz:0,slide:false,slideX:0,slideZ:0,penalty:false,demo:-1,lesson:-1,partner:-1,trauma:0,takeAge:0})
export type EngineStats=Stats&{particles:number;peak:number;refused:number;moments:number;ribbons:number}

export function createEngine(quality:Quality){
  const pool=createPool(),ribbons=createRibbons(),feel=createFeel(),moments=createMoments(),rng=makeRng(7)
  const stats:EngineStats={ink:0,glow:0,additive:0,capped:0,particles:0,peak:0,refused:0,moments:0,ribbons:0}
  const at:At={x:0,y:0,z:0,dx:0,dy:0,dz:0,r:1,g:1,b:1,r2:1,g2:1,b2:1,power:1,scale:1,id:-1}
  let last:Match|null=null
  const state=new Float64Array(3)
  const ctx:Ctx={
    pool,ribbons,feel,rng,budget:quality.budget,m:null as unknown as Match,dt:0,time:0,
    night:false,top:true,portrait:false,reduced:false,goal:0,charge:0,scene:blank(),
    n:count=>count<=0?0:Math.max(1,Math.round(count*ctx.budget.density)),
    cue,
    play(name,where){
      const r=recette(name)
      if(r)r(ctx,where)
    },
    at(){
      at.x=at.y=at.z=at.dx=at.dy=at.dz=0;at.r=at.g=at.b=at.r2=at.g2=at.b2=1;at.power=at.scale=1;at.id=-1
      return at
    }
  }
  function clear(){
    pool.clear();ribbons.clear();feel.reset()
    const all=familles()
    for(let i=0;i<all.length;i++)all[i].reset?.()
  }
  return {
    pool,ribbons,feel,moments,rng,stats,ctx,clear,
    get time(){return ctx.time},
    /** Avance les effets d'une image : moments, familles, particules, rubans. */
    step(m:Match,dt:number,o:Options){
      const budget=quality.budget
      pool.setLimit(budget.particles);ribbons.setLimit(budget.ribbons,budget.points)
      const reduced=!!o.reduced
      feel.reduced=quality.reduced=reduced
      if(m!==last){
        // La réalisation des tirs au but et la reprise affichent une copie du
        // match : même ballon, même score. Seul un vrai changement de partie
        // vide les effets.
        const b=m.ball,total=m.score[0]+m.score[1]+m.penaltyScore[0]+m.penaltyScore[1]
        const same=last!==null&&total===state[2]&&Math.abs(b.x-state[0])+Math.abs(b.z-state[1])<4
        last=m
        if(!same)clear()
        moments.adopt(m,same)
      }
      state[0]=m.ball.x;state[1]=m.ball.z;state[2]=m.score[0]+m.score[1]+m.penaltyScore[0]+m.penaltyScore[1]
      feel.update(dt)
      const step=dt*feel.slow
      ctx.budget=budget;ctx.m=m;ctx.dt=step;ctx.time+=step;ctx.reduced=reduced
      ctx.night=!!o.night;ctx.top=o.top!==false;ctx.portrait=!!o.portrait;ctx.goal=o.goal??0;ctx.charge=o.charge??0
      if(o.scene)ctx.scene=o.scene
      else{ctx.scene.bx=m.ball.x;ctx.scene.by=m.ball.y;ctx.scene.bz=m.ball.z}
      expire()
      const all=familles()
      if(!o.quiet){
        const count=moments.read(m,dt)
        stats.moments=count
        for(let i=0;i<count;i++){
          const moment=moments.list[i]
          for(let j=0;j<all.length;j++){
            const on=all[j].on
            if(!on)continue
            // Même graine sur les deux appareils : type et rang du moment. Le joueur
            // n'y entre pas : l'invité ne reçoit pas toujours le dernier tireur.
            rng.seed(kindIndex(moment.kind)+1,moment.serial+1,17)
            on(ctx,moment)
          }
        }
        for(let j=0;j<all.length;j++)all[j].frame?.(ctx)
      }
      pool.update(step);ribbons.update(step)
    },
    /** Écrit les sommets pour la caméra donnée et met les compteurs à jour. */
    draw(view:View,ink:Batch,glow:Batch){
      build(pool,ribbons,view,uv,quality.budget.additive,ctx.time,ink,glow,stats)
      stats.particles=pool.count;stats.peak=pool.peak;stats.refused=pool.refused
      let open=0
      for(let i=0;i<ribbons.list.length;i++)if(ribbons.list[i].key>=0)open++
      stats.ribbons=open
    }
  }
}
export type Engine=ReturnType<typeof createEngine>

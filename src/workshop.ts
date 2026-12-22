import { celebrationVariants } from './celebration.ts'
import { Match } from './match.ts'
import { english } from './i18n.ts'

// Plans fixes du mode de développement. Les valeurs sont exprimées en secondes.
const poses=[
  ['Jeu','match',0],['Course','run',0],['Parade','save',1.2],['Prise','save',0],['Péno','penalty',0],['Frappe','penalty',.76],
  ['Touche','throw',0],['Élan','throw',.19],['Lâcher','throw',.44],
  ['Filet','goal',.18],['Mini','mini',.18],['Éclat','goal',.72],['Saut','goal',1.1],['Glisse','goal',1.95],['Finale','goal',2.85],
  ...celebrationVariants.slice(1).map(({name,time})=>[name,'goal',time] as const),
] as const

const poseNames:Record<typeof poses[number][0],string>={
  Jeu:'Match',Course:'Run',Parade:'Save',Prise:'Catch',Péno:'Penalty',Frappe:'Shot',
  Touche:'Throw-in',Élan:'Wind-up',Lâcher:'Release',Filet:'Net',Mini:'Mini',Éclat:'Flash',
  Saut:'Jump',Glisse:'Slide',Finale:'Finale',Glissade:'Knee slide','Poing levé':'Fist pump',Avion:'Plane',
  'Pas croisés':'Cross steps','En cadence':'In sync','Coupé-décalé':'Coupé-décalé'
}

export function workshop(){
  return poses.map(([name,kind,t])=>({
    get name(){return english?poseNames[name]:name},
    preview:kind==='goal'||kind==='mini'?t:0,
    variant:Math.max(0,celebrationVariants.findIndex(v=>v.name===name)),
    runner:kind==='run',
    stepIn:kind==='penalty'?t:0,
    create(){
      const game=new Match({difficulty:1,rule:kind==='mini'||kind==='throw'?'mini':'timed',control:'team',seed:7})
      if(kind==='penalty'){game.startShootoutForTesting();game.series.skip();game.update(1/120)}
      if(kind==='save'){
        // Tir réel vers Yvan, figé au premier contact.
        for(const p of game.players)if(!game.isKeeper(p.id))
          Object.assign(p,{x:p.id-2,z:p.id%2?6:-6,think:3})
        game.owner=-1
        const speed=16.5/Math.hypot(8,t)
        Object.assign(game.ball,{x:8-game.pitch.halfLength,z:0,vx:-8*speed,vz:t*speed,vy:2.5})
        for(let j=0;j<160&&!game.events.includes('save');j++)game.update(1/120)
      }
      if(kind==='throw'){
        game.startThrowForTesting(-1)
        for(let j=0;j<Math.round(t*120);j++)
          game.update(1/120,{pass:true,shoot:false,swap:false,sprint:false,x:0,z:0})
      }
      if(kind==='run'){
        for(const p of game.players)if(p.id!==0&&!game.isKeeper(p.id))
          Object.assign(p,{x:p.id*2,z:-7,think:4})
        Object.assign(game.players[0],{x:-7,z:1})
        Object.assign(game.ball,{x:-6.5,z:1})
      }
      if(kind==='goal'||kind==='mini'){
        game.phase='goal';game.score[0]=1;game.scorer=0;game.goalPlayer=1;game.owner=-1
        Object.assign(game.ball,{x:game.pitch.halfLength+.42,y:kind==='mini'?.39:.58,z:.4})
      }
      return game
    }
  }))
}

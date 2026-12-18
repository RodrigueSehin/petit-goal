import { Match } from './match.ts'

// Plans fixes du mode de développement. Les valeurs sont exprimées en secondes.
const poses=[
  ['Jeu','match',0],['Parade','save',1.2],['Prise','save',0],['Péno','penalty',0],['Frappe','penalty',.76],
  ['Touche','throw',0],['Élan','throw',.19],['Lâcher','throw',.44],
  ['Filet','goal',.18],['Saut','goal',1.1],['Glisse','goal',1.95],['Finale','goal',2.85],
] as const

export function workshop(){
  return poses.map(([name,kind,t])=>({
    name,
    preview:kind==='goal'?t:0,
    stepIn:kind==='penalty'?t:0,
    create(){
      const game=new Match({difficulty:1,rule:kind==='penalty'||kind==='save'?'timed':'three',control:'team',seed:7})
      if(kind==='penalty')game.startShootoutForTesting()
      if(kind==='save'){
        // Tir réel vers Yvan, figé au premier contact.
        for(const p of game.players)if(!game.isKeeper(p.id))
          Object.assign(p,{x:p.id-2,z:p.id%2?6:-6,think:3})
        game.owner=-1
        const speed=16.5/Math.hypot(8,t)
        Object.assign(game.ball,{x:-6,z:0,vx:-8*speed,vz:t*speed,vy:2.5})
        for(let j=0;j<160&&!game.events.includes('save');j++)game.update(1/120)
      }
      if(kind==='throw'){
        game.startThrowForTesting(-1)
        for(let j=0;j<Math.round(t*120);j++)
          game.update(1/120,{pass:true,shoot:false,swap:false,sprint:false,x:0,z:0})
      }
      if(kind==='goal'){
        game.phase='goal';game.score[0]=1;game.scorer=0;game.goalPlayer=1;game.owner=-1
        Object.assign(game.ball,{x:14.42,y:.58,z:.4})
      }
      return game
    }
  }))
}

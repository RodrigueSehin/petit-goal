import { bi } from './i18n.ts'
import { club } from './squads.ts'
import type { Match } from './match.ts'

export function remaining(time:number){
  const n=Math.max(0,Math.ceil(180-time))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}

// État figé à l'ouverture du panneau. Les pénos ont leur propre feuille de score.
export function matchBoard(game:Match,finished:boolean,mode:string,level:string,owner=bi('Toi','You')){
  const [a,b]=game.shootout?game.penaltyScore:game.score
  const title=finished?(a>b?bi('Victoire !','Victory!'):a<b?bi('Défaite','Defeat'):bi('Match nul','Draw')):'Pause'
  const clock=game.shootout||finished?'':remaining(game.time)
  const context=game.shootout?bi('Tirs au but  ·  Match ','Shootout  ·  Match ')+game.score.join(' – '):mode+'  ·  '+level
  const rule=game.options.rule==='mini'?bi('  ·  3 buts','  ·  3 goals'):''
  const html='<div class="tally" aria-label="Score"><span>' + club(0).short + '<small>'+owner+'</small></span>'+
    '<strong>'+a+'</strong><i>–</i><strong>'+b+'</strong><span>' + club(1).short + '</span></div>'+
    '<p class="caption">'+context+rule+'</p>'
  return {title,clock,html}
}

// Le guide peut être ouvert depuis la pause, sans réinitialiser le match ou l’atelier.
export type Source='home'|'pause'
export function pauseActions(practice:boolean){
  return ['continue','retry','matchGuide','leave',...(practice?['chapterPick','drillPick','startLesson','practiceFree']:[])]
}

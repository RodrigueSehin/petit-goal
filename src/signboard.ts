import { bi } from './i18n.ts'
import { club } from './squads.ts'
import type { Match } from './match.ts'
import {EXTRA_SECONDS,minutes,matchRules} from './matchRules.ts'

export function remaining(time:number){return minutes(180-time)}
export function matchClock(game:Match){
  const {seconds,goals,halves}=game.rules??matchRules(game.options.rule)
  if(!seconds)return goals+bi(' buts',' goals')
  if(game.extraTime)return bi('Prol. ','ET ')+minutes(seconds+EXTRA_SECONDS-game.time)
  const clock=minutes((halves&&!game.secondHalf?seconds/2:seconds)-game.time)
  if(!halves)return clock
  return (game.secondHalf?bi('2e MT','2nd'):bi('1re MT','1st'))+' · '+clock
}

// État figé à l'ouverture du panneau. Les pénos ont leur propre feuille de score.
export function matchBoard(game:Match,finished:boolean,mode:string,level:string,owner=bi('Toi','You')){
  const [a,b]=game.shootout?game.penaltyScore:game.score
  const title=finished?(a>b?bi('Victoire !','Victory!'):a<b?bi('Défaite','Defeat'):bi('Match nul','Draw')):'Pause'
  const clock=game.shootout||finished?'':matchClock(game)
  const context=game.shootout?bi('Tirs au but  ·  Match ','Shootout  ·  Match ')+game.score.join(' – '):mode+'  ·  '+level
  const rule=game.rules?.goals&&game.rules.seconds?'  ·  '+game.rules.goals+bi(' buts',' goals'):''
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

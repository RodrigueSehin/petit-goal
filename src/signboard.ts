import { club } from './squads.ts'
import type { Match } from './match.ts'

export function remaining(time:number){
  const n=Math.max(0,Math.ceil(180-time))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}

// État figé à l'ouverture du panneau. Les pénos ont leur propre feuille de score.
export function matchBoard(game:Match,finished:boolean,mode:string,level:string){
  const [a,b]=game.shootout?game.penaltyScore:game.score
  const timed=game.options.rule==='timed'||game.options.rule==='sunday'
  const title=finished?(a>b?'Victoire !':a<b?'Défaite':'Match nul'):'Pause'
  const clock=game.shootout||!timed||finished?'':remaining(game.time)
  const context=game.shootout?'Tirs au but  ·  Match '+game.score.join(' – '):mode+'  ·  '+level
  const rule=game.shootout||timed?'':'  ·  3 buts'
  const html='<div class="tally" aria-label="Score"><span>' + club(0).short + '<small>Toi</small></span>'+
    '<strong>'+a+'</strong><i>–</i><strong>'+b+'</strong><span>' + club(1).short + '</span></div>'+
    '<p class="caption">'+context+rule+'</p>'
  return {title,clock,html}
}

// Le guide peut être ouvert depuis la pause, sans réinitialiser le match ou l’atelier.
export type Source='home'|'pause'
export function pauseActions(practice:boolean,drills:readonly string[]){
  return ['continue','retry','matchGuide','leave',...(practice?drills.map((_,i)=>'lesson'+i):[])]
}

export function warmIllustration(night:boolean,asset:(name:string)=>string){
  const img=document.getElementById(night?'breakNight':'breakDay') as HTMLImageElement
  if(img.hasAttribute('src'))return
  img.onerror=()=>img.removeAttribute('src')
  img.onload=()=>img.classList.add('painted')
  img.src=asset('illustrations/pause-'+(night?'nuit':'jour')+'.webp')
}

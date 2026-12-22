export type Rule='timed'|'mini'
export type EngineRule=Rule|'maracana'
export type MatchRules={seconds:number;goals:number;halves:boolean;extra:boolean;penalties:boolean}
export const MIN_SECONDS=90,MAX_SECONDS=480,MAX_GOALS=10,EXTRA_SECONDS=30

// Durée totale du temps réglementaire. Zéro désactive la limite concernée.
// Un match sans horloge se termine forcément sur une cible de buts.
export function matchRules(rule:EngineRule,overrides:Partial<MatchRules>={},cup=false):MatchRules{
  const seconds=overrides?.seconds,goals=overrides?.goals
  // La Maracana accepte la durée officielle, deux mi-temps de 10 minutes.
  const longest=rule==='maracana'?1200:MAX_SECONDS
  const duration=seconds===0?0:typeof seconds==='number'&&seconds>=(rule==='maracana'?60:MIN_SECONDS)&&seconds<=longest&&seconds%30===0?seconds:rule==='maracana'?240:180
  const target=goals===0?0:typeof goals==='number'&&Number.isInteger(goals)&&goals>=2&&goals<=MAX_GOALS?goals:rule==='mini'?3:0
  return {
    seconds:duration,goals:target||(!duration?3:0),
    // La Maracana se joue en deux mi-temps.
    halves:!!duration&&(rule==='maracana'?overrides?.halves!==false:overrides?.halves===true),
    extra:!!duration&&overrides?.extra===true,
    penalties:cup||!!duration&&(typeof overrides?.penalties==='boolean'?overrides.penalties:rule==='timed')
  }
}
export function sameRules(a:MatchRules,b:MatchRules){
  return a.seconds===b.seconds&&a.goals===b.goals&&a.halves===b.halves&&a.extra===b.extra&&a.penalties===b.penalties
}
export function minutes(seconds:number){
  const n=Math.max(0,Math.ceil(seconds))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}

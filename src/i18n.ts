// Le chargeur détermine la langue avant le premier rendu, même hors connexion.
// Le français est la langue par défaut. Le joueur choisit l'anglais dans les réglages.
export type Language = 'fr' | 'en'
const root=typeof document!=='undefined'?document.documentElement:undefined
const listeners=new Set<()=>void>()
export let english=root?.lang==='en'
export let language:Language=root?.dataset?.language==='en'?'en':'fr'

export function bi(fr:string,en:string):string {
  return english ? en : fr
}

export function onLanguageChange(fn:()=>void){
  listeners.add(fn)
  return ()=>listeners.delete(fn)
}

export function setLanguage(next:Language){
  language=next
  if(root?.dataset)root.dataset.language=next
  try{
    localStorage.setItem('pg.language',next)
  }catch{/* La préférence reste active dans cette page en navigation privée. */}
  const useEnglish=next==='en'
  if(useEnglish===english)return
  english=useEnglish
  if(root)root.lang=english?'en':'fr'
  for(const fn of listeners)fn()
}

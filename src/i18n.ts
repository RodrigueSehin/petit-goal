// Le chargeur détermine la langue avant le premier rendu, même hors connexion.
export type Language = 'auto' | 'fr' | 'en'
const root=typeof document!=='undefined'?document.documentElement:undefined
const listeners=new Set<()=>void>()
export let english=root?.lang==='en'
export let language:Language=root?.dataset?.language==='fr'||root?.dataset?.language==='en'?root.dataset.language:'auto'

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
    if(next==='auto')localStorage.removeItem('pg.language')
    else localStorage.setItem('pg.language',next)
  }catch{/* La préférence reste active dans cette page en navigation privée. */}
  const locale=next==='auto'?(navigator.language||navigator.languages?.[0]||''):next
  const useEnglish=!/^fr(?:-|$)/i.test(locale)
  if(useEnglish===english)return
  english=useEnglish
  if(root)root.lang=english?'en':'fr'
  for(const fn of listeners)fn()
}

import {bi} from '../i18n.ts'

// « dusk » reste la clé de la nuit pour les préférences déjà enregistrées.
export const periods=['day','afternoon','dusk'] as const
export type Period=typeof periods[number]
export const lightLevel={day:0,afternoon:.5,dusk:1}
export const readPeriod=(value:string|null):Period=>periods.find(p=>p===value)??'day'
export const nextPeriod=(value:Period)=>periods[(periods.indexOf(value)+1)%periods.length]
export const periodLabels=()=>({day:bi('Jour','Day'),afternoon:bi('Après-midi','Afternoon'),dusk:bi('Nuit','Night')})

export const periodIcons={
  day:'<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>',
  afternoon:'<path d="M6 16a6 6 0 0 1 12 0Z" fill="currentColor"/><path d="M2 16h20M6 20h12M12 3v3M3 7l2.5 2.5M21 7l-2.5 2.5"/>',
  dusk:'<path fill="currentColor" d="M21 13A9 9 0 1 1 11 3a7.7 7.7 0 0 0 10 10Z"/>'
}

export function showPeriod(button:HTMLElement,period:Period){
  const names=periodLabels()
  const next=nextPeriod(period)
  const hint=names[period]+' · '+bi('Passer en mode '+names[next],'Switch to '+names[next].toLowerCase())
  button.dataset.period=period
  button.setAttribute('aria-label',hint)
  button.title=hint+' · N'
  button.querySelector('svg')!.innerHTML=periodIcons[period]
}

import {bi} from '../i18n.ts'
// Réglage de qualité des effets, ajouté aux options existantes (la
// section qui porte déjà « Réduire les effets »). Un seul bouton qui
// passe d'Auto à Élevée puis Économie.
import { instance } from './index.ts'
import { LEVELS,LABELS,qualityKey,type Level } from './quality.ts'
import './effets.css'

export function mountEffects(){
  const host=document.querySelector('.pgSpotSettings')
  if(!host)return
  let level:Level='auto'
  try{const v=localStorage.getItem(qualityKey) as Level|null;if(v&&LEVELS.includes(v))level=v}catch{}
  const line=document.createElement('button')
  line.textContent=bi('Qualité des effets','Effects quality')
  const show=()=>{line.dataset.level=LABELS[level];line.setAttribute('aria-label',line.textContent+' · '+LABELS[level])}
  line.onclick=()=>{
    level=LEVELS[(LEVELS.indexOf(level)+1)%LEVELS.length]
    if(instance)instance.setLevel(level)
    else try{localStorage.setItem(qualityKey,level)}catch{}
    show()
  }
  show()
  host.append(line)
}

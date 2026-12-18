// Réglage de qualité des effets, ajouté aux options existantes (la
// section qui porte déjà « Réduire les effets »). Un seul bouton qui
// passe d'Auto à Élevée puis Économie.
import { instance } from './index.ts'
import { LEVELS,LABELS,qualityKey,type Level } from './quality.ts'
import './effets.css'

export function mountEffects(){
  const host=document.querySelector('.pgSpotSettings')
  if(!host)return
  // Même option qu'avant, nommée comme dans la direction des effets.
  for(const b of host.querySelectorAll('button'))if(b.textContent==='Effets réduits')b.textContent='Réduire les effets'
  let level:Level='auto'
  try{const v=localStorage.getItem(qualityKey) as Level|null;if(v&&LEVELS.includes(v))level=v}catch{}
  const line=document.createElement('button')
  line.textContent='Qualité des effets'
  const show=()=>{line.dataset.level=LABELS[level];line.setAttribute('aria-label','Qualité des effets : '+LABELS[level])}
  line.onclick=()=>{
    level=LEVELS[(LEVELS.indexOf(level)+1)%LEVELS.length]
    if(instance)instance.setLevel(level)
    else try{localStorage.setItem(qualityKey,level)}catch{}
    show()
  }
  show()
  host.append(line)
}

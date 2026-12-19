import {english} from './i18n.ts'
import { type Sound, mixStorageKey } from './sound'
import './mixer.css'

const keys=['music','crowd','effects'] as const
export function mountMixer(area:HTMLElement,audio:Sound){
  const labels=english?['Music','Crowd','Effects']:['Musique','Public','Effets']
  keys.forEach((key,i)=>{
    const label=document.createElement('label')
    label.textContent=labels[i]
    const input=document.createElement('input'),reading=document.createElement('output')
    input.id='mix-'+key
    input.type='range';input.min='0';input.max='100';input.step='5'
    input.setAttribute('aria-label',labels[i])
    input.value=String(Math.round(100*audio.mix[key]))
    const display=()=>{
      reading.textContent=input.value+(english?'%':' %')
      input.style.setProperty('--volume',input.value+'%')
      input.setAttribute('aria-valuetext',reading.textContent)
    }
    display()
    input.oninput=()=>{
      display()
      audio.setMix({[key]:input.valueAsNumber/100})
      try{localStorage.setItem(mixStorageKey,JSON.stringify(audio.mix))}catch{/* Sans persistance. */}
    }
    input.onkeydown=e=>{
      // Les flèches ajustent le volume au lieu de changer d'onglet.
      if(e.key.startsWith('Arrow'))e.stopPropagation()
    }
    label.append(input,reading)
    area.append(label)
  })
}

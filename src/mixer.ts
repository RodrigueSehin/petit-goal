import {english} from './i18n.ts'
import { type Sound, mixStorageKey } from './sound'
import './mixer.css'

const keys=['music','crowd','effects'] as const
const labels=english?['Music','Crowd','Effects']:['Musique','Public','Effets']
export function mountMixer(audio:Sound){
  const guide=document.getElementById('details')!
  if(guide.querySelector('.fieldMixer'))return
  const area=document.createElement('section')
  area.className='fieldMixer'
  area.innerHTML=english?'<b>Audio</b><p>Use the speaker to turn sound on. Speech bubbles stay visible when muted.</p>':'<b>Ambiance sonore</b><p>Active le son avec le haut-parleur. Les bulles restent visibles en silence.</p>'
  keys.forEach((key,i)=>{
    const label=document.createElement('label')
    label.textContent=labels[i]
    const input=document.createElement('input'),reading=document.createElement('output')
    input.type='range';input.min='0';input.max='100';input.step='5'
    input.setAttribute('aria-label',labels[i])
    input.value=String(Math.round(100*audio.mix[key]))
    reading.textContent=input.value+(english?'%':' %')
    input.oninput=()=>{
      reading.textContent=input.value+(english?'%':' %')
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
  guide.append(area)
}

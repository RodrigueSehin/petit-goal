import type { Controls } from '../controls.ts'
import type { Device } from '../glyphs.ts'
import { controllerArt } from './controllerArt.ts'

type Draw=(controls:Controls)=>void
type InputDevice=Exclude<Device,'touch'>

// Le faible bruit d'un stick au repos ne doit pas faire vibrer le dessin.
// Au-delà, conserver l'amplitude physique, même sous le seuil du déplacement.
export function stickOffset(x=0,y=0){
  const length=Math.hypot(x,y)
  if(!Number.isFinite(length)||length<.035)return 'translate(0 0)'
  const travel=11/Math.max(1,length)
  return 'translate('+Math.round(x*travel*10)/10+' '+Math.round(y*travel*10)/10+')'
}

function drawPad(host:HTMLElement,ps:boolean):Draw{
  host.innerHTML=controllerArt(ps)
  const buttons=[...host.querySelectorAll<SVGGElement>('[data-btn]')].map(node=>({
    node,id:Number(node.dataset.btn),last:-1,
    trigger:node.querySelector('.travel'),pressure:node.querySelector('.pressure')
  }))
  const sticks=[...host.querySelectorAll<SVGGElement>('[data-stick]')]
  const positions=['','']
  return controls=>{
    const pad=controls.physicalPad
    if(!pad)return
    for(const part of buttons){
      const b=pad.buttons[part.id]
      // Les gâchettes renvoient aussi une valeur continue avant le clic.
      const value=part.trigger?Math.round(Math.min(1,Math.max(0,b?.value||Number(!!b?.pressed)))*100)
        :(b?.pressed||b?.value>.5?100:0)
      if(value===part.last)continue
      part.last=value
      part.node.toggleAttribute('data-down',value>0)
      part.trigger?.setAttribute('transform','translate(0 '+value*.033+')')
      part.pressure?.setAttribute('opacity',String(value/100))
    }
    for(let i=0;i<sticks.length;i++){
      const next=stickOffset(pad.axes[i*2],pad.axes[i*2+1])
      if(next===positions[i])continue
      positions[i]=next
      sticks[i].setAttribute('transform',next)
      sticks[i].classList.toggle('tilted',next!=='translate(0 0)')
    }
  }
}

const keys=[
  ['ControlLeft ControlRight','Ctrl'],['ArrowUp KeyW KeyZ','↑'],['ShiftLeft ShiftRight','⇧'],
  ['KeyE','E'],['KeyU','U'],['KeyI','I'],['KeyO','O'],['KeyP','P'],['KeyV','V'],['KeyN','N'],
  ['ArrowLeft KeyA KeyQ','←'],['ArrowDown KeyS','↓'],['ArrowRight KeyD','→'],
  ['KeyC','C'],['KeyJ','J'],['KeyK','K'],['KeyL','L'],['Space','␣']
]
function drawKeys(host:HTMLElement):Draw{
  host.replaceChildren()
  const caps=keys.map(([codes,label])=>{
    const node=document.createElement('kbd')
    node.dataset.code=codes.split(' ')[0]
    node.textContent=label
    host.append(node)
    return {node,label,codes:codes.split(' ')}
  })
  return controls=>{
    for(const {node,label,codes} of caps){
      const active=codes.find(code=>controls.keyOnScreen(code))
      node.toggleAttribute('data-down',!!active)
      const name=active?.startsWith('Key')?controls.keyLabel(active):label
      if(node.textContent!==name)node.textContent=name
    }
  }
}

// L'incrustation est passive. Elle n'écoute ni le clavier ni les ports USB
// et ne remplace le dessin que lorsque le périphérique actif change.
export class LiveInputs{
  private host:HTMLElement
  private device?:InputDevice
  private draw?:Draw
  constructor(host:HTMLElement){this.host=host}
  hide(){if(!this.host.hidden)this.host.hidden=true}
  update(device:Device,controls:Controls){
    if(device==='touch'||(device!=='keyboard'&&!controls.physicalPad)||!document.hasFocus()){
      this.hide()
      return
    }
    if(device!==this.device){
      this.device=device
      this.host.dataset.device=device
      this.draw=device==='keyboard'?drawKeys(this.host):drawPad(this.host,device==='ps')
    }
    this.draw?.(controls)
    if(this.host.hidden)this.host.hidden=false
  }
}

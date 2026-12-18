import {Controls} from '../../src/controls.ts'

class Element extends EventTarget{
  constructor(action){super();this.dataset={action};this.style={};this.classList={add(){},remove(){}}}
  setPointerCapture(){}
}
export function device(game){
  const targets=Object.fromEntries(['gesture','swap','pass','shoot','through','lob','team'].map(k=>[k,new Element(k)]))
  globalThis.window=new EventTarget()
  globalThis.HTMLElement=Element
  globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null,querySelectorAll:()=>Object.values(targets)})
  const pad={index:0,id:'Xbox',mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
  navigator.getGamepads=()=>[pad]
  const c=new Controls()
  const emit=(on,type,fields)=>on.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),fields))
  return {
    pad,read:(ms=0)=>c.read(game,ms),end:()=>c.dispose(),
    key:(code,on=true)=>emit(window,on?'keydown':'keyup',{code}),
    touch:(id,x=0,y=0,type='pointerdown',pointerId=1)=>emit(targets[id]??window,type,{pointerId,button:0,clientX:x,clientY:y}),
    move:(x,y)=>emit(window,'pointermove',{pointerId:1,clientX:x,clientY:y}),
    lift:(x=0,y=0)=>emit(window,'pointerup',{pointerId:1,clientX:x,clientY:y}),
  }
}

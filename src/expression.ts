import {lipTracks,type LipKey} from './lipTracks.ts'
import type {Caption} from './sound.ts'
import type {MorphInstance} from 'playcanvas'

const clip=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>v*v*(3-2*v)

// Les paupières se ferment plus vite qu'elles ne se rouvrent. Tirage local
// indépendant du match et du nombre de rendus par seconde.
export function eyelids(id:number){
  let seed=(31+id*421)>>>0
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  let next=.35+random()*3,previous=0
  return (time:number)=>{
    if(time<previous)next=time+.35+random()*3
    previous=time
    while(time>next+.136)next+=2.73+random()*1.76
    const age=time-next
    return smooth(clip(Math.min(age/.047,(.136-age)/.089)))
  }
}

export function expression(face:MorphInstance | null | undefined,id:number){
  const blink=eyelids(id)
  const names=face?.morph.targets.map(t=>t.name)??[]
  const speaks=names.includes('viseme_PP')
  // Ne pas réécrire une valeur à zéro si elle n'était pas active.
  const old=new Float32Array(names.length)
  const current=new Float32Array(names.length)
  const pose=(key:string,value:number)=>{
    const i=names.indexOf(key)
    if(i>=0)current[i]+=value
  }
  const lips=(key:LipKey,weight:number)=>pose('viseme_'+key[1],weight*key[2]*.01)
  return (clock:number,smile:number,focus:number,call?:Caption|null,effort=0,sad=false)=>{
    if(!face)return
    current.fill(0)
    const shut=blink(clock)
    if(speaks){
      pose('Blink_L',shut)
      pose('Blink_R',shut)
    }else pose('Blink',shut)

    const track=speaks&&call?.actor===id&&call.line?lipTracks[call.line]:undefined
    const ms=(call?.elapsed??0)*1000
    if(track && ms>=0 && ms<track[track.length-1][0]){
      let k=1
      while(track[k][0]<ms)k++
      const a=track[k-1],b=track[k]
      const t=smooth(clip((ms-a[0])/(b[0]-a[0])))
      // Aucun mélange avec Smile/Focus sur les bilabiales, seulement le front.
      lips(a,1-t);lips(b,t)
      pose('BrowDown',focus*.55)
      pose(id%2?'BrowUp_L':'BrowUp_R',.22*(1-focus))
    }else if(speaks&&smile>.94){
      const cry=.36+.34*Math.sin(clock*8+id)
      pose('Smile',1-cry);pose('Shout',cry)
      pose('BrowUp_L',.27);pose('BrowUp_R',.23)
    }else if(speaks && sad){
      pose('Frown',.66);pose('BrowDown',.5)
    }else if(speaks && effort>.05){
      pose('Effort',clip(effort));pose('BrowDown',focus)
    }else{
      pose('Smile',smile);pose('Focus',focus)
    }
    for(let i=0;i<names.length;i++){
      if(current[i]!==old[i]){
        face.setWeight(i,current[i])
        old[i]=current[i]
      }
    }
  }
}

// L'attention se déplace avant la tête. Le cou reprend le mouvement avec
// retard, en complément des rotations de course, de frappe et de réception.
export function attention(){
  let fixation=0,look=0,head=0
  return (dt:number,angle:number,x:number,z:number,reset:boolean)=>{
    const offset=Math.atan2(x,z)-angle
    const target=Math.max(-22,Math.min(22,Math.atan2(Math.sin(offset),Math.cos(offset))*57.296))
    const delta=Math.abs(target-fixation)
    if(reset)look=fixation=head=target
    else if(delta>3)fixation=target
    const tau=.025+.0024*Math.abs(fixation-look)
    look+=(fixation-look)*clip(dt/tau)
    head+=(look-head)*(1-Math.exp(-dt*9))
    return head
  }
}

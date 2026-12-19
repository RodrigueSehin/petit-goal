// Rendu local en virgule flottante. La graine fixe les grains, appuis et décalages.
import {readFileSync} from 'node:fs'
const {fps,frames,shots}=JSON.parse(readFileSync(new URL('../plans.json',import.meta.url)))
export const plans=shots.map(s=>({...s,start:s.from/fps,end:s.to/fps}))
export const rate=48000, length=frames*rate/fps
export const tau=2*Math.PI, sin=Math.sin, exp=Math.exp, amp=db=>10**(db/20)
export const sample=seconds=>Math.round(seconds*rate)
export const clamp=x=>Math.max(0,Math.min(1,x))
export const track=()=>new Float32Array(length*2)
let seed=133
export const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
export const rand=(a,b)=>a+(b-a)*random()
export function pulse(t,attack,decay){
  return t<attack?t/attack:exp((attack-t)/decay)
}

// Filtre passe-bande à gain constant au centre. Les grains ont des sources indépendantes.
export function band(f,q=.8) {
  const w=tau*f/rate,a=sin(w)/(2*q),a0=1+a
  const m=a/a0,b=2*Math.cos(w)/a0,c=(a-1)/a0
  let u=0,v=0,x=0,y=0
  return z=>{
    const s=m*(z-v)+b*x+c*y
    v=u;u=z;y=x;x=s
    return s
  }
}
export function grain(f,q) {
  const filter=band(f,q)
  return ()=>filter(rand(-1,1))
}
export function play(bus,start,duration,vol,pan,voice) {
  const from=sample(start), n=sample(duration), moving=typeof pan==='function'
  const pos=(moving?0:pan)*Math.PI/4+Math.PI/4
  const left=Math.cos(pos)*vol, right=sin(pos)*vol
  for(let i=Math.max(0,-from);i<n&&i+from<length;i++){
    const frame=2*(from+i), t=i/rate, v=voice(t,i/n,i)*clamp((n-i)/64)
    if(moving){
      const angle=(1+pan(i/n))*Math.PI/4
      bus[frame]+=vol*v*Math.cos(angle)
      bus[frame+1]+=vol*v*sin(angle)
    }else{
      bus[frame]+=v*left
      bus[frame+1]+=v*right
    }
  }
}
// Réflexions courtes sur les murs puis diffusion stéréo. Couper les queues
// des tribunes au changement de terrain et celles de l'orchestre avant le filet.
export function room(input,mix,feedback,absorb){
  const result=input.slice()
  const delays=[1627,2081,2377,3011,3187,3529,3833,4111]
  for(let j=0;j<delays.length;j++){
    const d=delays[j], echo=new Float32Array(d), channel=j%2
    let last=0
    for(let i=d;i<length;i++){
      const idx=i%d,p=(i-d)*2, v=.7*input[p+channel]+.3*input[p+1-channel]+feedback*echo[idx]
      last+=absorb*(v-last)
      echo[idx]=last
      result[i*2+channel]+=mix*last*(j%3===0?-1:1)
    }
  }
  return result
}
export function fade(bus,begin,end,up){
  const a=sample(begin),b=sample(end)
  for(let i=a;i<b;i++){
    const gain=.5-.5*Math.cos(Math.PI*(up?i-a:b-i)/(b-a))
    bus[2*i]*=gain;bus[2*i+1]*=gain
  }
}

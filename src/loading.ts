import type { Stadium } from './stadiums'
import { postcard } from './badges'
const element=(id:string)=>document.getElementById(id)!
const ctx=(element('spin') as HTMLCanvasElement).getContext('2d')!
const image=ctx.createImageData(200,200)
const dots:[[number,number,number],...[number,number,number][]]=[[0,1,0],[0,-1,0]]
for(let i=0;i<10;i++)dots.push([.894427*Math.cos(i*Math.PI/5),i%2?.447214:-.447214,.894427*Math.sin(i*Math.PI/5)])
// Projection orthographique. Normales sphériques et lumière rasante fixes,
// les centres des douze panneaux tournent en coordonnées objet.
const surface:number[]=[]
for(let i=0;i<40000;i++){
  const x=(i%200-99.5)/98,y=(Math.floor(i/200)-99.5)/98
  const r=x*x+y*y
  if(r>=1)continue
  const z=Math.sqrt(1-r), l=-.42*x-.68*y+.59*z
  surface.push(i*4,x,y,z,.62+.4*l,Math.max(0,l)**48*66+(1-z)**3*100)
}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
let handle=0,last=-100
function render(now:number){
  if(!still)handle=requestAnimationFrame(render)
  if(now-last<31&&!still)return
  last=now
  const a=now*.002, b=now*.0012
  const panel=dots.map(([x,y,z])=>{
    const p=x*Math.cos(a)-z*Math.sin(a), q=x*Math.sin(a)+z*Math.cos(a)
    return [p,y*Math.cos(b)-q*Math.sin(b),q*Math.cos(b)+y*Math.sin(b)]
  })
  const data=image.data
  for(let j=0;j<surface.length;j+=6){
    const i=surface[j],x=surface[j+1],y=surface[j+2],z=surface[j+3],spec=surface[j+5]
    let f=-2,g=-2,h=-2
    for(let k=0;k<12;k++){
      const v=panel[k],d=x*v[0]+y*v[1]+z*v[2]
      if(d>f){h=g;g=f;f=d}else if(d>g){h=g;g=d}else h=Math.max(h,d)
    }
    const dark=f-g>.19
    const light=surface[j+4]*(!dark&&g-h<.012?.67:1)
    data[i]=(dark?9:255)*light+spec
    data[i+1]=(dark?40:248)*light+spec
    data[i+2]=(dark?49:218)*light+spec
    data[i+3]=255
  }
  ctx.putImageData(image,0,0)
}
export function stage(percent:number, text:string){
  element('progress').parentElement!.setAttribute('aria-valuenow',String(percent))
  element('percent').textContent=percent+' %'
  element('progress').style.width=percent+'%'
  element('stage').textContent=text
}
export function reveal(){
  if(!document.body.classList.contains('boot'))return
  document.body.classList.remove('boot')
  cancelAnimationFrame(handle)
}
export function spin(title:string,desc:string,stadium:Stadium){
  element('loaderCity').textContent=stadium.city+'  ★  '+stadium.name
  element('venueArt').innerHTML=postcard(stadium.id)
  element('loader').style.setProperty('--sunset',stadium.color)
  document.body.classList.add('boot','fixture')
  element('stage').textContent=title
  element('hint').textContent=desc
  cancelAnimationFrame(handle)
  render(performance.now())
}
element("venueArt").innerHTML=postcard("biyem")
render(performance.now())

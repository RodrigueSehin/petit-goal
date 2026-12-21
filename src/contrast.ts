import type {Club} from './squads.ts'
import {fabrics} from './outfits.ts'
import {bi} from './i18n.ts'
// sRGB D65. Les coefficients du filtre rouge-vert sont appliqués en lumière linéaire.
const linear=(c:string)=>[1,3,5].map(i=>{
  const x=parseInt(c.slice(i,i+2),16)/255
  return x<=.04045?x/12.92:((x+.055)/1.055)**2.4
})
function lab(c:string,sim=false){
  let [r,g,b]=linear(c)
  if(sim)[r,g,b]=[.367322*r+.860646*g-.227968*b,.280085*r+.672501*g+.047413*b,-.011820*r+.042940*g+.968881*b].map(x=>Math.min(1,Math.max(0,x)))
  const f=(x:number)=>x>216/24389?Math.cbrt(x):x*841/108+4/29
  const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883)
  return [116*y-16,500*(x-y),200*(y-z)]
}
const rad=Math.PI/180,cos=(x:number)=>Math.cos(x*rad)
const chroma=(x:number)=>Math.sqrt(x**7/(x**7+25**7))
export function deltaE([l,a,b]:number[],[m,u,v]:number[]){
  const k=1+.5*(1-chroma((Math.hypot(a,b)+Math.hypot(u,v))/2))
  const p=Math.hypot(k*a,b),q=Math.hypot(k*u,v),c=(p+q)/2
  const h=(Math.atan2(b,k*a)/rad+360)%360,j=(Math.atan2(v,k*u)/rad+360)%360
  const d=p*q===0?0:((j-h+540)%360)-180
  const hue=p*q===0?h+j:(h+j+(Math.abs(h-j)<=180?0:h+j<360?360:-360))/2
  const t=1-.17*cos(hue-30)+.24*cos(2*hue)+.32*cos(3*hue+6)-.20*cos(4*hue-63)
  const rt=-2*chroma(c)*Math.sin(60*rad*Math.exp(-(((hue-275)/25)**2)))
  const z=((l+m)/2-50)**2,L=(m-l)/(1+.015*z/Math.sqrt(20+z))
  const C=(q-p)/(1+.045*c),H=2*Math.sqrt(p*q)*Math.sin(d*rad/2)/(1+.015*c*t)
  return Math.sqrt(L*L+C*C+H*H+rt*C*H)
}
export function luminance(c:string){const [r,g,b]=linear(c);return .2126*r+.7152*g+.0722*b}
export function contrast(a:string,b:string){
  const x=luminance(a),y=luminance(b)
  return {ratio:Math.max(x,y)/Math.min(x,y),delta:deltaE(lab(a),lab(b)),deut:deltaE(lab(a,true),lab(b,true))}
}
const memo=new Map<string,boolean>()
function fits(a:string,b:string){
  const id=a<b?a+b:b+a
  if(!memo.has(id)){
    const {delta,deut,ratio}=contrast(a,b)
    memo.set(id,delta>=30&&ratio>=1.5&&deut>=12)
  }
  return memo.get(id)!
}
const extra=['#ffee26','#512caf','#101b30','#f6fafc','#75ff86','#ff6496','#6ddcff','#90272b','#4361fe','#ff992f','#197643','#ac78d2','#80786d','#161019','#f1bcff','#15bbbb','#870077','#786510']

// Mélanger chaque tissu avec du blanc ou du noir conserve sa teinte.
// Les quatre hauts d'un club de rue gardent leurs nuances personnelles.
export const channels=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
function shade(color:string,amount:number){
  if(!amount)return color
  const end=amount>0?255:0
  return '#'+channels(color).map(x=>Math.round(x+(end-x)*Math.abs(amount)).toString(16).padStart(2,'0')).join('')
}

function changeBottom(home:string[],color:string){
  const distinct=(test:string)=>home.every(h=>{
    const {delta,ratio,deut}=contrast(h,test)
    return delta>=20&&ratio>=1.5&&deut>=10
  })
  for(const amount of [0,.35,-.35,.56,-.56,.78,-.78]){
    const next=shade(color,amount)
    if(distinct(next))return next
  }
  return color
}

type Strip=ReturnType<typeof fabrics>
type MatchColors={field:[Strip,Strip],keepers:[string,string]}
const games=new Map<string,MatchColors>()
export function palette(a:Club,b:Club):MatchColors{
  const key=a.id+'/'+b.id
  const prev=games.get(key)
  if(prev)return prev
  const home=fabrics(a),visitors=fabrics(b)
  const rgb=channels(a.primary)
  // Une seule décision pour le sélecteur, le match, la coupe et les deux clients.
  // Vérifier tous les joueurs avant de retenir les deux gardiens compatibles.
  for(const amount of [0,.48,-.48,.62,-.62,.78,-.78]){
    const tops=visitors.tops.map(c=>shade(c,amount))
    if(Math.hypot(...channels(tops[0]).map((v,i)=>v-rgb[i]))<114)continue
    if(!tops.every(x=>home.tops.every(y=>fits(x,y))))continue
    const all=[...home.tops,...tops]
    const options=extra.filter(x=>all.every(y=>fits(x,y)))
    for(const h of options)for(const v of options)if(fits(h,v)){
      const bottoms=amount?visitors.bottoms.map(x=>changeBottom(home.bottoms,x)):visitors.bottoms
      const colors:MatchColors={field:[home,{tops,bottoms}],keepers:[h,v]}
      games.set(key,colors)
      return colors
    }
  }
  throw Error(bi('Aucune tenue compatible','No compatible kit found'))
}

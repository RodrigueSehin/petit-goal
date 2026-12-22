import type { Entity } from 'playcanvas'
import { Scenery, type Probe, type XYZ } from './scenery.ts'
import {streetOffset} from './routes/quartier.ts'
import {localPerson} from './extras.ts'

export type Block={
  root:Entity,g:Scenery,wind:Scenery,lit:Scenery,edge:number,Z:number,random:()=>number
  motion:(shape:Scenery,name:string,step:(e:Entity,t:number)=>void,optional?:boolean)=>Entity
  house:(x:number,y:number,z:number,w:number,levels:number,i:number,turn?:number)=>void
  grove:(x:number,y:number,z:number,h:number,r:number)=>void
  palm:(x:number,z:number,h:number)=>void
  cloth:(g:Scenery,wind:Scenery,x:number,y:number,z:number,w:number,index:number)=>void
  sign:(x:number,y:number,z:number,w:number,text:string,bg:string)=>void
}
const {PI,cos,sin}=Math
const rubber=0x292534,wood=0x805036,iron=0x342c37,ivory=0xffecc6
const green=0x088553,red=0xe43736,gold=0xffbf27
const paint=[green,red,gold]

// Le bord d'une roue émerge de la terre, avec le flanc en retrait et le centre évidé.
function tyre(g:Scenery,x:number,z:number,color:number,lean=0){
  g.at(x,-.047,z,lean,()=>{
    const at=(i:number,r:number,d:number):XYZ=>[r*cos(i*PI/9),r*sin(i*PI/9),d]
    for(let i=0;i<9;i++){
      g.face(rubber,at(i,.41,.116),at(i,.41,-.116),at(i+1,.41,-.116),at(i+1,.41,.116))
      g.face(rubber,at(i,.246,-.12),at(i,.246,.12),at(i+1,.246,.12),at(i+1,.246,-.12))
      for(const s of [-1,1]){
        const a=s<0?i+1:i,b=a+s
        g.face(color,at(a,.41,s*.116),at(b,.41,s*.116),at(b,.246,s*.12),at(a,.246,s*.12))
      }
    }
  })
}

export function buildQuartier({g,lit,wind,edge,Z,root,random,motion,house,grove,palm,cloth,sign}:Block){
  const dz=streetOffset(Z===10)
  const objects:{name:string,anchor:XYZ,triangles:number}[]=[]
  const probes:Probe[]=[
    {center:[.5,1.7,dz-17.7],radius:3,tint:0xffaa48,power:.28},
    {center:[-12,2,dz-19],radius:5,tint:0xffcb88,power:.17},
    {center:[8,2.1,dz-19],radius:4,tint:0xffb358,power:.21}
  ]
  function place(name:string,x:number,y:number,z:number,draw:()=>void){
    const n=g.size+wind.size+lit.size
    draw()
    objects.push({name,anchor:[x,y,z],triangles:g.size+wind.size+lit.size-n})
  }
  // Les cours latérales commencent après le dégagement derrière chaque petite cage.
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(edge+4.1+random()),z=i*7.9-7
      place('Cour en parpaings',x,0,z,()=>house(x,0,z,7.51,1+i%2,2*i+(s+1)/2,-s*PI/2))
    }
    grove(s*(edge+1.1),0,s*5.6,7.3,2.72)
    for(let i=0;i<3;i++)tyre(g,s*(edge+.55),-10.32+i,paint[i],-s*PI/2)
  }
  for(let j=0;j<7;j++){
    const x=(j-3)*7.81
    place('Concession du fond',x,0,31,()=>house(x,0,31+cos(j),7.68,1+(j%3===1?1:0),j+5,PI))
  }
  // Rue de terre. Les trois voies sont laissées libres entre la craie et les spectateurs.
  // Bornes en pneus, entre le passage des ramasseurs et le bord de la piste.
  for(const x of [-15.3,-4.8,5.38,15]){
    for(let j=-1;j<=1;j++){
      const lean=.18*random()-.09
      tyre(g,x+j*(.94+.112*random()),(Z===10?-11.93:-13.9)+.035*sin(x+j),paint[1+j],lean)
    }
  }
  for(const [x,z,h,r] of [[-7.7,-17.4,7,3],[13.8,-17.6,8,3.7],[-22,-18.4,6.2,2.5],[24,-19.3,6.75,2.76]]){
    place('Manguier de la piste',x,0,z+dz,()=>grove(x,0,z+dz,h,r))
  }
  for(const [x,z,w,n,j] of [[-26,-21,8,2,1],[-17.9,-21.1,7.5,1,4],[-11.3,-19.64,5.4,1,0],[-5,-23.84,6.38,2,3],[2,-22.5,6.61,1,2],[9.4,-20.4,7,2,5],[17.77,-19.9,7,1,1],[25.9,-21,8.4,2,0]]){
    place('Maison au toit de tôle',x,0,z+dz,()=>house(x,0,z+dz,w,n,j))
  }
  // Derrière les tôles du premier rang, les maisons remontent la pente.
  for(let j=-9;j<=9;j++){
    const x=j*5.8,z=-35-random()*7,h=4.3+2.33*sin(.31*x)+random()*3
    place('Parcelle de la colline',x,0,z,()=>{
      const base=[0xb16744,0xb78061,0x7e9588,0xbe9e70,0xa9a097][(j+10)%5]
      g.box(x,h/2,z,5.68,h,5,base)
      g.box(x,h,z,6.14,.23,5.55,j%2?0x82534a:0x616577)
      for(let n=-1;n<=1;n++)g.panel(x+1.64*n,h-1.24,z+2.51,1,1.23,0x474450)
      if(j%3===0)for(const s of [-1,1])g.box(x+2*s,h+.73,z+1.8,.115,1.46,.115,0x865a47)
    })
  }
  for(const side of [-1,1]){
    // Laisser la piste filer jusqu'à l'horizon entre deux talus.
    const x=side*35
    g.box(x,.75,dz-19.6,12,1.5,4,0x9b5134)
    grove(x,1.5,dz-18.5,6,3.2)
    grove(x,0,-7.4,7.4,3)
    palm(x+side*1.5,dz-19.7,9)
    palm(side*18.7,29,7.2)
    grove(side*8,0,28.7,7.7,3.25)
    grove(side*18,0,27,6.3,3.41)
  }
  for(const x of [-19,-2,6.6,16.2])palm(x,dz-25.5,7.3+2.3*random())
  // Un petit marché sous un parasol à pans cousus. Une bassine, un foyer,
  // deux bouteilles et la vapeur forment une silhouette même en contre-jour.
  function parasol(x:number,z:number,c:number){
    place('Parasol à festons',x,0,z,()=>{
      g.rod([x,0,z],[x,3.05,z],.043,wood)
      const spoke=(i:number,r:number,y:number):XYZ=>[x+r*cos(i*PI/6),y,z+r*sin(i*PI/6)]
      for(let i=0;i<12;i++){
        const dye=i%2?ivory:c
        g.face(dye,[x,2.98,z],spoke(i+1,1.45,2.49),spoke(i,1.45,2.49))
        g.face(dye,spoke(i,1.45,2.49),spoke(i+1,1.45,2.49),spoke(i+.5,1.41,2.25))
      }
      g.oval(x,3,z,.076,.085,.076,c,5)
      g.box(x,.48,z+.83,1.93,.96,.69,0x87452c)
      g.box(x,.96,z+.83,2.1,.087,.84,0xc07c46)
      for(let j=-4;j<=4;j++)g.panel(x+j*.211,.45,z+1.185,.194,.85,j%2?0x9d5836:0xb7663a)
      g.oval(x-.41,1.09,z+.81,.44,.145,.34,0x466279)
      for(let i=0;i<14;i++)g.oval(x-.41+sin(i*2.4)*.32*(i/14),1.29-i*.008,z+.81+cos(i*2.4)*.22,.093,.085,.1,i%3?0xe0932c:0xffbf49,4)
      g.rod([x+.52,1,z+.85],[x+.52,1.29,z+.85],.222,iron,.318,10)
      g.oval(x+.52,1.29,z+.85,.327,.056,.327,0x969897)
      g.box(x+.52,1.38,z+.85,.127,.065,.064,iron)
      for(const s of [-1,1]){
        const a=x+s*.89,b=z+.64,dye=s<0?green:0x2a77a0
        g.rod([a,1,b],[a,1.29,b],.056,dye,.073)
        g.rod([a,1.28,b],[a,1.42,b],.073,dye,.018)
        g.box(a,1.42,b,.046,.032,.046,gold)
      }
      localPerson(root,{role:'vendor',x:x-.36,y:0,z:z+.19,yaw:.1})
    })
  }
  parasol(0,dz-18.34,red)
  parasol(-18.7,dz-18.66,green)
  for(let i=0;i<3;i++){
    const steam=new Scenery()
    steam.oval(0,0,0,.064,.076,.071,0xf2d4ad,4)
    motion(steam,'Vapeur de la marmite',(node,t)=>{
      const u=(t*.89+i/3)%1,r=.06+sin(u*PI)*.88
      node.setLocalPosition(.52+u*.2+.066*sin(t*4+i*2),1.4+u*.75,dz-17.49)
      node.setLocalScale(r,r*1.26,r)
    },true)
  }
  // Trois enseignes ancrées aux auvents de la rue.
  function kiosk(x:number,z:number,w:number,color:number,bg:string,title:string){
    place('Échoppe sous tôle',x,0,z,()=>{
      g.panel(x,1.22,z,w,2.44,0x332632)
      for(const side of [-1,1]){
        g.box(x+side*(w/2-.05),1.1,z+1.19,.086,2.2,.085,wood)
        g.panel(x+side*w*.388,1.08,z+.016,.21*w,2.16,color)
      }
      for(let j=0;j<11;j++){
        const l=x-w*.55+.1*j*w,r=l+.1*w
        g.face(j%2?color:ivory,[l,2.24,z+1.47],[r,2.24,z+1.47],[r,2.66,z],[l,2.66,z])
        g.panel((l+r)/2,2.14,z+1.47,.1*w,.21,j%2?color:ivory)
      }
      g.box(x,.48,z+.65,w*.73,.96,.64,wood)
      g.box(x,1,z+.65,w*.77,.08,.71,0xcd935b)
      for(let j=0;j<12;j++){
        const x1=x+(j-5.5)*w*.058
        g.box(x1,1.17,z+.54,.18,.27+random()*.12,.17,[0xa22b25,0xffcb49,ivory,green][j%4])
      }
      sign(x,2.855,z+1.37,w,title,bg)
    })
  }
  kiosk(-11.3,dz-18.69,4.26,0xde5421,'#983223','ALLOCO POISSON')
  kiosk(9.36,dz-19.32,4.6,0x087053,'#124639','GARE DES GBAKAS')
  kiosk(17.77,dz-18.92,4.33,0x2b4971,'#232443','MÉCANO MOTO')
  // Le marché et la gare routière d'Adjamé restent derrière la rue : un
  // panneau d'arrêt aux couleurs du drapeau et des cageots empilés.
  place('Panneau de gare routière',12.6,0,dz-18.4,()=>{
    const x=12.6,z=dz-18.4
    g.rod([x,0,z],[x,3.4,z],.07,iron,.06)
    g.box(x,3.2,z,1.5,.7,.1,0xf77f00)
    g.box(x,3.2,z+.06,1.34,.2,.04,ivory)
    g.box(x,2.88,z+.06,1.34,.1,.04,0x009e60)
  })
  place('Cageots du marché',14.4,0,dz-18.2,()=>{
    for(let k=0;k<6;k++){
      const x=14.1+.52*(k%3),y=.17+.34*Math.floor(k/3)
      g.box(x,y,dz-18.2,.46,.3,.4,[0xc99556,0x7a9a47,0xd24f2b][k%3])
    }
  })
  // En face des petites cages, un banc de touche et des personnes assises.
  for(const s of [-1,1]){
    const x=s*(edge+.15)
    for(const z of [-4.81,4.35,9.28]){
      localPerson(root,{role:'wall',x,y:.49,z,yaw:-s*PI/2})
    }
    const a=x+s*1.63
    g.box(a,1,-.61,.27,2.02,7.7,0xae6f51)
    g.box(a,2.08,-.61,.35,.16,7.84,0x845442)
    // Les couleurs se lisent depuis le point de penalty, sur chaque mur.
    for(let j=0;j<3;j++)g.box(a-.15*s,1.03,-.61+s*(j-1)*1.55,.08,1.54,1.55,paint[j])
    const star=(i:number):XYZ=>{
      const r=i%2?.186:.46,t=i*PI/5
      return [a-.197*s,1.03+r*cos(t),-.61+s*r*sin(t)]
    }
    for(let j=0;j<10;j++)g.face(gold,[a-.197*s,1.03,-.61],star(j+1),star(j))
    for(let j=-2;j<=2;j++)for(const side of [-1,1]){
      g.box(a-.158*s,1.15+j*.29,-.61+side*3,.063,.134,.64,0x6f4130)
    }
  }
  // Les poteaux bordent les seuils. Les drisses passent bien au-dessus des têtes.
  const poles=[-27,-15.4,-5.65,5.57,15.9,27]
  for(const [i,x] of poles.entries()){
    const z=dz-18.7,h=6.15+.45*cos(i*2)
    place('Poteau du carrefour',x,0,z,()=>{
      g.rod([x,0,z],[x,h,z],.115,wood,.081)
      g.box(x,h-.22,z,1,.084,.1,iron)
      g.rod([x,0,z],[x,1,z],.128,ivory,.115)
      for(const side of [-1,1])g.box(x+side*.39,h-.13,z,.103,.23,.095,iron)
      if(i%2){
        g.rod([x,h-1,z],[x,h-.59,z+1],.044,iron)
        g.box(x,h-.59,z+1,.33,.1,.74,iron)
        lit.box(x,h-.669,z+1,.27,.06,.66,0xffc568)
      }
      if(!i)return
      const l=poles[i-1],a=6.15+.45*cos((i-1)*2)
      g.cable([l,a-.1,z],[x,h-.11,z],.81,iron)
      g.cable([l,a-.64,z],[x,h-.58,z],1.06,iron)
      if(i===2||i===4){
        cloth(g,wind,(l+x)/2,4.24,z+.09,x-l,i)
      }else{
        const at=(t:number):XYZ=>[l+(x-l)*t,(a-.64)*(1-t)+(h-.58)*t-4.24*t*(1-t),z]
        const n=Math.floor((x-l)/.81)
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,[u,y]=at(t)
          wind.face(paint[j%3],at(t-.32/n),[u+.06,y-.51,z+.13],at(t+.32/n))
        }
      }
    })
  }
  return {objects,probes}
}

// Palais du Maracana : salle couverte de la finale de la Coupe du Monde de Maracana. La caméra
// regarde le terrain de haut, depuis le sud : la salle s'ouvre donc de ce côté (simples panneaux
// lumineux), avec une grande tribune couverte au nord, des gradins pleins derrière les cages, un
// mur de fond à la bannière de la coupe, des rampes de projecteurs et un tableau d'affichage.
import {Scenery,type XYZ,type Probe} from './scenery.ts'
import {localPerson} from './extras.ts'
import type {Block} from './quartier.ts'

const ivory=0xfff6e3,ink=0x14203a,steel=0x56657a,navy=0x13233d,blue=0x1d4fa0,orange=0xf77f00,green=0x009e60,white=0xf6f4ee
const kits=[orange,green,white,0xffdf00,blue,0xce1126,0x75aadb,0x2b2b33]
const skins=[0x9b5637,0xe09762,0xc77447,0x8c492e,0x5e3424,0xf0c29a]

export function buildHall(kit:Block){
  const {g,lit,random,motion,edge,root,sign}=kit
  const objects:{name:string,anchor:XYZ,triangles:number}[]=[]
  const probes:Probe[]=[-14,0,14].map((x,i)=>({center:[x,6,-18],radius:7,tint:[orange,0xfff1c8,green][i],power:.26}))
  function place(name:string,x:number,y:number,z:number,draw:()=>void){
    const n=g.size+lit.size
    draw()
    objects.push({name:'salle · '+name,anchor:[x,y,z],triangles:g.size+lit.size-n})
  }
  /**
   * Un spectateur assis tourné vers le terrain (dx, dz : direction du regard). Deux plaques seulement,
   * buste et tête : la salle compte plus d'un millier de spectateurs dans le budget d'un terrain.
   */
  function fan(x:number,y:number,z:number,dx:number,dz:number){
    const shirt=kits[Math.floor(random()*kits.length)],skin=skins[Math.floor(random()*skins.length)]
    const top=y+.44+.12*random(),arms=random()<.25
    const plate=(cy:number,w:number,h:number,color:number)=>{
      if(dz)return g.panel(x,cy,z,w,h,color)
      const a=cy-h/2,b=cy+h/2,u=w/2
      g.face(color,[x,a,z+u*dx],[x,a,z-u*dx],[x,b,z-u*dx],[x,b,z+u*dx])
    }
    plate(y+.24,arms?.5:.36,.46,shirt)
    plate(top+.12,.22,.24,skin)
    // Bras levés pour une partie du public : la salle est debout pour la finale.
    if(arms)plate(top+.2,.56,.08,skin)
  }

  // Tribune principale couverte, côté nord, sur toute la longueur de la salle.
  for(let j=-4;j<=4;j++){
    const x=j*7.8,z=-15.2
    place('Tribune principale',x,0,z,()=>{
      g.box(x,.9,z-4.2,7.8,1.8,8.4,navy)
      for(let k=0;k<9;k++){
        const y=1.7+k*.5,b=z-.7-k*.9
        g.box(x,y,b,7.8,.44,.8,k%2?0x1a3157:0x203a66)
        for(let i=-5;i<=5;i++){
          const a=x+i*.69,seat=(k===4||k===5)&&Math.abs(i)<5?white:(i+k)%3===0?orange:(i+k)%3===1?green:blue
          g.panel(a,y+.36,b,.58,.32,seat)
          if(random()<.82)fan(a+.06*Math.sin(i+k),y+.22,b+.18,0,1)
        }
      }
      // Toiture en porte-à-faux, avec une rampe lumineuse sous la rive.
      g.box(x,10.35,z-4.3,7.8,.3,10.4,0x0c1730)
      g.box(x,9.9,z+.6,7.8,.5,.3,orange)
      lit.panel(x,9.6,z+.78,7.5,.08,0xfff7d6)
      g.box(x,5.3,z-9,.35,10.4,.4,steel)
    })
  }
  // Gradins pleins derrière chaque cage, en escalier vers l'extérieur.
  for(const s of [-1,1]){
    const x0=s*(edge+1.4)
    place('Gradins de virage',x0,0,0,()=>{
      for(let k=0;k<7;k++){
        const x=x0+s*k*.86,y=.9+k*.5
        g.box(x,y/2,0,.86,y,27,k%2?0x1a3157:0x203a66)
        for(let i=-13;i<=13;i++)if(random()<.8)fan(x,y+.1,i*.98+.2*Math.sin(i+k),-s,0)
      }
      g.box(x0+s*6.6,5,0,.5,10,28.4,0x0c1730)
      // Bâches aux couleurs de la coupe le long du premier rang.
      for(let i=-6;i<=6;i++)g.box(x0-s*.45,.55,i*2.1,.08,.7,1.9,i%3===0?orange:i%3===1?white:green)
    })
  }
  // Mur de fond, bannière de la coupe et tableau d'affichage suspendu.
  place('Mur de fond',0,0,-25.6,()=>{
    g.box(0,9,-25.6,72,18,.6,0x0a1428)
    g.box(0,15.2,-25.2,40,2.4,.3,blue)
    lit.panel(0,13.9,-25.02,39,.1,0xfff1c8)
    g.box(0,12.1,-14.6,6.4,3,1.4,ink)
    lit.panel(0,12.1,-13.88,5.9,2.5,0x061020)
    lit.panel(0,12.9,-13.86,5.2,.5,0xffc74a)
    lit.panel(0,11.6,-13.86,5.2,.9,0x8ff0ff)
    for(const s of [-1,1])g.rod([s*2.6,13.6,-14.6],[s*2.4,19,-15.6],.05,steel)
  })
  sign(0,15.2,-25.04,30,'COUPE DU MONDE DE MARACANA','#1d4fa0')
  sign(0,2.6,-14.9,8,'PALAIS DU MARACANA','#0c1730')
  // Rampes de projecteurs au-dessus des tribunes et des virages.
  for(const s of [-1,1])for(const x of [9,22]){
    const a=s*x
    place('Rampe de projecteurs',a,0,-20,()=>{
      g.box(a,13.4,-20,4.2,1.1,.4,ink)
      for(let k=-4;k<=4;k++)for(let n=-1;n<=1;n++)lit.panel(a+k*.44,13.4+.32*n,-19.79,.36,.26,0xfffbe0)
    })
  }
  for(const s of [-1,1])place('Projecteurs du virage',s*(edge+8),0,0,()=>{
    for(const z of [-9,0,9]){
      g.box(s*(edge+7.6),12.6,z,.4,.9,3.6,ink)
      for(let k=-3;k<=3;k++)lit.box(s*(edge+7.38),12.6,z+k*.46,.06,.6,.36,0xfffbe0)
    }
  })
  // Côté caméra, des panneaux lumineux bas laissent voir tout le terrain.
  for(let j=-5;j<=5;j++){
    const x=j*5.3
    place('Panneau lumineux',x,0,13.6,()=>{
      g.box(x,.45,13.75,5.1,.9,.3,ink)
      lit.panel(x,.47,13.91,4.9,.72,[orange,green,0xffdf00,blue][(j+8)%4])
    })
  }
  // Drapeaux agités dans la tribune principale pendant le match.
  for(let i=0;i<8;i++){
    const flag=new Scenery(),x=-26+i*7.4,y=4.4+(i%3)*.9,z=-17-(i%3)*1.6,col=kits[i%kits.length]
    flag.rod([0,0,0],[0,1.3,0],.03,steel)
    flag.face(col,[0,1.3,0],[.9,1.25,0],[.9,.72,0],[0,.78,0])
    motion(flag,'Drapeau de la tribune',(e,t)=>{
      e.setLocalPosition(x,y+.18*Math.max(0,Math.sin(t*2.1+i*1.7)),z)
      e.setLocalEulerAngles(0,0,18*Math.sin(t*2.3+i))
    },true)
  }
  for(const s of [-1,1])localPerson(root,{role:'vendor',x:s*16,y:0,z:-14.4,yaw:-s*.4})
  return {objects,probes}
}

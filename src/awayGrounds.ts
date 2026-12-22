import {Scenery,type XYZ,type Probe} from './scenery.ts'
import {localPerson} from './extras.ts'
import type {Block} from './quartier.ts'
import type {AwayGround} from './awayFacades.ts'

const {PI,sin,cos}=Math
const ivory=0xffedc5,wood=0x8e5437,ink=0x243041,gold=0xffbe28,teal=0x087c63,coral=0xdc4036
const palette={
  rose:[0xff5d56,0xffac64,0xe94875],dakar:[0xfebe2b,0x268f8a,0xc7472e],
  abidjan:[0xf47b18,0xffeed2,0x198669],atlas:[0x0c6148,0xfff4db,0xc42c44]
}

// Les pointes d'une pirogue remontent, la quille reste dans l'eau.
function pirogue(g:Scenery,color:number,w:number){
  const hull=(j:number,h:number,s:number):XYZ=>{
    const k=j/6
    return [w*k,h+.47*k**4,s*(.14+.45*(1-k*k))*(.52+h)]
  }
  for(let j=-6;j<6;j++)for(const s of [-1,1]){
    const bands=[0,.24,.32,.41,.49,.56]
    for(let i=0;i<5;i++){
      const a=bands[i],b=bands[i+1]
      g.face([color,ivory,j%2?gold:coral,ink,ivory][i],hull(j,a,s),hull(j+1,a,s),hull(j+1,b,s),hull(j,b,s))
    }
    if(s===1)g.face(wood,hull(j,.39,1),hull(j+1,.39,1),hull(j+1,.39,-1),hull(j,.39,-1))
    if(j===-6||j===5)g.box((j<0?-w:w),.75,0,.104,.68,.29,color)
  }
  for(const i of [-1,0,1])g.box(w*.49*i,.57,0,.23,.06,i?.97:1.18,wood)
}

export function buildAway(id:AwayGround,kit:Block){
  const {g,lit,wind,random,motion,edge,root,house,grove,palm,cloth,sign}=kit
  const colors=palette[id]
  const objects:{name:string,anchor:XYZ,triangles:number}[]=[]
  const probes:Probe[]=[-14,0,14].map((x,i)=>({center:[x,2.48,-18],radius:5.2,tint:colors[i],power:.21}))
  function place(name:string,x:number,y:number,z:number,draw:()=>void){
    const n=g.size+wind.size+lit.size
    draw()
    objects.push({name:id+' · '+name,anchor:[x,y,z],triangles:g.size+wind.size+lit.size-n})
  }
  function banner(x:number,y:number,z:number,span:number,sag:number){
    g.cable([x-span/2,y,z],[x+span/2,y,z],sag,ink)
    const n=Math.floor(span/.74)
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,l=x+(u-.5)*span,h=y-4*sag*u*(1-u)
      wind.face(colors[i%3],[l-.27,h,z],[l+.06,h-.48,z+.07],[l+.27,h,z])
    }
  }
  function merchant(x:number,z:number){
    localPerson(root,{role:'vendor',x,y:0,z,yaw:-x*.027})
  }
  function shade(x:number,z:number,color:number){
    place('Parasol',x,0,z,()=>{
      g.rod([x,0,z],[x,3,z],.05,wood)
      for(let i=0;i<10;i++){
        const ray=(j:number):XYZ=>[x+1.64*sin(j*PI/5),2.36,z+1.64*cos(j*PI/5)]
        g.face(i%2?ivory:color,[x,3,z],ray(i),ray(i+1))
      }
      g.box(x,.45,z+.68,1.63,.89,.56,wood)
      g.box(x,.91,z+.68,1.81,.07,.68,ivory)
      for(let i=-2;i<=2;i++)g.oval(x+.29*i,1.07,z+.72,.15,.15,.154,i%2?gold:0x6ca237,4)
    })
    merchant(x-.46,z+.13)
  }
  function pennant(x:number,z:number,h:number,i:number){
    place('Mât de fanion',x,0,z,()=>{
      g.rod([x,0,z],[x,h,z],.057,wood,.036)
      const stripe=(a:number,b:number):XYZ=>[x+a*.43,h-.07-b+.11*sin(2*a),z+.19*sin(a)]
      for(let j=0;j<3;j++)wind.face(colors[(i+j)%3],stripe(j,.74),stripe(j+1,.74),stripe(j+1,0),stripe(j,0))
    })
  }
  // Deux retours derrière les cages et une façade sud au-delà de la desserte.
  // Le placement laisse le passage libre aux caméras, même à ras du filet.
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(edge+2.63+random()*.66),z=-8.49+i*6.51
    place('Retour latéral',x,0,z,()=>house(x,0,z,6.36,id==='atlas'?3:id==='abidjan'?1:1+(i%2),i+1+side,-side*PI/2))
  }
  for(let j=-3;j<=3;j++){
    const x=j*7.89
    place('Façade sud',x,0,31,()=>house(x,0,31.4+.51*cos(j),7.74,id==='atlas'?3:1+Math.abs(j%2),j+4,PI))
  }
  if(id!=='atlas')for(let j=-3;j<=3;j++)pennant(j*7.58,29,3.8+.28*sin(j),j+3)

  if(id==='rose'){
    for(let j=-4;j<=4;j++){
      const x=j*7.15,z=-21.8-1.5*cos(j*2)
      place('Galerie ocre',x,0,z,()=>house(x,0,z,7.07,2+Number(j===-3||j===2),j+4))
      place('Jardinière du balcon',x,3.7,z+1.2,()=>{
        g.box(x,3.67,z+1.22,2.43,.33,.34,0x9a4038)
        for(let i=-4;i<=4;i++)wind.oval(x+i*.247,3.91+.06*cos(i),z+1.27,.2,.152,.21,i%2?0x466527:colors[Math.abs(i)%3],4)
      })
    }
    // Des pagnes séchent aux balcons : bandes verticales aux motifs de wax.
    for(const j of [-3,-1,1,3]){
      const x=j*7.15+1.5,z=-21.8-1.5*cos(j*2)+1.58
      place('Pagnes au balcon',x,2.2,z,()=>{
        for(let k=0;k<4;k++)g.panel(x+k*.34,2.55-.1*(k%2),z,.3,1.1+.14*(k%3),[0xf77f00,0x009e60,0x1c4f9c,0xf6c85c][(k+Math.abs(j))%4])
      })
    }
    for(const x of [-23,-13.2,-4.8,6.4,15.65,25]){
      const h=5.1+random()*1.62,z=-18.8+.51*cos(x)
      place('Flamboyant en fleurs',x,0,z,()=>{
        grove(x,0,z,h,2.02)
        for(let j=0;j<11;j++){
          const a=j*2.4,r=1.92*Math.sqrt(j/11)
          const u=x+r*sin(a),v=z+r*cos(a),y=h+.49-r*.39+.18*sin(a)
          g.rod([x,h*.49,z],[u,y,v],.06,wood,.026,4)
          wind.oval(u,y,v,1.01,.59,.86,[0xdb382b,0xf5693a,0xbe3336,0xed412c][j%4],5)
        }
      })
    }
    for(const [x,w] of [[-18.1,9.8],[-9,8.4],[.8,11.2],[11,9.24],[20.3,9.33]]){
      if(x===.8||x===-18.1)banner(x,4.19,-18.38,w,.65)
      else cloth(g,wind,x,4.44,-18.38,w,Math.round(Math.abs(x)))
    }
    for(let i=-8;i<=8;i++){
      const x=i*2.84,z=-17.61
      if(i%5===0)continue
      place('Mur fleuri',x,0,z,()=>{
        g.box(x,.547,z,2.81,1.09,.41,i%2?0xe8876e:0xea9467)
        g.box(x,1.14,z,2.84,.118,.46,ivory)
        if(i%3===0)localPerson(root,{role:'wall',x,y:1.2,z:z+.13,yaw:.04})
      })
    }
    shade(-.43,-17.78,0xd92d5e)
    sign(.3,2.69,-21.75,4.64,'ATELIER COUTURE','#8c2b42')
    for(let j=0;j<6;j++){
      const petals=new Scenery()
      for(let n=0;n<4;n++)petals.oval(.19*n,.53*sin(n*3),.56*cos(n*3),.064,.026,.069,colors[n%3],3)
      motion(petals,'Pétales de flamboyant',(e,t)=>{
        const u=(t*.197+j*.312)%1
        e.setLocalPosition(-23+j*9.5+sin(t*2+j),4.76*(1-u),-16.66+.47*cos(t+j))
        e.setLocalEulerAngles(0,86*t,24*sin(3*t))
      },true)
    }
  }

  if(id==='dakar'||id==='abidjan'){
    const sea=id==='dakar'
    const water=sea?0x329bb3:0x337c82
    g.box(0,0,-48,145,.116,54,water)
    for(let j=0;j<6;j++){
      const z=-24-j*6.7
      g.box(0,.062,z,138,.004,1+random()*1.24,sea?0x3faabd:0x47888a)
    }
    for(let i=0;i<80;i++){
      const x=100*(random()-.5),z=-21.5-35*random()
      g.box(x,.07,z,.28+random()*2,.005,.047,sea?0xb5e3d8:0x74b4b0)
    }
    for(let i=0;i<2;i++){
      const boat=new Scenery()
      pirogue(boat,sea?0x246597:0xda6235,3.68)
      if(sea){
        boat.rod([0,.44,0],[0,5.28,0],.063,wood)
        boat.face(ivory,[.08,1,0],[3.1,1.19,.13],[.08,5.24,0])
        boat.face(i?coral:gold,[-2.34,1.05,0],[-.05,1,0],[-.05,4.52,0])
      }else{
        for(const s of [-1,1])boat.box(2.23*s,1.08,0,.072,1.39,.062,wood)
        boat.box(0,1.78,0,5.06,.14,1.41,ivory)
      }
      motion(boat,'Traversée',(e,t)=>{
        e.setLocalPosition((i?1:-1)*(12+16*sin(.058*t+1.3*i)),.068+.066*sin(2*t+i),-28.7-5*i)
        e.setLocalEulerAngles(0,i?176:-3,1.55*sin(1.52*t))
      })
    }
    for(let j=0;j<4;j++){
      const bird=new Scenery()
      for(const s of [-1,1])bird.face(ink,[0,0,.04],[s*.39,.13,0],[0,0,-.17])
      motion(bird,'Oiseau du rivage',(e,t)=>{
        e.setLocalPosition(26*sin(.18*t+j*.16),5+j*.47+cos(.78*t+j),-29-2*j)
        e.setLocalScale(1,.86+1.4*cos(7*t+j),1)
      },true)
    }
  }
  if(id==='dakar'){
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=s*(17+7.21*j)
        place('Maison de pêcheur',x,0,-21,()=>house(x,0,-21,7.08,1+j,3+j+s))
      }
      for(let i=0;i<3;i++){
        const x=s*(9.56+i*4.36)
        place('Cocotier du rivage',x,0,-19.3,()=>palm(x,-19.3,6.16+2.13*random()))
      }
      shade(s*19,-17.82,0x3369b2)
    }
    for(const [i,x] of [-11,-3.95,4.74,12.07].entries()){
      const z=-18.56+sin(i)
      place('Pirogue au sec',x,0,z,()=>g.at(x,.13,z,.11*cos(i),()=>{
        pirogue(g,[coral,0x126681,0x0d926f,gold][i],3.34)
        for(const s of [-1,1])g.box(s*1.67,.13,0,.32,.26,1.07,wood)
      }))
    }
    for(let i=-3;i<=3;i++)pennant(i*6.76,-20,3.56+.67*cos(i*2),3+i)
    for(const x of [-7,8]){
      banner(x,3.46,-20,13.57,.64)
      place('Filet à sécher',x,0,-19.61,()=>{
        for(const s of [-1,1])g.box(x+2.48*s,1.37,-19.61,.064,2.74,.067,wood)
        for(let j=-7;j<=7;j++){
          const a=x+.31*j
          for(const s of [-1,1])g.rod([a,.98,-19.61],[a+.49*s,2.18,-19.61],.012,ivory,.012,3)
        }
        g.box(x,2.21,-19.61,5.2,.042,.046,wood)
      })
    }
  }
  if(id==='abidjan'){
    for(let i=-8;i<=8;i++){
      const x=i*5.9,h=5+random()*7+5*cos(i*1.7),z=-44-7*random()
      place('Tour de la lagune',x,0,z,()=>{
        g.box(x,h*.5,z,4.63,h,4.9,i%2?0x376578:0x698589)
        for(let k=1;k<h;k+=1.12)g.panel(x,k,z+2.47,4.58,.28,i%3?0xaab9af:0x426479)
        if(i%3===0)g.box(x,h+.47,z,2.78,.94,3,0x68757a)
        for(let j=-2;j<=2;j++){
          g.panel(x+j*.88,h*.5,z+2.49,i%2?.104:.19,h,i%2?0x23334f:0xd9bb91)
        }
        if(i%2)g.box(x,h+1.09,z,.047,2.19,.052,0x35405d)
        g.box(x,1.02,z+2.6,6.1,2.04,5,0x527c4d)
      })
    }
    g.box(0,2.6,-37,120,.53,2.3,0xad9583)
    for(let i=-5;i<=5;i++)g.box(i*8,1.27,-37,.64,2.6,1.78,0x847775)
    for(const s of [-1,1]){
      const x=s*11
      g.box(x,5.7,-37,.63,6.14,.59,0xe4c191)
      for(let i=-6;i<=6;i++)g.rod([x,8.67,-36.74],[x+i*1.47,2.79,-36.74],.034,ivory,.034,3)
      for(const a of [6.4,15,22.36])palm(a*s,-19.2,6+random()*2.2)
      house(22.2*s,0,-20,9.7,1,2+s)
      shade(s*10.79,-17.98,s<0?0xec7c17:0x0c9a70)
    }
    for(const x of [-19,-9,0,9,19]){
      g.rod([x,0,-18.71],[x,4.6,-18.71],.078,wood)
      if(x===-19)continue
      const span=Math.abs(x)>9?10:9
      g.cable([x-span,4.51,-18.71],[x,4.51,-18.71],.87,ink)
      for(let j=1;j<10;j++){
        const u=j*.1
        lit.oval(x-span*(1-u),4.42-3.48*u*(1-u),-18.71,.083,.118,.083,colors[j%3],4)
      }
    }
    for(let i=-5;i<=5;i++){
      if(!i||Math.abs(i)===3)continue
      const x=i*3.56,z=-17.37
      place('Table du maquis',x,0,z,()=>{
        g.box(x,.78,z,1.47,.089,.83,0x248474)
        g.box(x,.39,z,.17,.78,.17,ink)
        for(const s of [-1,1]){
          g.box(x+s,.29,z,.38,.58,.38,0xe46b32)
          g.rod([x+s*.21,.82,z],[x+s*.21,1.16,z],.055,0x597139,.038)
        }
      })
    }
    // Trois détails de rue ajoutés aux emplacements libres du front de lagune : alloco, eau en sachets, charbon.
    place('Étal d’alloco',-10.68,0,-17.4,()=>{
      const x=-10.68,z=-17.4
      g.box(x,.78,z,1.5,.09,.8,0xd9a64a)
      for(const s of [-1,1])g.box(x+s*.62,.39,z,.1,.78,.1,ink)
      g.box(x,.93,z,1.12,.17,.56,0x8a4a2a)
      for(let j=0;j<7;j++)g.oval(x-.48+.16*j,1.04,z+(j%2?.12:-.12),.085,.045,.06,0xf2b82e,4)
      g.box(x+.2,.86,z+.6,.46,.05,.3,ivory)
    })
    place('Eau en sachets',10.68,0,-17.4,()=>{
      const x=10.68,z=-17.4
      g.box(x,.34,z,1.2,.68,.66,0x2e6f9e)
      for(let j=0;j<8;j++)g.oval(x-.46+.13*j,.76+.02*(j%2),z+(j%3-1)*.16,.062,.04,.05,0xe8f6ff,4)
    })
    place('Sacs de charbon',2.3,0,-17.75,()=>{
      const x=2.3,z=-17.75
      for(let j=0;j<4;j++){
        const bx=x+(j%2)*.5-.25,by=.27+.3*Math.floor(j/2)
        g.box(bx,by,z,.46,.5,.34,0x4a403a)
        g.box(bx,by+.27,z,.2,.07,.16,ivory)
      }
    })
    merchant(.59,-18.24)
    g.box(0,.68,-17.72,2.26,1.36,.67,0x9b442e)
    sign(0,.77,-17.34,2,'POISSON BRAISÉ','#264134')
    for(const s of [-1,1])g.box(s*1.36,1.57,-17.75,.096,3.14,.074,wood)
    g.box(0,3.15,-17.75,3.5,.18,2.01,0xdf7634)
    sign(0,2.96,-16.68,3.37,'LE MAQUIS','#984027')
    for(let i=0;i<3;i++){
      const smoke=new Scenery()
      smoke.oval(0,0,0,.105,.084,.116,0xdfc7a6,5)
      motion(smoke,'Fumée du gril',(e,t)=>{
        const u=(i/3+t*.8)%1,k=.23+sin(u*PI)
        e.setLocalPosition(-.41-u*.41,1.42+u*1.39,-17.64)
        e.setLocalScale(k,k*1.41,k)
      },true)
    }
  }
  if(id==='atlas'){
    // Gradins en béton, coques des sièges et toiture en porte-à-faux.
    const pine=0x055c4c,light=0x079165
    for(let j=-4;j<=4;j++){
      const x=j*7.8,z=-17.06-.118*j*j
      place('Tribune couverte',x,0,z,()=>{
        g.box(x,1.02,z-3.97,7.79,2.04,7.61,0x958777)
        for(let k=0;k<9;k++){
          const y=1.92+k*.436,b=z-.8-k*.81
          g.box(x,y,b,7.8,.46,.84,0x828477)
          for(let i=-5;i<=5;i++){
            const a=x+i*.605,c=(k===3||k===4)&&Math.abs(i)<4?ivory:(i+k)%3?pine:light
            g.panel(a,y+.405,b,.54,.38,c)
            g.face(c,[a-.27,y+.245,b+.39],[a+.27,y+.245,b+.39],[a+.27,y+.245,b],[a-.27,y+.245,b])
            // Les plans lointains partagent le lot du béton. Les silhouettes
            // au premier rang restent les personnages articulés du public.
            if(random()>.53||Math.abs(i)===5)continue
            const u=a+.078*sin(i+k),v=y+.31,d=b+.27
            const kit=[ivory,0x088355,0x287a63,0xe44943,0xf4e2be,0x334c58][Math.floor(random()*6)]
            const skin=[0x9b5637,0xe09762,0xc77447,0x8c492e][Math.floor(random()*4)]
            const top=v+.44+.13*random()
            g.face(kit,[u-.18,v,d],[u+.18,v,d],[u+.216,top,d-.1],[u-.216,top,d-.1])
            g.panel(u,top+.123,d,.23,.253,skin)
            g.panel(u,top+.244,d+.01,.25,.104,i%3?0x312631:kit)
            if(i%4===0)for(const side of [-1,1]){
              g.rod([u+side*.181,top-.084,d],[u+side*.245,top+.26,d],.045,skin,.042,3)
            }
          }
        }
        g.box(x,6.21,z-8.11,7.8,2.63,.28,pine)
        for(let i=-3;i<=3;i++){
          g.panel(x+i*1.08,6.65,z-7.95,.94,1.12,0x285469)
          g.panel(x+i*1.08,7.19,z-7.93,.94,.096,ivory)
        }
        g.box(x,4.32,z-8.66,.34,8.64,.46,ivory)
        for(let i=0;i<4;i++){
          const l=x-3.9+i*1.95
          g.face(i%2?0xf8eed4:0xded8bd,[l,7.47,z+.65],[l+1.95,7.47,z+.65],[l+1.95,8.62,z-8.9],[l,8.62,z-8.9])
        }
        for(const s of [-1,1]){
          g.rod([x,6.78,z-8.3],[x+s*3.8,7.46,z+.61],.082,ink)
          g.rod([x,8.63,z-8.41],[x+s*3.8,7.46,z+.61],.082,ivory)
        }
        g.box(x,7.41,z+.63,7.8,.26,.24,pine)
        lit.panel(x,7.29,z+.76,7.56,.067,0xfff5c5)
      })
      for(let i=0;i<3;i++){
        const u=x+(i-1)*2.6
        place('Zellige du virage',u,.99,z,()=>{
          g.box(u,1.01,z,2.59,2.02,.37,i%2?pine:light)
          for(let k=-2;k<=2;k++){
            const a=u+k*.48,h=1.22,b=z+.203
            g.face(ivory,[a-.234,h,b],[a,h-.37,b],[a+.234,h,b],[a,h+.37,b])
            g.face(pine,[a-.144,h,b+.02],[a,h-.23,b+.02],[a+.144,h,b+.02],[a,h+.23,b+.02])
          }
        })
      }
    }
    sign(0,2.94,-16.94,6.72,'ATLAS  •  CASABLANCA','#06503d')
    for(const s of [-1,1]){
      merchant(s*20,-16.63)
      for(const x of [13.35,24.43]){
        const a=s*x
        place('Batterie de projecteurs',a,0,-26,()=>{
          g.box(a,5.78,-26,.22,11.56,.22,0x596774)
          g.box(a,11.47,-26,3.36,1.48,.31,ink)
          for(let k=-3;k<=3;k++)for(let n=-1;n<=1;n++)lit.panel(a+k*.451,11.47+.44*n,-25.8,.366,.333,0xfffbc4)
        })
      }
      for(let i=0;i<4;i++)pennant(s*(5.11+i*5.6),-17.31-i*.2,4.26,3+i)
      for(let i=0;i<3;i++){
        const bar=new Scenery()
        bar.box(0,0,0,1.35,.105,.056,i===0?0xe9364a:ivory)
        motion(bar,'Bandeau du virage',(e,t)=>e.setLocalPosition(s*(6+i*1.73+3.12*(1+sin(1.87*t))),1.83,-16.72),true)
      }
    }
  }
  return {objects,probes}
}

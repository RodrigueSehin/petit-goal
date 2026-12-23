import type {AwayGround} from './awayFacades.ts'
import type {Entity} from 'playcanvas'
import {Scenery,type Probe,type XYZ} from './scenery.ts'
import type {StadiumId} from './stadiums.ts'
import {puddles} from './stadiums.ts'

type Layers={
  g:Scenery,wind:Scenery,lit:Scenery,id:Exclude<StadiumId,'quartier'|AwayGround>,X:number,Z:number,random:()=>number
  motion:(shape:Scenery,name:string,step:(e:Entity,t:number)=>void,optional?:boolean)=>Entity
}
const {sin,cos,PI}=Math
const iron=0x2a394a,ivory=0xffefce,red=0xc44e38,wood=0x88543f,leaf=0x549043
// Chaque inscription correspond à un objet implanté avant fusion des lots.
// Les compteurs excluent le terrain, les personnages et tous les accessoires
// mobiles. Les sondes restent à leur position dans le repère de la ville.
export function placeLayers({g,wind,lit,id,X,Z,random,motion}:Layers){
  const objects:{name:string,anchor:XYZ,triangles:number}[]=[]
  const probes:Probe[]=[]
  const mark=(x:number,y:number,z:number,radius:number,tint:number,power=.18)=>{
    probes.push({center:[x,y,z],radius,tint,power})
  }
  const place=(name:string,x:number,y:number,z:number,draw:()=>void)=>{
    const n=g.size+wind.size+lit.size
    draw()
    objects.push({name,anchor:[x,y,z],triangles:g.size+wind.size+lit.size-n})
  }
  const drift=(name:string,draw:(mesh:Scenery)=>void,move:(e:Entity,t:number)=>void)=>{
    const m=new Scenery()
    draw(m)
    motion(m,name,move,true)
  }
  const [bladeCount,span,tip,color]={
    chezln:[9,.54,.77,0x90c750],
    biyem:[8,.52,.73,0x8ac254],douala:[9,.67,.63,0x52a058],dschang:[11,.23,.89,0xb2bc53],
    kribi:[8,.64,.82,0x519352],paris:[12,.32,.92,0x85967b],rio:[6,.58,.52,0xadad43],
    naples:[10,.61,.72,0x76a148],buenos:[9,.29,.84,0xc7bd5a],london:[8,.53,.64,0x66996a],tokyo:[6,.39,.82,0x57ae96],
    salle:[8,.5,.7,0x2a4f8a]
  }[id]
  function plant(x:number,y:number,z:number,h:number){
    const phase=random()*6.28
    for(let a=0;a<bladeCount;a++){
      const d=span*h,dx=d*cos(a*2.4+phase),dz=d*sin(a*2.4+phase)
      wind.face(a%2?leaf:color,[x,y,z],[x+dx*.67-dz*.18,y+h*.6,z+dz*.67+dx*.18],
        [x+dx,y+h*(tip+.29*random()),z+dz],[x+dx*.64+dz*.18,y+h*.57,z+dz*.64-dx*.18])
    }
  }
  // La promenade de Chez DJESS garde ses voies même sur le petit terrain.
  const edge=id==='chezln'?-17.55:-Z-3.32
  if(id==='chezln'){
    const ink=0x143748,lagoon=0x08887f,terra=0xc75a39,sun=0xffb83f,mint=0x46e4c6
    mark(0,3.5,-18.1,7,mint,.27)
    for(const s of [-1,1])mark(s*6,2,-18,5,sun,.22)
    // Deux crêtes superposées, avec une pente dégagée à l'ouest de l'atelier.
    for(let i=0;i<2;i++){
      const ridge=(x:number):XYZ=>[x,8+i*4+3*sin(.16*x+i*4)+2*cos(.28*x+2*i),-44-i*11+2*cos(x*.2)]
      for(let x=-60;x<60;x+=3){
        const a=ridge(x),b=ridge(x+3)
        g.face(i?0x506680:0x34635a,[x,-2,a[2]],[x+3,-2,b[2]],b,a)
        if(i)continue
        const y=a[1]*(.25+random()*.47)
        place('Maison en crête',x,y,-39,()=>{
          g.box(x,y*.5,-39,2.84,y,2.96,[0xbe8464,0x9b836d,0xd8996e][Math.abs(x/3)%3])
          g.box(x,y,-39,3.02,.16,3.14,0x803f35)
          for(const s of [-1,1])lit.panel(x+s*.6,y-.64,-37.47,.45,.57,0xf9ab50)
        })
      }
    }
    place('Atelier des hauteurs',0,0,-19,()=>{
      g.box(0,2.45,-22,15.4,4.9,6,terra)
      g.panel(0,1.68,-18.98,14.8,3.36,ink)
      g.box(0,4.07,-18.83,15.8,1.66,.55,ink)
      g.box(0,4.94,-21.85,16,.18,6.95,ivory)
      g.box(0,3.2,-18.44,15.8,.16,1.86,lagoon)
      lit.box(0,3.12,-17.54,15.79,.049,.062,mint)
      for(const s of [-1,1]){
        g.box(s*5.65,4.1,-18.53,3.24,1.37,.1,terra)
        for(let k=0;k<4;k++){
          const x=s*(4.56+.67*k)
          for(const j of [-1,1])lit.rod([x,4.1+j*.43,-18.45],[x+s*.34,4.1,-18.45],.058,k%2?ivory:sun,.058,4)
        }
      }
      // Pergola à lames avec garde-corps, éclairée sous la rive du toit.
      for(const s of [-1,1]){
        for(const z of [-19.22,-23.3])g.box(6.15*s,6.35,z,.17,2.8,.17,ink)
        g.box(0,7.65,-21.26+2.12*s,13.4,.21,.21,ink)
      }
      for(let k=-10;k<=10;k++)g.box(k*.64,7.8,-21.38,.39,.15,5.37,k%2?terra:0xe18a50)
      g.box(0,5.31,-18.96,15.32,.55,.38,lagoon)
      lit.box(0,5.57,-18.75,15.35,.058,.061,mint)
    })
    for(let i=-4;i<=4;i++){
      const x=i*1.62
      place('Verrière de l’atelier',x,1.6,-18.85,()=>{
        g.panel(x,1.56,-18.87,1.52,2.95,i%3?0x285565:0x336e78)
        g.face(0x487f87,[x-.76,2,-18.84],[x+.56,3,-18.84],[x+.76,3,-18.84],[x-.76,1.59,-18.84])
        lit.panel(x,2.68,-18.8,1.45,.09,0xffca64)
        g.box(x,1.01,-18.64,1.5,.12,.7,wood)
        if(i){
          g.box(x,1.37,-18.56,.07,.7,.07,ink)
          g.box(x,1.56,-18.54,.98,.53,.075,ink)
          for(let j=0;j<3;j++)lit.panel(x-.13+j*.08,1.71-.13*j,-18.49,.48-.12*j,.039,j===1?sun:mint)
        }
      })
    }
    for(const s of [-1,1]){
      g.cable([0,7.56,-19.08],[s*6.11,7.56,-19.08],.64,ink)
      for(let i=0;i<6;i++){
        const u=(i+.5)/6
        lit.oval(s*6.11*u,7.43-2.56*u*(1-u),-19.08,.083,.124,.083,0xffc858,4)
      }
      for(const j of [0,1,3,4,6]){
        const x=s*(9.66+j*1.53)
        place('Bac de fleurs de la coursive',x,0,edge,()=>{
          g.box(x,.26,edge,1.37,.52,.7,j%2?lagoon:terra)
          g.box(x,.52,edge,1.42,.065,.74,ivory)
          for(let k=-1;k<=1;k++){
            plant(x+k*.41,.54,edge,.77+random()*.33)
            wind.oval(x+k*.41,1.13+.11*sin(x+k),edge+.08,.14,.119,.12,k?0xff6942:sun,4)
          }
        })
      }
      // Ventilateurs de la terrasse. Les pales tournent autour de l'axe du moyeu.
      for(const k of [1,2]){
        const x=s*(k===1?1.56:4.48)
        g.rod([x,7.68,-21],[x,6.97,-21],.042,ink)
        drift('Ventilateur de terrasse',m=>{
          m.oval(0,0,0,.15,.11,.15,ink,4)
          for(let n=0;n<3;n++)m.at(0,0,0,n*2*PI/3,()=>m.box(.52,0,0,.85,.052,.22,ivory))
        },(e,t)=>{e.setLocalPosition(x,6.97,-21);e.setLocalEulerAngles(0,s*t*(147+19*k),0)})
      }
      const pole=s*10.8
      g.rod([pole,0,-17],[pole,6.2,-17],.078,ink,.045)
      drift('Flamme de la colline',m=>{
        m.face(lagoon,[0,0,0],[s*1.73,-.24,0],[s*1.25,-1.07,0],[0,-.89,0])
        m.face(sun,[0,-.29,.01],[s*1.55,-.47,.01],[s*1.42,-.65,.01],[0,-.48,.01])
      },(e,t)=>{e.setLocalPosition(pole,6.11,-17);e.setLocalEulerAngles(0,15*sin(2.3*t+s),3*cos(3.1*t+s))})
      drift('Papillon des jardinières',m=>{
        for(const k of [-1,1])m.face(k<0?sun:ivory,[0,0,0],[k*.14,.08,-.08],[k*.09,.036,.09])
      },(e,t)=>{
        e.setLocalPosition(s*(13+2.4*sin(.86*t+s)),1.48+.27*sin(t*2+s),edge+.52*cos(t*.9))
        e.setLocalScale(1,.76+.69*sin(t*29+s),1)
      })
    }
  }
  if(id==='biyem'){
    mark(2,1,-16,4,0xfdb74c);mark(-7,.6,edge,5,0xff9049);mark(12,2,-18,8,0x7bd778,.09)
    for(const s of [-1,1])for(let n=0;n<6;n++){
      const x=s*(6.3+n*1.56),z=edge-.16*sin(n)
      place('Piquet de la pépinière',x,0,z,()=>{
        g.rod([x,0,z],[x+.07,.59+.15*sin(n),z],.068,wood,.059)
        g.rod([x,.37,z],[x+s*1.51,.34,edge-.16*sin(n+1)],.035,0xae754a)
      })
      place('Pot de bouture',x+.41,0,z,()=>{
        g.rod([x+.41,0,z],[x+.41,.35,z],.14,red,.23)
        g.rod([x+.41,.31,z],[x+.41,.39,z],.24,0xe4936a)
        plant(x+.41,.36,z,.39+random()*.39)
      })
      place('Bougainvillier',x+.91,0,z,()=>{
        plant(x+.91,0,z,.91)
        for(let k=0;k<3;k++)wind.oval(x+.88+.16*cos(k*2),.61+.13*k,z+.12,.106,.085,.11,k%2?ivory:0xe34372,4)
      })
    }
    for(let i=0;i<8;i++){
      const x=.68+.36*i
      place('Bouteille consignée',x,1.09,-16.16,()=>{
        g.rod([x,1.09,-16.16],[x,1.32,-16.16],.055,0x285d48)
        g.rod([x,1.32,-16.16],[x,1.44,-16.16],.051,0x285d48,.021)
        g.panel(x,1.21,-16.1,.083,.09,i%2?red:ivory)
      })
    }
    // Coin de grillade : sacs de charbon et tabourets en plastique autour du foyer.
    for(let k=0;k<3;k++)place('Sac de charbon',-7.1-.46*k,0,edge-.1*k,()=>{
      g.box(-7.1-.46*k,.21,edge-.1*k,.4,.42,.26,k%2?0x3b3a36:0xc9b48a)
      g.box(-7.1-.46*k,.43,edge-.1*k,.34,.05,.2,0x6a6a62)
    })
    for(let k=0;k<3;k++){
      const x=-3.9+.62*k,z=edge-.3+.1*sin(k*2)
      place('Tabouret de maquis',x,0,z,()=>{
        g.rod([x,0,z],[x,.36,z],.2,[0xf77f00,0x009e60,ivory][k],.26,8)
        g.rod([x,.34,z],[x,.4,z],.34,[0xf77f00,0x009e60,ivory][k],.34,8)
      })
    }
    g.rod([-5.06,0,edge],[-5.06,.82,edge],.27,iron,.39,10)
    lit.oval(-5.06,.81,edge,.42,.067,.41,0xff9543)
    g.rod([4,0,edge],[4,2.11,edge],.028,wood)
    drift('Moulinet',m=>{
      for(let k=0;k<4;k++){
        const x=.43*cos(k*PI/2),y=.43*sin(k*PI/2)
        m.face([red,ivory,0x45a89c,0xfac945][k],[0,0,0],[x,y,0],[x*.84-y*.56,y*.84+x*.56,.13])
      }
    },(e,t)=>{e.setLocalPosition(4,2.11,edge+.07);e.setLocalEulerAngles(0,0,t*137+53*sin(t))})
    drift('Braise de la cour',m=>{
      for(let i=0;i<6;i++)m.oval(.09*sin(i),i*.16,0,.09,.13,.088,0xe4c59e,5)
    },(e,t)=>e.setLocalPosition(-5+.24*sin(t*2),.94+t*.64%1,edge))
    drift('Feuilles de manguier',m=>{
      for(let k=0;k<8;k++)m.face(k%2?leaf:0xc5ab33,[k,0,0],[k+.11,.032,.08],[k+.31,.041,0],[k+.1,.02,-.09])
    },(e,t)=>e.setLocalPosition(6+sin(t*2),1.67-(t*.53)%1.72,edge))
    drift('Papillons',m=>{
      for(let i=0;i<9;i++){
        const x=i*.7
        for(const s of [-1,1])m.face(i%2?0xffc740:ivory,[x,sin(i)*.24,0],[x+s*.094,sin(i)*.24+.07,.1],[x+s*.08,sin(i)*.24+.07,-.08])
      }
    },(e,t)=>e.setLocalPosition(-12+.84*sin(t),1.23+.28*sin(4*t),edge+.22*cos(t*3)))
  }
  if(id==='douala'){
    mark(-6,3,-20,6,0xffbd69);mark(3,2,-20,5,0xffb650,.11);mark(12,1,-16,4,0xeec299)
    for(let n=0;n<16;n++){
      const x=-19.5+n*2.6,z=-15.57
      place('Dalle sur caniveau',x,0,z,()=>{
        g.box(x,.051,z,2.54,.11,.58,0x796960)
        for(let i=-2;i<=2;i++)g.box(x+i*.27,.11,z,.093,.02,.41,iron)
      })
      place('Borne de rue',x-1.1,0,z,()=>{
        g.rod([x-1.1,0,z],[x-1.1,.58,z],.082,0xd23d25,.071)
        g.rod([x-1.1,.34,z],[x-1.1,.46,z],.083,ivory)
      })
      place('Acanthes du fossé',x+.85,0,z+.43,()=>plant(x+.85,0,z+.43,.45+random()*.37))
    }
    // Des rides brisées à la surface, légèrement décalées d'une flaque à l'autre.
    for(const [j,[x,z,w,h]] of puddles.entries()){
      drift('Reflets de pluie '+j,m=>{
        for(let i=0;i<6+j;i++){
          const u=w*.49*sin(i*11+j),v=h*.53*cos(j+i*3.74),l=.07+.13*random()
          m.face(i%3?0x8db0b5:0xcbd8c7,[u-l,0,v],[u+l,0,v+.025],[u+.41*l,0,v-.023],[u-.98*l,0,v-.019])
        }
      },(e,t)=>{
        e.setLocalPosition(x+.066*sin(t*1.42+j),.011,z+.025*cos(t*2.14+j))
        e.setLocalScale(.84+.11*sin(t*2+j),1,.81+.16*cos(t*1.73+j))
      })
    }
    g.box(-6,5.76,-20.24,.87,.093,.18,wood)
    drift('Fanion du maquis',m=>{
      m.rod([0,0,0],[0,-.18,0],.04,iron,.04,5)
      m.face(0xf77f00,[-.2,-.18,0],[.2,-.18,0],[0,-.62,0])
      m.face(0x009e60,[-.2,-.18,.01],[0,-.62,.01],[.02,-.62,.01])
    },(e,t)=>{e.setLocalPosition(-6,5.75,-20.24);e.setLocalEulerAngles(0,0,29*sin(2.9*t)*Math.max(0,sin(.5*t)))})
    drift('Gouttières',m=>{
      for(let i=0;i<34;i++)m.panel(14*random()-18,random()*3,-19.47,.028,.21,0x9ed4e2)
    },(e,t)=>e.setLocalPosition(0,-(t*3%1),0))
  }
  if(id==='dschang'){
    mark(-8,2,-18,6,0xffca72);mark(6,3,-31,8,0xffc486);mark(0,0,-21,8,0x65c9de)
    for(let n=0;n<16;n++){
      const x=-19.5+n*2.6,z=-20.4-.28*sin(n)
      place('Pieu de ponton',x,0,z,()=>{
        g.rod([x,0,z],[x,.86,z],.095,wood)
        g.rod([x,.69,z],[x,.76,z],.11,0xf1bc6a)
        g.cable([x,.72,z],[x+2.6,.72,-20.4-.28*sin(n+1)],.28,0x865339)
      })
      place('Roseaux',x+.49,0,z,()=>plant(x+.49,0,z,1.52))
      place('Nénuphar',x+.86,0,z-1.26,()=>{
        g.oval(x+.86,.06,z-1.26,.39,.03,.23,0x60924c,6)
        g.oval(x+.92,.11,z-1.23,.091,.079,.13,ivory,5)
      })
    }
    drift('Caïman du lac',m=>{
      m.oval(0,0,0,.95,.09,.22,0x3d5a2e)
      m.oval(1,.02,0,.36,.07,.14,0x486a34)
      m.oval(.2,.1,.1,.07,.06,.06,0xf2d36b);m.oval(.2,.1,-.1,.07,.06,.06,0xf2d36b)
      for(let i=1;i<6;i++)m.oval(-.2*i-.5,.03,0,.28-.03*i,.06,.1,0x35502a)
    },(e,t)=>{e.setLocalPosition(4.49*sin(t*.27),.04+.02*cos(t*3),-23.31+cos(t*.27));e.setLocalEulerAngles(0,t*.27*180/PI,0)})
    drift('Libellules',m=>{
      for(let i=0;i<4;i++){
        m.rod([i,0,.13],[i,0,-.11],.021,0x47bfe3)
        for(const s of [-1,1])m.oval(i+.085*s,.03,0,.128,.017,.034,0xb9dce4,4)
      }
    },(e,t)=>e.setLocalPosition(5+sin(1.6*t),1.02+.36*sin(t*3),-20.11+.4*cos(t*.84)))
    for(let i=0;i<8;i++){
      const x=-13+.51*i
      g.rod([x,0,-17.55],[x,.51,-17.55],.18,0xb46b38,.25,8)
      for(let j=0;j<4;j++)g.rod([x,.15+.098*j,-17.55],[x,.18+.098*j,-17.55],.21+.014*j,0xf0b563)
    }
  }
  if(id==='kribi'){
    mark(-14,7,-27,7,0xff9748);mark(-15,1,-16,4,0xfc7b41);mark(5,1,-22,8,0x87dde7)
    for(let n=0;n<15;n++){
      const x=-11.9+n*1.79,z=-15.58
      place('Bouée de filet',x,0,z,()=>{
        g.oval(x,.29,z,.16,.22,.16,n%2?red:ivory,6)
        g.rod([x,.22,z],[x,.31,z],.159,0x2c96ae)
        g.cable([x,.23,z],[x+1.79,.23,z],.19,0xa27442)
      })
      place('Coquillage',x+.39,0,z+.35,()=>{
        g.oval(x+.39,.056,z+.35,.14,.063,.11,0xffe8b3,6)
        g.oval(x+.46,.081,z+.39,.064,.051,.052,0xeb9964,5)
      })
      place('Pandanus',X+2.85,0,-13+n*1.8,()=>plant(X+2.85,0,-13+n*1.8,1.1+random()))
    }
    g.rod([-13.44,0,-15.44],[-13.44,1.14,-15.44],.32,iron,.45)
    lit.oval(-13.44,1.14,-15.44,.45,.12,.45,0xff7842)
    for(let i=0;i<5;i++)g.rod([-13.81,1.23,-15.68+i*.117],[-13.05,1.23,-15.68+i*.117],.046,0xebac63)
  }
  if(id==='paris'){
    mark(-12,4,-16,5,0xffb855);mark(12,4,-16,5,0xffb855);mark(-3,3,-18,4,0x298dbb)
    for(let n=0;n<16;n++){
      const x=-21+n*2.8,z=-15.04
      place('Borne de fonte',x,0,z,()=>{
        g.rod([x,0,z],[x,.71,z],.086,0x354645,.059)
        g.oval(x,.75,z,.088,.091,.088,0x51615b,5)
      })
      place('Bac municipal',x+1,0,z,()=>{
        g.box(x+1,.29,z,1.42,.57,.46,0x57766d)
        for(const s of [-1,1])g.panel(x+1+s*.57,.28,z+.24,.08,.56,0xb8b9a0)
      })
      place('Lavandes',x+1,.58,z,()=>{
        for(const s of [-1,1])plant(x+1+s*.35,.55,z,.58)
        wind.oval(x+1,.96,z,.44,.13,.21,0x9787ac,5)
      })
    }
    g.box(3.6,4.29,-17.14,.48,.49,.13,0x284843)
    drift('Horloge du quai',m=>{
      m.oval(0,0,0,.21,.21,.021,ivory,12)
      m.panel(0,.074,.021,.028,.16,iron)
      m.panel(.058,0,.024,.123,.032,iron)
    },(e,t)=>{e.setLocalPosition(3.6,4.29,-17.02);e.setLocalEulerAngles(0,0,-t*6)})
    drift('Pigeons du viaduc',m=>{
      for(let n=0;n<5;n++)for(const s of [-1,1])m.face(iron,[n,.17*n,0],[n+.26*s,.32+n*.17,0],[n,.17*n,.26])
    },(e,t)=>e.setLocalPosition(18*cos(t*.18),9+.64*sin(t*2),-16.09+1.1*sin(t*.18)))
    drift('Feuilles de platane',m=>{
      for(let n=0;n<36;n++)m.oval(random()*38-19,random()*1.24,0,.09,.032,.07,0xd39148,4)
    },(e,t)=>e.setLocalPosition(sin(t),.36-.25*sin(t*2),edge))
  }
  if(id==='rio'){
    mark(-13,4,-21,9,0xf88951);mark(5,3,-21,6,0xffce56);mark(20,0,-29,8,0x69e6ef)
    for(let n=0;n<14;n++){
      const x=-19.5+n*3,z=-15.37-.14*sin(.68*n)
      place('Bloc de soutènement',x,0,z,()=>{
        g.box(x,.38,z,2.98,.76,.31,n%2?0x18a5a8:0xf0b343)
        g.box(x,.79,z,3,.079,.39,0xe7d4a3)
        for(let k=-2;k<=2;k++){
          const u=x+.56*k
          g.face(n%2?0xfbb542:0x208785,[u-.25,.14,z+.16],[u+.25,.14,z+.16],[u,.65,z+.16])
        }
      })
      place('Pneu de jardin',x+.26,.83,z,()=>{
        g.rod([x+.26,.83,z],[x+.26,1.07,z],.33,n%2?red:0x388fc2,.39,9)
        g.rod([x+.26,1.07,z],[x+.26,1.09,z],.39,0x5f443f,.28,9)
        plant(x+.26,1,z,.52+random()*.47)
      })
      const u=-18+39*(n+.5)/14,t=((u+18)%13)/13,y=5.56-5.08*t*(1-t)
      place('Lampe de guinguette',u,y,-16.74,()=>{
        g.rod([u,y,-16.74],[u,y-.38,-16.74],.02,iron)
        lit.oval(u,y-.42,-16.74,.089,.135,.09,n%2?0xfced99:0xff8054,5)
      })
    }
    for(let k=0;k<11;k++){
      const x=-23+.28*k
      g.box(x,k*.104,-15.8,.29,.208*k,1.16,0xd9b28a)
      g.rod([x,k*.208,-15.31],[x,.87+k*.208,-15.31],.034,iron)
    }
    g.rod([-23,.87,-15.31],[-20,3.05,-15.31],.061,0x357776)
    drift('Vautour au-dessus du morro',m=>{
      for(const s of [-1,1])m.face(iron,[0,0,0],[s*1.07,.28,-.25],[s*.54,.1,.36])
    },(e,t)=>{e.setLocalPosition(12+9*cos(t*.35),9.55+.69*sin(t),-23+6*sin(t*.35));e.setLocalEulerAngles(0,-t*.35*180/PI,16)})
  }
  if(id==='naples'){
    mark(-2,1,-18,4,0xffab55);mark(4,2,-18,3,0x50c0ff);mark(15,3,-19,6,0xfe9d72)
    for(let n=0;n<15;n++){
      const x=-19+n*2.7,z=-15.19
      place('Chasse-roue',x,0,z,()=>{
        g.rod([x,0,z],[x,.53,z],.18,0x80726c,.13,8)
        g.oval(x,.53,z,.141,.081,.141,0xa28f7e,8)
        g.cable([x,.48,z],[x+2.7,.48,z],.29,0x483e42)
      })
      place('Pot de basilic',x+.48,0,z,()=>{
        g.rod([x+.48,0,z],[x+.48,.36,z],.15,0xb45237,.23)
        g.rod([x+.48,.27,z],[x+.48,.36,z],.24,0xd87943)
        plant(x+.48,.36,z,.39+random()*.34)
      })
      const u=-19+n*2.62,y=6.84+.72*cos(n*.69)
      place('Fanion du vicolo',u,y,-17.4,()=>{
        wind.face(n%2?0x2192cf:ivory,[u-.43,y,-17.4],[u+.43,y,-17.4],[u,y-.77,-17.4])
        if(n<14)g.rod([u,y,-17.4],[u+2.62,6.84+.72*cos((n+1)*.69),-17.4],.022,iron)
        if(n%7===0)g.rod([u,y,-17.4],[u,6.98,-20.11],.048,iron)
      })
    }
    g.rod([8,6.98,-20.03],[8,6.98,-18.21],.055,iron)
    g.oval(8,6.98,-18.27,.14,.14,.099,wood)
    drift('Corde du panier',m=>m.rod([0,0,0],[0,-1,0],.014,wood),
      (e,t)=>{e.setLocalPosition(8,6.98,-18.27);e.setLocalScale(1,4.08-1.36*cos(t*.52),1)})
    drift('Panier de provisions',m=>{
      m.rod([0,0,0],[0,.44,0],.34,0xb06c32,.45,8)
      for(let i=0;i<4;i++)m.rod([0,.08+.1*i,0],[0,.112+.1*i,0],.37+.026*i,0xe29e53)
      for(const s of [-1,1])m.rod([s*.4,.38,0],[0,.84,0],.021,wood)
      m.oval(0,.42,0,.31,.13,.31,0xd9412b)
    },(e,t)=>e.setLocalPosition(8,2.06+1.36*cos(t*.52),-18.27))
    g.box(1.65,3.46,-19.38,.54,.12,1.82,wood)
    g.rod([1.65,3.52,-18.73],[1.65,3.87,-18.73],.099,0xd5d4b4,.141,8)
    g.rod([1.65,3.87,-18.73],[1.65,3.94,-18.73],.145,0x9aa5a1,.025,8)
    drift('Flammes votives',m=>{
      for(let i=-2;i<=2;i++)m.oval(.18*i,0,0,.029,.07,.027,0xffae23,4)
    },(e,t)=>e.setLocalPosition(-2+.017*sin(t*13),1.23+.014*cos(t*15),-17.85))
    drift('Cafetière du balcon',m=>{
      for(let n=0;n<5;n++)m.oval(.041*sin(n),n*.093,0,.043+.009*n,.081,.055,0xdbc7ac,5)
    },(e,t)=>e.setLocalPosition(1.65+.11*sin(t*3),3.91+t*.48%.46,-18.73))
    drift('Hirondelles',m=>{
      for(let i=0;i<4;i++)for(const s of [-1,1])m.face(iron,[i,0,i],[i+s*.36,.12,i-.09],[i,.026,i+.23])
    },(e,t)=>e.setLocalPosition(19*sin(t*.2),8.36+.65*sin(t*2),-16.35+cos(t*.2)))
  }
  if(id==='buenos'){
    mark(-11,1,-22,6,0xffd094);mark(1,1,-16,5,0xeb8939);mark(16,2,-22,8,0xfed277)
    for(let n=0;n<16;n++){
      const x=-21+n*2.81,z=-15.68
      place('Pilier en brique',x,0,z,()=>{
        g.box(x,.59,z,.37,1.18,.37,0x9e4938)
        g.box(x,1.23,z,.42,.1,.42,0xc4b394)
        for(let j=0;j<6;j++)g.panel(x,.13+.18*j,z+.192,.369,.015,0xefbc9c)
      })
      place('Herbe des pampas',x+.42,0,z+.21,()=>{
        plant(x+.42,0,z+.21,.7)
        for(let j=0;j<3;j++){
          const u=x+.24+.18*j,h=.69+.14*sin(n+j)
          wind.rod([x+.42,0,z+.21],[u,h,z+.24],.012,leaf,.011,3)
          wind.oval(u,h+.08,z+.24,.045,.18,.047,0xe4c186,4)
        }
      })
      place('Rubans de quartier',x,1.29,z,()=>{
        for(const s of [-1,1])wind.face(s<0?0x4aacc7:ivory,[x,1.28,z],[x+.08,1.28,z],[x+.16*s,.72,z+.29],[x+.16*s-.084,.72,z+.25])
      })
    }
    drift('Poussière de la route',m=>{
      for(let i=0;i<12;i++)m.oval(-i*.27,.12*random(),random()*.46,.25,.087,.22,0xbd9362,5)
    },(e,t)=>e.setLocalPosition(-3+.9*sin(t*.63),.13+.053*sin(t*7),-16.92))
    drift('Graines au vent',m=>{
      for(let i=0;i<25;i++)m.oval(random()*39-19,random()*1.56,0,.076,.026,.037,0xffebbe,4)
    },(e,t)=>e.setLocalPosition(1.91*sin(t*.76),.44+.25*cos(t*2),-15.12))
  }
  if(id==='london'){
    mark(-14,4,-16,6,0xffcd7a);mark(14,4,-16,6,0xffcd7a);mark(4,2,-21,6,0x78efc7)
    for(let n=0;n<14;n++){
      const x=-19.5+n*3,z=-15.28
      place('Arceau de stationnement',x,0,z,()=>{
        for(const s of [-1,1])g.rod([x+.48*s,0,z],[x+.48*s,.82,z],.044,0x31495a)
        g.rod([x-.48,.82,z],[x+.48,.82,z],.044,0x31495a)
        g.rod([x-.33,.82,z],[x-.18,.82,z],.046,0xff9143)
      })
      place('Avaloir de trottoir',x+.67,0,z,()=>{
        g.box(x+.67,.041,z,.44,.081,.72,iron)
        for(let k=0;k<5;k++)g.box(x+.67,.093,z-.28+.14*k,.4,.021,.066,0x697780)
      })
      place('Jardinière de Rye Lane',x+1.48,0,z,()=>{
        g.box(x+1.48,.37,z,.91,.74,.51,0x39574e)
        plant(x+1.48,.74,z,.62)
        wind.oval(x+1.48,1.14,z,.42,.14,.19,n%2?0xcb4a6a:0xf8cc62,5)
      })
    }
    for(const s of [-1,1])for(let i=0;i<7;i++)g.box(s*(X+2.24),1.76,(i-3)*Z/3,.13,3.52,.13,0xea8037)
    drift('Éclaboussures',m=>{
      for(let i=0;i<46;i++)m.oval(random()*38-19,.11*random(),.29*random(),.053,.048,.05,0x8cbcc7,4)
    },(e,t)=>e.setLocalPosition(sin(t*2),.056+.12*cos(t*12),-16.31))
    drift('Parapluies',m=>{
      for(let i=0;i<2;i++){
        m.rod([i,1.14,0],[i,1.97,0],.021,iron)
        m.rod([i,1.81,0],[i,2.07,0],.61,i?red:0xefbd47,.045,8)
      }
    },(e,t)=>e.setLocalPosition(-7+.05*sin(t*.9),.042*sin(t*7),-20.79))
  }
  if(id==='tokyo'){
    mark(-13,2,edge,9,0x46cefe,.32);mark(0,3,edge,6,0xe64cf3,.32);mark(13,1,edge,8,0xe23998,.34)
    for(let n=0;n<14;n++){
      const x=-19.5+n*3,z=-Z-4.32,c=n<7?0x46ded4:0xf852a3
      place('Projecteur LED',x,0,z,()=>{
        g.box(x,1.02,z,.13,2.04,.13,iron)
        g.box(x,2.06,z,.82,.29,.22,iron)
        for(let j=0;j<4;j++)lit.panel(x-.29+j*.19,2.06,z+.119,.16,.17,c)
      })
      place('Caisson de ventilation',x+1.1,0,z,()=>{
        g.box(x+1.1,.74,z,1.57,1.48,.84,0x526081)
        g.panel(x+1.1,.89,z+.43,1.21,1.06,0x192847)
        for(let j=0;j<6;j++)g.panel(x+1.1,.47+j*.17,z+.44,1.12,.071,0x64749e)
        lit.panel(x+1.1,.23,z+.43,.74,.057,c)
      })
      place('Jardinière du toit',x+2.36,0,z,()=>{
        g.box(x+2.36,.31,z,.79,.62,.69,0x404b6f)
        plant(x+2.36,.61,z,.93)
        lit.panel(x+2.36,.55,z+.35,.78,.05,c)
      })
    }
    for(const s of [-1,1]){
      const x=s*8.4,z=edge-.12
      g.box(x,2.55,z,.13,5.1,.17,iron)
      drift('Extracteur '+s,m=>{
        for(let i=0;i<5;i++){
          const a=i*PI*.4
          m.face(0x90b5c4,[0,0,0],[.71*cos(a),.71*sin(a),0],[.72*cos(a+.56),.72*sin(a+.56),.1])
        }
      },(e,t)=>{e.setLocalPosition(x,4.78,z+.21);e.setLocalEulerAngles(0,0,t*175*s)})
    }
    drift('Balise de toit',m=>m.oval(0,0,0,.146,.12,.146,0xff365e),
      (e,t)=>e.setLocalPosition(8.4,5.17+.12*cos(7*t),edge-.13))
    drift('Témoin de piste',m=>m.box(0,0,0,1.45,.09,.09,ivory),
      (e,t)=>e.setLocalPosition(X*sin(t*.33),4.72,edge-.39))
  }
  return {objects,probes}
}

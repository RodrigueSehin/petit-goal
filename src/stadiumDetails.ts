import { Scenery, type XYZ } from './scenery.ts'
import type { StadiumId } from './stadiums.ts'

const iron=0x26344a,cream=0xffedc8,amber=0xffbc44
const {sin,cos,PI}=Math
const walls:Record<StadiumId,number[]>={
  biyem:[],douala:[0xc76143,0xf6c85c,0x7ab495,0xeba760],dschang:[0xb45f41,0xe5c78b,0xf3945b],
  kribi:[0xd18549],paris:[0xd4c3b1,0xf1dbaf,0xf5d5b8],rio:[0x14acbe,0xd8654c,0xf0bf33,0xead67d,0xb07aa1,0x458fcd,0xf6965e],
  naples:[0xebbc83,0xd18259,0xf2cf99,0xe79969],buenos:[0xb76351,0xd39565,0xc06d4a],
  london:[0x9e534c,0xad6347,0xcc8061],tokyo:[0x354973,0x607499,0x344566,0x3a4867]
}
const laundry=[0xf29740,0xffdfae,0x3893b3,0xcd3a49,0xfcead1,0x1d8079]

export function facade(g:Scenery,lights:Scenery,id:StadiumId,j:number,w:number,levels:number){
  const pale=id==='paris',urban=id==='tokyo',tower=id==='london'||urban,balconies=pale||id==='naples'||id==='douala'
  const floor=urban?2.28:2.76,h=floor*levels,base=walls[id][j%walls[id].length]
  const doors=id==='naples'||id==='buenos'||id==='douala'
  g.box(0,h/2-.1,-2.4,w,h+.2,4.8,base)
  g.box(0,.19,.038,w,.38,.1,0x575460)
  g.box(0,h,-2.4,w+.32,.24,5.2,pale?cream:iron)
  g.box(w*.19,h+.41,-1.92,w*.36,.68,1.9,pale?0x685964:0x808384)
  if(urban||id==='rio'){
    g.rod([w*.15,h+.38,-1],[w*.15,h+2,-1],.04,iron)
    g.box(w*.15,h+1.76,-1,1.26,.052,.075,iron)
  }
  if(pale){
    g.face(0x4b5165,[-w*.5,h,.06],[w*.5,h,.06],[w*.5,h+1.68,-1.29],[-w*.5,h+1.68,-1.29])
    for(const s of [-1,1]){
      g.box(s*w*.28,h+.36,-.24,.74,.86,.67,0xe1caac)
      g.panel(s*w*.28,h+.36,.101,.56,.62,iron)
      g.box(s*w*.38,h+1.46,-1.37,.73,1.18,.65,0xb37960)
    }
  }
  const cols=Math.max(2,Math.floor(w/(tower?1.5:1.99)))
  for(let k=0;k<levels;k++){
    const y=k*floor,glass=tower?.82:1.17
    if(!urban)g.box(0,y+floor-.06,.045,w,.115,.15,pale?0xfff4db:tower?0xcab5a1:0xfae1b0)
    for(let i=0;i<cols;i++){
      const x=(i+.5-cols/2)*w/cols,open=i===0&&k===0&&!urban,sill=y+1.43
      const width=open?1.36:urban?.86:1.02
      const luminous=(i*3+k+7*j)%7<(urban?4:2)
      if(open){
        g.panel(x,1.13,.1,width,2.28,iron)
        g.panel(x,1.01,.11,width*.72,2.02,doors?0x464042:0x39646a)
        if(doors){
          g.box(x,2.42,.56,1.89,.1,1.13,0x1a7770)
          for(let r=0;r<4;r++)g.box(x+r*.48-.74,2.43,.56,.22,.11,1.14,cream)
        }
      }else{
        if(!tower)g.panel(x,sill,.041,width+.19,glass+.24,cream)
        g.panel(x,sill,.054,width,glass,iron)
        const pane=luminous?lights:g
        pane.panel(x,sill,.064,width*.86,glass*.89,luminous?(urban&&i%2?0x6fe3ff:0xffc66a):0x456273)
        if(!tower)g.panel(x,sill,.07,.066,glass,iron)
        if(!tower&&k&&balconies){
          g.box(x,y+.71,.33,1.52,.099,.74,cream)
          g.box(x,y+1.38,.69,1.46,.049,.056,iron)
          for(let b=-2;b<=2;b++)g.panel(x+.35*b,y+1.05,.7,.04,.66,iron)
          if((i+j+k)%3===0){
            g.box(x,y+.88,.54,.74,.31,.19,0xb35431)
            g.oval(x,y+1.12,.56,.5,.22,.18,0x426433,5)
          }
        }
        if(id==='naples'){
          for(const s of [-1,1])g.panel(x+.713*s,sill,.056,.315,glass,0x24665c)
        }
      }
    }
    if(urban){
      const neon=j%2?0xf262af:0x38cae9
      lights.panel(w*.402,y+1.32,.13,.51,2.08,neon)
      for(let m=0;m<3;m++)lights.panel(w*.402,y+.8+m*.51,.144,.28,.3,cream)
    }
  }
}

export function cloth(g:Scenery,wind:Scenery,x:number,y:number,z:number,w:number,index:number){
  g.cable([x-w/2,y,z],[x+w/2,y,z],.56,iron)
  for(let j=1;j<8;j++){
    const t=j/8,u=x+(t-.5)*w,v=y-2.24*t*(1-t)
    const h=.76+.19*sin(index+j),r=Math.min(.43,.05*w)
    const col=laundry[(index+j)%laundry.length]
    wind.face(col,[u-r,v-h,z+.18],[u+.05,v-h-.05,z+.04],[u,v,z],[u-r,v,z])
    wind.face(col,[u+.05,v-h-.05,z+.04],[u+r+.08,v-h,z+.23],[u+r,v,z],[u,v,z],.85)
    if((j+index)%2)wind.panel(u,v-.21,z,.51+w*.064,.24,col)
  }
}

export function pine(g:Scenery,wind:Scenery,x:number,z:number,h:number){
  g.rod([x,0,z],[x,h*.78,z],.15,0x553c36,.072)
  for(let k=0;k<5;k++){
    const y=h*(.19+.13*k)
    wind.rod([x,y,z],[x,y+.33*h,z],h*(.24-.031*k),[0x234a3b,0x25614b,0x458459,0x54995b,0x74ae5a][k],.01,9)
  }
}
export function palm(g:Scenery,wind:Scenery,x:number,z:number,h:number){
  g.rod([x-.62,0,z],[x,h,z],.23,0x976343,.105)
  for(let i=0;i<14;i++){
    const a=i*2*PI/14,r=h*(.49+.07*sin(i*4)),c=cos(a),s=sin(a)
    const mid:XYZ=[x+r*c*.54,h+.78,z+r*s*.54],end:XYZ=[x+r*c,h+sin(i)*1.14-.48,z+r*s]
    for(const k of [-1,1]){
      const edge:XYZ=[mid[0]-.49*k*s,mid[1]-.17,mid[2]+.49*k*c]
      wind.face(k===1?0x537d32:0x718e39,[x,h,z],edge,end,mid)
    }
  }
}
export function vendor(g:Scenery,x:number,z:number,color:number){
  for(const s of [-1,1])g.box(x+1.33*s,1.26,z,.065,2.52,.065,0x845036)
  for(let j=0;j<8;j++){
    const u=x+(j-3.5)*.45,c=j%2?color:cream
    g.face(c,[u-.225,2.21,z+.8],[u+.225,2.21,z+.8],[u+.225,2.78,z],[u-.225,2.78,z])
    g.face(c,[u-.225,2.78,z],[u+.225,2.78,z],[u+.225,2.12,z-.81],[u-.225,2.12,z-.81])
    g.panel(u,2.12,z+.8,.45,.19,c)
  }
  g.box(x,.51,z+.37,2.88,1,.85,0xa86d44)
  g.box(x,1.01,z+.37,3,.12,.94,0xf5bb69)
  for(let i=0;i<14;i++)g.oval(x+(i-6.5)*.19,1.16+.05*sin(i*2),z+.42,.16,.13,.16,[0x55933d,amber,0xef5d2a][i%3],5)
  figure(g,x,0,z-.08,color,1.05,1)
}
export function figure(g:Scenery,x:number,y:number,z:number,col:number,h:number,i:number){
  const skin=[0x844731,0x9b6038,0xde9662,0x62392e,0xbd724d][i%5]
  for(const s of [-1,1]){
    g.rod([x+s*.14,y+.11*h,z],[x+s*.088,y+.85*h,z],.09,iron)
    g.box(x+s*.14,y+.068,z+.052,.18,.13,.28,cream)
    g.rod([x+s*.18,y+1.26*h,z],[x+s*.32,y+(i%2?1.62:.89)*h,z+.13],.06,skin)
  }
  g.rod([x,y+.79*h,z],[x,y+1.31*h,z],.225,col,.24,7)
  g.oval(x,y+1.51*h,z,.158,.21,.157,skin)
  g.oval(x,y+1.65*h,z-.018,.171,.125,.173,i%2?iron:0x422928)
  if(i%2===0)g.oval(x,y+1.76*h,z-.105,.14,.13,.128,0x422928,5)
  for(const s of [-1,1])g.panel(x+s*.056,y+1.53*h,z+.146,.032,.019,iron)
}
export function transport(kind:'rail'|'bus'|'double'|'moto'|'cycle'|'scooter',color:number){
  const g=new Scenery()
  if(kind==='rail'||kind==='bus'||kind==='double'){
    const rail=kind==='rail',high=kind==='double',n=rail?3:1,w=rail?9:6.7
    for(let j=0;j<n;j++){
      const x=(j-1*(rail?1:0))*(w+.21)
      g.box(x,1.52,0,w,2.08,1.85,color)
      g.box(x,.9,0,w+.082,.17,1.88,cream)
      g.box(x,high?3.73:2.58,0,w+.08,.12,1.93,cream)
      if(high)g.box(x,3.11,0,w,1.23,1.85,color)
      for(let k=0;k<7;k++){
        const u=x+(k-3)*w/7.15
        for(let t=0;t<(high?2:1);t++){
          g.panel(u,1.96+t*1.16,.94,w/7.98,.83,iron)
          g.panel(u,2+t*1.16,.95,w/8.48,.65,k%3?0x6694a3:0xf7c669)
          g.panel(u,2.19+t*1.16,.96,w/8.48,.09,0xffe5ac)
        }
        if(kind==='bus'){
          g.panel(u,1.26,.945,.78,.24,0x0c8b99)
          g.panel(u,1.26,.952,.46,.135,amber)
        }
      }
      g.panel(x+1.94,1.48,.97,1.04,1.83,iron)
      for(const s of [-1,1]){
        g.panel(x+1.94+s*.223,1.69,.98,.38,1.08,0x799eaf)
        g.box(x+w*.5,1.91,0,.06,.92,1.58,iron)
        g.box(x+s*w*.51,.88,.74,.11,.24,.29,s===1?cream:0xff5140)
        g.oval(x+s*w*.31,.46,.8,.49,.46,.31,iron,10)
        g.oval(x+s*w*.31,.46,.99,.22,.22,.145,0xbec1bf)
      }
    }
  }else{
    const bike=kind==='cycle'
    for(const s of [-1,1]){
      const x=s*.63
      for(let i=0;i<12;i++){
        const at=(a:number):XYZ=>[x+.315*sin(a*PI/6),.34+.315*cos(a*PI/6),0]
        g.rod(at(i),at(i+1),bike?.026:.054,iron,bike?.026:.054,4)
        if(i%3===0)g.rod([x,.34,0],at(i),.015,0x989598,.015,3)
      }
      g.rod([x,.34,0],[s*.37,.91,0],.041,color)
      g.rod([x,.34,0],[0,.47,0],.042,iron)
    }
    g.rod([0,.47,0],[-.25,.86,0],.046,color)
    g.rod([-.25,.86,0],[.38,.85,0],.038,color)
    if(!bike){
      g.oval(0,.71,0,.64,.24,.24,color)
      g.oval(.51,.93,0,.145,.16,.178,cream)
      g.box(-.63,1.05,0,.35,.38,.4,iron)
      g.panel(-.63,1.06,.207,.21,.22,amber)
    }
    g.rod([-.19,.91,0],[0,1.39,0],.172,kind==='scooter'?0x1d5c7a:amber,.21)
    g.oval(.036,1.59,0,.169,.182,.14,0xa56142)
    g.oval(-.012,1.71,0,.193,.143,.169,kind==='moto'?0xfa6435:iron)
    g.rod([0,1.31,.157],[.46,1.02,.173],.058,0x895138)
    g.rod([-.13,.96,.15],[.13,.74,.19],.09,iron)
    g.rod([.13,.74,.19],[.013,.438,.191],.074,iron)
    g.box(.075,.43,.19,.23,.088,.13,cream)
  }
  return g
}

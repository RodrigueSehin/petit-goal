import {gallery} from './awayFacades.ts'
import { Scenery, type XYZ } from './scenery.ts'
import type {Foliage} from './stadiumFoliage.ts'
import type { StadiumId } from './stadiums.ts'

const iron=0x26344a,cream=0xffedc8,amber=0xffbc44
const {sin,cos,PI}=Math
const walls:Record<StadiumId,number[]>={
  rose:[0xda7358,0xffab86,0xe68785,0xffd581],
  dakar:[0xe9c28b,0xcd9053,0xf4deaa,0xe6a567],
  abidjan:[0xea9845,0x308272,0xba5c38],
  atlas:[0x096146,0x447e6c,0x9b243b],
  salle:[0x1d4fa0,0xf77f00,0x0e9a5a],
  quartier:[0xe8a150,0x358d85,0xd36443,0xffd58d,0x988176,0x56a8b0],
  chezln:[0xe59559,0x60afa0,0xebb778,0xd16142,0xf4d6a1],
  biyem:[],douala:[0xc76143,0xf6c85c,0x7ab495,0xeba760],dschang:[0xb45f41,0xe5c78b,0xf3945b],
  kribi:[0xd18549],paris:[0xd4c3b1,0xf1dbaf,0xf5d5b8],rio:[0x009897,0xcb4027,0xf5a311,0xd78c39,0x9d4c88,0x2478bd,0xf27235],
  naples:[0xebbc83,0xd18259,0xf2cf99,0xe79969],buenos:[0xb76351,0xd39565,0xc06d4a],
  london:[0x9e534c,0xad6347,0xcc8061],tokyo:[0x354973,0x607499,0x344566,0x3a4867]
}
const laundry=[0xf29740,0xffdfae,0x3893b3,0xcd3a49,0xfcead1,0x1d8079]

export function facade(g:Scenery,lights:Scenery,id:StadiumId,j:number,w:number,levels:number){
  const base=walls[id][j%walls[id].length],r=w*.5
  const glass=(x:number,y:number,b:number,h:number,i:number)=>{
    const on=(i*5+j*17)%7<(id==='tokyo'?4:2)
    g.panel(x,y,.046,b,h,0x23384a)
    const pane=on?lights:g
    pane.panel(x,y,.057,b-.1,h-.12,on?(id==='tokyo'&&i%2?0x6fe3ff:0xffc66a):0x537287)
  }
  // Les baies partagent un vitrage. Chaque typologie a son propre volume,
  // sa profondeur, sa couverture et sa distribution verticale.
  if(id==='rose'||id==='dakar'||id==='abidjan'||id==='atlas')return gallery(g,lights,id,base,w,levels,j)
  if(id==='quartier'){
    const h=levels*2.86+.09*(j%3),shutter=[0x166f69,0xaf4e35,0x396283,0x395047][j%4]
    g.box(0,h/2,-2.35,w,h,4.7,base)
    g.panel(0,.31,.015,w,.61,j%2?0x995035:0x755248)
    // Tôles dépareillées, faîtage en retrait et débord au-dessus du perron.
    const roof=[0x996052,0xaa6854,0x879497,0x6d838c,0x955745,0xbb754f]
    const pitch=(x:number,t:number):XYZ=>[x,h+.06+t*.85,1.04-t*3.34]
    const count=Math.ceil(w/.72),width=(w+.54)/count
    for(let i=0;i<count;i++){
      const l=-r-.27+i*width,b=l+width,c=roof[(j+(i%4===0?1:0))%6]
      g.face(c,pitch(l,0),pitch(b,0),pitch(b,1),pitch(l,1))
      g.face(0xd2aa89,[l,h+.08,1.05],[l+.036,h+.08,1.05],[l+.036,h+.93,-2.3],[l,h+.93,-2.3])
    }
    g.face(roof[j%6],pitch(-r-.27,1),pitch(r+.27,1),[r+.27,h,-5],[-r-.27,h,-5])
    g.box(0,h,1.03,w+.54,.115,.09,0x733e2b)
    for(const s of [-1,1]){
      g.face(base,[s*r,h,0],[s*r,h,-4.7],[s*r,h+.88,-2.3])
      g.box(s*(r-.19),h/2,.83,.13,h,.13,0x895035)
    }
    for(let n=0;n<levels;n++){
      const y=2.86*n
      g.panel(0,y+1.09,.034,1.3,2.19,0x422d2b)
      g.panel(.14,y+1.035,.04,.94,2.07,shutter)
      for(const s of [-1,1]){
        const x=s*.57*r
        g.panel(x,y+1.47,.02,1.46,1.29,0xffda9e)
        g.panel(x,y+1.47,.035,1.31,1.12,0x302b32)
        for(let k=0;k<5;k++)g.panel(x,y+1.045+k*.208,.052,1.26,.129,shutter)
        g.panel(x,y+1.47,.062,.059,1.11,0x533732)
      }
      if(n){
        g.box(0,y,.43,w+.09,.14,1.16,0xb88663)
        g.panel(0,y+.9,1.03,w,.11,0x503531)
        for(let a=-r+.27;a<r;a+=.32)g.panel(a,y+.48,1.03,.063,.82,0x654138)
      }
    }
    // Aérations et petits endroits où l'enduit a sauté.
    for(let k=-2;k<=2;k++)g.panel(k*.34,h-.33,.02,.23,.15,0x684437)
    for(let k=0;k<6;k++)g.panel((j%2?1:-1)*(r-.28-.42*(k%3)-.16*(k%2)),.7+.19*(k%2),.023,.39,.168,k%2?0xb86342:0xb45235)
  }
  if(id==='chezln'){
    const h=levels*2.58
    g.box(0,h/2,-2,w,h,4,base)
    g.box(0,h,-1.85,w+.4,.18,4.9,0x214957)
    for(let n=0;n<levels;n++){
      const y=2.58*n
      g.panel(0,y+1.31,.01,w-.5,2,0x253d47)
      for(let a=-1;a<=1;a++)glass(w*a*.285,y+1.25,w*.24,1.68,j+n+a+2)
      g.box(0,y+.18,.47,w+.17,.135,1.17,cream)
      g.box(0,y+.69,1.02,w,.075,.067,0x266963)
      for(const s of [-1,1])g.box(s*(r-.23),y+1.26,.84,.17,2.58,.24,base)
    }
    // Claustra en terre cuite, en alternance sur les deux pignons.
    for(let i=0;i<6;i++)g.box((j%2?1:-1)*(r-.45-.21*i),h/2,.89,.092,h,.24,0xb65133)
  }
  if(id==='douala'){
    const h=[3.58,5.64,3.04,6.32,3.61,4.88,3.17,5.29][j%8]
    g.box(0,h*.5,-2.28,w,h,4.56,base)
    g.face(0x704a42,[-r-.22,h-.07,1.26],[r+.22,h-.07,1.26],[r+.22,h+.89,-3.17],[-r-.22,h+.89,-3.17])
    for(let k=-r;k<r;k+=.49)g.face(0xae7260,[k,h-.04,1.26],[k+.085,h-.04,1.26],[k+.085,h+.92,-3.17],[k,h+.92,-3.17])
    g.box(0,h-.12,1.22,w+.49,.21,.15,0xb04430)
    for(const s of [-1,1]){
      g.box(s*(r-.35),h/2,1.16,.16,h,.16,cream)
      glass(s*r*.61,1.54,1.34,1.02,s+1)
      for(let m=0;m<4;m++)g.panel(s*r*.61,1.12+.24*m,.07,1.42,.052,0x7a472e)
    }
    g.panel(0,1.11,.05,1.35,2.22,0x453541)
    for(let k=-3;k<=3;k++)g.panel(k*.195,1.01,.06,.158,2.02,j%2?0x277960:0x935239)
    if(h>4.7){
      const deck=2.63+(j%3)*.14
      g.box(0,deck,.59,w+.19,.18,1.51,0xe7c477)
      g.box(0,deck+.94,1.24,w,.09,.09,0x603c31)
      for(let u=-r+.23;u<r;u+=.31)g.box(u,deck+.52,1.24,.062,.83,.061,0x744030)
      for(const s of [-1,1]){
        glass(s*1.85,deck+1.04,1.49,1.21,j+s)
        g.box(s*1.85,deck+.25,1.13,.96,.29,.33,0xb55931)
        g.oval(s*1.85,deck+.48,1.17,.56,.224,.29,0x3a743a,6)
      }
      g.panel(0,deck+1.02,.035,1.11,1.98,0x573b33)
      g.panel(0,deck+1,.042,.87,1.83,j%3?0x157264:0xb36535)
      if(h>5.5)for(let k=-4;k<=4;k++)g.panel(k*.65,h-.55,.05,.46,.35,0x503930)
    }else for(let k=-3;k<=3;k++)g.panel(k*.65,h-.55,.05,.46,.27,0x503930)
  }
  if(id==='paris'){
    const h=2.82*levels
    g.box(0,h/2,-2.64,w,h,5.28,base)
    g.face(0x485467,[-r,h,.21],[r,h,.21],[r,h+1.96,-1.23],[-r,h+1.96,-1.23])
    g.box(0,h,-.05,w+.15,.28,.49,cream)
    for(const s of [-1,1]){
      g.box(s*w*.28,h+.41,-.24,.91,1.14,.78,0xe1caac)
      g.panel(s*w*.28,h+.44,.16,.59,.79,iron)
      g.box(s*w*.39,h+1.81,-1.37,.73,1.18,.65,0xb37960)
      for(let n=-1;n<=1;n++)g.box(s*w*.39+n*.22,h+2.58,-1.35,.14,.43,.14,0x975642)
    }
    for(let k=0;k<levels;k++){
      const y=k*2.82
      g.panel(0,y+2.64,.035,w,.16,cream)
      for(let i=-1;i<=1;i++){
        const x=i*w*.31
        g.panel(x,y+1.44,.031,1.56,2,cream)
        glass(x,y+1.43,1.31,1.74,k*3+i+1)
        g.panel(x,y+1.43,.063,.069,1.74,cream)
      }
      if(k===1||k===levels-1){
        g.box(0,y+.38,.38,w,.13,.89,cream)
        g.panel(0,y+1.17,.83,w,.077,iron)
        for(let x=-r;x<r;x+=.35)g.panel(x,y+.8,.83,.039,.78,iron)
      }
    }
  }
  if(id==='rio'){
    const h=2.48*levels
    g.box(0,h*.5,-1.83,w,h,3.66,base)
    g.box(0,h,-1.63,w+.23,.16,4.63,0x958569)
    g.panel(0,h-.21,.016,w,.27,0x623528)
    g.box(0,.18,.022,w,.36,.085,0x6a493f)
    for(let k=0;k<levels;k++){
      const y=k*2.48
      g.panel(-r*.56,y+1.04,.042,1.08,2.08,0x633f38)
      glass(r*.32,y+1.39,1.55,.93,k)
      for(let i=-2;i<=2;i++)g.panel(r*.32+i*.28,y+1.39,.07,.041,.99,cream)
      g.panel(0,y+2.41,.06,w,.12,0xf7bd76)
      g.box(r*.32,y+1.94,.17,1.86,.092,.37,0x743e30)
      g.box(r*.32,y+.91,.109,1.79,.12,.23,0xcd9c73)
      if((j+k)%3===1)for(let m=0;m<3;m++){
        const count=m===1?4:3
        for(let n=0;n<count;n++)g.panel(r-1.79+n*.38+(m%2?0:.19),y+.18*m+.42,.058,.35,.15,m%2?0xbd5632:0xa04223)
      }
    }
    for(const s of [-1,1])g.box((r-.11)*s,(h+.61)/2,.025,.16,h+.61,.18,0xc5a48f)
    if(j%2){
      g.rod([.76,h,-.98],[.76,h+1.07,-.98],.61,0x2666a1,.74,10)
      g.rod([.76,h+1.07,-.98],[.76,h+1.24,-.98],.78,0x398bcb,.014,10)
      g.box(.04,h+.42,-.41,.093,.89,.093,cream)
    }else{
      g.rod([-1,h,-1],[-1,h+2.15,-1],.036,iron)
      for(let n=0;n<4;n++)g.panel(-1,h+1.46+.2*n,-1,1.12-n*.16,.044,iron)
    }
  }
  if(id==='naples'){
    const h=levels*2.88
    g.box(0,h/2,-2,w,h,4,base)
    g.box(0,h,-1.71,w+.21,.32,4.7,0xaa5738)
    g.panel(0,1.04,.02,w,2.08,0x9c7254)
    g.panel(-1,1.12,.06,1.81,2.24,0x523832)
    for(let u=-4;u<5;u++)g.panel(-1+.2*u,2.21+.38*cos(u*.35),.06,.21,.51,0x523832)
    glass(1.28,1.54,1.31,1.17,2)
    g.box(r-.17,h*.49,.14,.098,h,.12,0x674938)
    for(let k=1;k<levels;k++){
      const y=k*2.88
      for(const side of [-1,1]){
        const x=side*w*.24
        glass(x,y+1.41,1.12,1.94,2*k+side)
        for(const s of [-1,1]){
          g.panel(x+.82*s,y+1.41,.08,.44,1.96,0x1b594c)
          for(let n=0;n<5;n++)g.panel(x+.82*s,y+.66+n*.36,.086,.39,.079,0x3b8071)
        }
        g.box(x,y+.42,.37,2.23,.14,.91,cream)
        g.panel(x,y+1.22,.84,2.21,.082,iron)
        for(let u=-4;u<=4;u++)g.panel(x+u*.263,y+.85,.84,.047,.79,iron)
        if((k+j+side*2)%3===0){
          g.box(x,y+.58,.71,.8,.25,.24,0xaa492d)
          g.oval(x,y+.84,.71,.55,.24,.23,0x59723e,5)
        }
      }
    }
  }
  if(id==='buenos'){
    const garage=j%3===0,tall=j%4===1||j%5===4
    const h=tall?5.19+.42*(j%3):2.86+j%3*.32
    const roof=[0x475461,0xab4b36,0x385864,0x703f33][j%4]
    g.box(0,h/2,-2.9,w,h,5.8,base)
    g.box(0,.28,.05,w,.56,.12,0x894533)
    if(j%3===1){
      g.box(0,h,-2.49,w+.11,.23,6.49,0xd4b698)
      g.box(0,h+.29,.014,w,.58,.21,base)
      g.rod([-1.99,h,-1.08],[-1.99,h+1.37,-1.08],.54,0x2e4751,.63,10)
      g.rod([-1.99,h+1.35,-1.08],[-1.99,h+1.49,-1.08],.68,0x435e6a,.022,10)
    }else{
      const slope=j%2?.67:1.32
      g.face(base,[-r,h,0],[r,h,0],[0,h+slope,0])
      for(const s of [-1,1]){
        g.face(roof,[0,h+slope,.5],[s*(r+.18),h,.5],[s*(r+.18),h,-5.9],[0,h+slope,-5.9])
        g.rod([0,h+slope,.51],[s*(r+.18),h,.51],.083,cream)
      }
      g.box(1.89,h+1,-2,.56,1.59,.57,0x964834)
      g.box(1.89,h+1.77,-2,.81,.13,.74,cream)
    }
    if(garage){
      g.panel(-1.63,1.22,.061,2.79,2.44,0x44454c)
      for(let k=0;k<14;k++)g.panel(-1.63,.14+.157*k,.075,2.58,.13,j%2?0x57808c:0x9c413c)
      glass(1.58,1.38,1.84,1.21,2)
      for(let k=0;k<8;k++)g.panel(.76+.24*k,1.38,.07,.049,1.31,iron)
    }else{
      g.box(0,1.14,.09,1.37,2.28,.16,0x60392b)
      g.panel(0,1.13,.18,1.16,2.14,j%2?0x266559:0x97352b)
      g.panel(0,1.72,.19,.91,.75,0xeaae54)
      for(let n=-1;n<=1;n++)g.panel(n*.28,1.72,.201,.044,.77,iron)
      g.box(0,2.38,.42,1.85,.16,.93,roof)
      g.box(0,.084,.43,1.59,.168,.91,0xcc9e73)
      for(const s of [-1,1])for(let k=0;k<=(tall?1:0);k++){
        const x=s*2.14,y=1.48+2.33*k
        glass(x,y,1.57,1.44,k+2*s+2)
        for(const side of [-1,1]){
          g.panel(x+.59*side,y,.071,.29,1.29,j%2?0xf4d5aa:0x95bbc3)
          g.panel(x+.89*side,y,.078,.23,1.53,0x3f665a)
        }
        g.panel(x,y,.088,.061,1.46,cream)
        g.box(x,y-.77,.22,1.86,.122,.51,cream)
        g.box(x,y-.56,.26,1.18,.28,.38,0x883d28)
        for(let q=-1;q<=1;q++){
          g.oval(x+q*.39,y-.33,.24,.29,.21,.24,0x456d34,5)
          g.oval(x+q*.41,y-.21,.36,.122,.115,.156,q?0xfacc4d:0xdb3b32,4)
        }
      }
      if(tall){
        glass(0,3.76,1.18,1.95,j)
        g.box(0,2.72,.43,2.05,.15,.99,cream)
        g.panel(0,3.49,.94,2.04,.081,iron)
        for(let q=-4;q<=4;q++)g.panel(q*.24,3.12,.94,.048,.73,iron)
      }
    }
    for(let k=0;k<4;k++)g.panel(-.58+k*.39,h-.32,.034,.31,.19,0x643637)
  }
  if(id==='london'){
    const h=levels*2.63
    g.box(0,h*.5,-2.12,w,h,4.24,base)
    g.box(0,h,-2.1,w+.22,.22,4.61,0x73534e)
    for(const s of [-1,1]){
      g.box(s*(r-.48),h*.5+.29,.08,.49,h+.58,.45,0xa15143)
      g.box(s*(r-.48),h+.59,.08,.68,.11,.59,cream)
      for(let k=0;k<levels;k++){
        const x=s*w*.198,y=k*2.63
        glass(x,y+1.32,2.05,1.43,2*k+s+1)
        g.panel(x,y+1.32,.061,.09,1.51,cream)
        g.panel(x,y+1.61,.064,2.05,.072,cream)
        g.panel(x,y+.59,.089,2.24,.188,0xe0cdad)
      }
    }
    for(let k=0;k<levels;k++)g.panel(0,2.63*k+2.11,.07,w-.97,.14,0x713634)
  }
  if(id==='tokyo'){
    const h=levels*2.42
    g.box(0,h*.5,-2.16,w,h,4.32,base)
    g.box(-w*.13,h+.65,-1.71,.53*w,1.44,2.18,0x3e5376)
    g.rod([0,h+1,-1.4],[0,h+3.63,-1.4],.058,0x6087a6,.025)
    lights.box(0,h+3.64,-1.4,.16,.16,.16,0xff5d6f)
    const neon=j%2?0xf262af:0x38cae9
    for(let k=0;k<levels;k++){
      const y=k*2.42
      g.panel(0,y+1.34,.022,w,1.54,0x172d49)
      for(let u=0;u<4;u++)glass(w*(u*.202-.336),y+1.37,w*.186,1.21,4*k+u)
      if(j%3===0)lights.panel(-.059*w,y+.48,.08,.84*w,.063,neon)
    }
    lights.box(.418*w,h*.59,.42,.61,h*.67,.88,neon)
    for(let k=0;k<levels;k++)lights.panel(.418*w,h*.29+1.47*k,.87,.33,.64,cream)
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

export function pine(g:Scenery,leaves:Foliage,x:number,z:number,h:number,y=0){
  g.rod([x,y,z],[x,y+h*.91,z],h*.025,0x604031,.041)
  leaves.pine(x,y,z,h)
}
export function palm(g:Scenery,leaves:Foliage,x:number,z:number,h:number,id:StadiumId){
  const tilt=id==='kribi'?1.02+.52*cos(x):id==='douala'?.22:.51
  g.rod([x-tilt,0,z],[x,h,z],.23,0x85513b,.105)
  for(let k=1;k<10;k++){
    const t=k/10,u=x-tilt*(1-t)
    g.rod([u,h*t,z],[u+.02,h*t+.083,z],.244-.12*t,0xad774a,.245-.12*t,5)
  }
  for(let i=0;i<5;i++)g.oval(x+.22*cos(i*1.35),h-.17,z+.22*sin(i*1.35),.136,.194,.135,0x966124,5)
  leaves.crown(x,h,z,h,id==='kribi')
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
}
export function transport(kind:'rail'|'bus'|'double'|'moto'|'cycle'|'scooter',color:number){
  const g=new Scenery()
  if(kind==='rail'||kind==='bus'||kind==='double'){
    const rail=kind==='rail',high=kind==='double',n=rail?3:1,w=rail?9:6.7
    for(let j=0;j<n;j++){
      const x=(j-1*(rail?1:0))*(w+.21)
      // Le dernier mètre du bus est une cabine ouverte sur le côté.
      // Le conducteur prend place entre le siège et le volant.
      if(rail&&j<n-1)g.box(x,1.52,0,w,2.08,1.85,color)
      else{
        const front=x+w*.5
        g.box(x,.836,0,w,.71,1.85,color)
        g.box(x-.63,1.86,0,w-1.26,1.36,1.85,color)
        g.box(front-.63,1.88,-.86,1.26,1.33,.12,iron)
        g.box(front-.63,1.16,.91,1.27,.63,.108,color)
        g.box(front-.63,1.49,.91,1.25,.088,.134,iron)
        g.box(front-.63,2.47,0,1.31,.22,1.87,color)
        for(const k of [-1,1])g.box(front-.63+.58*k,1.91,.9,.105,1.12,.11,iron)
        g.box(front-.8,1.18,.39,.45,.11,.55,iron)
        g.box(front-1.04,1.45,.39,.121,.66,.55,iron)
        g.rod([front-.021,1.34,.4],[front-.25,1.54,.4],.048,iron)
        g.rod([front-.25,1.54,.21],[front-.25,1.54,.59],.041,iron)
        g.rod([front-.02,2.28,.84],[front+.077,2.18,1.08],.033,iron)
        g.box(front+.074,2.08,1.094,.11,.23,.14,iron)
        g.box(front-.012,1.91,0,.081,.92,1.58,0x244450)
      }
      g.box(x,.9,0,w+.082,.17,1.88,cream)
      g.box(x,high?3.73:2.58,0,w+.08,.12,1.93,cream)
      if(high){
        g.box(x,3.11,0,w,1.23,1.85,color)
        g.box(x,2.44,0,w+.03,.18,1.97,0x92051d)
        g.panel(x-1.17,1.25,.957,3.08,.34,0xb50623)
        g.panel(x-1.17,1.29,.963,2.72,.063,0xffd06d)
        g.box(x+w*.5,3.12,0,.053,.92,1.69,iron)
        g.box(x+w*.5+.035,3.18,0,.044,.61,1.49,0x356078)
      }
      for(let k=0;k<7;k++){
        const u=x+(k-3)*w/7.15
        for(let t=0;t<(high?2:1);t++){
          if(j===n-1&&k===6&&!t)continue
          g.panel(u,1.96+t*1.16,.94,w/7.98,.83,iron)
          g.panel(u,2+t*1.16,.95,w/8.48,.65,k%3?0x6694a3:0xf7c669)
          g.panel(u,2.19+t*1.16,.96,w/8.48,.09,0xffe5ac)
        }
        if(kind==='bus'){
          g.panel(u,1.26,.945,.78,.24,0x0c8b99)
          g.panel(u,1.26,.952,.46,.135,amber)
        }
      }
      const door=x+(rail?1.94:1.63)
      g.panel(door,1.48,.97,1.04,1.83,iron)
      for(const s of [-1,1]){
        g.panel(door+s*.223,1.69,.98,.38,1.08,0x799eaf)
        if(rail&&j<n-1&&s>0)g.box(x+w*.5,1.91,0,.06,.92,1.58,iron)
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
    g.box(-.21,.902,0,.39,.071,.21,0x463533)
    g.rod([.37,.91,0],[.45,1.11,0],.032,iron)
    g.rod([.45,1.11,-.24],[.45,1.11,.24],.023,iron)
  }
  return g
}

import type {Pitch} from './match.ts'
import {isStreetPitch,type StadiumId} from './stadiums.ts'
import routes,{streetOffset} from './routes/quartier.ts'

// Teinte de la poussière qui remonte sous les appuis, chaux et liens du but.
const courts={
  quartier:{dust:[37,58,40],chalk:'#fff4d7ed',wrap:'#196357'},
  rose:{dust:[46,54,55],chalk:'#fff6dded',wrap:'#ca3952'},
  dakar:{dust:[24,28,39],chalk:'#874428ec',wrap:'#007651'},
  abidjan:{dust:[48,56,24],chalk:'#fff4c9f2',wrap:'#593184'}
} as const
type Court=typeof courts[keyof typeof courts]
export function earthCourt(id:StadiumId){return isStreetPitch(id)?courts[id]:undefined}

const {abs,min,max,sin,cos,floor}=Math
const sat=(n:number)=>min(1,max(0,n))

// Relief peint en coordonnées terrain. Les mêmes zones restent battues en
// journée et sous les lampes, sans texture externe ni travail par image.
export function laterite(c:CanvasRenderingContext2D,pitch:Pitch,px:number,rand:()=>number,court:Court){
  const roadSide=court===courts.quartier,sand=court===courts.dakar
  const rose=court===courts.rose,maquis=court===courts.abidjan
  const [red,green,blue]=court.dust
  const {halfLength:X,halfWidth:Z,spot}=pitch
  const {width:w,height:h}=c.canvas
  const image=c.getImageData(0,0,w,h),rgba=image.data
  const relief=new Float32Array(65536)
  for(let i=0;i<relief.length;i++)relief[i]=rand()*2-1
  function noise(x:number,z:number){
    const i=floor(x),j=floor(z),a=x-i,b=z-j
    const u=a*a*(3-2*a),v=b*b*(3-2*b),k=i+j*317
    return (relief[k&65535]*(1-u)+relief[(k+1)&65535]*u)*(1-v)
      +(relief[(k+317)&65535]*(1-u)+relief[(k+318)&65535]*u)*v
  }

  // Au milieu et aux pieds des cages, les passages répétés font remonter
  // une poussière blonde. La terre des accotements reste rouge et plus grenue.
  const offset=streetOffset(Z===10),lane=-14+offset
  for(let i=0;i<rgba.length;i+=4){
    const x=((i>>2)%w-w*.5)/px,z=(floor((i>>2)/w)-h*.5)/px
    const a=abs(x),b=abs(z),edge=min(X-a,Z-b)
    const clay=noise(x*.32+6.7,z*.43)
    const dust=noise(x*1.27,z*1.6+clay*.35)
    const rough=noise(x*4.9,z*5.5)
    const irregular=clay*.46+dust*.34+rough*.18
    const road=roadSide?sat((1.75-abs(z-lane)+.38*irregular)*2.1):0
    const used=sat(.55+edge*.32+irregular*.68)
    const path=sat(1-abs(z*.11+x-1.2)*.48+irregular*.4)*sat(1-abs(b-Z)*.26)
    const goals=sat(1-(a-X+1.2)**2/12-z*z/6+irregular*.38)
    const centre=sat(1-x*x/11-z*z/7+irregular*.47)
    const traffic=used*(.33+.26*sat(1-b/6)+irregular*.29)+.5*max(goals,centre)
    const wear=min(1.08,traffic+.52*road+.41*path)
    const fade=sat(min(w*.5/px-a,h*.5/px-b)*.65)
    // Les plaques dures ont des bords émiettés plus foncés, la poussière
    // claire les recouvre par endroits. Garder les abords des cages lisibles.
    const crust=.49*dust+.32*clay+.21*rough
    const plate=sat((crust-.32)*6)-sat((-crust-.34)*6)
    const ridge=sat(1-abs(crust-.34)*19)
    let grain=irregular*19+rough*7+(rand()-.5)*(19-6*used)+(plate*15-ridge*8)*used
    // Le sable soufflé s'accumule en rides sur le pourtour de la cour.
    if(sand)grain=grain*.61+(1-.9*used)*6*sin(19*z+4*x+clay*3.1+dust*.7)
    if(maquis)grain+=7*sat(1-abs(dust+rough*.28)*7)
    if(rose)grain+=5*clay-6*sat(rough-dust)
    rgba[i]+=fade*(red*wear+grain)
    rgba[i+1]+=fade*(green*wear+grain)
    rgba[i+2]+=fade*(blue*wear+.76*grain)
  }
  c.putImageData(image,0,0)

  const oval=(x:number,z:number,w:number,h:number,angle:number,tone:string)=>{
    c.fillStyle=tone;c.beginPath();c.ellipse(x,z,w,h,angle,0,2*Math.PI);c.fill()
  }
  // Les traces de roulement suivent les deux passages des motos avant de
  // se perdre dans l'accotement. La chaux de la ligne de touche reste dégagée.
  if(roadSide)for(const trip of routes){
    if(trip.kind!=='moto')continue
    const track=(x:number)=>trip.promenade+offset+.18*sin(x*.36+trip.lane*3)+.09*cos(x*.54)
    for(const [shift,width,tone] of [[0,.32,'#8036181d'],[-.079,.076,'#ffe3a239'],[.04,.119,'#7d34282b']] as const){
      c.strokeStyle=tone;c.lineWidth=width;c.beginPath()
      for(let x=-32;x<=32;x+=.25)c.lineTo(x,track(x)+shift)
      c.stroke()
    }
    for(let x=-29;x<29;x+=.145){
      if(rand()<.33+.28*sin(x*.88+trip.lane*3))continue
      const z=track(x)
      for(const t of [-1,1])oval(x,z+t*.044,.052,.029,.94*t,'#4b281f52')
    }
  }
  // Appuis de pivot et dérapages courts, en particulier devant les poteaux.
  for(const cx of [-X+1.2,-spot,0,spot,X-1.2])for(let k=0;k<52;k++){
    const x=cx+(rand()-rand())*2.85,z=(rand()-rand())*2.48
    const angle=(rand()-.5)*2.1
    oval(x,z,.17+rand()*.52,.04+rand()*.13,angle,'#ffe2a21f')
    oval(x,z+.05,.1+rand()*.21,.025+rand()*.037,angle,'#73382933')
  }
  // Dérapages dans la couche meuble. Deux lèvres de terre ramenée par
  // la semelle, et quelques stries légèrement décalées dans le même sens.
  for(let k=0;k<98;k++){
    const x=(rand()-.5)*X*2,z=(rand()-.5)*Z*2,a=rand()*Math.PI
    const dx=cos(a),dz=sin(a),w=.14+.39*rand(),turn=(rand()-.5)*.56
    for(const [distance,width,color] of [[.07,.076,'#ffdf9d60'],[0,.093,'#7d301b54'],[-.071,.037,'#712a174a']] as const){
      const r=w*(.72+.28*rand()),u=x-dz*distance,v=z+dx*distance
      c.beginPath();c.moveTo(u-dx*r,v-dz*r)
      c.quadraticCurveTo(u-dz*turn,v+dx*turn,u+dx*r,v+dz*r)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
  }
  // De petits îlots de gravier s'accumulent le long des touches.
  for(let i=0;i<780;i++){
    const u=(rand()-.5)*55,v=(rand()-.5)*36
    const border=abs(u)>X||abs(v)>Z
    const rubble=!sand&&(border||i%8===0)
    for(let j=0;j<7;j++){
      const x=u+rand()-rand(),z=v+(rand()-rand())*.55
      const r=.015+rand()**2*(rubble?.079:.033)
      oval(x,z,r*1.37,r*.78,rand()-.5,rubble?'#542719ad':'#62291c7e')
      oval(x+r*.16,z-r*.46,r,r*.54,0,i%3?'#ffe1a391':'#b56c489c')
    }
  }
  // Quelques herbes sèches dans les fissures à l'extérieur des lignes.
  if(!sand)for(let n=0;n<(maquis?620:120);n++){
    const x=(rand()-.5)*52,z=(rand()-.5)*31
    if(abs(x)<X+.42&&abs(z)<Z+.42||roadSide&&abs(z-lane)<1.76)continue
    oval(x,z,.26,.088,-.18,'#55292178')
    for(let j=-2;j<=2;j++){
      const tint=maquis?(j%2?'#778737de':'#596627ee'):'#786332ae'
      oval(x+j*.042,z-.047,.11+rand()*(maquis?.16:.06),.032,.6*j,tint)
    }
  }
  // Le vent laisse des grappes de pétales de flamboyant sur les bas-côtés.
  if(rose)for(let i=0;i<94;i++){
    const cx=(rand()-.5)*(2*X+4),cz=(i%2?-1:1)*(Z+.75+2.3*rand())
    for(let j=0;j<18;j++){
      const x=cx+1.24*(rand()-rand()),z=cz+rand()-rand(),a=rand()*Math.PI
      oval(x,z,.095,.056,a,'#66262377')
      oval(x+.012,z-.036,.081,.043,a,j%3?'#d63c2b':'#ff804f')
    }
  }
  // Ombre diffuse à l'aplomb des arbres. Les portées directionnelles
  // restent du ressort de l'éclairage du stade.
  const edge=X+8.7
  if(roadSide)for(const [cx,cz,r] of [[-7.7,-17.4+offset,3],[13.8,-17.6+offset,3.7],[-edge,-5.6,2.72],[edge,5.6,2.72]]){
    for(let n=0;n<250;n++){
      const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r
      oval(cx+d*cos(a),cz+d*sin(a),.25+.51*rand(),.1+.32*rand(),a*.36,'#281c3713')
    }
  }

  // La main dévie de quelques centimètres le long du cordeau. Déplacer
  // uniquement le masque et interpoler son opacité à moins d'un pixel.
  const pigment=[1,3,5].map(i=>parseInt(court.chalk.slice(i,i+2),16))
  return (ground:Uint8ClampedArray,mask:Uint8ClampedArray)=>{
    const row=w*4
    for(let i=row+4;i<mask.length-row-4;i+=4){
      const a=i+3
      if(!(mask[a]||mask[a+4]||mask[a-4]||mask[a-row]||mask[a+row]))continue
      const x=((i>>2)%w-w*.5)/px,z=(floor((i>>2)/w)-h*.5)/px
      const dx=px*(.032*noise(x*.74,z*.91)+.012*noise(x*3.3,z*3.9))
      const dz=px*(.032*noise(x*.93+127,z*.73)+.012*noise(x*3.7,z*4.2+73))
      const u=sat(abs(dx)),v=sat(abs(dz)),k=dx<0?-4:4,j=dz<0?-row:row
      const alpha=((1-v)*((1-u)*mask[a]+u*mask[a+k])+v*((1-u)*mask[a+j]+u*mask[a+j+k]))/255
      // Tronçons balayés par les appuis, petits éclats et grains de terre.
      const worn=sat(.42+noise(x*.76+4,z*.83)*.88+noise(x*4.46,z*5.12)*.42)
      const strength=alpha*(.87-.49*worn-.2*rand()**2)
      for(let n=0;n<3;n++)ground[i+n]+=(pigment[n]-ground[i+n])*strength
    }
  }
}

// Les gros plans au ras du ballon révèlent le grain fin de la poussière.
// Une tuile de 2,6 m suffit. Le gris neutre de la superposition est à
// mi-intensité en lumière linéaire (environ 188 en sRGB).
export function dust(c:CanvasRenderingContext2D){
  const {width:w,height:h}=c.canvas
  const image=c.createImageData(w,h),rgba=image.data
  let seed=279
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<rgba.length;i+=4){
    const k=187+(rand()-.5)*48
    rgba[i]=rgba[i+1]=rgba[i+2]=k
    rgba[i+3]=255
  }
  c.putImageData(image,0,0)
  for(let n=0;n<180;n++){
    const x=rand()*w,y=rand()*h,r=.6+rand()**2*1.42
    c.fillStyle='#55392b64'
    c.fillRect(x,y,r*1.26,r)
    c.fillStyle='#fffacc88'
    c.fillRect(x+r*.23,y-r*.53,r,r*.71)
  }
  return c
}

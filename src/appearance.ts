import * as pc from 'playcanvas'
import { channels, club, member, sideOf, squads, type Member, type Club } from './squads.ts'
import { kitFor } from './kits.ts'
import { changeHair } from './haircuts.ts'
import { cuirChevelu } from './cheveux/crane.ts'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
export const zone=(p:number,c:number,r:number)=>{const d=clamp(1-Math.abs(p-c)/r);return d*d*(3-2*d)}
export const builds={compact:[1.05,.95],solide:[1.09,1.04],vif:[.93,.97],élancé:[.95,1.07]}

// Déplacement continu de la coque et des traits. La lumière, les paupières
// et le dessin de la bouche sont déjà présents dans les positions d’origine.
// Le pivot du cou et l’implantation des cheveux restent communs.
export function sculpt(x:number,y:number,z:number,m:Member){
  const f=m.face,a=Math.abs(x),front=clamp((z-.068)*11)
  const lips=zone(y,.069,.039)*zone(x,0,.112)*front
  const nose=zone(y,.133,.048)*zone(x,0,.06)*front
  const lid=zone(y,.198,.056)*zone(a,.09,.08)*front
  const ears=zone(y,.158,.089)*zone(a,.224,.05)*(1-front)
  const outline=zone(y,.17,.206)
  const width=1+.048*f.skull*outline+.106*f.jaw*zone(y,.058,.104)
    +.046*f.cheeks*zone(y,.133,.071)+.084*f.ears*ears
  return [
    x*(width+.163*f.mouth*lips+.26*f.nose*nose),
    y+.005*f.lid*lid*(a-.095)/.04+.004*f.brow*zone(y,.264,.034)*front
      +.006*f.ears*ears+.004*f.lips*lips*Math.sin((y-.07)*71)-.006*f.jaw*zone(y,.019,.06),
    z+.01*f.bridge*nose+.004*f.cheeks*zone(y,.126,.06)*zone(a,.11,.082)*front+.003*f.lips*lips
  ]
}

/** Position d'un point de la tête (repère Head) après le modelé du visage et la carrure du profil. */
export function modele(x:number,y:number,z:number,m:Member){
  const [a,b,d]=sculpt(x,y,z,m)
  return [a,b+(builds[m.build][1]-1)*.39*zone(y+1.448,1.678,.42),d]
}

function motif(pattern:Club['pattern'],x:number,y:number){
  const x0=Math.abs(x)
  switch(pattern){
    case 'inter':case 'rose':case 'dakar':case 'abidjan':
    return false
    case 'atlas':return Math.abs(y-1.281+x0*.5)<.018||Math.abs(y-1.238+x0*.5)<.005
    // Géométries inspirées du pagne : losanges, bandes tissées, pois, chevrons et zigzags.
    case 'pagne':return Math.cos(31*x)*Math.cos(31*(y-1.25))>.5
    case 'kita':return Math.cos(36*x)>.5&&y<1.37
    case 'wax':return Math.cos(44*x)+Math.cos(44*(y-1.2))>1.55
    case 'baoulé':return Math.abs(y-1.335+x0*.95)<.03||Math.abs(y-1.225+x0*.95)<.03
    case 'korhogo':return Math.abs(y-1.22-.06*Math.abs(((x*13)%2+2)%2-1))<.026
    case 'rails':return Math.abs(x0-.111)<.026
    case 'biais':return Math.abs(y-1.227-x*.66)<.052
    case 'galon':return x0>.236||y>1.36
    case 'fanions':return y>1.31&&Math.cos(x*56)>.12
    case 'filet':return Math.cos(42*(x+y))>.78||Math.cos(42*(x-y))>.78
    case 'éclair':return Math.abs(x+.062*Math.sin((y-1.18)*28))<.05
  }
}

// Les GLB contiennent des couleurs linéaires quantifiées 8 ou 16 bits.
// Restaurer les trois canaux d’origine avant chaque changement de maillot
// évite les retouches cumulées et ne réécrit ni poids ni deltas de morph.
const linear=(color:string)=>channels(color).map(v=>v<=10?v/3294.6:Math.pow((v/255+.055)/1.055,2.4))
const originalTee=['#078d94','#10b9ae','#0ba6ba','#eb4842','#db3557','#fe5d47','#0aa99d','#ef394a'].map(linear)

function recolor(id:number,part:string,keeper:boolean,shirt:string){
  const side=sideOf(id),team=club(side),player=member(id)
  // Le modèle de départ du corps : les corps 8 à 11 sont des copies des modèles 0 à 3.
  const model=id>=8?id-8:id
  // Le tissu et la carnation d'origine sont ceux du modèle, quel que soit le camp du match.
  const modelSide=model<3||model===6?0:1
  const base=squads[modelSide].players[model>=6?3:model%3]
  const old=linear(base.skin),skin=linear(player.skin)
  const primary=linear(keeper?kitFor(id,true).shirt:shirt)
  const stripe=linear(keeper?'#f5eed4':shirt===team.primary?team.secondary:team.primary)
  const sameTeam=side===modelSide&&team.id===modelSide&&team.primary===shirt
  const head=part==='Head'||part==='Skin'
  const tee=part==='Surface'||part==='Body'||part.startsWith('Arm')
  const keeperColor=keeper&&tee
  const component=modelSide===0?1:0
  return (x:number,y:number,r:number,g:number,b:number)=>{
    if(part==='Skin'){
      if(g===0&&b===0)return skin.map(v=>r*v)
      y-=1.448
    }
    if(part==='ArmL'||part==='ArmR')y+=1.359
    else if(part==='Body')y+=.91
    // Isoler la teinture du coton. Le pigment des contours a r=.032 et b=.030.
    const fabric=tee&&y>.99&&(modelSide===0?
      (Math.min(g,b)>.026&&g>1.68*r&&b>1.29*r):
      (r>.086&&(r>g*5.05||r>g*3.4&&b>g*1.04)&&b>g*.46&&r>b*1.5))
    if(fabric&&(!sameTeam||keeperColor)){
      const scale=Math.min(1.21,(component===0?r:g)/originalTee[model][component])
      const c=motif(team.pattern,x,y)?stripe:primary
      return [c[0]*scale,c[1]*scale,c[2]*scale]
    }
    // L’encre des yeux, les cordons et les accessoires ne changent pas
    // avec la carnation. Le rapport chromatique préserve les rehauts.
    if(sameTeam||r<.075||r<g*1.65||g<b*.6||g>r*.67||r>1.8*old[0]+.06||r<.34*old[0])return
    if((part==='Surface'&&y<.14)||(head&&y>.32))return
    const distance=Math.abs(g/r-old[1]/old[0])+Math.abs(b/r-old[2]/old[0])
    if(distance>(head?.187:.119))return
    const scale=r/old[0]
    return [skin[0]*scale,skin[1]*scale+g-scale*old[1],skin[2]*scale+b-scale*old[2]]
  }
}

// Le compilateur encode le modelé dans le rouge, la nature du tissu
// dans le vert et le numéro de rangée du patron dans le bleu.
function uniform(id:number,part:string,keeper:boolean){
  const kit=kitFor(id,keeper),socks=part.startsWith('Socks'),short=part.startsWith('Shorts')
  const main=linear(kit.shirt)
  const edge=linear(kit.trim)
  const base=linear(short?kit.shorts:socks?kit.socks:kit.shirt)
  const ink=linear('#22142e')
  const joggers=short&&kit.clothes?.bottom==='joggers'
  return (shade:number,channel:number,row:number)=>{
    const tag=Math.round(channel*255)
    // Le molleton continue sous le genou. Effacer la tranche sombre du short
    // mais préserver les plis des cuisses et le trait de silhouette du bassin.
    if(joggers&&Math.round(row*255)>=5)return base
    if(tag===6)return ink
    if(tag===5)return base.map(v=>.245*v+.012)
    // Les coutures des pantalons, culottes et socquettes restent ton sur ton.
    if(kit.clothes&&(short||socks))return base.map(v=>v*shade)
    const trim=tag===1||tag===2||tag===4
    const contrast=short&&kit.shirt!==kit.shorts||socks&&kit.trim===kit.socks?main:edge
    const color=socks&&Math.round(255*row)===7&&kit.stripe===2?base:trim?contrast:base
    return color.map(v=>v*shade)
  }
}

// L'aperçu peut montrer d'autres équipes que le match. Le regard doit alors
// retrouver le profil de cette peau, même après la fin de la peinture.
export const paintedFaces=new WeakMap<pc.GraphNode,Member>()

export function styleMesh(mi:pc.MeshInstance,id:number,part:string){
  const buf=mi.mesh?.vertexBuffer
  if(!buf)return
  if(part==='Hair')return changeHair(mi,id)
  const stream=new pc.VertexIterator(buf)
  const pos=stream.element[pc.SEMANTIC_POSITION],col=stream.element[pc.SEMANTIC_COLOR]
  if(!pos||!col){stream.end();return}
  const n=buf.numVertices,scale=col.array instanceof Uint8Array?255:col.array instanceof Uint16Array?65535:1
  const src=new Float32Array(n*6)
  // L'alpha de la peau marque les sommets des globes (src/encre/yeux.ts) : il est conservé tel quel.
  const mark=part==='Skin'?new Float32Array(n):null
  for(let i=0;i<src.length;i+=6){
    for(let k=0;k<3;k++){src[i+k]=pos.get(k);src[i+3+k]=col.get(k)/scale}
    if(mark)mark[i/6]=col.get(3)
    stream.next()
  }
  stream.end()
  return (keeper:boolean,shirt:string)=>{
    const it=new pc.VertexIterator(buf)
    const p=it.element[pc.SEMANTIC_POSITION],c=it.element[pc.SEMANTIC_COLOR]
    const dye=recolor(id,part,keeper,shirt),player=member(id)
    if(mark)paintedFaces.set(mi.node,player)
    const fabric=/^(Keeper|Jersey|Shorts|Socks)/.test(part)?uniform(id,part,keeper):null
    const taper=part.startsWith('Shorts')&&kitFor(id,keeper).clothes?.bottom==='joggers'
    const glove=part==='Surface'&&keeper?linear('#fff1cd'):null
    const grip=glove?linear(kitFor(id,true).shirt):null
    const [wide,tall]=builds[player.build]
    // Calotte de la tête : dégradé, lisière et raies peints selon la coupe (src/cheveux/crane.ts).
    const scalp=part==='Skin'||part==='Head'?cuirChevelu(mi.node,id):null
    const lift=part==='Skin'?1.448:0,back=part==='Skin'?.013:0
    const encode=(v:number)=>scale===1?clamp(v):Math.round(clamp(v)*scale)
    for(let i=0;i<src.length;i+=6){
      let x=src[i],y=src[i+1],z=src[i+2]
      // Bord de la calotte rentré sur le crâne pour les coupes à dégradé (src/cheveux/crane.ts).
      const q=scalp?.rentrer?.(x,y-lift,z-back)
      if(q){x=q[0];y=q[1]+lift;z=q[2]+back}
      if(glove&&y>.5){
        const sign=Math.sign(x)
        p.set(.349*sign+(x-.349*sign)*1.26,.782+(y-.782)*1.055,.099+(z-.099)*1.14)
      }else if(mark&&mark[i/6]<252*scale/255){
        // Globes et reflets : rigides autour de leur pivot, que le regard
        // (src/expression.ts) déplace avec le modelé du profil.
        p.set(x,y,z)
      }else if(part==='Skin'&&y>1.438){
        const [a,b,d]=modele(x,y-1.448,z-.013,player)
        p.set(a,b+1.448,d+.013)
      }else if(part==='Head'){
        const [a,b,d]=sculpt(x,y,z,player)
        p.set(a,b+(tall-1)*.39*zone(y,.23,.42),d)
      }else if(part==='Surface'||part==='Skin'||fabric){
        if(taper&&y<.736){
          // L'ouverture de la cuisse rentre sous le panneau du genou.
          // Le poids de l'os et les plis du bassin restent ceux du patron.
          const u=clamp((.736-y)/.108)
          const axis=Math.sign(x)*.121
          x=axis+(x-axis)*(1-.196*u)
          z=z*(1-.21*u)+.009*u
        }
        const w=(wide-1)*zone(y,1.22,.36)
        p.set(x*(1+w),y+(tall-1)*.28*zone(y,1.315,.321),z*(1+w))
      }
      const r=src[i+3],g=src[i+4],b=src[i+5]
      let tone=fabric?fabric(r,g,b):dye(x,y,r,g,b)
      if(scalp)tone=scalp(x,y-lift,z-back,r,g,b)??tone
      if(glove&&grip&&y>.5){
        if(y>.812||r<.02)tone=[.021,.011,.045]
        else if(y>.793||y<.705||Math.abs(x)>.366&&y>.753)tone=grip
        else tone=glove.map(v=>v*clamp(.56+r))
      }
      const alpha=fabric?(g<.001?z<0?scale:encode(.5):0):mark?mark[i/6]:scale
      if(tone)c.set(encode(tone[0]),encode(tone[1]),encode(tone[2]),alpha)
      else c.set(encode(r),encode(g),encode(b),alpha)
      it.next()
    }
    it.end()
  }
}

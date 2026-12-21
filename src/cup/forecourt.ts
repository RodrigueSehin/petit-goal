import * as pc from 'playcanvas'
import {Scenery,paint,shopSign} from '../scenery.ts'
import {club} from '../squads.ts'
import {bi} from '../i18n.ts'
import {streetZ} from './entrance.ts'

const green=0x047560,navy=0x072c39,gold=0xffc239,ivory=0xfff3d2
const {sin,cos,PI}=Math
const rgb=(s:string)=>parseInt(s.slice(1),16)

// Sur la voie de desserte, le revêtement et les trottoirs n'empiètent
// pas sur les lignes blanches. Les potelets encadrent les sorties.
export function access(app:pc.Application,parent:pc.Entity,material:pc.StandardMaterial){
  const g=new Scenery()
  g.box(0,-.056,streetZ,53,.12,4.46,0x4e5059)
  for(let i=-13;i<=13;i++){
    g.box(i*2,.007,streetZ+.14,1,.003,.07,0xffedc5)
    g.box(i*2,.105,streetZ-2.18,1.996,.23,.32,i%2?ivory:0x42425b)
  }
  g.box(0,.008,streetZ+1.61,53,.003,.055,0xfabb32)
  for(const side of [-1,1]){
    const x=5.8*side
    const dye=rgb(club(side>0?1:0).primary)
    g.box(x,.007,-12.56,2.73,.004,1.2,navy)
    for(const s of [-1,1]){
      const edge=x+1.36*s
      g.box(edge,.008,-12.56,.08,.005,1.2,gold)
      for(const u of [-1,1]){
        const a=edge+s*(1.92+u*1.85)
        g.rod([a,0,-12.55],[a,.07,-12.55],.22,navy,.2,12)
        g.rod([a,.07,-12.55],[a,.94,-12.55],.048,0xbcc3c6)
        g.oval(a,.98,-12.55,.085,.084,.085,gold)
      }
      const middle=edge+1.92*s
      g.box(middle,.52,-12.55,3.68,.7,.06,dye)
      for(const y of [.205,.834])g.box(middle,y,-12.509,3.7,.045,.022,gold)
      for(let i=-3;i<=3;i++){
        const xx=middle+.47*i
        g.face(ivory,[xx-.18,.32,-12.51],[xx,.59,-12.51],[xx+.18,.32,-12.51])
        g.face(gold,[xx-.18,.73,-12.51],[xx+.18,.73,-12.51],[xx,.46,-12.51])
      }
    }
  }
  g.build(app,parent,'Parvis des équipes',material)
}

function disc(g:Scenery,y:number,r:number,top:number,height:number,color:number){
  const axis=1.08
  g.rod([0,y,axis],[0,y+height,axis],r,color,top,32)
  for(let j=0;j<32;j++){
    const a=PI*j/16,b=PI*(j+1)/16
    g.face(color,[0,y+height,axis],[sin(a)*top,y+height,axis+cos(a)*top],[sin(b)*top,y+height,axis+cos(b)*top])
  }
}

// Portique sur le rond central et socle du ballon ou du trophée.
export function rostrum(app:pc.Application,parent:pc.Entity,mat:pc.StandardMaterial,lit:pc.StandardMaterial,final:boolean){
  const g=new Scenery(),lamps=new Scenery()
  const z=-6.4
  const accent=final?gold:0x53e3ba
  for(const side of [-1,1]){
    const x=5.72*side
    const color=rgb(club(side<0?0:1).primary)
    g.box(x,.14,z,1.5,.28,1.26,navy)
    g.box(x,1.96,z,1.06,3.6,.7,navy)
    g.box(x,1.93,z+.38,.86,3.37,.1,color)
    for(const k of [-1,1])lamps.box(x+.49*k,1.96,z+.38,.048,3.6,.04,accent)
    for(let i=0;i<4;i++){
      const y=.48+i*.54
      for(const k of [-1,1])g.rod([x,y+.3,z+.44],[x+k*.4,y,z+.44],.064,i%2?gold:ivory)
    }
    for(let j=0;j<3;j++){
      const x1=side*(6.96+j*1.12),h=4.02-j*.65
      g.rod([x1,0,z],[x1,h,z],.04,navy)
      g.rod([x1,0,z],[x1,.14,z],.24,navy)
      g.oval(x1,h,z,.075,.075,.075,gold)
      const y=h-.12
      g.panel(x1+.5*side,y-1.15,z,.97,2.3,j===1?gold:color)
      for(const u of [0,1,2])g.rod([x1+.03*side,y-.27-u*.34,z+.05],[x1+.97*side,y-.74-u*.34,z+.05],.065,ivory)
    }
    for(let i=0;i<4;i++){
      const k=side*(5.26+i*.16)
      lamps.box(k,3.89,z+.49,.092,.53,.06,i%2?ivory:accent)
    }
  }
  g.box(0,3.87,z,12.51,.89,.88,navy)
  for(const y of [3.41,4.33])lamps.box(0,y,z+.42,12.51,.059,.07,accent)
  shopSign(app,parent,0,3.865,z+.48,4.85,bi('COUPE DES QUARTIERS','NEIGHBOURHOOD CUP'),'#06323a',true)
  disc(g,.005,.51,.51,.09,navy)
  disc(lamps,.095,.51,.46,.054,gold)
  disc(g,.149,.43,.295,.38,green)
  disc(g,.529,.295,.402,.365,navy)
  disc(lamps,.894,.405,.44,.043,accent)
  disc(g,.937,.44,.44,.062,0x142331)
  for(let j=0;j<16;j++){
    const x=sin(PI*j/8),v=cos(PI*j/8)
    g.rod([.43*x,.149,1.08+.43*v],[.3*x,.53,1.08+.3*v],.012,ivory)
    g.rod([.3*x,.53,1.08+.3*v],[.404*x,.894,1.08+.404*v],.012,gold)
  }
  g.build(app,parent,'Portique et piédestal',mat)
  lamps.build(app,parent,'Rampes et couronne',lit,false)
}

// Une seule géométrie pour les deux jets de papillotes. Leurs positions
// suivent le temps de la scène, indépendamment de la fréquence d’affichage.
export function streamers(app:pc.Application,parent:pc.Entity,mat:pc.StandardMaterial){
  const g=new Scenery(),colors=[gold,ivory,0x22dda9,0xff5638,rgb(club(0).primary),rgb(club(1).primary)]
  const count=192,verts=new Float32Array(count*12)
  for(let i=0;i<count;i++)g.panel(0,0,0,.08,.15,colors[i%colors.length])
  const e=g.build(app,parent,'Pluie de confettis',mat,false)
  const mesh=e.render!.meshInstances[0].mesh!
  e.render!.customAabb=new pc.BoundingBox(new pc.Vec3(0,3,-2),new pc.Vec3(11,6,5))
  const fraction=(n:number)=>n-Math.floor(n)
  return (t:number)=>{
    e.enabled=t>0
    if(!e.enabled)return
    for(let i=0;i<count;i++){
      const side=i%2?1:-1
      const age=Math.max(0,t-.88*fraction(i*.618))
      const v=7.1+fraction(i*.431)*4.7
      const x=side*(5.3-(.3+fraction(i*.742)*4.8)*(1-Math.exp(-age)))+.17*sin(age*7+i)
      const y=v*age-4.9*age*age
      const z=-3.8+age*(.68+fraction(i*.3338)*1.3)
      const a=age*8+i,b=age*11-i
      for(let j=0;j<4;j++){
        const w=(j===0||j===3?-.032:.032),h=j<2?-.079:.079
        const k=12*i+3*j
        verts[k]=x+w*cos(a)+h*sin(a)*cos(b)
        verts[k+1]=y>.03?y+w*sin(a)-h*cos(a)*cos(b):-1
        verts[k+2]=z+h*sin(b)
      }
    }
    mesh.setPositions(verts);mesh.update(pc.PRIMITIVE_TRIANGLES,false)
  }
}

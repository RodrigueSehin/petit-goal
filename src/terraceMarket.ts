import * as pc from 'playcanvas'
import {localPerson} from './extras.ts'
import {Scenery} from './scenery.ts'
import {vendor} from './stadiumDetails.ts'
import {localAsset} from './streams.ts'

const ink=0x173c42,wood=0x854327,cream=0xffe4b1,orange=0xe57839
// De haut en bas dans la planche. La largeur est en mètres sur le terrain.
export const boards=[
  {name:'Garba Express',x:-15.04,y:2.63,z:-17.1,w:3.75},
  {name:'Alloco Bar',x:15.04,y:2.63,z:-17.1,w:3.75},
  {name:'Bissap Frais',x:5.56,y:2.28,z:-17.11,w:2.74},
  {name:'Coiffure Awa',x:-21.4,y:2.16,z:-18.05,w:2.12}
] as const

function panels(app:pc.Application,root:pc.Entity,g:Scenery){
  const faces=new Scenery(),uv:number[]=[]
  for(const [i,{x,y,z,w,name}] of boards.entries()){
    const h=w/4
    if(name!=='Bissap Frais'){
      for(const side of [-1,1])g.box(x+side*w*.38,y/2,z-.14,.087,y,.09,wood)
    }
    g.box(x,y,z-.059,w+.085,h+.085,.11,ink)
    g.box(x,y+h/2+.064,z-.04,w+.17,.045,.21,wood)
    faces.panel(x,y,z,w,h,0xffffff)
    const top=(i*128+3)/512,bottom=((i+1)*128-3)/512
    uv.push(0,bottom,1,bottom,1,top,0,top)
  }
  // Un seul matériau et une seule texture locale pour les quatre pancartes.
  if(typeof Image==='undefined')return
  const image=new Image()
  image.onload=()=>{
    const map=new pc.Texture(app.graphicsDevice,{format:pc.PIXELFORMAT_SRGBA8,mipmaps:true,anisotropy:2})
    map.setSource(image)
    const material=new pc.StandardMaterial()
    material.diffuseMap=material.emissiveMap=map
    material.diffuse.set(.62,.62,.62)
    material.emissive.set(.24,.24,.24)
    material.update()
    faces.build(app,root,'Pancartes de la terrasse',material,false,uv)
    root.once('destroy',()=>{material.destroy();map.destroy()})
    app.renderNextFrame=true
  }
  root.once('destroy',()=>{image.onload=null})
  image.src=localAsset('chez-djess.webp')
}

export function terraceMarket(app:pc.Application,root:pc.Entity,g:Scenery,lit:Scenery){
  // Fruits et boissons de part et d'autre de la porte. L'axe reste dégagé pour les jongles.
  const z=-18,bar=5.56
  vendor(g,-bar,z,0x197f67)
  localPerson(root,{role:'vendor',x:-bar,y:0,z:z-.32,yaw:.12})
  localPerson(root,{role:'vendor',x:bar,y:0,z:z-.32,yaw:-.18})
  for(const s of [-1,1]){
    g.box(bar+s*1.33,1.25,z+.31,.072,2.5,.072,wood)
    g.rod([bar+s*1.33,1.89,z+.31],[bar+s*1.33,2.43,z+.75],.042,wood)
    lit.oval(bar+s*.84,2.03,z+.28,.073,.094,.073,0xffc76c,5)
    // Pots en terre cuite au pied des petits arbres.
    const x=s*3.05
    g.rod([x,0,-17.65],[x,.43,-17.65],.29,0xb35638,.42,9)
    g.rod([x,.38,-17.65],[x,.48,-17.65],.45,cream,.45,9)
    g.oval(x,.445,-17.65,.47,.06,.47,0x663725,8)
  }
  for(let i=0;i<9;i++){
    const x=bar+(i-4)*.36
    g.face(i%2?cream:orange,[x-.18,2.67,z+.84],[x+.18,2.67,z+.84],
      [x+.18,2.97,z-.3],[x-.18,2.97,z-.3])
  }
  g.box(bar,.49,z+.39,2.85,.98,.83,0x14736b)
  g.box(bar,1,z+.39,2.96,.11,.93,cream)
  for(let i=0;i<11;i++){
    const x=bar+(i-5)*.25
    g.panel(x,.49,z+.811,.22,.76,i%2?0xb96641:0xa0502f)
    if(Math.abs(i-5)<2)continue
    const h=i%2?.31:.38
    g.rod([x,1.04,z+.55],[x,1+h,z+.55],.078,[0xf7952b,0x7f1838,0x3b9274][i%3])
    g.rod([x,1+h,z+.55],[x,1+h+.066,z+.55],.078,cream,.038)
  }
  panels(app,root,g)
}

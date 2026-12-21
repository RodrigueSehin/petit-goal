import * as pc from 'playcanvas'
import { kitFor } from './kits.ts'
import { member } from './squads.ts'

// Le modèle d'origine s'arrête sous le revers des chaussettes de foot.
// Même repère et même courbe de pondération du genou que scripts/patron.py.
// Anneau en mm : hauteur, déport latéral, déport avant, rayons, valeur.
type Ring=[number,number,number,number,number,number]
const ankle:Ring[]=[
  [91,122,-19,38,46,.68],[143,122,-20,42,51,1],
  [152,122,-20,46,54,.87],[172,122,-20,46,54,.98],[174,122,-20,39,47,.74]
]
const calf:Ring[]=[
  [168,122,-21,38,46,.79],[183,123,-19,38,47,.95],[243,125,-13,41,50,.96],
  [296,127,-12,53,61,1],[346,126,-4,62,70,1],[379,125,2,59,67,.96],
  [412,122,8,52,59,.96],[430,122,13,49,57,.95]
]
const trouser:Ring[]=[
  [91,122,-19,45,53,.62],[113,122,-20,49,56,.82],[144,122,-20,50,57,.81],
  [151,122,-20,51,58,.67],[162,122,-19,67,76,.96],[186,122,-19,72,81,1],
  [201,123,-16,67,77,.93],[234,125,-13,73,84,.99],[295,127,-11,79,89,1],
  [349,125,-3,83,93,1],[407,122,8,81,89,.94],[434,122,14,82,93,.87],
  [460,122,17,87,99,1],[481,122,18,91,101,1],[504,122,16,89,98,.93],
  [548,121,12,97,109,.98],[590,121,8,104,114,1],[649,120,5,100,108,.86],
  [713,112,4,89,96,.74]
]

// Les deux niveaux de détail partagent le squelette et les articulations du joueur.
// Le maillage de remplacement occupe le même emplacement que les chaussettes.
export function streetLegs(mi:pc.MeshInstance,id:number,low:boolean){
  const original=mi.mesh,skin=original?.skin
  if(!original||!skin)return
  const joints=['R','L'].map(side=>[skin.boneNames.indexOf('Thigh'+side),skin.boneNames.indexOf('Shin'+side)])
  if(joints.flat().includes(-1))return
  let fitted:pc.Mesh|undefined,last=''
  return (keeper:boolean)=>{
    const {clothes,shorts,socks}=kitFor(id,keeper)
    const trousers=clothes?.bottom==='joggers',tone=member(id).skin
    const key=!clothes?'':trousers?shorts:socks+tone
    if(last===key)return
    last=key
    if(!clothes){
      mi.mesh=original
      fitted?.destroy()
      fitted=undefined
      return
    }
    const p:number[]=[],colors:number[]=[],os:number[]=[],w:number[]=[],indices:number[]=[]
    const sides=low?10:16
    function panel(rows:Ring[],color:string,folds=false){
      const c=new pc.Color().fromString(color).linear()
      for(const [i,[hip,shin]] of joints.entries()){
        const s=i?1:-1
        for(const [row,[y,cx,cz,rx,rz,shade]] of rows.entries()){
          const bend=Math.min(1,Math.max(0,(525-y)/100))
          for(let j=0;j<sides;j++){
            const a=j*2*Math.PI/sides,k=p.length/3
            const pleat=folds&&row>3?Math.sin(5*a+row*.7):0
            const v=shade*(1+.043*pleat+.035*Math.cos(a))
            p.push((s*cx+(rx+2*pleat)*Math.sin(a))*.001,y*.001,(cz+(rz+2*pleat)*Math.cos(a))*.001)
            colors.push(c.r*v,c.g*v,c.b*v,1)
            os.push(hip,shin,0,0)
            w.push(1-bend,bend,0,0)
            if(row){
              const b=j===sides-1?k+1-sides:k+1
              indices.push(k-sides,b-sides,k,k,b-sides,b)
            }
          }
        }
      }
    }
    if(trousers)panel(trouser,shorts,true)
    else{panel(calf,tone);panel(ankle,socks)}
    // Une socquette a moins de sommets. À l'inversion des équipes, ne
    // conserver aucun sommet ni indice du pantalon hors de la nouvelle coupe.
    const mesh=fitted??new pc.Mesh(original.device)
    if(fitted&&fitted.vertexBuffer.numVertices!==p.length/3)mesh.clear(false,false)
    mesh.setPositions(p)
    mesh.setNormals(pc.calculateNormals(p,indices))
    mesh.setColors(colors,4)
    mesh.setVertexStream(pc.SEMANTIC_BLENDINDICES,new Uint8Array(os),4,undefined,pc.TYPE_UINT8)
    mesh.setVertexStream(pc.SEMANTIC_BLENDWEIGHT,w,4)
    mesh.setIndices(indices)
    mesh.update()
    mesh.skin=skin
    mi.mesh=fitted=mesh
  }
}

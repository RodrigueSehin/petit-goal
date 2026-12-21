import * as pc from 'playcanvas'
import {builds,zone} from './appearance.ts'
import {kitFor} from './kits.ts'
import {member,channels} from './squads.ts'

export const tankTops=new WeakSet<pc.MeshInstance>()

// Dans le GLB, la peau s'arrête au milieu du bras. On réutilise les sept
// anneaux cousus au maillot pour fermer l'épaule, même sur le modèle léger.
// Demi-largeur, rayon latéral et profondeur, en mm (scripts/couture.py).
const sleeve=[[224,66,86],[243,70,92],[263,67,93],[278,70.5,95],[282.5,72.5,97],[283,75.5,100],[289.5,76.5,100.5]]
// Tour de l'emmanchure, du devant vers le trapèze puis sous l'aisselle.
const seam=[
  [201,1295,70],[191,1335,64],[153,1367,62],[168,1369,30],
  [173,1369,0],[170,1370,-30],[152,1371,-58],[192,1339,-65],
  [202,1298,-71],[198,1254,-73],[175,1210,-77],[189,1207,-38],
  [196,1205,0],[194,1205,40],[177,1206,77],[200,1251,74]
]
// Le premier bord dessine le biais du débardeur. Le deltoïde et le biceps
// suivent les mesures de patron.skin(). Les deux derniers anneaux passent
// de l'extérieur à l'intérieur du bras pour recouvrir sa coupe à 1,178 m.
const arm=[
  [222,1313,57,65,.92],[222,1313,57,65,.84],[212,1320,55,65,.4],
  [232,1265,62,64,.17],[256,1218,59,61,.05],[271,1176,56,59,0],[281,1138,43,45,0]
]
const {min,max,cos,sin,PI,round,abs}=Math
const linear=(color:string)=>channels(color).map(v=>v<=10?v/3294.6:Math.pow((v/255+.055)/1.055,2.4))

export function tankTop(mi:pc.MeshInstance,id:number,low:boolean){
  const mesh=mi.mesh,names=mesh?.skin?.boneNames
  if(!names||!mesh)return
  const joints=['R','L'].map(side=>['Arm'+side,'ArmTwist'+side,'Clavicle'+side,'Chest'].map(name=>names.indexOf(name)))
  const sleeves=[names.indexOf('SleeveL'),names.indexOf('SleeveR')]
  if(sleeves.includes(-1)||joints.flat().includes(-1))return
  const buf=mesh.vertexBuffer
  const source=new pc.VertexIterator(buf)
  const bone=source.element[pc.SEMANTIC_BLENDINDICES],weight=source.element[pc.SEMANTIC_BLENDWEIGHT]
  const pos=source.element[pc.SEMANTIC_POSITION],col=source.element[pc.SEMANTIC_COLOR],normal=source.element[pc.SEMANTIC_NORMAL]
  const scale=col.array instanceof Uint8Array?255:col.array instanceof Uint16Array?65535:1
  const unit=weight.array instanceof Uint8Array?255:weight.array instanceof Uint16Array?65535:1
  // Un enregistrement de 16 nombres par sommet : index, rang, pigment,
  // secteur, côté, normale et les quatre couples os/poids à restaurer.
  const vertices:number[]=[]
  for(let i=0;i<buf.numVertices;i++,source.next()){
    let hit=false
    for(let k=0;k<4;k++)if(weight.get(k)>0&&sleeves.includes(bone.get(k)))hit=true
    if(!hit)continue
    const row=round(col.get(2)*255/scale),tag=round(col.get(1)*255/scale)
    const [cx,r,d]=sleeve[row]
    const angle=Math.atan2((1000*abs(pos.get(0))-cx)/r,1000*pos.get(2)/d)
    const index=(16+round(angle*8/PI))%16
    vertices.push(i,row,tag,index,Math.sign(pos.get(0)),normal.get(0),normal.get(1),normal.get(2))
    for(const field of [bone,weight])for(let k=0;k<4;k++)vertices.push(field.get(k))
  }
  source.end()
  // styleMesh rétablit déjà les positions et les pigments du maillot. Il
  // reste à restaurer ses normales et ses poids si le joueur change de tenue.
  const saved=new Float32Array(vertices)
  const quant=(a:number)=>unit===1?a:round(unit*a)
  return (keeper:boolean)=>{
    const kit=kitFor(id,keeper),tank=kit.clothes?.top==='tank'
    if(!tank&&!tankTops.has(mi))return
    if(tank)tankTops.add(mi)
    else tankTops.delete(mi)
    const player=member(id),[wide,tall]=builds[player.build]
    const skin=linear(player.skin),trim=linear(kit.trim),ink=linear('#22142e')
    const xyz:number[]=[],indices:number[]=[]
    if(tank){mesh.getPositions(xyz);mesh.getIndices(indices)}
    const it=new pc.VertexIterator(buf)
    const b=it.element[pc.SEMANTIC_BLENDINDICES],w=it.element[pc.SEMANTIC_BLENDWEIGHT]
    const p=it.element[pc.SEMANTIC_POSITION],c=it.element[pc.SEMANTIC_COLOR],n=it.element[pc.SEMANTIC_NORMAL]
    for(let k=0;k<saved.length;k+=16){
      const i=saved[k],j=saved[k+1],tag=saved[k+2],index=saved[k+3],s=saved[k+4]
      if(!tank){
        n.setFromArray(i*n.stride,saved,k+5)
        b.setFromArray(i*b.stride,saved,k+8)
        w.setFromArray(i*w.stride,saved,k+12)
        continue
      }
      const u=sin(index*PI/8),v=cos(index*PI/8)
      const [cx,cy,r,d,hold]=arm[j]
      const layer=tag===6?3:tag===5||tag===8?-4:0
      const blend=j===0?.81:j===1?.66:0
      const [ax,ay,az]=seam[index]
      const x=(blend*ax+(1-blend)*(cx+u*r)+layer*(blend+(1-blend)*u))*.001
      const y=(blend*ay+(1-blend)*(cy+u*r*(j<=2&&u>0?.04:.24)))*.001
      const z=(blend*az+(1-blend)*d*v+layer*v)*.001
      const size=1+(wide-1)*zone(y,1.22,.36)
      xyz[3*i]=s*x*size;xyz[3*i+1]=y+(tall-1)*.28*zone(y,1.315,.321);xyz[3*i+2]=z*size
      p.setFromArray(i*p.stride,xyz,i*3)
      // La torsion se libère sur 55 % du bras comme sur les anneaux de peau.
      const twist=max(0,min(1,1-((x-.205)*.099+(1.314-y)*.269)/(.55*(.099**2+.269**2))))
      const yoke=min(1,hold+(j<4?.18*max(0,-u):0))
      const upper=quant(yoke),collar=quant(yoke*(.6+.4*u)),turn=min(unit-upper,quant((1-yoke)*twist))
      b.setFromArray(i*b.stride,joints[s>0?1:0],0)
      w.setFromArray(i*w.stride,[unit-upper-turn,turn,collar,upper-collar],0)
      // Le modèle réduit fusionne le biais et la première rangée de peau.
      const pigment=tag===6?ink:j===0&&!low?trim:skin
      const shade=tag===6?1:tag===5||tag===8?.68:j===1?.74:.95+.045*v
      const encoded=pigment.map(t=>scale===1?t*shade:round(t*shade*scale))
      c.setFromArray(i*c.stride,[...encoded,0],0)
    }
    if(tank){
      const normals=pc.calculateNormals(xyz,indices)
      for(let k=0;k<saved.length;k+=16)n.setFromArray(saved[k]*n.stride,normals,3*saved[k])
    }
    it.end()
  }
}

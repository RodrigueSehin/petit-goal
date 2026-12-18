// Coiffure en jeu : maillage, os créés sous le nœud Hair, matériau, simulation.
// Le squelette du GLB n'a pas d'os de cheveux : chaque chaîne est une suite
// de nœuds ajoutés à l'exécution sous Hair, et la coiffure est skinnée sur
// eux par le moteur (déformation sur le GPU).
import * as pc from 'playcanvas'
import { Chaines, tourner } from './chaines.ts'
import { cheveuxMateriau, REFLETS } from '../encre/cheveux.ts'
import { atlasMeches } from './cartes.ts'
import type { Modele } from '../haircuts.ts'

const inverse=new pc.Mat4(),p0=new pc.Vec3(),p1=new pc.Vec3(),q=new pc.Quat(),quat=[0,0,0,1]

/** Os et simulation d'une coiffure, sans rendu : sert au jeu et aux tests. */
export class Monture{
  /** os[0] est le nœud Hair, les suivants sont les nœuds de chaîne. */
  readonly os:pc.GraphNode[]
  readonly sim:Chaines
  readonly hair:pc.GraphNode
  readonly modele:Modele
  private buste:pc.GraphNode|null
  private joueur:pc.GraphNode|null
  private repos:number[]=[]
  /** `buste` : os Chest pour les collisions ; `joueur` : racine du personnage, pour séparer sa course des secousses. */
  constructor(hair:pc.GraphNode,modele:Modele,buste:pc.GraphNode|null,joueur:pc.GraphNode|null=null){
    this.hair=hair;this.modele=modele;this.buste=buste;this.joueur=joueur
    this.os=[hair]
    this.sim=new Chaines(modele.chaines)
    for(const [c,ch] of modele.chaines.entries())for(let k=0;k<ch.points.length-1;k++){
      const n=new pc.GraphNode('Meche'+c+'_'+k),a=ch.points[k],b=ch.points[k+1]
      n.setLocalPosition(a[0],a[1],a[2])
      hair.addChild(n)
      this.os.push(n)
      const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1
      this.repos.push((b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l)
    }
  }
  /** Matrices inverses de la pose de repos, dans l'ordre des os. */
  inverses(){
    return this.os.map((n,i)=>{
      const m=new pc.Mat4()
      if(i){const p=n.getLocalPosition();m.setTranslate(-p.x,-p.y,-p.z)}
      return m
    })
  }
  /** Replace les mèches au repos (changement de profil, téléportation). */
  reposer(){
    this.sim.reposer(this.hair.getWorldTransform().data,this.joueur?this.joueur.getWorldTransform().data:null)
    this.ecrire()
  }
  /** Avance la simulation et oriente les os. À appeler quand le corps a sa pose finale. */
  avancer(dt:number){
    if(!this.sim.total)return
    this.sim.avancer(dt,this.hair.getWorldTransform().data,this.buste?this.buste.getWorldTransform().data:null,this.modele.volumes,
      this.joueur?this.joueur.getWorldTransform().data:null)
    this.ecrire()
  }
  private ecrire(){
    const s=this.sim,P=s.monde
    inverse.copy(this.hair.getWorldTransform()).invert()
    let os=1
    for(let c=0;c<s.chaines.length;c++){
      const ch=s.chaines[c],o=3*s.debut[c]
      inverse.transformPoint(p0.set(P[o],P[o+1],P[o+2]),p0)
      for(let k=0;k<ch.points.length-1;k++,os++){
        const i=o+3*(k+1),r=3*(os-1)
        inverse.transformPoint(p1.set(P[i],P[i+1],P[i+2]),p1)
        const dx=p1.x-p0.x,dy=p1.y-p0.y,dz=p1.z-p0.z,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1
        tourner(this.repos[r],this.repos[r+1],this.repos[r+2],dx/l,dy/l,dz/l,quat)
        const n=this.os[os]
        n.setLocalPosition(p0)
        n.setLocalRotation(q.set(quat[0],quat[1],quat[2],quat[3]))
        p0.copy(p1)
      }
    }
  }
  detruire(){
    for(const n of this.os.slice(1))this.hair.removeChild(n)
  }
}

type Etat={
  node:pc.GraphNode
  id:number
  monture:Monture|null
  mi:pc.MeshInstance|null
  /** Entité des cartes de mèches, enfant de Hair : masquée au niveau de détail léger. */
  cartes:pc.Entity|null
  source:pc.StandardMaterial|null
  attente:number
  leger:boolean
  temoin:pc.GraphNode|null|undefined
  demander(dt:number,rise:number,swing:number):void
}
const etats=new Map<pc.GraphNode,Etat>()
let branche:pc.AppBase|null=null
let soleil:pc.Entity|null|undefined

function racine(n:pc.GraphNode){let r=n;while(r.parent)r=r.parent;return r}

/**
 * Témoin du niveau de détail léger d'un personnage : le maillage léger de ses
 * chaussettes, que scene.ts active au-delà de 26 m ou sur téléphone à quatre
 * cœurs logiques ou moins. La coiffure suit donc exactement le choix des tenues.
 */
export function temoinLeger(hair:pc.GraphNode,id:number){
  let p:pc.GraphNode|null=hair
  while(p&&p.name!=='P'+id)p=p.parent
  return (p?.findByName('P'+id+'_SocksLow') as pc.GraphNode|null)??null
}
function leger(e:Etat){
  if(e.temoin===undefined)e.temoin=temoinLeger(e.node,e.id)
  return !!e.temoin?.enabled
}

function avantRendu(){
  const app=branche
  if(soleil===undefined&&app){
    const lumieres=app.root.findComponents('light') as pc.LightComponent[]
    soleil=lumieres.find(l=>l.type==='directional'&&l.castShadows)?.entity??lumieres.find(l=>l.type==='directional')?.entity??null
  }
  // Un personnage retiré de la scène ne garde pas sa coiffure en mémoire.
  for(const [n,e] of etats)if(app&&racine(n)!==app.root){e.monture?.detruire();etats.delete(n)}
  for(const e of etats.values()){
    const dt=e.attente
    if(dt<=0)continue
    e.attente=0
    e.leger=leger(e)
    e.monture?.avancer(dt)
    const mi=e.mi
    if(!mi)continue
    // Le shader d'encre repose son matériau à chaque changement d'affiche.
    const avant=mi.material as pc.StandardMaterial
    const m=cheveuxMateriau(avant)
    if(m!==avant){mi.material=m;e.source=avant}
    if(soleil){const u=soleil.up;m.setParameter('cheveuxSoleil',[u.x,u.y,u.z])}
    // Cartes : même encre que la masse, coupées au niveau de détail léger.
    const c=e.cartes
    if(c){
      // Tant que l'encre n'a pas posé son matériau, les cartes restent masquées (pas de quadrilatère plein).
      c.enabled=!e.leger&&!!e.source
      const carte=c.render?.meshInstances[0]
      if(carte&&e.source){
        const mc=cheveuxMateriau(e.source,atlasMeches(mi.mesh!.device))
        if(carte.material!==mc)carte.material=mc
      }
    }
  }
}

/** État de la coiffure d'un nœud Hair, créé au premier appel. */
export function coiffure(node:pc.GraphNode,id=Number(/^P(\d)/.exec(node.name)?.[1]??0)):Etat{
  let e=etats.get(node)
  if(!e){
    e={node,id,monture:null,mi:null,cartes:null,source:null,attente:0,leger:false,temoin:undefined,
      demander(dt){this.attente=Math.min(.5,this.attente+dt)}}
    etats.set(node,e)
  }
  if(!branche&&typeof document!=='undefined'){
    branche=pc.AppBase.getApplication()??null
    // Après toutes les poses de l'image, avant le calcul des matrices.
    branche?.on('prerender',avantRendu)
  }
  return e
}

/** Pose la géométrie d'un profil sur le MeshInstance de la coiffure. */
export function installer(mi:pc.MeshInstance,modele:Modele){
  const hair=mi.node,e=coiffure(hair),device=mi.mesh!.device
  e.monture?.detruire()
  let p:pc.GraphNode|null=hair
  while(p&&p.name!=='P'+e.id)p=p.parent
  const buste=(p?.findByName('Chest') as pc.GraphNode|null)??null
  const monture=modele.chaines.length?new Monture(hair,modele,buste,p):null
  e.monture=monture
  e.mi=mi
  const mesh=new pc.Mesh(device)
  mesh.setPositions(modele.positions);mesh.setNormals(modele.normals)
  mesh.setColors(modele.colors,4)
  mesh.setVertexStream(pc.SEMANTIC_ATTR13,modele.fibres,4)
  mesh.setIndices(modele.indices)
  const enJeu=typeof document!=='undefined'
  if(monture&&enJeu){
    mesh.setVertexStream(pc.SEMANTIC_BLENDINDICES,modele.os,4,undefined,pc.TYPE_UINT8)
    mesh.setVertexStream(pc.SEMANTIC_BLENDWEIGHT,modele.poids,4)
  }
  mesh.update(pc.PRIMITIVE_TRIANGLES)
  mi.morphInstance=null
  mi.mesh=mesh
  if(monture&&enJeu){
    mesh.skin=new pc.Skin(device,monture.inverses(),monture.os.map(n=>n.name))
    const peau=new pc.SkinInstance(mesh.skin)
    peau.bones=monture.os
    mi.skinInstance=peau
    // Boîte locale fixe : les mèches restent à moins de 60 cm du pivot.
    mi.setCustomAabb(new pc.BoundingBox(new pc.Vec3(0,0,0),new pc.Vec3(.7,.7,.7)))
  }else{
    mi.skinInstance=null
    mi.setCustomAabb(null as unknown as pc.BoundingBox)
  }
  mi.setParameter('cheveuxReglage',REFLETS[modele.coupe]??REFLETS.court)
  monture?.reposer()
  // Cartes de mèches : une entité à part, sans ombre portée, sans coque d'encre.
  e.cartes?.destroy()
  e.cartes=null
  const lot=modele.cartes
  if(lot&&enJeu&&hair instanceof pc.Entity){
    const m2=new pc.Mesh(device)
    m2.setPositions(lot.positions);m2.setNormals(lot.normals);m2.setColors(lot.colors,4);m2.setUvs(0,lot.uvs)
    m2.setVertexStream(pc.SEMANTIC_ATTR13,lot.fibres,4)
    m2.setIndices(lot.indices)
    if(monture){
      m2.setVertexStream(pc.SEMANTIC_BLENDINDICES,lot.os,4,undefined,pc.TYPE_UINT8)
      m2.setVertexStream(pc.SEMANTIC_BLENDWEIGHT,lot.poids,4)
    }
    m2.update(pc.PRIMITIVE_TRIANGLES)
    const porte=new pc.Entity(hair.name+'_Meches')
    hair.addChild(porte)
    const depart=e.source?cheveuxMateriau(e.source,atlasMeches(device)):mi.material!
    const carte=new pc.MeshInstance(m2,depart,porte)
    carte.castShadow=false
    porte.enabled=!!e.source
    porte.addComponent('render',{meshInstances:[carte],castShadows:false,layers:hair.render?.layers})
    if(monture){
      m2.skin=new pc.Skin(device,monture.inverses(),monture.os.map(n=>n.name))
      const peau=new pc.SkinInstance(m2.skin)
      peau.bones=monture.os
      carte.skinInstance=peau
    }
    carte.setCustomAabb(new pc.BoundingBox(new pc.Vec3(0,0,0),new pc.Vec3(.7,.7,.7)))
    carte.setParameter('cheveuxReglage',REFLETS[modele.coupe]??REFLETS.court)
    e.cartes=porte
  }
}

/** États en cours, pour les bancs de mesure (hors jeu). */
export const diagnostic=()=>[...etats.values()]

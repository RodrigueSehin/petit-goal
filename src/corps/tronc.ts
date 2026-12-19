import {Quat,Vec3,type GraphNode} from 'playcanvas'
import type {Corps,Contexte} from './index.ts'
import {Spring,fraction} from './rotations.ts'

// Tronc : bassin, contre-rotation du buste et du bassin, répartition de la
// rotation le long de la colonne, du cou et de la tête, regard, respiration.
//
// Qui tourne quoi pendant la foulée :
// - `Body` porte le bassin, les jambes et le bas du maillot. stride.ts lui
//   donne le lacet du bassin (`lacetBassin`) et son roulis, et les publie dans
//   `demande.foulee`. Le solveur de jambes connaît donc la vraie place des
//   hanches : aucun appui ne bouge.
// - `Spine` et `Chest` reçoivent ici la différence entre le lacet voulu du
//   thorax (`lacetThorax`) et celui du bassin : les épaules tournent à
//   l'opposé des hanches, et les bras, portés par le buste, suivent.
// - `Pelvis` porte ce que le bassin fait sans le buste : le report de poids
//   au repos et la bascule à deux fois la cadence. Les cuisses sont
//   contre-tournées pour garder leur orientation ; l'ancrage des semelles
//   (sole.ts) rattrape le centimètre de déplacement des hanches.

const rad=Math.PI/180,deg=180/Math.PI
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const lisse=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x)}

/** Vitesses des cinq allures du graphe de locomotion, en m/s. */
export const ALLURES=[0,1.35,3.1,4.35,5.8]
/** Demi-amplitudes en degrés, par allure. Départ : Pontzer 2009, Preece 2016, Nagahara 2017, grossies pour la distance de jeu. */
export const AMPLITUDES={thorax:[0,12,22,27,29],bassin:[0,8,9,11,13]}
/** Instant du cycle (0 = pose du pied gauche) où le thorax est le plus tourné vers la gauche : épaule droite en avant, bras gauche au plus loin derrière. */
export const INSTANT_THORAX=.74
export function parAllure(table:number[],v:number){
 let k=0
 while(k<3&&v>ALLURES[k+1])k++
 const u=clamp((v-ALLURES[k])/(ALLURES[k+1]-ALLURES[k]),0,1)
 return table[k]+(table[k+1]-table[k])*u
}
/** Lacet du bassin en degrés (positif : hanche gauche en arrière) pour une vitesse en m/s et une phase de foulée en radians.
 * La hanche avance avec sa jambe : le maximum suit de peu le genou levé, un peu plus tard en course qu'en marche. */
export function lacetBassin(v:number,phase:number){
 const instant=.84+.04*lisse((v-1.35)/3)
 return -parAllure(AMPLITUDES.bassin,v)*Math.cos(phase-2*Math.PI*instant)
}
/** Lacet du thorax en degrés (positif : épaule droite en avant), à l'opposé du bassin. */
export const lacetThorax=(v:number,phase:number)=>parAllure(AMPLITUDES.thorax,v)*Math.cos(phase-2*Math.PI*INSTANT_THORAX)

/** Gestes : part de l'inclinaison de Body que le dos ajoute en touche, part du lacet de Body que les épaules retiennent pendant la frappe. */
export const GESTES={touche:.55,frappe:.5,tacle:20,fete:14,balance:9,penche:9}
/** Report de poids au repos : roulis du bassin en degrés, décalage latéral en mètres. */
export const REPOS={roulis:4.4,decalage:.02,epaules:5.2,pulsation:.85,assise:.008,bras:3}
/** Suite du mouvement dans le dos, en degrés pour un arrêt ou un départ à pleine vitesse (réparti entre Spine et Chest). */
export const SUITE={frein:20,elan:14}
/** Part du dos cabré à l'arrêt que la tête suit (elle ne reste pas à l'horizontale pendant que le buste part en arrière). */
export const TETE_FREIN=.45
/** Demi-tour : part de l'écart entre le cap voulu et celui du bassin que prennent les épaules (elles devancent le
 * bassin), plafond en degrés. */
/** Part de l'exagération de loin donnée à la contre-rotation (bassin et thorax). */
export const TORSION_LOIN=0
/** Part de l'exagération de loin donnée au buste qui plonge au départ et se cabre à l'arrêt. */
export const PENTE_LOIN=0
export const DEVANCE={part:.45,plafond:40}
/** Parts de la rotation de la tête prises par le cou, entre le buste et la tête. Lacet 30/(30+55), tangage 55/(55+35), roulis 60/(60+30). */
export const COU={tangage:.61,lacet:.35,roulis:.67}
/** Parts du lacet du regard données à la colonne et au buste. */
export const REGARD={colonne:.05,buste:.10,plonge:13}

/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({
 /** 1 pendant la foulée libre, 0 pendant un geste : fondu de 80 ms. */
 foulee:0,
 vitesse:0,
 /** Essoufflement de 0 à 1 : monte en sprint, retombe en une dizaine de secondes. */
 effort:0,
 /** Phase de la respiration en radians, et sa valeur de −1 à 1. */
 phaseSouffle:0,souffle:0,
 /** Montée des clavicules due à la respiration, en degrés (lue par epaules.ts). */
 soulevement:0,
 /** Tangage du dos dû à l'accélération, à l'arrêt et au départ, en degrés (lu par epaules.ts). */
 dos:0,
 penche:new Spring(.06),plonge:new Spring(.08),
 /** Lacet de la tête lissé (62 ms), puis celui que suit le buste (91 ms). */
 suivi:0,tour:0,
 /** Côté d'appui au repos, de −1 (droite) à 1 (gauche). */
 appui:new Spring(.3),
 jambes:null as null|GraphNode[],
 pieds:null as null|GraphNode[]
})

const qC=new Quat(),qP=new Quat(),qI=new Quat(),qT=new Quat(),angles=new Vec3(),chest=new Vec3(),corps=new Vec3(),avant=new Vec3()

/** Avant l'écriture des os. */
export function poser(c:Corps,ctx:Contexte){
 const {pose}=c,m=c.memoire.tronc,f=c.demande.foulee,dt=ctx.dt,e=ctx.etat
 const neuf=ctx.coupure||dt<=0||dt>.15
 const brut=Math.hypot(ctx.vitesse.x,ctx.vitesse.z)
 const libre=ctx.libre&&f.connue
 m.foulee+=((libre?1:0)-m.foulee)*(neuf?1:fraction(dt,.08))
 m.vitesse+=(brut-m.vitesse)*(neuf?1:fraction(dt,.06))
 const v=f.connue?f.vitesse:m.vitesse,w=m.foulee
 const actif=lisse(v/1.05)
 // Respiration : 25 cycles par minute au repos, jusqu'à 46 après un sprint.
 const pousse=lisse((brut-3.4)/2.2)
 m.effort=neuf?0:clamp(m.effort+dt*(pousse/5-(1-pousse)*m.effort/7),0,1)
 // Une coupure repart du point neutre de la respiration : une pose échantillonnée seule est celle du jeu, sans
 // soulèvement. Chaque joueur a ensuite son rythme, de 24 à 28 cycles par minute, et les souffles se désaccordent.
 m.phaseSouffle=neuf?0:m.phaseSouffle+dt*(2.5+.11*(ctx.id*3%5)+2.2*m.effort)
 m.souffle=Math.sin(m.phaseSouffle)
 const ampleur=(1-.75*actif)*(1+2.2*m.effort)*(e.celebration||e.duel?.4:1)
 m.soulevement=clamp(2.2*ampleur*m.souffle,-4,8)
 // Inclinaison : le buste se redresse sur le bassin en course, plonge à l'accélération, se cabre au freinage.
 // Cap du corps : celui de la racine, que stride.ts retient pendant un demi-tour.
 c.racine.getLocalRotation().transformVector(Vec3.FORWARD,avant)
 const capCorps=Math.atan2(-avant.x,-avant.z)
 const sx=Math.sin(capCorps),cz=Math.cos(capCorps)
 const along=clamp(ctx.acceleration.x*sx+ctx.acceleration.z*cz,-12,12)
 c.os.Body.getLocalRotation().getEulerAngles(corps)
 const redresse=-.3*Math.max(0,corps.x-6)*w
 // La trace de l'arrêt et du départ (stride.ts) dure quelques dixièmes de seconde : le dos se cabre, puis revient.
 const E=c.exageration
 const pente=(clamp(1.5*along,-8,9)*w+SUITE.elan*f.elan-SUITE.frein*Math.min(1,f.frein))*(1+(E-1)*PENTE_LOIN)
 const penche=neuf?(m.penche.x=pente,m.penche.v=0,pente):m.penche.follow(pente,dt)
 m.dos=penche
 // Lacet de la tête, dans le repère de Body : le buste et la colonne en prennent une part, avec retard.
 pose.ecrit.tete.q.getEulerAngles(angles)
 const hx=angles.x,hy=clamp(angles.y,-70,70),hz=angles.z
 m.suivi+=(hy-m.suivi)*(neuf?1:fraction(dt,.062))
 m.tour+=(m.suivi-m.tour)*(neuf?1:fraction(dt,.091))
 // Contre-rotation : le thorax vise son propre lacet, Body a déjà celui du bassin.
 const devance=clamp(DEVANCE.part*f.retard*deg,-DEVANCE.plafond,DEVANCE.plafond)*f.volte
 // La torsion du buste n'est que peu exagérée : au-delà, le col traverse le cou et le maillot se croise.
 const lacet=w*((1+(E-1)*TORSION_LOIN)*lacetThorax(v,ctx.phase)-f.lacet)+devance
 const roulis=-1.5*f.roulis*w
 // Report de poids au repos : le bassin se décale et s'incline, les épaules penchent à l'opposé.
 // Seulement quand stride.ts vient de reposer les cuisses : elles sont contre-tournées plus bas.
 const calme=(1-lisse(brut/.5))*(libre&&!e.porteur?1:0)
 const cote=clamp(1.7*Math.sin(REPOS.pulsation*ctx.horloge+2.1*ctx.id),-1,1)*calme
 const appui=neuf||!f.connue?(m.appui.x=f.connue?cote:0,m.appui.v=0,m.appui.x):m.appui.follow(cote,dt)
 // Touche : le dos prolonge l'inclinaison de Body, il s'arque à l'armé et se referme au lâcher (les mains restent
 // sur le ballon, epaules.ts). Frappe : les épaules restent en arrière des hanches que Body ouvre.
 const jet=e.touche>0||e.tientBallon&&!e.gardien&&!e.ramassage?clamp(GESTES.touche*(corps.x-4),-14,10):0
 const contre=-GESTES.frappe*clamp(corps.y-f.lacet,-30,30)*e.frappe
 // Tacle : le buste part en arrière pour équilibrer la jambe lancée. Célébration : poitrine sortie, buste qui se
 // balance au rythme de la joie.
 const tacle=e.duel?GESTES.tacle*e.tacle:0
 const joie=e.celebration?clamp(e.fete??1,0,1):0
 const fete=GESTES.fete*joie
 const tangage=redresse+penche+jet-tacle-fete-1.3*ampleur*m.souffle+1.2*Math.cos(2*ctx.phase)*actif*w
 // Frappe : le buste se penche au-dessus du pied d'appui, côté opposé à la jambe de frappe (lue sur les pieds).
 m.pieds??=['FootL','FootR'].map(n=>c.racine.findByName(n) as GraphNode)
 const appuiFrappe=e.frappe>.02&&m.pieds[0]&&m.pieds[1]?(m.pieds[0].getPosition().y>m.pieds[1].getPosition().y?1:-1):0
 const balance=GESTES.balance*joie*Math.sin(3.4*ctx.horloge+ctx.id)+GESTES.penche*appuiFrappe*e.frappe
 pose.colonne.setFromEulerAngles(.5*tangage,.25*(lacet+contre)+REGARD.colonne*m.tour,.4*roulis-.55*REPOS.epaules*appui+.4*balance)
 pose.buste.setFromEulerAngles(.5*tangage,.75*(lacet+contre)+REGARD.buste*m.tour,.6*roulis-.45*REPOS.epaules*appui+.6*balance)
 // Bassin : report de poids et bascule à deux fois la cadence (maximum avant à 28 % du cycle après la pose du pied).
 const bascule=f.connue?(1+.26*v)*Math.cos(2*ctx.phase-2*Math.PI*.56)*actif*w:0
 // Les cuisses gardent l'orientation que le jeu leur a donnée.
 m.jambes??=[c.os.Pelvis.findByName('ThighL') as GraphNode,c.os.Pelvis.findByName('ThighR') as GraphNode]
 // La hanche d'appui reste à sa hauteur (sa jambe est déjà tendue), l'autre descend : le bassin s'abaisse d'autant.
 const demi=Math.abs(m.jambes[0]?.getLocalPosition().x??.1)
 pose.bassin.q.setFromEulerAngles(bascule,2*appui,REPOS.roulis*appui)
 // Au repos le bassin s'assoit de quelques millimètres : les jambes ne sont plus au bout de leur longueur.
 pose.bassin.p.set(REPOS.decalage*appui,-demi*Math.sin(REPOS.roulis*Math.abs(appui)*rad)-REPOS.assise*calme,0)
 if(Math.abs(bascule)>1e-4||Math.abs(appui)>1e-4||calme>1e-4){
  qI.copy(pose.bassin.q).conjugate()
  for(const jambe of m.jambes)if(jambe)jambe.setLocalRotation(qP.mul2(qI,jambe.getLocalRotation()))
 }
 // Cou et tête : la tête garde l'orientation du jeu dans le repère de Body, donc ni le lacet du thorax ni son
 // roulis ne la secouent. Le cou prend sa part entre le buste et la tête, tangage et roulis surtout.
 qC.mul2(pose.colonne,pose.buste).getEulerAngles(chest)
 // Regard : la tête plonge vers le ballon quand il est près.
 let vise=0
 if(ctx.regard&&!e.celebration&&!e.touche&&!e.tientBallon){
  const p=c.racine.getPosition()
  const d=Math.hypot(ctx.regard.x-p.x,ctx.regard.z-p.z)
  vise=clamp(.5*Math.atan2(1.5-ctx.regard.y,Math.max(.6,d))*deg-3,0,REGARD.plonge)*lisse((d-.2)/.5)
 }
 const plonge=neuf?(m.plonge.x=vise,m.plonge.v=0,vise):m.plonge.follow(vise,dt)
 const tx=hx+plonge
 pose.cou.setFromEulerAngles(chest.x+COU.tangage*(tx-chest.x),chest.y+COU.lacet*(m.suivi-chest.y),chest.z+COU.roulis*(hz-chest.z))
 if(plonge>1e-3)pose.tete.q.mul(qT.setFromEulerAngles(plonge,0,0))
 if(penche<-1e-3)pose.tete.q.mul(qT.setFromEulerAngles(TETE_FREIN*Math.max(penche,-30),0,0))
 pose.attache.tete=1
}

/** Après l'écriture des os, transformations monde à jour. */
export function finir(_c:Corps,_ctx:Contexte){}

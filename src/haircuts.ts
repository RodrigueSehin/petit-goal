import * as pc from 'playcanvas'
import { member, type Member } from './squads.ts'
import { sculpt, builds, zone } from './appearance.ts'
import { Coiffe, add, sub, norme, croix, dist, type Lot } from './cheveux/maillage.ts'
import { CENTRE, ECHELLE, type V3, azimut, clamp01, lisiere, lisse, mix, rayon, surCrane, echelleTete, teinteCuir } from './cheveux/crane.ts'
import type { Chaine, Reglage, Volume } from './cheveux/chaines.ts'
import { installer, coiffure } from './cheveux/rendu.ts'
import { TUILES, bordure } from './cheveux/cartes.ts'

// Douze familles de coupes, construites à l'exécution dans le repère « tête »
// (src/cheveux/crane.ts) puis posées sur chaque crâne avec la déformation du
// visage. Une solution par famille :
//   afro, boucles, chignon, couettes : masse de touffes inégales, un os de masse ;
//   tresses, queue, locks, vanilles : mèches rattachées à des chaînes simulées ;
//   court, taper, crête, cornrows : immobiles, le dégradé est peint sur le crâne.

/** Ampleur indicative du mouvement d'une coupe : 0 pour les coupes immobiles. */
export function hairSwing(id:number){
  switch(member(id).hair){
    case 'cornrows':case 'court':case 'taper':case 'crête':return 0
    case 'locks':case 'tresses':case 'queue':return 6.45
    case 'vanilles':return 4.2
    case 'chignon':case 'couettes':return 2.4
    default:return 1
  }
}
const tau=2*Math.PI
const {sin,cos}=Math

// Réglages des chaînes par famille. La pesanteur est stylisée (trois fois la
// vraie) : une tresse de 35 cm oscille vers 1,8 Hz et ne flotte pas.
const REGLAGES:Record<string,Reglage>={
  tresses:{frequence:.75,amortissement:.24,gravite:30,air:.013,limite:58,secousse:.6},
  queue:{frequence:.9,amortissement:.26,gravite:28,air:.014,limite:55,secousse:.6},
  locks:{frequence:1.15,amortissement:.32,gravite:30,air:.01,limite:46,secousse:.55},
  vanilles:{frequence:2.4,amortissement:.32,gravite:12,air:.004,limite:18,secousse:.8},
  chignon:{frequence:4,amortissement:.5,gravite:5,air:.001,limite:10,secousse:.8},
  couettes:{frequence:2.8,amortissement:.3,gravite:8,air:.003,limite:24,secousse:1},
  afro:{frequence:6.5,amortissement:.8,gravite:0,air:0,limite:1.5,secousse:1},
  boucles:{frequence:5,amortissement:.65,gravite:0,air:0,limite:2.6,secousse:1},
}
/** Chaque chaîne reçoit un réglage un peu différent : les mèches ne bougent pas en bloc. */
const varier=(r:Reglage,h:()=>number):Reglage=>({...r,frequence:r.frequence*(.85+.3*h()),
  amortissement:r.amortissement*(.8+.4*h()),gravite:r.gravite*(.86+.28*h()),air:r.air*(.7+.6*h())})

// Volumes de collision. Tête : crâne et cou, dans le repère tête. Buste :
// épaules, haut du dos et base du cou, ajustés sur le maillot (au plus 11 mm
// de tissu hors des volumes côté dos, sonde sur motion.glb).
const CRANE:Volume={a:[CENTRE[0],CENTRE[1],CENTRE[2]],r:.252,repere:0}
const COU:Volume={a:[0,.02,-.01],b:[0,-.13,-.01],r:.1,repere:0}
const BUSTE:Volume[]=[
  {a:[.05,.045,-.02],b:[.34,-.062,-.02],r:.092,repere:1},
  {a:[-.05,.045,-.02],b:[-.34,-.062,-.02],r:.092,repere:1},
  {a:[0,0,-.035],b:[0,-.17,-.02],r:.155,repere:1},
  {a:[0,.055,0],r:.11,repere:1},
]

/** Chemin d'une mèche qui part du crâne et retombe : raide à la racine, lourde vers la pointe. */
function retombee(depart:V3,dir:V3,n:number,pas:number,raideur:number,ecart:number,vers:V3=[0,0,0]){
  const chemin:V3[]=[depart]
  let p=depart,d=norme(dir),tenue=raideur
  for(let j=0;j<n;j++){
    d=norme([d[0]*tenue+vers[0],d[1]*tenue-(1-tenue)+vers[1],d[2]*tenue+vers[2]])
    p=add(p,d,pas)
    // Reste hors du crâne.
    const v=sub(p,CENTRE),l=Math.hypot(v[0],v[1],v[2])||1
    if(p[1]>.12){
      const r=rayon(v[0]/l,v[1]/l,v[2]/l)+ecart
      if(l<r)p=add(CENTRE,v,r/l)
    }
    chemin.push(p)
    tenue*=raideur
  }
  return chemin
}

/**
 * Frisottis au bord d'une touffe : une carte plantée le long de `axe`, tournée
 * au hasard, enfoncée à mi-hauteur dans la masse. Seules quelques boucles
 * dépassent : le bord devient flou sans hérisser la coiffure.
 */
function frisottis(c:Coiffe,p:V3,axe:V3,long:number,at:ReturnType<Coiffe['attache']>,vignettes:readonly number[]=TUILES.ressort){
  const h=c.hasard,a=h()*tau
  const n=norme(axe),u=norme(croix(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),v=croix(n,u)
  const travers=norme(add([u[0]*cos(a),u[1]*cos(a),u[2]*cos(a)],v,sin(a)))
  const dir=norme(add(n,croix(n,travers),.3*(h()-.5)))
  c.carte(add(p,n,-long*.55),dir,travers,long,long*.72,vignettes[Math.floor(h()*vignettes.length)%vignettes.length],{at,ton:.9})
}

/** Touffes inégales réparties sur une boule : chignon, couettes. */
function pompon(c:Coiffe,centre:V3,r:number,nombre:number,chaine:number,base:V3){
  const h=c.hasard
  const at=(p:V3)=>c.attache(chaine,p)
  c.coque(centre,[r*.86,r*.82,r*.86],10,6,{ton:(lat)=>.62+.25*sin(lat),at,grain:.05})
  for(let k=0;k<nombre;k++){
    // Spirale de Fibonacci, puis désordre : aucune rangée ne se lit.
    const y=1-2*(k+.5)/nombre,ray=Math.sqrt(1-y*y),a=k*2.39996+h()*.9
    const n=norme([ray*cos(a)+.12*(h()-.5),y+.12*(h()-.5),ray*sin(a)+.12*(h()-.5)])
    const taille=r*(.3+.26*h())
    const p=add(centre,n,r*(.8+.07*h()))
    // Le dessous du pompon, serré par l'attache, reste plus sombre.
    const ton=(.82+.3*h())*(.72+.28*clamp01((p[1]-base[1])/(r*1.2)))
    c.touffe(p,n,taille,taille*(.5+.25*h()),{segments:taille>r*.42?7:6,ton,fonte:.62,centre,at:at(p)})
    // Frisottis enfoncés : aucune boucle ne flotte au-dessus du pompon.
    if(k%3===1&&n[1]>-.3)frisottis(c,add(p,n,taille*.12),n,.044+.014*h(),at(p))
  }
}

/** Deux mèches fines devant les oreilles, pour les coiffures attachées. */
function pattes(c:Coiffe){
  for(const s of [-1,1]){
    const x=.195*s
    c.meche([[x*.74,.333,.151],[x,.3,.121],[x*1.08,.223,.102],[x*1.14,.18,.12],[x*1.22,.196,.13]],[.006,.017,.012,.008,.0007],{facettes:4,style:'vanille',ton:1.3})
  }
}

function attachees(c:Coiffe,style:Member['hair']){
  const h=c.hasard,graine=c.m.face.jaw*23
  if(style==='chignon'){
    const centre:V3=[0,.6,-.129],base:V3=[0,.475,-.11]
    const ch=c.chaine([base,centre],.12,REGLAGES.chignon)
    pompon(c,centre,.188,34,ch,base)
  }else if(style==='couettes'){
    for(const s of [-1,1]){
      const centre:V3=[s*.164,.5,-.093],base:V3=[s*.105,.43,-.07]
      const ch=c.chaine([base,centre],.09,REGLAGES.couettes)
      pompon(c,centre,.143,20,ch,base)
    }
  }else{
    // Queue de cheval ou tresses : la gerbe monte de l'attache, passe par-dessus et retombe.
    const tresse=style==='tresses',nombre=tresse?13:12
    const reglage=tresse?REGLAGES.tresses:REGLAGES.queue
    const large=tresse?.116:.052,profond=tresse?.07:.046,recul=tresse?-.372:-.352
    const guides=tresse?6:5
    const chaines:number[]=[]
    for(let g=0;g<guides;g++){
      const a=tau*(g+.5)/guides,dx=large*sin(a),dz=profond*cos(a)
      // La chaîne pend à la verticale de sa racine : la pose de repos est l'équilibre.
      chaines.push(c.chaine([[dx,.478,recul+dz],[dx,.36,recul+dz],[dx,.242,recul+dz],[dx,.124,recul+dz]],tresse?.022:.04,varier(reglage,h)))
    }
    for(let k=0;k<nombre;k++){
      const a=tau*k/nombre+.2,dx=large*sin(a),dz=profond*cos(a)
      const t=.028*cos(a*3+graine),long=h()
      const bas=tresse?.075+.085*long:.15+.07*long
      const chemin:V3[]=[[0,.45,-.14],[dx*.55,.51,-.192],[dx*.81,.527,-.245+dz*.45],[dx,.5,-.3+dz]]
      const rangs=tresse?9:7
      for(let j=1;j<=rangs;j++){
        const u=j/rangs,y=mix(.5,bas,u**.92)
        // Queue : la gerbe se resserre vers la pointe et ondule ; les tresses pendent droit.
        const serre=tresse?1:(.6+.55*lisse(0,.3,u))*(1-.6*lisse(.5,1,u)),onde=tresse?0:.012*sin(u*6+k*1.3)
        chemin.push([(dx+t*u)*serre+.012*sin(u*5+k)+onde,y,mix(-.3,recul,lisse(0,.28,u))+dz*serre+.01*cos(u*4+k*2)])
      }
      // Chaque mèche suit la chaîne la plus proche de sa retombée.
      let proche=0,ecart=9
      for(const [g,i] of chaines.entries()){
        const q=c.chaines[i].points[2],d=Math.hypot(q[0]-dx,q[2]-(recul+dz))
        if(d<ecart){ecart=d;proche=g}
      }
      const n=chemin.length
      const rayons=chemin.map((_,j)=>{
        const u=j/(n-1)
        if(tresse)return j===0?.013:j===n-1?.003:(.0185-.004*u)*(.92+.16*long)
        // Queue : mèches pleines jusqu'aux deux tiers, puis effilées sans finir en pointe d'épine.
        return j===0?.02:(.028+.005*long)*Math.min(1,.45+u*4)*(1-.6*lisse(.55,1,u))
      })
      c.meche(chemin,rayons,{facettes:5,style:tresse?'tresse':'lisse',ton:1+.3*cos(k*4),rond:!tresse,
        bague:tresse&&k%3===0?n-4:-1,chaine:chaines[proche],alea:h(),libre:3,gain:.84+.16*h()})
      // Pointe de tresse effilochée, ou mèche fine qui s'échappe de la queue.
      const fin=chemin[n-1],axe=norme(sub(fin,chemin[n-2]))
      if(tresse||k%4===0)c.carte(add(fin,axe,-.03),axe,norme(croix(axe,[sin(a),0,cos(a)])),tresse?.06:.07,tresse?.04:.045,
        tresse?TUILES.pointe[0]:TUILES.meche[k%2],{at:{...c.attache(chaines[proche],fin)},ton:.62})
    }
  }
  pattes(c)
}


function nattes(c:Coiffe){
  // Nattes collées : treize rangées du front à la nuque, la peau visible
  // entre elles. La rangée du bord suit la lisière au-dessus de l'oreille,
  // celle du milieu passe par le sommet ; les autres s'intercalent.
  const h=c.hasard,rang=6
  const vers=(az:number,y:number):V3=>{
    const s=Math.max(-.95,Math.min(.95,(y-CENTRE[1])/.26)),co=Math.sqrt(1-s*s)
    return [Math.sin(az*Math.PI/180)*co,s,Math.cos(az*Math.PI/180)*co]
  }
  for(let k=-rang;k<=rang;k++){
    const s=k/rang,cote=Math.abs(s)
    const azF=s*80,azB=180-s*62
    const F=vers(azF,lisiere(Math.abs(azF))+.014),B=vers(azB,lisiere(Math.min(azB,360-azB))+.026)
    // Point de passage : le sommet pour la rangée du milieu, le dessus de l'oreille pour celle du bord.
    const el=(90-86*cote)*Math.PI/180,T:V3=norme([Math.sign(s)*Math.cos(el),Math.sin(el),-.08*Math.cos(el)-.04])
    // Arc de cercle sur le crâne par les trois points : les rangées restent parallèles.
    let nP=norme(croix(sub(T,F),sub(B,F)))
    if(Math.abs(s)<1e-6)nP=[1,0,0]
    const dP=nP[0]*F[0]+nP[1]*F[1]+nP[2]*F[2],c0:V3=[nP[0]*dP,nP[1]*dP,nP[2]*dP]
    const e1=norme(sub(F,c0)),ro=dist(F,c0)
    let e2=croix(nP,e1)
    const angle=(p:V3)=>{const q=sub(p,c0);return Math.atan2(q[0]*e2[0]+q[1]*e2[1]+q[2]*e2[2],q[0]*e1[0]+q[1]*e1[1]+q[2]*e1[2])}
    if(angle(T)<0)e2=[-e2[0],-e2[1],-e2[2]]
    let fin=angle(B)
    if(fin<angle(T))fin+=2*Math.PI
    const chemin:V3[]=[],rayons:number[]=[],n=15
    for(let j=0;j<n;j++){
      const u=j/(n-1),t=fin*u
      const dir=norme([c0[0]+ro*(Math.cos(t)*e1[0]+Math.sin(t)*e2[0]),c0[1]+ro*(Math.cos(t)*e1[1]+Math.sin(t)*e2[1]),c0[2]+ro*(Math.cos(t)*e1[2]+Math.sin(t)*e2[2])])
      const r=rayon(dir[0],dir[1],dir[2])+.005+(j===n-1?.012:0)
      chemin.push([CENTRE[0]+dir[0]*r,CENTRE[1]+dir[1]*r,CENTRE[2]+dir[2]*r])
      // Les rangées se resserrent vers la nuque.
      rayons.push(j===0?.009:j===n-1?.006:(.0262-.005*u)*(1-.12*cote)+.002*cos(j*3))
    }
    c.meche(chemin,rayons,{facettes:5,style:'tresse',ton:1.08+.12*h(),racine:.86})
  }
  bordure(c,10,.045)
}

function ras(c:Coiffe,haut:boolean){
  // Coupe courte et taper : petites mèches couchées sur le dessus du crâne.
  const h=c.hasard,graine=c.m.face.jaw*23
  const sens=c.m.face.skull>0?1:-1
  const nombre=haut?16:66
  // Coupe courte : le dessus mêle la teinture et le noir du crâne, comme avant.
  const sombre=c.calotte
  for(let k=0;k<nombre;k++){
    const u=(k+.5)/nombre,el=mix(88,haut?40:27,u**.8),az=k*137.5+graine*40
    const {p,n}=surCrane(az,el,-.006)
    // Pas de mèche sous la lisière du front.
    if(p[1]<lisiere(azimut(p[0],p[2]))+.03)continue
    const avant:V3=norme([.25*sens,-.1,1])
    const axe=norme(add(n,avant,.55))
    // Coupe courte : petites mèches serrées, plus fines que le dessus d'un taper.
    const taille=haut?.05+.022*h():.04+.02*h()
    c.touffe(p,axe,taille,taille*(haut?.5:.46),{segments:haut?6:5,ton:.9+.25*h(),fonte:.38,ancre:.5,rgb:haut||k%4?sombre:null})
  }
  if(haut){
    // Dessus du taper : mèches plus longues, jetées vers l'avant et sur le côté.
    for(let k=0;k<25;k++){
      const a=k*2.4+graine,r=.13*Math.sqrt(k/25),x=r*cos(a),z=.02+r*sin(a)
      const top=.598+.025*cos(7*a)-.3*r
      c.meche([[x-.05*sens,.408,z],[x-.044*sens,top-.069,z],[x-.012*sens,top-.023,z+.009],
        [x+.033*sens,top,z+.026],[x+.065*sens,top-.016,z+.058],[x+.031*sens,top-.024,z+.088]],
        [.029,.044,.046,.034,.017,.001],{facettes:5,ton:1.05+.25*cos(k*4),racine:.6})
    }
  }
  // Bord du front : courtes mèches qui cassent la ligne sans la brouiller.
  const bord=haut?13:11
  for(let k=0;k<bord;k++){
    const az=mix(-44,44,k/(bord-1)),el=Math.asin(clamp01((lisiere(Math.abs(az))+.022-CENTRE[1])/.266))*180/Math.PI
    const {p,n}=surCrane(az,el,-.004)
    const bas=norme([sin(az*Math.PI/180)*.5+.2*sens,-.55,.65])
    c.meche([add(p,n,-.004),add(add(p,n,.013),bas,.01),add(add(p,n,.011),bas,.022+.01*h())],[.02,.017,.002],{facettes:4,ton:1.05+.2*h(),racine:.8})
  }
}

/**
 * Couronne de torsades qui rayonnent depuis le sommet, comme les coiffures
 * d'origine (21a26ac) : même chemin, même silhouette, mais en torsades à deux
 * brins. Crête : gerbe étroite d'avant en arrière, côtés pleins et foncés.
 * Vanilles : gerbe large qui monte puis retombe autour de la tête, guidée
 * par six chaînes.
 */
/**
 * Voile du dégradé (taper) : une grille fine posée à 3 mm du crâne, des
 * tempes à la nuque, de 12 mm sous la lisière à 62 mm au-dessus, collé de plus près au-dessus des oreilles. La calotte
 * du maillage n'a qu'un rang de sommets tous les 25 à 70 mm (150 mm sur les
 * têtes de base féminines) et des rainures sculptées : peinte seule, elle
 * donnait une rampe rayée. Le voile porte le fondu sur des rangs de 4 à
 * 16 mm, avec un grain de cheveux ras ; ses bords plongent sous la peau.
 */
function voile(c:Coiffe){
  const peindre=teinteCuir(c.m),h=c.hasard
  const D=[-.012,-.006,-.002,.003,.008,.013,.018,.024,.03,.037,.046,.062]
  const colonnes=23,de=30,a=330
  const points:V3[][]=[],normales:V3[][]=[],couleurs:V3[][]=[]
  for(const [j,d] of D.entries()){
    const rp:V3[]=[],rn:V3[]=[],rc:V3[]=[]
    for(let k=0;k<colonnes;k++){
      const az=de+(a-de)*k/(colonnes-1),af=Math.min(az,360-az)
      const y=lisiere(af)+d
      const el=Math.asin(Math.max(-.6,Math.min(.97,(y-CENTRE[1])/.262)))*180/Math.PI
      // Bords enfouis : premier et dernier rang, première et dernière colonne.
      const bord=j===0||j===D.length-1||k===0||k===colonnes-1
      const {p,n}=surCrane(az,el,bord?-.008:(j===1?.001:.0026)*mix(.35,1,lisse(80,140,af)))
      rp.push(p);rn.push(n)
      // Grain de cheveux ras : la densité varie d'un sommet à l'autre au milieu du fondu.
      const g=(h()-.5)*.26*Math.sin(Math.PI*clamp01((d+.008)/.05))
      // Rang enfoui du bas : la peau, pour se fondre dans le cou.
      rc.push(peindre(p[0],p[1],p[2],1,j===0?-1:g))
    }
    points.push(rp);normales.push(rn);couleurs.push(rc)
  }
  c.grille(points,normales,couleurs)
}

function gerbe(c:Coiffe,large:boolean){
  const h=c.hasard,graine=c.m.face.jaw*23
  const nombre=22
  const chemins:{chemin:V3[],rayons:number[],a:number}[]=[]
  for(let i=0;i<nombre;i++){
    const a=tau*i/nombre+.05*(h()-.5),dx=(large?.239:.09)*sin(a),dz=.266*cos(a)
    const top=.532+.047*cos(a*5+graine),fin=large?.364+.023*cos(a*5):top+.021
    const w=(.031+.008*sin(a*7))*(large?1:.92)
    chemins.push({a,chemin:[[0,.425,0],[dx*.47,top-.046,dz*.53],[dx*.78,top-.016,dz*.79],
      [dx,.75*top+.25*fin,dz],[dx+.014,.55*top+.45*fin,dz*1.06],
      [dx,.29*top+.71*fin,dz*1.13],[dx-.019,fin,dz*1.06]],
      rayons:[.012,w*1.4,w*1.29,w*1.12,w,w*.72,.004]})
  }
  const chaines:number[]=[]
  if(large)for(let g=0;g<9;g++){
    // Neuf guides répartis autour de la tête, sur la retombée des torsades.
    const m=chemins[Math.round(g*nombre/9+1)%nombre].chemin
    chaines.push(c.chaine([m[3],m[4],m[5]],.014,varier(REGLAGES.vanilles,h)))
  }
  for(const [i,{chemin,rayons,a}] of chemins.entries()){
    let proche=-1,ecart=9
    for(const g of chaines){const d=dist(c.chaines[g].points[0],chemin[3]);if(d<ecart){ecart=d;proche=g}}
    c.meche(chemin,rayons,{facettes:6,style:'vanille',ton:1.02+.3*sin(i*5),racine:.7,rond:true,
      chaine:proche,libre:3,alea:h(),gain:proche<0?0:clamp01(1.3-ecart/.065)*(.85+.15*h())})
    // Quelques frisottis au pied des torsades : la racine reste crépue.
    if(i%4===1)frisottis(c,chemin[2],norme(sub(chemin[2],CENTRE)),.04+.015*h(),c.attache(-1,chemin[2]),TUILES.ressort)
    void a
  }
}

function crepus(c:Coiffe,ample:boolean){
  // Afro et boucles : une masse dense près du crâne, des touffes de tailles
  // inégales en surface. Un seul os : la masse frémit, elle ne ballotte pas.
  const h=c.hasard,graine=c.m.face.jaw*23
  const r=ample?.252:.218,centre:V3=[0,.368,-.013]
  const haut=.172
  const ch=c.chaine([[CENTRE[0],CENTRE[1],CENTRE[2]],[0,.5,-.2]],.02,ample?REGLAGES.afro:REGLAGES.boucles)
  const tenue=(p:V3)=>c.attache(ch,[0,.5,-.2],lisse(.27,.52,p[1]))
  c.coque(centre,[r,haut,r],18,6,{bas:-.35,ton:(lat,a)=>.6+.3*sin(lat)+.05*sin(a*3+lat*7),grain:.05,at:tenue})
  const nombre=ample?52:46
  for(let k=0;k<nombre;k++){
    const u=(k+.5)/nombre
    // Du sommet jusqu'à la lisière, en spirale irrégulière.
    const lat=mix(1.5,-.3,u**.9),a=k*2.39996+graine+.5*(h()-.5)
    const n:V3=[cos(a)*cos(lat),sin(lat),sin(a)*cos(lat)]
    const p:V3=[centre[0]+n[0]*r*1.02,centre[1]+n[1]*haut*1.04,centre[2]+n[2]*r*1.02]
    // Le visage reste dégagé : pas de touffe sous la ligne du front.
    const az=azimut(p[0],p[2])
    if(p[1]<lisiere(az)+(az<60?.035:.0))continue
    const gros=h()
    const taille=ample?.04+.034*gros:.036+.024*gros
    const axe=norme(add(norme([n[0]/r,n[1]/haut,n[2]/r]),[0,.15,0]))
    c.touffe(p,axe,taille,taille*(ample?.62:.78),{segments:taille>.058?8:ample?6:7,ton:.84+.34*h(),fonte:ample?.8:.66,centre,at:tenue(p)})
    // Bord vivant : une fibre sur carte s'échappe d'une touffe sur deux.
    if(k%2===(ample?0:1))frisottis(c,add(p,axe,taille*.4),axe,(ample?.055:.07)+.022*h(),c.attache(ch,[0,.5,-.2]))
  }
  // Nuque et arrière des oreilles : la masse descend jusqu'à la lisière en s'amincissant.
  for(let k=0;k<13;k++){
    const az=mix(104,256,(k+.5)/13)+(h()-.5)*8,bas=lisiere(Math.min(az,360-az))
    const el=Math.asin(Math.max(-.5,(bas+.045+.06*(k%2)+.02*h()-CENTRE[1])/.262))*180/Math.PI
    const {p,n}=surCrane(az,el,-.004)
    const taille=(ample?.046:.04)+.014*h()
    c.touffe(p,add(n,[0,.2,0]),taille,taille*.5,{segments:6,ton:.8+.25*h(),fonte:.6,centre,at:tenue(p)})
    if(k%2)frisottis(c,p,add(n,[0,-.3,0]),.05+.02*h(),tenue(p))
  }
}

function pendantes(c:Coiffe,longues:boolean){
  // Locks et vanilles : racines réparties sur le crâne, par rangs décalés ;
  // les mèches suivent le crâne puis retombent. Six chaînes guident les
  // mèches voisines.
  const h=c.hasard,graine=c.m.face.jaw*23
  const reglage=longues?REGLAGES.locks:REGLAGES.vanilles
  type Racine={az:number,el:number}
  const racines:Racine[]=[]
  const rangs:[number,number,number,number][]=longues?
    [[78,5,75,285],[55,10,0,360],[30,13,55,305]]:[[80,6,0,360],[58,11,0,360],[36,13,48,312]]
  for(const [el,nombre,de,a] of rangs)for(let k=0;k<nombre;k++){
    const az=de+(a-de)*(k+.5)/nombre+(h()-.5)*9+(el>60?graine*30:0)
    racines.push({az,el:el+(h()-.5)*7})
  }
  const guides=longues?[75,112,150,210,248,285]:[60,115,160,200,245,300]
  const chaines:{i:number,az:number}[]=[]
  const chemins:{chemin:V3[],az:number,libre:number}[]=[]
  for(const {az,el} of racines){
    const {p,n}=surCrane(az,el,-.012)
    const a=((az%360)+360)%360,face=Math.min(a,360-a),devant=1-lisse(46,78,face)
    // Hauteur de la pointe : courte au-dessus du front, longue sur les côtés et la nuque.
    const bas=longues?mix(mix(.105,.165,h()),.41,devant):mix(.25,.4,devant)+.05*h()
    const longueur=Math.max(.1,p[1]-bas+(longues?.07:.05)+(el>60?.09:0))
    const etapes=longues?(longueur<.22?4:7):5
    const pas=Math.min(longues?.07:.058,Math.max(.028,longueur/etapes))
    // Départ couché sur le crâne, dans le sens de la pente ; au-dessus du front, vers la tempe.
    const cote=a<180?1:-1,az0=az*Math.PI/180
    const pente=norme([n[0]*n[1]+.06*sin(az0),-(n[0]*n[0]+n[2]*n[2]),n[2]*n[1]+.06*cos(az0)])
    const depart=add(add(pente,n,longues?.32:.62),[cote*.9*devant,0,-.5*devant])
    const chemin=retombee(p,depart,etapes,pas,longues?.8:.8,longues?.024:.02,[cote*.22*devant,0,-.1*devant])
    chemins.push({chemin,az:a,libre:Math.max(1,Math.round(etapes*(longues?.42:.5)))})
  }
  for(const az of guides){
    // Le guide prend la retombée de la mèche la plus proche de son azimut, sur les rangs bas.
    let meilleur=chemins[0],ecart=999
    for(const m of chemins){
      const d=Math.abs(((m.az-az+540)%360)-180)+(m.chemin[0][1]>.44?40:0)
      if(d<ecart){ecart=d;meilleur=m}
    }
    const ch=meilleur.chemin,n=ch.length-1,de=meilleur.libre
    const noeuds=longues?3:2
    const points:V3[]=[]
    for(let k=0;k<=noeuds;k++){
      const f=de+(n-de)*k/noeuds,i=Math.min(n-1,Math.floor(f)),t=f-i
      points.push(add(ch[i],sub(ch[i+1],ch[i]),t))
    }
    chaines.push({i:c.chaine(points,longues?.027:.022,varier(reglage,h)),az})
  }
  for(const m of chemins){
    const ch=m.chemin,n=ch.length
    let proche=chaines[0],ecart=9
    for(const g of chaines){
      const q=c.chaines[g.i].points[1],d=dist(q,ch[Math.min(n-1,m.libre+1)])
      if(d<ecart){ecart=d;proche=g}
    }
    const gros=longues?.0245+.007*h():.0225+.005*h()
    const rayons=ch.map((_,j)=>j===0?gros*.6:j===n-1?(longues?gros*.8:.004):gros*(1.1-.26*j/(n-1)))
    // Trop loin de toute chaîne : la mèche reste solidaire de la tête.
    c.meche(ch,rayons,{facettes:5,style:longues?'lock':'vanille',ton:.96+.34*h(),
      chaine:ecart<.2?proche.i:-1,rond:longues,alea:h(),racine:.62,libre:Math.max(1,m.libre-1),
      gain:clamp01(1.25-ecart/.16)*(.86+.14*h())})
  }
  // Locks : repousse crépue à quelques racines. Vanilles : cheveux de lisière.
  if(longues)for(const [k,m] of chemins.entries()){
    if(k%3===0&&m.chemin[0][1]>.4)frisottis(c,m.chemin[1],sub(m.chemin[1],CENTRE),.045+.02*h(),c.attache(-1,m.chemin[1]),TUILES.meche)
  }else bordure(c,6,.045)
}

function construire(m:Member){
  const c=new Coiffe(m)
  switch(m.hair){
    case 'queue':case 'tresses':case 'chignon':case 'couettes':attachees(c,m.hair);break
    case 'cornrows':nattes(c);break
    case 'court':ras(c,false);break
    case 'taper':ras(c,true);voile(c);break
    case 'crête':gerbe(c,false);break
    case 'afro':crepus(c,true);break
    case 'boucles':crepus(c,false);break
    case 'locks':pendantes(c,true);break
    case 'vanilles':gerbe(c,true);break
  }
  return c
}

export type Modele=Lot&{
  /** Triangles hors coque d'encre, cartes comprises. */
  triangles:number
  /** Sommets avant la coque d'encre. */
  sommets:number
  chaines:Chaine[]
  volumes:Volume[]
  /** Nœuds de chaîne créés sous Hair (os hors nœud Hair). */
  noeuds:number
  cartes:Lot|null
  coupe:Member['hair']
}

const ENCRE=[3/255,1/255,5/255]
/**
 * Géométrie d'une coiffure dans le repère du nœud Hair. `pivot` : position
 * locale de Hair sous Head ; `echelle` : échelle de l'os Head.
 */
export function hairGeometry(m:Member,pivot:{x:number,y:number,z:number},echelle:V3=ECHELLE):Modele{
  const c=construire(m),l=c.masse
  const [sx,sy,sz]=echelle,tall=builds[m.build][1]
  // Même déformation que le maillage de la tête : traits du profil et carrure.
  const poser=(x:number,y:number,z:number):V3=>{
    const bx=x*sx,by=y*sy,bz=z*sz
    const [a,b,d]=sculpt(bx,by,bz,m)
    return [a/sx-pivot.x,(b+(tall-1)*.39*zone(by+1.448,1.678,.42))/sy-pivot.y,d/sz-pivot.z]
  }
  for(const lot of [l,c.cartes,c.voile])for(let i=0;i<lot.positions.length;i+=3){
    const p=poser(lot.positions[i],lot.positions[i+1],lot.positions[i+2])
    lot.positions[i]=p[0];lot.positions[i+1]=p[1];lot.positions[i+2]=p[2]
  }
  const chaines=c.chaines.map(ch=>({...ch,points:ch.points.map(p=>poser(p[0],p[1],p[2]))}))
  const deplacer=(p:V3):V3=>[p[0]-pivot.x,p[1]-pivot.y,p[2]-pivot.z]
  const volumes:Volume[]=[...[CRANE,COU].map((v):Volume=>({...v,a:deplacer(v.a),b:v.b&&deplacer(v.b)})),...BUSTE]
  const triangles=c.triangles,sommets=l.positions.length/3
  // Coque inversée de trois millimètres pour le trait d'encre des mèches.
  const count=l.indices.length
  for(let i=0;i<sommets;i++){
    for(let k=3*i;k<3*i+3;k++){
      l.positions.push(l.positions[k]+.0034*l.normals[k])
      l.normals.push(-l.normals[k])
    }
    l.colors.push(ENCRE[0],ENCRE[1],ENCRE[2],1)
    l.fibres.push(l.fibres[4*i],l.fibres[4*i+1],l.fibres[4*i+2],-1)
    for(let k=4*i;k<4*i+4;k++){l.os.push(l.os[k]);l.poids.push(l.poids[k])}
    l.uvs.push(0,0)
  }
  for(let j=0;j<count;j+=3)l.indices.push(sommets+l.indices[j+2],sommets+l.indices[j+1],sommets+l.indices[j])
  // Voile du dégradé, après la coque : il n'a pas de trait d'encre.
  const v=c.voile,base=l.positions.length/3
  for(const k of ['positions','normals','colors','fibres','os','poids','uvs'] as const)for(const x of v[k])l[k].push(x)
  for(const i of v.indices)l.indices.push(base+i)
  return {...l,triangles,sommets,chaines:chaines.length&&c.os>1?chaines:[],volumes,noeuds:c.os-1,
    cartes:c.cartes.indices.length?c.cartes:null,coupe:m.hair}
}

/** Reconstruit la coiffure d'un emplacement quand son profil change. */
export function changeHair(mi:pc.MeshInstance,id:number){
  const original=mi.mesh!,pivot=mi.node.getLocalPosition().clone()
  let current:Member|undefined
  return ()=>{
    const player=member(id)
    if(current===player)return
    current=player
    const last=mi.mesh
    const model=hairGeometry(player,pivot,echelleTete(mi.node,id))
    installer(mi,model)
    if(last&&last!==original&&last!==mi.mesh)last.destroy()
  }
}

/**
 * Mouvement des cheveux d'un personnage. La fonction rendue est appelée à
 * chaque image avec la durée écoulée ; les deux signaux historiques (élan
 * vertical et balancement) donnent une impulsion légère aux masses crépues.
 */
export function locks(node:pc.Entity,id:number){
  const etat=coiffure(node,id)
  return (dt:number,rise=0,swing=0)=>etat.demander(dt,rise,swing)
}

// Sculpture du globe, de la ligne d’implantation des cils et des paupières.
// Globe et paupières sont sculptés autour du même pivot, `center`, qui est
// la position de repos des os Eye et Light (squelette gelé). Dans le jeu,
// src/expression.ts recule ces deux os de `orbite.recul` : le globe se loge
// derrière les paupières, dont la tranche descend jusqu'à lui.
// Les mêmes nombres sont relus par src/encre/yeux.ts (ombre des paupières
// calculée dans le fragment) et par src/expression.ts : voir `orbite`.
const {cos,sin,abs,sqrt,PI}=Math,tau=2*PI
const radius=.074
// Sclère à 88 % du blanc d'origine : seul le reflet reste blanc pur.
const ink=[4,2,7],white=[224,212,195],shadow=[152,136,168]
export const orbite={
 /** Recul du centre du globe derrière la sphère des paupières, en mètres. */
 recul:.011,
 /** Demi-largeur de la fente, pente de la ligne des commissures et décalage vertical. */
 demi:.063,pente:.009,base:-.004,
 /** Ouverture des paupières au milieu et exposants du galbe. L'ouverture du bas suit `fullness`,
  * celle du haut n'en reprend que la part `nuance` : l'iris reste couvert de 8 à 14 % sur les huit visages. */
 haut:.0285,bas:.026,galbeHaut:.72,galbeBas:.65,nuance:.5,
 /** Course du bord des paupières pour 10° de regard vers le bas (clés Lid_L, Lid_R). */
 suiviHaut:.0097,suiviBas:.0064,
 /** Épaisseur de la tranche des paupières, tournée vers l'œil. */
 trancheHaut:.002,trancheBas:.003,
 /** Rayon de l'iris avec son liseré, en radians sur le globe. */
 iris:.388,lisere:.436,
 fullness:[.97,1.11,1,.92,1.08,1.04,.95,1.1]
}
export const center=s=>[.082*s,.186,.115]
export function inset(x,y,z){
 if(z<.083||y<.12||y>.26)return 0
 const d=(abs(x)-.082)/.076,h=(y-.19)/.064
 return .047*Math.max(0,1-.9*d*d)*Math.max(0,1-h**4)
}
export function oldEyes(xyz,color,id){
 const eyes=new Set()
 for(let i=576;i<xyz.length/3;i++){
  if(Math.abs(Math.abs(xyz[3*i])-.023)>.00005||color[4*i]!==947||xyz[3*i+2]<.18||xyz[3*i+1]>.17)continue
  const end=i+([1,4,7].includes(id)?218:212)
  for(;i<end;i++)eyes.add(i)
 }
 if(eyes.size!==([1,4,7].includes(id)?436:424))throw Error('Position des orbites '+id+' '+eyes.size)
 return eyes
}
const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
const bell=(v,c,w)=>Math.exp(-(((v-c)/w)**2))
// Modelé de la peau autour de l'œil, en part de la carnation (canal rouge).
// Paupière supérieure : creux sombre sous l'arcade, fondu jusqu'à la peau
// nue au bord de la pièce. Paupière inférieure : sillon court.
function tone(upper,distance,inner){
 const steps=upper?[[.008,.72],[.015,.8],[.032,.9],[.046,1]]:[[.0015,.74],[.015,.9],[.027,1]]
 let v=steps[0][1]
 for(let i=1;i<steps.length;i++){
  const [a,va]=steps[i-1],[b,vb]=steps[i]
  if(distance>a)v=va+(vb-va)*Math.min(1,(distance-a)/(b-a))
 }
 // Coin interne, contre la racine du nez.
 return v*(1-.22*inner*(1-smooth((distance-.004)/.03)))
}
/** `vertex(position, normale, couleur, os, clés, alpha)` : `clés` associe un
 * nom de clé de forme à son déplacement ; `alpha` marque les sommets du globe
 * (64 à gauche, 128 à droite) pour l'ombre calculée dans le fragment, et ceux
 * des reflets (250). Ces sommets tournent autour d'un pivot : le modelé des
 * 44 profils (src/appearance.ts) les laisse rigides et déplace leur os. */
export function eyes(id,vertex,face,loops){
 const n=24,link=(a,b)=>{
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   face(a[i],b[i],b[j]);face(a[i],b[j],a[j])
  }
 }
 const o=orbite
 for(const [s,name] of [[1,'L'],[-1,'R']]){
  const origin=center(s),pivot=origin,bone='Eye'+name,highlight='Light'+name,socket='Socket'+name
  const iris=[[.98,.41,.08],[.32,.73,.48],[.95,.29,.09],[.97,.57,.1],[.58,.35,.18],[.72,.55,.19],[.49,.45,.19],[.87,.34,.08]][id]
  const pigment=iris.map(c=>Math.round(252*c))
  const mark=s===1?64:128
  // Points du globe et des reflets : leurs os reculent de `recul` dans le jeu.
  const ball=(x,y,z,color,b,normal,alpha=255)=>vertex(pivot.map((v,i)=>v+[x,y,z][i]),normal,color,b,null,alpha)
  // Points des paupières, sur l'orbite.
  const lid=(x,y,z,color,keys,normal)=>vertex(origin.map((v,i)=>v+[x,y,z][i]),normal,color,socket,keys,255)
  const globe=(x,y,d=0)=>sqrt(Math.max(.00001,(radius+d)**2-x*x-y*y))
  const ring=(angle,color)=>Array.from({length:n},(_,i)=>{
   const a=i*tau/n
   const p=[cos(a)*sin(angle),sin(a)*sin(angle),cos(angle)]
   return ball(...p.map(v=>radius*v),typeof color==='function'?color(a):color,bone,p,mark)
  })
  const pupil=ring(.208,ink)
  const plug=ball(0,0,radius,ink,bone,[0,0,1],mark)
  for(let i=0;i<n;i++)face(plug,pupil[i],pupil[(i+1)%n])
  let last=pupil
  const irisColor=a=>pigment.map(v=>Math.round(v*(.61-.38*sin(a))))
  for(const [t,col] of [[.218,ink],[.24,irisColor],[.362,a=>sin(a)<-.1?pigment:irisColor(a)],[o.iris,ink],[o.lisere,ink],
        [.45,white],[.6,white],[.8,white],[1.05,white],[1.3,shadow],[1.62,shadow],[2.1,shadow],[PI-.002,shadow]]){
    const next=ring(t,col);link(last,next);last=next
    if(t===1.62)loops['equateur'+name]=next
    if(t===o.iris)loops['iris'+name]=next
  }
  // Deux reflets sur une calotte indépendante de l’iris : le grand dans l'axe
  // du pivot Light, que src/expression.ts oriente vers la lumière, le petit à l'opposé.
  for(const [cx,cy,r] of [[0,0,.0087],[.015,-.018,.0035]]){
   const at=(x,y)=>ball(x,y,globe(x,y,.002),[255,255,255],highlight,[0,0,1],250)
   const middle=at(cx,cy)
   const arc=Array.from({length:12},(_,i)=>{
    const a=i*tau/12
    return at(cx+r*cos(a),cy+r*sin(a))
   })
   for(let i=0;i<12;i++)face(middle,arc[i],arc[(i+1)%12])
  }
  const fullness=o.fullness[id]
  // Les commissures prolongent les paupières jusqu’à la tempe.
  // La géométrie latérale empêche de voir la sclère hors de l’orbite.
  for(const side of [-1,1]){
    let last
    const inner=side===-s
    for(let j=0;j<=6;j++){
      const row=[]
      const x=side*(.062+.003*j)
      for(let k=-9;k<=9;k++){
        const y=.006*k
        const z=globe(x,y,.005)
        const shade=Math.round(255*(inner?.7+.14*smooth(j/5):.8+.1*smooth(j/4)))
        row.push(lid(x,y,z,j===0&&abs(y-.009*side*s)<.008?ink:[shade,0,0],null,[side*.62,y*.31/radius,.77]))
      }
      if(last)for(let j=0;j<18;j++){
        const a=side===1?last:row,b=side===1?row:last
        face(a[j],b[j],a[j+1]);face(a[j+1],b[j],b[j+1])
      }
      last=row
    }
  }
  for(const upper of [true,false]){
   const sign=upper?1:-1
   // `distance` s'éloigne du bord libre ; `back` place le point sur le globe
   // tel qu'il est dans le jeu, reculé, au fond de la tranche de la paupière.
   const row=(distance,shade,offset,back=false)=>{
    return Array.from({length:25},(_,i)=>{
     const u=i/12-1,d=Math.max(0,1-u*u),x=o.demi*u
     const baseline=o.pente*s*u+o.base
     const opening=(upper?o.haut*(1+o.nuance*(fullness-1)):o.bas*fullness)*Math.pow(d,upper?o.galbeHaut:o.galbeBas)
     const rim=baseline+sign*opening
     const closed=baseline-.004*d+sign*distance-.001*sign
     const y=rim+sign*distance
     const sink=Math.max(0,distance-.035)*.8
     // Arcade : léger bourrelet sous le sourcil, pli au-dessus des cils.
     const relief=upper&&!back?.006*bell(distance,.041,.013)*d**.3-.0025*bell(distance,.017,.006):0
     const depth=(x,y)=>back?globe(x,y,.0006)-o.recul:globe(x,y,offset)-sink+relief
     const z=depth(x,y)
     const appear=distance<=.011
     const b=appear?closed:closed+sign*opening*Math.min(1,(distance-.011)/.033)
     const follow=-(upper?o.suiviHaut*Math.pow(d,o.galbeHaut):o.suiviBas*Math.pow(d,o.galbeBas))
       *(1-smooth((distance-.006)/((upper?.046:.027)-.006)))
     const inner=smooth((-u*s-.35)/.65)
     const color=typeof shade==='function'?shade(distance,inner,u*s):shade
     // Sous l'arcade la normale regarde vers le bas : le creux prend l'ombre
     // quand la lumière vient d'en haut. La paupière inférieure la relève.
     const tilt=upper?-.42*bell(distance,.027,.011):.16*bell(distance,.012,.01)
     const normal=back?[0,-sign*.8,.6]:[x*.43/radius,y*.29/radius+tilt,.94]
     return lid(x,y,z,color,{['Blink_'+name]:[0,b-y,depth(x,b)-z],['Lid_'+name]:[0,follow,depth(x,y+follow)-z]},normal)
    })
   }
   const band=(a,b)=>{
     for(let j=0;j<24;j++){
       const low=upper?a:b,high=upper?b:a
       face(low[j],low[j+1],high[j]);face(high[j],low[j+1],high[j+1])
     }
   }
   const skin=(v)=>[Math.round(255*Math.min(1,v)),0,0]
   const thick=upper?.0075:.0026
   // Trait des cils : encre en haut ; en bas un trait de peau sombre, qui
   // s'épaissit en encre vers le coin externe.
   const lash=upper?ink:(distance,inner,side)=>skin(.4-.26*smooth((side-.1)/.7))
   // Tranche : du bord libre jusqu'au globe, 11 mm plus loin.
   const edge=upper?o.trancheHaut:o.trancheBas
   const wall=upper?ink:skin(.6)
   band(row(-edge-.0012,wall,0,true),row(-.0012,upper?ink:skin(.66),.0043))
   const rim=row(-.0012,lash,.0043)
   // Bord libre de chaque paupière, relu par tests/visages.test.mjs.
   loops[(upper?'bordHaut':'bordBas')+name]=rim
   band(rim,row(thick,lash,.0043))
   let last=row(thick-.001,(distance,inner)=>skin(tone(upper,distance,inner)),.0038)
   for(const d of [.015,.019,.023,.027,.032,.037,.041,.046,.061]){
    const next=row(d,(distance,inner)=>skin(tone(upper,distance,inner)),.0038)
    band(last,next);last=next
   }
  }
 }
}

// Formes de bouche sculptées pour src/expression.ts. La bouche de players.py
// est un tracé paramétré (lips) : 15 colonnes u de −1 à 1 et 7 bords k, dont
// la position dépend de six nombres (largeur, relevé des coins, haut, ouverture,
// dents, langue). Le GLB ne garde que trois jeux de ces nombres (repos, Smile,
// Focus) : on retrouve u et k de chaque sommet à partir de ces trois formes,
// puis on calcule de nouvelles bouches avec d'autres nombres. Sans ces clés,
// toutes les bouches du jeu étaient des mélanges de Smile et de Focus, donc
// des sourires plus ou moins ouverts.
const repos={
 width:[66,64,61,53,57,66,58,67],smirk:[16,18,11,-6,14,17,10,16],top:[-95,-95,-95,-95,-95,-95,-95,-95],
 opening:[24,31,3,1,12,23,3,28],teeth:[21,14,0,0,8,20,0,18],tongue:[0,9,0,0,0,0,0,6]
}
const smile={width:72,smirk:22,top:-86,opening:44,teeth:15,tongue:16}
const focusSmirk=[-2,12,3,-4,4,11,4,9]
const focus=id=>({width:48,smirk:focusSmirk[id],top:-99,opening:2,teeth:0,tongue:0})
const rest=id=>Object.fromEntries(Object.entries(repos).map(([k,v])=>[k,v[id]]))

/** Bouches cibles, en millimètres du tracé de players.py, à partir de la bouche de repos `r`.
 * Le relevé des coins (`smirk`) est en mm au bord de la bouche, négatif vers le bas. */
export const formes={
 // Repos détendu : lèvres closes, coins ni relevés ni tombants.
 Calme:r=>({width:.84*r.width,smirk:0,top:-97,opening:0,teeth:0,tongue:0}),
 // Souffle de l'effort : bouche ouverte en ovale, dents du haut visibles, coins tombants.
 Souffle:()=>({width:58,smirk:-10,top:-87,opening:62,teeth:13,tongue:6}),
 // Grimace : bouche large, dents serrées découvertes, coins tirés vers le bas.
 Grimace:()=>({width:84,smirk:-22,top:-87,opening:24,teeth:40,tongue:0}),
 // Joie franche : grand sourire ouvert, dents et langue.
 Joie:()=>({width:90,smirk:40,top:-82,opening:64,teeth:18,tongue:22}),
 // Déception : bouche fermée, étroite, coins nettement abaissés.
 Moue:()=>({width:52,smirk:-24,top:-99,opening:0,teeth:0,tongue:0}),
 // Concentration : lèvres pincées, bouche étroite et droite.
 Pince:()=>({width:38,smirk:-6,top:-101,opening:0,teeth:0,tongue:0}),
}

// Même calcul que lips() dans players.py : ordonnée (mm) du bord k en u.
function profil(p,id,u,k){
 const depth=Math.max(0,1-Math.abs(u)**1.7)
 const crest=p.top+p.smirk*u*u+(2+id%3)*u*(id%2?1:-1)
 const line=depth*7+1.4,d=p.opening*depth
 const white=Math.min(d,p.teeth*depth**.72)
 const pink=p.tongue*Math.max(0,1-(u/.61)**2)
 const offset=[0,line,line+white,line+d-pink,line+d,line+d+6*depth,line+d+12*depth][k]
 return [p.width*u,crest-offset]
}

/** Prépare les formes d'un visage. `points` : [x,y,z, dSmile, dFocus] des sommets de bouche
 * (coordonnées brutes de la tête, en mètres). Rend une fonction sommet → {clé: delta}. */
export function bouche(id,points){
 const r=rest(id),s=smile,f=focus(id)
 // u et k de chaque sommet.
 const fit=points.map(([x,y,z,ds,dfo])=>{
  let best=null
  for(let k=0;k<7;k++)for(let c=0;c<15;c++){
   const u=c/7-1
   const [xr,yr]=profil(r,id,u,k),[xs,ys]=profil(s,id,u,k),[xf,yf]=profil(f,id,u,k)
   const e=(1000*x-xr)**2+(1000*(x+ds[0])-xs)**2+(1000*(x+dfo[0])-xf)**2+
    (1000*ds[1]-(ys-yr))**2+(1000*dfo[1]-(yf-yr))**2
   if(!best||e<best.e)best={e,u,k}
  }
  return best
 })
 // Profondeur de la surface du visage autour de la bouche : z(x,Y), ajustée sur
 // les sommets au repos, en sourire et en concentration (ils sont tous sur la peau).
 const rows=[],rhs=[]
 const basis=(x,y)=>[1,x*x,x**4,y,y*y,x*x*y]
 for(const [x,y,z,ds,dfo] of points)for(const d of [[0,0,0],ds,dfo]){
  rows.push(basis(x+d[0],y+d[1]));rhs.push(z+d[2])
 }
 const coef=solve(rows,rhs)
 const depth=(x,y)=>basis(x,y).reduce((a,b,i)=>a+b*coef[i],0)
 const worst=Math.max(...fit.map(b=>b.e))
 const surface=Math.max(...points.map(([x,y,z])=>Math.abs(depth(x,y)-z)))
 // Normale de la peau sous la bouche : les bandes de la bouche fermée sont plates au repos
 // (dents et langue d'épaisseur nulle) et leur normale d'origine est quelconque.
 const normal=(x,y)=>{
  const e=1e-4,gx=(depth(x+e,y)-depth(x-e,y))/(2*e),gy=(depth(x,y+e)-depth(x,y-e))/(2*e)
  const l=Math.hypot(gx,gy,1)
  return [-gx/l,-gy/l,1/l]
 }
 return {worst,surface,fit,normal,delta(i,key){
  const [x,y]=points[i],{u,k}=fit[i]
  const [xr,yr]=profil(r,id,u,k),[xn,yn]=profil(formes[key](r),id,u,k)
  const X=x+(xn-xr)/1000,Y=y+(yn-yr)/1000
  return [X-x,Y-y,depth(X,Y)-depth(x,y)]
 }}
}

// Moindres carrés par équations normales (6 inconnues).
function solve(rows,rhs){
 const n=rows[0].length,a=Array.from({length:n},()=>new Float64Array(n+1))
 for(const [j,row] of rows.entries())for(let p=0;p<n;p++){
  for(let q=0;q<n;q++)a[p][q]+=row[p]*row[q]
  a[p][n]+=row[p]*rhs[j]
 }
 for(let p=0;p<n;p++){
  let m=p
  for(let q=p+1;q<n;q++)if(Math.abs(a[q][p])>Math.abs(a[m][p]))m=q
  ;[a[p],a[m]]=[a[m],a[p]]
  for(let q=0;q<n;q++)if(q!==p){
   const t=a[q][p]/a[p][p]
   for(let c=p;c<=n;c++)a[q][c]-=t*a[p][c]
  }
 }
 return a.map((row,p)=>row[n]/row[p])
}

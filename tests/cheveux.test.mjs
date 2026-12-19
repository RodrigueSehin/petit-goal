import {test} from 'node:test'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import * as pc from 'playcanvas'
import {sample} from '../scripts/skin-sample.mjs'
import {squads,setSquads} from '../src/squads.ts'
import {hairGeometry,hairSwing} from '../src/haircuts.ts'
import {Monture,temoinLeger} from '../src/cheveux/rendu.ts'
import {Chaines,PAS} from '../src/cheveux/chaines.ts'
import {cuirChevelu,echelleTete,lineaire,lisiere,rayon,teinteCuir,teinteCalotte,teinteMeches} from '../src/cheveux/crane.ts'
import {ATLAS,atlasCouverture,tuile} from '../src/cheveux/cartes.ts'

const tous=squads.flatMap(c=>c.players)
const coupes=[...new Set(tous.map(p=>p.hair))].sort()
const premier=coupe=>tous.find(p=>p.hair===coupe)
const pivot={x:0,y:.35,z:-.013}

test('Coupes • douze familles, 44 implantations, budgets de triangles et de nœuds',()=>{
  assert.equal(coupes.length,12)
  const formes=new Set(),mesures={}
  for(const p of tous){
    const g=hairGeometry(p,pivot)
    const n=g.positions.length/3
    assert.ok(g.triangles>0&&g.triangles<=2500,p.name+' '+g.triangles+' triangles hors coque')
    assert.ok(g.noeuds<=18,p.name+' '+g.noeuds+' nœuds')
    // Le voile du dégradé (fibre -2) n'a pas de coque d'encre.
    const voile=g.fibres.filter((v,i)=>i%4===3&&v===-2).length
    const tv=voile?(voile/23-1)*22*2:0
    assert.equal(g.indices.length/3,2*(g.triangles-tv-(g.cartes?g.cartes.indices.length/3:0))+tv,'masse doublée par la coque d’encre')
    assert.equal(g.sommets*2+voile,n)
    for(const k of ['positions','normals','colors','fibres','poids'])assert.ok(g[k].every(Number.isFinite),p.name+' '+k)
    assert.ok(g.indices.every(i=>i>=0&&i<n))
    assert.equal(g.colors.length,4*n);assert.equal(g.fibres.length,4*n);assert.equal(g.os.length,4*n)
    assert.ok(g.colors.every(v=>v>=0&&v<=1))
    const os=1+g.chaines.reduce((s,c)=>s+c.points.length-1,0)
    assert.equal(os-1,g.noeuds)
    for(let i=0;i<n;i++){
      assert.ok(Math.abs(g.poids[4*i]+g.poids[4*i+1]+g.poids[4*i+2]-1)<1e-6)
      assert.ok(g.os[4*i]===0&&g.os[4*i+1]<os&&g.os[4*i+2]<os)
      // La coque d'encre porte une fibre négative, la mèche une fibre de 0 à 1.
      const f=g.fibres[4*i+3]
      assert.ok(i<g.sommets?f>=0&&f<=1:i<2*g.sommets?f===-1:f===-2)
    }
    formes.add(g.positions.reduce((a,v,i)=>a+v*(1+i%7),0).toFixed(6))
    const m=mesures[p.hair]??={profils:0,triangles:0,noeuds:g.noeuds,bas:9}
    m.profils++;m.triangles=Math.max(m.triangles,g.triangles)
    for(let i=1;i<3*g.sommets;i+=3)m.bas=Math.min(m.bas,+(g.positions[i]+pivot.y).toFixed(3))
  }
  assert.equal(formes.size,44)
  // Coupes immobiles : aucun nœud. Tresses, queue, locks, vanilles : des chaînes.
  for(const c of ['court','taper','crête','cornrows'])assert.equal(mesures[c].noeuds,0,c)
  for(const c of ['tresses','queue','locks','vanilles'])assert.ok(mesures[c].noeuds>=12,c)
  for(const c of ['afro','boucles','chignon'])assert.equal(mesures[c].noeuds,1,c)
  assert.ok(hairSwing(1)>hairSwing(0))
  console.table(mesures)
})

test('Implantation • la coiffure suit la déformation du crâne de chaque profil',()=>{
  // Même géométrie pour un même profil, quel que soit l'emplacement ; racines posées sur le crâne.
  let ecart=0
  for(const p of tous){
    const a=hairGeometry(p,pivot),b=hairGeometry(p,pivot)
    assert.deepEqual(a.positions,b.positions)
    const autre=hairGeometry(p,{x:0,y:.44,z:-.13},[.91,.937,.92])
    for(let i=0;i<3*a.sommets;i+=3)ecart=Math.max(ecart,Math.abs(a.positions[i+1]+pivot.y-autre.positions[i+1]-.44))
  }
  // L'échelle de la tête change la déformation de moins de 5 mm d'un emplacement à l'autre.
  assert.ok(ecart<.005,'écart '+ecart)
  for(let az=0;az<=180;az+=15){
    assert.ok(lisiere(az)>.12&&lisiere(az)<.4)
    for(const el of [0,30,60,90]){
      const c=Math.cos(el*Math.PI/180),r=rayon(Math.sin(az*Math.PI/180)*c,Math.sin(el*Math.PI/180),Math.cos(az*Math.PI/180)*c)
      assert.ok(r>.23&&r<.29)
    }
  }
})

test('Cuir chevelu • dégradés et lisières peints selon la coupe',()=>{
  setSquads(0,1)
  try{
    const peindre=coupe=>teinteCuir(premier(coupe))
    const lum=c=>.299*c[0]+.587*c[1]+.114*c[2]
    // Taper : la nuque est claire à la lisière et fonce en 55 mm ; le front reste net.
    const taper=peindre('taper')
    const nuque=[.131,.137,.14,.155,.17].map(y=>lum(taper(0,y,-.26)))
    for(let i=1;i<nuque.length;i++)assert.ok(nuque[i]<nuque[i-1],'la nuque du taper fonce en montant')
    // Peau 9 mm sous la lisière, cheveux ras déjà couvrants (55 %) à la lisière : pas de bande couleur peau.
    const pt=premier('taper'),pl=lum(lineaire(pt.skin))
    assert.ok(Math.abs(nuque[0]-pl)<.02*pl+1e-4)
    assert.ok(nuque[2]<.6*pl)
    assert.ok(Math.abs(lum(taper(0,.2,-.26))-lum(taper(0,.4,-.2)))<1e-6,'au-dessus de 55 mm, cheveux pleins')
    // Toutes les autres coupes gardent une calotte pleine et sombre, comme avant (21a26ac).
    for(const coupe of ['afro','court','crête','vanilles','queue','chignon']){
      const f=peindre(coupe)
      assert.ok(Math.abs(lum(f(0,.15,-.26))-lum(f(0,.4,-.2)))<1e-6,coupe)
    }
    // Teintures claires (Cléo, Sacha, Naomi) : crâne ramené au niveau du pigment du GLB, mèches assombries.
    for(const p of tous){
      assert.ok(lum(teinteCalotte(p.dye))<=.021,p.name)
      assert.ok(lum(teinteMeches(p.dye))<=Math.max(.033,.7*lum(lineaire(p.dye))),p.name)
    }
    // Tous les pigments de calotte restent éclairés par le shader d'encre (luminance > 0,019).
    for(const p of tous)assert.ok(lum(teinteCuir(p)(0,.5,0))>.0195,p.name)
    // Sourcils, yeux et oreilles ne sont pas repeints.
    const tete=cuirChevelu(null,0),s=echelleTete(null,0)
    assert.equal(tete(.08*s[0],.27*s[1],.2*s[2],.03,.012,.03),undefined)
    assert.equal(tete(.275*s[0],.2*s[1],0,.03,.012,.03),undefined)
    assert.equal(tete(0,.45*s[1],-.1*s[2],.6,.3,.2),undefined)
    assert.ok(tete(0,.45*s[1],-.1*s[2],.03,.012,.03))
  }finally{setSquads(0,1)}
})

test('Cartes • atlas procédural, découpe nette, peu de cartes et jamais empilées',()=>{
  // Atlas : huit vignettes dessinées, bords en dégradé (ni tout blanc ni tout noir), marge vide entre vignettes.
  const a=atlasCouverture()
  assert.equal(a.length,ATLAS*ATLAS)
  for(let k=0;k<8;k++){
    const [u0,v0,u1,v1]=tuile(k)
    let plein=0,doux=0,total=0
    for(let y=Math.round(v0*ATLAS);y<Math.round(v1*ATLAS);y++)for(let x=Math.round(u0*ATLAS);x<Math.round(u1*ATLAS);x++){
      const c=a[y*ATLAS+x];total++
      if(c>250)plein++
      else if(c>0)doux++
    }
    assert.ok(plein/total>.01&&plein/total<.2,'vignette '+k+' : fibres fines, '+(100*plein/total).toFixed(1)+' % de plein')
    assert.ok(doux>plein*.5,'vignette '+k+' : bord en dégradé')
  }
  for(let i=0;i<ATLAS;i++)for(const j of [0,64,128,192,255])assert.equal(a[i*ATLAS+j],0)
  const mesures={}
  for(const p of tous){
    const g=hairGeometry(p,pivot),c=g.cartes
    const n=c?c.indices.length/6:0
    const m=mesures[p.hair]??={cartes:0,'surface (cm²)':0}
    m.cartes=Math.max(m.cartes,n)
    assert.ok(n<=36,p.name+' '+n+' cartes')
    if(!c)continue
    assert.equal(c.positions.length/3,4*n);assert.equal(c.uvs.length/2,4*n)
    assert.ok(c.positions.every(Number.isFinite)&&c.uvs.every(v=>v>=0&&v<=1))
    let surface=0
    for(let k=0;k<n;k++){
      const q=i=>[0,1,2].map(d=>c.positions[3*(4*k+i)+d])
      const [p0,p1,,p3]=[q(0),q(1),q(2),q(3)]
      const large=Math.hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]),long=Math.hypot(p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2])
      assert.ok(large>.02&&large<.09&&long>.03&&long<.14,p.name+' carte '+large.toFixed(3)+' × '+long.toFixed(3))
      surface+=large*long
      // Teinte de la masse ou plus sombre : les fibres ne tranchent pas sur la coiffure.
      assert.ok(c.colors[16*k]<=Math.max(.004,lineaire(p.dye)[0])*.95+1e-6)
    }
    m['surface (cm²)']=Math.max(m['surface (cm²)'],Math.round(surface*1e4))
  }
  // Coupes courtes : aucune carte. Afro : le bord vivant en compte le plus.
  assert.equal(mesures.court.cartes,0);assert.equal(mesures.taper.cartes,0)
  assert.ok(mesures.afro.cartes>=24&&mesures.tresses.cartes>=13)
  console.table(mesures)
})

test('Niveau de détail • la coiffure suit le choix des tenues (26 m, téléphone à quatre cœurs)',()=>{
  const joueur=new pc.GraphNode('P3'),corps=new pc.GraphNode('Body'),tete=new pc.GraphNode('P3_Head'),hair=new pc.GraphNode('P3_Hair')
  const plein=new pc.GraphNode('P3_Socks'),bas=new pc.GraphNode('P3_SocksLow')
  joueur.addChild(corps);corps.addChild(tete);tete.addChild(hair);joueur.addChild(plein);joueur.addChild(bas)
  const temoin=temoinLeger(hair,3)
  assert.equal(temoin,bas)
  assert.equal(temoinLeger(new pc.GraphNode('P3_Hair'),3),null)
})

// Mèche type : quatre points, soumise aux mêmes mouvements de tête.
const reglage={frequence:.75,amortissement:.27,gravite:30,air:.006,limite:62,secousse:.3}
const meche=()=>new Chaines([{points:[[0,.15,-.3],[0,.02,-.36],[0,-.11,-.36],[0,-.24,-.36]],rayon:.02,reglage}])
const tete=(t,m=new pc.Mat4())=>{
  // Départ en 0,4 s (17,5 m/s²), course à 7 m/s, freinage en 0,25 s (28 m/s²), arrêt.
  const x=t<.4?8.75*t*t:t<1?1.4+7*(t-.4):t<1.25?5.6+7*(t-1)-14*(t-1)**2:6.475
  const vif=t<1.3?1:0
  return m.setTRS(new pc.Vec3(x,1.77+.02*vif*Math.sin(t*18),0),new pc.Quat().setFromEulerAngles(8*vif*Math.sin(t*5),25*vif*Math.sin(t*3),0),new pc.Vec3(.89,.91,.9))
}
const longueurs=(s,m)=>{
  const out=[],a=new pc.Vec3(),b=new pc.Vec3()
  for(const [k,c] of s.chaines.entries())for(let j=1;j<c.points.length;j++){
    const i=3*(s.debut[k]+j),d=Math.hypot(s.monde[i]-s.monde[i-3],s.monde[i+1]-s.monde[i-2],s.monde[i+2]-s.monde[i-1])
    m.transformPoint(a.set(...c.points[j]),a);m.transformPoint(b.set(...c.points[j-1]),b)
    out.push(d/a.distance(b))
  }
  return out
}

test('Chaînes • pas fixe : même mouvement à 30, 60, 120 et 144 images par seconde',()=>{
  const fins=[]
  for(const fps of [30,60,120,144]){
    const s=meche(),m=new pc.Mat4()
    s.reposer(tete(0,m).data)
    let t=0
    while(t<2-1e-9){t+=1/fps;s.avancer(1/fps,tete(t,m).data,null,[])}
    assert.ok(Math.abs(s.pas-2/PAS)<=1,fps+' i/s : '+s.pas+' pas')
    fins.push([...s.monde.slice(9,12)])
  }
  let ecart=0
  for(const f of fins)ecart=Math.max(ecart,Math.hypot(f[0]-fins[1][0],f[1]-fins[1][1],f[2]-fins[1][2]))
  console.log('Écart de la pointe entre cadences, en mètres',ecart)
  assert.ok(ecart<.03)
})

test('Chaînes • retard au freinage, retour au repos, longueurs conservées',()=>{
  const s=meche(),m=new pc.Mat4()
  s.reposer(tete(0,m).data)
  let depart=0,croisiere=0,avant=0,pire=0,fin=0
  for(let i=1;i<=480;i++){
    const t=i/60
    s.avancer(1/60,tete(t,m).data,null,[])
    // Écart de la pointe à sa pose de repos, le long de la course.
    const repos=m.transformPoint(new pc.Vec3(0,-.24,-.36)),dx=s.monde[9]-repos.x
    if(t<.5)depart=Math.min(depart,dx)
    if(t>.8&&t<1)croisiere+=dx/12
    if(t>1&&t<1.7)avant=Math.max(avant,dx)
    if(t>7)fin=Math.max(fin,Math.abs(dx))
    for(const l of longueurs(s,m))pire=Math.max(pire,Math.abs(l-1))
  }
  console.log('Pointe : retard au départ',depart.toFixed(3),'m, traîne en course',croisiere.toFixed(3),'m, dépasse au freinage',avant.toFixed(3),
    'm, écart 6 s après l’arrêt',fin.toFixed(4),'m ; écart de longueur',pire.toExponential(2))
  assert.ok(depart<-.06,'la mèche reste en arrière au départ')
  assert.ok(croisiere<-.01&&croisiere>-.12,'la mèche traîne un peu dans l’air en course')
  assert.ok(avant>.06,'la mèche part vers l’avant au freinage')
  assert.ok(fin<.02,'la mèche revient au repos')
  assert.ok(pire<2e-3)
})

test('Chaînes • téléportation, dt long, dt nul, cadence irrégulière : aucune explosion',()=>{
  for(const p of ['tresses','queue','locks','vanilles','chignon','couettes','afro','boucles'].map(premier)){
    const g=hairGeometry(p,pivot),s=new Chaines(g.chaines),m=new pc.Mat4()
    const au=(x,y,z,rx=0,ry=0)=>m.setTRS(new pc.Vec3(x,y,z),new pc.Quat().setFromEulerAngles(rx,ry,0),new pc.Vec3(.89,.91,.9)).data
    const borne=()=>{
      let loin=0
      for(let i=0;i<s.monde.length;i+=3){
        assert.ok(Number.isFinite(s.monde[i]+s.monde[i+1]+s.monde[i+2]),p.hair)
        loin=Math.max(loin,Math.hypot(s.monde[i]-m.data[12],s.monde[i+1]-m.data[13],s.monde[i+2]-m.data[14]))
      }
      return loin
    }
    s.avancer(1/60,au(0,1.7,0),null,g.volumes)
    const repos=borne()
    // Téléportation de 40 m : les mèches arrivent au repos, sans fouet.
    s.avancer(1/60,au(40,1.7,-12),null,g.volumes)
    assert.ok(Math.abs(borne()-repos)<1e-4,p.hair+' téléportation')
    // Images très longues, nulles, négatives ou non numériques.
    for(const dt of [.5,3,0,-1,NaN,Infinity]){s.avancer(dt,au(40,1.7,-12),null,g.volumes);assert.ok(borne()<repos+1e-4,p.hair+' dt '+dt)}
    // Cadence irrégulière et tête secouée dans tous les sens pendant dix secondes.
    let graine=7,t=0,loin=0
    const alea=()=>(graine=(graine*16807)%2147483647)/2147483647
    for(let i=0;i<900;i++){
      const dt=1/240+alea()*.1
      t+=dt
      s.avancer(dt,au(40+3*Math.sin(t*7),1.7+.4*Math.sin(t*11),-12+2*Math.cos(t*5),70*Math.sin(t*9),170*Math.sin(t*4)),null,g.volumes)
      loin=Math.max(loin,borne())
      for(const l of longueurs(s,m))assert.ok(Math.abs(l-1)<2e-3,p.hair+' longueur '+l)
    }
    assert.ok(loin<repos+.45,p.hair+' reste près de la tête : '+loin+' contre '+repos+' au repos')
  }
})

test('Mèches • aucune arête étirée ni pointe retournée sous des sprints, freinages et secousses',()=>{
  const mesures={}
  for(const coupe of ['tresses','queue','locks','vanilles','chignon','couettes','afro','boucles']){
    const pv={x:0,y:.442,z:-.132},g=hairGeometry(premier(coupe),pv,[.91,.937,.92])
    const joueur=new pc.GraphNode('P1'),tete=new pc.GraphNode('Head'),hair=new pc.GraphNode('P1_Hair')
    joueur.addChild(tete);tete.addChild(hair)
    tete.setLocalScale(.91,.937,.92);tete.setLocalPosition(0,1.448,.013);hair.setLocalPosition(pv.x,pv.y,pv.z)
    const m=new Monture(hair,g,null,joueur),inv=m.inverses(),mats=m.os.map(()=>new pc.Mat4())
    const pos=new Float32Array(3*g.sommets),w=new pc.Vec3(),retour=new pc.Mat4()
    let etire=0,haut=-9,repos=-9,x=0,vit=0
    for(let i=1;i<3*g.sommets;i+=3)repos=Math.max(repos,g.positions[i])
    for(let f=0;f<600;f++){
      const t=f/60,cible=(Math.floor(t/1.2)%2?-7:7)*(t%2.4<2?1:0)
      vit+=Math.max(-28/60,Math.min(28/60,cible-vit));x+=vit/60
      joueur.setLocalPosition(x,0,0)
      tete.setLocalEulerAngles(20*Math.sin(t*5),50*Math.sin(t*2.3),10*Math.sin(t*7))
      m.avancer(1/60)
      retour.copy(hair.getWorldTransform()).invert()
      for(const [i,n] of m.os.entries())mats[i].mul2(n.getWorldTransform(),inv[i])
      for(let i=0;i<g.sommets;i++){
        retour.transformPoint(peau(g,mats,i,w),w)
        pos[3*i]=w.x;pos[3*i+1]=w.y;pos[3*i+2]=w.z
        haut=Math.max(haut,w.y)
      }
      // Arêtes de la masse (première moitié des indices : la coque d'encre les double).
      for(let k=0;k<g.indices.length/2;k+=3)for(let e=0;e<3;e++){
        const a=3*g.indices[k+e],b=3*g.indices[k+(e+1)%3]
        const r=Math.hypot(g.positions[a]-g.positions[b],g.positions[a+1]-g.positions[b+1],g.positions[a+2]-g.positions[b+2])
        if(r>.012)etire=Math.max(etire,Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2])/r)
      }
    }
    mesures[coupe]={etirement:+etire.toFixed(2),'au-dessus du repos (m)':+(haut-repos).toFixed(3)}
    assert.ok(etire<2,coupe+' : arête étirée ×'+etire)
    assert.ok(haut-repos<.03,coupe+' : une mèche passe '+(haut-repos)+' m au-dessus de la coiffure au repos')
  }
  console.table(mesures)
})

// Position skinnée d'un sommet : la tête et deux os de chaîne, comme sur le GPU.
const brut=new pc.Vec3(),part=new pc.Vec3()
function peau(g,matrices,i,out){
  brut.set(g.positions[3*i],g.positions[3*i+1],g.positions[3*i+2])
  out.set(0,0,0)
  for(let k=0;k<3;k++){
    const poids=g.poids[4*i+k]
    if(poids>0)out.addScaled(matrices[g.os[4*i+k]].transformPoint(brut,part),poids)
  }
  return out
}

// Distance d'un point aux volumes de collision d'une coiffure, dans le monde.
function horsVolumes(volumes,hair,buste){
  // Volumes du buste seulement : les racines sont dans le crâne par construction.
  const monde=volumes.filter(v=>v.repere===1).map(v=>{
    const m=v.repere===1?buste:hair,a=m.transformPoint(new pc.Vec3(...v.a)),b=m.transformPoint(new pc.Vec3(...(v.b??v.a)))
    return {a,b,r:v.r*Math.hypot(m.data[0],m.data[1],m.data[2])}
  })
  return p=>{
    let d=9
    for(const {a,b,r} of monde){
      const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,bb=bx*bx+by*by+bz*bz
      const t=bb>1e-10?Math.max(0,Math.min(1,((p.x-a.x)*bx+(p.y-a.y)*by+(p.z-a.z)*bz)/bb)):0
      d=Math.min(d,Math.hypot(p.x-a.x-bx*t,p.y-a.y-by*t,p.z-a.z-bz*t)-r)
    }
    return d
  }
}

test('Dégagement • 44 implantations : cheveux, col et épaules pendant les gestes',()=>{
  const coupesVues=new Set()
  let poses=0,col=9,epaules=9,volumesMin=9,maillotDehors=-9
  const parCoupe={}
  const v=new pc.Vec3(),w=new pc.Vec3()
  for(const [team,club] of squads.entries())for(const away of [false,true]){
    const opponent=(team+1)%squads.length
    setSquads(away?opponent:team,away?team:opponent)
    for(const [slot,player] of club.players.entries()){
      const id=(away?[3,4,5,7]:[0,1,2,6])[slot],r=sample(id)
      const jersey=r.mesh(id===2||id===5?'Keeper':'Jersey')
      const g=hairGeometry(player,r.hair.getLocalPosition(),echelleTete(r.hair,id))
      const monture=new Monture(r.hair,g,r.get('Chest'),r.entity)
      const inverses=monture.inverses(),matrices=monture.os.map(()=>new pc.Mat4())
      coupesVues.add(player.hair)
      // Sommets du maillot proches du cou et des épaules, côté dos et dessus.
      const haut=[]
      for(let i=0;i<jersey.points.length/3;i++)if(jersey.points[3*i+1]>1.24&&jersey.points[3*i+2]<.05&&Math.abs(jersey.points[3*i])<.34)haut.push(i)
      const points=haut.map(()=>new pc.Vec3())
      const mesure=parCoupe[player.hair]??={col:9,epaules:9}
      const pose=k=>{
        // 0 à 59 : balayage historique de la tête. 60 à 119 : sprint, freinage,
        // demi-tour, buste penché. 120 à 179 : plongeon, chute et tête renversée.
        const t=k*Math.PI/30,s=k<60?0:k<120?1:2
        r.entity.setLocalEulerAngles(0,s===1?(k>=90?180:0):0,0)
        if(s===0){
          r.body.setLocalEulerAngles(0,0,0);r.entity.setLocalPosition(0,0,0)
          r.head.setLocalEulerAngles(15*Math.sin(t),68*Math.cos(t),8*Math.sin(2*t))
        }else if(s===1){
          const u=(k-60)/60,x=u<.5?14*u*u*2:7-14*(u-.5)**2*2
          r.entity.setLocalPosition(x,.04*Math.abs(Math.sin(t*3)),0)
          r.body.setLocalEulerAngles(5+24*Math.sin(Math.PI*u),9*Math.sin(t*3),8*Math.sin(t*1.5))
          r.head.setLocalEulerAngles(-12*Math.sin(Math.PI*u)+26*Math.max(0,Math.sin(t*2)),-27*Math.sin(t),-5*Math.sin(t*1.5))
        }else{
          const u=(k-120)/60,d=Math.sin(Math.PI*u)
          r.entity.setLocalPosition(7,-.5*d,1.5*d)
          r.body.setLocalEulerAngles(18*d,0,-78*d)
          r.head.setLocalEulerAngles(-18*d+20*Math.sin(t*2),30*Math.sin(t),12*d)
        }
      }
      const hw=new pc.Mat4(),bw=new pc.Mat4()
      for(let k=0;k<180;k++){
        pose(k)
        r.update(1/60,undefined,()=>{
          // Corps en pose finale : la simulation avance, puis on mesure.
          monture.avancer(1/60)
          for(const [i,n] of monture.os.entries())matrices[i].mul2(n.getWorldTransform(),inverses[i])
          // Repères lus dans la pose appliquée : `update` rend ensuite la phase de jeu, où Spine et Chest
          // n'ont plus de rotation (le buste tourne de 10° avec la tête depuis que les étages du corps sont actifs).
          hw.copy(r.hair.getWorldTransform());bw.copy(r.get('Chest').getWorldTransform())
        })
        for(const [j,i] of haut.entries())jersey.point(i,points[j])
        const top=Math.max(...jersey.loops.col.map(i=>jersey.point(i).y))
        const dehors=horsVolumes(g.volumes,hw,bw)
        const up=bw.getY().normalize()
        for(const q of points)maillotDehors=Math.max(maillotDehors,dehors(q))
        for(let i=0;i<g.sommets;i++){
          peau(g,matrices,i,w)
          volumesMin=Math.min(volumesMin,dehors(w))
          // Dégagement vertical au-dessus du col, buste droit seulement (comme la mesure d'origine).
          if(k<60){const c=w.y-top;col=Math.min(col,c);mesure.col=Math.min(mesure.col,c)}
          // Distance au maillot des épaules et du haut du dos : sommets des mèches basses seulement.
          if(w.clone().sub(bw.getTranslation()).dot(up)<.28){
            let d=9
            for(const q of points)d=Math.min(d,q.distance(w))
            epaules=Math.min(epaules,d);mesure.epaules=Math.min(mesure.epaules,d)
          }
        }
        poses++
      }
      monture.detruire()
    }
  }
  setSquads(0,1)
  console.log('Poses',poses,'; dégagement vertical minimal au-dessus du col',col.toFixed(4),'m ; distance minimale au maillot des épaules',epaules.toFixed(4),
    'm ; cheveux hors des volumes de collision à',volumesMin.toFixed(4),'m près ; maillot hors des volumes d’au plus',maillotDehors.toFixed(4),'m')
  console.table(parCoupe)
  assert.equal(coupesVues.size,12)
  assert.equal(poses,44*2*180)
  assert.ok(col>-.03,'pointes au-dessus du col, à 3 cm près')
  assert.ok(epaules>.025,'cheveux à plus de 25 mm du maillot des épaules et du col')
  assert.ok(volumesMin>.01,'cheveux hors des volumes du buste')
  assert.ok(maillotDehors<.02,'les volumes du buste couvrent le maillot')
})

test('Coût • simulation des huit coiffures les plus chargées sous 0,15 ms par image',()=>{
  const montures=[]
  for(let i=0;i<8;i++){
    const hair=new pc.GraphNode('P'+i+'_Hair'),p=premier(['tresses','locks','queue','vanilles'][i%4])
    montures.push(new Monture(hair,hairGeometry(p,pivot),null))
  }
  // Temps processeur du fil, comme scripts/bench-cloth.mjs : la charge de la machine ne compte pas.
  const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}
  const tour=n=>{
    const t0=cpu()
    for(let f=0;f<n;f++)for(const [i,m] of montures.entries()){
      m.hair.setLocalPosition(i+3*Math.sin(f*.05+i),1.7+.03*Math.sin(f*.4),2*Math.cos(f*.03))
      m.hair.setLocalEulerAngles(10*Math.sin(f*.11),40*Math.sin(f*.07+i),0)
      m.avancer(1/60)
    }
    return (cpu()-t0)/n
  }
  tour(600)
  const ms=Math.min(tour(1200),tour(1200),tour(1200))
  console.log('Huit coiffures à chaînes, 60 images par seconde :',ms.toFixed(4),'ms par image')
  // Machine de test trois fois plus lente que la référence de bench-cloth : marge large.
  assert.ok(ms<.15)
})

test('Voile du taper • fondu fin de la peau aux cheveux, sans coque d’encre',()=>{
  const p=premier('taper'),g=hairGeometry(p,pivot)
  const peau=lineaire(p.skin),lum=c=>.299*c[0]+.587*c[1]+.114*c[2]
  const ys=[],cs=[]
  for(let i=0;i<g.fibres.length/4;i++)if(g.fibres[4*i+3]===-2){ys.push(g.positions[3*i+1]);cs.push([0,1,2].map(k=>g.colors[4*i+k]))}
  assert.equal(ys.length,23*12)
  // Rang du bas (sous la lisière) : la couleur de la peau ; rang du haut : celle du crâne.
  const bas=cs.slice(0,23),haut=cs.slice(-23)
  for(const c of bas)assert.ok(Math.abs(lum(c)-lum(peau))<.02*lum(peau)+1e-4)
  for(const c of haut)assert.ok(lum(c)<.3*lum(peau))
  // Rangs serrés dans le fondu : 12 mm au plus entre deux rangs voisins à la nuque.
  const nuque=[];for(let j=0;j<12;j++)nuque.push(ys[23*j+11])
  for(let j=1;j<10;j++)assert.ok(nuque[j]-nuque[j-1]<.0125,'rang '+j)
})

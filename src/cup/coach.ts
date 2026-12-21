import * as pc from 'playcanvas'
import {Scenery,paint,type XYZ} from '../scenery.ts'
import {badge} from '../badges.ts'
import type {Club} from '../squads.ts'

const {sin,cos,PI}=Math
const black=0x151826,steel=0x455367,chrome=0xb6c8d0,ivory=0xfff3d5
const amber=0xffac22,glass=0x23415d,sky=0x577997
const axles=[-3.07,1.73],radius=.5
const rgb=(s:string)=>Number.parseInt(s.slice(1),16)

// Un maillage par essieu. La bande de roulement, le flanc, le cerclage
// de jante et les ajours tournent ensemble autour de l'axe Z.
function axle(){
  const g=new Scenery()
  for(const sign of [-1,1]){
    const point=(angle:number,r:number,z:number):XYZ=>[r*cos(angle),r*sin(angle),sign*z]
    for(let i=0;i<20;i++){
      const a=i*PI/10,b=a+sign*PI/10
      const band=(r:number,z:number,R:number,Z:number,c:number)=>{
        g.face(c,point(a,r,z),point(b,r,z),point(b,R,Z),point(a,R,Z))
      }
      band(radius,.91,radius,1.15,black)
      band(radius,1.15,.454,1.208,0x282739)
      band(.454,1.208,.306,1.208,black)
      band(.306,1.208,.272,1.223,chrome)
      band(.272,1.223,.225,1.197,steel)
      band(.225,1.197,.157,1.202,i%2?black:chrome)
      band(.157,1.202,.085,1.233,0x899ba9)
      g.face(chrome,point(a,.085,1.233),point(b,.085,1.233),[0,0,sign*1.233])
    }
  }
  return g
}

// La baie laisse passer les personnages jusqu'au plancher du véhicule.
// La marche basse est à 28 cm au bord du flanc, puis 21 cm par contremarche.
function entrance(g:Scenery){
  g.box(3.2,1.55,-1.185,1.4,2.5,.08,black)
  g.box(3.2,2.857,.01,1.4,.114,2.44,steel)
  g.box(3.2,2.786,.78,.79,.025,.13,ivory)
  g.box(3.2,.606,-.54,1.4,.608,1.26,0x282538)
  for(let i=0;i<3;i++){
    const y=.28+i*.21,z=1.26-i*.39
    g.box(3.2,y-.047,z-.195,1.4,.094,.39,steel)
    g.box(3.2,y-.016,z-.004,1.39,.032,.025,amber)
    g.box(3.2,y+.058,z-.377,1.4,.116,.025,0x25253a)
    for(let j=1;j<=4;j++)g.box(3.2,y-.002,z-.056*j,1.28,.009,.022,black)
  }
  for(const x of [2.57,3.83]){
    g.rod([x,.29,1.12],[x,1.52,1.12],.027,amber)
    g.rod([x,1.52,1.12],[x,1.91,.12],.027,amber)
    g.rod([x,.9,.12],[x,2.8,.12],.027,amber)
  }
}

function door(sign:number,color:number){
  const g=new Scenery()
  g.box(0,1.523,0,.696,2.56,.06,black)
  g.panel(0,1.609,.032,.586,2.218,glass)
  g.face(sky,[-.293,2.22,.034],[.293,1.86,.034],[.293,2.718,.034],[-.293,2.718,.034])
  g.face(0x7597a9,[-.293,2.21,.036],[-.293,2.32,.036],[.293,2.06,.036],[.293,1.85,.036])
  g.panel(0,1.47,.04,.69,.104,color)
  g.panel(0,.359,.038,.624,.105,steel)
  g.rod([-.228*sign,1.11,.07],[-.228*sign,1.64,.07],.024,chrome)
  return g
}

// Profils dessinés derrière la vitre. Les épaules et les cheveux ne
// dépassent ni les montants ni le bas de la fenêtre.
function passenger(g:Scenery,x:number,z:number,i:number){
  const y=2.208+sin(i*2.3)*.069,f=z+Math.sign(z)*.027
  const oval=(u:number,v:number,w:number,h:number,c=black)=>{
    const at=(t:number):XYZ=>[x+u+w*cos(t),v+h*sin(t),f]
    for(let k=0;k<12;k++)g.face(c,[x+u,v,f],at(k*PI/6),at((k+1)*PI/6))
  }
  g.panel(x-.33,1.898,f-Math.sign(z)*.004,.225,.372,0x1d293d)
  g.face(black,[x-.27,1.704,f],[x+.212,1.704,f],[x+.178,y-.246,f],[x-.268,y-.246,f])
  oval(-.055,y-.255,.226,.101)
  g.panel(x-.04,y-.15,f,.146,.175,black)
  oval(0,y,.146,.163)
  g.face(black,[x+.089,y-.05,f],[x+.179,y-.05,f],[x+.105,y+.046,f])
  if(i%3===0)oval(-.162,y+.124,.093,.091)
  oval(-.054,y+.082,.149,i%3===1?.142:.098)
}

// La peau des soutes contourne les roues. Le pavillon et les vitres filent
// jusqu'aux montants de la baie d'entrée, sans panneau derrière les marches.
function flanks(g:Scenery,base:number,trim:number,accent:number){
  for(const s of [-1,1]){
    const z=s*1.225
    const panel=(x:number,y:number,w:number,h:number,c:number,d=0)=>g.panel(x,y,z+s*d,w,h,c)
    for(const [a,b] of [[-4.81,-3.67],[-2.47,1.13],[2.33,2.5],[3.9,4.78]]){
      const x=(a+b)/2
      panel(x,.975,b-a,1.31,base)
      panel(x,.362,b-a,.084,black,.004)
      panel(x,.461,b-a,.062,trim,.005)
      if(b-a>.3)panel(x,.538,.15,.061,amber,.01)
    }
    for(const x of axles){
      const point=(i:number,r:number,d=0):XYZ=>[x+cos(PI*i/14)*r,radius+sin(PI*i/14)*r,z+d*s]
      const top=(i:number):XYZ=>[point(i,.60)[0],1.63,z]
      for(let i=0;i<14;i++){
        g.face(base,point(i+1,.6),point(i,.6),top(i),top(i+1))
        g.face(black,point(i+1,.53),point(i,.53),point(i,.60),point(i+1,.60))
        g.face(steel,point(i+1,.53),point(i,.53),point(i,.53,-.31),point(i+1,.53,-.31))
      }
      for(const dir of [-1,1])panel(x+dir*.565,.41,.07,.18,black)
      panel(x-.69,.636,.115,.05,amber,.009)
    }
    // L'éclair repris sur la découpe de la vitre arrière et le long du toit.
    for(const [off,width,c] of [[0,.44,trim],[.51,.11,accent]]){
      const f=z+.006*s
      g.face(c,[-4.69+off,.56,f],[-4.69+off+width,.56,f],[-3.77+off+width,1.625,f],[-3.77+off,1.625,f])
      g.face(c,[.62+off,1.165,f],[.62+off+width,1.165,f],[1.25+off+width,1.625,f],[1.25+off,1.625,f])
    }
    for(let i=0;i<6;i++)panel(-4.52,.95+i*.07,.42,.037,black,.008)
    panel(-1.155,1.619,7.31,.046,trim,.009)
    panel(-1.155,2.24,7.31,1.192,black)
    // Silhouettes des accompagnateurs derrière les vitres fumées. Les
    // reflets sont des pans obliques opaques pour éviter le tri du verre.
    for(let i=0;i<6;i++){
      const x=-4.175+i*1.2,f=z+.009*s
      panel(x,2.235,1.128,1.063,glass,.005)
      passenger(g,x-.018,z,i)
      g.face(sky,[x-.564,2.53,f],[x+.564,2.338,f],[x+.564,2.765,f],[x-.564,2.765,f])
      g.face(0x7192a7,[x-.32,2.443,f+s*.004],[x-.06,2.404,f+s*.004],[x+.275,2.765,f+s*.004],[x+.04,2.765,f+s*.004])
      panel(x-.555,2.22,.017,1.04,steel,.011)
    }
    panel(4.285,2.061,.77,1.457,black,.003)
    panel(4.28,2.08,.62,1.242,glass,.005)
    panel(4.28,2.59,.62,.202,sky,.009)
    panel(0,2.914,9.35,.15,base,-.002)
    panel(.02,2.935,9.20,.055,accent,.004)
    for(const x of [-4.52,-1.7,1.82,4.38])panel(x,2.935,.153,.081,amber,.009)
    if(s<0){
      panel(3.2,.968,1.4,1.296,base)
      panel(3.2,2.223,1.4,1.214,glass)
    }
  }
}

function cab(g:Scenery,base:number,trim:number){
  // Cassure du pare-brise panoramique, montant incliné et double balai.
  const front=(y:number,z:number,add=0):XYZ=>[5-.184*(y-1.13)+add,y,z]
  for(const [a,b,c] of [[1.13,1.27,black],[1.27,2.265,glass],[2.265,2.963,sky],[2.963,3.083,black]]){
    g.face(c,front(a,1.12),front(a,-1.12),front(b,-1.12),front(b,1.12))
  }
  // Silhouette du chauffeur, baie oblique et reflets de ciel.
  g.face(black,front(1.27,-.234,.008),front(1.27,-.926,.008),front(1.65,-.79,.008),front(1.65,-.35,.008))
  const head=(i:number)=>front(1.851+.218*sin(i*PI/8),-.567+.18*cos(i*PI/8),.012)
  for(let i=0;i<16;i++)g.face(black,front(1.851,-.567,.012),head(i),head(i+1))
  g.face(sky,front(1.9,1.12,.005),front(2.265,-1.12,.005),front(2.4,-1.12,.005),front(2.4,1.12,.005))
  for(const s of [-1,1]){
    g.face(base,[4.78,.32,s*1.225],[5,.33,s*1.146],[5,1.13,s*1.146],[4.78,1.13,s*1.225])
    g.face(base,[-4.81,.32,s*1.225],[-5,.385,s*1.147],[-5,2.99,s*1.147],[-4.81,2.99,s*1.225])
    g.face(black,[4.78,1.13,s*1.225],front(1.13,1.12*s),front(3.083,1.12*s),[4.59,3.083,s*1.225])
    g.face(black,[4.59,1.13,s*1.223],[4.78,1.13,s*1.223],[4.59,3.083,s*1.223])
    g.rod(front(1.235,s*.47,.02),front(1.58,s*.163,.02),.025,black)
    g.rod(front(1.46,s*.05,.046),front(1.68,s*.948,.046),.026,black)
    // Rétroviseurs sur potence.
    g.rod([4.42,2.81,s*1.2],[4.83,2.78,s*1.47],.044,black)
    g.rod([4.83,2.78,s*1.47],[4.92,2.45,s*1.47],.04,black)
    g.box(4.92,2.32,s*1.47,.137,.44,.188,base)
    g.box(4.846,2.32,s*1.47,.021,.356,.167,chrome)
    g.box(4.93,2.21,s*1.561,.126,.05,.016,amber)
    g.box(4.966,.79,s*.864,.09,.283,.544,black)
    g.box(5.015,.839,s*.847,.013,.092,.432,ivory)
    g.box(5.017,.725,s*1.006,.012,.077,.161,amber)
    g.box(-4.967,.78,s*1.015,.085,.672,.177,0xf32a37)
    g.box(-5.006,.816,s*1.014,.013,.109,.174,amber)
  }
  g.box(4.879,.73,0,.242,.8,2.292,base)
  g.box(4.972,.424,0,.095,.174,2.32,black)
  g.box(4.995,1.041,0,.029,.063,2.21,trim)
  g.box(5,.744,0,.034,.39,1.13,black)
  for(let i=0;i<4;i++)g.box(5.02,.626+i*.074,0,.013,.028,1.082,steel)
  g.box(5.03,.447,0,.03,.146,.534,amber)
  g.box(-4.89,1.69,0,.22,2.61,2.295,base)
  g.box(-4.995,2.22,0,.042,1.04,2.112,glass)
}

// Une seule planche pour les flancs et la girouette. Réutiliser l'écusson
// du menu sans ajouter un fichier ou une requête réseau pour chaque club.
function lettering(app:pc.Application,root:pc.Entity,team:Club){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=256
  const c=canvas.getContext('2d')!
  c.fillStyle='#0e2030'
  c.fillRect(0,0,768,256)
  c.fillStyle=team.primary
  c.fillRect(0,0,768,172)
  c.fillStyle='#0c2235d6'
  c.fill(new Path2D('M0 0h768l-56 172H0Z'))
  c.fillStyle=team.secondary
  c.fill(new Path2D('M716 172 772 0h18l-56 172Z'))
  c.fillStyle=team.accent
  c.fillRect(176,125,91,6)
  c.fillRect(594,125,87,6)
  c.textBaseline='middle'
  c.textAlign='center'
  c.fillStyle='#fff8dc'
  c.font='italic bold 88px "Barlow Condensed",sans-serif'
  c.fillText(team.name.toUpperCase(),427,68,512)
  c.font='bold 42px "Barlow Condensed",sans-serif'
  c.fillText(team.city.toUpperCase(),431,128,298)
  c.fillStyle='#ffce55'
  c.font='bold 63px "Barlow Condensed",sans-serif'
  c.fillText('★   '+team.short.toUpperCase()+'   ★',384,216,688)
  const tex=new pc.Texture(app.graphicsDevice,{width:768,height:256,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true})
  tex.setSource(canvas)
  const shield=new Image()
  shield.onload=()=>{
    c.drawImage(shield,11,13,145,145)
    tex.upload()
  }
  shield.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(badge(team).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '))
  const mat=new pc.StandardMaterial()
  mat.diffuseMap=mat.emissiveMap=tex
  mat.emissive.set(.45,.45,.45)
  mat.diffuse.set(.64,.64,.64)
  mat.update()
  const g=new Scenery()
  g.panel(-.67,1.064,1.242,3.4,.77,ivory)
  g.at(0,0,0,PI,()=>g.panel(.67,1.064,1.242,3.4,.77,ivory))
  g.face(ivory,[4.742,2.624,1],[4.742,2.624,-1],[4.69,2.901,-1],[4.69,2.901,1])
  const uv=[0,.662,1,.662,1,0,0,0]
  g.build(app,root,'Écusson et destination',mat,false,[...uv,...uv,0,1,1,1,1,.689,0,.689])
  root.once('destroy',()=>{shield.onload=null;mat.destroy();tex.destroy()})
}

// Un rectangle aux bords diffus avec quatre taches plus denses sous les
// pneumatiques. Le tout reste solidaire du véhicule pendant le freinage.
function shadow(app:pc.Application,root:pc.Entity){
  const xyz:number[]=[],colors:number[]=[],indices:number[]=[]
  function mark(x:number,z:number,w:number,d:number,opacity:number){
    const n=xyz.length/3
    for(const row of [-2,-1,1,2])for(const col of [-2,-1,1,2]){
      const u=col/2,v=row/2
      xyz.push(x+w*(u+Math.sign(u)*.68),.013,z+d*(v+Math.sign(v)*.6))
      colors.push(255,255,255,Math.abs(row)+Math.abs(col)===2?opacity:0)
    }
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const k=n+i*4+j
      indices.push(k,k+4,k+1,k+1,k+4,k+5)
    }
  }
  mark(0,0,3.52,1.09,143)
  for(const x of axles)for(const z of [-1.08,1.08])mark(x,z,.31,.17,125)
  const mat=new pc.StandardMaterial()
  mat.useLighting=false;mat.diffuse.fromString('#23152b')
  mat.opacityVertexColor=true;mat.opacityVertexColorChannel='a'
  mat.blendType=pc.BLEND_NORMAL;mat.depthWrite=false;mat.update()
  const mesh=new pc.Mesh(app.graphicsDevice)
  mesh.setPositions(xyz);mesh.setColors32(new Uint8Array(colors));mesh.setIndices(indices);mesh.update()
  const node=new pc.Entity('Ombre du car')
  root.addChild(node)
  node.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat)],castShadows:false,receiveShadows:false})
  root.once('destroy',()=>mat.destroy())
}

export function createCoach(app:pc.Application,parent:pc.Entity,team:Club){
  const root=new pc.Entity('Autocar · '+team.name)
  parent.addChild(root)
  const g=new Scenery(),mat=paint()
  const base=rgb(team.primary),trim=rgb(team.secondary),accent=rgb(team.accent)
  // Caisses de part et d'autre de l'escalier, passage des roues en retrait.
  for(const [start,end] of [[-4.81,2.5],[3.9,4.78]]){
    const x=(start+end)/2,w=end-start
    g.box(x,.772,0,w,.914,1.8,black)
    g.box(x,1.443,0,w,.712,2.42,base)
    const top=end>4?4.58:end
    g.box((start+top)/2,2.32,0,top-start,1.05,2.42,black)
  }
  for(const x of [2.48,3.92])g.box(x,1.561,0,.044,2.486,2.448,black)
  g.box(-.12,2.927,0,9.35,.166,2.41,base)
  g.box(-.12,3.058,0,9.484,.11,2.436,base)
  g.box(-.12,3.128,0,9.33,.093,2.288,ivory)
  g.box(-.65,3.248,0,3.61,.15,1.7,chrome)
  for(let i=0;i<10;i++)g.box(-2.22+.153*i,3.326,0,.085,.012,1.456,steel)
  flanks(g,base,trim,accent)
  cab(g,base,trim)
  entrance(g)
  g.build(app,root,'Carrosserie',mat)
  const wheels=axles.map(x=>{
    const e=axle().build(app,root,'Essieu',mat,false)
    e.setLocalPosition(x,radius,0)
    return e
  })
  const doors=[-1,1].map(sign=>door(sign,trim).build(app,root,'Battant',mat,false))
  lettering(app,root,team)
  shadow(app,root)
  root.once('destroy',()=>mat.destroy())

  function pose(distance:number,open:number){
    const u=Math.min(1,Math.max(open,0))
    // Les battants sortent de leur joint avant de coulisser le long du car.
    const z=1.265+.09*Math.min(1,u*6),gap=.35+.714*Math.max(0,(6*u-1)/5)
    doors[0].setLocalPosition(3.2-gap,0,z)
    doors[1].setLocalPosition(3.2+gap,0,z)
    for(const e of wheels)e.setLocalEulerAngles(0,0,-distance/radius*180/PI)
  }
  pose(0,0)
  return {root,pose,destroy:()=>root.destroy()}
}

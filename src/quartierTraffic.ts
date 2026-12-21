import * as pc from 'playcanvas'
import {localPerson} from './extras.ts'
import {Scenery,type XYZ} from './scenery.ts'
import {terraceDog} from './terraceDog.ts'
import {locateTraffic,routesFor,type Route} from './traffic.ts'

const {PI,cos,sin}=Math
const iron=0x252536,chrome=0xc6cdcc,rubber=0x211e26,seat=0x3e2c33,amber=0xffb524
type Moves=((time:number,age:number,pulse:number)=>void)[]

// Une roue complète tourne autour de son axe. Le garde-boue est solidaire
// de la fourche, et non des rayons. Le rayon est celui de locateTraffic.
function wheel(){
  const g=new Scenery(),n=16
  const rim=(i:number,r:number,z:number):XYZ=>[r*cos(2*PI*i/n),r*sin(2*PI*i/n),z]
  for(let i=0;i<n;i++){
    g.face(rubber,rim(i,.34,-.047),rim(i+1,.34,-.047),rim(i+1,.34,.047),rim(i,.34,.047))
    for(const s of [-1,1]){
      const z=s*.047,a=s<0?i:i+1,b=a-s
      g.face(iron,rim(a,.34,z),rim(a,.269,z),rim(b,.269,z),rim(b,.34,z))
      g.face(chrome,rim(a,.269,z),rim(a,.242,z),rim(b,.242,z),rim(b,.269,z))
    }
    if(!(i%2))g.rod([0,0,0],rim(i,.26,0),.018,i?chrome:amber,.011,3)
  }
  g.oval(0,0,0,.094,.094,.089,chrome,6)
  return g
}

function taxi(color:number,rack:boolean){
  const g=new Scenery()
  // Cadre, selle biplace, réservoir et ailettes du moteur.
  g.rod([-.63,.34,0],[.23,.48,0],.055,iron)
  g.rod([-.63,.34,0],[-.41,.79,0],.038,chrome)
  g.rod([-.38,.81,0],[.43,.9,0],.057,iron)
  g.box(-.32,.782,0,.84,.114,.246,color)
  g.box(-.347,.841,0,.85,.081,.256,seat)
  g.box(-.754,.771,0,.087,.071,.15,0xff4922)
  g.box(-.773,.679,0,.027,.11,.197,amber)
  g.oval(.194,.851,0,.297,.166,.178,color,9)
  g.oval(.059,.489,0,.208,.176,.131,iron)
  for(let i=0;i<4;i++)g.box(.122,.532+i*.045,0,.202,.021,.269,chrome)
  g.rod([.075,.398,.13],[-.753,.5,.141],.047,chrome,.067)
  g.rod([.163,.421,-.244],[.163,.421,.244],.026,rubber)
  g.rod([.405,.878,0],[.451,1.255,0],.034,iron)
  g.rod([.4,1.255,-.317],[.4,1.255,.317],.027,rubber)
  g.oval(.53,1.003,0,.145,.121,.143,iron)
  g.oval(.61,1.007,0,.102,.108,.107,0xffedbe)
  for(const s of [-1,1]){
    const z=s*.09
    g.rod([.63,.34,z],[.408,.987,z],.034,chrome)
    g.rod([.438,1.249,s*.176],[.524,1.473,s*.337],.012,iron)
    g.oval(.523,1.476,s*.337,.046,.052,.078,chrome,5)
    g.oval(.57,.941,s*.175,.05,.042,.038,amber,5)
    g.rod([.095,.841,s*.165],[.281,.908,s*.15],.014,0xffe38c)
  }
  for(let i=0;i<6;i++){
    const at=(j:number,z:number):XYZ=>[.63+.38*cos(.66+.294*j),.34+.38*sin(.66+.294*j),z]
    g.face(color,at(i,-.082),at(i+1,-.082),at(i+1,.082),at(i,.082))
  }
  // Une cagette de fruits sanglée au porte-bagages du second conducteur.
  if(rack){
    g.box(-.696,1.002,0,.431,.234,.472,0xb67a40)
    for(let k=0;k<3;k++)g.box(-.696,.923+k*.078,0,.46,.041,.49,0xf5bc60)
    for(const s of [-1,1])g.box(-.696+s*.145,1.005,0,.032,.268,.5,0x286243)
    for(let i=0;i<6;i++)g.oval(-.826+(i%3)*.13,1.135,i<3?.081:-.081,.088,.093,.088,i%2?0xe39628:0x7b9d37,5)
  }
  return g
}

// L'ombre de contact reste au sol pendant le trot, même sur les appareils
// où la cascade des ombres dynamiques s'arrête avant la chaussée.
function contact(app:pc.Application,root:pc.Entity){
  const mat=new pc.StandardMaterial(),mesh=new pc.Mesh(app.graphicsDevice)
  mat.useLighting=false
  mat.diffuse.fromString('#32172b')
  mat.opacityVertexColor=true;mat.opacityVertexColorChannel='a'
  mat.blendType=pc.BLEND_NORMAL;mat.depthWrite=false
  mat.update()
  const xyz=[0,0,0],colors=[255,255,255,156],indices:number[]=[]
  for(let i=0;i<16;i++){
    xyz.push(cos(i*PI/8),0,sin(i*PI/8))
    colors.push(255,255,255,0)
    indices.push(0,1+(i+1)%16,i+1)
  }
  mesh.setPositions(xyz);mesh.setColors32(new Uint8Array(colors));mesh.setIndices(indices);mesh.update()
  root.once('destroy',()=>mat.destroy())
  return (length:number,width:number)=>{
    const e=new pc.Entity('Ombre sur la piste')
    root.addChild(e)
    e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat)],castShadows:false,receiveShadows:false})
    e.setLocalScale(length,1,width)
    return e
  }
}

export function streetDog(app:pc.Application,root:pc.Entity,solid:pc.StandardMaterial,route:Route,moves:Moves,shadow=contact(app,root)){
  const dog=terraceDog(app,root,solid,route,moves)
  const shade=shadow(.628,.249)
  moves.push(()=>{
    shade.setLocalPosition(dog.getLocalPosition().x,route.y+.008,route.path)
  })
}

export function quartierTraffic(app:pc.Application,root:pc.Entity,solid:pc.StandardMaterial,moves:Moves,small=true){
  const shadow=contact(app,root)
  for(const route of routesFor('quartier',small)){
    if(route.kind==='dog'&&'promenade' in route){
      // Même piste, même allure, quatre passages décalés sur les 320 mètres.
      // L'écart reste donc de 80 m même au retour hors champ.
      const coats=[route.color,0x614234,0xe5ae70,0x9f4529]
      for(const [i,color] of coats.entries()){
        const trip:Route={...route,color,delay:route.delay+i*route.period/coats.length,
          label:i?route.label+' '+(i+1):route.label}
        streetDog(app,root,solid,trip,moves,shadow)
      }
    }else if(route.kind==='moto'){
      const face=route.reverse?-1:1
      const pilot=localPerson(root,{role:'rider',x:0,y:0,z:route.path,yaw:face*PI/2})
      const bike=taxi(route.color,route.reverse).build(app,root,route.label,solid)
      bike.setLocalEulerAngles(0,route.reverse?180:0,0)
      const wheels=[-1,1].map(side=>{
        const node=wheel().build(app,bike,'Roue',solid,false)
        node.setLocalPosition(side*.63,.34,0)
        return node
      })
      const shade=shadow(1.078,.384)
      moves.push(t=>{
        const p=locateTraffic(route,t)
        bike.setLocalPosition(p.x,p.y,p.z)
        shade.setLocalPosition(p.x,p.y+.008,p.z)
        // Le bassin du figurant assis recule de 31 cm dans son repère.
        pilot.x=p.x+face*.122;pilot.y=p.y+.855
        for(const wheel of wheels)wheel.setLocalEulerAngles(0,0,p.wheel*face*180/PI)
      })
    }
  }
}

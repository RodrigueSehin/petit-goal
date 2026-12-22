import {routes,locateTraffic,streetClock} from './traffic.ts'
import * as pc from 'playcanvas'
import type { Match } from './match.ts'
import type { Stadium } from './stadiums.ts'
import { Scenery, paint, shopSign, type XYZ } from './scenery.ts'
import { facade, palm as makePalm, pine, vendor, cloth as washing, transport } from './stadiumDetails.ts'

import {Foliage} from './stadiumFoliage.ts'
import {localPerson} from './extras.ts'
import {terraceDog} from './terraceDog.ts'
import {terraceMarket} from './terraceMarket.ts'
import {limitX,endLine} from './perimeter.ts'
import {buildAway} from './awayGrounds.ts'
import {buildHall} from './hallGround.ts'
import {isStreetPitch} from './stadiums.ts'
import {buildQuartier} from './quartier.ts'
import {quartierTraffic,streetDog} from './quartierTraffic.ts'
import {placeLayers} from './stadiumLayers.ts'

const {sin,cos,PI}=Math
const cream=0xffedc8,iron=0x26344a,amber=0xffbc44,brick=0xb75447
const cycle=(t:number)=>t-Math.floor(t)
const breezeShader=`
  float windPhase = pgBreeze*1.92 + 1.26*dPositionW.x + .38*dPositionW.z;
  float sway = .064*sin(windPhase)+.022*cos(windPhase*2.47+pgBreeze);
  gl_Position += matrix_viewProjection * vec4(sway,.26*sway,cos(windPhase)*.11,0.);
`
type Movement=(time:number,goalAge:number,pulse:number,match?:Match)=>void

// À la sélection, seul le lieu demandé construit ses maillages.
export function buildTown(app:pc.Application,venue:Stadium,small:boolean){
  const id=venue.id,root=new pc.Entity(venue.name)
  app.root.addChild(root)
  const solid=paint(),glow=paint(true),flutter=paint()
  flutter.shaderChunksVersion='2.25'
  const shaders=flutter.getShaderChunks(pc.SHADERLANGUAGE_GLSL)
  shaders.set('litUserDeclarationVS','uniform float pgBreeze;')
  shaders.set('litUserMainEndVS',breezeShader)
  flutter.update()
  const breeze=app.graphicsDevice.scope.resolve('pgBreeze')
  const g=new Scenery(),lit=new Scenery(),wind=new Scenery(),leaves=new Foliage()
  const moves:Movement[]=[]
  const X=small?18:21,Z=small?10:12
  const fx:pc.Entity[]=[]
  const shared:string[]=[]
  function cloth(a:Scenery,b:Scenery,x:number,y:number,z:number,w:number,index:number){
    shared.push('Fil de linge')
    washing(a,b,x,y,z,w,index)
  }
  function palm(x:number,z:number,h:number){
    makePalm(g,leaves,x,z,h,id)
  }
  // Palmier léger : un tronc fin et sept palmes planes, pour tenir le budget de géométrie.
    const slim=(x:number,z:number,h:number)=>{
      const top=x+.25*sin(x)
      g.rod([x,0,z],[top,h,z],.14,0x7a5a3a,.07,5)
      for(let k=0;k<7;k++){
        const a=k*2.4+x,dx=cos(a),dz=sin(a)
        wind.face(k%2?0x3f7a3a:0x2f6a34,[top,h,z],[top+dx*.7-dz*.3,h+.3,z+dz*.7+dx*.3],[top+dx*1.9,h-.6,z+dz*1.9],[top+dx*.7+dz*.3,h+.3,z+dz*.7-dx*.3])
      }
    }
  let seed=927+id.charCodeAt(2)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function motion(model:Scenery,name:string,step:(node:pc.Entity,t:number,age:number,pulse:number,m?:Match)=>void,optional=false,material=solid){
    const node=model.build(app,root,name,material,false)
    if(optional)fx.push(node)
    moves.push((t,age,p,m)=>{if(node.enabled)step(node,t,age,p,m)})
    return node
  }
  function sign(x:number,y:number,z:number,w:number,text:string,bg:string){
    shopSign(app,root,x,y,z,w,text,bg)
  }
  function house(x:number,y:number,z:number,w:number,floors:number,j:number,turn=0){
    const draw=()=>facade(g,lit,id,j,w,floors)
    g.at(x,y,z,turn,()=>lit.at(x,y,z,turn,draw))
  }
  function row(positions:number[],z:number,w:number,levels:number){
    positions.forEach((x,i)=>house(x,0,z-random()*.64,w,levels+i%2,i))
  }
  function portals(y:number,z:number,w:number,lamp:boolean){
    shared.push("Lampadaire","Lampadaire")
    for(const sign of [-1,1]){
      const x=w*sign
      g.rod([x,0,z],[x,y,z],.095,iron,.063)
      g.rod([x,y,z],[x,y+.22,z+.58],.061,iron)
      if(lamp){
        g.box(x,y+.24,z+.53,.73,.12,.46,iron)
        lit.box(x,y+.13,z+.53,.62,.15,.36,0xffcc7a)
      }
    }
  }
  function fence(z:number,h:number,w:number,material:number){
    shared.push("Grillage")
    for(let x=-w;x<=w;x+=.5){
      if((x+w)%3===0)g.box(x,h/2,z,.08,h,.08,material)
      const end=Math.min(w,x+h),span=end-x
      if(span>0){
        g.rod([x,0,z],[end,span,z],.013,material,.013,3)
        g.rod([x,h,z],[end,h-span,z],.013,material,.013,3)
      }
    }
    g.box(0,h,z,w*2,.06,.06,material)
    g.box(0,.125,z,w*2,.22,.08,material)
  }
  function water(z:number,col:number){
    const depth=id==='kribi'?51:26
    g.box(0,.006,z-depth/2,114,.049,depth,col)
    if(id==='kribi'){
      for(let k=0;k<5;k++){
        const shade=[0x1289a0,0x08718d,0x076686,0x115379,0x194f73][k]
        g.box(0,.031,z-6.5*k-3.25,112,.006,6.5,shade)
      }
    }
    const ripples=new Scenery()
    for(let j=0;j<140;j++){
      const x=(random()-.5)*68,w=random()**2*3+.31,u=z-.85-random()*12
      ripples.box(x,.048,u,w,.02,.056,j%3?0x81cdd4:0xf9e3c2)
    }
    motion(ripples,'Reflets',(e,t)=>e.setLocalPosition(.63*sin(t*.72),.008*cos(1.26*t),.49*sin(t*.94)))
  }
  function stop(){
    shared.push("Chaussée")
    g.box(0,.02,-18,68,.08,3.71,0x484150)
    for(let x=-34;x<35;x+=4)g.box(x,.08,-17.67,1.93,.03,.074,cream)
    g.box(0,.133,-16.1,68,.24,.16,0x978676)
  }
  function stall(x:number,z:number,color:number){
    shared.push("Auvent de marché")
    vendor(g,x,z,color)
    localPerson(root,{role:'vendor',x,y:0,z:z-.34,yaw:0})
  }
  // Feuillage en grappes irrégulières, reliées par un réseau de branches.
  function grove(x:number,y:number,z:number,height:number,radius:number){
    g.rod([x,y,z],[x,y+height*.85,z],.163,0x694631,.078)
    for(let n=0;n<6;n++){
      const angle=2.4*n+x
      const reach=n?radius*(.46+.33*random()):0
      const u=x+reach*cos(angle),v=z+reach*sin(angle)
      const top=y+height-radius*(n?.41+.36*random():.12)
      g.rod([x,y+height*.49,z],[u,top,v],.074,0x67432d,.031,4)
      const size=radius*(.53+.29*random())
      if(!isStreetPitch(id)&&(n===0||n===3))wind.oval(u,top,v,size*.72,size*.61,size*.72,0x294f22,5)
      leaves.bush(u,top,v,size*1.11)
    }
  }
  // Voiries latérales, profondeurs et décrochements propres à chaque îlot.
  for(const side of [-1,1]){
    const wing=(x:number,z:number,w:number,n:number,level:number,step:number,angle:number)=>{
      for(let i=0;i<n;i++)house((x+step*i)*side,0,z+w*i,w-.17,level+i%2,i+4,-side*angle)
    }
    switch(id){
      case 'douala':wing(26,-11,7,4,1,.74,1.71);break
      case 'paris':wing(32,-8,9,3,4,0,PI/2);break
      case 'rio':wing(26,-9,5.8,4,2,1.5,1.83);break
      case 'naples':wing(24,-13,6,5,3,.21,1.60);break
      case 'buenos':wing(28,-9,8.8,3,1,2.4,1.81);break
      case 'london':wing(31,-7,8,3,4,-.65,1.49);break
      case 'tokyo':wing(34,-15,6,6,5,1.12,1.76);break
    }
  }
  if(id==='biyem'){
    stall(1.94,-16.86,0x21968b)
  }
  if(id==='chezln'){
    // La terrasse de l'atelier donne sur le terrain. Au-delà, les toits
    // suivent la pente jusqu'à la crête, de l'autre côté du vallon.
    shopSign(app,root,0,4.1,-18.5,7.35,'CHEZ DJESS','#074d51',true)
    terraceMarket(app,root,g,lit)
    for(const s of [-1,1]){
      grove(s*3.05,.28,-17.65,s<0?2.63:2.39,.89)
      grove(s*12.72,.14,-17.83,3.88,1.26)
      grove(s*17.31,.14,-18.29,3.72,1.12)
    }
    for(const side of [-1,1]){
      palm(side*8.7,-17.7,side<0?8.3:6.7)
      grove(side*18,0,-17.9,6.55,2.76)
      grove(side*23.6,0,-20,5.6,2.47)
      for(let j=0;j<3;j++){
        house(side*(12.2+6.45*j),0,-22-j*.65,6.12,1+(j+(side>0?1:0))%2,3+j,-side*.13)
        house(side*(X+12),0,8-j*8,7.4,1+j%2,j,-side*PI/2)
      }
      for(const x of [2.4,4.5])localPerson(root,{role:'wall',x:x*side,y:5.56,z:-18.75,yaw:0})
    }
    for(let n=-3;n<=3;n++)house(n*7.7,0,34+cos(n),7.3,1+(n+3)%3,n+3,PI)
    for(const x of [-16,-4,11,23])palm(x,31,6.4+.9*cos(x))
  }
  if(id==='douala'){
    stop()
    for(let j=0;j<12;j++){
      const x=j*5.54-30.5,w=4.53+.95*random(),stories=[2,3,2,2,1,4,2,3,1,3,2,3][j]
      const h=stories*2.45,z=-31-random()*5
      g.box(x,h*.5,z,w,h,5,[0xb57352,0xb7856e,0xb06139,0xe59f55][j%4])
      g.box(x,h,z,w+.13,.28,5.1,0x85524a)
      for(let n=0;n<stories;n++){
        const y=n*2.45
        for(const s of [-1,1]){
          g.panel(x+s*w*.24,y+1.37,z+2.53,1.53,1.33,0xecd4ad)
          g.panel(x+s*w*.24,y+1.37,z+2.55,1.33,1.12,0x473941)
          g.panel(x+s*w*.24,y+1.37,z+2.57,.083,1.19,0xe4a978)
        }
        if(n>0&&(n+j)%2){
          g.box(x,y+.29,z+2.93,w-.47,.14,1.01,cream)
          g.panel(x,y+1.08,z+3.43,w-.47,.099,0x4d3628)
          for(let k=-5;k<=5;k++)g.panel(x+k*(w-.65)*.1,y+.67,z+3.44,.054,.78,0x4d3628)
        }
      }
      if(j%3!==1)grove(x-1.4,0,z+5.14,4.52+random()*3.63,1.53+random())
    }
    row([-27,-20,-13,1,8,15,22,29],-21,6.83,1)
    // Petite tour de maquis ouverte vers la rue, coiffée d'une enseigne en tôle. Les fresques restent fictives.
    g.box(-6,2.09,-23,6.5,4.26,4.24,0xffdf93)
    g.box(-6,3.21,-21,2.09,6.51,1.2,0xf0b655)
    g.panel(-6,5.38,-20.37,.94,1.02,iron)
    g.box(-6,6.62,-21,1.7,.2,1.35,0x924232)
    g.box(-6,7.5,-21,2.3,1.5,.14,0xf77f00);g.box(-6,7.5,-20.92,2.05,.2,.05,0x009e60);g.box(-6,7.05,-20.92,2.05,.13,.05,cream)
    for(const s of [-1,1])g.rod([-6+s*.9,6.7,-21],[-6+s*.9,7.4,-21],.07,iron)
    for(let i=-1;i<=1;i++)g.panel(-6+1.87*i,1.33,-20.29,1.16,i?1.71:2.67,0x724139)
    // Comptoir sous une avancée en toile. La tranche des étagères reçoit
    // la lumière des ampoules sans éclaircir le renfoncement de la boutique.
    g.box(3.47,1.39,-20.62,8.68,2.79,.22,0x173632)
    g.box(3.47,.54,-19.92,8.68,1.08,.46,0x14745e)
    g.box(3.47,1.11,-19.88,8.95,.14,.67,0x864128)
    g.box(3.47,1.21,-19.88,8.99,.06,.69,0xe39e51)
    for(const x of [-.73,1.47,5.45,7.68]){
      g.box(x,1.53,-20,.17,3.07,.86,0x653722)
      g.box(x,1.96,-19.55,.13,1.59,.08,0x137266)
      lit.oval(x,2.46,-19.44,.074,.1,.079,0xffd06b,6)
    }
    for(let i=0;i<13;i++){
      const x=-.22+.61*i
      g.face(i%2?amber:cream,[x-.23,.31,-19.67],[x+.23,.31,-19.67],[x,.89,-19.67])
    }
    for(const y of [1.34,1.92,2.46])g.box(3.47,y,-20.28,8.38,.068,.44,0xb06938)
    for(let i=0;i<19;i++){
      const x=-.32+i*.42
      for(let j=0;j<2;j++){
        if((i+3*j)%7===1)continue
        const y=1.38+j*.58,h=.21+.08*cos(i*2.9+j),tint=[0x597439,0x99551f,0x167363,0xbb6126][(j+i)%4]
        g.rod([x,y,-20.21],[x,y+h,-20.21],.087,tint,.085,5)
        g.rod([x,y+h,-20.21],[x,y+h+.13,-20.21],.085,tint,.038,5)
        g.panel(x,y+.12,-20.12,.127,.097,(i+j)%2?0xfabc49:cream)
      }
    }
    for(let j=0;j<16;j++){
      const u=-1.02+j*.563,v=u+.563,shade=j%2?0xf4d682:0x13836d
      g.face(shade,[u,2.74,-19.08],[v,2.74,-19.08],[v,3.18,-20.96],[u,3.18,-20.96])
      g.panel((u+v)/2,2.64,-19.08,.563,.21,shade)
    }
    g.box(3.48,3.4,-19.14,6.33,1.26,.115,0x622919)
    sign(3.48,3.4,-19.028,6.19,'SICOGI   •   MAQUIS','#962514')
    for(const [x,y,z,w,j] of [[10.59,4.15,-19.7,7.3,2],[-16,3.81,-20.2,8,1]]){
      cloth(g,wind,x,y,z,w,j)
      for(const s of [-1,1])g.rod([x+s*w/2,0,z],[x+s*w/2,y+.11,z],.067,0x65392c,.048)
    }
    palm(-11.7,-20,6.8);palm(11.76,-20,7.73)
  }
  if(id==='dschang'){
    water(-20.2,0x499eae)
    // Profil continu à partir de la rive. Les arbres de l'autre côté du lac
    // prennent leur hauteur au pied dans le même champ que les collines.
    const hillPoint=(x:number,t:number):XYZ=>{
      const z=-31.8-19.2*t
      const height=5.75+1.89*sin(x*.19+t)+1.01*cos(x*.33-1.7*t)+1.38*sin(.11*x)
      return [x,height*(.5-.5*cos(PI*t)),z]
    }
    for(let k=0;k<6;k++)for(let j=-23;j<23;j++){
      const x=j*1.9,t=k/6,next=(k+1)/6
      g.face([0x29533a,0x365d38,0x476434,0x536e41,0x46644c,0x3b6156][k],
        hillPoint(x,t),hillPoint(x+1.9,t),hillPoint(x+1.9,next),hillPoint(x,next))
    }
    for(let j=0;j<35;j++){
      const [x,y,z]=hillPoint(1.79*(j-17)+random(),.17+.69*random())
      leaves.bush(x,y-.16,z,1.1+random()*1.2,3)
    }
    // Silhouette de basilique sur l'autre rive : colonnade, fronton, grand dôme
    // et flèche. Les volumes restent fictifs et simples.
    const stone=0xf1ead6,shade=0xd9d2bf
    g.box(6,.4,-33,15,.8,6.4,shade)
    g.box(6,3.4,-33,10,5.2,4.6,stone)
    for(let k=0;k<9;k++){
      const x=1.6+k*1.1
      g.rod([x,.8,-30.55],[x,5.6,-30.55],.2,cream,.17,6)
    }
    g.box(6,5.8,-30.5,10.4,.35,.9,shade)
    g.face(stone,[.9,6,-30.5],[11.1,6,-30.5],[6,7.5,-30.6])
    g.rod([6,6,-33],[6,7.9,-33],3.4,0xe9e0c8,3.1,14)
    g.oval(6,8.4,-33,3.3,3.1,3.3,0xf6efe0,14)
    g.rod([6,11.3,-33],[6,12.3,-33],.42,0xe9e0c8,.3,8)
    g.rod([6,12.3,-33],[6,13.9,-33],.16,cream,.03,6)
    g.box(6,13.7,-33,.08,.9,.08,0xe0b53a);g.box(6,13.9,-33,.5,.08,.08,0xe0b53a)
    for(const x of [-.4,12.4])g.rod([x,.8,-33],[x,4.2,-33],.5,stone,.42,8)
    // La lisière laisse tout le front des auvents libre, y compris en plongée.
    for(const [i,x] of [-26,-23,-20,-17,-15.6,-1,12.6,14.2,17,21,24,26].entries()){
      const z=-19.93+1.46*random()
      slim(x,z,4.2+random()*3+(i%2)*.4)
      leaves.bush(x,.09,z,.77+random()*.61)
    }
    for(let j=0;j<35;j++){
      const x=-22+1.3*j,z=-20.11+.18*cos(j*.77)
      g.oval(x,.024,z,.79+random()*.52,.23+random()*.27,.71,0x665541,5)
      leaves.bush(x,.21,z,.7+random()*.61,3)
    }
    for(const s of [-1,1])for(let i=-3;i<3;i++)slim(s*(26+random()),i*5,4+random()*3.5)
    for(let i=0;i<3;i++)stall(-11.6+3.54*i,-18.7,[0x23836a,brick,amber][i])
    for(const x of [-14.23,-2.1]){
      g.box(x,.41,-18.38,1.18,.81,.88,0x7b442c)
      for(let k=0;k<5;k++)g.box(x,.12+.15*k,-17.91,1.26,.11,.06,0xcf894b)
      for(let k=-2;k<=2;k++)g.oval(x+.22*k,.91,-18.36,.136,.153,.22,k%2?0xf5b340:0xd84828,6)
      for(const s of [-1,1])leaves.bush(x+s*.67,0,-18.85,.69)
    }
    for(const x of [-11.6,-8.06,-4.52]){
      for(let k=0;k<3;k++){
        const u=x-1.14+.39*k
        g.rod([u,2.65,-18.6],[u,2.23-.1*k,-18.36],.022,0x643827)
        g.oval(u,2.18-.1*k,-18.36,.146,.154,.17,[0xb6381a,0x8aa025,0xf5c43b][k],5)
      }
    }
    sign(-8.2,2.43,-17.79,3.9,'MARCHÉ DU LAC','#96371e')
    const mist=new Scenery()
    for(let i=0;i<12;i++)mist.oval(-26+4*i,.39+.21*random(),-27-random(),2.65,.059,.3,0x89b4ae,6)
    motion(mist,'Brume du lac',(e,t)=>e.setLocalPosition(3.2*sin(.14*t),.22*sin(.58*t),0),true)
    // Annonceur et son micro près du marché.
    localPerson(root,{role:'vendor',x:3.78,y:.22,z:-16.1,yaw:0})
    g.box(3.78,.092,-16.1,1.45,.25,.94,0x785438)
    g.rod([3.63,.23,-15.78],[3.63,1.68,-15.78],.022,iron)
    g.oval(3.68,1.68,-15.78,.08,.07,.07,iron)
  }
  if(id==='kribi'){
    water(-16,0x116689)
    // Une rangée de maisons coloniales aux vérandas pastel remplace les roches.
    // L'écume du ressac longe le sable devant elles.
    const falls=new Scenery()
    const walls=[0xf2d9a0,0xc9e3d6,0xf4b8a3,0xe9e2c7,0xb8d4e8]
    for(let i=0;i<5;i++){
      const x=.1+i*3.5,w=3.3,h=2.9+.35*(i%2),zc=-25.6,front=zc+1.6
      g.box(x,h/2,zc,w,h,3.2,walls[i])
      g.box(x,h*.5,front+.55,w-.2,.16,1.1,0xe7d4a3)
      for(const u of [-1,-.33,.33,1])g.rod([x+u*(w/2-.15),0,front+1],[x+u*(w/2-.15),h-.15,front+1],.09,cream,.07,5)
      g.box(x,h*.5+.55,front+1.02,w-.2,.07,.07,cream)
      g.box(x,h-.1,front+1.02,w-.1,.16,.12,cream)
      for(const s2 of [-1,1]){
        g.panel(x+s2*w*.27,1.2,front+.03,.78,1.25,0x3b5a41)
        g.panel(x+s2*w*.27,2.15,front+.03,.62,.5,0x3b5a41)
      }
      g.panel(x,1.05,front+.03,.9,2.1,0x7a4a2f)
      const hr=h+1.25,zf=front+1.2,zb=zc-1.9
      g.face(0xb8553a,[x-w/2-.15,h,zf],[x+w/2+.15,h,zf],[x+w/2+.15,hr,zc],[x-w/2-.15,hr,zc])
      g.face(0x9c4430,[x-w/2-.15,hr,zc],[x+w/2+.15,hr,zc],[x+w/2+.15,h,zb],[x-w/2-.15,h,zb])
    }
    for(let k=0;k<9;k++){
      const x=-1.6+k*2.1+.4*sin(k),z=-22.5-.3*cos(k)
      palm(x,z,4.6+random()*2.6)
      leaves.bush(x-.6,.07,z,.6,3)
      if(k%2===0)g.oval(x+.5,.12,z+.4,.2+random()*.1,.12,.15,0x7a5a33,6)
    }
    for(let j=0;j<22;j++){
      const x=-2.2+.78*j,u=.3+random()*.3
      falls.oval(x,.12,-21.7,u,.025,.2+random()*.12,j%3?0xf5fcf2:0xc2ece4,5)
    }
    motion(falls,'Ressac de Bassam',(e,t)=>e.setLocalPosition(.3*sin(.9*t),.02+.03*cycle(1.71*t),.9*sin(1.3*t)),false,glow)
    g.rod([-14,0,-27],[-14,6.4,-27],1.03,cream,.58,10)
    g.oval(-14,.02,-27,2.63,.92,2.37,0x5e5549)
    for(let k=0;k<3;k++){
      const y=1.23+k*1.62,r=1.048-.07*y
      g.rod([-14,y,-27],[-14,y+.54,-27],r,brick,r-.031,10)
    }
    g.box(-14,6.42,-27,1.7,.42,1.75,brick);lit.box(-14,7.04,-27,.81,1,1,amber)
    g.rod([-14,7.51,-27],[-14,8.13,-27],1.21,brick,.03)
    // Le cône de vue vers la lanterne reste libre. Le ressac suit
    // les roches et se décompose en courts rubans autour de leur base.
    for(const x of [-23.5,-20.1,-18.9,13.7,17.8,22,24.1]){
      const z=-15.19-.21*cos(x)
      palm(x,z,4.52+random()*2.71)
      leaves.bush(x-1,.07,z,.67,3)
    }
    for(let k=0;k<6;k++){
      const x=-3+k*3.4,z=-22.9-.3*cos(k*.67),y=.3+random()*.3
      g.oval(x,y*.45,z,.8,y*1.1,.7,0xd9bd8d,7)
    }
    for(let k=0;k<76;k++){
      const x=-3.67+random()*16.44,z=-21.6+random()*1.27
      const r=.11+random()*.41
      g.oval(x,.088+random()*.12,z,r,.043+random()*.14,r*.68,k%2?0xf8fce3:0xb7e5d7,5)
    }
    for(const s of [-1,1]){
      for(let j=-2;j<3;j++)palm(s*(25+random()*2),j*6,5.81+random()*2)
      const boat=new Scenery()
      boat.oval(0,0,0,2.21,.35,.55,s<0?0xe45b35:0x13968e,8)
      boat.box(0,.22,0,3.44,.16,.57,amber)
      for(const k of [-1,1])boat.rod([k*1.45,.13,0],[k*2.52,.48,0],.24,0x914438,.06)
      boat.rod([-.95,.5,.01],[1.34,-.06,.76],.052,0x664f30)
      motion(boat,'Pirogue',(e,t)=>{
        e.setLocalPosition(s*6.93+1.21*sin(.57*t+s),.21+.09*sin(2*t),-17.74)
        e.setLocalEulerAngles(0,s*12,4*cos(t*1.63))
      })
    }
    stall(-15,-15.57,0xb94a36)
    const smoke=new Scenery()
    for(let i=0;i<7;i++)smoke.oval(sin(i)*.19,i*.34,0,.08+.024*i,.16,.14,0xe3d9be)
    motion(smoke,'Braise',(e,t)=>e.setLocalPosition(-13.43+.17*sin(t),1.28+cycle(t)*.36,-15.44),true)
  }
  if(id==='paris'){
    stop();row([-28,-20,-12,-4,4,12,20,28],-23,7.91,3)
    // La rame de 27,42 m se déplace jusqu’à ±56 m. Le tablier la porte
    // entièrement aux deux extrémités, y compris dans les vues de coin.
    for(let j=-7;j<=7;j++){
      const x=j*10-3
      g.box(x,2,-19,.85,4.46,1.75,0x456363)
      g.box(x,.33,-19,1.64,.66,2.39,0x9a9381)
      g.box(x,4.22,-19,2.29,.44,2.71,0x789189)
      for(const s of [-1,1])g.rod([x,2.54,-18.58],[x+s*2.49,4.38,-18.58],.18,0x3c6560,.25,5)
      for(let k=0;k<10;k++){
        const u=x+k
        if(k%2===0)g.box(u,4.51,-17.09,.13,.17,.14,0xb4c5a4)
        g.rod([u,4.55,-17.14],[u+.51,5.19,-17.14],.073,0x235353)
        g.rod([u+.51,5.19,-17.14],[u+1,4.55,-17.14],.073,0x235353)
      }
    }
    g.box(2,4.83,-19,360,.82,3.53,0x47796f)
    g.box(2,5.23,-19,360,.11,3.95,0x8ba699)
    for(const s of [-1,1])g.box(2,5.35,-18.98+s*.81,360,.13,.11,iron)
    sign(-3,3.64,-18.04,2.09,'DUPLEIX','#17345c')
    portals(3.89,-15.82,12,true)
    for(const s of [-1,1]){
      const y=small?2.63:3.96
      g.box(s*(X+1.98),y*.5,0,.127,y,.13,iron)
      g.box(s*(X+1.95),y,0,.12,1.18,1.78,cream)
      g.box(s*(X+1.86),y,0,.07,.72,1,brick)
      g.box(s*(X+1.78),y,0,.07,.62,.9,cream)
      for(let i=0;i<16;i++){
        const rim=(a:number):XYZ=>[s*(X+1.48)+.277*cos(PI*a/8),y-.32,.277*sin(PI*a/8)]
        g.rod(rim(i),rim(i+1),.039,brick)
      }
    }
  }
  if(id==='rio'){
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      const x=-27+i*5.54+(j%2)*1.52
      if(x>11&&j)continue
      const y=j*2.26+.22*(i%3),z=-21-5.37*j
      g.box(x,(y-1)/2,z-1.96,5.5,y+1,4.03,0xa77c61)
      house(x,y,z,5.27,1+(i+j)%2,i+2*j)
    }
    water(-29.68,0x3991ad)
    for(let i=0;i<4;i++)g.oval(23+i*2,.13,-35,4.56,2.63+2.33*cos(i),3,0x4b7861)
    for(const x of [-18,-5,8,21])g.box(x,3.06,-16.74,.151,6.13,.16,0x694a45)
    for(let i=-18;i<20;i+=13){
      for(const y of [5.95,5.75,5.56])g.cable([i,y,-16.74],[i+13,y,-16.74],1.27,iron)
      cloth(g,wind,i+6.5,3.73,-16.74,13,i+27)
    }
    for(let i=0;i<3;i++){
      const kite=new Scenery()
      kite.face(i===0?amber:0xf14c4e,[0,-.95,0],[.7,.13,0],[0,.81,0],[-.7,.13,0])
      kite.face(cream,[0,-.77,.01],[.42,.13,.01],[0,.62,.01],[-.42,.13,.01])
      for(let j=0;j<12;j++)kite.panel(sin(j*.7)*.2,-.96-j*.12,0,.067,.161,j%2?amber:iron)
      motion(kite,'Cerf-volant',(e,t)=>{
        e.setLocalPosition(-2+i*8+1.85*cos(.81*t+i),7.12+1.52*sin(t*.9+i),-16.43)
        e.setLocalEulerAngles(0,0,21*cos(t+i))
      })
    }
    for(let k=0;k<24;k++){
      const p=(j:number,z:number):XYZ=>{
        const u=j/24
        return [82*(u-.5),1.43*u*u*(3-2*u),z]
      }
      g.face(0x73574e,p(k,-17.97),p(k+1,-17.97),p(k+1,-20.07),p(k,-20.07))
      g.face(0xbb896b,p(k,-17.97),p(k+1,-17.97),[(k+1)*82/24-41,0,-17.97],[k*82/24-41,0,-17.97])
    }
    palm(20.77,-20.65,5.71)
  }
  if(id==='naples'){
    const balconies=new Map<number,number>()
    for(let j=0;j<10;j++){
      const x=-27+j*6,z=-19.38-random()*.64
      house(x,0,z,5.81,3+j%2,j)
      balconies.set(x,z+.84)
    }
    for(const x of [-18,-6,6,18]){
      // Les extrémités reposent sur des potences de garde-corps.
      // La corde du haut est au niveau supérieur, loin des visages.
      for(const y of [6.98,4.10]){
        const r=3+5.81*.24
        cloth(g,wind,x,y,-18.31,2*r,x+(y>6?22:31))
        for(const s of [-1,1]){
          const u=x+r*s,v=balconies.get(x+3*s)!
          g.rod([u,y,v],[u,y,-18.31],.041,iron)
          g.rod([u,y-.52,v],[u,y,-18.31],.03,iron)
          g.box(u,y,-18.31,.11,.12,.12,0xc2a672)
        }
      }
      const neighbor=localPerson(root,{role:'passer',x:x+1.55,y:3.36,z:balconies.get(x+3)!-.37,yaw:0})
      moves.push(t=>{
        neighbor.x=x+1.55+.12*sin(t*.87+x)
        neighbor.yaw=.38*sin(t*.9+x)
      })
    }
    g.box(-2,1.02,-18.25,1.27,2.04,.54,cream)
    g.rod([-2,2,-18.25],[-2,2.57,-18.25],1.01,brick,.08,4)
    g.panel(-2,1.53,-17.96,.81,.82,0x39698a)
    lit.panel(-2,1.53,-17.95,.28,.52,amber)
    for(let i=-2;i<=2;i++)lit.box(-2+i*.18,1.065,-17.92,.102,.22,.11,0xffce78)
    for(const u of [2.86,5.14])g.rod([u,2.42,-17.85],[u,2.42,-19.98],.048,iron)
    sign(4,2.42,-17.8,3.28,'VICOLO  AZZURRO','#1569af')
  }
  if(id==='buenos'||id==='london'){
    const london=id==='london'
    stop()
    row([-29,-21,-13,-5,3,11,19,27],london?-24:-22,7.8,london?5:1)
    if(london){
      g.box(0,.084,-Z-.12,2*X,.16,.12,iron)
      for(const s of [-1,1]){
        for(const half of [-1,1])g.at(s*(X+2.21),0,.5*half*(Z+3.1),-s*PI/2,()=>fence(0,3.71,(Z-3.1)*.5,iron))
        // Au premier plan, conserver la plinthe sans masquer la caméra basse.
        g.box(s*X/2,.029,Z+.81,X,.058,.12,iron)
        g.box(s*(X+2.21),1.21,0,.078,2.42,.12,iron)
      }
      for(let i=0;i<4;i++){
        const x=i*5.89-8.87
        g.box(x,1.45,-22.9,5.85,2.9,2.18,0x995239)
        const storefront=[0x294257,0x702e2b,0x0e5442,0x8b4928][i]
        g.box(x,1.13,-21.76,5.53,2.26,.26,storefront)
        g.panel(x,1.11,-21.61,5.16,2.02,[0x295d6e,0x59433f,0x395542,0x52453a][i])
        const door=x+(i%2?1.89:-1.86)
        g.box(door,1.04,-21.55,1.04,2.09,.18,0x27363f)
        g.panel(door,1.4,-21.451,.79,1.11,0x547685)
        g.box(door+.36,.91,-21.395,.051,.38,.082,cream)
        if(i===0){
          for(let j=0;j<4;j++){
            const u=x-1.17+j*.89
            g.box(u,1.16,-21.49,.084,2.13,.17,cream)
            for(let k=0;k<3;k++){
              g.box(u+.43,.31+.56*k,-21.42,.86,.081,.25,0x51362a)
              for(let d=0;d<3;d++)g.panel(u+.19+.23*d,.52+.56*k,-21.32,.167,.29,[amber,brick,0x409775,cream][(d+k+j)%4])
            }
          }
        }else if(i===1){
          // Deux fauteuils devant les glaces et un cylindre rayé de barbier.
          for(const u of [x-1.37,x+.24]){
            g.panel(u,1.43,-21.56,1.17,1.26,0xede1bb)
            g.panel(u,1.43,-21.53,1.02,1.09,0x89b4be)
            g.box(u,.48,-21.16,.77,.21,.76,iron)
            g.box(u,.79,-20.92,.74,.63,.13,0x742923)
            g.rod([u,.01,-21.15],[u,.49,-21.15],.105,0xbebdb8)
            g.box(u,1.13,-20.92,.41,.22,.13,iron)
          }
          const u=x+2.61
          g.box(u,1.28,-21.37,.17,.97,.52,iron)
          g.rod([u,.63,-21.08],[u,1.98,-21.08],.179,cream,.179,9)
          for(let k=0;k<5;k++){
            const y=.65+k*.261
            g.face(k%2?0xb91e30:0x254687,[u-.16,y,-20.895],[u+.16,y+.15,-20.895],[u+.16,y+.26,-20.895],[u-.16,y+.11,-20.895])
          }
          for(const y of [.63,1.98])lit.oval(u,y,-21.08,.204,.128,.199,0xffefc4,8)
        }else if(i===2){
          for(let j=0;j<3;j++){
            const u=x-.71+j*1.18
            g.panel(u,1.24,-21.53,1.012,1.66,0x3e6e50)
            g.panel(u,1.21,-21.52,.93,1.52,0xe9aa62)
            g.box(u,1.12,-21.48,.071,2.09,.089,storefront)
            g.box(u,.48,-21.26,1.07,.32,.56,0x864832)
            leaves.bush(u,.58,-21.24,.57)
          }
        }else{
          for(let j=0;j<3;j++){
            const u=x-1.81+j*1.11
            g.box(u,.46,-21.17,1.04,.9,.73,0x8a4a25)
            for(let k=0;k<4;k++)g.panel(u,.16+.21*k,-20.795,1.08,.127,0xc98a47)
            for(let k=0;k<7;k++){
              const v=u+.135*(k-3)
              g.oval(v,1+.18*cos(k*.31),-21.13,.112,.144,.21,[0xeab33a,0x75a847,0xcd572c][j],5)
              g.oval(v,.95,-20.91,.107,.144,.141,[0xf2c651,0x629939,0xbf3724][j],5)
            }
          }
        }
        if(i!==1)for(let k=0;k<12;k++){
          const u=x-2.71+.45*k,c=k%2?storefront:cream
          const z=i===2?-20.61:-20.84
          g.face(c,[u,2.06,z],[u+.45,2.06,z],[u+.45,2.33,-21.64],[u,2.33,-21.64])
          g.panel(u+.225,1.991,z,.45,.14,c)
        }
        sign(x,2.67,-21.52,5.73,['PECKHAM','AFRO  CUTS','LITTLE  LAGOS','PLANTAIN'][i],['#1d384e','#a1392d','#086b55','#bf6f32'][i])
      }
      // L'averse suit désormais le même horaire de match qu'ailleurs.
      portals(4.15,-16.07,14,true)
    }else{
      for(const x of [-24,-18,-9.41,-2.12,6.7,15.26,22.79]){
        const z=-20.84+.16*sin(x)
        leaves.bush(x,.11,z,1.15+random()*.41)
        leaves.bush(x+.78,.1,z+.11,.51+random()*.69,3)
        g.rod([x,0,z],[x,.75,z],.108,0x805038,.061)
      }
      for(const x of [-10,8])localPerson(root,{role:'wall',x,y:1.1,z:-15.88,yaw:0})
      for(let j=0;j<7;j++){
        const x=-21+j*7,h=j%2?1.1:.8
        g.box(x,h*.5,-16,6.97,h,.16,0xa95139)
        for(let k=0;k<5;k++){
          g.panel(x,k*.198+.06,-15.91,6.84,.013,0xffcd94)
          for(let b=0;b<12;b++)g.panel(x-3.2+b*.566+.24*(k%2),k*.198+.16,-15.906,.023,.19,0xffcd94)
        }
      }
      for(const s of [-1,1]){
        const x=1.26+s*2.26
        g.box(x,1.73,-16,.12,3.46,.12,iron)
        g.box(x,1.56,-16,.155,.26,.155,cream)
      }
      g.box(1.26,3.05,-15.912,5.65,1.15,.096,0x482639)
      sign(1.26,3.05,-15.81,5.54,'VILLA  FIORITO','#7b1e38')
      const papers=new Scenery()
      for(let j=0;j<183;j++)papers.panel(random()*42-21,random()*2,random()*2,.104,.159,j%2?cream:0xe08d69)
      motion(papers,'Papelitos',(e,t,a)=>{
        const fly=Math.min(1,a/2.54)
        e.setLocalPosition(sin(t*5),12*fly*(1-fly)-fly*2,-14)
        e.setLocalScale(1,fly>=1?0.001:1,1)
      },true)
    }
  }
  if(id==='tokyo'){
    // Les voies traversent la perspective en contrebas de l’autre toit.
    for(let i=0;i<16;i++){
      const x=-36+i*4.91
      house(x,-4,-31-random()*3,4.7,4+Math.floor(random()*6),i)
      lit.box(x+1.18,6+i%5,-29.6,.105,8,.13,i%2?0xf64e9b:0x14ecf4)
    }
    g.box(0,.24,-Z-3.81,49,.57,.45,iron)
    g.box(0,.16,-23,360,.31,2.18,0x304368)
    for(const s of [-1,1])g.box(0,.34,-23.1+s*.81,360,.089,.115,0x506493)

    for(const s of [-1,1]){
      g.at(s*(X+6.96),0,0,-s*PI/2,()=>fence(0,4.72,Z+.5,0x276677))
      lit.box(s*(X+6.96),4.72,0,.085,.08,2*Z+1,0x38c9d9)
      lit.box(s*X*.5,4.72,-Z-3.77,X,.075,.08,0xf95fbc)
    }
    for(const s of [-1,1]){
      const x=.82+2.23*s,z=-Z-3.68
      g.box(x,2.36,z,.142,4.72,.19,0x242e49)
      g.box(x,.66,z,.33,.22,.42,0x5e6487)
      lit.panel(x,1.53,z+.105,.063,1.36,s===1?0xfa6dbc:0x2be3df)
    }
    g.box(.82,3.08,-Z-3.606,5.42,1.13,.113,0x282c46)
    lit.box(.82,3.64,-Z-3.59,5.42,.049,.062,0x54d6e7)
    sign(.82,3.08,-Z-3.52,5.28,'池袋     •     NIGHT  03','#1e3464')
  }
  // Contrechamp des caméras basses. La caméra de match culmine à z ≈ 29.
  // Les constructions de la rive sud commencent derrière cette limite.
  if(id==='biyem'){
    for(const [x,z,w,h] of [[-22,33,9,4.72],[-12,35,8,6.14],[6,36,9,4.1],[16,32,7,5.45],[24,34,7,3.28]]){
      g.at(x,0,z,PI,()=>{
        g.box(0,h/2,-2.3,w,h,4.6,h>5?0xce6a41:0xd59964)
        for(let k=0;k<2;k++){
          const sign=k?1:-1
          g.face(0x974333,[0,h+1.17,.73],[sign*(w/2+.37),h,.73],[sign*(w/2+.37),h,-5.1],[0,h+1.17,-5.1])
          g.box(sign*(w/2-.25),h*.5,.61,.17,h,.19,cream)
          g.panel(sign*w*.29,1.57,.062,1.66,1.32,0x3c514c)
          for(let n=0;n<6;n++)g.panel(sign*w*.29,.96+n*.228,.074,1.67,.057,0x995831)
          if(h>4.6)g.panel(sign*w*.29,3.94,.078,1.66,1.09,0x2d5149)
        }
        g.face(0xcc8e55,[-w/2,h,.01],[w/2,h,.01],[0,h+1.17,.01])
        g.panel(0,1.22,.06,1.41,2.44,0x563728)
        g.box(0,2.64,.36,w,.12,1.13,0x147161)
      })
    }
    for(const x of [-24,-16,-9,-6,1,12,21])grove(x,0,31+random()*2,4.6+random()*3.77,2.4+random())
    for(let i=0;i<4;i++){
      const x=-24+i*12
      g.rod([x,0,31],[x,5.73,31],.092,0x6b402e)
      if(i)g.cable([x-12,5.59,31],[x,5.59,31],1.09,iron)
    }
  }
  if(id==='douala'){
    for(let i=0;i<7;i++)house(-22.2+i*7.41,0,33+.57*sin(i),7.25,1,i+3,PI)
    for(const x of [-16,-3,12,22])palm(x,31.65,5.6+random()*2)
  }
  if(id==='dschang'){
    for(let k=0;k<7;k++){
      const x=k*9-27
      for(let m=0;m<6;m++){
        const u=x+m*1.5
        const ridge=(a:number):XYZ=>[a,3.36+1.39*cos(a*.22)+.41*sin(.63*a),46]
        g.face(0x335539,[u,0,34],[u+1.5,0,34],ridge(u+1.5),ridge(u))
      }
      for(const s of [-1,1])slim(x+s*(1.45+random()),31.18+random()*4,3.6+random()*3.4)
    }
    for(let k=0;k<6;k++){
      const x=-20+k*8
      g.rod([x,0,30],[x,1.1,30],.12,0x795335,.076)
      if(k)for(const y of [.42,.84])g.rod([x-8,y,30],[x,y,30],.063,0x956b44,.054)
    }
  }
  if(id==='kribi'){
    g.box(0,.005,40.8,84,.035,41,0x116585)
    for(let k=0;k<56;k++){
      const x=random()*57-28,z=21+random()*15
      g.face(k%3?0x469ba9:0xd2e4d3,[x,.029,z],[x+1.03,.029,z],[x+1.66,.029,z+.06],[x-.11,.029,z+.06])
    }
    for(const [x,z] of [[-16,32],[13,37],[22,29]]){
      g.oval(x,.25,z,1.72,.29,.69,0xae5131,7)
      g.rod([x,.27,z],[x,3.45,z],.046,0x503839)
      g.face(cream,[x,.62,z],[x,3.43,z],[x-1.49,.62,z])
      g.face(0xe99743,[x+.1,.67,z],[x+.1,2.76,z],[x+1.14,.67,z])
    }
  }
  if(id==='paris'){
    for(let i=0;i<6;i++)house(-24+i*9.6,0,35.8,9.45,2+i%2,i+4,PI)
    for(const x of [-19,-9,1,12,20]){
      g.rod([x,0,31],[x,4.9,31],.134,0x284944,.068)
      g.rod([x,4.91,31],[x,5.64,31],.35,0x294c44,.011)
      lit.oval(x,4.83,31,.29,.41,.29,0xffd997,6)
    }
  }
  if(id==='rio'){
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const x=-23+i*6.23+j*1.42,h=1.41*j+.21*(i%4),z=31+5*j+1.32*cos(i)
      if(x>7&&x<16)continue
      g.box(x,h*.5,z+1.21,5.98,h,3.09,0x915539)
      house(x,h,z,5.94,1+(j+i)%2,i+3*j,PI)
    }
    palm(13.45,31.4,6.7)
  }
  if(id==='naples')for(let k=0;k<8;k++)house(-21+k*6.18,0,32.5+1.81*cos(k*.7),6.06,2+k%2,7+k,PI)
  if(id==='buenos'){
    for(let k=0;k<5;k++)house(-20+k*9.53,0,32.86+random()*3,8.22,1,4+k,PI)
    for(const x of [-24,-14,-5,4,13,22])grove(x,0,31.68,3.51+random()*2.11,1.42)
  }
  if(id==='london'){
    for(let k=0;k<7;k++)house(-23+k*7.7,0,34.37,7.57,2+k%3,k+3,PI)
    for(let k=0;k<7;k++){
      const x=-22+k*7.4
      g.box(x,1.42,30.5,7.27,2.84,1.28,k%2?0x8e4937:0xad633b)
      g.box(x,2.85,30.5,7.28,.21,1.51,0x283846)
      g.box(x,1.24,29.84,6.27,2.34,.18,0x32606a)
      for(let n=-3;n<=3;n++)g.box(x+n,.98,29.74,.091,1.96,.18,iron)
      lit.box(x,2.28,29.72,6.11,.066,.12,0xffcc6a)
    }
  }
  if(id==='tokyo'){
    for(let k=0;k<10;k++)house(-25+k*5.73,-4,34.79+random()*4,5.5,4+(k*3)%7,k+2,PI)
    for(const s of [-1,1]){
      lit.box(s*X/2,2.8,30.1,X,.067,.06,0x3adbde)
      for(let k=0;k<5;k++)g.box(s*k*X*.25,1.4,30.1,.1,2.8,.1,iron)
      lit.box(s*(X+3.48),4.72,-Z-3.77,6.96,.074,.074,0xf95fbc)
      lit.box(s*(X+6.96),4.72,-Z-2.12,.074,.074,3.32,0x38c9d9)
      g.box(s*(X+6.96),2.36,-Z-3.77,.14,4.72,.14,iron)
    }
  }
  // Une chaussée en contrechamp. Le rail conserve son propre tablier.
  if(id==='quartier'){
    quartierTraffic(app,root,solid,moves,small)
  }else{
    const quay=id==='kribi'
    g.box(0,.03,22,360,.17,10.9,quay?0x966844:0x514b51)
    g.box(0,.083,quay?22:26,360,.18,quay?7.9:3.8,quay?0xc69b68:0xb29b85)
    for(let i=-11;i<=11;i++){
      if(quay)g.box(i*4,.174,22,.04,.002,7.8,0x684736)
      else g.box(i*4,.117,21.5,1.9,.004,.079,cream)
    }
  }
  if(id!=='quartier')for(const route of routes[id]){
    const {kind,color,speed}=route
    const rail=kind==='rail',big=rail||kind==='bus'||kind==='double'
    if(kind==='walk'){
      const actor=localPerson(root,{role:'passer',x:0,y:route.y,z:route.path,yaw:PI/2,speed,color})
      moves.push(t=>{
        const p=locateTraffic(route,t)
        actor.x=p.x;actor.yaw=p.turn
      })
      continue
    }
    if(kind==='plane'){
      const jet=new Scenery()
      jet.oval(0,0,0,1.38,.11,.14,color)
      jet.rod([-.3,0,-1.13],[.15,0,0],.13,cream)
      jet.rod([-.3,0,1.13],[.15,0,0],.13,cream)
      jet.face(0xfa4971,[-1.1,0,0],[-.72,0,0],[-1.22,.48,0])
      motion(jet,'Avion',(e,t)=>e.setLocalPosition(locateTraffic(route,t).x,route.y,route.path),false,glow)
      continue
    }
    if(kind==='dog'){
      if('promenade' in route&&id!=='chezln'){streetDog(app,root,solid,route,moves);continue}
      if(id==='chezln'){
        terraceDog(app,root,solid,route,moves)
        continue
      }
      const dog=new Scenery()
      dog.oval(0,.41,0,.46,.19,.16,color)
      dog.oval(.36,.6,0,.21,.174,.15,color)
      dog.rod([-.37,.39,0],[-.79,.68,0],.064,color,id==='london'?.133:.034)
      for(const s of [-1,1])dog.rod([.28,.72,s*.086],[.24,.91,s*.103],.07,iron,.01)
      const body=motion(dog,id==='london'?'Renard':'Chien',(e,t)=>{
        const p=locateTraffic(route,t)
        e.setLocalPosition(p.x,p.y+.042*Math.abs(sin(t*8)),p.z)
        e.setLocalEulerAngles(0,route.reverse?180:0,4*sin(t*8))
      })
      for(const phase of [-1,1]){
        const legs=new Scenery()
        for(const s of [-1,1])legs.rod([s*.28,0,s*phase*.085],[s*.28,-.33,s*phase*.085],.053,color)
        const node=legs.build(app,body,'Pattes',solid,false)
        moves.push(t=>{node.setLocalPosition(0,.36,0);node.setLocalEulerAngles(0,0,phase*23*sin(t*10))})
      }
      continue
    }
    const pilot=localPerson(root,{role:big?'driver':'rider',x:0,y:0,z:route.path,yaw:PI/2,cycle:kind==='cycle'})
    const body=motion(transport(kind,color),kind,(node,t)=>{
      const {x,y,z}=locateTraffic(route,t)
      node.setLocalPosition(x,y,z)
      pilot.x=x+(route.reverse?-1:1)*(rail?12.95:big?2.59:-.18)
      node.setLocalEulerAngles(0,route.reverse?180:0,0);pilot.yaw=route.reverse?-PI/2:PI/2;pilot.z=z+(big?(route.reverse?-.39:.39):0);pilot.y=y+(big?1.19:.92)
      if(pilot.cycle)pilot.crank=x*1.53
    })
    // Rayons et repères du moyeu rigides sur les essieux, sans animer la carrosserie.
    for(let axle=rail?-1:0;axle<=(rail?1:0);axle++)for(const s of [-1,1]){
      const rim=new Scenery(),r=big?.46:.34
      for(const face of [-1,1]){
        const z=big?(face>0?1.14:-.96):face*.025
        rim.box(0,0,z,big?.398:.615,.032,.02,0xd5dfdc)
        rim.box(0,0,z,.032,big?.398:.615,.019,0x95adb9)
        rim.box(r*.37,0,z,.055,.044,.026,amber)
      }
      const node=rim.build(app,body,'Moyeu',solid,false)
      node.setLocalPosition(axle*9.21+s*(rail?2.79:big?2.077:.63),r,0)
      moves.push(t=>node.setLocalEulerAngles(0,0,locateTraffic(route,t).wheel*(route.reverse?-1:1)*180/PI))
    }
  }
  const block={g,wind,lit,root,random,motion,house,grove,palm,cloth,sign,edge:limitX(id,X),Z}
  const custom=id==='rose'||id==='dakar'||id==='abidjan'||id==='atlas'
  const details=id==='quartier'?buildQuartier(block):id==='salle'?buildHall(block):custom?buildAway(id,block)
    :placeLayers({g,wind,lit,id,X,Z,random,motion})
  if(isStreetPitch(id)||['biyem','douala','buenos','dschang','kribi'].includes(id)){
    const dust=new Scenery()
    const col=id==='douala'?0x87babc:id==='kribi'?0xf5db95:0xd19b66
    for(let i=0;i<14;i++)dust.oval((random()-.5)*.74,random()*.14,(random()-.5)*.51,.027,.021,.041,col,4)
    let last=-3,x=0,z=0
    motion(dust,'Poussière',(e,t,_a,_p,m)=>{
      const runner=m?.players[m.active]
      if(runner&&t-last>.185&&Math.hypot(runner.vx,runner.vz)>5.52){
        last=t;x=runner.x-runner.vx*.066;z=runner.z-runner.vz*.066
      }
      const u=Math.min(1,(t-last)/.24)
      e.setLocalPosition(x,.032+.16*u,z);e.setLocalScale(1+u,1-u*.68,1+u)
      e.render!.enabled=u<1
    },true)
  }
  if(!custom&&id!=='quartier')for(const mesh of [g,wind,lit,leaves.geometry])mesh.recess(X,Z,limitX(id,X))
  endLine(g,id,X,Z)
  g.illuminate(details.probes,venue.light)
  wind.illuminate(details.probes,venue.light)
  leaves.build(app,root,flutter)
  if(g.size)g.build(app,root,'Quartier',solid)
  if(wind.size)wind.build(app,root,'Brise',flutter,false)
  if(lit.size)lit.build(app,root,'Enseignes',glow,false)

  let previous=0,cost=0,frames=0,reduced=false
  let kickoff=0,game:Match|undefined
  return {
    root,details,shared,
    update(time:number,age:number,pulse:number,m?:Match){
      const dt=time-previous
      previous=time
      if(dt>0&&dt<.1&&m&&m.phase==='play'&&!reduced){
        cost+=dt
        if(++frames===150){
          if(cost/frames>1/42){
            for(const node of fx)node.enabled=false
            reduced=true
          }
          cost=0;frames=0
        }
      }
      // La première moto arrive à la même seconde quel que soit le temps passé au menu.
      if(isStreetPitch(id)&&m&&m!==game){game=m;kickoff=time}
      const street=m?time-kickoff:time
      const t=reduced?Math.floor(street*24)/24:street
      if(m)streetClock.set(m,t)
      breeze.setValue(t)
      if(id==='tokyo'){
        const k=.94+.06*sin(6*t)+.045*sin(2.43*t)
        glow.emissive.set(k,k,k);glow.update()
      }
      for(const move of moves)move(t,age,pulse,m)
    },
    destroy(){root.destroy();solid.destroy();glow.destroy();flutter.destroy()}
  }
}

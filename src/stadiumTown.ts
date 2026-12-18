import * as pc from 'playcanvas'
import type { Match } from './match.ts'
import type { Stadium } from './stadiums.ts'
import { Scenery, paint, shopSign, type XYZ } from './scenery.ts'
import { facade, palm, pine, vendor, cloth, figure, transport } from './stadiumDetails.ts'

const {sin,cos,PI}=Math
const cream=0xffedc8,iron=0x26344a,amber=0xffbc44,blue=0x278ec5,brick=0xb75447
const cycle=(t:number)=>t-Math.floor(t)
const breezeShader=`
  float windPhase = pgBreeze*1.92 + 1.26*dPositionW.x + .38*dPositionW.z;
  float sway = .064*sin(windPhase)+.022*cos(windPhase*2.47+pgBreeze);
  gl_Position += matrix_viewProjection * vec4(sway,.26*sway,cos(windPhase)*.11,0.);
`
type Movement=(time:number,goalAge:number,pulse:number,match?:Match)=>void

// À la sélection, seul le lieu demandé construit ses maillages. Le décor de la
// cour de Mado reste partagé avec le menu. Tous les autres lieux sont remplaçables.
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
  const g=new Scenery(),lit=new Scenery(),wind=new Scenery()
  const moves:Movement[]=[]
  const X=small?18:21,Z=small?10:12
  const fx:pc.Entity[]=[]
  let seed=927+id.charCodeAt(2)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function motion(model:Scenery,name:string,step:(node:pc.Entity,t:number,age:number,pulse:number,m?:Match)=>void,optional=false,material=solid){
    const node=model.build(app,root,name,material,false)
    if(optional)fx.push(node)
    moves.push((t,age,p,m)=>{if(node.enabled)step(node,t,age,p,m)})
    return node
  }
  // Une interpolation cubique raccorde les portions d'une rue. Les véhicules
  // franchissent le bord hors champ avant de revenir. Une seule géométrie par convoi.
  function transit(type:Parameters<typeof transport>[0],col:number,z:number,y:number,period:number,phase:number,steep=0){
    const train=type==='rail'
    motion(transport(type,col),type,(node,t)=>{
      const s=cycle(t/period+phase),x=(s-.5)*(train?112:82)
      const hill=steep*(s*s*(3-2*s))
      node.setLocalPosition(x,y+hill+.018*sin(x*3.5),z+(train?0:.3*sin(x*.24)))
      node.setLocalEulerAngles(0,train?0:-3*cos(x*.24),steep*6*s*(1-s)*.7)
    })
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
    g.box(0,.006,z-13,82,.049,26,col)
    const ripples=new Scenery()
    for(let j=0;j<140;j++){
      const x=(random()-.5)*68,w=random()**2*3+.31,u=z-.85-random()*12
      ripples.box(x,.048,u,w,.02,.056,j%3?0x81cdd4:0xf9e3c2)
    }
    motion(ripples,'Reflets',(e,t)=>e.setLocalPosition(.63*sin(t*.72),.008*cos(1.26*t),.49*sin(t*.94)))
  }
  function stop(){
    g.box(0,.02,-18,68,.08,3.71,0x484150)
    for(let x=-34;x<35;x+=4)g.box(x,.08,-17.67,1.93,.03,.074,cream)
    g.box(0,.133,-16.1,68,.24,.16,0x978676)
  }
  function walkers(){
    const walkers=new Scenery()
    for(let i=0;i<2;i++)figure(walkers,i*.64,0,-i*.27,i?blue:amber,.95+.09*i,4-i)
    motion(walkers,'Passants',(e,t)=>{
      e.setLocalPosition(34-68*cycle(.58+t/47),.076*Math.abs(sin(6*t)),-20)
      e.setLocalEulerAngles(0,-69,3*sin(t*6))
    },true)
  }
  if(id!=='biyem'&&id!=='kribi'&&id!=='dschang'){
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const high=id==='tokyo'||id==='london'
      house((high?32:27)*s,high?-1:0,-18+i*7.52,7.32,high?5+(i%3):2+i%2,i+4,-s*PI/2)
    }
  }
  if(id==='biyem'){
    transit('moto',0xdc4a2f,-18.1,.02,17,.31)
    vendor(g,1.94,-16.86,0x21968b)
  }
  if(id==='douala'){
    stop()
    row([-27,-20,-13,1,8,15,22,29],-21,6.83,1)
    // Petit clocher ouvert vers la rue. Les fresques restent fictives.
    g.box(-6,2.09,-23,6.5,4.26,4.24,0xffdf93)
    g.box(-6,3.21,-21,2.09,6.51,1.2,0xf0b655)
    g.panel(-6,5.38,-20.37,.94,1.02,iron)
    g.rod([-6,6.46,-21],[-6,7.88,-21],1.53,0x924232,.04,4)
    g.box(-6,7.94,-21,.092,1.13,.092,cream);g.box(-6,8.13,-21,.78,.098,.106,cream)
    for(let i=-1;i<=1;i++)g.panel(-6+1.87*i,1.33,-20.29,1.16,i?1.71:2.67,0x724139)
    g.box(3.47,1.06,-20,8.68,2.21,.25,0x309e89)
    for(let i=0;i<12;i++){
      const x=.08+.61*i
      g.face(i%2?amber:cream,[x-.23,.53,-19.86],[x+.23,.53,-19.86],[x,1.31,-19.86])
    }
    sign(3.6,1.87,-19.8,4.9,'NEW BELL   •   BAR','#ad432c')
    cloth(g,wind,8,4.28,-19.7,9,2);cloth(g,wind,-16,3.81,-20.2,8,1)
    palm(g,wind,-11.7,-20,6.8);palm(g,wind,11.76,-20,7.73)
    walkers();transit('moto',0xe84d35,-17.42,.09,15,.43);transit('moto',0x66aaec,-18.65,.09,19,.61)
  }
  if(id==='dschang'){
    water(-20.2,0x499eae)
    for(let i=0;i<11;i++){
      const x=(i-5)*7
      g.oval(x,-2,-37,8.83,7.31+4*sin(i*.8)+random()*2,7.42,0x477463)
    }
    g.box(6,2.68,-32,8.54,3.41,3,0xad7947)
    for(const x of [2,10]){
      g.box(x,3.28,-31,2.1,5.48,3,0xc08c56)
      g.rod([x,6,-31],[x,7.43,-31],2.14,0x8a503a,.018,4)
      g.panel(x,5.3,-29.45,.57,.62,iron)
    }
    for(const x of [-26,-23,-20,-17,-14,-10,-8,-4,7,10,12,13.7,17,21,24,26])pine(g,wind,x,-19.67+random(),3+random()*6)
    for(const s of [-1,1])for(let i=-3;i<3;i++)pine(g,wind,s*(26+random()),i*5,3+random()*6)
    for(let i=0;i<3;i++)vendor(g,-11.6+3.54*i,-18.7,[0x23836a,brick,amber][i])
    sign(-8.2,2.43,-17.79,3.9,'MARCHÉ   A','#b45528')
    transit('moto',0x1d896c,-16.1,.01,22,.33)
    const mist=new Scenery()
    for(let i=0;i<12;i++)mist.oval(-26+4*i,.59+random(),-27-random(),3.11,.136,.51,0xa0c2bd,6)
    motion(mist,'Brume du lac',(e,t)=>e.setLocalPosition(3.2*sin(.14*t),.22*sin(.58*t),0),true)
    // Annonceur et son micro près du marché.
    figure(g,3.78,.17,-16.1,0xe98435,1.01,1)
    g.box(3.78,.092,-16.1,1.45,.25,.94,0x785438)
    g.rod([3.63,.23,-15.78],[3.63,1.68,-15.78],.022,iron)
    g.oval(3.68,1.68,-15.78,.08,.07,.07,iron)
  }
  if(id==='kribi'){
    water(-16,0x218da2)
    const falls=new Scenery()
    for(let i=0;i<22;i++){
      const x=-2.1+.69*i,h=2.27+1.16*sin(i*.22)+random()*.52
      g.oval(x,h*.42,-24.7,1.63,h*.75,1.56,i%2?0x675d57:0x785944)
      g.oval(x,h+1.83,-25,2,.98+random(),1.95,i%2?0x43743b:0x32693d)
      if(i===7||i===14||i>19)continue
      g.box(x,h*.54,-22.95,.79,h*1.13,1,0x79bec2)
      g.oval(x,.24,-22.06,.98,.41,.96,0xdef5e8)
      for(let k=0;k<9;k++){
        const u=x+random()*.74-.34
        falls.panel(u,random()*(h-.54)+.42,-22.42,.034+random()*.101,.23+random()*.69,k%3?0xe1f7ef:0xa6eae1)
      }
    }
    motion(falls,'Écume de la Lobé',(e,t)=>e.setLocalPosition(0,.37-.77*cycle(1.71*t),0),false,glow)
    g.rod([-14,0,-27],[-14,6.4,-27],1.03,cream,.58,10)
    g.box(-14,6.42,-27,1.7,.42,1.75,brick);lit.box(-14,7.04,-27,.81,1,1,amber)
    g.rod([-14,7.51,-27],[-14,8.13,-27],1.21,brick,.03)
    for(const x of [-23,-18.9,-9.2,10.8,14,18,22,26])palm(g,wind,x,-15.9,4.66+random()*3.63)
    for(const s of [-1,1]){
      for(let j=-3;j<3;j++)palm(g,wind,s*(25+random()*2),j*6,5.81+random()*2)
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
    vendor(g,-15,-14.6,0xb94a36)
    const smoke=new Scenery()
    for(let i=0;i<7;i++)smoke.oval(sin(i)*.19,i*.34,0,.08+.024*i,.16,.14,0xe3d9be)
    motion(smoke,'Braise',(e,t)=>e.setLocalPosition(-13.43+.17*sin(t),1.28+cycle(t)*.36,-14.2),true)
  }
  if(id==='paris'){
    stop();row([-28,-20,-12,-4,4,12,20,28],-23,7.91,3)
    for(let j=-3;j<=3;j++){
      const x=j*10-3
      g.box(x,2,-19,.85,4.46,1.75,0x456363)
      g.box(x,.33,-19,1.64,.66,2.39,0x9a9381)
      g.box(x,4.22,-19,2.29,.44,2.71,0x789189)
      for(const s of [-1,1])g.rod([x,2.54,-18.58],[x+s*2.49,4.38,-18.58],.18,0x3c6560,.25,5)
      for(let k=0;k<10;k++){
        const u=x+k
        g.rod([u,4.55,-17.14],[u+.51,5.19,-17.14],.073,0x235353)
        g.rod([u+.51,5.19,-17.14],[u+1,4.55,-17.14],.073,0x235353)
      }
    }
    g.box(0,4.83,-19,72,.82,3.53,0x578179)
    g.box(0,5.16,-19,72,.11,3.95,0xa0b9a3)
    sign(-3,3.64,-18.04,2.09,'DUPLEIX','#17345c')
    transit('rail',0x279b89,-18.98,5.03,17,.43)
    transit('cycle',0xdb523b,-16.85,.1,19,.68)
    portals(3.89,-15.82,12,true)
    fence(-13.4,2.96,21.5,0x5e7b7b)
    for(const s of [-1,1]){
      const y=small?2.63:3.96
      g.box(s*(X+1.25),y*.5,0,.127,y,.13,iron)
      g.box(s*(X+1.21),y,0,.12,1.18,1.78,cream)
      g.box(s*(X+1.12),y,0,.07,.72,1,brick)
      g.box(s*(X+1.05),y,0,.07,.62,.9,cream)
      for(let i=0;i<16;i++){
        const rim=(a:number):XYZ=>[s*(X+.75)+.277*cos(PI*a/8),y-.32,.277*sin(PI*a/8)]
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
      cloth(g,wind,i+6.5,3.5,-20.02,8,i+27)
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
    transit('moto',0x1099ad,-19,.048,13,.59,1.43)
    g.rod([-34,0,-19],[34,1.43,-19],.24,0x73574e)
    palm(g,wind,20.77,-20.65,5.71)
  }
  if(id==='naples'){
    row([-27,-21,-15,-9,-3,3,9,15,21,27],-19.38,5.81,3)
    for(const x of [-18,-6,6,18]){
      cloth(g,wind,x,5.82,-18.42,10,x+22)
      cloth(g,wind,x,3.88,-18.1,10,x+31)
      const people=new Scenery()
      figure(people,0,0,0,blue,.87,7)
      motion(people,'Balcon',(e,t)=>{
        e.setLocalPosition(x+1.55+.12*sin(t*.87+x),3.45,-18.95)
        e.setLocalEulerAngles(5+6*sin(t+x),0,0)
      },true)
    }
    g.box(-2,1.02,-18.25,1.27,2.04,.54,cream)
    g.rod([-2,2,-18.25],[-2,2.57,-18.25],1.01,brick,.08,4)
    g.panel(-2,1.53,-17.96,.81,.82,0x39698a)
    lit.panel(-2,1.53,-17.95,.28,.52,amber)
    for(let i=-2;i<=2;i++)lit.box(-2+i*.18,1.065,-17.92,.102,.22,.11,0xffce78)
    sign(4,2.42,-17.8,3.28,'VICOLO  AZZURRO','#1569af')
    transit('scooter',0x4bbaab,-16.81,0,16,.35)
  }
  if(id==='buenos'||id==='london'){
    const london=id==='london'
    stop()
    row([-29,-21,-13,-5,3,11,19,27],london?-24:-22,7.8,london?5:1)
    transit(london?'double':'bus',london?0xd13c43:0x983345,-17.78,.05,london?28:22,.39)
    if(london){
      fence(-Z-.12,3.84,X,0x273e47)
      for(const s of [-1,1]){
        for(const half of [-1,1])g.at(s*(X+.13),0,.5*half*(Z+3.1),-s*PI/2,()=>fence(0,3.71,(Z-3.1)*.5,iron))
        // Au premier plan, conserver la plinthe sans masquer la caméra basse.
        g.box(s*X/2,.079,Z+.12,X,.16,.12,iron)
        g.box(s*(X+1.49),1.21,0,.078,2.42,.12,iron)
      }
      for(let i=0;i<4;i++){
        const x=i*5.89-8.87
        g.box(x,1.45,-22.9,5.85,2.9,2.18,0x995239)
        g.panel(x,1.12,-21.73,4.99,2.08,0x346171)
        for(let j=-2;j<=2;j++)g.panel(x+j*.83,1.12,-21.71,.093,2.08,cream)
        sign(x,2.67,-21.52,5.73,['PECKHAM','AFRO  CUTS','LITTLE  LAGOS','PLANTAIN'][i],['#1d384e','#a1392d','#086b55','#bf6f32'][i])
      }
      const rain=new Scenery()
      for(let i=0;i<245;i++){
        const x=random()*53-26,y=random()*13,z=-15+random()*5
        rain.rod([x,y,z],[x-.043,y-.21,z],.007,0xadd1d7,.001,3)
      }
      motion(rain,'Averse',(e,t)=>e.setLocalPosition(-.9*cycle(2.43*t),-4*cycle(2.43*t),0),true)
      portals(4.15,-16.07,14,true)
    }else{
      for(let j=0;j<7;j++){
        const x=-21+j*7,h=j%2?1.1:.8
        g.box(x,h*.5,-16,6.97,h,.16,0xa95139)
        for(let k=0;k<5;k++){
          g.panel(x,k*.198+.06,-15.91,6.84,.013,0xffcd94)
          for(let b=0;b<12;b++)g.panel(x-3.2+b*.566+.24*(k%2),k*.198+.16,-15.906,.023,.19,0xffcd94)
        }
      }
      sign(1.26,.73,-15.83,4.63,'VILLA  FIORITO','#79333c')
      const papers=new Scenery()
      for(let j=0;j<183;j++)papers.panel(random()*42-21,random()*2,random()*2,.104,.159,j%2?cream:0xe08d69)
      motion(papers,'Papelitos',(e,t,a)=>{
        const fly=Math.min(1,a/2.54)
        e.setLocalPosition(sin(t*5),12*fly*(1-fly)-fly*2,-14)
        e.setLocalScale(1,fly>=1?0.001:1,1)
      },true)
    }
    const dog=new Scenery(),fur=london?0xc36533:0x916246
    dog.oval(0,.41,0,.46,.19,.16,fur)
    dog.oval(.36,.6,0,.21,.174,.15,fur)
    dog.rod([-.37,.39,0],[-.79,.68,0],.064,fur,london?.133:.034)
    for(const s of [-1,1]){
      dog.rod([.28,.72,s*.086],[.24,.91,s*.103],.07,iron,.01)
      for(const u of [-1,1])dog.rod([u*.28,.36,s*.085],[u*.34,.05,s*.085],.053,fur)
    }
    motion(dog,london?'Renard':'Chien',(e,t)=>{
      e.setLocalPosition(-31+62*cycle(t/22+.54),.07*Math.abs(sin(t*8)),-13.94)
      e.setLocalEulerAngles(0,0,6*sin(t*8))
    },true)
  }
  if(id==='tokyo'){
    // Les voies traversent la perspective en contrebas de l’autre toit.
    for(let i=0;i<16;i++){
      const x=-36+i*4.91
      house(x,-4,-31-random()*3,4.7,4+Math.floor(random()*6),i)
      lit.box(x+1.18,6+i%5,-29.6,.105,8,.13,i%2?0xf64e9b:0x14ecf4)
    }
    g.box(0,.24,-Z-.66,49,.57,.45,iron)
    g.box(0,.16,-23,68,.31,2.18,0x304368)
    fence(-Z-.81,4.75,X+.5,0x2e4251)
    for(const s of [-1,1]){
      g.at(s*(X+1.4),0,0,-s*PI/2,()=>fence(0,4.72,Z+.5,0x276677))
      lit.box(s*(X+1.4),4.72,0,.085,.08,2*Z+1,0x38c9d9)
      lit.box(s*X*.5,4.72,-Z-.81,X,.075,.08,0xf95fbc)
    }
    transit('rail',0x34568c,-23.1,.11,19,.57)
    sign(.82,3.08,-Z-.62,5.28,'池袋     •     NIGHT  03','#1e3464')
    const jet=new Scenery()
    jet.oval(0,0,0,1.38,.11,.14,cream)
    jet.rod([-.3,0,-1.13],[.15,0,0],.13,cream)
    jet.rod([-.3,0,1.13],[.15,0,0],.13,cream)
    jet.face(0xfa4971,[-1.1,0,0],[-.72,0,0],[-1.22,.48,0])
    motion(jet,'Avion',(e,t)=>e.setLocalPosition(-32+64*cycle(t/35+.18),8.32+2*sin(t*.23),-26),true,glow)
  }
  // Six figurants complètent les douze personnages animés du premier terrain.
  // Les groupes suivent des phases de respiration et d’acclamation décalées.
  const fans=[0x275664,amber,0xdf573b,blue,0xe07634,0x246666]
  for(let j=0;j<2;j++){
    const local=new Scenery()
    for(let i=0;i<3;i++){
      const k=3*j+i
      figure(local,(i-1)*.61,0,(i%2)*.27,fans[k],.9+.06*(k%3),k)
    }
    motion(local,'Public '+j,(e,t,a,p)=>{
      const offset=Math.max(0,1-a*.71)*Math.abs(sin(a*9+j))
      e.setLocalPosition((j?1:-1)*14.51,.016+offset*.28+.046*p,-14.77)
      e.setLocalEulerAngles(3*sin(t*2+j)+p*9,j?-21:21,(id==='dschang'?5.5:1.41)*sin(t*3.2+j))
    },j===1)
  }
  if(['biyem','douala','buenos','dschang','kribi'].includes(id)){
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
  if(g.size)g.build(app,root,'Quartier',solid)
  if(wind.size)wind.build(app,root,'Brise',flutter,false)
  if(lit.size)lit.build(app,root,'Enseignes',glow,false)

  let previous=0,cost=0,frames=0,reduced=false
  return {
    root,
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
      const t=reduced?Math.floor(time*24)/24:time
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

import {MARACANA_PITCH,type Pitch} from './match.ts'
import {earthCourt,laterite} from './laterite.ts'
import {atlasTurf} from './atlasTurf.ts'
import {puddles,wet,type Stadium} from './stadiums.ts'

// Cartographie métrique commune avec la simulation, à une résolution moindre
// pour les revêtements minéraux. Les reflets des flaques suivent le grand axe.
export function paintCourt(c:CanvasRenderingContext2D,pitch:Pitch,stadium:Stadium,px:number){
  const {halfLength:X,halfWidth:Z,spot,boxDepth,boxHalfWidth}=pitch
  const id=stadium.id
  let seed=id.charCodeAt(1)*2039
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const tau=Math.PI*2
  const oval=(x:number,z:number,w:number,h:number,color:string,r=0)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,r,0,tau);c.fill()
  }
  const line=(points:number[],color:string,width:number)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  c.fillStyle=stadium.soil;c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.translate(c.canvas.width/2,c.canvas.height/2);c.scale(px,px)
  const earth=earthCourt(id)
  let weather:ReturnType<typeof laterite>|undefined
  if(earth){
    weather=laterite(c,pitch,px,rand,earth)
  }else if(id==='atlas'){
    atlasTurf(c,pitch,px,rand)
  }else if(id==='naples'){
    for(let j=-60;j<60;j++)for(let i=-60;i<60;i++){
      const x=(i+(j%2)*.5)*.57,z=j*.34
      c.fillStyle=['#675e5e','#74696b','#766b67','#706469','#826e64'][Math.floor(rand()*5)]
      c.fillRect(x,z,.557,.325)
      c.fillStyle='#ffdfdb4f';c.fillRect(x,z,.54,.022)
      c.fillStyle='#332739aa';c.fillRect(x+.55,z,.025,.33)
    }
  }else if(id==='salle'){
    // Parquet bleu de la salle : lames décalées, veinage clair, zones de 6 m peintes en orange.
    c.fillStyle='#173f86';c.fillRect(-X-12,-Z-12,2*X+24,2*Z+24)
    c.fillStyle='#1d4fa0';c.fillRect(-X,-Z,2*X,2*Z)
    for(let row=0;row*.24<2*Z;row++){
      const z=-Z+row*.24,shift=(row*1.37)%2.4
      for(let x=-X-shift;x<X;x+=2.4){
        c.fillStyle=['#1d4fa0','#2156ab','#1a4996','#2359b0'][Math.floor(rand()*4)]
        c.fillRect(Math.max(-X,x),z,Math.min(2.38,X-x),.228)
      }
    }
    for(let i=0;i<500;i++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      line([x,z,x+.5+rand(),z+.01],'#ffffff0d',.03)
    }
    if(pitch===MARACANA_PITCH){
      const post=pitch.goalHalfWidth
      for(const s of [-1,1]){
        c.beginPath()
        for(let i=0;i<=32;i++){
          const t=Math.PI/2*i/32
          c.lineTo(s*(X-6*Math.sin(t)),post+6*Math.cos(t))
        }
        for(let i=32;i>=0;i--){
          const t=Math.PI/2*i/32
          c.lineTo(s*(X-6*Math.sin(t)),-(post+6*Math.cos(t)))
        }
        c.closePath();c.fillStyle='#f07a14';c.fill()
      }
      oval(0,0,3,3,'#13366f')
    }
  }else if(id==='tokyo'||id==='paris'||id==='rio'||id==='london'){
    const blue=id==='tokyo',rio=id==='rio'
    c.fillStyle=blue?'#087763':rio?'#78a696':id==='london'?'#566b75':'#70787b';c.fillRect(-X,-Z,X*2,Z*2)
    if(blue)for(let i=0;i<12;i++){
      c.fillStyle=i%2?'#fdf9c410':'#16142b09'
      c.fillRect(-X+i*X/6,-Z,X/6,2*Z)
    }
    for(const s of [-1,1]){
      c.fillStyle=blue?'#244d75':rio?'#117e95':id==='paris'?'#467f83':'#5e6b7a'
      c.fillRect(s*X,-boxHalfWidth,-s*boxDepth,2*boxHalfWidth)
      if(id==='paris'){
        c.beginPath();c.arc(s*(X-1),0,5.5,s>0?.5*Math.PI:-.5*Math.PI,s>0?1.5*Math.PI:.5*Math.PI)
        c.lineWidth=.071;c.strokeStyle='#ffc76fbd';c.stroke()
        line([s*(X-1),0,s*(X-1.8),0],'#ffc76fbd',.08)
      }
    }
    oval(0,0,2.91,2.91,blue?'#087763':rio?'#f3cb68':'#53757e')
  }else{
    for(let i=0;i<4800;i++){
      const x=(rand()-.5)*66,z=(rand()-.5)*40
      const size=.09+rand()**4*1.42
      const meadow=id==='dschang'||id==='buenos'||id==='chezln'
      const shadow=meadow?rand()<.5?'#ffdf9e0a':'#39291f0e':rand()<.5?'#fff69827':'#58272e1d'
      oval(x,z,meadow?size*.57:size,size*(.1+.64*rand()),shadow,rand()*.8)
      if(id==='kribi'&&i%3===0)line([x,z,x+.45,z+.11,x+1,z+.14],'#ffe0a950',.032)
    }
  }
  // Vieillissement à l’échelle du terrain, avant la peinture des lignes.
  if(id==='douala'){
    // Le centre et les rayons restent ceux du moteur. Une fine zone de
    // transition relie l'eau libre au limon en suivant les irrégularités du sol.
    for(const [j,[x,z,w,h]] of puddles.entries()){
      const rim=Array.from({length:88},(_,i)=>{
        const a=tau*i/88
        return 1+.048*Math.sin(a*4+j)+.036*Math.cos(a*9+2*j)+.074*(rand()-.5)
      })
      const bank=(r:number,dy:number,tone:string)=>{
        c.beginPath()
        for(let i=0;i<rim.length;i++){
          const a=tau*i/rim.length,u=x+w*r*rim[i]*Math.cos(a),v=z+dy+h*r*rim[i]*Math.sin(a)
          if(i===0)c.moveTo(u,v)
          else c.lineTo(u,v)
        }
        c.closePath();c.fillStyle=tone;c.fill()
      }
      bank(1.22,.01,'#4e2e2431')
      bank(1.11,.03,'#40201670')
      bank(1.05,0,'#673825')
      bank(1,.012,'#685e4f')
      bank(.961,-.028,['#6a8d91','#678587','#5a7a84','#788d90'][j])
      bank(.879,-.079,'#8eb9c038')
      for(let i=0;i<105;i++){
        const u=rand()*1.7-.85,v=(rand()*1.81-.91)*Math.sqrt(1-u*u)
        const dx=Math.min(.046+rand()*.21,(.94-Math.abs(u))*.7)*w
        const shade=v<-.42?'#46322852':v>.39?'#ffc79e3f':i%3?'#bbdcd65c':'#37564b4a'
        line([x+u*w-dx,z+v*h,x+u*w,z+v*h+.018,x+u*w+dx,z+v*h-.007],shade,.022+rand()*.045)
      }
      for(let i=0;i<26;i++){
        const a=rand()*tau,r=.91+rand()*.24
        const u=x+r*w*Math.cos(a),v=z+r*h*Math.sin(a)
        oval(u,v,.041+rand()*.11,.031+rand()*.035,'#694332c4',a+1.62)
        oval(u,v-.023,.042,.018,'#edb9869d',a+1.62)
      }
    }
    for(let i=0;i<520;i++){
      const [u,v,w,h]=puddles[i%4],a=rand()*tau,r=1.12+rand()*.52
      const x=u+w*r*Math.cos(a),z=v+h*r*Math.sin(a)
      if(!wet(x,z))oval(x,z,.046+.19*rand(),.048,'#45251b5e',a+1.5)
    }
    for(const s of [-1,1])for(let k=0;k<115;k++){
      const x=k*.34-19,z=-Z-.85+.16*s+.32*Math.sin(x*.28)
      line([x,z,x+.14,z+s*.09],'#39252666',.082)
    }
  }
  if(id==='dschang'||id==='buenos'){
    // Broussailles très irrégulières au bord du potrero et usure du pré.
    // La couche est déposée avant le tracé pour garder les marques lisibles.
    const w=c.canvas.width,h=c.canvas.height,grass=c.getImageData(0,0,w,h)
    const potrero=id==='buenos'
    const sx=Float32Array.from({length:w},(_,i)=>Math.sin((i-w/2)*.082)+.47*Math.sin(i*.219)+.17*Math.cos(i*.53))
    const tint=potrero?[89,106,43]:[158,84,45]
    const band=(q:number)=>Math.min(1,Math.max(0,q))
    for(let i=0;i<grass.data.length;i+=4){
      const ix=(i>>2)%w,iz=Math.floor(i/(4*w)),x=(ix-w/2)/px,z=(iz-h/2)/px
      if(potrero&&Math.abs(z)<Z-2)continue
      const noise=sx[(ix+3*iz)%w]*.29+sx[ix]*.53+sx[(2*iz+w-ix)%w]*.27+(rand()-.5)*1.05
      const mix=potrero?
        .8*band((Math.abs(z)-Z+.54+noise)*.73)*band((Z+5-Math.abs(z))*.45):
        .81*band(1.28+noise*.47-Math.min((Math.abs(x)-X+1.43)**2/10+z*z/8,x*x/8+z*z/5))
      const k=rand()*15-7+9*noise
      for(let j=0;j<3;j++)grass.data[i+j]=grass.data[i+j]*(1-mix)+tint[j]*mix+k
    }
    c.putImageData(grass,0,0)
    if(potrero)for(let i=0;i<4200;i++){
      const x=(rand()-.5)*49,z=(i%2?1:-1)*(Z-.61+rand()*4.54+.38*Math.sin(3*x))
      const lean=.068*Math.cos(2.5*x+z)
      line([x,z,x+lean,z-.06-.11*rand()],i%3?'#4f5a296d':'#c8b84c89',.036)
    }
  }
  if(id==='chezln'){
    // Tonte en chevrons et monogramme DJ ton sur ton dans le rond central.
    for(let i=-7;i<=7;i++){
      const x=i*X/6
      line([x-2,-Z,x,0,x-2,Z],i%2?'#eaff9c10':'#0e40310e',X/6)
    }
    for(const s of [-1,1]){
      c.fillStyle='#aa5439'
      c.fillRect(-X-7,s*(Z+.64),2*X+14,s*3.5)
      for(let i=-8;i<=8;i++){
        const x=i*2.5,z=s*(Z+.95)
        line([x-.53,z,x,z+.38*s,x+.53,z],'#ffcb78ab',.12)
      }
    }
    // Terre battue au pied de la terrasse. Les joints suivent le trottoir, hors jeu.
    c.fillStyle='#a26044'
    c.fillRect(-32,-18.95,64,5.16)
    c.fillStyle='#864734'
    c.fillRect(-32,-17.7,64,1.53)
    for(let x=-30;x<31;x+=1.7)line([x,-17.7,x,-16.17],'#ffdaae4a',.025)
    // Deux lettres en réserve dans la tonte. Les biseaux laissent la médiane et le point libres.
    const monogram=(...rings:number[][])=>{
      c.beginPath()
      for(const points of rings){
        for(let i=0;i<points.length;i+=2)if(i)c.lineTo(points[i],points[i+1]);else c.moveTo(points[i],points[i+1])
        c.closePath()
      }
      c.fillStyle='#10372849'
      c.fill('evenodd')
    }
    // D et J, les initiales de DJESS : le D est évidé, le J garde son crochet.
    monogram([-1.34,-.76,-.74,-.76,-.2,-.34,-.2,.34,-.74,.74,-1.34,.74],[-1.04,-.48,-.8,-.48,-.5,-.2,-.5,.2,-.8,.46,-1.04,.46])
    monogram([.3,-.76,1.5,-.76,1.5,-.46,1.17,-.46,1.17,.3,.84,.74,.3,.74,.3,.44,.7,.44,.86,.26,.86,-.46,.3,-.46])
  }
  if(id==='dschang'||id==='chezln'){
    for(let i=0;i<8300;i++){
      const x=(rand()-.5)*2*(X+1.3),z=(rand()-.5)*2*(Z+.85)
      if((Math.abs(x)-X+1.3)**2+z*z<9||x*x+z*z<5)continue
      line([x,z,x+.083*Math.cos(x*.82),z-.118],i%2?'#cbdf773f':'#214c3454',.047)
    }
  }
  if(id==='kribi'){
    for(let k=0;k<38;k++){
      const points=[]
      for(let x=-26;x<=26;x+=.54)points.push(x,-15.88+.056*k+.12*Math.sin(.81*x+.044*k)+.19*Math.sin(1.34*x))
      line(points,k<2?'#fdf7d9ab':'#753c301d',.094)
    }
    for(let j=0;j<1400;j++){
      const x=(rand()-.5)*49,z=(rand()-.5)*29
      oval(x,z,.096,.063,'#9d713845')
      oval(x,z-.036,.079,.041,'#f6e1a169')
    }
  }
  if(id==='paris'){
    for(let n=0;n<17;n++){
      let x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      const cut=[x,z]
      for(let k=0;k<10;k++)cut.push(x+=.49*rand(),z+=.71*(rand()-.45))
      line(cut,'#28263763',.061)
      if(n%2){c.fillStyle='#494c583d';c.fillRect(x-.66,z-1,.87,1.24)}
    }
    for(let x=-20;x<=20;x+=5){
      c.fillStyle='#35425446'
      c.fillRect(x,-Z-1.84,.83,.54)
      for(let m=0;m<6;m++)line([x+.09+m*.12,-Z-1.79,x+.09+m*.12,-Z-1.36],'#1d252ac9',.058)
    }
  }
  if(id==='rio'){
    for(let x=-18;x<20;x+=6)line([x,-Z,x,Z],'#32565160',.054)
    for(let z=-8;z<=8;z+=8)line([-X,z,X,z],'#32565160',.061)
    for(let i=0;i<280;i++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      for(let k=0;k<7;k++)oval(x+.22*rand(),z+.23*rand(),.132*rand(),.047,'#bcb19783',rand()*tau)
    }
  }
  if(id==='naples'){
    for(let x=-25;x<25;x+=.61)for(const s of [-1,1]){
      c.fillStyle='#49434ab2'
      c.fillRect(x,s*(Z+1.61),.54,.34)
      line([x,s*(Z+1.61),x+.52,s*(Z+1.61)],'#e9ccc097',.063)
    }
    for(let n=0;n<480;n++){
      const z=Math.floor(rand()*60-30),x=(Math.floor(rand()*70-35)+(z%2)*.5)*.57
      line([x,z*.34,x+.19,z*.34+.12,x+.44,z*.34+.08],'#2d2a324c',.043)
    }
  }
  if(id==='buenos'){
    for(let n=0;n<500;n++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      oval(x,z,rand()*.78,.056,'#f6db8d4f',.71*Math.cos(z))
    }
    for(let n=0;n<1200;n++){
      const x=(rand()-.5)*49,z=(rand()-.5)*28
      oval(x,z,.076,.061,'#533c3379')
      oval(x+.023,z-.031,.056,.046,'#eecda69f')
    }
  }
  if(id==='london'){
    for(let n=0;n<320;n++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z
      oval(x,z,rand()*.89,rand()*.36,'#23384b27')
      line([x-.34,z-.13,x+.23,z-.13],'#b3ddf13d',.051)
    }
    for(const s of [-1,1])for(let j=0;j<22;j++){
      const z=-Z+j*1.14
      line([s*(X+.32),z,s*(X-1.04),z+.71],'#25374745',.059)
    }
  }
  if(id==='tokyo'){
    for(let i=0;i<8100;i++){
      const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z,dx=Math.floor((x+X)*6/X)%2?.09:-.09
      line([x,z,x+dx,z-.082],i%3?'#84dcaa2c':'#0535525a',.043)
    }
    for(const s of [-1,1])for(let j=0;j<13;j++){
      c.fillStyle=s===1?'#ff66c11d':'#4dfeff1e'
      c.fillRect(s*X,-Z+.02*j,-s*.13*j,2*Z-.04*j)
    }
  }
  // Pistes de crampons orientées vers les cages et usure des points de pivot.
  for(const s of [-1,1])for(let k=0;k<17;k++){
    let x=s*(X-1-rand()*X*.84),z=(rand()-.5)*Z*1.77
    for(let n=0;n<8;n++){
      x-=s*.54;z+=Math.sin(x*.54)*.147
      if(id==='douala'&&wet(x,z))continue
      const v=z+(n%2?.101:-.101)
      oval(x,v,.124,.053,id==='kribi'?'#84492269':'#2821203a')
      for(let u=0;u<3;u++)oval(x+s*.126,v+.047*(u-1),.017,.016,'#20162277')
    }
  }
  for(let j=0;j<(id==='atlas'?180:900);j++){
    const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z,a=rand()*tau
    oval(x,z,.12,.041,'#11203321',a)
    oval(x+.14*Math.cos(a),z+.14*Math.sin(a),.046,.036,'#11203324',a)
  }
  // Sur terre, isoler la craie sur fond transparent pendant son usure.
  const {width,height}=c.canvas
  const soil=weather?c.getImageData(0,0,width,height):undefined
  if(soil)c.clearRect(-width/px,-height/px,2*width/px,2*height/px)
  const paint=earth?.chalk??(id==='kribi'?'#a94827':id==='atlas'?'#fffef9':'#fff5dfed')
  c.strokeStyle=paint;c.lineWidth=.102;c.strokeRect(-X,-Z,2*X,2*Z)
  line([0,-Z,0,Z],paint,.087)
  if(pitch===MARACANA_PITCH)handballLines(c,pitch,paint,line)
  else for(const [x,r] of [[0,2.9],[0,.095],[spot,.09],[-spot,.09]]){
    c.beginPath();c.arc(x,0,r,0,tau);c.stroke()
  }
  if(pitch!==MARACANA_PITCH)for(const s of [-1,1]){
    c.strokeRect(s*X,-boxHalfWidth,-s*boxDepth,2*boxHalfWidth)
    c.beginPath();c.arc(s*(X-boxDepth),0,1.48,s>0?.5*Math.PI:-.5*Math.PI,s>0?1.5*Math.PI:.5*Math.PI);c.stroke()
    for(const z of [-Z,Z]){
      const a=Math.atan2(-z/Z,-s)
      c.beginPath();c.arc(s*X,z,.55,a-Math.PI/4,a+Math.PI/4);c.stroke()
    }
  }
  // Grain d’enrobé, de terre ou de sable. Le bruit reste fixé au terrain.
  const marked=c.getImageData(0,0,width,height)
  if(soil&&weather)weather(soil.data,marked.data)
  const data=soil??marked
  for(let i=0;i<data.data.length;i+=4){
    const k=(rand()-.5)*(id==='kribi'?33:23)
    data.data[i]+=k;data.data[i+1]+=k;data.data[i+2]+=k
  }
  c.putImageData(data,0,0)
  return c
}

/** Tracé du terrain de Maracana : zone interdite de 6 m (pleine), ligne de tir de 9 m (pointillée), point central. */
function handballLines(c:CanvasRenderingContext2D,pitch:Pitch,paint:string,line:(points:number[],color:string,width:number)=>void){
  const X=pitch.halfLength,post=pitch.goalHalfWidth,steps=32
  c.fillStyle=paint
  c.beginPath();c.arc(0,0,.13,0,Math.PI*2);c.fill()
  // Un arc de rayon r autour de chaque montant, relié par un segment parallèle à la ligne de but.
  const ring=(s:number,r:number)=>{
    const upper:number[][]=[],lower:number[][]=[]
    for(let i=0;i<=steps;i++){
      const t=Math.PI/2*i/steps
      upper.push([s*(X-r*Math.sin(t)),post+r*Math.cos(t)])
      lower.push([s*(X-r*Math.sin(t)),-(post+r*Math.cos(t))])
    }
    return [...upper,...lower.reverse()]
  }
  for(const s of [-1,1]){
    line(ring(s,6).flat(),paint,.102)
    // Ligne de tir de 9 m en tirets de 0,32 m tous les 0,32 m.
    const chain=ring(s,9)
    let run=0,on=true,seg:number[]=[]
    for(let i=0;i<chain.length-1;i++){
      const [x0,z0]=chain[i],[x1,z1]=chain[i+1]
      run+=Math.hypot(x1-x0,z1-z0)
      if(on)seg.push(x0,z0,x1,z1)
      if(run>.32){
        if(on)line(seg,paint,.087)
        seg=[];on=!on;run=0
      }
    }
    if(on&&seg.length)line(seg,paint,.087)
  }
}

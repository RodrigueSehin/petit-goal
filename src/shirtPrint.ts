import * as pc from 'playcanvas'
import {kitFor} from './kits.ts'
import {club,sideOf} from './squads.ts'

// Sans flocage, pgId vaut 0 et pgMotif désigne le tissu de la pièce.
// Les vêtements gardent les plis, la lumière et les ombres du patron.
const top={plain:0,tank:1,stripe:2,pocket:3,henley:4,batik:5}
const bottom={joggers:1,denim:2,check:3,diamond:4}

// L’UV du patron garde les coordonnées en mètres même lorsque les os
// déforment l’ourlet. Le canal alpha sépare dos, devant et doublure.
export const printing=`
uniform vec3 material_diffuse;
uniform vec3 pgTrim;
uniform vec3 pgInk;
uniform float pgId;
uniform float pgMotif;
uniform float pgShort;
float stripe(float x,float width){
 float aa=clamp(.7*fwidth(x),.0005,.012);
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
// Pas et demi-largeur en mètres. Éteindre les motifs les plus fins quand
// un pixel couvre une répétition entière évite le moiré en vue terrain.
float thread(float t,float period,float radius){
 float px=fwidth(t);
 float a=clamp(.6*px,.0005,period*.48);
 float d=abs(fract(t/period+.5)-.5)*period;
 return (1.-smoothstep(radius-a,radius+a,d))*(1.-smoothstep(.35*period,period,px));
}
vec3 casual(vec2 p,vec3 fabric,float front){
 float x=p.x,y=p.y;
 if(pgShort<.5){
   if(pgMotif==1.){ // Côtes du débardeur
     fabric*=1.02-.13*thread(x,.009,.0013);
   }else if(pgMotif==2.){ // Rayures teintes dans le coton
     float t=y+.007*sin(13.*x);
     fabric=mix(fabric,vec3(.87,.78,.64),.49*thread(t,.061,.005));
     fabric=mix(fabric,pgTrim,.87*thread(t-.012,.061,.002));
   }else if(pgMotif==3.&&front>.5){ // Poche plaquée à ourlet replié
     vec2 q=p-vec2(.089,1.237);
     float d=max(abs(q.x)-.057,max(q.y-.057,-q.y-.073+.31*abs(q.x)));
     float aa=max(.0005,fwidth(d)*.61);
     fabric=mix(fabric,pgTrim,.62*(1.-smoothstep(-aa,aa,d)));
     fabric*=1.-.42*stripe(d,.0024);
     fabric*=1.+.39*stripe(d+.007,.0016)+.33*stripe(q.y-.044,.003)*step(abs(q.x),.055);
   }else if(pgMotif==4.&&front>.5){ // Patte de boutonnage du col tunisien
     float placket=stripe(x,.018)*smoothstep(1.216,1.223,y);
     fabric=mix(fabric,pgTrim,.93*placket);
     float button=length(vec2(x,mod(y-1.213,.036)-.018));
     fabric=mix(fabric,vec3(.96,.83,.63),.88*placket*stripe(button,.007));
   }else if(pgMotif==5.){ // Teinture à la réserve, cercles noués à la hanche
     float d=length(p-vec2(-.152,1.02))+.008*sin(x*81.)+.006*cos(y*95.);
     float ring=thread(d,.112,.007)+.58*thread(d+.022,.112,.004);
     fabric=mix(fabric,vec3(.65,.48,.86),.32*ring);
   }
 }else if(pgMotif==1.){ // Poches de jogging en biais
   float slit=abs(x)-.149+(y-.834)*.54;
   float opening=front*smoothstep(.742,.756,y)*(1.-smoothstep(.88,.907,y));
   fabric*=1.+opening*(.42*stripe(slit+.007,.003)-.57*stripe(slit,.004));
 }else if(pgMotif==2.){ // Jean délavé, surpiqûres et poches arrière
   float u=abs(x)-.122;
   float seam=max(abs(u)-.063,max(y-.839,.695-y+.42*abs(u)));
   float cuff=y-.608-.048*(1.-front);
   fabric*=1.+.26*(1.-smoothstep(-.004,.004,cuff))-.14*thread(x+y,.009,.0018);
   float stitch=max(stripe(cuff,.0027),stripe(seam,.002)*(1.-front));
   fabric=mix(fabric,vec3(.8,.48,.2),.56*stitch);
 }else if(pgMotif==3.){ // Carreaux tissés avec un fil clair entre les bandes
   float t=y+.008*sin(19.*x);
   fabric*=1.-.31*(thread(x,.086,.016)+thread(t,.086,.016));
   float stitch=max(thread(x+.026,.086,.002),thread(t+.026,.086,.002));
   fabric=mix(fabric,vec3(.89,.69,.46),.42*stitch);
 }else{ // Losanges de coton imprimé
   float u=x+y,v=x-y;
   float line=max(thread(u,.152,.006),thread(v,.152,.006));
   float inset=thread(u+.076,.152,.024)*thread(v+.076,.152,.024);
   fabric=mix(fabric,vec3(.97,.71,.28),.7*line);
   fabric=mix(fabric,vec3(.99,.83,.52),.76*inset);
 }
 return fabric;
}
void getAlbedo(){
 vec2 p={STD_DIFFUSE_TEXTURE_UV};
 float x=p.x,y=p.y;
 float front=1.-step(.72,vVertexColor.a);
 vec3 fabric=vVertexColor.rgb;
 if(pgId==0.){
   if(vVertexColor.a>.35)fabric=casual(p,fabric,front);
   dAlbedo=material_diffuse*max(vec3(0.),fabric);
   return;
 }
 float pattern=0.;
 if(pgShort<.5&&front>.5&&vVertexColor.a>.35){
  if(pgMotif==2.)pattern=.35*stripe(y-1.025-.015*sin(29.*x),.004);
  if(pgMotif==3.)pattern=.63*step(.258,abs(x))*stripe(abs(fract((abs(x)+y)*36.)-.5)-.26,.069);
  if(pgMotif==4.)pattern=.79*stripe(y-1.17-.82*x,.031);
  if(pgMotif==5.)pattern=.9*stripe(y-1.238,.013);
  if(pgMotif==9.)pattern=.24*max(stripe(fract((x+y)*12.)-.5,.039),stripe(fract((x-y)*12.)-.5,.039));
  if(pgMotif==10.)pattern=.9*stripe(y-1.15+.92*x,.009);
  if(pgMotif==15.){ // Atlas, double crête sous le col
    float peak=y-1.281+.5*abs(x);
    pattern=.92*max(stripe(peak,.018),stripe(peak+.043,.005));
  }
 }
 fabric=mix(fabric,pgTrim,pattern);
 bool frontPatch=pgShort>.5&&front>.5&&vVertexColor.a>.36;
 bool backPatch=pgShort<.5&&front<.5;
 float height=frontPatch?.131:.404;
 float line=frontPatch?x-.121:-x;
 float altitude=frontPatch?y-.702:y-1.172;
 float wide=frontPatch?(pgId>9.?1.36:.81):(pgId>9.?1.02:.66);
 vec2 uv=vec2(line/(height*wide),altitude/height)+.5;
 if((frontPatch||backPatch)&&all(greaterThan(uv,vec2(.003)))&&all(lessThan(uv,vec2(.997)))){
   float digit=pgId;
   if(pgId>9.){
     digit=uv.x<.5?floor(pgId/10.):mod(pgId,10.);
     uv.x=fract(uv.x*2.);
   }
   if(pgMotif==7.)uv.x+=.034*sin(6.283*uv.y);
   vec4 glyph=texture2D({STD_DIFFUSE_TEXTURE_NAME},vec2((digit+clamp(uv.x,.003,.997))*.1,uv.y),-.32);
   vec3 mark=mix(vec3(.008,.004,.023),pgInk,smoothstep(.14,.86,glyph.r));
   fabric=mix(fabric,mark,smoothstep(.096,.86,glyph.a));
 }
 dAlbedo=material_diffuse*max(vec3(0.),fabric);
}`

const linear=(s:string)=>{
 const c=new pc.Color().fromString(s).linear()
 return new Float32Array([c.r,c.g,c.b])
}
const dark=linear('#040209'),light=linear('#fffefa')
const luminance=([r,g,b]:Float32Array)=>.2126*r+.7152*g+.0722*b
// Conserver une encre du club si elle se lit à 4,5:1 sur la pièce.
// La couleur des motifs reste indépendante de celle des chiffres.
function numberInk(fabric:Float32Array,preferred:Float32Array[]){
 const base=luminance(fabric)+.05
 const ratio=(ink:Float32Array)=>{
  const mark=luminance(ink)+.05
  return Math.max(base,mark)/Math.min(base,mark)
 }
 return preferred.find(ink=>ratio(ink)>=4.5)??(ratio(dark)>ratio(light)?dark:light)
}

export function personalize(mesh:pc.MeshInstance,id:number,keep:boolean,short:boolean){
 const kit=kitFor(id,keep)
 const shirt=linear(kit.shirt),trim=linear(kit.trim)
 mesh.setParameter('pgTrim',trim)
 mesh.setParameter('pgInk',short?numberInk(linear(kit.shorts),[shirt,trim]):numberInk(shirt,[trim]))
 const {clothes}=kit
 mesh.setParameter('pgId',clothes?0:kit.number)
 mesh.setParameter('pgMotif',clothes?(short?bottom[clothes.bottom]:top[clothes.top]):keep?-1:kit.motif)
 mesh.setParameter('pgShort',Number(short))
}

// Quand le dos entier passe sous 14 px, garder un numéro juste à côté
// de l’épaule. Écarter les rappels des visages et des rappels déjà placés.
export function shoulderNumbers(camera:pc.CameraComponent,rigs:{entity:pc.Entity,body:pc.Entity}[]){
 const world=new pc.Vec3(),local=new pc.Vec3(),eye=new pc.Vec3(),above=new pc.Vec3(),below=new pc.Vec3()
 const points=rigs.map(()=>({p:new pc.Vec3(),active:false}))
 const used=rigs.map(()=>new pc.Vec2())
 return (context:CanvasRenderingContext2D,atGoal:(id:number)=>boolean)=>{
  let count=0
  for(const [i,r] of rigs.entries()){
    points[i].active=r.entity.enabled
    if(r.entity.enabled)camera.worldToScreen(r.body.getWorldTransform().transformPoint(local.set(0,.51,0),world),points[i].p)
  }
  context.save()
  context.font='900 21px "Barlow Condensed", sans-serif'
  context.lineJoin='round';context.lineWidth=3.5
  context.textAlign='center';context.textBaseline='middle'
  for(const [i,r] of rigs.entries()){
   if(!points[i].active||club(sideOf(i)).key)continue
   const {p}=points[i]
   const matrix=r.body.getWorldTransform()
   eye.sub2(camera.entity.getPosition(),r.body.getPosition()).normalize()
   if(eye.dot(r.body.forward)<.36)continue
   camera.worldToScreen(matrix.transformPoint(local.set(0,.39,-.15),world),above)
   camera.worldToScreen(matrix.transformPoint(local.set(0,.14,-.16),world),below)
   if(Math.hypot(above.x-below.x,above.y-below.y)>=14)continue
   const kit=kitFor(i,atGoal(i))
   for(const dx of [21,-21,35,-35]){
    const x=Math.round(p.x+dx),y=Math.round(p.y+.5)
    if(x<11||x>innerWidth-11||y<21||y>innerHeight-15)continue
    if(points.some(pt=>pt.active&&Math.hypot(pt.p.x-x,pt.p.y-y)<19))continue
    if(used.some((pt,j)=>j<count&&Math.hypot(pt.x-x,pt.y-y)<24))continue
    used[count++].set(x,y)
    context.strokeStyle='#18182c';context.fillStyle='#fffbe9'
    context.strokeText(String(kit.number),x,y);context.fillText(String(kit.number),x,y)
    break
   }
  }
  context.restore()
 }
}

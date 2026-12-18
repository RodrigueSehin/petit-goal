import * as pc from 'playcanvas'
import {kitFor} from './kits.ts'

// L’UV du patron garde les coordonnées en mètres même lorsque les os
// déforment l’ourlet. Le canal alpha sépare dos, devant et doublure.
export const printing=`
uniform vec3 material_diffuse;
uniform vec3 pgTrim;
uniform vec3 pgTeam;
uniform float pgId;
uniform float pgMotif;
uniform float pgShort;
float stripe(float x,float width){
 float aa=clamp(.7*fwidth(x),.0005,.012);
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
void getAlbedo(){
 vec2 p={STD_DIFFUSE_TEXTURE_UV};
 float x=p.x,y=p.y;
 float front=1.-step(.72,vVertexColor.a);
 vec3 fabric=vVertexColor.rgb;
 float pattern=0.;
 if(pgShort<.5&&front>.5&&vVertexColor.a>.35){
  if(pgMotif==2.)pattern=.35*stripe(y-1.025-.015*sin(29.*x),.004);
  if(pgMotif==3.)pattern=.63*step(.258,abs(x))*stripe(abs(fract((abs(x)+y)*36.)-.5)-.26,.069);
  if(pgMotif==4.)pattern=.79*stripe(y-1.17-.82*x,.031);
  if(pgMotif==5.)pattern=.9*stripe(y-1.238,.013);
  if(pgMotif==9.)pattern=.24*max(stripe(fract((x+y)*12.)-.5,.039),stripe(fract((x-y)*12.)-.5,.039));
  if(pgMotif==10.)pattern=.9*stripe(y-1.15+.92*x,.009);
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
   vec3 mark=mix(vec3(.008,.004,.023),frontPatch?pgTeam:pgTrim,smoothstep(.14,.86,glyph.r));
   fabric=mix(fabric,mark,smoothstep(.096,.86,glyph.a));
 }
 dAlbedo=material_diffuse*max(vec3(0.),fabric);
}`

export function personalize(mesh:pc.MeshInstance,id:number,keep:boolean,short:boolean){
 const kit=kitFor(id,keep)
 const linear=(s:string)=>{
  const c=new pc.Color().fromString(s).linear()
  return new Float32Array([c.r,c.g,c.b])
 }
 mesh.setParameter('pgTrim',linear(kit.trim))
 const separation=(x:string,y:string)=>Math.abs(new pc.Color().fromString(x).linear().r-new pc.Color().fromString(y).linear().r)
 const ink=separation(kit.shirt,kit.shorts)>.12?kit.shirt:separation(kit.trim,kit.shorts)>.12?kit.trim:'#fff8e9'
 mesh.setParameter('pgTeam',linear(ink))
 mesh.setParameter('pgId',kit.number)
 mesh.setParameter('pgMotif',keep?-1:kit.motif)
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
   if(!points[i].active)continue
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

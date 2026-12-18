import * as pc from 'playcanvas'

// Les pigments viennent des sommets du GLB. On conserve les normales, les ombres,
// les plis et les déformations faciales calculés pour chaque image du jeu.
const ink=`
uniform float pgNight;
vec3 combineColor(vec3 albedo,vec3 sheenSpecularity,float clearcoatSpecularity) {
  vec3 n=normalize(litArgs_worldNormal);
  vec3 v=normalize(dViewDirW);
  float facing=max(0.,dot(n,v));
  float light=dot(dDiffuseLight,vec3(.35,.52,.13));
  float band=light*.77+.23*(.5+.5*dot(n,normalize(vec3(-.4,.88,.75))));
  float aa=clamp(fwidth(band)*.53,.002,.042);
  float fill=smoothstep(.48-aa,.48+aa,band);
  float bright=smoothstep(.83-aa,.83+aa,band);
  float edge=smoothstep(1.31-aa,1.31+aa,band);
  vec3 color=albedo*mix(vec3(.52,.415,.59),vec3(.99,.88,.92),fill);
  color*=vec3(1.0)+bright*vec3(.38,.36,.29)+edge*vec3(.17,.16,.115);
  // Iris, reflets et liserés d'encre conservent un contraste franc de profil.
  float rim=(1.-smoothstep(.19,.31,facing))*smoothstep(.64,.89,band);
  float line=1.-smoothstep(.16,.27,facing);
  float value=dot(albedo,vec3(.299,.587,.114));
  float vivid=1.-smoothstep(.016,.15,value);
  // Rehauts mauves sur les torsades, niveau de noir distinct des cheveux.
  color+=vivid*smoothstep(.022,.043,value)*bright*vec3(.032,.017,.041);
  vec3 sunTint=clamp(dDiffuseLight/max(.09,light),.48,1.32);
  color*=mix(vec3(1.),sunTint,.43);
  color+=rim*vec3(.10,.055,.032)*smoothstep(.018,.095,value);
  // Préserver les contours dessinés et le blanc des yeux en contre-jour.
  color=mix(color,albedo*vec3(.53,.41,.63),1.-smoothstep(.006,.019,value));
  color=mix(color,max(color,albedo*.91),smoothstep(.69,.9,value));
  // Un liseré froid et un peu de lumière indirecte rendent les passes
  // lisibles la nuit, sans remonter toute la luminosité du terrain.
  color+=pgNight*(albedo*vec3(.26,.33,.37)+vec3(.12,.19,.25)
    *(1.-smoothstep(.29,.53,facing))*smoothstep(-.1,.59,n.y)*smoothstep(.007,.05,value));
  color=mix(color,vec3(.012,.005,.02),line*.96);
  return max(color,vec3(.0065,.003,.011));
}`

// Le gardien en jaune appartient aux Rouges, celui en indigo aux Verts.
// Seuls les pigments du coton sont concernés, jamais les teintes des avant-bras.
function keeperCloth(away:boolean){
  return `
uniform vec3 material_diffuse;
void getAlbedo(){
  vec3 c=vVertexColor.rgb;
  float cotton=${away?'step(.35,c.r)*step(c.g*5.5,c.r)*step(c.b*3.,c.r)':'step(c.r*3.,min(c.g,c.b))*step(.04,c.g)'};
  vec3 kit=${away?'vec3(1.0,.57,.035)*clamp(c.r*1.15,.43,1.04)':'vec3(.26,.14,.93)*clamp(c.g*2.3,.42,1.16)'};
  dAlbedo=material_diffuse*mix(c,kit,cotton);
}`
}

export function makeInk(root:pc.Entity){
  const cache=new Map<string,pc.StandardMaterial>()
  function variant(original:pc.StandardMaterial,team:number){
    const key=[original.id,team].join('/')
    const cached=cache.get(key)
    if(cached)return cached
    const mat=original.clone()
    mat.shaderChunksVersion='2.25'
    const chunks=mat.getShaderChunks(pc.SHADERLANGUAGE_GLSL)
    chunks.set('combinePS',ink)
    if(team>=0)chunks.set('diffusePS',keeperCloth(team===1))
    mat.update()
    cache.set(key,mat)
    return mat
  }
  const parts=(root.findComponents('render') as pc.RenderComponent[]).flatMap(render=>{
    const name=render.entity.name
    const shirt=/^P\d+_(Body|Arm[LR])$/.test(name)
    return render.meshInstances.map(mesh=>({
      mesh,original:mesh.material as pc.StandardMaterial,id:Number(name[1]),shirt
    }))
  })
  let last=''
  return (green=-1,red=-1)=>{
    const key=green+'/'+red
    if(last===key)return
    last=key
    for(const {mesh,original,id,shirt} of parts){
      const team=shirt?(id===green?0:id===red?1:-1):-1
      mesh.material=variant(original,team)
    }
  }
}

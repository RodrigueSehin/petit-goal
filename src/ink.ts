import * as pc from 'playcanvas'
import { printing,personalize } from './shirtPrint.ts'
import { digits } from './digits.ts'
import { styleMesh } from './appearance.ts'
import { streetLegs } from './streetLegs.ts'
import { tankTop } from './tankTop.ts'
import { club, sideOf, matchShirts, paintDraft, lineupKey } from './squads.ts'
import { layout } from './layout.ts'
import { tissu } from './encre/tissu.ts'
import { yeux } from './encre/yeux.ts'
import { cheveux } from './encre/cheveux.ts'

// Trois chantiers ajoutent du shader chacun dans son module de src/encre/.
// Tant que ces modules sont vides, le texte du shader ne change pas.
const encres=[tissu,yeux,cheveux]
const inserer=(champ:'declarations'|'lumiere'|'couleur')=>encres.map(e=>e[champ]).join('')

// Les pigments viennent des sommets du GLB. On conserve les normales, les ombres,
// les plis et les déformations faciales calculés pour chaque image du jeu.
const ink=`
uniform float pgNight;${inserer('declarations')}
vec3 combineColor(vec3 albedo,vec3 sheenSpecularity,float clearcoatSpecularity) {
  vec3 n=normalize(litArgs_worldNormal);
  vec3 v=normalize(dViewDirW);
  float facing=max(0.,dot(n,v));
  float light=dot(dDiffuseLight,vec3(.35,.52,.13));
  float band=light*.77+.23*(.5+.5*dot(n,normalize(vec3(-.4,.88,.75))));${inserer('lumiere')}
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
  // Chaleur dans les ombres de peau, et reflet diffus près des pommettes.
  float warm=smoothstep(.011,.095,albedo.r-albedo.g)*smoothstep(-.009,.036,albedo.g-albedo.b);
  color+=warm*(vec3(.028,.006,.003)*(1.-fill)+vec3(.044,.025,.016)*bright*smoothstep(.48,.84,facing));
  // Le bord des boucles accroche la lumière en contre-jour.
  color+=smoothstep(.27,.79,band)*(1.-smoothstep(.21,.58,facing))*vivid*vec3(.035,.022,.051);
  color+=rim*vec3(.10,.055,.032)*smoothstep(.018,.095,value);
  // Préserver les contours dessinés et le blanc des yeux en contre-jour.
  color=mix(color,albedo*vec3(.53,.41,.63),1.-smoothstep(.006,.019,value));
  color=mix(color,max(color,albedo*.91),smoothstep(.69,.9,value));
  // Un liseré froid et un peu de lumière indirecte rendent les passes
  // lisibles la nuit, sans remonter toute la luminosité du terrain.
  color+=pgNight*(albedo*vec3(.26,.33,.37)+vec3(.12,.19,.25)
    *(1.-smoothstep(.29,.53,facing))*smoothstep(-.1,.59,n.y)*smoothstep(.007,.05,value));${inserer('couleur')}
  color=mix(color,vec3(.012,.005,.02),line*.96);
  return max(color,vec3(.0065,.003,.011));
}`

// L'ombre des paupières n'entre que dans le matériau de la peau : ses
// uniformes par personnage ne peuvent pas fuir vers un autre maillage.
const sansYeux=ink.replace(yeux.declarations,'').replace(yeux.couleur,'')

// Le maillot du gardien contraste avec celui de son équipe.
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
  let atlas:pc.Texture|undefined
  function variant(original:pc.StandardMaterial,team:number,print=false,skin=false){
    const key=[original.id,team,print,skin].join('/')
    const cached=cache.get(key)
    if(cached)return cached
    const mat=original.clone()
    mat.shaderChunksVersion='2.25'
    const chunks=mat.getShaderChunks(pc.SHADERLANGUAGE_GLSL)
    chunks.set('combinePS',skin?ink:sansYeux)
    for(const e of encres)for(const [nom,code] of Object.entries(e.morceaux))chunks.set(nom,code)
    if(print&&atlas){
      mat.diffuseMap=atlas
      mat.diffuseVertexColor=true
      // Maillot et short portent l'UV du patron : src/encre/tissu.ts y dessine les plis.
      mat.setDefine('TISSU_PATRON',true)
      chunks.set('diffusePS',printing)
    }else if(team>=0)chunks.set('diffusePS',keeperCloth(team===1))
    mat.update()
    cache.set(key,mat)
    return mat
  }
  const parts=(root.findComponents('render') as pc.RenderComponent[]).flatMap(render=>{
    const name=render.entity.name
    const match=/^P(\d+)_(.+)$/.exec(name)
    const id=match?Number(match[1]):-1,part=match?.[2]??''
    const cotton=/^(Body|Arm[LR]|Surface|(?:Jersey|Keeper|Shorts|Socks)(?:Low)?)$/.test(part)
    return render.meshInstances.map(mesh=>({
      mesh,render,part,original:mesh.material as pc.StandardMaterial,id,cotton,previous:'',
      legs:part.startsWith('Socks')?streetLegs(mesh,id,part.endsWith('Low')):undefined,
      paint:id<0?undefined:styleMesh(mesh,id,part),
      sleeves:part.startsWith('Jersey')?tankTop(mesh,id,part.endsWith('Low')):undefined
    }))
  })
  function paintTeam(pair:string,green:number,red:number){
    const tees=matchShirts()
    for(const p of parts){
      const {mesh,original,id,cotton,paint}=p
      const team=id<0||!cotton?-1:id===green?0:id===red?1:-1
      // La taille d'équipe change l'appartenance des corps : 3 contre 3 ou 6 contre 6.
      const palette=pair+'/'+layout.size+'/'+lineupKey()+'/'+team
      if(palette===p.previous)continue
      p.previous=palette
      // Le tampon de sommets distingue les plis du coton et les pigments de peau.
      // Sans accès au tampon, garder la variante classique du matériau.
      if(paint)paint(team!==-1,tees[sideOf(id)])
      p.sleeves?.(team!==-1)
      p.legs?.(team!==-1)
      const print=/^(Keeper|Jersey|Shorts)/.test(p.part)&&typeof document!=='undefined'
      if(p.part.startsWith('Jersey'))p.render.enabled=team===-1
      if(p.part.startsWith('Keeper'))p.render.enabled=team!==-1
      if(print){
        atlas??=digits(mesh.mesh!.device)
        personalize(mesh,id,team!==-1,p.part.startsWith('Shorts'))
      }
      mesh.material=variant(original,paint?-1:team,print,p.part==='Skin')
    }
  }
  let last=''
  return (green=-1,red=-1,draft?:[number,number])=>{
    const current=club(0).id+'/'+club(1).id
    const pair=draft?draft[0]+'/'+draft[1]:current
    const key=pair+'/'+layout.size+'/'+lineupKey()+'/'+green+'/'+red
    if(last===key)return
    // Uniquement quand la tenue change, sans valider l'affiche de l'aperçu.
    if(draft&&pair!==current)paintDraft(draft,()=>paintTeam(pair,green,red))
    else paintTeam(pair,green,red)
    last=key
  }
}

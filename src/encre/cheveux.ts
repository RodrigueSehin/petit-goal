// Cheveux : cartes de mèches, ombrage anisotrope dans le style du jeu.
// Point d'insertion du chantier « cheveux » dans le shader d'encre
// (src/ink.ts). Tout le GLSL est gardé par `#ifdef CHEVEUX` : seuls les
// matériaux de coiffure (variante créée par cheveuxMateriau) le compilent,
// les autres matériaux des personnages gardent le shader d'avant.
//
// Variables disponibles dans `lumiere` et `couleur` (voir combineColor) :
// n (normale monde), v (vers la caméra), facing, light, albedo, et `band`
// (ton de 0 à 1,3 que le dessin seuille en ombre, lumière et rehaut).
// `couleur` dispose en plus de fill, bright, value et de `color`.
// Préfixer chaque nom déclaré par « cheveux » pour éviter les collisions.
import * as pc from 'playcanvas'

// Reflet anisotrope dessiné. La forme classique (Kajiya et Kay, puis
// Scheuermann : tangente décalée le long de la normale, sin(T,H)^p) est
// seuillée en bande franche : |T'·H| < demi-largeur, sans puissance.
// Deux bandes : la principale glisse vers la pointe, la secondaire, teintée,
// vers la racine et varie d'une mèche à l'autre.
const declarations=`
#ifdef CHEVEUX
varying vec4 vCheveux;
uniform vec3 cheveuxSoleil;
uniform vec4 cheveuxReglage;
float cheveuxBande(vec3 t,vec3 n,vec3 h,float decale,float demi){
  float x=dot(normalize(t+decale*n),h);
  float aa=clamp(fwidth(x)*.9,.004,.09);
  return 1.-smoothstep(demi-aa,demi+aa,abs(x));
}
#endif`

const couleur=`
#ifdef CHEVEUX
  // vCheveux.w < 0 : coque d'encre, laissée au trait.
  if(vCheveux.w>=0.){
    vec3 cheveuxT=normalize(vCheveux.xyz+vec3(0.,1e-4,0.));
    vec3 cheveuxH=normalize(normalize(cheveuxSoleil)+v);
    float cheveuxJour=smoothstep(.4,.62,band);
    // Anneau anisotrope : en travers des mèches, là où la fibre est perpendiculaire au demi-vecteur.
    float cheveuxAnneau=cheveuxBande(cheveuxT,n,cheveuxH,-.1+.12*(vCheveux.w-.5),cheveuxReglage.y);
    // Liseré : le long de chaque mèche, sur le flanc tourné vers la lumière.
    float cheveuxFlanc=dot(n,cheveuxH)+.1*(vCheveux.w-.5);
    float cheveuxAa=clamp(fwidth(cheveuxFlanc)*.9,.004,.08);
    float cheveuxSeuil=1.-.55*cheveuxReglage.y;
    float cheveuxLisere=smoothstep(cheveuxSeuil-cheveuxAa,cheveuxSeuil+cheveuxAa,cheveuxFlanc);
    float cheveuxUn=max(cheveuxAnneau*smoothstep(.0,.25,dot(n,cheveuxH)),cheveuxLisere);
    float cheveuxDeux=cheveuxBande(cheveuxT,n,cheveuxH,.12,cheveuxReglage.y*1.6)*(1.-cheveuxUn);
    // Aplats : l'ombre reste teintée, la lumière garde la couleur de la mèche.
    vec3 cheveuxTon=albedo*mix(vec3(.58,.47,.7),vec3(1.2,1.09,1.14),fill);
    cheveuxTon*=vec3(1.)+bright*vec3(.3,.27,.22);
    cheveuxTon*=mix(vec3(1.),sunTint,.43);
    // Contre-jour : le bord des mèches accroche le ciel.
    cheveuxTon+=(albedo*.9+vec3(.012,.01,.02))*(1.-smoothstep(.2,.5,facing))*smoothstep(.3,.8,band)*cheveuxReglage.w;
    cheveuxTon+=cheveuxJour*cheveuxReglage.x*cheveuxUn*(albedo*1.25+vec3(.034,.029,.05));
    cheveuxTon+=cheveuxJour*cheveuxReglage.z*cheveuxDeux*vCheveux.w*albedo*.85;
    cheveuxTon+=pgNight*(albedo*vec3(.26,.33,.37)+vec3(.12,.19,.25)
      *(1.-smoothstep(.29,.53,facing))*smoothstep(-.1,.59,n.y)*smoothstep(.007,.05,value));
    #ifdef CHEVEUX_CARTES
    // Fibres sur carte : un trait de plume dans la teinte, sans reflet.
    cheveuxTon=albedo*mix(vec3(.7,.6,.8),vec3(1.15,1.05,1.1),fill)*mix(vec3(1.),sunTint,.43)
      +pgNight*albedo*vec3(.26,.33,.37);
    #endif
    color=cheveuxTon;
  }
#endif`

// Découpe des cartes par alpha-à-couverture : la couverture est resserrée sur
// un pixel (d'après la recette de Ben Golus, 2017), et compensée d'un quart
// par niveau de mip pour que les fibres fines ne s'effacent pas au loin.
// Sans anticrénelage multi-échantillon, le test alpha donne une découpe nette.
const decoupe=`
uniform float material_opacity;
uniform float material_alphaDitherScale;
void getOpacity() {
  dAlpha=material_opacity;
  #ifdef STD_OPACITY_TEXTURE
  vec2 cheveuxUv={STD_OPACITY_TEXTURE_UV};
  float cheveuxA=texture2DBias({STD_OPACITY_TEXTURE_NAME},cheveuxUv,{STD_TEXTURE_BIAS}).{STD_OPACITY_TEXTURE_CHANNEL};
  vec2 cheveuxTexel=cheveuxUv*256.;
  float cheveuxMip=max(0.,.5*log2(max(dot(dFdx(cheveuxTexel),dFdx(cheveuxTexel)),dot(dFdy(cheveuxTexel),dFdy(cheveuxTexel)))+1e-8));
  cheveuxA*=1.+.25*cheveuxMip;
  dAlpha*=clamp((cheveuxA-.45)/max(fwidth(cheveuxA),1e-4)+.5,0.,1.);
  #endif
}`

export const cheveux={
 /** Uniformes, varyings et fonctions GLSL, avant combineColor. */
 declarations,
 /** Dans combineColor, après le calcul de `band` et avant ses seuils : peut modifier `band`. */
 lumiere:``,
 /** Dans combineColor, avant le trait de silhouette et le retour : peut modifier `color`. */
 couleur,
 /** Autres morceaux de shader PlayCanvas à remplacer (nom → GLSL), posés sur chaque matériau des personnages. */
 morceaux:{} as Record<string,string>
}

// Réglage par famille : intensité de la bande principale, demi-largeur,
// intensité de la bande secondaire, contre-jour. Les cheveux crépus ont un
// reflet large et faible, les locks sont mates, la queue brille.
export const REFLETS:Record<string,number[]>={
  queue:[1,.15,.9,.7],court:[.7,.2,.45,.8],taper:[.75,.2,.5,.8],'crête':[.75,.2,.5,.8],
  tresses:[.62,.19,.45,.8],cornrows:[.6,.2,.4,.7],vanilles:[.58,.22,.4,.9],locks:[.4,.27,.2,.9],
  afro:[.34,.4,0,1.15],boucles:[.4,.36,.12,1.1],chignon:[.36,.4,0,1.1],couettes:[.36,.4,0,1.1],
}

// La tangente de la mèche arrive par un attribut propre et suit les os.
const sommetsDeclaration=`
attribute vec4 cheveux_fibre;
varying vec4 vCheveux;`
const sommetsFin=`
#ifdef NORMALS
  vCheveux=vec4(dNormalMatrix*cheveux_fibre.xyz,cheveux_fibre.w);
#else
  vCheveux=vec4(0.,1.,0.,cheveux_fibre.w);
#endif`

const variantes=[new WeakMap<pc.StandardMaterial,pc.StandardMaterial>(),new WeakMap<pc.StandardMaterial,pc.StandardMaterial>()]
const produites=new WeakSet<pc.StandardMaterial>()
/**
 * Variante « cheveux » d'un matériau d'encre : même dessin, plus le reflet
 * anisotrope et la tangente par sommet. Avec `atlas`, variante des cartes de
 * mèches : découpe par alpha-à-couverture, deux faces, pas de tri. Rend le
 * matériau tel quel s'il est déjà une variante.
 */
export function cheveuxMateriau(source:pc.StandardMaterial,atlas:pc.Texture|null=null){
  if(produites.has(source))return source
  const cache=variantes[atlas?1:0]
  let m=cache.get(source)
  if(!m){
    m=source.clone()
    m.name=source.name+(atlas?' mèches':' cheveux')
    m.shaderChunksVersion='2.25'
    const chunks=m.getShaderChunks(pc.SHADERLANGUAGE_GLSL)
    const encre=chunks.get('combinePS')
    if(encre)chunks.set('combinePS','#define CHEVEUX\n'+(atlas?'#define CHEVEUX_CARTES\n':'')+encre)
    chunks.set('litUserDeclarationVS',sommetsDeclaration)
    chunks.set('litUserMainEndVS',sommetsFin)
    m.setAttribute('cheveux_fibre',pc.SEMANTIC_ATTR13)
    m.setParameter('cheveuxSoleil',[-.4,.88,.75])
    m.setParameter('cheveuxReglage',REFLETS.court)
    if(atlas){
      chunks.set('opacityPS',decoupe)
      m.opacityMap=atlas
      m.opacityMapChannel='a'
      m.blendType=pc.BLEND_NONE
      m.alphaToCoverage=true
      m.alphaTest=.08
      m.depthWrite=true
      m.cull=pc.CULLFACE_NONE
      m.twoSidedLighting=true
    }
    m.update()
    cache.set(source,m)
    produites.add(m)
  }
  return m
}

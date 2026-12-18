// Tissu : plis de tension, ombres de contact, ouvertures lisibles.
// Point d'insertion du chantier « tenues » dans le shader d'encre
// (src/ink.ts).
//
// Variables disponibles dans `lumiere` et `couleur` (voir combineColor) :
// n (normale monde), v (vers la caméra), facing, light, albedo, et `band`
// (ton de 0 à 1,3 que le dessin seuille en ombre, lumière et rehaut).
// `couleur` dispose en plus de fill, bright, value et de `color`.
// Préfixer chaque nom déclaré par « tissu » pour éviter les collisions.

/** Nombre de bords de vêtement qu'un maillage peut recevoir en ombre. */
export const BORDS=6
/** Nom du paramètre : BORDS × 3 vec4, posés par src/tailoring.ts sur chaque maillage du personnage. */
export const PARAMETRE='tissuBords[0]'

// Ombre de contact. Un bord de vêtement est un disque : centre e (monde) et
// rayon e.w ; axe a qui entre dans le vêtement et longueur d'ombre a.w hors
// du vêtement ; axe transversal x et pli x.w, pour le V du col. `s` est la
// profondeur sous le bord : positive à l'intérieur (ombre entière, sur 22 cm
// au plus), de −a.w à 0 juste dehors (l'ombre que le bord porte sur le corps).
// Le ton passe sous le seuil d'ombre du dessin : bord net, pas de dégradé gris.
const declarations=`
uniform vec4 tissuBords[${BORDS*3}];
float tissuOmbre=0.;
float tissuContact(){
  float o=0.;
  for(int i=0;i<${BORDS};i++){
    vec4 e=tissuBords[3*i],a=tissuBords[3*i+1],x=tissuBords[3*i+2];
    vec3 d=vPositionW-e.xyz;
    float along=dot(d,a.xyz);
    float s=along+x.w*abs(dot(d,x.xyz));
    float r=length(d-a.xyz*along);
    o=max(o,step(1e-4,e.w)*(1.-smoothstep(e.w*.8,e.w,r))*smoothstep(-a.w,-.25*a.w,s)*(1.-smoothstep(.2,.24,s)));
  }
  return o;
}`
const lumiere=`
  tissuOmbre=tissuContact();
  band=mix(band,min(band,.34),tissuOmbre);`
// L'ombre de contact se voit aussi sur une face déjà à l'ombre (personnage à
// contre-jour, soit la moitié des plans de match) et sur un short blanc, que
// le dessin garde clair : elle multiplie la couleur finale, avec un bord net.
// Le fond d'une ouverture est encore plus sombre que l'ombre portée.
const couleur=`
  color*=mix(vec3(1.),vec3(.54,.48,.63),smoothstep(.5,.62,tissuOmbre));
  color*=1.-.2*smoothstep(.93,1.,tissuOmbre);`

export const tissu={
 /** Uniformes, varyings et fonctions GLSL, avant combineColor. */
 declarations,
 /** Dans combineColor, après le calcul de `band` et avant ses seuils : peut modifier `band`. */
 lumiere,
 /** Dans combineColor, avant le trait de silhouette et le retour : peut modifier `color`. */
 couleur,
 /** Autres morceaux de shader PlayCanvas à remplacer (nom → GLSL), posés sur chaque matériau des personnages. */
 morceaux:{} as Record<string,string>
}

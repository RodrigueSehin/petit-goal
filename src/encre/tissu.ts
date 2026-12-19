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
/** Plis de tension, posés sur chaque maillage : bras gauche en avant, bras
 * droit en avant, buste tourné (signé, vers la gauche du joueur en positif),
 * buste penché. De 0 à 1 (−1 à 1 pour le buste tourné). */
export const PLIS='tissuPlis'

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
  // Taille d'un pixel à l'écran, en mètres, à cet endroit : de loin, l'ombre
  // garde au moins 3,5 pixels de long, soit environ 2 pixels de bande nette,
  // comme un trait de dessin qui ne maigrit pas en s'éloignant.
  float px=length(fwidth(vPositionW));
  for(int i=0;i<${BORDS};i++){
    vec4 e=tissuBords[3*i],a=tissuBords[3*i+1],x=tissuBords[3*i+2];
    vec3 d=vPositionW-e.xyz;
    float along=dot(d,a.xyz);
    float s=along+x.w*abs(dot(d,x.xyz));
    float r=length(d-a.xyz*along);
    float l=max(a.w,3.5*px);
    o=max(o,step(1e-4,e.w)*(1.-smoothstep(e.w*.8,e.w,r))*smoothstep(-l,-.25*l,s)*(1.-smoothstep(.2,.24,s)));
  }
  return o;
}`
// Plis de tension dessinés (matériaux marqués TISSU_PATRON par src/ink.ts :
// maillot, maillot de gardien et short, seuls maillages à porter l'UV du
// patron en mètres : x vers la gauche du joueur, y en hauteur ;
// l'alpha du pigment vaut 1 au dos, 0,5 devant). Chaque pli est une onde le
// long du patron : l'ombre part d'un bord net et s'éteint, comme un pli dessiné.
// Le poids de chaque famille vient de la pose (src/tailoring.ts) : rien au repos.
const plis=`
uniform vec4 tissuPlis;
#ifdef TISSU_PATRON
float tissuOnde(float s,float poids){
  // Un pli : bord net du côté de la crête, ombre qui s'éteint sur la moitié du pas.
  float w=fract(s),aa=clamp(fwidth(s),.005,.25);
  return poids*smoothstep(0.,aa+.04,w)*(1.-smoothstep(.2,.55,w));
}
float tissuPlisOmbre(){
  vec2 p=vUv0;
  float dos=step(.72,vVertexColor.a),devant=step(.35,vVertexColor.a)*(1.-dos);
  float tronc=devant+dos,cote=dos>.5?-1.:1.;
  // Le numéro du dos garde sa lecture : plis atténués sur son cartouche.
  float numero=1.-.7*dos*(1.-smoothstep(.1,.15,abs(p.x)))*(1.-smoothstep(.13,.18,abs(p.y-1.172)));
  // Buste tourné : trois diagonales de l'épaule vers la hanche opposée, tous les 70 mm.
  float t=tissuPlis.z;
  float s=(p.y-1.+.9*sign(t)*cote*p.x)/.07;
  float zone=smoothstep(.99,1.06,p.y)*(1.-smoothstep(1.25,1.32,p.y))*(1.-smoothstep(.14,.21,abs(p.x)))*(1.-smoothstep(1.2,1.7,abs(s-2.2)));
  float o=tissuOnde(s,abs(t)*zone*tronc);
  // Bras en avant : plis de compression devant l'aisselle, tous les 50 mm,
  // et lignes de tension au dos, de l'omoplate vers la colonne.
  for(int k=0;k<2;k++){
    float sx=k==0?1.:-1.,poids=k==0?tissuPlis.x:tissuPlis.y,x=p.x*sx;
    float aisselle=smoothstep(.1,.16,x)*smoothstep(1.17,1.21,p.y)*(1.-smoothstep(1.28,1.31,p.y));
    o=max(o,tissuOnde((p.y-1.17)/.05,poids*aisselle*devant));
    float omoplate=smoothstep(.0,.05,x)*(1.-smoothstep(.15,.2,x))*smoothstep(1.16,1.22,p.y)*(1.-smoothstep(1.3,1.34,p.y));
    o=max(o,tissuOnde((p.y-1.2+.35*x)/.06,.8*poids*omoplate*dos));
    // Bras levé : le flanc se tend de l'aisselle à la taille, plis obliques
    // qui descendent vers le milieu, devant et dos (touche, sprint).
    float flanc=smoothstep(.09,.15,x)*smoothstep(.99,1.04,p.y)*(1.-smoothstep(1.2,1.25,p.y));
    o=max(o,tissuOnde((p.y-1.+.6*(x-.12))/.055,poids*flanc*tronc));
  }
  // Buste penché : deux plis de compression en travers du ventre.
  float ventre=smoothstep(1.03,1.07,p.y)*(1.-smoothstep(1.15,1.19,p.y))*(1.-smoothstep(.1,.17,abs(p.x)));
  o=max(o,tissuOnde((p.y-1.05+.08*p.x*p.x/.02)/.055,tissuPlis.w*ventre*devant));
  return o*numero;
}
#else
float tissuPlisOmbre(){return 0.;}
#endif`
const lumiere=`
  tissuOmbre=tissuContact();
  band=mix(band,min(band,.34),tissuOmbre);`
// L'ombre de contact se voit aussi sur une face déjà à l'ombre (personnage à
// contre-jour, soit la moitié des plans de match) et sur un short blanc, que
// le dessin garde clair : elle multiplie la couleur finale, avec un bord net.
// Le fond d'une ouverture est encore plus sombre que l'ombre portée.
const couleur=`
  color*=mix(vec3(1.),vec3(.38,.34,.5),smoothstep(.5,.62,tissuOmbre));
  color*=1.-.5*smoothstep(.93,1.,tissuOmbre);
  color*=mix(vec3(1.),vec3(.5,.46,.62),tissuPlisOmbre());`

export const tissu={
 /** Uniformes, varyings et fonctions GLSL, avant combineColor. */
 declarations:declarations+plis,
 /** Dans combineColor, après le calcul de `band` et avant ses seuils : peut modifier `band`. */
 lumiere,
 /** Dans combineColor, avant le trait de silhouette et le retour : peut modifier `color`. */
 couleur,
 /** Autres morceaux de shader PlayCanvas à remplacer (nom → GLSL), posés sur chaque matériau des personnages. */
 morceaux:{} as Record<string,string>
}

// Yeux : ombre des paupières sur le globe, blanc de l'œil qui prend l'ombre
// du visage. Point d'insertion du chantier « visage et yeux » dans le shader
// d'encre (src/ink.ts).
//
// Les sommets du globe sont marqués par l'alpha de leur couleur (64/255 à
// gauche, 128/255 à droite, voir scripts/orbit.mjs). Le regard
// (src/expression.ts) donne au maillage de la peau, par personnage, le repère
// monde de chaque orbite et la hauteur courante des deux paupières : l'ombre
// tient donc à l'orbite, pas au globe qui tourne, et elle multiplie ce
// qu'elle recouvre (l'iris fonce sous la paupière). Sans ces uniformes
// (maillots, cheveux, autres maillages) le calcul vaut 1.
//
// Variables disponibles dans `lumiere` et `couleur` (voir combineColor) :
// n (normale monde), v (vers la caméra), facing, light, albedo, et `band`
// (ton de 0 à 1,3 que le dessin seuille en ombre, lumière et rehaut).
// `couleur` dispose en plus de fill, bright, value et de `color`.
// Préfixer chaque nom déclaré par « yeux » pour éviter les collisions.

/** Géométrie des paupières. Mêmes nombres que `orbite` dans scripts/orbit.mjs
 * (égalité contrôlée par tests/visages.test.mjs). */
export const orbite={
 recul:.011,
 demi:.063,pente:.009,base:-.004,
 haut:.0285,bas:.026,galbeHaut:.72,galbeBas:.65,nuance:.5,
 suiviHaut:.0097,suiviBas:.0064,
 trancheHaut:.002,trancheBas:.003,
 iris:.388,lisere:.436,
 fullness:[.97,1.11,1,.92,1.08,1.04,.95,1.1]
}
/** Ombre portée par la paupière supérieure, en mètres sous son bord au milieu
 * de l'œil (les deux bandes se resserrent vers les coins), et facteurs
 * appliqués à la couleur, en lumière linéaire. */
export const ombre={bande1:.0065,bande2:.016,facteur1:.5,facteur2:.8,dessous:.004,facteurDessous:.88,coins:.85,
 /** Blanc de l'œil dans l'ombre du visage, en part de son albédo. */
 blancOmbre:[.72,.68,.8],blancLumiere:[1,.96,.94]}
const f=(v:number)=>v.toFixed(5)
const vec=(v:number[])=>'vec3('+v.map(f).join(',')+')'
export const yeux={
 /** Uniformes, varyings et fonctions GLSL, avant combineColor. */
 declarations:`
uniform vec3 yeuxOL;
uniform vec3 yeuxOR;
uniform vec3 yeuxXL;
uniform vec3 yeuxXR;
uniform vec3 yeuxY;
uniform vec4 yeuxPli;
uniform vec4 yeuxEtat;`,
 /** Dans combineColor, après le calcul de `band` et avant ses seuils : peut modifier `band`. */
 lumiere:``,
 /** Dans combineColor, avant le trait de silhouette et le retour : peut modifier `color`. */
 couleur:`
  {
    // 1 sur le globe d'un maillage qui a reçu le repère de ses orbites.
    float yeuxMarque=vVertexColor.a;
    float yeuxActif=step(yeuxMarque,.75)*step(1e-6,dot(yeuxY,yeuxY));
    float yeuxGauche=step(yeuxMarque,.375);
    vec3 yeuxD=vPositionW-mix(yeuxOR,yeuxOL,yeuxGauche);
    float yeuxU=dot(yeuxD,mix(yeuxXR,yeuxXL,yeuxGauche));
    float yeuxH=dot(yeuxD,yeuxY);
    float yeuxG=max(0.,1.-yeuxU*yeuxU);
    float yeuxBase=${f(orbite.pente)}*(2.*yeuxGauche-1.)*yeuxU+(${f(orbite.base)});
    float yeuxClos=mix(yeuxEtat.y,yeuxEtat.x,yeuxGauche);
    vec2 yeuxOuvert=mix(yeuxPli.zw,yeuxPli.xy,yeuxGauche);
    float yeuxHaut=yeuxBase+yeuxOuvert.x*pow(yeuxG+1e-4,${f(orbite.galbeHaut)})-yeuxClos*(.004*yeuxG+.001);
    float yeuxBas=yeuxBase-yeuxOuvert.y*pow(yeuxG+1e-4,${f(orbite.galbeBas)})-yeuxClos*(.004*yeuxG-.001);
    float yeuxAA=fwidth(yeuxH)*.75+.0003;
    float yeuxSous=yeuxHaut-yeuxH;
    float yeuxSerre=.4+.6*yeuxG;
    float yeuxB1=${f(ombre.bande1)}*yeuxSerre,yeuxB2=${f(ombre.bande2)}*yeuxSerre;
    float yeuxOmbre=mix(${f(ombre.facteur1)},mix(${f(ombre.facteur2)},1.,smoothstep(yeuxB2-yeuxAA,yeuxB2+yeuxAA,yeuxSous)),
      smoothstep(yeuxB1-yeuxAA,yeuxB1+yeuxAA,yeuxSous));
    yeuxOmbre*=mix(${f(ombre.facteurDessous)},1.,smoothstep(${f(ombre.dessous)}-yeuxAA,${f(ombre.dessous)}+yeuxAA,yeuxH-yeuxBas));
    yeuxOmbre*=mix(${f(ombre.coins)},1.,smoothstep(.02,.3,yeuxG));
    // Le blanc suit l'ombre du visage au lieu de rester à 91 % de son albédo.
    float yeuxBlanc=yeuxActif*smoothstep(.42,.66,value);
    float yeuxJour=smoothstep(.3,.62,band);
    color=mix(color,albedo*mix(${vec(ombre.blancOmbre)},${vec(ombre.blancLumiere)},max(yeuxJour,.7*yeuxEtat.z))*mix(vec3(1.),sunTint,.3)*(1.+.16*yeuxEtat.z)
      +pgNight*albedo*vec3(.16,.2,.23),yeuxBlanc);
    // Ombre teintée comme celles du dessin : un peu plus froide que la surface.
    // yeuxEtat.z : allègement de l'ombre quand la caméra est loin ou en plongée.
    float yeuxPart=yeuxActif*(1.-yeuxOmbre)*(1.-yeuxEtat.z);
    color*=mix(vec3(1.),vec3(.94,.86,1.),min(1.,yeuxPart*1.6))*(1.-yeuxPart);
  }`,
 /** Autres morceaux de shader PlayCanvas à remplacer (nom → GLSL), posés sur chaque matériau des personnages. */
 morceaux:{} as Record<string,string>
}

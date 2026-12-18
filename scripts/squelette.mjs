// Squelette 0.10 des personnages : la seule table des os, lue par le
// compilateur du modèle, les échantillonneurs et les tests.
// Chaque os est placé par rapport à un repère (`ancre`) qui est son parent
// d'avant la 0.10, pour que sa position monde au repos reste la même au bit
// près. Seuls le parent, et donc la translation locale, changent.
// Mètres, Y vers le haut, Z vers l'avant, gauche du personnage en +X.

// Articulation sterno-claviculaire, depuis `Chest` : près de l'axe, à la
// hauteur de la clavicule sculptée (1,355 m), au tiers avant du thorax.
export const CLAVICULE=[.025,.065,.03]
// Part de la torsion du bras reçue par la calotte de l'épaule, et parts de
// la pronation reçues le long de l'avant-bras (`Forearm` 0, `Hand` 1).
export const TORSION={bras:.25,avantBras:[1/3,2/3]}
export const MAIN=[.02,-.226,.025]

/** Liste ordonnée : `cle`, `parent`, `ancre`, `decalage` depuis l'ancre, et
 * `nom` du nœud quand il diffère de la clé (tête et cheveux). */
export function squelette(delta,prefixe=''){
 const os=[]
 const add=(cle,parent,decalage=[0,0,0],ancre=parent,nom=cle)=>os.push({cle,parent,ancre,decalage,nom})
 add('Body','Root',delta('Body'))
 add('Pelvis','Body')
 add('Spine','Body',[0,.16,0])
 add('Chest','Spine',[0,.22,0])
 // Le bas du maillot d'un bloc. Identité au repos : sans pilote, les huit
 // ourlets se comportent comme avant.
 add('Drape','Body',[0,.309,0])
 for(let k=0;k<8;k++){
  const a=Math.PI*k/4
  add('Hem'+k,'Drape',[.224*Math.sin(a),.309,.149*Math.cos(a)],'Body')
  add('Hem'+k+'Tip','Hem'+k,[.016*Math.sin(a),-.128,.014*Math.cos(a)])
 }
 for(const [s,x] of [['L',1],['R',-1]]){
  add('Thigh'+s,'Pelvis',delta('Thigh'+s),'Body');add('Shin'+s,'Thigh'+s,delta('Shin'+s))
  add('Foot'+s,'Shin'+s,[0,-.391,0]);add('Toe'+s,'Foot'+s,[0,-.055,.12])
  add('Short'+s,'Thigh'+s,[.017*x,-.11,.082])
  add('Rear'+s,'Thigh'+s,[.017*x,-.11,-.079])
  add('Clavicle'+s,'Chest',[CLAVICULE[0]*x,CLAVICULE[1],CLAVICULE[2]])
  add('Arm'+s,'Clavicle'+s,delta('Arm'+s),'Body')
  // Feuille à l'épaule, sur l'axe du bras : elle retient la torsion.
  add('ArmTwist'+s,'Arm'+s)
  add('Forearm'+s,'Arm'+s,delta('Forearm'+s))
  // Feuilles au tiers et aux deux tiers de l'axe coude → poignet.
  TORSION.avantBras.forEach((f,i)=>add('ForearmTwist'+(i+1)+s,'Forearm'+s,[MAIN[0]*x*f,MAIN[1]*f,MAIN[2]*f]))
  add('Hand'+s,'Forearm'+s,[MAIN[0]*x,MAIN[1],MAIN[2]])
  add('Cuff'+s,'Forearm'+s,[.016*x,-.061,.02])
  add('Sleeve'+s,'Arm'+s,[.03*x,-.023,0])
 }
 add('Neck','Chest',[0,.477,.006],'Body')
 add('Head','Neck',delta('Head'),'Body',prefixe+'Head')
 // Os de tissu du haut du corps, sans poids à l'étape du squelette.
 for(const [s,x] of [['L',1],['R',-1]]){
  add('Yoke'+s,'Chest',[.105*x,.1,0])
  add('Back'+s,'Chest',[.09*x,.01,-.125])
 }
 add('Collar','Chest',[0,.102,.012])
 add('Bib','Chest',[0,-.03,.135])
 return os
}

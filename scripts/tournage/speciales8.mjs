// Prises B, de 22 à 38 secondes. Les visées ne modifient que le dernier
// pas de charge. Le vol et la parade se jouent intégralement dans Match.
const takes=[
  ['Tonnerre',0,3,'chezln','day',0,3,2,14291013,-1,'side',[5.7,1.56,-3.45,44,1.02],
    'LN ouvre sur sa foudre jaune. Le tir monte sous la transversale au second poteau.'],
  ['Feuille morte',1,2,'biyem','day',1,6,2.5,4252886,-.8,'wide',[5.9,3.8,-1.5,44,.92],
    'Les pétales roses de Mélissa redescendent derrière le gardien.'],
  ['Rabona',7,6,'buenos','afternoon',0,7,3.7,20738861,-1,'side',[5.7,3.25,-5.4,43,.87],
    'Le trois quarts dégage la jambe croisée de Tano et suit les croix bleu ciel au-dessus du plongeon.'],
  ['Bico',6,8,'rio','afternoon',0,0,-1.2,13411761,1,'game',null,
    'La vue de jeu montre toute la course du pointu vert de Zeca et son retour après le premier poteau.'],
  ['Boulè',2,5,'douala','afternoon',1,4,2.2,5571764,-1,'low',[5.4,1.35,-2.4,42,.84],
    'La gerbe turquoise de Naomi marque un rebond avant la parade au ras du sol.'],
  ['Tiraggiro',8,9,'naples','afternoon',0,3,-4,1468588,1,'game',null,
    'La vue du dessus révèle toute la courbure de la torsade de Ciro au second poteau.'],
  ['Chute de la Lobé',4,0,'kribi','afternoon',0,2.5,-2.7,3446905,1,'wide',[7.8,1.9,-3.1,42,1.32],
    'Le cadre laisse monter le trait de pluie de Manou au-dessus du but avant la chute.'],
  ['Trivela',10,1,'tokyo','dusk',0,3.5,2.4,30996801,-1,'side',[5.5,1.7,-4.2,41,.91],
    'Le S violet de Sōta répond aux néons d’Ikebukuro et termine dans les filets.']
]

export const shots=takes.map(([special,home,guest,stadium,light,actor,x,z,seed,aim,view,lens,reason],i)=>{
  const release=home===6?111:117
  const press=release-(home===6?29:69)
  const [distance,height,dx,fov,aimY]=lens??[]
  // À Naples et Kribi, finir sur le contact du filet avant que l’étoile ne passe devant le ballon.
  const rate=stadium==='naples'||stadium==='kribi'?1.8:2
  return {id:'b0'+(i+1),section:'specials',frames:120,special,reason,seed,teams:[home,guest],stadium,light,
    view,camera:lens?{distance,height,dx,fov,aimY}:{},offset:0,rate,actor,start:[x,z],dual:false,
    // Laisser libre le couloir entre la caméra latérale et le ballon.
    put:{3:{x:4,z:-7},4:view==='game'?{x:13,z:9}:z>0&&!actor?{x:-4,z:12}:{x:1,z:11},
      7:home===2?{x:5,z:-12}:{x:12,z:-10},6:{x:-1,z:6},[actor?0:1]:{x:-1,z:-6}},
    state:{age:1},keys:[[0,release,{x:1}],[press,release+1,{shootHeld:true}],
      [press,press+1,{shoot:true}],[release,release+1,{x:1,z:aim}]],away:[]}
})

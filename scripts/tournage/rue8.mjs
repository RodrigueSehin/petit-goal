// Deux pilotes pour bloquer les interventions adverses sans modifier la physique.
// Les horodatages sont des pas de 1/120 s, début inclus et fin exclue.
const base={light:'day',teams:[0,1],stadium:'biyem',dual:true,actor:0,offset:0,rate:1.5,state:{age:1},away:[]}
const opening={
  ...base,id:'a01',section:'opening',frames:240,light:'dusk',stadium:'chezln',
  reason:'Le cuir et les appuis de LN à hauteur du ballon ouvrent le film. Son Tonnerre trace une ligne de lumière vers la lucarne.',
  view:'macro',camera:{distance:1.55,height:.27,dx:.37,fov:36,aimY:.28},
  rate:1,start:[-1.35,-1],seed:1102,
  put:{0:{vx:2.3},3:{x:2,z:-6},4:{x:4,z:7},7:{x:8,z:-8}},
  keys:[[0,250,{x:1,sprint:true}],[91,92,{shoot:true}],[91,161,{shootHeld:true}],[160,161,{z:.28}]]
}
const triangle={
  ...base,id:'a02',section:'street',frames:300,rate:1.25,view:'game',camera:{},
  reason:'Chez Mado de jour, la première passe de LN lance un appel. Aïcha lui remet le ballon et LN sert Nono. La vue du jeu laisse lire les trois trajectoires.',
  start:[-7,2],seed:8302,
  put:{1:{x:3,z:-6},6:{x:-1,z:6},3:{x:1,z:-8},4:{x:17,z:-4},7:{x:19,z:0}},
  keys:[[0,28,{x:1}],[28,29,{pass:true,callRun:true,x:1,z:-1}],[29,204,{x:1,z:.6}],[53,54,{pass:true}],
    [204,252,{x:1}],[252,253,{x:.85,z:1,pass:true}],[253,620,{x:1}]]
}
const run={
  ...base,section:'street',frames:80,view:'low',offset:18,
  put:{3:{x:8,z:-9},4:{x:14,z:-3},7:{x:11,z:9}},
  keys:[[0,145,{x:1,sprint:true}]]
}
function skill(id,kind,stadium,teams,d,z,view,camera,reason){
  return {...base,id,section:'skills',frames:90,reason,view,camera,teams,stadium,seed:584,start:[0,0],
    put:{0:{vx:3.8},4:{x:8,z:-7},7:{x:14,z:8},3:{x:d,z,fx:-1,fz:0}},
    keys:[[0,150,{x:1}],[19,20,kind==='cut'?{flick:{x:-1,z:.12}}:{gesture:kind}],
      [kind==='spin'?88:68,150,{x:1,z:kind==='cut'?1:.6,sprint:true}]]}
}
export const shots=[
  opening,triangle,
  {...triangle,id:'a03',offset:375,frames:80,rate:1,view:'low',
    reason:'Raccord à la même foulée de Nono, en ne gardant que le jeu de jambes et le cuir.',
    camera:{distance:2.47,height:.32,dx:.78,fov:37,aimY:.48}},
  {...run,id:'a04',teams:[4,10],actor:1,stadium:'kribi',start:[-5,2],seed:2204,
    reason:'Le contrechamp bas de Nadia sur le sable clair souligne les poussières soulevées par la course.',
    camera:{distance:2.65,height:.52,dx:-1.05,fov:39,aimY:.54}},
  {...run,id:'a05',teams:[2,0],stadium:'douala',start:[-6.95,6.1],seed:2205,
    reason:'Le ballon traverse la flaque du Camp TSF. Les éclaboussures bleues tranchent avec les grains de sable.',
    camera:{distance:2.56,height:1.25,dx:.89,fov:40,aimY:.43}},
  skill('a06','cut','biyem',[0,1],1.80,-.66,'game',{},
    'Le premier duel en vue de jeu permet de lire le demi-tour, puis la sortie du crochet vers le bas du terrain.'),
  skill('a07','step','paris',[5,9],1.91,-.73,'side',{distance:3.76,height:1.3,dx:1.08,fov:40,aimY:.78},
    'Le trois-quarts dégage les deux pieds d’Issa et la fausse piste offerte au défenseur sous le métro.'),
  skill('a08','spin','rio',[6,5],1.85,-.73,'side',{distance:.73,height:4.85,dx:.11,fov:37,aimY:.43},
    'La caméra plonge sur le tour complet de Zeca et le chemin circulaire du ballon.'),
  skill('a09','bridge','buenos',[7,8],2.2,-.01,'low',{distance:3.42,height:.64,dx:1.65,fov:40,aimY:.68},
    'Tano glisse le ballon au ras du défenseur. La sortie accélère le mouvement de gauche à droite.'),
  skill('a10','fake','chezln',[1,0],1.8,-.74,'game',{},
    'La vue de match permet de suivre la feinte de Loïc, le défenseur pris à contre-pied puis l’espace gagné.'),
  {...base,id:'a11',section:'skills',frames:90,seed:5072,start:[1,0],
    reason:'Le duel se termine par un saut. Le travelling garde la glissade et le ballon soulevé dans le même cadre.',
    view:'side',camera:{distance:4.46,height:1.20,dx:1.24,fov:38,aimY:.86},
    put:{0:{vx:3.8},4:{x:6,z:-8},7:{x:10,z:8},3:{x:2.45,z:-3.15,fx:0,fz:1,vz:5.4}},
    keys:[[0,180,{x:1}],[29,30,{swap:true}]],away:[[0,76,{sprint:true,z:1}],[35,36,{shoot:true}]]}
]

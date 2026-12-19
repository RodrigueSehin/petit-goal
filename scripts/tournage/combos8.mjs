// 38–46 s. La diagonale, les deux relais et le tir sont calculés par le match.
function combination(id,club,seed,stadium,light,x,z,keys,reason){
  const direct=club===5
  return {id,section:'combos',frames:direct?120:180,reason,seed,teams:[club,direct?6:1],stadium,light,
    view:club===10?'wide':'game',camera:club===10?{distance:6.2,height:5.9,dx:-8.2,fov:43,aimY:.77}:{},
    offset:0,rate:direct?2:1,actor:0,start:[x-5,z+3],dual:false,
    put:{1:{x,z},6:direct?{x:-2,z:8}:club===0?{x:10,z:-3}:{x:x-1,z:z+6},3:{x:12,z:-7},4:{x:11,z:10},7:{x:6,z:-7}},
    state:{age:1,meter:[direct?0:30,0]},keys,away:[]}
}

// 46–52 s. L'adversaire conduit la balle, le camp filmé arme sa parade par
// un maintien de 70 pas. Les deux commandes empruntent la vraie jauge de tir.
function save(id,club,seed,stadium,light,x,z,aim,camera,reason){
  return {id,section:'keepers',frames:120,reason,seed,teams:[club,1],stadium,light,
    view:'side',camera,offset:66,rate:1,actor:0,start:[-9,-7],dual:true,
    put:{3:{x,z,fx:-1,fz:0,think:5},1:{x:-7,z:10.5},6:{x:-6,z:-8},4:{x:-9,z:9.5},7:{x:-8,z:-7}},
    state:{age:1,owner:3,ball:{x:x-.61,z,y:.18,vx:0,vz:0,vy:0}},
    keys:[[0,1,{shoot:true}],[0,70,{shootHeld:true}]],
    away:[[0,96,{x:-1}],[96,97,{x:-1,z:aim,shoot:true}]]}
}

export const shots=[
  combination('c01',5,12,'paris','afternoon',8.5,1.85,
    [[0,96,{x:.78,z:-.28}],[96,97,{pass:true}],[114,115,{shoot:true}]],
    'Sur le bitume de Dupleix, Cléo reprend la passe d’Issa en première intention. Le dessus révèle le lien.'),
  combination('c02',0,12,'biyem','afternoon',10,-1.35,
    [[0,56,{x:.79}],[56,57,{team:true}]],
    'Le Triangle du Bloc se lit en entier. Aïcha remet dans la course de Nono qui finit en première intention.'),
  combination('c03',10,3,'tokyo','dusk',8,-1.35,
    [[0,35,{x:.79}],[35,36,{team:true}]],
    'Les deux remises inversées de Néon dessinent le zigzag de Tokyo avant l’extérieur du pied.'),
  save('c04',4,6,'kribi','afternoon',-9.5,-1.7,0,
    {distance:5.5,height:1.53,dx:4.7,fov:42,aimY:.83},
    'Le Filet de pêcheur de Cédric se tend derrière ses épaules. La frappe croisée reste dans ses mains.'),
  save('c05',6,86,'rio','afternoon',-9,1.6,.26,
    {distance:4.9,height:3.4,dx:3.9,fov:43,aimY:.57},
    'Une vue plus haute découvre les aimants au sol d’Ímã et le retour du ballon vers Cauê.'),
  save('c06',3,13,'london','dusk',-9.6,.8,-.82,
    {distance:-4.7,height:1.19,dx:4.4,fov:42,aimY:.88},
    'Les ailes d’Armel soulignent sa Grande envergure. La frappe est détournée à bout de bras.'),
  {id:'c07',section:'keepers',frames:120,reason:'À Naples, le penalty de mi-hauteur force Finn à plonger. La parade renvoie le ballon dans la surface.',
    seed:21,teams:[8,9],stadium:'naples',light:'dusk',view:'penalty',camera:{fov:35},offset:913,rate:1.7,
    keys:[[913,914,{shot:{u:-.76,v:.5,power:.65,type:'placed',delayAfterWhistle:1}}]],away:[]}
]

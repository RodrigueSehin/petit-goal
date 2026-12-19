// Une course de gauche à droite raccorde les terrains puis lance LN.
const lieux=[
  ['kribi',4,0.5, 'Sable et écume au départ du voyage.'],
  ['rio',6,0.56,'Le béton peint prolonge la course au soleil.'],
  ['paris',5,0.67,'Le viaduc répond aux horizontales du terrain.'],
  ['london',9,0.84,'Les projecteurs prennent le relais sur la cage.'],
  ['tokyo',10,1,'Le toit de nuit annonce les lumières de la finale.']
]
const score={time:177.3,elapsed:21276,score:[1,1]}
const duel={
  section:'final',teams:[0,2],cupRound:2,seed:311,stadium:'chezln',light:'dusk',actor:0,start:[0,-2],
  state:score,put:{3:{x:-3,z:-6},4:{x:0,z:8},7:{x:-2,z:8}},
  keys:[[0,320,{x:1,sprint:true}],[158,159,{shoot:true}],[158,228,{shootHeld:true}],[227,228,{z:1}]]
}
export const shots=[
 ...lieux.map(([stadium,id,light,reason],i)=>({id:'d0'+(i+1),section:'stadiums',reason,teams:[id,2],
   view:'wide',stadium,light,seed:5244+i,offset:20,frames:60,rate:2,actor:0,start:[-5,-4],
   keys:[[0,160,{x:1,z:-.075,sprint:true}]],put:{1:{x:6,z:-10},3:{x:-7,z:-2},4:{x:5,z:4},7:{x:9,z:-6}},
   camera:{distance:9.4,height:1.48,dx:-2.8,aimY:1.93,fov:33}})),
 {...duel,id:'d06',view:'game',offset:0,rate:2,frames:90,reason:'Les Mboms remontent à égalité, la dernière course se lit du dessus.'},
 {...duel,id:'d07',view:'low',offset:180,rate:1,frames:60,reason:'Le ralenti commence à la prise d’appui de LN.',camera:{distance:3.92,height:.63,dx:1.25,fov:43}},
 {...duel,id:'d08',view:'back',offset:240,rate:1,frames:42,reason:'Le sillage relie le pied de LN au gardien de New Bell.',camera:{distance:4.7,height:1.62,dx:1.8,fov:42}},
 {...duel,id:'d09',view:'net',offset:282,rate:1,frames:48,reason:'La poche du filet cède et le but décisif allume la tribune.'},
 {...duel,id:'d10',view:'cheer',offset:373,rate:2,frames:60,reason:'Les trois joueurs de champ fêtent le but, le gardien garde son poste.'},
 {...duel,id:'d11',view:'cup',offset:0,rate:2,frames:120,begin:2.18,reason:'Le capitaine soulève la coupe devant le public de Chez LN.'}
]

// Le libellé appartient à la présentation. Seul l’identifiant traverse le réseau.
// a et b définissent le ralentissement au sol en m/s² : a × vitesse + b.
// Le rebond est une fraction de la vitesse d'impact verticale, la course un multiplicateur.
type Profile = {
  id:string; name:string; city:string; country:string; surface:string; description:string; home:string; color:string
  a:number; b:number; rebound:number; run:number; fence:number
  post:string; net:string; soil:string; light:string; elevation:number; dusk:number
}
export const STADIUMS = [
  {id:'biyem',name:'Chez Mado',city:'Yaoundé',country:'Cameroun',surface:'Latérite et herbe',
   description:'Au pied des manguiers de Biyem-Assi.',home:'Verts et Rouges',color:'#258974',
   a:.30,b:1.7,rebound:.46,run:1,fence:0,post:'#fff7df',net:'#fffde9',soil:'#b57748',light:'#ffe2b6',elevation:48,dusk:0},
  {id:'douala',name:'Camp TSF',city:'Douala',country:'Cameroun',surface:'Terre humide',
   description:'À New Bell, les flaques freinent le ballon.',home:'Camarons de New Bell',color:'#cb543b',
   a:.34,b:1.9,rebound:.39,run:1,fence:0,post:'#b46b36',net:'#55d77f',soil:'#976347',light:'#ffdbb3',elevation:38,dusk:.16},
  {id:'dschang',name:'Le marché A',city:'Dschang',country:'Cameroun',surface:'Herbe rase',
   description:'Un matin frais au bord du lac.',home:'Les Pins de Foréké',color:'#398763',
   a:.33,b:1.8,rebound:.43,run:1,fence:0,post:'#fffad2',net:'#ffeeb5',soil:'#618344',light:'#f6f7ff',elevation:34,dusk:0},
  {id:'kribi',name:'Chutes de la Lobé',city:'Kribi',country:'Cameroun',surface:'Sable',
   description:'Des courses plus lentes et un rebond court.',home:'Piroguiers de la Lobé',color:'#188ba9',
   a:.53,b:3.3,rebound:.23,run:.9,fence:0,post:'#dcab6c',net:'#d8f6ef',soil:'#dfad74',light:'#ffd091',elevation:27,dusk:.29},
  {id:'paris',name:'Dupleix',city:'Paris',country:'France',surface:'Bitume',
   description:'Sous le métro aérien, le ballon fuse.',home:'Les Rames de Dupleix',color:'#388c97',
   a:.21,b:1.06,rebound:.66,run:1,fence:0,post:'#d6e6df',net:'#b7e8ed',soil:'#555c6a',light:'#ffd4b1',elevation:32,dusk:.32},
  {id:'rio',name:'Cantagalo',city:'Rio de Janeiro',country:'Brésil',surface:'Béton',
   description:'Sur les hauteurs entre colline et océan.',home:'Pé no Chão do Cantagalo',color:'#f18429',
   a:.22,b:1.22,rebound:.63,run:1,fence:0,post:'#ffc040',net:'#f8edcc',soil:'#9c9283',light:'#ffda96',elevation:40,dusk:.2},
  {id:'naples',name:'Quartieri Spagnoli',city:'Naples',country:'Italie',surface:'Pavés',
   description:'Un rebond imprévisible entre les balcons.',home:'Vicolo Azzurro',color:'#278dd1',
   a:.26,b:1.45,rebound:.56,run:1,fence:0,post:'#e4ecf6',net:'#8fd9ff',soil:'#756c68',light:'#ffedc0',elevation:62,dusk:.07},
  {id:'buenos',name:'Villa Fiorito',city:'Buenos Aires',country:'Argentine',surface:'Terre sèche',
   description:'Un potrero entre murs de brique et colectivos.',home:'Los Pibes de Larrazábal',color:'#a04050',
   a:.31,b:1.93,rebound:.40,run:1,fence:0,post:'#efe9cc',net:'#fbe4ca',soil:'#bd8652',light:'#ffdfac',elevation:45,dusk:.08},
  {id:'london',name:'Peckham',city:'Londres',country:'Angleterre',surface:'Béton en cage',
   description:'Joue en appui sur les grilles de la cage.',home:'Peckham Park Rovers',color:'#e16d31',
   a:.22,b:1.15,rebound:.64,run:1,fence:.76,post:'#ff862a',net:'#eee1d1',soil:'#566469',light:'#d0e6ff',elevation:36,dusk:.14},
  {id:'tokyo',name:'Ikebukuro',city:'Tokyo',country:'Japon',surface:'Gazon synthétique',
   description:'Futsal sur le toit sous les néons.',home:'Okujō FC',color:'#d64996',
   a:.28,b:1.56,rebound:.49,run:1,fence:0,post:'#ffedf7',net:'#ffbadd',soil:'#176c74',light:'#fdbedf',elevation:33,dusk:.68}
] as const satisfies readonly Profile[]
export type StadiumId=typeof STADIUMS[number]['id']
export type Stadium=typeof STADIUMS[number]
export function stadiumById(id?:string):Stadium {
  return STADIUMS.find(s=>s.id===id)??STADIUMS[0]
}
export function chooseStadium(id:StadiumId|'random'):StadiumId{
  return (id==='random'?STADIUMS[Math.floor(Math.random()*STADIUMS.length)]:stadiumById(id)).id
}

// Le dessin du sol et la simulation partagent ces ellipses, en mètres sur les deux formats.
export const puddles=[[-9.1,-4.6,2.3,.88],[-3.8,6.1,1.54,.92],[4.7,-6.9,1.9,1.1],[11.6,1.7,2.15,.91]] as const
export function wet(x:number,z:number){
  for(const [cx,cz,rx,rz] of puddles)if(((x-cx)/rx)**2+((z-cz)/rz)**2<1)return true
  return false
}
export function bounce(stadium:Stadium,x:number,z:number,water:boolean){
  if(water)return .11
  // Le relief est figé aux coordonnées des pavés. Aucun tirage IA n'est consommé.
  if(stadium.id==='naples')return stadium.rebound+.15*Math.sin(13*Math.floor(x*2)+91*Math.floor(z*3))
  return stadium.rebound
}

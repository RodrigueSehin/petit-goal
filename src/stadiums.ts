import {bi,english} from './i18n.ts'
// Le libellé appartient à la présentation. Seul l’identifiant traverse le réseau.
// a et b définissent le ralentissement au sol en m/s² : a × vitesse + b.
// Le rebond est une fraction de la vitesse d'impact verticale, la course un multiplicateur.
type Profile = {
  id:string; name:string; city:string; country:string; surface:string; description:string; home:string; color:string
  a:number; b:number; rebound:number; run:number; fence:number
  post:string; net:string; soil:string; light:string; elevation:number; dusk:number
}
export const STADIUMS = [
  {id:'biyem',name:'Chez Tantie Adjoua',city:'Abobo',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Latérite et herbe',
   get description(){return bi('Au pied des manguiers, devant la boutique de Tantie Adjoua.','Under the mango trees, in front of Tantie Adjoua’s shop.')},home:'Les Têtus d’Abobo',color:'#258974',
   a:.30,b:1.7,rebound:.46,run:1,fence:0,post:'#fff7df',net:'#fffde9',soil:'#b57748',light:'#ffe2b6',elevation:48,dusk:0},
  {id:'douala',name:'Camp Sicogi',city:'Yopougon',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Terre humide',
   get description(){return bi('Les flaques freinent les joueurs et le ballon.','Puddles slow down players and the ball.')},home:'Les Sans-Frein de Yopougon',color:'#cb543b',
   a:.34,b:1.9,rebound:.39,run:1,fence:0,post:'#b46b36',net:'#55d77f',soil:'#976347',light:'#ffdbb3',elevation:38,dusk:.16},
  {id:'dschang',name:'Le Lac aux Caïmans',city:'Yamoussoukro',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Herbe rase',
   get description(){return bi('Un matin frais au bord du lac.','A cool morning by the lake.')},home:'Les Caïmans de Yamoussoukro',color:'#398763',
   a:.33,b:1.8,rebound:.43,run:1,fence:0,post:'#fffad2',net:'#ffeeb5',soil:'#618344',light:'#f6f7ff',elevation:34,dusk:0},
  {id:'kribi',name:'La Plage de Bassam',city:'Grand-Bassam',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Sable',
   get description(){return bi('Des courses plus lentes et un rebond court.','Players run slower and the ball barely bounces.')},home:'Les Cocotiers de Bassam',color:'#188ba9',
   a:.53,b:3.3,rebound:.23,run:.9,fence:0,post:'#dcab6c',net:'#d8f6ef',soil:'#dfad74',light:'#ffd091',elevation:27,dusk:.29},
  {id:'paris',name:'Dupleix',city:'Paris',country:'France',surface:'Bitume',
   get description(){return bi('Sous le métro aérien, le ballon fuse.','The ball flies under the elevated tracks.')},home:'Les Filous du Métro',color:'#388c97',
   a:.21,b:1.06,rebound:.66,run:1,fence:0,post:'#d6e6df',net:'#b7e8ed',soil:'#555c6a',light:'#ffd4b1',elevation:32,dusk:.32},
  {id:'rio',name:'Cantagalo',city:'Rio de Janeiro',get country(){return bi('Brésil','Brazil')},surface:'Béton',
   get description(){return bi('Sur les hauteurs entre colline et océan.','Up in the hills overlooking the ocean.')},home:'Os Lisos do Morro',color:'#f18429',
   a:.22,b:1.22,rebound:.63,run:1,fence:0,post:'#ffc040',net:'#f8edcc',soil:'#9c9283',light:'#ffda96',elevation:40,dusk:.2},
  {id:'naples',name:'Quartieri Spagnoli',city:'Naples',get country(){return bi('Italie','Italy')},surface:'Pavés',
   get description(){return bi('Un rebond imprévisible entre les balcons.','Unpredictable bounces beneath the balconies.')},home:'I Lampi del Vicolo',color:'#278dd1',
   a:.26,b:1.45,rebound:.56,run:1,fence:0,post:'#e4ecf6',net:'#8fd9ff',soil:'#756c68',light:'#ffedc0',elevation:62,dusk:.07},
  {id:'buenos',name:'Villa Fiorito',city:'Buenos Aires',get country(){return bi('Argentine','Argentina')},surface:'Terre sèche',
   get description(){return bi('Un potrero entre murs de brique et colectivos.','A potrero between brick walls and passing buses.')},home:'Los Pillos de Fiorito',color:'#a04050',
   a:.31,b:1.93,rebound:.40,run:1,fence:0,post:'#efe9cc',net:'#fbe4ca',soil:'#bd8652',light:'#ffdfac',elevation:45,dusk:.08},
  {id:'london',name:'Peckham',get city(){return bi('Londres','London')},get country(){return bi('Angleterre','England')},surface:'Béton en cage',
   get description(){return bi('Joue en appui sur les grilles de la cage.','Play the ball off the fence.')},home:'The Alley Foxes',color:'#e16d31',
   a:.22,b:1.15,rebound:.64,run:1,fence:.76,post:'#ff862a',net:'#eee1d1',soil:'#566469',light:'#d0e6ff',elevation:36,dusk:.14},
  {id:'tokyo',name:'Ikebukuro',city:'Tokyo',get country(){return bi('Japon','Japan')},surface:'Gazon synthétique',
   get description(){return bi('Futsal sur le toit sous les néons.','Rooftop futsal under neon lights.')},home:'Yoru no Neko',color:'#d64996',
   a:.28,b:1.56,rebound:.49,run:1,fence:0,post:'#ffedf7',net:'#ffbadd',soil:'#176c74',light:'#fdbedf',elevation:33,dusk:.68},
  {id:'chezln',name:'Chez DJESS',city:'Cocody',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Herbe rase',
   get description(){return bi('Sur les hauteurs, devant la maison-atelier et sa terrasse.','On the hillside, below the studio terrace.')},
   home:'Les Flamboyants de Cocody',color:'#078b84',
   a:.29,b:1.52,rebound:.48,run:1,fence:0,post:'#54e3ce',net:'#fff3cb',soil:'#408456',light:'#ffd79b',elevation:36,dusk:.12},
  {id:'quartier',name:'Le Terrain Rouge',city:'Adjamé',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Terre battue',
   get description(){return bi('Motos et chiens en bord de touche.','Motorcycles and dogs along the touchline.')},
   home:'Inter d’Adjamé',color:'#c05b30',
   a:.30,b:1.7,rebound:.46,run:1,fence:0,post:'#f3e3bf',net:'#c7ab86',soil:'#b35d38',light:'#ffe0b8',elevation:40,dusk:.08},
  {id:'rose',name:'Rue des Flamboyants',city:'Treichville',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Terre ocre',
   get description(){return bi('Une cour bordée de fleurs et de galeries.','A courtyard framed by blossoms and verandas.')},
   home:'Les Roses de Treichville',color:'#b64a66',
   a:.32,b:1.64,rebound:.44,run:1,fence:0,post:'#fff2d9',net:'#e0b796',soil:'#b4644d',light:'#ffdcac',elevation:43,dusk:.16},
  {id:'dakar',name:'La Cour des Sables',city:'Dakar',get country(){return bi('Sénégal','Senegal')},surface:'Sable tassé',
   get description(){return bi('Le vent du large entre les pirogues.','A sea breeze between the fishing boats.')},
   home:'Les Sables de Dakar',color:'#bf812c',
   a:.41,b:1.84,rebound:.37,run:.97,fence:0,post:'#fff9e7',net:'#a97850',soil:'#cca35c',light:'#ffe5b0',elevation:47,dusk:.07},
  {id:'abidjan',name:'Le Maquis',city:'Marcory',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Terre fauve',
   get description(){return bi('Grillades et palmiers au bord de la lagune.','Grills and palms by the lagoon.')},
   home:'Les Éclats de la Lagune',color:'#825288',
   a:.31,b:1.74,rebound:.45,run:1,fence:0,post:'#f3dfbb',net:'#c9a17a',soil:'#a96638',light:'#ffdaa9',elevation:36,dusk:.19},
  {id:'atlas',name:'Parc de l’Atlas',city:'Casablanca',get country(){return bi('Maroc','Morocco')},surface:'Pelouse striée',
   get description(){return bi('Tribunes couvertes et mosaïques vertes.','Covered stands and green mosaics.')},
   home:'Atlas Casablanca',color:'#0e7446',
   a:.275,b:1.48,rebound:.49,run:1,fence:0,post:'#ffffff',net:'#eaf9ff',soil:'#237047',light:'#fff4de',elevation:52,dusk:.04},
  // Salle couverte de la finale de la Coupe du Monde de Maracana : parquet, tribunes pleines, projecteurs.
  {id:'salle',name:'Palais du Maracana',city:'Abidjan',get country(){return bi('Côte d’Ivoire','Ivory Coast')},surface:'Parquet',
   get description(){return bi('Salle couverte, parquet bleu et tribunes pleines pour la finale.','Indoor arena, blue hardwood and packed stands for the final.')},
   home:'Coupe du Monde de Maracana',color:'#1d4fa0',
   a:.24,b:1.3,rebound:.58,run:1,fence:0,post:'#ffffff',net:'#f2f6ff',soil:'#13233d',light:'#f3f1ff',elevation:60,dusk:1}
] as const satisfies readonly Profile[]
export type StadiumId=typeof STADIUMS[number]['id']
export const isStreetPitch=(id:StadiumId)=>id==='quartier'||id==='rose'||id==='dakar'||id==='abidjan'
export type Stadium=typeof STADIUMS[number]
// L’ordre de STADIUMS sert au réseau. L’affiche initiale reste chez DJESS.
export const HOME_STADIUM=STADIUMS.find(s=>s.id==='chezln')!
export const MINI_STADIUM=STADIUMS.find(s=>s.id==='quartier')!
export function chooseHomeBackdrop(draw:number){
  return draw<.5?HOME_STADIUM:STADIUMS.find(s=>s.id==='biyem')!
}
export type HomeBackdrop=ReturnType<typeof chooseHomeBackdrop>
// Les tirs au but reconnaissent encore la terre et le sable par leur nom d’origine.
const surfaces:Record<Stadium['surface'],string>={
  'Terre ocre':'Ochre clay','Sable tassé':'Packed sand','Terre fauve':'Tawny earth','Pelouse striée':'Striped grass',
  'Latérite et herbe':'Red earth and grass','Terre humide':'Wet dirt','Herbe rase':'Short grass',
  Sable:'Sand',Bitume:'Asphalt',Béton:'Concrete',Pavés:'Cobblestones','Terre sèche':'Dry dirt',
  'Béton en cage':'Fenced concrete court','Gazon synthétique':'Artificial turf','Terre battue':'Packed red earth',Parquet:'Hardwood floor'
}
export const surfaceLabel=(surface:Stadium['surface'])=>english?surfaces[surface]:surface
export function stadiumById(id?:string):Stadium {
  return STADIUMS.find(s=>s.id===id)??STADIUMS[0]
}
/** La salle est réservée à la finale de la Coupe du Monde : le hasard ne la tire pas. */
export const OPEN_AIR=STADIUMS.filter(s=>s.id!=='salle')
export function chooseStadium(id:StadiumId|'random'):StadiumId{
  return (id==='random'?OPEN_AIR[Math.floor(Math.random()*OPEN_AIR.length)]:stadiumById(id)).id
}

// Le dessin du sol et la simulation partagent ces ellipses, en mètres sur les deux formats.
export const puddles=[[-9.1,-4.6,2.3,.88],[-3.8,6.1,1.54,.92],[4.7,-6.9,1.9,1.1],[11.6,1.7,2.15,.91]] as const
export function puddleDepth(x:number,z:number){
  for(let i=0;i<puddles.length;i++){
    const p=puddles[i],dx=(x-p[0])/p[2],dz=(z-p[1])/p[3]
    const depth=1-dx*dx-dz*dz
    if(depth>0)return depth
  }
  return 0
}
export const wet=(x:number,z:number)=>puddleDepth(x,z)>0
export function bounce(stadium:Stadium,x:number,z:number,water:boolean){
  if(water)return .11
  // Le relief est figé aux coordonnées des pavés. Aucun tirage IA n'est consommé.
  if(stadium.id==='naples')return stadium.rebound+.15*Math.sin(13*Math.floor(x*2)+91*Math.floor(z*3))
  return stadium.rebound
}

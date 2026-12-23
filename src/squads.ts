import type {MatchOptions} from './match.ts'
import { layout } from './layout.ts'
import {channels,palette} from './contrast.ts'
import {bi,english} from './i18n.ts'
// L’ordre d’inscription sur la feuille de match ne dépend pas du terrain.
// Le quatrième joueur de chaque équipe entre pour les grandes cages.
type Cut='taper'|'boucles'|'cornrows'|'vanilles'|'afro'|'chignon'|'tresses'|'court'|'crête'|'couettes'|'queue'|'locks'
type Build='vif'|'élancé'|'solide'|'compact'
export type Entry=[name:string,gender:'F'|'M',tone:number,hair:Cut,build:Build,dye:string]
type Rule='timed'|'mini'
type StreetStyle='inter'|'rose'|'dakar'|'abidjan'
type Shirt=StreetStyle|'atlas'|'pagne'|'kita'|'wax'|'baoulé'|'korhogo'|'rails'|'biais'|'galon'|'fanions'|'filet'|'éclair'
const positions=['Pointe','Relais','Gardien','Appui'] as const
// Le catalogue utilise le rôle d’origine pour identifier les gardiens.
const roles={Pointe:'Striker',Relais:'Midfield',Gardien:'Keeper',Appui:'Support'}
export const roleLabel=(role:typeof positions[number])=>english?roles[role]:role
const monk=['f6ede4','f3e7db','f7ead0','eadaba','d7bd96','a07e56','825c43','604134','3a312a','292420']
const hex=(n:number)=>Math.min(255,Math.round(n)).toString(16).padStart(2,'0')
export {channels}
export function tone(value:string,bias:number){return '#'+channels(value).map(x=>hex(x*bias)).join('')}

// Le modelé de peau est réchauffé pour la palette du jeu. L'indice de
// carnation n'intervient pas dans les traits, la carrure ni les aptitudes.
const variation=(seed:number)=>(k:number)=>Math.sin(seed*4.318+k*2.7+.6)*Math.cos(k+.21*seed)
const skinOf=(shade:number,seed:number)=>{
  const vary=variation(seed)
  return '#'+channels('#'+monk[shade-1]).map((v,i)=>hex(v*([1.02,.848,.752][i]+.05*vary(i))+[13,1,3][i])).join('')
}
const faceOf=(seed:number)=>{
  const vary=variation(seed)
  return {jaw:vary(1),cheeks:vary(2),nose:vary(3),bridge:vary(4),ears:vary(5),
    lips:vary(6),mouth:vary(7),skull:vary(8),lid:vary(9),brow:vary(10)}
}
export type Accessory='none'|'headband'|'wristbands'|'both'
function person([name,gender,shade,hair,build,dye]:Entry,team:number,slot:number){
  const seed=team*4+slot
  const skin=team<2?['#ba603f','#8a4835','#d97e49','#743e30','#a05438','#793f32','#dc8658','#b96742'][seed]:skinOf(shade,seed)
  return {name,gender,number:[9,10,1,7][slot],role:positions[slot],skin,shade,hair,build,dye:'#'+dye,face:faceOf(seed),
    accessory:'none' as Accessory,band:'#ffffff'}
}
export const CUTS:readonly Cut[]=['taper','court','afro','crête','cornrows','vanilles','locks','boucles','tresses','chignon','couettes','queue']
/** Apparence choisie par le joueur pour un joueur d'équipe nationale : teint, visage, coiffure, accessoire. */
export type Look={shade?:number;face?:number;hair?:Cut;dye?:string;accessory?:Accessory;band?:string}
/** Applique une apparence ; les champs absents reprennent la valeur d'origine du joueur. */
export function restyle(p:Member,origin:Member,team:number,slot:number,look:Look){
  const seed=team*4+slot
  const shade=look.shade&&look.shade>=1&&look.shade<=10?Math.round(look.shade):origin.shade
  p.shade=shade
  p.skin=shade===origin.shade?origin.skin:skinOf(shade,seed)
  p.face=look.face?faceOf(seed+37*look.face):origin.face
  p.hair=look.hair&&CUTS.includes(look.hair)?look.hair:origin.hair
  p.dye=look.dye&&/^#[0-9a-f]{6}$/i.test(look.dye)?look.dye:origin.dye
  p.accessory=look.accessory&&['none','headband','wristbands','both'].includes(look.accessory)?look.accessory:'none'
  p.band=look.band&&/^#[0-9a-f]{6}$/i.test(look.band)?look.band:'#ffffff'
}
export type Member=ReturnType<typeof person>
export type Club={
  id:number;key?:StreetStyle;name:string;short:string;city:string;home:string;primary:string;secondary:string;
  accent:string;pattern:Shirt;players:Member[]
  /** Couleurs du pays pour l'écusson d'une équipe nationale (Coupe du Monde de Maracana). */
  flag?:[string,string,string]
  /** Code du drapeau (public/flags/<code>.svg). */
  flagCode?:string
}
export const squads:Club[]=[]
function add(name:string,short:string,city:string,home:string,palette:[string,string,string],pattern:Shirt,players:[Entry,Entry,Entry,Entry]){
  const [primary,secondary,accent]=palette.map(c=>'#'+c)
  const id=squads.length
  const key=pattern==='inter'||pattern==='rose'||pattern==='dakar'||pattern==='abidjan'?pattern:undefined
  squads.push({id,key,name,short,get city(){return home==='london'?bi(city,'London'):city},
    home,primary,secondary,accent,pattern,players:players.map((p,i)=>person(p,id,i))})
}
add('Les Flamboyants de Cocody','Cocody','Cocody','chezln',['d8341b','fff1d0','f9b233'],'pagne',[
  ['Kouadio','M',6,'taper','vif','251a31'],['Aïssata','F',7,'chignon','élancé','241a33'],
  ['Éloi','M',6,'vanilles','solide','302039'],['Ange','M',8,'crête','compact','21182e']])
add('Les Têtus d’Abobo','Têtus','Abobo','biyem',['0b7d3d','ffe9b8','ff8a1f'],'kita',[
  ['Konan','M',7,'afro','solide','271e34'],['Amenan','F',8,'tresses','vif','241932'],
  ['Mamadou','M',6,'boucles','élancé','2d1d31'],['Affoué','F',6,'couettes','compact','23172d']])
add('Les Sans-Frein de Yopougon','Yop.','Yopougon','douala',['ac3631','ffefd4','49dbbc'],'wax',[
  ['Kouassi','M',8,'cornrows','compact','1e1528'],['Mariam','F',7,'tresses','élancé','692343'],
  ['Hervé','M',9,'court','solide','281e29'],['Lassina','M',6,'taper','vif','432634']])
add('Les Caïmans de Yamoussoukro','Caïmans','Yamoussoukro','dschang',['114a31','f2c72f','dcf3af'],'baoulé',[
  ['Kouamé','M',9,'crête','élancé','282033'],['Akissi','F',6,'chignon','vif','342136'],
  ['Yacouba','M',8,'cornrows','solide','231c27'],['Narcisse','M',7,'boucles','compact','46232d']])
add('Les Cocotiers de Bassam','Bassam','Grand-Bassam','kribi',['0b629b','efc77d','66eaf2'],'korhogo',[
  ['Désiré','M',7,'locks','vif','241833'],['Nadège','F',8,'couettes','compact','332132'],
  ['Aristide','M',6,'taper','élancé','412735'],['Ibrahim','M',9,'afro','solide','181526']])
add('Les Filous du Métro','Filous','Paris','paris',['a4b2ad','084839','fb753f'],'rails',[
  ['Issa','M',9,'taper','solide','241b29'],['Cléo','F',3,'queue','vif','86462e'],
  ['Ziad','M',5,'boucles','élancé','38242a'],['Sacha','M',4,'court','compact','683321']])
add('Os Lisos do Morro','Lisos','Rio','rio',['ef7424','172654','ffef7b'],'biais',[
  ['Zeca','M',8,'locks','élancé','302536'],['Bia','F',5,'chignon','vif','47202b'],
  ['Cauê','M',6,'boucles','compact','432e26'],['Nilton','M',4,'vanilles','solide','332833']])
add('Los Pillos de Fiorito','Pillos','Buenos Aires','buenos',['7c2141','f8e6b4','f7a233'],'galon',[
  ['Tano','M',4,'court','compact','30232c'],['Luz','F',5,'queue','élancé','562b26'],
  ['Mati','M',3,'boucles','solide','6a382f'],['Dante','M',6,'afro','vif','232131']])
add('I Lampi del Vicolo','Lampi','Naples','naples',['319ed7','ffe542','123766'],'fanions',[
  ['Ciro','M',4,'boucles','vif','34232a'],['Rosa','F',3,'couettes','compact','542d24'],
  ['Nino','M',5,'court','solide','30282a'],['Elio','M',7,'cornrows','élancé','322735']])
add('The Alley Foxes','Foxes','Londres','london',['242339','fe782a','ede6d5'],'filet',[
  ['Darcy','M',8,'afro','solide','201827'],['Reni','F',9,'tresses','élancé','302531'],
  ['Finn','M',2,'boucles','compact','834928'],['Jem','M',7,'locks','vif','342133']])
add('Yoru no Neko','Neko','Tokyo','tokyo',['fff4df','ff2d87','342d5c'],'éclair',[
  ['Sōta','M',4,'court','vif','231b31'],['Mio','F',3,'queue','élancé','251d37'],
  ['Haru','M',5,'taper','solide','261e2e'],['Rui','M',4,'crête','compact','453053']])
// Les onze clubs historiques définissent les gestes et les exercices. Les indices restent stables.
export const techniqueSquads=squads.slice()
add('Inter d’Adjamé','Inter','Adjamé','quartier',['075989','ffefc2','48d6ef'],'inter',[
  ['Seydou','M',8,'taper','vif','241825'],['Fanta','F',7,'tresses','élancé','31202c'],
  ['Dramane','M',9,'cornrows','solide','2b2027'],['Brahima','M',7,'crête','compact','3c2330']])
add('Les Roses de Treichville','Roses','Treichville','rose',['f3557c','411d46','ffdcb2'],'rose',[
  ['Salimata','F',8,'boucles','élancé','321a29'],['Franck','M',9,'vanilles','vif','201727'],
  ['Noël','M',7,'afro','compact','2d1e2b'],['Rokia','F',6,'chignon','solide','3b222c']])
add('Les Sables de Dakar','Sables','Dakar','dakar',['f6b72c','182a45','eef7d0'],'dakar',[
  ['Moussa','M',9,'afro','vif','2b201b'],['Awa','F',8,'chignon','solide','2b1722'],
  ['Bamba','M',10,'taper','élancé','251c25'],['Fatou','F',8,'tresses','compact','462524']])
add('Les Éclats de la Lagune','Éclats','Marcory','abidjan',['643098','f7e3b9','ed7095'],'abidjan',[
  ['Aya','F',7,'couettes','compact','412031'],['Koffi','M',9,'cornrows','vif','201c1e'],
  ['Serge','M',8,'vanilles','solide','241826'],['Aminata','F',9,'boucles','élancé','4c2734']])
add('Atlas Casablanca','Atlas','Casablanca','atlas',['0e7446','fff2d7','d52c49'],'atlas',[
  ['Yassine','M',5,'taper','élancé','2a1a24'],['Salma','F',6,'queue','vif','432521'],
  ['Amine','M',4,'boucles','solide','382127'],['Nora','F',5,'chignon','compact','382331']])
// Les cinq nouvelles équipes empruntent un répertoire de gestes existant.
const guestSkills=[0,1,2,4,8]
export const techniqueClub=(id:number)=>guestSkills[id-techniqueSquads.length]??id
export const defaultSquads=(rule:Rule):[number,number]=>rule==='mini'?[techniqueSquads.length,techniqueSquads.length+1]:[0,1]
const selected=defaultSquads('timed')
export const getSquads=():[number,number]=>[...selected]
// Pendant un match de la Coupe du Monde de Maracana, les deux équipes nationales remplacent les clubs.
let nations:[Club,Club]|null=null
/** Joueurs titulaires des deux équipes nationales : indice dans l'effectif pour chacun des six postes. */
const STARTERS=[0,1,2,3,4,5]
let lineups:[number[],number[]]=[STARTERS.slice(),STARTERS.slice()]
let lineupVersion=0
export const getLineup=(side:number)=>lineups[side].slice()
/** Change un titulaire (remplacement) : les corps sont repeints et les gestes réattribués. */
export function setLineup(side:number,slots:number[]){
  lineups[side]=slots.slice()
  lineupVersion++
  for(const listener of listeners)listener()
}
/** Change à chaque remplacement, pour repeindre les tenues. */
export const lineupKey=()=>lineupVersion
export const club=(side:number)=>nations?nations[side]:squads[selected[side]]
export const playingNations=()=>!!nations
export const sideOf=(i:number)=>layout.size>3?(i<layout.size?0:1):i<3||i===6?0:1
// À six, chaque poste reprend l'un des trois joueurs de champ du club.
export const member=(id:number)=>{
  const team=club(sideOf(id))
  if(layout.size>3&&team.players.length>=layout.size)return team.players[nations?lineups[sideOf(id)][id%layout.size]:id%layout.size]
  return team.players[layout.size>3?id%layout.size%3:id<6?id%3:3]
}
const listeners=new Set<()=>void>()
export function onSquads(change:()=>void){listeners.add(change);return ()=>listeners.delete(change)}
/** Prévient les écrans qu'un nom de joueur a changé. */
export function refreshSquads(){for(const listener of listeners)listener()}
export function setSquads(home:number,away:number){
  if(![home,away].every(i=>Number.isInteger(i)&&squads[i])||home===away)return false
  if(home!==selected[0]||away!==selected[1]){
    selected[0]=home;selected[1]=away
    for(const listener of listeners)listener()
  }
  return true
}
/** Met en jeu deux équipes nationales, ou rend la main aux clubs avec null. */
export function playNations(pair:[Club,Club]|null,starters?:[number[],number[]]){
  lineups=starters?[starters[0].slice(),starters[1].slice()]:[STARTERS.slice(),STARTERS.slice()]
  lineupVersion++
  if(nations===pair&&!starters)return
  nations=pair
  for(const listener of listeners)listener()
}

const nationRoles=['Pointe','Relais','Appui','Relais','Appui','Pointe','Relais','Appui','Pointe'] as const
const nationNumbers=[9,10,8,7,5,11,12,14,6]
/** Équipe nationale : six titulaires de champ, sans gardien, puis les remplaçants. */
export function nationTeam(id:number,name:string,short:string,flag:[string,string,string],flagCode:string,players:Entry[]):Club{
  const [primary,secondary,accent]=flag
  return {id,name,short,city:name,home:'maracana',primary,secondary,accent,pattern:'galon',flag,flagCode,
    players:players.map((p,i)=>({...person(p,id,i),number:nationNumbers[i],role:nationRoles[i]}))}
}

export function shirts(home:Club,away:Club){
  return palette(home,away).field.map(s=>s.tops[0])
}
export const matchShirts=()=>shirts(club(0),club(1))

// Seule la peinture lit ce brouillon. Aucun événement, sauvegarde ou changement de nom.
export function paintDraft(sides:[number,number],paint:()=>void){
  const old=getSquads()
  try{selected[0]=sides[0];selected[1]=sides[1];paint()}
  finally{selected[0]=old[0];selected[1]=old[1]}
}

/** Teinte d’échantillon pour une carnation de 1 (claire) à 10 (foncée). */
export const skinSwatch=(shade:number)=>skinOf(shade,0)

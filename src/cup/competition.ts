import {squads,techniqueClub} from '../squads.ts'
import {catalog} from '../specials/catalog.ts'
import {STADIUMS,stadiumById,type StadiumId} from '../stadiums.ts'
import {verdict} from '../shootout/series.ts'
import {EXTRA_SECONDS,matchRules,type MatchRules,type Rule} from '../matchRules.ts'

type Pair=[number,number]
type Score={score:Pair;pens?:Pair|null}
type Stats={goals:number[];assists:number[];points:number[];saves:number}
export type CupResult=Score&Stats&{round?:number}
export type CupGame={a:number;b:number;score:Pair|null;pens:Pair|null;winner:number|null}
export type Cup=Stats&{
  team:number;difficulty:0|1|2;round:number;champion:number|null
  rule:Rule;rules:MatchRules
  stadiums:StadiumId[];rounds:CupGame[][];gf:number;ga:number
}
export type CupRecords={
  entries:number;finals:number;wins:number;streak:number;bestStreak:number
  titles:number[];goals:number[][]
}
export type CupBook={cup:Cup|null;records:CupRecords}

const key='pg.cup.v1'
const zero=()=>[0,0,0,0]
function blank():CupBook{
  return {cup:null,records:{entries:0,finals:0,wins:0,streak:0,bestStreak:0,
    titles:squads.map(()=>0),goals:squads.map(zero)}}
}
const emptyGame=(a=-1,b=-1):CupGame=>({a,b,score:null,pens:null,winner:null})
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
const add=(a:number[],b:number[])=>a.map((v,i)=>v+b[i])
const club=(n:number)=>Number.isInteger(n)&&n>=0&&n<squads.length
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<1e9
const counts=(a:number[],n=4)=>Array.isArray(a)&&a.length===n&&a.every(count)
const validStats=(s:Stats,gf:number)=>counts(s.goals)&&counts(s.assists)&&counts(s.points)&&
  count(s.saves)&&sum(s.goals)<=gf&&sum(s.assists)<=gf

// Tirages sans remise. L'ordre des manches reste celui du tableau, y compris
// si l'équipe du joueur arrive par la branche inférieure.
function draw<T>(pool:T[],size:number,random:()=>number){
  return Array.from({length:size},()=>pool.splice(Math.floor(random()*pool.length),1)[0])
}
const roundSizes=[8,4,2,1]
const teamCount=roundSizes[0]*2
// Les coupes à huit équipes déjà commencées reprennent en quarts (étape 1).
export const cupStage=(cup:Cup,round=cup.round)=>roundSizes.length-cup.rounds.length+round

export function drawCup(book:CupBook,team:number,difficulty:Cup['difficulty'],random=Math.random,
  rule:Rule='timed',rules?:Partial<MatchRules>):CupBook{
  if(!club(team)||![0,1,2].includes(difficulty)||!['timed','mini'].includes(rule))throw new RangeError('Tirage invalide')
  const teams=draw(squads.map(s=>s.id).filter(id=>id!==team),teamCount-1,random)
  teams.splice(Math.floor(random()*teamCount),0,team)
  const cup:Cup={team,difficulty,rule,rules:matchRules(rule,rules,true),round:0,champion:null,
    stadiums:draw(STADIUMS.map(s=>s.id),teamCount-1,random),
    rounds:roundSizes.map((count,r)=>Array.from({length:count},(_,i)=>r?emptyGame():emptyGame(teams[i*2],teams[i*2+1]))),
    gf:0,ga:0,goals:zero(),assists:zero(),points:zero(),saves:0}
  const records={...book.records,entries:book.records.entries+1}
  if(book.cup?.champion===null)records.streak=0
  return {cup,records}
}

export function currentGame(cup:Cup){
  if(cup.champion!==null)return null
  return cup.rounds[cup.round].find(g=>g.a===cup.team||g.b===cup.team)??null
}

// Le tableau stocke les terrains dans l’ordre des rencontres, tour par tour.
export function cupStadium(cup:Cup,round:number,g:CupGame):StadiumId{
  const first=cup.rounds.slice(0,round).reduce((sum,games)=>sum+games.length,0)
  return cup.stadiums[first+cup.rounds[round].indexOf(g)]
}

function validScore({score,pens}:Score,{seconds,goals}:MatchRules){
  if(!counts(score,2))return false
  const high=Math.max(...score)
  if((goals&&high>goals)||(!seconds&&high!==goals))return false
  return score[0]===score[1]
    ? (!goals||high<goals)&&!!pens&&counts(pens,2)&&pens[0]!==pens[1] : pens==null
}

function finish(game:CupGame,{score,pens}:Score):CupGame{
  const [a,b]=pens??score
  return {...game,score,pens:pens??null,winner:a>b?game.a:game.b}
}

// Trois tirs, arrêt anticipé puis mort subite. À égalité après la série,
// seul le premier duel décisif départage deux tireurs de même niveau.
function shootout(random:()=>number):Pair{
  const shots:Pair=[0,0],pens:Pair=[0,0],first=random()<.5?0:1
  for(let i=0;i<6;i++){
    const side=(i+first)%2
    shots[side]++
    if(random()<.73)pens[side]++
    if(verdict(pens,shots,true).over)return pens
  }
  pens[random()<.5?0:1]++
  return pens
}

// Pas de classement fixe des clubs. Le terrain et le profil des spéciales
// modulent les occasions de chaque camp selon les mêmes règles.
const styles=squads.map(s=>catalog.filter(move=>move.team===techniqueClub(s.id)).map(move=>move.kind))
function simulate(game:CupGame,id:StadiumId,{rule,rules}:Cup,random:()=>number):Score{
  const ground=stadiumById(id)
  function attack(team:number,opponent:number){
    const ours=styles[team],theirs=styles[opponent]
    const chance=.24*ground.run+(squads[team].home===id ? .02 : 0)-(theirs.includes('defence') ? .02 : 0)
    const move=ground.b<1.6?'pass':'dribble'
    const bonus=ours.filter(k=>k===move||k==='shot').length*.035
    const special=.36+bonus-(rule==='timed'&&theirs.includes('keeper') ? .055 : 0)
    return {chance,special}
  }
  const sides=[attack(game.a,game.b),attack(game.b,game.a)],score:Pair=[0,0]
  // Sans chrono on tire directement l'auteur de chaque but. Même avec une
  // source aléatoire constante, une équipe atteint forcément la cible.
  if(!rules.seconds){
    const [a,b]=sides.map(s=>6*s.chance+s.special)
    while(score[0]<rules.goals&&score[1]<rules.goals)score[random()*(a+b)<a?0:1]++
    return {score}
  }
  // Une occasion par équipe toutes les 30 s et une spéciale par tranche de
  // trois minutes. Le premier à atteindre la cible gagne immédiatement.
  function period(seconds:number){
    const special=Math.floor(random()*6)
    for(let i=0;i<seconds/30;i++){
      const first=random()<.5?0:1
      for(let shot=0;shot<(i%6===special?4:2);shot++){
        const side=(first+shot)%2,attempt=sides[side]
        if(random()>=(shot<2?attempt.chance:attempt.special))continue
        score[side]++
        if(score[side]===rules.goals)return
      }
    }
  }
  period(rules.seconds)
  if(rules.extra&&score[0]===score[1])period(EXTRA_SECONDS)
  return {score,pens:score[0]===score[1]?shootout(random):null}
}

// Les scores reçus sont dans l'ordre joueur / adversaire. Seul le tableau
// les remet dans l'ordre du tirage. Les tirs au but ne gonflent jamais les buts.
export function advanceCup(book:CupBook,result:CupResult,random=Math.random):CupBook{
  const old=book.cup
  if(!old||old.champion!==null||result.round!==undefined&&result.round!==old.round)return book
  const mine=currentGame(old)
  if(!mine||!validScore(result,old.rules)||!validStats(result,result.score[0]))return book
  const order=(pair:Pair):Pair=>mine.a===old.team?[...pair]:[pair[1],pair[0]]
  const played=finish(mine,{score:order(result.score),pens:result.pens&&order(result.pens)})
  const won=played.winner===old.team
  const cup:Cup={...old,rounds:old.rounds.slice(),
    gf:old.gf+result.score[0],ga:old.ga+result.score[1],saves:old.saves+result.saves,
    goals:add(old.goals,result.goals),assists:add(old.assists,result.assists),points:add(old.points,result.points)}
  const records={...book.records,streak:won?book.records.streak+1:0,
    goals:book.records.goals.map((v,i)=>i===cup.team?add(v,result.goals):v)}
  records.bestStreak=Math.max(records.streak,records.bestStreak)
  // Une défaite clôt aussi les tours restants pour attribuer la coupe.
  const final=old.rounds.length-1
  for(let r=old.round;r<=final;r++){
    const games=cup.rounds[r].map(g=>g===mine?played:finish(g,simulate(g,cupStadium(cup,r,g),cup,random)))
    cup.rounds[r]=games
    if(r===final){
      cup.champion=games[0].winner
      if(won){
        records.wins++
        records.titles=records.titles.slice()
        records.titles[cup.team]++
      }
      break
    }
    cup.rounds[r+1]=Array.from({length:games.length/2},(_,i)=>emptyGame(games[2*i].winner!,games[2*i+1].winner!))
    if(won){
      cup.round=r+1
      if(cup.round===final)records.finals++
      break
    }
  }
  return {cup,records}
}

export function awards(cup:Cup){
  const {goals,assists,points,saves}=cup
  const best=(a:number[],b:number[],c:number[])=>[0,1,2,3].sort((i,j)=>a[j]-a[i]||b[j]-b[i]||c[j]-c[i])[0]
  // Le relevé du match inclut déjà les arrêts dans les points du gardien.
  const merit=points.slice()
  merit[2]=Math.max(merit[2],saves)
  return {scorer:sum(goals)?best(goals,assists,merit):-1,
    mvp:sum(merit)+sum(goals)+sum(assists)?best(merit,goals,assists):-1}
}

function validRecords(r:CupRecords,size=squads.length){
  return r&&[r.entries,r.finals,r.wins,r.streak,r.bestStreak].every(count)&&
    r.entries>=r.finals&&r.finals>=r.wins&&r.streak<=r.bestStreak&&r.bestStreak<=r.entries*roundSizes.length&&
    counts(r.titles,size)&&sum(r.titles)===r.wins&&
    Array.isArray(r.goals)&&r.goals.length===size&&r.goals.every(v=>counts(v))
}

function validCup(c:Cup){
  if(!c||!Array.isArray(c.rounds)||![3,4].includes(c.rounds.length))return false
  const size=2**c.rounds.length
  if(!club(c.team)||![0,1,2].includes(c.difficulty)||!count(c.round)||c.round>=c.rounds.length||
    !count(c.gf)||!count(c.ga)||!validStats(c,c.gf)||
    !Array.isArray(c.stadiums)||c.stadiums.length!==size-1||
    new Set(c.stadiums).size!==size-1||
    !c.stadiums.every(id=>STADIUMS.some(s=>s.id===id)))return false
  const teams=new Set<number>()
  let gf=0,ga=0,last=-1
  for(const [r,games] of c.rounds.entries()){
    if(!Array.isArray(games)||games.length!==roundSizes[cupStage(c,r)])return false
    for(const [i,g] of games.entries()){
      if(!g)return false
      if(!r){
        if(!club(g.a)||!club(g.b))return false
        teams.add(g.a);teams.add(g.b)
      }else{
        const previous=c.rounds[r-1]
        if(g.a!==(previous[i*2].winner??-1)||g.b!==(previous[i*2+1].winner??-1))return false
      }
      const ours=g.a===c.team||g.b===c.team
      if(ours)last=r
      if(c.champion===null&&r>=c.round){
        if(g.score!==null||g.pens!==null||g.winner!==null)return false
        continue
      }
      if(!g.score||g.pens===undefined||!validScore({score:g.score,pens:g.pens},c.rules)||
        g.winner!==finish(g,{score:g.score,pens:g.pens}).winner)return false
      if(ours){
        gf+=g.score[g.a===c.team?0:1]
        ga+=g.score[g.a===c.team?1:0]
      }
    }
  }
  return teams.size===size&&last===c.round&&gf===c.gf&&ga===c.ga&&c.champion===c.rounds.at(-1)![0].winner
}

// Tableau et palmarès sont sérialisés en une seule écriture. Relire le
// résultat d'une finale n'exécute ni simulation, ni incrément des compteurs.
export function loadCup(storage?:Pick<Storage,'getItem'>):CupBook{
  try{
    const data=JSON.parse((storage??localStorage).getItem(key)??'null')
    // Les formats à 11 et à 13 clubs conservent leurs indices et leur tableau.
    // Seules les lignes des clubs ajoutés manquent dans le palmarès.
    const previous=data?.records?.titles?.length
    if((previous===11||previous===13)&&validRecords(data.records,previous)){
      for(let i=previous;i<squads.length;i++){
        data.records.titles.push(0)
        data.records.goals.push(zero())
      }
    }
    if(validRecords(data?.records)){
      // Les anciennes coupes utilisaient toutes La Santé avec un chrono de 3 min.
      const c=data.cup
      if(c&&typeof c==='object'){
        if(c.rule===undefined)c.rule='timed'
        c.rules=matchRules(c.rule,c.rules,true)
      }
      const cup=c&&(c.rule==='timed'||c.rule==='mini')&&validCup(c)?c:null
      return {cup,records:data.records}
    }
  }catch{/* L'accès au stockage peut être bloqué par le navigateur. */}
  return blank()
}
export function saveCup(book:CupBook,storage?:Pick<Storage,'setItem'>){
  try{
    ;(storage??localStorage).setItem(key,JSON.stringify(book))
    return true
  }catch{return false}
}

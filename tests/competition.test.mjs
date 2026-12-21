import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawCup,advanceCup,currentGame,cupStage,cupStadium,awards,loadCup,saveCup} from '../src/cup/competition.ts'
import {squads,getSquads} from '../src/squads.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {verdict} from '../src/shootout/series.ts'

const memory=()=>({
  getItem(key){assert.equal(key,'pg.cup.v1');return this.value??null},
  setItem(key,value){assert.equal(key,'pg.cup.v1');this.value=value}
})
const fresh=()=>loadCup(memory())
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32)
const result=(round,score=[1,0],pens=null)=>({round,score,pens,
  goals:[score[0],0,0,0],assists:[0,score[0],0,0],points:[score[0]*3,score[0]*2,1,0],saves:1})

test('Coupe · 16 équipes et 15 matchs dans 15 des 16 stades',()=>{
  const original=getSquads(),random=seeded(7),teams=new Set(),grounds=new Set()
  const slots=new Set()
  for(let i=0;i<220;i++){
    const team=i%squads.length
    const {cup}=drawCup(fresh(),team,i%3,random)
    const ids=cup.rounds[0].flatMap(g=>[g.a,g.b])
    assert.deepEqual(cup.rounds.map(r=>r.length),[8,4,2,1])
    assert.equal(new Set(ids).size,16)
    assert.ok(ids.includes(team))
    assert.equal(cup.difficulty,i%3)
    ids.filter(id=>id!==team).forEach(id=>teams.add(id))
    slots.add(ids.indexOf(team))
    assert.deepEqual(cup.rounds.flatMap((games,r)=>games.map(g=>cupStadium(cup,r,g))),cup.stadiums)
    assert.equal(cup.stadiums.length,15)
    assert.equal(new Set(cup.stadiums).size,15)
    cup.stadiums.forEach(id=>grounds.add(id))
    for(const [round,games] of cup.rounds.entries()){
      assert.equal(new Set(games.map(g=>cupStadium(cup,round,g))).size,games.length)
    }
    for(let start=0;start<8;start++){
      const path=cup.rounds.map((games,r)=>cupStadium(cup,r,games[start>>r]))
      assert.equal(new Set(path).size,4)
    }
    assert.equal(cup.champion,null)
    assert.equal(cup.round,0)
    assert.ok(cup.rounds.flat().every(g=>g.score===null&&g.winner===null))
    assert.deepEqual(awards(cup),{scorer:-1,mvp:-1})
  }
  assert.equal(slots.size,16)
  assert.equal(grounds.size,16)
  assert.deepEqual(teams,new Set(squads.map(c=>c.id)))
  assert.deepEqual(grounds,new Set(STADIUMS.map(s=>s.id)))
  assert.deepEqual(getSquads(),original)
  assert.throws(()=>drawCup(fresh(),-1,1),RangeError)
  assert.throws(()=>drawCup(fresh(),0,3),RangeError)
})

function checkRound(cup,r){
  for(const [i,g] of cup.rounds[r].entries()){
    assert.ok(g.score)
    const [a,b]=g.score
    assert.equal(!!g.pens,a===b)
    const diff=a-b||(g.pens[0]-g.pens[1])
    assert.notEqual(diff,0)
    assert.equal(g.winner,diff>0?g.a:g.b)
    if(r===cup.rounds.length-1)assert.equal(g.winner,cup.champion)
    else assert.equal(cup.rounds[r+1][Math.floor(i/2)][i%2?'b':'a'],g.winner)
  }
}
test('Coupe · les 16 positions mènent au titre, reprise à chaque manche et aucune double comptabilisation',()=>{
  for(let slot=0;slot<16;slot++){
    const store=memory(),random=seeded(slot)
    let book=drawCup(fresh(),0,2,()=>(slot+.5)/16)
    const venues=book.cup.stadiums.slice()
    for(let r=0;r<4;r++){
      assert.equal(book.cup.round,r)
      const row=Math.floor(slot/2**(r+1))
      const g=currentGame(book.cup)
      assert.equal(g,book.cup.rounds[r][row])
      assert.equal(g.a===0,(slot>>r)%2===0)
      assert.ok(saveCup(book,store))
      assert.deepEqual(loadCup(store),book)
      const before=structuredClone(book)
      const report=r===1?result(r,[2,2],[4,3]):result(r,[3,1])
      const next=advanceCup(book,report,random)
      assert.deepEqual(book,before)
      assert.ok(saveCup(next,store))
      book=loadCup(store)
      assert.deepEqual(next,book)
      assert.deepEqual(book.cup.stadiums,venues)
      assert.equal(advanceCup(book,report,random),book)
      checkRound(book.cup,r)
      const played=book.cup.rounds[r][row]
      assert.deepEqual(played.score,g.a===0?report.score:[...report.score].reverse())
      if(r===1)assert.deepEqual(played.pens,g.a===0?[4,3]:[3,4])
      for(const game of book.cup.rounds.slice(r+1).flat())assert.equal(game.winner,null)
      assert.equal(book.records.entries,1)
      assert.equal(book.records.finals,Number(r>=2))
    }
    const {cup,records}=book
    assert.equal(currentGame(cup),null)
    assert.equal(cup.champion,0)
    assert.equal(cup.gf,11)
    assert.equal(cup.ga,5)
    assert.equal(cup.saves,4)
    assert.deepEqual(cup.goals,[11,0,0,0])
    assert.deepEqual(cup.assists,[0,11,0,0])
    assert.deepEqual(cup.points,[33,22,4,0])
    assert.equal(records.wins,1)
    assert.equal(records.titles[0],1)
    assert.deepEqual(records.goals[0],cup.goals)
    assert.equal(records.streak,4)
    assert.equal(records.bestStreak,4)
  }
})

test('Coupe · élimination à chaque tour, le tableau se termine, les statistiques s’arrêtent',()=>{
  for(const lost of [0,1,2,3]){
    const random=seeded(168),store=memory()
    let book=drawCup(fresh(),5,2,random)
    for(let i=0;i<lost;i++)book=advanceCup(book,result(i),random)
    book=advanceCup(book,result(lost,[0,0],[9,10]),random)
    const {cup,records}=book
    assert.equal(cup.round,lost)
    assert.equal(currentGame(cup),null)
    assert.notEqual(cup.champion,5)
    assert.ok(squads[cup.champion])
    assert.equal(cup.gf,lost)
    assert.equal(cup.ga,0)
    assert.equal(records.wins,0)
    assert.equal(records.finals,Number(lost===3))
    assert.equal(records.bestStreak,lost)
    assert.equal(records.streak,0)
    for(let i=0;i<4;i++)checkRound(cup,i)
    assert.ok(saveCup(book,store))
    assert.deepEqual(loadCup(store),book)
  }
})

test('Coupe · départage obligatoire même après dix tirs, sans compter les tirs au but comme buts',()=>{
  assert.equal(verdict([10,10],[10,10],true).over,false)
  assert.equal(verdict([11,10],[11,10],true).over,false)
  assert.equal(verdict([11,10],[11,11],true).over,true)
  assert.equal(verdict([10,10],[10,10]).over,true)
  const random=()=>.99
  const book=drawCup(fresh(),2,0,random)
  for(const invalid of [
    result(0,[0,0]),result(0,[0,0],[1,1]),result(0,[1,0],[3,1]),result(0,[-1,0]),result(2)
  ])assert.equal(advanceCup(book,invalid,random),book)
  const {cup}=advanceCup(book,result(0,[0,0],[11,10]),random)
  assert.deepEqual(awards(cup),{scorer:-1,mvp:2})
  assert.equal(cup.gf,0)
  assert.equal(cup.ga,0)
  for(const g of cup.rounds[0])assert.ok(g.pens&&g.pens[0]!==g.pens[1])
})

test('Coupe · palmarès cumulé par club et joueur, meilleur buteur et MVP distincts',()=>{
  const random=seeded(5654)
  let book=fresh()
  for(const id of [6,4,6]){
    book=drawCup(book,id,2,random)
    for(let r=0;r<4;r++){
      book=advanceCup(book,{round:r,score:[3,1],goals:[1,0,0,2],assists:[0,3,0,0],
        points:[3,6,9,6],saves:9},random)
    }
    assert.deepEqual(awards(book.cup),{scorer:3,mvp:2})
  }
  const {records}=book
  assert.equal(records.wins,3)
  assert.equal(records.titles[6],2)
  assert.equal(records.titles[4],1)
  assert.deepEqual(records.goals[6],[8,0,0,16])
  assert.deepEqual(records.goals[4],[4,0,0,8])
  assert.equal(records.bestStreak,12)
  book=drawCup(book,5,1,random)
  assert.equal(book.records.streak,12)
  book=drawCup(book,4,1,random)
  assert.equal(book.records.streak,0)
  assert.equal(book.records.bestStreak,12)
})

for(const count of [11,13])test('Coupe · reprise du tableau à huit et du palmarès de '+count+' clubs',()=>{
  const store=memory(),random=()=>0
  const oldDraw=(book,team)=>{
    const next=drawCup(book,team,1,random)
    next.cup.rounds[0].length=4
    next.cup.rounds.splice(1,1)
    next.cup.stadiums=STADIUMS.slice(0,7).map(s=>s.id)
    return next
  }
  let book=oldDraw(fresh(),3)
  for(let round=0;round<3;round++)book=advanceCup(book,result(round),random)
  book=advanceCup(oldDraw(book,1),result(0),random)
  const old=structuredClone(book)
  delete old.cup.rule
  delete old.cup.rules
  old.records.titles.length=old.records.goals.length=count
  const text=store.value=JSON.stringify(old)
  const loaded=loadCup(store)
  assert.equal(store.value,text)
  assert.deepEqual(loaded,book)
  assert.equal(loaded.records.titles[3],1)
  assert.equal(loaded.records.goals[3][0],3)
  assert.equal(loaded.records.streak,4)
  assert.equal(loaded.cup.round,1)
  assert.equal(cupStage(loaded.cup),2)
  assert.notEqual(loaded.records.goals[14],loaded.records.goals[15])
  book=advanceCup(loaded,result(1),random)
  assert.equal(cupStage(book.cup),3)
  book=advanceCup(book,result(2),random)
  assert.equal(book.cup.champion,1)
  assert.ok(saveCup(book,store))
  assert.deepEqual(loadCup(store),book)
  book=drawCup(book,15,1,()=>.99999)
  assert.equal(book.cup.stadiums.length,15)
  for(let round=0;round<4;round++)book=advanceCup(book,result(round),random)
  assert.equal(book.records.titles[15],1)
  assert.deepEqual(book.records.goals[15],[4,0,0,0])
  assert.equal(book.records.wins,3)
  assert.ok(saveCup(book,store))
  assert.deepEqual(loadCup(store),book)
  old.records.goals.pop()
  store.value=JSON.stringify(old)
  assert.deepEqual(loadCup(store),fresh())
})

test('Coupe · le format choisi au tirage reste indépendant et les tirs au but sont obligatoires',()=>{
  const store=memory(),random=seeded(17)
  const standard=drawCup(fresh(),2,1,random).cup
  assert.equal(standard.rule,'timed')
  assert.deepEqual(standard.rules,{seconds:180,goals:0,halves:false,extra:false,penalties:true})
  const mini=drawCup(fresh(),11,1,random,'mini').cup
  assert.deepEqual(mini.rules,{...standard.rules,goals:3})
  const choices={seconds:210,goals:4,halves:true,extra:true,penalties:false}
  let book=drawCup(fresh(),11,2,random,'mini',choices)
  const expected={...choices,penalties:true}
  choices.goals=2
  for(let round=0;round<4;round++){
    assert.equal(book.cup.rule,'mini')
    assert.deepEqual(book.cup.rules,expected)
    assert.equal(advanceCup(book,result(round,[4,4],[3,2]),random),book)
    assert.equal(advanceCup(book,result(round,[5,0]),random),book)
    book=advanceCup(book,result(round,[1,1],[2,1]),random)
    assert.ok(saveCup(book,store))
    const stored=JSON.parse(store.value)
    stored.cup.rules.penalties=false
    store.value=JSON.stringify(stored)
    assert.deepEqual(loadCup(store),book)
    book=loadCup(store)
    checkRound(book.cup,round)
  }
  assert.equal(book.cup.champion,11)
  assert.equal(book.cup.gf,4)
  assert.deepEqual(book.records.goals[11],[4,0,0,0])
})

test('Coupe · même cible pour tous les matchs simulés, avec et sans chrono',()=>{
  for(const rule of ['mini','timed'])for(const seconds of [0,90,480]){
    const store=memory(),book=drawCup(fresh(),0,1,seeded(45),rule,{seconds,goals:2})
    if(!seconds){
      assert.equal(advanceCup(book,result(0,[1,0])),book)
      assert.equal(advanceCup(book,result(0,[0,0],[1,0])),book)
    }
    // Tous les tirs cadrés entrent. La première équipe à deux buts s'arrête.
    const next=advanceCup(book,result(0,[0,2]),()=>0)
    for(const g of next.cup.rounds.flat()){
      assert.equal(Math.max(...g.score),2)
      assert.ok(Math.min(...g.score)<2)
      assert.equal(g.pens,null)
    }
    assert.ok(saveCup(next,store))
    assert.deepEqual(loadCup(store),next)
  }
})

test('Coupe · les autres matchs jouent le temps choisi puis la prolongation en cas de nul',()=>{
  const played=(seconds,extra)=>{
    const book=drawCup(fresh(),1,2,seeded(3),'timed',{seconds,extra})
    return advanceCup(book,result(0),()=>0).cup.rounds[0].filter(g=>g.a!==1&&g.b!==1)
  }
  const short=played(90,false),normal=played(180,false),extended=played(180,true)
  for(const [i,g] of normal.entries()){
    assert.ok(g.pens&&extended[i].pens)
    assert.ok(short[i].score[0]<g.score[0])
    assert.ok(g.score[0]<extended[i].score[0])
  }
})

test('Coupe · stockage indisponible ou corrompu, récupération du palmarès intact',()=>{
  const blocked={getItem(){throw Error()},setItem(){throw Error()}}
  const book=advanceCup(drawCup(fresh(),7,1,seeded(23)),result(0),seeded(17))
  assert.equal(saveCup(book,blocked),false)
  assert.deepEqual(loadCup(blocked),fresh())
  const store=memory()
  store.value='{'
  assert.deepEqual(loadCup(store),fresh())
  for(const damage of [
    c=>c.stadiums[2]=c.stadiums[1],c=>c.stadiums[5]='?',c=>c.round=9,
    c=>c.rounds[0][2].winner=null,c=>c.rounds[1][1].b=-1,
    c=>c.rounds[2][0].score=[3,0],c=>c.goals=[0],c=>c.gf=500,
    c=>c.rounds[0][1].score[0]=-1,c=>c.team=-1,c=>c.rule='?'
  ]){
    const broken=structuredClone(book)
    damage(broken.cup)
    store.value=JSON.stringify(broken)
    assert.deepEqual(loadCup(store),{cup:null,records:book.records})
  }
  store.value=JSON.stringify({...book,records:{...book.records,wins:99}})
  assert.deepEqual(loadCup(store),fresh())
})

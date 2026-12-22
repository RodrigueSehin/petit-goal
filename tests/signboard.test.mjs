import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {matchBoard, pauseActions, remaining} from '../src/signboard.ts'

const match=rule=>new Match({rule,control:'team',difficulty:1,seed:51})

test('Enseigne • le score et le chrono de la pause restent ceux du terrain',()=>{
  for(const [rule,title] of [['timed','La Santé'],['mini','Petit Poto']]){
    const g=match(rule)
    g.time=67.89
    g.score[0]=2
    const before=JSON.stringify(g)
    const b=matchBoard(g,false,title,'Confirmé')
    assert.equal(b.clock,'1:53')
    assert.equal(b.title,'Pause')
    assert.match(b.html,/Cocody.*<strong>2<\/strong>.*<strong>0<\/strong>.*Têtus/)
    assert.ok(b.html.includes(title+'  ·  Confirmé'))
    assert.equal(before,JSON.stringify(g))
    assert.equal(matchBoard(g,true,title,'Confirmé').title,'Victoire !')
  }
  assert.deepEqual([0,59.2,60,179.99,180,184].map(remaining),['3:00','2:01','2:00','0:01','0:00','0:00'])
})

test('Enseigne • Petit Poto rappelle la cible et le temps restant, même à égalité',()=>{
  const g=match('mini')
  const board=(finished=false)=>matchBoard(g,finished,'Petit Poto','Expert')
  assert.equal(board().clock,'3:00')
  assert.match(board().html,/Petit Poto.*3 buts/)
  g.time=179.8
  g.score.fill(2)
  assert.equal(board().clock,'0:01')
  assert.equal(board(true).title,'Match nul')
  assert.equal(board(true).clock,'')
  assert.doesNotMatch(board(true).html,/Tirs au but/)
  g.score[1]=3
  assert.equal(board(true).title,'Défaite')
})

test('Enseigne • distinction entre le score de la séance et le nul du match',()=>{
  const g=match('timed')
  g.score.fill(2)
  assert.ok(g.startShootoutForTesting())
  g.penaltyScore[0]=1
  g.penaltyScore[1]=3
  const b=matchBoard(g,true,'La Santé','Expert')
  assert.equal(b.title,'Défaite')
  assert.equal(b.clock,'')
  assert.match(b.html,/<strong>1<\/strong>.*<strong>3<\/strong>.*Tirs au but.*Match 2 – 2/)
  g.penaltyScore.fill(3)
  assert.equal(matchBoard(g,true,'La Santé','Expert').title,'Match nul')
})

test('Enseigne • navigation en pause et accès aux sélecteurs d’entraînement',()=>{
  const page=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const normal=pauseActions(false)
  assert.deepEqual(normal,['continue','retry','matchGuide','leave'])
  for(const id of normal)assert.equal(page.split('id="'+id+'"').length,2)
  assert.deepEqual(pauseActions(true),[...normal,'chapterPick','drillPick','startLesson','practiceFree'])
})

test('Enseigne • temps de la période, prolongation et cible sans chrono',()=>{
  const g=new Match({rule:'timed',control:'team',difficulty:1,rules:{seconds:150,halves:true,extra:true}})
  const clock=()=>matchBoard(g,false,'La Santé','Expert').clock
  assert.equal(clock(),'1re MT · 1:15')
  g.time=74.5
  assert.equal(clock(),'1re MT · 0:01')
  g.secondHalf=true;g.time=75
  assert.equal(clock(),'2e MT · 1:15')
  g.extraTime=true;g.time=151
  assert.equal(clock(),'Prol. 0:29')
  const libre=new Match({rule:'timed',control:'team',difficulty:1,rules:{seconds:0,goals:4}})
  assert.equal(matchBoard(libre,false,'La Santé','Expert').clock,'4 buts')
})

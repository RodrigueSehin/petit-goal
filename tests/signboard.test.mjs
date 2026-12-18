import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {matchBoard, pauseActions, remaining, warmIllustration} from '../src/signboard.ts'
import {drills} from '../src/training.ts'

const match=rule=>new Match({rule,control:'team',difficulty:1,seed:51})

test('Enseigne • le score et le chrono de la pause restent ceux du terrain',()=>{
  for(const rule of ['timed','sunday']){
    const g=match(rule)
    g.time=67.89
    g.score[0]=4
    const before=JSON.stringify(g)
    const b=matchBoard(g,false,'La Santé','Confirmé')
    assert.equal(b.clock,'1:53')
    assert.equal(b.title,'Pause')
    assert.match(b.html,/Verts.*<strong>4<\/strong>.*<strong>0<\/strong>.*Rouges/)
    assert.match(b.html,/La Santé.*Confirmé/)
    assert.equal(before,JSON.stringify(g))
    assert.equal(matchBoard(g,true,'La Santé','Confirmé').title,'Victoire !')
  }
  assert.deepEqual([0,59.2,60,179.99,180,184].map(remaining),['3:00','2:01','2:00','0:01','0:00','0:00'])
})

test('Enseigne • les deux petits terrains rappellent la cible et n’affichent aucun temps',()=>{
  for(const rule of ['mini','three']){
    const g=match(rule)
    const b=matchBoard(g,false,rule,'Expert')
    assert.equal(b.clock,'')
    assert.match(b.html,/3 buts/)
    g.score[1]=3
    assert.equal(matchBoard(g,true,rule,'Expert').title,'Défaite')
  }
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

test('Enseigne • navigation en pause et accès aux sept destinations d’entraînement',()=>{
  const page=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const normal=pauseActions(false,drills)
  assert.deepEqual(normal,['continue','retry','matchGuide','leave'])
  for(const id of normal)assert.equal(page.split('id="'+id+'"').length,2)
  assert.deepEqual(pauseActions(true,drills),[...normal,'lesson0','lesson1','lesson2','lesson3','lesson4','lesson5','lesson6'])
})

test('Manguier • le premier décor est chargé seul et chaque variante réutilise son image',()=>{
  const imgs={},calls=[]
  globalThis.document={getElementById:id=>imgs[id]??={hasAttribute:k=>k in imgs[id],removeAttribute:k=>delete imgs[id][k]}}
  try{
    const asset=path=>{calls.push(path);return 'local:'+path}
    warmIllustration(false,asset)
    assert.equal(calls.length,1)
    for(const night of [true,false,true])warmIllustration(night,asset)
    assert.deepEqual(calls,['illustrations/pause-jour.webp','illustrations/pause-nuit.webp'])
    for(const path of calls){
      const b=readFileSync(new URL('../public/'+path,import.meta.url))
      assert.equal(b.toString('ascii',8,12),'WEBP')
    }
    assert.match(imgs.breakDay.src,/jour/)
    assert.match(imgs.breakNight.src,/nuit/)
    imgs.breakNight.onerror()
    warmIllustration(true,asset)
    assert.equal(calls.length,3)
  }finally{delete globalThis.document}
})

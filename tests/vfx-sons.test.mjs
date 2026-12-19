// Sons des effets (src/vfx/sons.ts) : une recette par identifiant de la
// palette, plafonds de niveau et de durée, variation de hauteur sans
// hasard, file vidée quand le son est coupé, retard d'une image au plus,
// passage par le bus « effets » de sound.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SON,SONS_DU_BUT,VARIATION,PAR_IMAGE,ECART,nomsDesSons,recetteDuSon,effectCues } from '../src/vfx/sons.ts'
import { cue,cues,expire,nomDuSon,CUES } from '../src/vfx/catalogue.ts'
import { createEngine } from '../src/vfx/moteur.ts'
import { createQuality } from '../src/vfx/quality.ts'
import { BUT } from '../src/vfx/familles/interface.ts'
import { Match } from '../src/match.ts'
import { Sound } from '../src/sound.ts'

const PALETTE=['frappe','contact','geste','combo','equipe','depart','arrivee','gardien','but','tribune','tension','bandeau']
// Somme des niveaux des quatre couches de `strike` à pleine force (sound.ts).
const STRIKE=.54+.22+.67+.25
// Plafonds, en somme des niveaux des couches (pire cas : toutes en phase).
// Un accent reste au quart d'une frappe (−12 dB) ; les sons du but restent
// sous le motif musical, dont une note vaut 0,066.
const PLAFOND=STRIKE/4,PLAFOND_BUT=.11
const DUREE=.35,DUREE_TRIBUNE=.9
// Attaques fixes des deux générateurs de sound.ts.
const ATTAQUE_NOTE=.003,ATTAQUE_BRUIT=.002

// Couches d'un son, relevées sans Web Audio.
function couches(nom,niveau=1,k=1){
  const liste=[]
  recetteDuSon(nom)(0,niveau,(x,at,hz,to,level,tail)=>liste.push({type:'note',x,at,hz,to,level,tail,fin:at+ATTAQUE_NOTE+tail}),
    (x,at,hz,level,tail)=>liste.push({type:'bruit',x,at,hz,level,tail,fin:at+ATTAQUE_BRUIT+tail}),k)
  return liste
}
const somme=l=>l.reduce((s,c)=>s+c.level,0)
// Horloge du mixeur simulée : chaque lecture avance d'une seconde, loin de l'écart minimal.
let horloge=100
const lit=(tone,hiss,pas=1)=>effectCues(tone,hiss,horloge+=pas)
const vide=()=>{cues.count=0;expire();expire()}

test('chaque identifiant de la palette a sa recette, dans l’ordre annoncé aux familles',()=>{
  assert.deepEqual(Object.keys(SON),PALETTE)
  const ids=Object.values(SON)
  for(let i=1;i<ids.length;i++)assert.equal(ids[i],ids[i-1]+1,'identifiants consécutifs')
  for(const nom of PALETTE){
    assert.equal(nomDuSon(SON[nom]),nom)
    assert.equal(typeof recetteDuSon(nom),'function',nom)
    assert.ok(nomsDesSons().includes(nom))
    const l=couches(nom)
    assert.ok(l.length>=2&&l.length<=4,nom+' : deux à quatre couches')
    assert.ok(l.some(c=>c.at===0),nom+' démarre à l’instant demandé')
  }
})

test('transitoire, corps et queue courte : niveaux et durées sous les plafonds',()=>{
  for(const nom of PALETTE){
    const l=couches(nom),but=SONS_DU_BUT.includes(nom)
    const total=somme(l)
    assert.ok(total<=(but?PLAFOND_BUT:PLAFOND)+1e-9,nom+' : somme des niveaux '+total.toFixed(3))
    assert.ok(20*Math.log10(total/STRIKE)<=-12,nom+' reste 12 dB sous une frappe')
    const fin=Math.max(...l.map(c=>c.fin))
    assert.ok(fin<=(nom==='tribune'?DUREE_TRIBUNE:DUREE)+1e-9,nom+' : durée '+fin.toFixed(3)+' s')
    // Le transitoire est la couche la plus courte et part à zéro.
    const court=l.reduce((a,b)=>a.tail<=b.tail?a:b)
    assert.equal(court.at,0,nom+' : le transitoire ouvre le son')
    assert.ok(court.tail<=.1,nom+' : transitoire bref')
    for(const c of l){
      assert.ok(c.level>0&&c.tail>0&&c.at>=0&&c.hz>=40&&c.hz<=6000,nom)
      if(c.type==='note')assert.ok(c.to>=40&&c.to<=6000,nom)
    }
  }
  // Les sons du but passent sous une note du motif musical (0,066) pour leurs notes.
  for(const nom of SONS_DU_BUT)for(const c of couches(nom))if(c.type==='note')assert.ok(c.level<=.066*.5,nom)
  // La spéciale de gardien est sourde : rien au-dessus de 500 Hz.
  assert.ok(couches('gardien').every(c=>c.hz<=500))
  // Aucun accent ne reprend la bande grave de `strike` au même niveau que lui.
  assert.ok(couches('frappe').every(c=>c.hz>=250))
})

test('le niveau demandé pèse sur chaque couche et ne dépasse jamais 1',()=>{
  for(const nom of PALETTE){
    const plein=somme(couches(nom,1)),demi=somme(couches(nom,.5))
    assert.ok(Math.abs(demi-plein/2)<1e-9,nom)
  }
  vide()
  let total=0
  cue(SON.depart,0,7)
  lit((_x,_at,_hz,_to,level)=>{total+=level},(_x,_at,_hz,level)=>{total+=level})
  assert.ok(Math.abs(total-somme(couches('depart',1)))<1e-9,'un niveau de 7 est ramené à 1')
  cue(SON.depart,0,0);cue(SON.depart,0,-1);cue(SON.depart,0,NaN)
  let joue=0
  lit(()=>joue++,()=>joue++)
  assert.equal(joue,0,'un niveau nul, négatif ou invalide ne joue rien')
})

test('variation de hauteur légère, tirée d’un compteur et jamais de Math.random',()=>{
  assert.ok(VARIATION.every(k=>k>=.95&&k<=1.05),'moins d’un demi-ton')
  assert.ok(new Set(VARIATION).size===VARIATION.length)
  const source=readFileSync(new URL('../src/vfx/sons.ts',import.meta.url),'utf8')
  assert.doesNotMatch(source,/Math\.random|Date\.|performance\./)
  const real=Math.random
  Math.random=()=>{throw Error('Math.random lu par les sons d’effets')}
  try{
    vide()
    const hauteurs=[]
    for(let i=0;i<VARIATION.length*2;i++){
      cue(SON.contact,0,1)
      let premiere=0
      lit((_x,_at,hz)=>{premiere||=hz},()=>{})
      hauteurs.push(premiere)
    }
    for(let i=1;i<hauteurs.length;i++)assert.notEqual(hauteurs[i],hauteurs[i-1],'deux sons de suite ne sont pas à la même hauteur')
    assert.deepEqual(hauteurs.slice(0,VARIATION.length),hauteurs.slice(VARIATION.length),'la suite se répète : aucun hasard')
    const base=Math.min(...hauteurs),haut=Math.max(...hauteurs)
    assert.ok(haut/base<1.1)
    for(const nom of PALETTE)for(const k of VARIATION)couches(nom,1,k)
  }finally{Math.random=real}
})

test('un même son demandé deux fois à la même image n’est joué qu’une fois, quatre sons au plus par image',()=>{
  vide()
  cue(SON.contact,-4,1);cue(SON.contact,5,.6);cue(SON.frappe,0,1)
  const joues=[]
  lit((x,at)=>{if(!at)joues.push(x)},()=>{})
  assert.deepEqual(joues,[-4,0],'le premier contact et la frappe, pas le doublon')
  assert.equal(cues.count,0)
  // Deux familles à quelques images d'écart : même règle, sur la durée ECART.
  joues.length=0
  cue(SON.contact,1,1);lit((x,at)=>{if(!at)joues.push(x)},()=>{},1)
  cue(SON.contact,2,1);lit((x,at)=>{if(!at)joues.push(x)},()=>{},ECART*.5)
  cue(SON.contact,3,1);lit((x,at)=>{if(!at)joues.push(x)},()=>{},ECART*.6)
  assert.deepEqual(joues,[1,3],'le même son ne repart pas avant '+ECART+' s')
  for(const nom of PALETTE)cue(SON[nom],0,1)
  assert.equal(cues.count,CUES,'la file est bornée')
  const noms=new Set()
  let couche=0
  lit(()=>couche++,()=>couche++)
  for(const nom of PALETTE.slice(0,PAR_IMAGE))noms.add(nom)
  assert.equal(couche,PALETTE.slice(0,PAR_IMAGE).reduce((s,n)=>s+couches(n).length,0),'seuls les '+PAR_IMAGE+' premiers sons sont joués')
  assert.equal(cues.count,0,'le reste est abandonné, pas reporté')
})

test('la file ne garde rien quand le son est coupé',()=>{
  vide()
  // Image N : le moteur ouvre l'image (expire), les familles demandent leurs sons.
  expire()
  cue(SON.but,0,1);cue(SON.tribune,3,1)
  assert.equal(cues.count,2,'lisible par la mise à jour audio de l’image suivante')
  // Image N+1 sans lecture (haut-parleur coupé, pause) : le moteur périme la file.
  expire()
  assert.equal(cues.count,0,'jamais joué en retard')
  // Sur un match entier sans audio, la file ne grossit pas.
  const engine=createEngine(createQuality('high',{mobile:false,cores:8,memory:16}))
  const m=new Match({stadium:'biyem',rule:'timed',control:'team',difficulty:1,seed:5})
  m.series.intro=false
  let max=0
  for(let i=0;i<60*40;i++){
    m.update(1/120,{x:1,z:0,pass:i%90===0,shoot:i%240===120,swap:false,sprint:true})
    m.update(1/120,{x:1,z:0,pass:false,shoot:false,swap:false,sprint:true})
    engine.step(m,1/60,{goal:m.phase==='goal'?.5:0})
    max=Math.max(max,cues.count)
  }
  assert.ok(max<=CUES)
  engine.step(m,1/60,{});engine.step(m,1/60,{})
  assert.ok(cues.count<=CUES)
  vide()
})

test('le son part à l’image de l’effet : demandé à l’image N, joué à la mise à jour audio suivante',()=>{
  vide()
  const engine=createEngine(createQuality('high',{mobile:false,cores:8,memory:16}))
  const m=new Match({stadium:'biyem',rule:'timed',control:'team',difficulty:1,seed:5})
  m.series.intro=false
  // Ordre de main.ts : audio.update(image N) puis scene.frame(image N).
  const dt=1/60,journal=[]
  let image=0,demande=-1,joue=-1
  for(let age=BUT.entree-3*dt;age<BUT.entree+4*dt;age+=dt,image++){
    effectCues(()=>{if(joue<0)joue=image},()=>{if(joue<0)joue=image})
    engine.step(m,dt,{goal:age,top:true})
    for(let i=0;i<cues.count;i++)if(cues.id[i]===SON.bandeau&&demande<0)demande=image
    journal.push(cues.count)
  }
  assert.ok(demande>=0,'le bandeau de but demande son souffle en entrant')
  assert.equal(joue,demande+1,'retard : une image, jamais d’avance')
  // Une seule demande par but.
  let demandes=0
  for(let age=BUT.entree+4*dt;age<3;age+=dt){
    engine.step(m,dt,{goal:age,top:true})
    for(let i=0;i<cues.count;i++)if(cues.id[i]===SON.bandeau)demandes++
    effectCues(()=>{},()=>{})
  }
  assert.equal(demandes,0,'pas de second souffle pendant le même but')
  engine.step(m,dt,{goal:0,top:true})
  for(let age=0;age<2;age+=dt){
    engine.step(m,dt,{goal:age,top:true})
    for(let i=0;i<cues.count;i++)if(cues.id[i]===SON.bandeau)demandes++
    effectCues(()=>{},()=>{})
  }
  assert.equal(demandes,1,'le but suivant a le sien')
  vide()
})

// Graphe Web Audio minimal, comme dans tests/publicSound.test.mjs.
class Param{
  value=1
  setValueAtTime(v){this.value=v}
  setTargetAtTime(v){this.value=v}
  linearRampToValueAtTime(v){this.peak=Math.max(this.peak??0,v)}
  exponentialRampToValueAtTime(){}
  cancelScheduledValues(){}
}
class Node{
  gain=new Param();frequency=new Param();Q=new Param();pan=new Param();playbackRate=new Param()
  connect(to){this.to=to;return to}
  disconnect(){}
  start(at){this.at=at}
  stop(at){this.stopped=at??0}
}
class Sample extends Node{}
test('les sons d’effets passent par le bus « effets » de sound.ts, au niveau de leur recette',t=>{
  const created=[]
  class Context{
    state='running';currentTime=12;sampleRate=16000;destination=new Node()
    createBuffer(n,length,rate){
      const data=Array.from({length:n},()=>new Float32Array(length))
      return {getChannelData:i=>data[i],duration:length/rate}
    }
    createGain(){const n=new Node();created.push(['gain',n]);return n}
    createBufferSource(){const n=new Sample();created.push(['bruit',n]);return n}
    createOscillator(){const n=new Node();created.push(['note',n]);return n}
    createStereoPanner(){return new Node()}
    createBiquadFilter(){return new Node()}
    createDynamicsCompressor(){
      const node=new Node()
      for(const name of ['threshold','knee','ratio','attack','release'])node[name]=new Param()
      return node
    }
  }
  globalThis.AudioBufferSourceNode=Sample
  globalThis.AudioContext=Context
  t.after(()=>{delete globalThis.AudioBufferSourceNode;delete globalThis.AudioContext})
  const sound=new Sound(()=>{throw Error('hors ligne')})
  sound.setMix({crowd:0,music:0,effects:1})
  sound.enable(true)
  const m=new Match({stadium:'biyem',rule:'timed',control:'team',difficulty:1,seed:5})
  m.series.intro=true
  sound.start(m)
  m.series.intro=false;sound.called=true;sound.nextChirp=1e9
  vide()
  sound.update(m,1/60)
  created.length=0
  cue(SON.contact,12,1)
  sound.update(m,1/60)
  assert.equal(cues.count,0,'la mise à jour audio vide la file')
  const sources=created.filter(([k])=>k!=='gain').map(([,n])=>n)
  const attendu=couches('contact',1,VARIATION[0])
  assert.equal(sources.length,attendu.length)
  for(const s of sources){
    assert.ok(s.at>=12&&s.at<12+.1,'démarre à l’horloge audio courante')
    // source → (filtre) → gain → panoramique → bus des effets.
    let n=s.to
    while(n&&n!==sound.buses.effects&&n.to)n=n.to
    assert.equal(n,sound.buses.effects)
  }
  const niveaux=created.filter(([k])=>k==='gain').map(([,n])=>n.gain.peak).filter(v=>v!==undefined)
  assert.ok(Math.abs(niveaux.reduce((s,v)=>s+v,0)-somme(attendu))<1e-9)
  // Son coupé : rien n'est créé et rien ne reste en file.
  sound.enable(false)
  created.length=0
  cue(SON.contact,0,1)
  sound.update(m,1/60)
  assert.equal(created.filter(([k])=>k!=='gain').length,0)
  expire();expire()
  assert.equal(cues.count,0)
})

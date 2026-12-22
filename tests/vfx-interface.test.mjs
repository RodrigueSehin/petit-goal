// Habillage d'écran des effets (src/vfx/effets.css, ecran.ts, familles et
// calque « interface ») : direction commune, bandeaux bornés, aucun
// clignotement, « Réduire les effets », écritures DOM seulement au
// changement, carte comptée en temps de jeu, bulles qui évitent le
// ballon, le porteur et l'interface.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,readdirSync } from 'node:fs'
import { ENTREE,SORTIE,BUT,CARTE,CRIS,PAS,TENUE,phaseDuBut,phaseDeCarte,zones,zone,couvert,place,placeBulle } from '../src/vfx/familles/interface.ts'
import { familles } from '../src/vfx/catalogue.ts'
import { makeRng } from '../src/vfx/rng.ts'

const lire=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const css=lire('src/vfx/effets.css').replace(/\/\*[\s\S]*?\*\//g,'')
const html=lire('index.html')
const feuilles=['src','src/ui','src/shootout','src/vfx'].flatMap(d=>readdirSync(new URL('../'+d,import.meta.url)).filter(f=>f.endsWith('.css')).map(f=>d+'/'+f))
const sec=s=>s.endsWith('ms')?parseFloat(s)/1000:parseFloat(s)
const variable=nom=>css.match(new RegExp('--'+nom+':([^;}]+)'))?.[1].trim()
// Sélecteurs d'une liste, sans couper dans les parenthèses.
function liste(s){
  const out=[]
  let depth=0,start=0
  for(let i=0;i<s.length;i++){
    if(s[i]==='(')depth++
    else if(s[i]===')')depth--
    else if(s[i]===','&&!depth){out.push(s.slice(start,i).trim());start=i+1}
  }
  out.push(s.slice(start).trim())
  return out
}
// Corps de la première règle hors @media dont un des sélecteurs est exactement celui donné.
function regle(source,selecteur){
  for(const [,s,corps] of source.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(!s.includes('@')&&liste(s).includes(selecteur))return corps
  return ''
}
const FORMATS=[[960,540],[390,844],[1920,1080],[1366,768],[844,390],[360,640],[1024,1366]]
const clamp=(a,x,b)=>Math.max(a,Math.min(b,x))

test('une seule direction : mêmes temps d’entrée et de sortie dans le CSS et dans le minutage',()=>{
  assert.equal(sec(variable('fx-entree')),ENTREE)
  assert.equal(sec(variable('fx-sortie')),SORTIE)
  assert.ok(ENTREE<=.2,'entrée ≤ 0,2 s')
  assert.ok(SORTIE<=.3,'sortie ≤ 0,3 s')
  // Bandeau de but : entrée, tenue lisible, sortie, dans le temps du jeu.
  assert.ok(BUT.fin-BUT.entree-ENTREE-SORTIE>=.3,'tenue d’au moins 0,3 s')
  assert.equal(phaseDuBut(0),0);assert.equal(phaseDuBut(BUT.entree-.001),0)
  assert.equal(phaseDuBut(BUT.entree),1);assert.equal(phaseDuBut(BUT.fin-SORTIE-.001),1)
  assert.equal(phaseDuBut(BUT.fin-SORTIE+.001),2);assert.equal(phaseDuBut(BUT.fin),0)
  // Carte : 0,9 s de jeu, sortie ≤ 0,3 s.
  assert.ok(CARTE.ticks/120<=1&&CARTE.sortie/120<=.3&&CARTE.sortie/120>=SORTIE-.01)
  assert.equal(phaseDeCarte(-1),0);assert.equal(phaseDeCarte(0),1)
  assert.equal(phaseDeCarte(CARTE.ticks-CARTE.sortie),2);assert.equal(phaseDeCarte(CARTE.ticks),0)
  assert.equal(CRIS.length,5)
  // La plaque commune : aplat, trait d'encre, ombre dure, sans flou ni dégradé.
  const plaque=regle(css,':where(#goalFlash,#teamAction b,#rush)')
  assert.match(plaque,/background:var\(--fx-fond\)/)
  assert.match(plaque,/border:var\(--fx-trait\) solid var\(--fx-encre\)/)
  assert.match(plaque,/box-shadow:inset 0 -\.2em 0 var\(--fx-teinte[^;]*\),0 \.17em 0 var\(--fx-encre\)/)
  for(const id of ['#goalFlash','#teamAction','#teamAction b','#rush','#shout','#scoreFlash','#power:after','#cue.glory:before']){
    const r=regle(css,id)
    assert.doesNotMatch(r,/radial-gradient|blur\(|filter:|text-shadow:[^;]*\dpx \d+px \d+px/,id+' : ni trame, ni flou')
  }
  assert.doesNotMatch(css.replace(/#power[^}]+}/g,''),/linear-gradient|radial-gradient/,'aucun dégradé hors de la jauge')
  // Polices du jeu seulement.
  for(const [,f] of css.matchAll(/font:[^;}]*?var\(--([a-z]+)\)/g))assert.ok(['display','bold'].includes(f))
  // Les anciennes règles ne traînent plus dans les autres feuilles.
  const sans=f=>lire(f).replace(/\/\*[\s\S]*?\*\//g,'')
  assert.doesNotMatch(sans('src/street.css'),/#goalFlash\s*\{|#shout\s*\{|#scoreFlash\s*\{/)
  assert.doesNotMatch(sans('src/arcade.css'),/#rush\s*[{.:]|boost-in|boost-away|#power:after/)
  assert.doesNotMatch(sans('src/matchday.css'),/#teamAction( b)?\s*\{/)
  assert.doesNotMatch(sans('src/style.css'),/#power(\.loading)?:after/)
  for(const id of ['goalFlash','shout','scoreFlash','teamAction','rush','power','cue','activeCard','meters'])assert.ok(html.includes('id="'+id+'"'),id)
})

test('aucun bandeau ne dépasse la hauteur fixée, et le bandeau de but reste hors de la zone du ballon et du buteur',()=>{
  const [,min,vh,max]=variable('fx-bandeau').match(/^clamp\((\d+)px,([\d.]+)vh,(\d+)px\)$/)
  assert.ok(+vh<=12&&+max<=110,'bandeau de but : 12 % de la hauteur au plus')
  const portrait=css.match(/@media\(max-aspect-ratio:1\/1\)\{\s*:root\{--fx-bandeau:clamp\((\d+)px,([\d.]+)vh,(\d+)px\)\}/)
  assert.ok(portrait&&+portrait[2]<=10,'plus mince encore en portrait')
  const but=regle(css,'#goalFlash')
  assert.match(but,/height:var\(--fx-bandeau\)/)
  const [,bas]=but.match(/bottom:max\(([\d.]+)%/)
  const [,tourne]=but.match(/rotate:(-?[\d.]+)deg/)
  assert.doesNotMatch(but,/inset:/)
  for(const [w,h] of FORMATS){
    const haut=w<h?clamp(+portrait[1],h*portrait[2]/100,+portrait[3]):clamp(+min,h*vh/100,+max)
    // Bord le plus haut du bandeau, inclinaison comprise.
    const sommet=h-(h*bas/100+haut)-Math.abs(Math.sin(tourne*Math.PI/180))*w*1.04/2
    assert.ok(haut/h<=.13,w+'×'+h+' : '+(haut/h*100).toFixed(1)+' % de la hauteur')
    // Le ballon dans le filet est au centre (40 à 62 % de la hauteur) et le
    // buteur occupe 15 à 81 % : le bandeau commence plus bas.
    assert.ok(sommet/h>=.8,w+'×'+h+' : le bandeau commence à '+(sommet/h*100).toFixed(1)+' %')
  }
  // Bandeau d'équipe : une plaque et deux filets, plus de cadre ni de lueur.
  const equipe=regle(css,'#teamAction')
  assert.doesNotMatch(equipe,/box-shadow|background/,'le conteneur plein écran ne peint rien')
  const filet=regle(css,'#teamAction:before')
  const [,px,pct]=filet.match(/height:max\((\d+)px,([\d.]+)vh\)/)
  assert.ok(+px<=5&&+pct<=.6,'filets de 5 px ou 0,6 % au plus')
  const titre=regle(css,'#teamAction b')
  const [,,tvh,tmax]=titre.match(/font:400 clamp\((\d+)px,([\d.]+)vh,(\d+)px\)/)
  for(const [,h] of FORMATS)assert.ok(clamp(17,h*tvh/100,+tmax)*1.75/h<=.1,'plaque du combo ≤ 10 % de la hauteur')
  // Carte de spéciale : dans la colonne du tableau, petite.
  const carte=regle(css,'#rush')
  assert.match(carte,/left:var\(--md-left/);assert.match(carte,/top:var\(--fx-y,/)
  assert.match(regle(css,'#rush.droite'),/left:auto;right:var\(--md-right/)
  const [,cmin,cvmin,cmax]=carte.match(/font-size:clamp\((\d+)px,([\d.]+)vmin,(\d+)px\)/)
  for(const [w,h] of FORMATS){
    const corps=clamp(+cmin,Math.min(w,h)*cvmin/100,+cmax)
    // Portrait de 2,7 em, marges et trait : 3,7 em de haut au plus. Le corps
    // ne descend pas sous 11 px : 10,5 % sur un téléphone couché de 390 px.
    assert.ok(corps*3.7/h<=.11,w+'×'+h+' : carte ≤ 11 % de la hauteur')
    assert.ok(Math.min(19*corps,.6*w)/w<=.61,'et jamais plus de 60 % de la largeur')
  }
  assert.doesNotMatch(carte,/top:2\d%|width:clamp\(142px/)
})

test('aucune animation ne clignote plus de deux fois par seconde, aucun éclair plein écran',()=>{
  let vues=0
  for(const f of feuilles){
    const source=lire(f).replace(/\/\*[\s\S]*?\*\//g,'')
    for(const [decl] of source.matchAll(/animation:[^;}]+/g)){
      vues++
      const temps=[...decl.matchAll(/(?<![\w-])(\d*\.?\d+m?s)\b/g)].map(m=>sec(m[1]))
      if(/infinite/.test(decl)){
        const periode=temps[0]*(/alternate/.test(decl)?2:1)
        assert.ok(periode>=.5,f+' : '+decl+' se répète plus de deux fois par seconde')
        assert.doesNotMatch(f,/effets\.css|matchday|street/,'aucune animation sans fin pendant le match')
      }
    }
    assert.doesNotMatch(source,/animation-iteration-count:\s*(infinite|[3-9]|\d\d)/,f)
  }
  assert.ok(vues>=10)
  // Dans les effets : chaque animation joue une fois, et son opacité ne
  // fait jamais l'aller-retour (pas de clignotement dans une image clé).
  assert.doesNotMatch(css,/infinite|alternate|steps\(/)
  const cles=[...css.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})+)\}/g)]
  assert.ok(cles.length>=6)
  for(const [,nom,corps] of cles){
    const pas=[...corps.matchAll(/(from|to|\d+%)\{([^}]*)\}/g)].map(([,k,v])=>[k==='from'?0:k==='to'?100:parseFloat(k),v.match(/opacity:([\d.]+)/)?.[1]])
      .filter(([,o])=>o!==undefined).sort((a,b)=>a[0]-b[0]).map(([,o])=>+o)
    const monte=pas.every((v,i)=>!i||v>=pas[i-1]),descend=pas.every((v,i)=>!i||v<=pas[i-1])
    assert.ok(monte||descend,nom+' : opacité monotone')
    assert.doesNotMatch(corps,/filter|background|box-shadow/,nom+' n’anime ni filtre, ni fond, ni ombre')
  }
  // Rien de plein écran n'est peint par les effets : le seul conteneur
  // « inset:0 » est celui du combo d'équipe, sans fond.
  const plein=[...css.matchAll(/([^{}]+)\{([^{}]*inset:0[^{}]*)\}/g)]
  assert.equal(plein.length,1)
  assert.equal(plein[0][1].trim(),'#teamAction')
  // La vignette de la célébration est fixe : aucune animation ne porte sur #hud.
  for(const f of feuilles)assert.doesNotMatch(lire(f),/#hud(\.celebrate)?(:has\([^)]*\))?\s*\{[^}]*animation/,f)
})

test('« Réduire les effets » et la préférence du système remplacent les mouvements par des fondus',()=>{
  // Sélecteurs animés en temps normal.
  const animes=[]
  for(const [,selecteurs,corps] of css.matchAll(/([^{}@]+)\{([^{}]*animation:[^{}]*)\}/g)){
    if(/effets-reduits/.test(selecteurs))continue
    for(const s of selecteurs.split(','))animes.push([s.trim().replace(/^:where/,':is'),corps])
  }
  assert.ok(animes.length>=8)
  const bloc=css.match(/@media\(prefers-reduced-motion:reduce\)\{((?:[^{}]*\{[^{}]*\})+)\s*\}/)[1]
  const classe=[...css.matchAll(/(body\.effets-reduits[^{}]+)\{([^{}]*)\}/g)].map(([,s,c])=>[s,c])
  assert.ok(classe.length>=4)
  for(const [s,c] of classe){
    for(const [,nom] of c.matchAll(/animation:([\w-]+)/g))assert.ok(['fx-fondu','fx-fondu-sort','none'].includes(nom),s+' : '+nom)
    assert.doesNotMatch(c,/translate|scale|rotate|clip-path/)
  }
  for(const [,nom] of bloc.matchAll(/animation:([\w-]+)/g))assert.ok(['fx-fondu','fx-fondu-sort','none'].includes(nom))
  // Chaque élément animé est repris dans les deux blocs.
  const tous=classe.map(([s])=>s).join(',')
  for(const cible of ['#goalFlash','#rush','#teamAction[data-fx=entre] b','#teamAction[data-fx=sort] b','#teamAction[data-fx=entre]:before',
    '#teamAction[data-fx=sort]:after','#shout','#cue.glory','.score','#power:after']){
    assert.ok(tous.includes(cible),'option du jeu : '+cible)
    if(cible!=='.score')assert.ok(bloc.includes(cible),'préférence du système : '+cible)
  }
  // Le saut du score est déjà réservé à « no-preference » dans matchday.css.
  assert.match(lire('src/matchday.css'),/prefers-reduced-motion:no-preference\)\s*\{[\s\S]*md-goal \.42s/)
  for(const nom of ['fx-fondu','fx-fondu-sort']){
    const corps=css.match(new RegExp('@keyframes '+nom+'\\{([^@]*?\\})\\}'))[1]
    assert.match(corps,/opacity/);assert.doesNotMatch(corps,/translate|scale|clip-path/)
  }
  // Le banc de tournage masque tout l'habillage d'un coup.
  assert.match(css,/body\.effets-masques :is\(#goalFlash,#teamAction,#rush\)\{visibility:hidden\}/)
})

// Faux document : compte les écritures, élément par élément.
function faux(){
  const ecrits={n:0}
  const noeud=id=>{
    const classes=new Set(),props=new Map()
    const data=new Proxy({},{set(t,k,v){ecrits.n++;t[k]=v;return true}})
    const n={id,classes,props,_hidden:true,_text:'',offsetWidth:100,offsetHeight:20,offsetTop:0,offsetLeft:0,
      dataset:data,
      get hidden(){return n._hidden},set hidden(v){ecrits.n++;n._hidden=v},
      get textContent(){return n._text},set textContent(v){ecrits.n++;n._text=v},
      style:{setProperty(k,v){ecrits.n++;props.set(k,v)},removeProperty(k){ecrits.n++;props.delete(k)}},
      classList:{toggle(c,on){ecrits.n++;on?classes.add(c):classes.delete(c)},contains:c=>classes.has(c)},
      get firstElementChild(){return n.child??=noeud(id+'>b')}}
    return n
  }
  const nodes=new Map()
  const body=noeud('body')
  globalThis.document={body,getElementById:id=>nodes.get(id)??nodes.set(id,noeud(id)).get(id)}
  globalThis.innerWidth=960;globalThis.innerHeight=540
  return {ecrits,body,el:id=>document.getElementById(id)}
}

test('ecran.ts : le bandeau de but suit le temps du jeu et n’écrit que lorsqu’une valeur change',async()=>{
  const {ecrits,body,el}=faux()
  const {annonceBut,annonceEquipe,carte,jauge,createEcran}=await import('../src/vfx/ecran.ts')
  const {Match}=await import('../src/match.ts')
  const m=new Match({stadium:'biyem',rule:'timed',control:'team',difficulty:1,seed:5})
  m.scorer=0;m.score[0]=2;m.score[1]=1
  const flash=el('goalFlash')
  // Hors but : aucune écriture, image après image.
  for(let i=0;i<120;i++)annonceBut(m,0,'LN',1,false)
  assert.equal(ecrits.n,0)
  const dt=1/60
  let age=0,avant=0,ecrituresTenues=0
  const etats=[]
  for(;age<BUT.fin+.2;age+=dt){
    avant=ecrits.n
    annonceBut(m,age,'LN',1,false)
    if(ecrits.n===avant)ecrituresTenues++
    etats.push([age,flash.hidden,flash.dataset.fx])
  }
  const visible=etats.filter(([,h])=>!h)
  assert.ok(Math.abs(visible[0][0]-BUT.entree)<dt,'entre à '+BUT.entree+' s du but')
  assert.ok(Math.abs(visible.at(-1)[0]-BUT.fin)<dt*1.5,'a disparu à '+BUT.fin+' s')
  assert.equal(visible[0][2],'entre');assert.equal(visible.at(-1)[2],'sort')
  const sortie=visible.find(([,,fx])=>fx==='sort')[0]
  assert.ok(Math.abs(sortie-(BUT.fin-SORTIE))<dt)
  assert.equal(el('shout').textContent,'Dedans !')
  assert.equal(el('scoreFlash').textContent,'LN   ★   2 – 1')
  assert.ok(flash.props.get('--fx-teinte'))
  // Trois changements d'état seulement : toutes les autres images n'écrivent rien.
  assert.ok(etats.length-ecrituresTenues<=3,'écritures sur '+(etats.length-ecrituresTenues)+' images')
  // But adverse.
  m.scorer=1
  annonceBut(m,0,'LN',1,false);annonceBut(m,BUT.entree+.01,'Zeca',3,false)
  assert.equal(el('shout').textContent,'Ils marquent !')
  assert.ok(flash.classes.has('red'))
  // Effets réduits : une classe sur <body>, posée une fois.
  avant=ecrits.n
  annonceBut(m,BUT.entree+.02,'Zeca',3,true)
  assert.ok(body.classes.has('effets-reduits'))
  assert.equal(ecrits.n,avant+1)
  annonceBut(m,BUT.entree+.03,'Zeca',3,true)
  assert.equal(ecrits.n,avant+1)
  annonceBut(m,0,'Zeca',3,false)
  assert.ok(!body.classes.has('effets-reduits')&&flash.hidden)

  // Jauge : pourcentage entier, écrit seulement quand il change.
  const power=el('power')
  jauge('#ffcc00',.5,true)
  assert.equal(power.props.get('--load'),'50%');assert.equal(power.props.get('--accent'),'#ffcc00');assert.ok(power.classes.has('loading'))
  avant=ecrits.n
  for(let i=0;i<60;i++)jauge('#ffcc00',.5004,true)
  assert.equal(ecrits.n,avant,'même valeur : aucune écriture')
  jauge('#ffcc00',1.4,false)
  assert.equal(power.props.get('--load'),'100%');assert.ok(!power.classes.has('loading'))

  // Carte de spéciale : ouverte par roster.ts, fermée en pas de jeu.
  const rush=el('rush')
  el('activeCard').offsetTop=96;el('activeCard').offsetHeight=44;el('meters').offsetTop=64;el('meters').offsetHeight=16
  el('face').offsetTop=-20;el('face').offsetHeight=45
  m.phase='play';m.playTick=500;m.ball.vx=18;m.ball.x=4
  carte.ouvre(m)
  assert.ok(!rush.hidden);assert.equal(rush.dataset.fx,'entre')
  assert.ok(!rush.classes.has('droite'),'le ballon part à droite : carte à gauche, loin de la cage visée')
  assert.equal(rush.props.get('--fx-y'),96+44+7+'px','sous la fiche du porteur')
  avant=ecrits.n
  // Le ralenti du combo d'équipe ou une pause n'y changent rien : seuls les pas comptent.
  for(let t=0;t<CARTE.ticks-CARTE.sortie;t+=2){m.playTick=500+t;carte.suit(m);carte.suit(m);carte.suit(m)}
  assert.equal(ecrits.n,avant,'aucune écriture pendant la tenue')
  assert.equal(rush.dataset.fx,'entre')
  m.playTick=500+CARTE.ticks-CARTE.sortie;carte.suit(m)
  assert.equal(rush.dataset.fx,'sort');assert.ok(!rush.hidden)
  m.playTick=500+CARTE.ticks;carte.suit(m)
  assert.ok(rush.hidden,'fermée après '+CARTE.ticks+' pas')
  avant=ecrits.n
  for(let i=0;i<50;i++)carte.suit(m)
  assert.equal(ecrits.n,avant)
  // Remise en jeu : les pas s'arrêtent, le temps réel prend le relais et la carte part quand même.
  {
    const reel=performance.now
    let horloge=5000
    performance.now=()=>horloge
    try{
      m.playTick=700;m.ball.vx=18;carte.ouvre(m)
      for(let t=0;t<20;t+=2){m.playTick=700+t;horloge+=1000/60;carte.suit(m)}
      let images=0
      while(!rush.hidden&&images<600){horloge+=1000/60;carte.suit(m);images++}
      const attendu=(CARTE.ticks-20)/120*60+6
      assert.ok(images>attendu-8&&images<attendu+8,'fermée après '+images+' images d’arrêt de jeu (attendu ≈ '+attendu.toFixed(0)+')')
      // Une pause ne compte pas : aucune image, puis au plus 50 ms rattrapées.
      m.playTick=1200;carte.ouvre(m)
      horloge+=60000;carte.suit(m)
      assert.ok(!rush.hidden,'la carte attend la fin de la pause')
    }finally{performance.now=reel}
    m.playTick=1200+CARTE.ticks;carte.suit(m)
    assert.ok(rush.hidden)
  }
  // Remise en jeu : son bandeau arrive au même endroit, la carte sort aussitôt.
  {
    const reel=performance.now
    let horloge=9000
    performance.now=()=>horloge
    try{
      m.playTick=1500;m.ball.vx=18;carte.ouvre(m)
      m.playTick=1510;horloge+=83;carte.suit(m)
      assert.equal(rush.dataset.fx,'entre')
      m.restartKind='throw'
      horloge+=16;carte.suit(m)
      assert.equal(rush.dataset.fx,'sort','la carte sort dès la remise en jeu')
      let images=0
      while(!rush.hidden&&images<120){horloge+=1000/60;carte.suit(m);images++}
      assert.ok(images>=10&&images<=28,'cachée '+images+' images plus tard')
    }finally{performance.now=reel;m.restartKind=null}
  }
  // Pendant un combo d'équipe, le bandeau du combo parle seul : pas de carte.
  m.rush={team:0,club:0,source:0,relay:1,finisher:6,stage:2,since:m.playTick}
  m.playTick=1700;carte.ouvre(m)
  assert.ok(rush.hidden,'aucune carte pendant un combo d’équipe')
  m.rush=null
  // Ballon qui part vers la gauche : carte à droite, sous les outils.
  el('tools').offsetTop=15;el('tools').offsetHeight=40;el('timer').offsetLeft=123
  m.playTick=900;m.ball.vx=-18
  carte.ouvre(m)
  assert.ok(rush.classes.has('droite'));assert.equal(rush.props.get('--fx-y'),15+40+7+'px')
  // Un but la ferme tout de suite.
  m.phase='goal';carte.suit(m)
  assert.ok(rush.hidden)
  m.phase='play'

  // Bandeau d'équipe : entre avec le combo, sort après lui, une écriture par changement.
  const box=el('teamAction')
  annonceEquipe(m)
  avant=ecrits.n
  for(let i=0;i<30;i++)annonceEquipe(m)
  assert.equal(ecrits.n,avant);assert.ok(box.hidden)
  m.rush={team:0,club:0,source:0,relay:1,finisher:6,stage:0,since:m.playTick}
  annonceEquipe(m)
  assert.ok(!box.hidden);assert.equal(box.dataset.fx,'entre')
  assert.equal(box.firstElementChild.textContent,'Triangle de la Riviera')
  assert.ok(box.props.get('--edgeColor')&&box.props.get('--flash'))
  avant=ecrits.n
  for(let i=0;i<200;i++)annonceEquipe(m)
  assert.equal(ecrits.n,avant,'aucune écriture pendant le combo')
  m.rush=null
  const reel=performance.now
  let horloge=1000
  performance.now=()=>horloge
  try{
    annonceEquipe(m)
    assert.equal(box.dataset.fx,'sort');assert.ok(!box.hidden)
    horloge+=SORTIE*1000-5;annonceEquipe(m)
    assert.ok(!box.hidden)
    horloge+=10;annonceEquipe(m)
    assert.ok(box.hidden,'cachée après la sortie')
  }finally{performance.now=reel}
  // Combo fini par une sortie du ballon : la plaque laisse tout de suite la place au bandeau de remise en jeu.
  m.rush={team:1,club:4,source:3,relay:4,finisher:7,stage:2,since:m.playTick}
  annonceEquipe(m)
  assert.ok(!box.hidden);assert.equal(box.firstElementChild.textContent,'Marée haute')
  m.rush=null;m.restartKind='goalKick'
  annonceEquipe(m)
  assert.ok(box.hidden,'pas de sortie animée sous le bandeau de remise en jeu')
  avant=ecrits.n
  for(let i=0;i<20;i++)annonceEquipe(m)
  assert.equal(ecrits.n,avant)
  m.restartKind=null

  // Hors match et mesure du banc : tout est masqué d'une classe, sans rien remettre à zéro.
  const ecran=createEcran()
  m.playTick=2000;m.ball.vx=18;carte.ouvre(m)
  ecran.visible(false)
  assert.ok(body.classes.has('effets-masques'))
  ecran.hide();ecran.hide()
  ecran.visible(true)
  assert.ok(body.classes.has('effets-masques'),'toujours masqué tant qu’aucune image de match n’est revenue')
  assert.ok(!rush.hidden,'la carte en cours n’est pas détruite par un rendu de mesure')
  annonceBut(m,0,'LN',1,false)
  assert.ok(!body.classes.has('effets-masques'))
  avant=ecrits.n
  for(let i=0;i<10;i++){ecran.visible(true);annonceBut(m,0,'LN',1,false)}
  assert.equal(ecrits.n,avant)
  // Nouveau match : rien ne reste du précédent.
  const autre=new Match({stadium:'biyem',rule:'timed',control:'team',difficulty:1,seed:6})
  carte.suit(autre)
  assert.ok(rush.hidden)
  delete globalThis.document
})

test('bulles du public : jamais sur le ballon, le porteur ni l’interface, en 960×540 comme en 390×844',()=>{
  assert.ok(familles().some(f=>f.name==='interface'))
  const n=PAS.length>>1
  assert.ok(n>=48)
  assert.equal(PAS[0],0);assert.equal(PAS[1],0,'le premier essai est le point visé')
  const rng=makeRng(11)
  // Interface mesurée sur le jeu (boîtes des éléments, en pixels CSS).
  const ECRANS={
    '960×540':{w:960,h:540,hud:[[690,15,938,55],[123,22,248,51],[22,64,117,80],[22,15,117,59],[26,92,162,140],[412,18,548,55],[315,494,646,529]]},
    '390×844':{w:390,h:844,hud:[[140,24,380,63],[266,74,380,100],[12,71,104,86],[12,24,104,66],[10,84,130,128],[103,132,287,164],[18,689,139,810],[185,656,373,810]]}
  }
  for(const [nom,{w,h,hud}] of Object.entries(ECRANS)){
    const z=zones(40),p=place()
    let libres=0,essais=0,pire=0
    for(let k=0;k<3000;k++){
      z.n=0
      for(const r of hud)zone(z,...r)
      // Ballon et porteur n'importe où à l'écran, souvent près de la tribune.
      const bx=rng.range(20,w-20),by=k%3?rng.range(40,h*.5):rng.range(40,h-40)
      zone(z,bx-16,by-16,bx+16,by+16)
      const qx=bx+rng.range(-30,30),qy=by+rng.range(-10,30)
      zone(z,qx-14,qy-44,qx+14,qy+4)
      const bw=rng.range(90,190),bh=rng.range(34,56)
      // Point visé : un spectateur en haut de l'écran, ou le bord de la tribune.
      const ix=rng.range(0,w),iy=rng.range(20,h*.34)
      placeBulle(p,w,h,bw,bh,ix,iy,z,-1)
      essais++
      assert.ok(p.x-bw/2>=7.9&&p.x+bw/2<=w-7.9&&p.y-bh>=7.9&&p.y<=h-7.9,nom+' : la bulle reste dans l’écran')
      assert.equal(p.couvert,couvert(z,p.x-bw/2,p.y-bh,p.x+bw/2,p.y))
      if(!p.couvert)libres++
      pire=Math.max(pire,p.couvert)
      // Stable : la place trouvée est gardée à l'image suivante.
      const x=p.x,y=p.y,pas=p.pas
      placeBulle(p,w,h,bw,bh,ix,iy,z,pas)
      assert.equal(p.pas,pas);assert.equal(p.x,x);assert.equal(p.y,y)
    }
    assert.equal(libres,essais,nom+' : '+(essais-libres)+' bulles sur '+essais+' touchent encore une zone (pire '+pire.toFixed(0)+' px²)')
  }
  // Une bulle posée ne saute pas quand une place à peine meilleure se libère,
  // mais revient vers sa tribune quand la voie est franchement libre.
  const z=zones(8),p=place()
  zone(z,0,0,960,120)
  placeBulle(p,960,540,120,40,480,60,z,-1)
  const loin=p.pas
  assert.ok(loin>0&&!p.couvert)
  z.n=0
  placeBulle(p,960,540,120,40,480,60,z,loin)
  assert.equal(p.pas,loin<=TENUE?loin:0)
  // Sans aucune place libre, la moins mauvaise est rendue, jamais hors écran.
  z.n=0;zone(z,-10,-10,400,900)
  placeBulle(p,390,844,180,50,195,200,z,-1)
  assert.ok(p.couvert>0&&p.x>=98&&p.x<=292)
})

test('le calque des bulles ne crée plus rien par image',()=>{
  const source=lire('src/vfx/calque/interface.ts')
  const bulles=source.slice(source.indexOf('bulles(l:Layer)'))
  assert.doesNotMatch(bulles,/\.map\(|\.filter\(|\.sort\(|\.find\(|\.\.\.|\[\s*\]|new |=>/,'ni tableau, ni fermeture, ni objet dans le dessin')
  assert.doesNotMatch(source,/Math\.random|getBoundingClientRect/)
  // Libellé, police et largeur ne sont recalculés qu'au changement.
  assert.match(bulles,/if\(!label\|\|tag!==tagged\)/)
  assert.match(bulles,/if\(!width\)\{c\.font=font;width=/)
  assert.match(bulles,/if\(size!==fontSize\|\|!font\)/)
  // ecran.ts : aucune chaîne de style construite à chaque image.
  const ecran=lire('src/vfx/ecran.ts')
  assert.doesNotMatch(ecran,/style\.(opacity|transform)\s*=|innerHTML|setInterval|setTimeout|Math\.random/)
  assert.doesNotMatch(lire('src/roster.ts'),/setTimeout/,'la carte ne se ferme plus par minuterie')
  assert.doesNotMatch(lire('src/scene.ts'),/flash\.style|scoreFlash|translateX\('\+/,'le bandeau de but n’est plus animé image par image')
})

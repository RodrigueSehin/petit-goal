// Catalogue des moments filmés par scripts/filme-effets.mjs.
// Un moment : {nom, famille, duree, prelude?, params, scene, attendu, stade?, nuit?, planche?, note?}.
// scene(b,p) est sérialisée puis exécutée dans la page : elle ne capture
// rien de ce fichier. b est l'atelier de scripts/effets/atelier.mjs.
// Les durées sont en secondes de film, à 30 images et 60 pas par seconde.
import {catalog} from '../../src/specials/catalog.ts'
import {plays} from '../../src/combos.ts'

export const STADES=['biyem','douala','dschang','kribi','paris','rio','naples','buenos','london','tokyo','chezln']
export const VUES={dessus:1,jeu:0,cote:2}
export const FORMATS={
  '960x540':{width:960,height:540},
  '1920x1080':{width:1920,height:1080},
  '390x844':{width:390,height:844,tactile:true}
}

// Les 44 spéciales passent par les vraies commandes : Tir maintenu, jauge,
// puis geste. Le club du joueur prend le camp vert, poste 0, 1, 2 ou 6.
function speciale(b,p){
  const m=b.match({clubs:[p.club,p.club?0:1],graine:p.graine??7})
  const moi=[0,1,2,6][p.poste]
  const amis=[0,1,6].filter(i=>i!==moi)
  const ecarte=()=>{b.place(m,3,14,-9);b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,3,4,7)}
  const t0=.4
  // La direction déplace aussi le porteur : elle n'est donnée qu'à la fin
  // de la charge, pour viser sans quitter la place prévue.
  const tient=(vise={},de=t0)=>b.script([{de,e:{shoot:true}},{de,a:de+p.charge+.25,e:{shootHeld:true}},
    {de:de+p.charge-.14,a:de+p.charge+.08,e:vise}])
  switch(p.genre){
    case 'tir':
      b.cour(m,moi,p.x??7,p.z??1.5);ecarte()
      b.place(m,amis[0],-3,-6);b.place(m,amis[1],-5,6.5)
      if(p.gardienFige)b.fige(m,5)
      tient({z:p.vz??0});break
    case 'reprise':{
      // Un centre d'un partenaire. Tir est maintenu pendant le vol.
      b.cour(m,moi,p.x,p.z);ecarte()
      const passeur=amis[0]
      b.place(m,amis[1],-5,6.5);b.place(m,passeur,p.px,p.pz)
      b.donne(m,passeur);m.active=passeur
      b.a(t0,m=>{
        const q=m.players[moi],ball=m.ball
        const d=Math.hypot(q.x-ball.x,q.z-ball.z)-p.court
        m.launch(m.players[passeur],q.x,q.z,p.vitesse,b.portance(d,p.vitesse,ball.y,p.hauteur),moi)
      })
      tient({},t0+.04);break}
    case 'passe':
      b.cour(m,moi,p.x??0,p.z??0);ecarte()
      b.place(m,amis[0],p.rx??10,p.rz??-3);b.place(m,amis[1],p.ax??-6,p.az??7)
      if(p.rival)b.place(m,3,(p.x??0)+p.rival[0],(p.z??0)+p.rival[1],{fx:-1})
      tient({x:p.vx??1,z:p.vz??-.3});break
    case 'relance':
      b.cour(m,2,-18,0,true);ecarte()
      b.place(m,0,p.rx??-8,p.rz??-4);b.place(m,1,-6,5);b.place(m,6,-5,0)
      tient({x:1,z:p.vz??-.4});break
    case 'dribble':
      b.cour(m,moi,p.x??3,0);ecarte()
      b.place(m,amis[0],-3,-6);b.place(m,amis[1],-5,6.5)
      b.place(m,3,(p.x??3)+2.4,.12,{fx:-1})
      b.script([{de:0,a:3,e:{x:1}}])
      tient({x:1});break
    case 'feinte':
      b.cour(m,2,-18,0,true);ecarte()
      b.place(m,0,-7,-3);b.place(m,1,-6,5);b.place(m,6,-5,0)
      b.place(m,3,-15.8,.8,{fx:-1})
      tient({x:1});break
    case 'glissade':
      b.cour(m,moi,3.3,1.9);ecarte()
      b.place(m,amis[0],-6,-6);b.place(m,amis[1],-8,6.5)
      b.place(m,moi,3.3,1.9,{fx:0,fz:-1})
      b.place(m,3,4.2,0,{fx:-1});b.donne(m,3);m.active=moi
      tient();break
    case 'parade':
      // Situation de la leçon des gardiens : un Rouge menace, Tacle maintenu.
      b.cour(m,0,-5,0);ecarte()
      b.place(m,0,-7,-3);b.place(m,1,-6,5);b.place(m,6,-5,0)
      m.trainingThreat()
      tient()
      if(p.tir)b.a(t0+p.charge+.3,m=>{
        const q=m.players[3],ball=m.ball,X=m.pitch.halfLength
        const d=Math.hypot(X-.18+ball.x,p.tir.z-ball.z)
        m.launch(q,-X,p.tir.z,p.tir.vitesse,b.portance(d,p.tir.vitesse,ball.y,p.tir.hauteur),-1)
      })
      break
  }
  if(p.celebration!==undefined)b.celebration=p.celebration
  b.ouvre(m)
}

// Combo d'équipe : jauge pleine, puis la commande Combo.
function equipe(b,p){
  const m=b.match({clubs:[p.club,p.club?0:1],graine:p.graine??7})
  b.cour(m,0,5,3)
  b.place(m,1,10.5,0,{think:1.3});b.place(m,6,9,6,{think:1.3})
  b.place(m,3,13,-7);b.place(m,4,10,9);b.place(m,7,6,-8);b.fige(m,3,4,5,7)
  m.meter[0]=30
  b.script([{de:.5,e:{team:true}}])
  if(p.celebration!==undefined)b.celebration=p.celebration
  b.ouvre(m)
}

// Petits combos, avec les entrées de la démonstration du cours.
function petit(b,p){
  const m=b.match({clubs:[0,1]}),k=p.genre
  b.cour(m,0,k==='heel'?14:5,3)
  b.place(m,1,k==='depth'?9:10.5,0,{think:1.3});b.place(m,6,-2,8,{think:1.3})
  b.place(m,3,13,-7);b.place(m,4,10,9);b.place(m,7,6,-8);b.fige(m,3,4,5,7)
  b.script([{de:.5,e:{pass:true,through:k==='depth',callRun:k==='return',x:k==='heel'?-1:0}},
    {de:.7,e:{pass:k==='return',shoot:k!=='return'}}])
  b.celebration=1
  b.ouvre(m)
}

function geste(b,p){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,1.5,0)
  b.place(m,1,-3,-6);b.place(m,6,-5,6.5)
  b.place(m,3,p.rival??5.3,0,{fx:-1});b.place(m,4,14,9);b.place(m,7,14,-9);b.fige(m,3,4,7)
  b.script([{de:0,a:4,e:{x:1}},{de:p.t??.5,e:{gesture:p.geste}}])
  b.ouvre(m)
}

// Frappe ou passe ordinaire par appui bref. tenu > 0 remplit la jauge
// puis relâche avant le seuil : frappe ordinaire.
function frappe(b,p){
  const m=b.match({clubs:[0,1],graine:p.graine??7})
  b.cour(m,0,p.x??5,p.z??0)
  b.place(m,1,p.rx??-3,p.rz??-6);b.place(m,6,-5,6.5)
  b.place(m,3,14,-9);b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,3,4,7)
  if(p.gardienFige)b.fige(m,5)
  const t=p.t??.6
  b.script([{de:0,a:t,e:{x:1,z:p.cz??0,sprint:!!p.sprint}},
    p.passe?{de:t,e:{pass:true,x:1,z:p.vz??0}}:{de:t,e:{shoot:true,x:1,z:p.vz??0}},
    ...(p.tenu?[{de:t,a:t+p.tenu,e:{shootHeld:true,x:1,z:p.vz??0}}]:[]),
    ...(p.suite?[{de:p.suite,e:{pass:true,x:-1,z:1}}]:[])])
  if(p.celebration!==undefined)b.celebration=p.celebration
  b.ouvre(m)
}

// Poteau ou transversale : la frappe part de launch, comme toute frappe du
// match, avec une portance calculée pour toucher le cadre.
function cadre(b,p){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,8,-1)
  b.place(m,1,-3,-6);b.place(m,6,-5,6.5)
  b.place(m,3,14,-9);b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,3,4,5,7)
  b.script([{de:0,a:.6,e:{x:1}}])
  b.a(.62,m=>{
    const q=m.players[0],ball=m.ball,X=m.pitch.halfLength
    const z=p.haut?.8:m.goalHalfWidth+.03,v=p.haut?19:23
    const d=Math.hypot(X-.18-ball.x,z-ball.z)
    m.launch(q,X,z,v,b.portance(d,v,ball.y,p.haut?m.crossbar+.02:.9),-1)
  })
  b.ouvre(m)
}

// Notre frappe repoussée par le gardien adverse.
function arret(b,p){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,8,1)
  b.place(m,1,-3,-6);b.place(m,6,-5,6.5)
  b.place(m,3,14,-9);b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,3,4,7)
  b.script([{de:0,a:.6,e:{x:1}}])
  b.a(.62,m=>{
    const q=m.players[0],ball=m.ball,X=m.pitch.halfLength,k=m.players[5]
    const z=k.z+.38,d=Math.hypot(X-1-ball.x,z-ball.z)
    m.launch(q,X,z,p.vitesse??21,b.portance(d,p.vitesse??21,ball.y,1.05),-1)
  })
  b.ouvre(m)
}

// Tir adverse capté par notre gardien : la tribune réagit dans une bulle.
function menace(b){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,-5,0)
  b.place(m,0,-7,-3);b.place(m,1,-6,5);b.place(m,6,-5,0)
  b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,4,7)
  m.trainingThreat()
  b.a(.6,m=>m.trainingThreat(true))
  b.ouvre(m)
}

function tacle(b,p){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,p.glisse?-2:2.2,p.glisse?0:.5)
  b.place(m,1,-6,-6);b.place(m,6,-8,6.5)
  b.place(m,3,p.glisse?6:4.4,0,{fx:-1});b.place(m,4,14,9);b.place(m,7,14,-9);b.fige(m,3,4,7)
  b.donne(m,3);m.active=0
  if(p.glisse)b.script([{de:0,a:p.t,e:{x:1,sprint:true}},{de:p.t,e:{shoot:true,x:1,sprint:true}},{de:p.t,a:4,e:{x:1}}])
  else b.script([{de:.3,a:.6,e:{x:1,z:-.3}},{de:.45,e:{shoot:true,x:1,z:-.3}}])
  b.ouvre(m)
}

// Passe adverse coupée par un Vert placé dans le couloir.
function interception(b){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,3.2,1.1)
  b.place(m,1,-6,-6);b.place(m,6,-8,6.5)
  b.place(m,0,3.2,1.1,{fx:0,fz:-1})
  b.place(m,3,4,-5,{fx:-1});b.place(m,4,3,7,{fx:-1});b.place(m,7,14,-9);b.fige(m,3,4,7)
  b.donne(m,3);m.active=0
  b.script([{de:.5,a:.62,e:{x:1}}])
  b.a(.5,m=>m.pass(m.players[3],4))
  b.ouvre(m)
}

// Dégagement en touche. Le ramasseur rend le ballon aux Rouges.
function sortie(b){
  const m=b.match({clubs:[0,1]})
  b.cour(m,0,2,7.5)
  b.place(m,1,-3,-6);b.place(m,6,-5,2)
  b.place(m,3,14,-9);b.place(m,4,14,3);b.place(m,7,5,-9.5);b.fige(m,3,4,7)
  b.script([{de:0,a:.5,e:{x:.6,z:.8}}])
  b.a(.5,m=>m.launch(m.players[0],6,m.pitch.halfWidth+3,13,2.2,-1))
  b.ouvre(m)
}

// Touche pour les Verts : visée en pointillés puis lancer.
function touche(b,p){
  const m=b.match({clubs:[0,1]})
  m.kickoffPending=false
  b.ouvre(m)
  m.startRetrievalForTesting('throw',1)
  b.script([{de:p.passe,e:{pass:true}},{de:p.vise,a:p.lance,e:{x:1,z:-.5}},{de:p.lance,e:{pass:true,x:1,z:-.5}}])
}

function envoi(b){
  const m=b.match({clubs:[0,1]})
  b.ouvre(m,{decompte:3.1,titre:'La Santé  ·  Confirmé',sous:'Trois minutes, trois de champ et un gardien.'})
  b.script([{de:4.1,e:{pass:true,x:-1,z:-.6}}])
}

// Dernières secondes d'un match gagné 1-0, puis sifflet et écran de fin.
function fin(b){
  const m=b.match({clubs:[0,1]})
  m.kickoffPending=false
  m.score[0]=1
  m.elapsed=Math.round(178.6*120);m.time=178.6
  b.ouvre(m)
  b.script([{de:0,a:1.2,e:{x:1,z:.2}}])
}

// Séance : tirage et entrée du tireur passent hors film. Les Verts tirent.
function penalty(b,p){
  const m=b.match({clubs:[0,1],graine:p.graine})
  m.kickoffPending=false
  b.ouvre(m)
  m.startShootoutForTesting()
  m.series.first=0
  const T=p.tir
  b.script([{de:T-.75,a:T-.75+p.cote,e:{x:p.sens}},{de:T-.45,a:T-.45+p.haut,e:{z:-1}},
    {de:T,e:{shoot:true}},{de:T,a:T+p.force,e:{shootHeld:true}}])
  b.celebration=1
}

// Leçons de la cour : repères à la craie du calque 2D.
function lecon(b,p){
  b.banc.entrainer(p.etape)
  b.script(p.etape===0?[{de:.6,a:5,e:{x:1}}]:[{de:.8,a:1.6,e:{x:1}},{de:1.6,e:{shoot:true,x:1,z:.8}}])
}

// Réglages par spéciale. Sans entrée ici, le genre du catalogue suffit.
const REGLAGES={
  bend:{z:2.4,vz:-.5},drive:{x:6,z:0},dip:{x:5},float:{x:6,z:-1},fall:{x:1,z:0},skip:{x:8,z:-2},
  top:{x:9,z:-2.5},toe:{x:10,z:1},cross:{x:11,z:4.5,vz:-.6},spiral:{x:9,z:-6,vz:.5},spoon:{x:11,z:0},
  outside:{x:8,z:3,vz:-.5},thunder:{x:6,z:1.5},
  bike:{genre:'reprise',x:13.4,z:1,px:5,pz:-7.5,vitesse:11,hauteur:1.65,court:0},
  half:{genre:'reprise',x:10,z:0,px:2,pz:-6,vitesse:10,hauteur:.18,court:.65},
  thread:{rival:[2.4,.12],rx:8,rz:.4,vz:0},chip:{rival:[3.5,-.6],rx:8,rz:-1.5,vz:-.2},
  switch:{x:1,z:7.5,rx:9,rz:-8.5,vz:-1},stop:{rx:13,rz:-2,vz:-.15},wall:{rx:6,rz:-3.5,vz:-.5},
  blind:{rx:8,rz:-4,ax:8,az:5,vz:-.5},rail:{x:1,z:9.5,rx:12,rz:8.5,vz:0},heel:{x:8,z:0,rx:2,rz:1,vx:-1,vz:.3},
  skid:{x:-18.5,z:2,rx:-6,rz:-4},clear:{x:-18.5,z:2,rx:-4,rz:-5},
  lead:{genre:'relance'},bell:{genre:'relance',rx:2,rz:-3,vz:-.2},arc:{genre:'relance',rx:-4,rz:-9},
  bowl:{genre:'relance',rx:0,rz:-3,vz:-.2},fake:{genre:'feinte'},slide:{genre:'glissade'},
  rush:{genre:'parade'},
  reach:{genre:'parade',tir:{z:.85,vitesse:16,hauteur:1.55}},
  grip:{genre:'parade',tir:{z:.55,vitesse:21,hauteur:.9}},
  punch:{genre:'parade',tir:{z:.3,vitesse:17,hauteur:1.45}},
  magnet:{genre:'parade',tir:{z:1.5,vitesse:15,hauteur:.7}},
  read:{genre:'parade',tir:{z:.5,vitesse:16,hauteur:.8}},
}
const GENRES={shot:'tir',pass:'passe',dribble:'dribble'}
const POSTES=['Pointe','Relais','Gardien','Appui']
const speciales=catalog.map(s=>{
  const params={id:s.id,club:s.team,poste:POSTES.indexOf(s.role),charge:s.charge,genre:GENRES[s.kind],...REGLAGES[s.id]}
  if(!params.genre)throw Error('Genre manquant pour '+s.id)
  return {nom:s.id,famille:'speciales',duree:params.genre==='parade'?4:4.2,params,scene:speciale,
    attendu:['boost',...(params.genre==='parade'?['save']:[])],planche:true,
    note:s.player+' · '+s.name+' ('+s.kind+')'}
})
const noms=['triangle','bras-de-fer','express','crete','maree','correspondance','escada','patio','vesuvio','underpass','neon']
if(noms.length!==plays.length)throw Error('Onze combos attendus')
const equipes=plays.map((p,club)=>({nom:noms[club],famille:'combos-equipe',duree:5,params:{club,celebration:1},scene:equipe,
  attendu:['rush','combo'],planche:true,note:p.name+' · '+p.motif}))
const petits=[['une-deux','return'],['directe','direct'],['profondeur','depth'],['talonnade','heel']].map(([nom,genre])=>(
  {nom,famille:'petits-combos',duree:4,params:{genre},scene:petit,attendu:['combo']}))
const gestes=[['crochet','cut'],['passement','step'],['roulette','spin'],['petit-pont','bridge'],['feinte-de-frappe','fake']].map(([nom,g])=>(
  {nom,famille:'gestes',duree:3,params:{geste:g,rival:g==='bridge'?4.6:5.3},scene:geste,attendu:['trick']}))
const variantes=['glissade','poing-leve','avion','pas-croises','en-cadence']

export const moments=[
  ...speciales,
  {nom:'skid-tir',famille:'speciales-variantes',duree:4.2,params:{id:'skid',club:0,poste:3,charge:.58,genre:'tir',x:6,z:-1.5},
    scene:speciale,attendu:['boost'],planche:true,note:'Nono hors de sa surface : la relance devient un tir rasant'},
  {nom:'clear-tir',famille:'speciales-variantes',duree:4.2,params:{id:'clear',club:1,poste:3,charge:.58,genre:'tir',x:7,z:2.5,vz:-.5},
    scene:speciale,attendu:['boost'],planche:true,note:'Grâce hors de sa surface : enroulé inversé'},
  ...equipes,...petits,...gestes,
  {nom:'frappe-puissante',famille:'ordinaires',duree:3.5,params:{x:3,sprint:true,t:.7},scene:frappe,attendu:['kick']},
  {nom:'passe',famille:'ordinaires',duree:3.5,params:{x:0,passe:true,rx:8,rz:-3,vz:-.4,suite:1.9},scene:frappe,attendu:['pass']},
  {nom:'poteau',famille:'ordinaires',duree:3.5,params:{haut:false},scene:cadre,attendu:['kick','post']},
  {nom:'transversale',famille:'ordinaires',duree:3.5,params:{haut:true},scene:cadre,attendu:['kick','post']},
  {nom:'arret',famille:'ordinaires',duree:3.5,params:{},scene:arret,attendu:['kick','save']},
  {nom:'tacle',famille:'ordinaires',duree:3,params:{},scene:tacle,attendu:['tackle']},
  {nom:'tacle-glisse',famille:'ordinaires',duree:3.5,params:{glisse:true,t:1.05},scene:tacle,attendu:['tackle'],stade:'douala',
    note:'Douala imposé : la poussière n’existe que sur terre et sable'},
  {nom:'interception',famille:'ordinaires',duree:3,params:{},scene:interception,attendu:['pass','tackle']},
  {nom:'sortie',famille:'ordinaires',duree:5,params:{},scene:sortie,attendu:['out'],stade:'kribi',
    note:'Kribi imposé : à Londres la grille renvoie le ballon, il ne sort pas'},
  {nom:'coup-envoi',famille:'ordinaires',duree:6,params:{},scene:envoi,attendu:['pass']},
  {nom:'fin-match',famille:'ordinaires',duree:6,params:{},scene:fin,attendu:['end']},
  {nom:'but-ordinaire',famille:'buts',duree:5.6,params:{x:11,vz:.9,t:.5,gardienFige:true,celebration:1},scene:frappe,attendu:['kick','goal'],planche:true},
  {nom:'but-speciale',famille:'buts',duree:6,params:{id:'thunder',club:0,poste:0,charge:.58,genre:'tir',x:8,z:1.5,vz:.7,gardienFige:true,celebration:1},
    scene:speciale,attendu:['boost','goal'],planche:true},
  {nom:'but-combo-equipe',famille:'buts',duree:6.2,params:{club:0,celebration:1,graine:1},scene:equipe,attendu:['rush','combo','goal'],planche:true},
  ...variantes.map((v,k)=>({nom:'celebration-'+v,famille:'celebrations',duree:4.6,
    params:{x:11,vz:k%2?-.9:.9,t:.3,gardienFige:true,celebration:k},scene:frappe,attendu:['goal']})),
  {nom:'penalty-marque',famille:'penalties',prelude:6.9,duree:5.7,params:{graine:1,tir:.9,sens:1,cote:.2,haut:.1,force:.38},scene:penalty,attendu:['goal'],planche:true},
  {nom:'penalty-arrete',famille:'penalties',prelude:6.9,duree:5.3,params:{graine:2,tir:.9,sens:-1,cote:.17,haut:0,force:.38},scene:penalty,attendu:['save','miss'],planche:true},
  {nom:'penalty-poteau',famille:'penalties',prelude:6.9,duree:4,params:{graine:1,tir:.9,sens:1,cote:.3,haut:0,force:.42},scene:penalty,attendu:['post'],planche:true},
  {nom:'jauge',famille:'divers',duree:3,params:{x:4,t:.5,tenu:.45},scene:frappe,attendu:['kick']},
  {nom:'bulle-public',famille:'divers',duree:4,params:{},scene:menace,attendu:['save']},
  {nom:'touche',famille:'divers',prelude:2.2,duree:4,params:{passe:-99,vise:.5,lance:2},scene:touche,attendu:['pass'],stade:'biyem',
    note:'Visée de touche. Le retour du ballon par le ramasseur passe hors film'},
  {nom:'craie-couloir',famille:'divers',duree:4,params:{etape:0},scene:lecon,attendu:[],stade:'biyem',nuit:false,
    note:'Leçon 1 de la cour : chevrons et ligne d’arrivée'},
  {nom:'craie-lucarnes',famille:'divers',duree:4,params:{etape:5},scene:lecon,attendu:['kick'],stade:'biyem',nuit:false,
    note:'Leçon 6 : équerres des lucarnes'},
]
{
  const vus=new Set()
  for(const m of moments){if(vus.has(m.nom))throw Error('Nom en double '+m.nom);vus.add(m.nom)}
}
export const moment=nom=>moments.find(m=>m.nom===nom)

// Plan de tournage. Le rendu logiciel interdit la matrice complète.
const ROTATION=['douala','kribi','tokyo','london','rio','biyem']
const CLES=['thunder','switch','turn','magnet','vesuvio','frappe-puissante','poteau','arret',
  'but-ordinaire','but-combo-equipe','penalty-marque','penalty-arrete']
const HAUTE=['thunder','but-combo-equipe','arret','penalty-marque']
const AUTRES=['paris','buenos','dschang','naples']
export function plan(palier){
  const prises=[]
  const prise=(m,o)=>prises.push({moment:m,palier,graine:1,stade:m.stade??o.stade,nuit:m.nuit??o.nuit,vue:o.vue,format:o.format,dossier:o.dossier})
  if(palier==='A')moments.forEach((m,i)=>prise(m,{stade:ROTATION[i%6],nuit:(i+Math.floor(i/6))%2===1,vue:'dessus',format:'960x540',dossier:m.famille}))
  if(palier==='B')CLES.forEach((nom,i)=>{
    const m=moment(nom),o={stade:AUTRES[i%4],nuit:i%2===0}
    prise(m,{...o,vue:'jeu',format:'960x540',dossier:'jeu'})
    prise(m,{...o,vue:'dessus',format:'390x844',dossier:'telephone'})
  })
  if(palier==='C')for(const nom of HAUTE)for(const nuit of [false,true])
    prise(moment(nom),{stade:'naples',nuit,vue:'dessus',format:'1920x1080',dossier:nuit?'nuit':'jour'})
  return prises
}

// Caméra et temps (src/vfx/feel.ts). Le banc rend chaque image filmée,
// même quand le jeu en sauterait une : ces prises refont ce que fait la
// boucle du jeu (pas de rendu pendant un arrêt sur image) et demandent
// secousse, arrêt et resserrement à l'événement choisi, comme le ferait
// une famille, après les effets de l'image. La limite par seconde de
// feel.ts refuse la demande si une famille l'a déjà faite.
function tenue(b,p){
  const v=window.__vfxModule?.instance
  if(!v||!('held' in v.feel))return
  const app=b.banc.scene.app,rendre=app.render.bind(app)
  app.render=()=>{if(!v.feel.held)rendre()}
  const pas=v.engine.step
  let fait=false
  v.engine.step=(m,dt,o)=>{
    pas(m,dt,o)
    if(v.feel.held)b.note('tenues',(b.notes.tenues??0)+1)
    if(fait||dt<=0||!m.events.includes(p.sur))return
    fait=true
    if(p.arret)v.feel.stop(p.arret)
    if(p.secousse)v.feel.shake(p.secousse,p.axe?.[0]??0,p.axe?.[1]??0)
    if(p.champ)v.feel.punch(p.champ)
    b.note('demande',b.i-b.depart)
  }
}
const avecTenue=scene=>new Function('b','p','('+scene+')(b,p);('+tenue+')(b,p)')
moments.push(
  {nom:'camera-poteau',famille:'camera',duree:2.6,params:{haut:false,sur:'post',arret:'light',secousse:'medium',axe:[0,-1]},
    scene:avecTenue(cadre),attendu:['kick','post'],note:'Poteau en jeu : arrêt sur image léger et secousse dirigée, image réellement tenue'},
  {nom:'camera-but',famille:'camera',duree:3,params:{x:11,vz:.9,t:.5,gardienFige:true,celebration:1,sur:'goal',arret:'strong',secousse:'strong',champ:'medium'},
    scene:avecTenue(frappe),attendu:['kick','goal'],note:'But : arrêt sur image fort, secousse forte et resserrement'},
  {nom:'camera-frappe',famille:'camera',duree:2.2,params:{x:3,sprint:true,t:.7,sur:'kick',secousse:'light',champ:'light'},
    scene:avecTenue(frappe),attendu:['kick'],note:'Frappe : secousse légère et resserrement léger, sans arrêt'})
CLES.push('camera-poteau','camera-but')
// Séance vue du gardien : les Rouges tirent, on plonge du bon côté et à la bonne hauteur.
function penaltyGardien(b,p){
  const m=b.match({clubs:[0,1],graine:p.graine})
  m.kickoffPending=false
  b.ouvre(m)
  m.startShootoutForTesting()
  m.series.first=1
  b.chaque((i,t,g)=>{
    const s=g.spot
    if(!s||s.team!==1||s.strike<0||s.tick<s.strike-6||s.dive){b.penalty=null;return}
    const w=2*s.shot.v-1
    b.penalty={dive:{u:Math.abs(s.shot.u)<1/3?0:Math.sign(s.shot.u),v:Math.abs(w)<1/3?0:Math.sign(w)}}
  })
}
moments.push({nom:'penalty-gardien',famille:'penalties',prelude:6.9,duree:5.6,params:{graine:2},scene:penaltyGardien,attendu:['save'],
  note:'Vue du gardien : la caméra est derrière la cage, le filet au premier plan'})
// Famille « interface » : les mêmes scènes avec l'option « Réduire les effets ».
// Les annonces d'écran doivent alors fondre au lieu de bouger.
const reduit=scene=>new Function('b','p',`import('/src/shootout/desk.ts').then(d=>{d.preferences.motion=true});(${scene})(b,p)`)
moments.push(
  {nom:'reduit-but',famille:'interface',duree:3.4,params:{x:11,vz:.9,t:.5,gardienFige:true,celebration:1},scene:reduit(frappe),attendu:['kick','goal'],
    note:'« Réduire les effets » : le bandeau de but et le carton « BUT ! » fondent, sans glisser'},
  {nom:'reduit-speciale',famille:'interface',duree:2.6,params:moment('thunder').params,scene:reduit(speciale),attendu:['boost'],
    note:'« Réduire les effets » : la carte de spéciale fond, la jauge ne s’épaissit plus par à-coup'})

// Famille « jeu » : geste technique qui passe son adversaire. Les prises
// « gestes » d'origine laissent le rival à plus de deux mètres : le geste
// y est montré sans duel, donc sans retour. Ici le rival est à portée et
// la graine du match donne le dribble gagné.
function gesteReussi(b,p){
  const m=b.match({clubs:[0,1],graine:p.graine})
  b.cour(m,0,1.5,0)
  b.place(m,1,-3,-6);b.place(m,6,-5,6.5)
  b.place(m,3,p.rival,0,{fx:-1});b.place(m,4,14,9);b.place(m,7,14,-9);b.fige(m,3,4,7)
  b.script([{de:0,a:4,e:{x:1}},{de:.5,e:{gesture:p.geste}}])
  b.ouvre(m)
}
moments.push(...[['crochet','cut',3],['passement','step',3],['roulette','spin',3],['petit-pont','bridge',3],['feinte-de-frappe','fake',3]].map(([nom,g,graine])=>(
  {nom:nom+'-reussi',famille:'gestes',duree:3,params:{geste:g,rival:g==='bridge'?4.4:4.9,graine},scene:gesteReussi,attendu:['trick'],
    note:'Geste gagné face à un adversaire à portée : le retour de la famille « jeu »'})))

// Famille « buts » : but décisif (égalisation à 2 min 52, voir src/vfx/familles/buts-regles.ts).
// Le terrain d'atelier arrête le chrono : on rend au match son horloge et un
// score de 1-2 pendant le vol du ballon, gardien encore figé.
function decisif(b,p){
  const m=b.match({clubs:[p.club??0,p.club?0:1],graine:p.graine??7})
  b.cour(m,0,p.x??11,p.z??0)
  b.place(m,1,-3,-6);b.place(m,6,-5,6.5)
  b.place(m,3,14,-9);b.place(m,4,14,9);b.place(m,7,5,-9.5);b.fige(m,3,4,5,7)
  const t=p.t??.5
  b.script([{de:0,a:t,e:{x:1}},{de:t,e:{shoot:true,x:1,z:p.vz??0}}])
  b.a(t+(p.vol??.3),m=>{m.training=false;m.elapsed=Math.round((p.minute??172)*120);m.score[0]=1;m.score[1]=2})
  if(p.celebration!==undefined)b.celebration=p.celebration
  b.ouvre(m)
}
moments.push({nom:'but-decisif',famille:'buts',duree:5.6,params:{x:11,vz:.9,t:.5,celebration:0},scene:decisif,attendu:['kick','goal'],planche:true})

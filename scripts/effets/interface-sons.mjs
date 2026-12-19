// Mesure des sons du jeu, effets compris, à travers le vrai mixage de
// src/sound.ts. À lancer depuis la racine avec Chrome (CHROME_PATH) :
//   node scripts/effets/interface-sons.mjs [--json fichier] [--md] [--seul nom,…] [--stade id] [--graine n]
// Le contexte audio de la page est remplacé par un OfflineAudioContext :
// la classe Sound construit son graphe habituel (bus, gain général 0,65,
// compresseur −9 dB, rapport 5) et le rendu se fait hors ligne, sans
// haut-parleur. Chaque son est déclenché seul, à deux secondes du
// précédent. On relève la crête et le niveau moyen à la sortie (après le
// compresseur), la crête à l'entrée du compresseur, la durée au-dessus de
// −60 dBFS et la réduction de gain lue sur le compresseur.
// Les tableaux de docs/mixage.md viennent de ce script.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'

const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const seuls=arg('seul','')?.split(',').filter(Boolean)??[]

// Dans la page. Rien n'est capturé de Node.
async function mesure(cfg){
  const {Sound}=await import('/src/sound.ts')
  const {Match}=await import('/src/match.ts')
  const {SON,nomsDesSons}=await import('/src/vfx/sons.ts')
  const {cue}=await import('/src/vfx/catalogue.ts')
  const {catalog}=await import('/src/specials/catalog.ts')
  const RATE=48000,PAS=256
  // Hasard à graine : sound.ts tire la hauteur des frappes et le bruit avec Math.random.
  let graine=cfg.graine|0
  Math.random=()=>{
    graine=graine+0x6D2B79F5|0
    let t=Math.imul(graine^graine>>>15,1|graine)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
  const m=new Match({stadium:cfg.stade,rule:'timed',difficulty:1,control:'team',seed:7})
  m.series.intro=false
  // Les sons à mesurer. `joue` reçoit le mixeur et le match.
  const evt=(...e)=>(a,m)=>{m.events.length=0;m.events.push(...e);a.update(m,1/60);m.events.length=0}
  const sons=[]
  const ajoute=(nom,groupe,joue,o={})=>sons.push({nom,groupe,joue,duree:o.duree??2,mix:o.mix,seuil:o.seuil??.001})
  ajoute('strike(1) seul','existant',a=>a.strike(0,1))
  ajoute('strike(0,59) seul','existant',a=>a.strike(0,.59))
  ajoute('frappe (kick : strike + cri)','existant',evt('kick'))
  ajoute('passe (pass)','existant',evt('pass'))
  ajoute('tacle (tackle)','existant',evt('tackle'))
  ajoute('arrêt (save)','existant',evt('save'))
  ajoute('montant (post)','existant',evt('post'))
  ajoute('esquive (dodge)','existant',evt('dodge'))
  ajoute('but (goal) sans musique','existant',evt('goal'))
  ajoute('sifflet (out)','existant',evt('out'))
  ajoute('triple sifflet','existant',a=>a.whistle(true),{duree:2.5})
  // La montée d'abord : au départ, le jeu l'a déjà jouée pendant la charge.
  ajoute('montée de spéciale (Tonnerre)','existant',(a,m)=>{m.preparation={id:0,load:.6};a.update(m,1/60);m.preparation=undefined})
  ajoute('départ de spéciale (boost, sans frappe)','existant',(a,m)=>{m.boostPlayer=0;evt('boost')(a,m)})
  for(const club of [0,4,6,8])ajoute('combo d’équipe, club '+club,'existant',(a,m)=>{
    m.rush={team:0,club,source:0,relay:1,finisher:6,stage:0,since:m.playTick}
    evt('rush')(a,m);m.rush=null
  })
  ajoute('pas de course','existant',a=>{a.hiss(0,0,550,.105,.12);a.hiss(0,.01,1920,.051,.088)})
  for(const nom of nomsDesSons())for(const v of cfg.variantes)
    ajoute('SON.'+nom+(v?' (variante '+v+')':''),'effet',(a,m)=>{cue(SON[nom]??-1,0,1);a.update(m,1/60)})
  // Public et musique, pour situer les effets. Le fond de tribune ne
  // s'arrête jamais : la durée d'une réaction se compte au-dessus de −36 dBFS.
  const PORTE=.016
  for(const r of ['chance','save','miss','special','score'])
    ajoute('tribune « '+r+' »','public',(a,m)=>{a.lastCall=-5;a.reaction(m,{team:0,cue:r})},{duree:3.6,mix:{crowd:1,effects:0},seuil:PORTE})
  ajoute('fond de tribune (2 s)','public',()=>{},{duree:2.4,mix:{crowd:1,effects:0}})
  ajoute('musique : motif de 4 notes','musique',a=>a.jingle(),{duree:2,mix:{music:1,effects:0}})
  // Empilements réels : tout ce qui sonne sur le même événement.
  ajoute('pile frappe puissante (kick + SON.frappe)','pile',(a,m)=>{cue(SON.frappe,0,.7);evt('kick')(a,m)})
  ajoute('pile départ de spéciale (kick + boost + SON.depart)','pile',(a,m)=>{m.boostPlayer=0;m.preparation={id:0,load:.6};a.update(m,1/60);m.preparation=undefined;cue(SON.depart,0,1);evt('kick','boost')(a,m)})
  ajoute('pile départ de gardien (boost + SON.gardien)','pile',(a,m)=>{m.boostPlayer=2;cue(SON.gardien,0,1);evt('boost')(a,m)})
  ajoute('pile arrivée au montant (post + SON.arrivee)','pile',(a,m)=>{cue(SON.arrivee,0,1);evt('post')(a,m)})
  ajoute('pile arrêt (save + SON.contact)','pile',(a,m)=>{cue(SON.contact,0,.5);evt('save')(a,m)})
  ajoute('pile duel (tackle + SON.contact)','pile',(a,m)=>{cue(SON.contact,0,.6);evt('tackle')(a,m)})
  ajoute('pile combo d’équipe (rush + SON.equipe)','pile',(a,m)=>{
    m.rush={team:0,club:4,source:0,relay:1,finisher:6,stage:0,since:m.playTick}
    cue(SON.equipe,0,.6);evt('rush')(a,m);m.rush=null
  })
  ajoute('pile but, tout ouvert (goal + SON.but + SON.tribune + public + musique)','pile',(a,m)=>{
    m.goalPlayer=0;cue(SON.but,0,1);cue(SON.tribune,0,1);evt('goal')(a,m);a.lastCall=-5;a.reaction(m,{team:0,cue:'score'})
  },{duree:4,mix:{crowd:1,music:1,effects:1},seuil:PORTE})
  const liste=sons.filter(s=>!cfg.seuls.length||cfg.seuls.some(k=>s.nom.includes(k)))
  // Chaque son a sa fenêtre ; le mixage de la suivante se règle pendant
  // le dernier quart de seconde, hors mesure.
  const SAS=.25
  let fin=3
  for(const s of liste){s.t=fin;fin+=s.duree+SAS}
  const frames=Math.ceil(fin*RATE/PAS)*PAS

  let ctx,comp
  window.AudioContext=class extends OfflineAudioContext{
    constructor(){super(4,frames,RATE);ctx=this}
    // Le mixeur ne joue que si le contexte « tourne » : vrai pendant tout le rendu.
    get state(){return 'running'}
    resume(){return Promise.resolve()}
    createDynamicsCompressor(){
      // Entrée du compresseur sur les voies 2 et 3, sortie sur 0 et 1.
      comp=super.createDynamicsCompressor()
      const entree=this.createGain(),sortie=this.createChannelMerger(4)
      const a=this.createChannelSplitter(2),b=this.createChannelSplitter(2)
      entree.channelCount=2;entree.channelCountMode='explicit'
      entree.connect(comp);comp.connect(a);entree.connect(b)
      a.connect(sortie,0,0);a.connect(sortie,1,1);b.connect(sortie,0,2);b.connect(sortie,1,3)
      this.destination.channelCount=4;this.destination.channelCountMode='explicit';this.destination.channelInterpretation='discrete'
      for(const k of ['threshold','knee','ratio','attack','release'])entree[k]=comp[k]
      entree.connect=()=>sortie.connect(this.destination)
      return entree
    }
  }
  const audio=new Sound(p=>'/'+p)
  audio.setMix({music:0,crowd:0,effects:1})
  audio.enable(true)
  // Pas de sifflet ni de motif d'engagement dans la mesure.
  m.series.intro=true
  audio.start(m)
  m.series.intro=false;audio.called=true
  audio.nextChirp=1e9
  // Laisser le temps aux prises de tribune de se décoder.
  await new Promise(r=>setTimeout(r,cfg.attente))
  const prises=audio.buffers.size
  // Le gain général monte par setTargetAtTime : on l'attend avant le premier son.
  const reduction=new Float32Array(frames/PAS)
  const base={music:0,crowd:0,effects:1}
  let suivant=0
  for(let k=1;k<frames/PAS;k++){
    const t=k*PAS/RATE
    ctx.suspend(t).then(()=>{
      reduction[k]=comp.reduction
      while(suivant<liste.length&&liste[suivant].t<=t+1e-9){
        const s=liste[suivant++]
        s.t=t
        // L'horloge du mixeur n'avance qu'avec le jeu : deux secondes entre deux mesures.
        audio.clock+=2
        try{s.joue(audio,m)}catch(e){s.erreur=String(e)}
      }
      // Le changement de mixage est lissé sur 15 ms.
      const prochain=liste[suivant]
      if(prochain&&Math.abs(prochain.t-SAS+.03-t)<PAS/RATE/2)audio.setMix({...base,...prochain.mix})
      OfflineAudioContext.prototype.resume.call(ctx)
    })
  }
  const rendu=await ctx.startRendering()
  const L=rendu.getChannelData(0),R=rendu.getChannelData(1),L0=rendu.getChannelData(2),R0=rendu.getChannelData(3)
  const db=v=>v>0?20*Math.log10(v):-120
  const lignes=[]
  for(const s of liste){
    const a=Math.round(s.t*RATE),b=Math.min(frames,Math.round((s.t+s.duree)*RATE))
    let crete=0,entree=0,premier=-1,dernier=-1
    for(let i=a;i<b;i++){
      const v=Math.max(Math.abs(L[i]),Math.abs(R[i])),u=Math.max(Math.abs(L0[i]),Math.abs(R0[i]))
      if(v>crete)crete=v
      if(u>entree)entree=u
      if(v>s.seuil){if(premier<0)premier=i;dernier=i}
    }
    let somme=0,n=0
    if(premier>=0)for(let i=premier;i<=dernier;i++){somme+=(L[i]*L[i]+R[i]*R[i])/2;n++}
    let gr=0
    for(let k=Math.floor(a/PAS);k<Math.ceil(b/PAS);k++)if(reduction[k]<gr)gr=reduction[k]
    lignes.push({nom:s.nom,groupe:s.groupe,crete:+db(crete).toFixed(1),moyen:n?+db(Math.sqrt(somme/n)).toFixed(1):-120,
      entree:+db(entree).toFixed(1),duree:premier<0?0:+((dernier-premier)/RATE).toFixed(3),
      retard:premier<0?0:+((premier-a)/RATE*1000).toFixed(1),reduction:+gr.toFixed(2),erreur:s.erreur})
  }
  return {lignes,prises,secondes:+(frames/RATE).toFixed(1),stade:cfg.stade}
}

const server=await createServer({root:process.cwd(),logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-first-run','--disable-background-networking','--disable-sync','--disable-component-update']})
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error('page :',e.message))
  const url=server.resolvedUrls.local[0]
  await page.route('**/__mesure.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><title>mesure</title>'}))
  await page.goto(url+'__mesure.html')
  const r=await page.evaluate(mesure,{stade:arg('stade','biyem'),graine:Number(arg('graine',1)),seuls,variantes:[0,1,2].slice(0,Number(arg('variantes',1))),attente:Number(arg('attente',2500))})
  const strike=r.lignes.find(l=>l.nom.startsWith('strike(1)'))
  console.log('Stade',r.stade,'·',r.prises,'prises de tribune décodées ·',r.secondes,'s rendues')
  console.log('son'.padEnd(66),'crête'.padStart(7),'moyen'.padStart(7),'entrée'.padStart(7),'durée'.padStart(7),'réd.'.padStart(6),strike?'/strike'.padStart(8):'')
  for(const l of r.lignes)console.log((l.groupe.padEnd(9)+l.nom).padEnd(66),String(l.crete).padStart(7),String(l.moyen).padStart(7),String(l.entree).padStart(7),
    String(l.duree).padStart(7),String(l.reduction).padStart(6),strike?(l.crete-strike.crete).toFixed(1).padStart(8):'',l.erreur??'')
  if(arg('json'))writeFileSync(arg('json'),JSON.stringify(r,null,1)+'\n')
  if(process.argv.includes('--md')){
    // Tableaux de docs/mixage.md.
    const n=v=>String(v).replace('.',',').replace('-','−')
    for(const g of ['existant','public','musique','effet','pile']){
      console.log('\n| '+g+' | Crête | Niveau moyen | Durée | Écart à `strike(1)` | Réduction |\n| --- | ---: | ---: | ---: | ---: | ---: |')
      for(const l of r.lignes.filter(l=>l.groupe===g))console.log('| '+l.nom+' | '+n(l.crete)+' | '+n(l.moyen)+' | '+n(l.duree.toFixed(2))+' s | '+n((l.crete-strike.crete).toFixed(1))+' dB | '+n(Math.abs(l.reduction)<.005?0:l.reduction)+' dB |')
    }
  }
}finally{
  await browser?.close();await server.close()
}

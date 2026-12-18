// Côté page du banc des effets. Ces deux fonctions sont injectées telles
// quelles par Playwright. Elles ne doivent rien capturer de Node.

// Avant tout script de la page. Hasard à graine, horloge pilotée et
// préférences neutres. Sans le paramètre filmeEffets la page reste intacte.
export function semence(){
  const q=new URLSearchParams(location.search)
  if(!q.has('filmeEffets'))return
  try{
    localStorage.clear();sessionStorage.clear()
    localStorage.setItem('pg.light',q.get('nuit')==='1'?'dusk':'day')
    // Les trois rappels de première partie masqueraient le haut de l'écran.
    for(const k of ['skillHint','teamHint','comboHint'])localStorage.setItem('pg.'+k,'1')
  }catch{}
  // Un téléphone ordinaire. Avec les deux cœurs du banc, lightKit
  // simplifierait les personnages dans les prises tactiles.
  Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})
  let graine=Number(q.get('graine'))||1
  // mulberry32
  Math.random=()=>{
    graine=graine+0x6D2B79F5|0
    let t=Math.imul(graine^graine>>>15,1|graine)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
  const N={now:performance.now.bind(performance),date:Date.now.bind(Date),
    st:window.setTimeout.bind(window),ct:window.clearTimeout.bind(window),
    si:window.setInterval.bind(window),raf:window.requestAnimationFrame.bind(window),
    caf:window.cancelAnimationFrame.bind(window)}
  let pris=false,T=0,n=1<<30
  const file=new Map()
  performance.now=()=>pris?1e6+T:N.now()
  Date.now=()=>pris?17e11+T:N.date()
  window.setTimeout=(f,d=0,...a)=>{
    if(!pris)return N.st(f,d,...a)
    file.set(++n,{f,a,at:T+Math.max(0,+d||0),pas:0});return n
  }
  window.setInterval=(f,d=0,...a)=>{
    if(!pris)return N.si(f,d,...a)
    const pas=Math.max(1,+d||0)
    file.set(++n,{f,a,at:T+pas,pas});return n
  }
  window.clearTimeout=window.clearInterval=id=>{if(!file.delete(id))N.ct(id)}
  window.requestAnimationFrame=f=>{
    if(!pris)return N.raf(f)
    file.set(++n,{f,a:[],at:T+1,pas:0,image:true});return n
  }
  window.cancelAnimationFrame=id=>{if(!file.delete(id))N.caf(id)}
  const connues=new WeakMap()
  window.__horloge={
    get t(){return T},
    graine(v){graine=v|0},
    prendre(v){
      pris=true;T=0;graine=v|0
      for(const a of document.getAnimations())connues.set(a,-(Number(a.currentTime)||0))
    },
    avancer(ms){
      T+=ms
      for(let tour=0;tour<50;tour++){
        const dus=[...file].filter(([,x])=>x.at<=T).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])
        if(!dus.length)break
        for(const [id,x] of dus){
          if(!file.has(id))continue
          if(x.pas)x.at+=x.pas
          else file.delete(id)
          try{typeof x.f==='function'&&x.f(...(x.image?[1e6+T]:x.a))}catch(e){console.error(e)}
        }
      }
    },
    // Les animations CSS suivent le temps simulé depuis leur apparition.
    animations(){
      for(const a of document.getAnimations()){
        let d=connues.get(a)
        if(d===undefined)connues.set(a,d=T)
        try{a.pause();a.currentTime=Math.max(0,T-d)}catch{}
      }
    }
  }
}

// Après le chargement du jeu. Le greffon Vite a posé window.__banc.
export function atelier(cfg){
  const banc=window.__banc,{scene,controls,desk}=banc,app=scene.app
  const H=window.__horloge
  // Arrêter la boucle du moteur. Chaque pas vient désormais du pilote.
  cancelAnimationFrame(app.frameRequestId);app.frameRequestId=null
  app.tick=()=>{}
  H.prendre(cfg.graine)
  app.autoRender=false;app.renderNextFrame=false
  const camera=scene.cam??app.root.findByName('Caméra terrain')
  const sur=camera.getPosition().constructor
  const monde=new sur(),ecran=new sur()
  const b={
    banc,cfg,entree:{},penalty:null,celebration:cfg.celebration,i:0,depart:0,
    evenements:[],notes:{},erreurs:[],
    get m(){return banc.jeu},
    match({clubs=[0,1],regle='timed',graine=7,difficulte=1}={}){
      banc.setSquads(clubs[0],clubs[1])
      return new banc.Match({rule:regle,control:'team',difficulty:difficulte,seed:graine,stadium:cfg.stade})
    },
    // Situation d'atelier du jeu. Le chrono reste arrêté et les joueurs
    // dont la vitesse de travail vaut zéro ne bougent pas.
    cour(m,id,x,z,tenu=false){
      if(!m.placeForTraining(id,x,z,tenu))throw Error('Placement refusé pour '+id)
      m.trainingSpeed.fill(1)
      return m
    },
    place(m,id,x,z,autre){
      const p=m.players[id],dir=p.team?-1:1
      Object.assign(p,{x,z,vx:0,vz:0,dx:0,dz:0,fx:dir,fz:0,think:9},autre)
      return p
    },
    fige(m,...ids){for(const i of ids)m.trainingSpeed[i]=0},
    // Donner le ballon à un joueur déjà placé.
    donne(m,id){
      const p=m.players[id]
      m.owner=id
      Object.assign(m.ball,{x:p.x+.56*p.fx,z:p.z+.56*p.fz,y:m.pitch.radius,vx:0,vy:0,vz:0})
    },
    ouvre(m,o){b.suit(m);banc.ouvrir(m,o)},
    // Une action directe (launch, pass) précède le pas de simulation, qui
    // vide la liste des événements. Les rendre au jeu après ce pas, pour
    // que le son et les effets les voient comme ceux d'une frappe réelle.
    suit(m){
      if(m.__suivi)return
      m.__suivi=true
      const avance=m.update.bind(m)
      m.update=(...a)=>{
        const r=avance(...a)
        if(b.reportes.length)m.events.unshift(...b.reportes.splice(0))
        return r
      }
    },
    reportes:[],
    chaque(f){b.suite.push(f)},
    suite:[],
    // Entrées tenues entre deux instants, en secondes de film.
    script(lignes){
      b.chaque((i,t)=>{
        const e={}
        for(const l of lignes){
          const de=Math.round(l.de*60),a=l.a===undefined?de+1:Math.round(l.a*60)
          if(i>=de&&i<a)Object.assign(e,l.e)
        }
        return e
      })
    },
    a(t,f){
      const k=Math.round(t*60)
      b.chaque(i=>{
        if(i!==k)return
        const m=banc.jeu
        b.suit(m);m.events.length=0
        f(m)
        b.reportes.push(...m.events)
      })
    },
    note(k,v){b.notes[k]=v},
    // Une frappe qui retombe à la hauteur voulue sur la ligne. Même
    // intégration que le vol libre du match, traînée comprise.
    portance(d,vitesse,y0,y1){
      let n=0,x=0,v=vitesse
      while(x<d&&n<600){x+=v/120;v*=1-.11/120;n++}
      return (y1-y0+9.81/14400*n*(n+1)/2)/(n/120)
    }
  }
  const lire=controls.read.bind(controls)
  controls.read=(g,now,second)=>{
    const e=lire(g,now,second)
    return second?e:Object.assign(e,b.entree)
  }
  const pupitre=desk.read.bind(desk)
  desk.read=(m,side,k,dt)=>{
    const r=pupitre(m,side,k,dt)
    return b.penalty?{...r,...b.penalty}:r
  }
  // Imposer la variante de célébration sans toucher au hasard de la page.
  const filme=scene.frame.bind(scene)
  let but=0,muet=false,fini=false
  scene.frame=(m,dt,o)=>{
    if(muet)return
    const goal=m.phase==='goal'&&!m.spot
    but=goal?but+dt:0
    if(goal&&b.celebration!==undefined&&b.celebration!==null)o={...o,preview:Math.max(1e-6,but),previewVariant:b.celebration}
    return filme(m,dt,o)
  }
  const pas=()=>{
    // Temps de film : négatif pendant le prélude non filmé.
    const i=b.i-b.depart,t=i/60,e={}
    for(const f of b.suite){
      try{Object.assign(e,f(i,t,banc.jeu)??{})}catch(err){b.erreurs.push(String(err?.stack??err).slice(0,300))}
    }
    b.entree=e
    H.avancer(1000/60)
    // Le moteur ne recalcule la matrice de vue qu'après un rendu. Sans
    // cela, le calque 2D d'un pas non rendu serait projeté avec la caméra
    // du dernier rendu et glisserait par rapport à la scène.
    camera.camera.onAppPrerender?.()
    app.update(1/60)
    // Après le coup de sifflet final, le match ne vide plus sa liste.
    const g=banc.jeu
    if(g.phase!=='end'||!fini)for(const ev of g.events)b.evenements.push({e:ev,i})
    fini=g.phase==='end'
    b.i++
  }
  const projette=(x,y,z)=>{
    camera.camera.worldToScreen(monde.set(x,y,z),ecran)
    return {x:ecran.x,y:ecran.y,devant:ecran.z>0}
  }
  const cache=['effects','goalFlash','teamAction','rush']
  window.__atelier={
    b,
    installe(source,params,prelude=0){
      b.suite.length=0;b.evenements.length=0;b.reportes.length=0;b.i=0;b.entree={};b.penalty=null;fini=false
      b.depart=Math.round(prelude*60)
      banc.vue(cfg.vue)
      const scene=new Function('return ('+source+')')()
      scene(b,params)
      if(!banc.jeu||banc.etat!=='play')throw Error('La scène n’a pas ouvert de match')
      return {stade:banc.jeu.stadium.id}
    },
    // Avance sans image. Le rendu de la scène peut être coupé pour les essais.
    avance(n,sansScene=false){
      muet=sansScene
      for(let k=0;k<n;k++)pas()
      muet=false
      return b.i
    },
    // Pas sans rendu, pour sauter d'un instant filmé au suivant.
    saute(sousPas){
      const de=b.evenements.length
      for(let k=0;k<sousPas;k++)pas()
      return {evts:b.evenements.slice(de),erreurs:b.erreurs.splice(0),etat:banc.etat}
    },
    image(sousPas){
      const de=b.evenements.length,suite=b.dernierRendu===b.i
      for(let k=0;k<sousPas;k++){
        // Les lignes 3D d'un pas non rendu ne doivent pas s'ajouter au suivant.
        if(k===sousPas-1)app.scene.immediate.onPostRender()
        pas()
      }
      app.autoRender=false;app.renderNextFrame=false
      H.animations()
      // Arrêt sur image : le jeu ne rend pas, le film garde donc l'image tenue.
      let tenue=false
      try{tenue=!!window.__vfxModule?.instance?.feel.held}catch{}
      // Hors d'une suite d'images (prise d'images fixes), on rend toujours.
      const fige=tenue&&suite
      if(!fige)app.render()
      b.dernierRendu=b.i
      const m=banc.jeu,r={i:b.i,phase:m.phase,etat:banc.etat,decompte:banc.decompte,evts:b.evenements.slice(de),
        erreurs:b.erreurs.splice(0),jeu:false}
      // Image tenue : l'écran montre l'instant d'avant, la couverture ne se mesure pas.
      if(!fige&&m.phase==='play'&&banc.etat==='play'&&!banc.decompte&&!m.series.intro&&scene.ball?.enabled){
        const p=scene.ball.getPosition(),rayon=scene.ball.getLocalScale().x/2
        const c=projette(p.x,p.y,p.z),right=camera.right
        const bord=projette(p.x+right.x*rayon,p.y+right.y*rayon,p.z+right.z*rayon)
        if(c.devant){
          r.jeu=true
          r.ballon={x:c.x,y:c.y,r:Math.max(2,Math.hypot(bord.x-c.x,bord.y-c.y))}
          const q=m.players[m.owner]
          if(q){
            const pied=projette(q.x,0,q.z),tete=projette(q.x,1.85,q.z)
            const cote=projette(q.x+right.x*.34,0,q.z+right.z*.34)
            const l=Math.max(3,Math.hypot(cote.x-pied.x,cote.y-pied.y))
            r.porteur={x0:Math.min(pied.x,tete.x)-l,x1:Math.max(pied.x,tete.x)+l,y0:Math.min(pied.y,tete.y),y1:Math.max(pied.y,tete.y)}
          }
        }
      }
      return r
    },
    // Même instant sans le calque 2D, les bandeaux ni les lignes 3D, qui
    // sont vidées après chaque rendu. La simulation n'avance pas.
    sans(actif){
      for(const id of cache){
        const e=document.getElementById(id)
        if(e)e.style.visibility=actif?'hidden':''
      }
      // Nouveau système 3D de la version « après ». Absent du code d'origine.
      try{window.__vfxModule?.instance?.visible(!actif)}catch{}
      app.render()
    },
    sonde(source){
      try{return String(new Function('m','b','return '+source)(banc.jeu,b))}catch(e){return 'sonde : '+e.message}
    },
    bilan(){
      let vfx
      try{const s=window.__vfxModule?.instance?.stats;if(s)vfx={...s}}catch{}
      return {evenements:b.evenements,notes:b.notes,pas:b.i,vfx}
    }
  }
  return true
}

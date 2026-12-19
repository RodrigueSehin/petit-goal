// Mesure en temps réel des entrées et sorties des annonces d'écran
// (bandeau de but, bandeau d'équipe, carte de spéciale), en mode normal
// puis avec « Réduire les effets ». À lancer depuis la racine :
//   CHROME_PATH=… node scripts/effets/interface-annonces.mjs
// Le banc de tournage met les animations CSS en pause pour les caler sur
// son horloge : la première image d'un fondu y est fausse. Ici la page ne
// contient que src/vfx/effets.css et les trois éléments, et Chrome joue
// les animations à sa cadence. On relève l'opacité, la translation et
// l'échelle calculées à chaque image.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'

const css=readFileSync(new URL('../../src/vfx/effets.css',import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
let echec=0
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.setContent(`<!doctype html><style>:root{--display:Impact;--bold:Arial}body{margin:0;background:#274;height:100vh}#hud{position:absolute;inset:0}${css}</style>
<body><section id="hud"><div id="rush" hidden><div class="portrait"></div><small>LN · Tonnerre</small><b>Tonnerre</b></div>
<section id="goalFlash" hidden><span id="shout">Dedans !</span><strong id="scoreFlash">LN ★ 1 – 0</strong></section><div id="teamAction" hidden><b>Triangle du Bloc</b></div></section></body>`)
  for(const reduit of [false,true]){
    const r=await page.evaluate(async reduit=>{
      document.body.classList.toggle('effets-reduits',reduit)
      const image=()=>new Promise(r=>requestAnimationFrame(r))
      const out={}
      for(const id of ['rush','goalFlash','teamAction']){
        const e=document.getElementById(id),cible=id==='teamAction'?e.firstElementChild:e
        const releve=async(fx,n)=>{
          e.dataset.fx=fx;e.hidden=false
          const t0=performance.now(),vu=[]
          for(let i=0;i<n;i++){
            await image()
            const s=getComputedStyle(cible)
            vu.push({t:Math.round(performance.now()-t0),opacite:+(+s.opacity).toFixed(2),bouge:s.translate!=='none'||s.scale!=='none'||s.clipPath!=='none',fini:cible.getAnimations().every(a=>a.playState==='finished')})
          }
          return vu
        }
        e.hidden=true;await image();await image()
        const entre=await releve('entre',24),sort=await releve('sort',28)
        out[id]={premiere:entre[0],entree:entre.find(v=>v.fini)?.t,sortie:sort.find(v=>v.fini)?.t,
          mouvement:entre.concat(sort).some(v=>v.bouge),monotone:entre.every((v,i)=>!i||v.opacite>=entre[i-1].opacite)&&sort.every((v,i)=>!i||v.opacite<=sort[i-1].opacite)}
      }
      return out
    },reduit)
    console.log(reduit?'« Réduire les effets »':'Normal')
    for(const [id,v] of Object.entries(r)){
      // Une image de marge (17 ms) sur les durées lues à la cadence de l'écran.
      // Un fondu part de zéro : sa première image ne peut pas être pleine.
      const ok=v.entree<=200+17&&v.sortie<=300+17&&v.monotone&&v.mouvement!==reduit&&(!reduit||v.premiere.opacite<=.2)
      if(!ok)echec++
      console.log(' ',id.padEnd(11),'entrée',String(v.entree).padStart(4),'ms · sortie',String(v.sortie).padStart(4),'ms · première image : opacité',v.premiere.opacite,
        '· mouvement',v.mouvement?'oui':'non','· opacité monotone',v.monotone?'oui':'non',ok?'':'  ← HORS RÈGLE')
    }
  }
}finally{await browser.close()}
process.exit(echec?1:0)

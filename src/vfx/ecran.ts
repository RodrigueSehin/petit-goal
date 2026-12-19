import {bi,onLanguageChange} from '../i18n.ts'
// Effets qui appartiennent à l'écran et non au terrain : bandeau de but,
// bandeau d'équipe, carte de spéciale, jauge de charge. Seul module de
// la famille « interface » qui touche au DOM ; le style est dans
// effets.css, le minutage dans familles/interface.ts.
// Règle : on n'écrit dans le DOM que lorsqu'une valeur change. En régime
// permanent, chaque fonction se réduit à quelques comparaisons.
import type { CameraComponent } from 'playcanvas'
import type { Ctx } from './catalogue.ts'
import type { Match } from '../match.ts'
import { club } from '../squads.ts'
import { plays } from '../combos.ts'
import { CRIS,SORTIE,CARTE,phaseDuBut,phaseDeCarte } from './familles/interface.ts'

const el=(id:string)=>document.getElementById(id)!
// Pourcentages écrits d'avance : la jauge ne construit aucune chaîne en jeu.
const PCT=Array.from({length:101},(_,i)=>i+'%')

// Entiers et drapeaux seulement : les durées sont dans le tableau `wait`.
let reduced=false,shown=true,away=false
let goalPhase=0,goalVariant=0,goalAgainst=false
let teamPhase=0,teamClub=-1,teamSide=-1,teamMatch:Match|null=null
let cardPhase=0,cardStart=0,cardTick=0,cardY=-1,cardRight=false,cardMatch:Match|null=null
// Carte pendant un arrêt de jeu : dernière lecture de l'horloge, durée de l'arrêt (ms), pas ajoutés.
// Puis l'heure où le bandeau d'équipe aura fini de sortir.
const wait=new Float64Array(4)
/** Arrêt de jeu toléré avant que l'horloge réelle ne prenne le relais, en ms. */
const ARRET=100
let gaugeColor='',gaugeLoad=-1,gaugeLoading=false
/** Caméra de la dernière image de match et mode réduit, pour le calque 2D des bulles. */
export const vue:{camera:CameraComponent|null;reduit:boolean}={camera:null,reduit:false}

/** « Réduire les effets » ou préférence du système : les annonces fondent au lieu de bouger. */
export function effetsReduits(on:boolean){
  if(on===reduced)return
  reduced=vue.reduit=on
  document.body.classList.toggle('effets-reduits',on)
}
// Masqué par le banc de tournage, ou hors match : une seule classe, rien n'est remis à zéro.
const mask=()=>document.body.classList.toggle('effets-masques',!shown||away)
function state(node:HTMLElement,fx:string){
  if(node.dataset.fx!==fx)node.dataset.fx=fx
  if(node.hidden)node.hidden=false
}
function shout(){
  el('shout').textContent=goalAgainst?bi('Ils marquent !','They scored!'):CRIS[goalVariant]??CRIS[0]
}
onLanguageChange(()=>{
  if(goalPhase)shout()
  if(teamPhase)el('teamAction').firstElementChild!.textContent=plays[teamClub].name
})

/**
 * Bandeau de but, appelé à chaque image de match par scene.ts. `age` est
 * l'âge du but (0 hors but) : le bandeau suit le temps du jeu, pas l'horloge.
 */
export function annonceBut(m:Match,age:number,nom:string,variant:number,reduit:boolean){
  effetsReduits(reduit)
  // Première image de match après un menu, une pause ou une mesure du banc.
  if(away){away=false;mask()}
  const phase=phaseDuBut(age)
  if(phase===goalPhase)return
  const flash=el('goalFlash')
  if(!phase){goalPhase=0;flash.hidden=true;return}
  if(!goalPhase){
    goalAgainst=m.scorer===1
    goalVariant=variant
    shout()
    el('scoreFlash').textContent=nom+'   ★   '+(m.shootout?m.penaltyScore:m.score).join(' – ')
    flash.classList.toggle('red',goalAgainst)
    flash.style.setProperty('--fx-teinte',club(m.scorer).accent)
  }
  goalPhase=phase
  state(flash,phase===1?'entre':'sort')
}

/** Bandeau du combo d'équipe, appelé à chaque image par l'interface du match. */
export function annonceEquipe(m:Match){
  const r=m.rush
  if(m!==teamMatch){
    // Nouveau match : rien ne reste du précédent.
    teamMatch=m
    if(teamPhase){teamPhase=0;el('teamAction').hidden=true}
  }
  if(r){
    if(teamPhase===1&&teamClub===r.club&&teamSide===r.team)return
    const box=el('teamAction'),c=club(r.team)
    box.style.setProperty('--edgeColor',c.primary)
    box.style.setProperty('--flash',c.accent)
    box.firstElementChild!.textContent=plays[r.club].name
    teamPhase=1;teamClub=r.club;teamSide=r.team
    state(box,'entre')
  }else if(teamPhase===1&&!m.restartKind){
    // La sortie se joue après le ralenti du combo : en temps réel.
    teamPhase=2;wait[3]=performance.now()+SORTIE*1000
    state(el('teamAction'),'sort')
  }else if(teamPhase&&(m.restartKind||teamPhase===2&&performance.now()>=wait[3])){
    // Ballon sorti : le bandeau de remise en jeu arrive au même endroit sur téléphone, la plaque s'efface sans attendre.
    teamPhase=0
    el('teamAction').hidden=true
  }
}

const bottom=(node:HTMLElement)=>node.offsetHeight?node.offsetTop+node.offsetHeight:0
/** Carte de spéciale. Sa durée se compte en pas de jeu : elle suit le ralenti et la pause. */
export const carte={
  /** Au départ d'une spéciale, une fois le contenu de la carte rempli. */
  ouvre(m:Match){
    // Une annonce à la fois, la plus haute l'emporte : pendant un combo
    // d'équipe, son bandeau parle seul (sur téléphone les deux se chevauchaient).
    if(m.rush)return
    const rush=el('rush'),b=m.ball
    // Du côté d'où vient le ballon : jamais sur la cage qu'il vise.
    const right=Math.abs(b.vx)>1?b.vx<0:b.x<0
    // Sous la colonne du tableau à gauche, sous les outils à droite. Lu une fois par carte.
    let y=0
    if(right){
      const timer=el('timer')
      y=Math.max(bottom(el('tools')),timer.offsetLeft>innerWidth/2?bottom(timer):0)
    }else{
      // Le portrait déborde de la fiche du porteur : on passe sous lui.
      const fiche=el('activeCard'),face=el('face')
      y=Math.max(bottom(el('meters')),fiche.offsetHeight&&fiche.offsetTop<innerHeight/2?Math.max(bottom(fiche),fiche.offsetTop+bottom(face)):0)
    }
    y=Math.round(y)
    if(y!==cardY){
      cardY=y
      if(y>0)rush.style.setProperty('--fx-y',y+7+'px')
      else rush.style.removeProperty('--fx-y')
    }
    if(right!==cardRight){cardRight=right;rush.classList.toggle('droite',right)}
    cardPhase=1;cardStart=cardTick=m.playTick;cardMatch=m
    wait[0]=performance.now();wait[1]=wait[2]=0
    // Une seconde spéciale pendant la première : l'entrée rejoue.
    if(rush.dataset.fx==='entre'&&!rush.hidden){rush.hidden=true;void rush.offsetWidth}
    state(rush,'entre')
  },
  /** À chaque image de jeu : tient, sort puis cache la carte. */
  suit(m:Match){
    if(!cardPhase)return
    // Ballon sorti, remise en jeu : les pas de jeu s'arrêtent. La carte ne
    // doit pas rester : passé un dixième de seconde, le temps réel compte.
    const now=performance.now(),tick=m.playTick
    if(tick!==cardTick){cardTick=tick;wait[1]=0}
    else{
      const dt=Math.min(50,now-wait[0])
      if((wait[1]+=dt)>ARRET)wait[2]+=dt*.12
    }
    wait[0]=now
    // Une remise en jeu amène son bandeau au même endroit : la carte sort tout de suite.
    const left=CARTE.ticks-CARTE.sortie-(tick-cardStart)
    if(m.restartKind&&wait[2]<left)wait[2]=left
    const phase=m===cardMatch&&m.phase==='play'?phaseDeCarte(tick-cardStart+Math.floor(wait[2])):0
    if(phase===cardPhase)return
    cardPhase=phase
    const rush=el('rush')
    if(phase)state(rush,'sort')
    else rush.hidden=true
  }
}

/** Jauge de charge : couleur de la spéciale, remplissage 0–1, charge en cours. */
export function jauge(color:string,load:number,loading:boolean){
  const p=Math.max(0,Math.min(100,Math.round(load*100)))
  if(p===gaugeLoad&&color===gaugeColor&&loading===gaugeLoading)return
  const power=el('power')
  if(color!==gaugeColor){gaugeColor=color;power.style.setProperty('--accent',color)}
  if(p!==gaugeLoad){gaugeLoad=p;power.style.setProperty('--load',PCT[p])}
  if(loading!==gaugeLoading){gaugeLoading=loading;power.classList.toggle('loading',loading)}
}

export function createEcran(){
  return {
    /** Appelé à chaque image de match, après le moteur. */
    frame(_ctx:Ctx,camera:CameraComponent,_shown:boolean){
      vue.camera=camera
    },
    /**
     * Image rendue sans match (menu, pause, résultats, galerie) : rien de
     * l'écran d'effets ne reste visible. Les annonces en cours ne sont pas
     * remises à zéro : elles reprennent là où le jeu en est.
     */
    hide(){
      if(away)return
      away=true;mask()
    },
    /** Banc de tournage : masque tout l'habillage pour la mesure de couverture. */
    visible(on:boolean){
      if(on===shown)return
      shown=on;mask()
    }
  }
}

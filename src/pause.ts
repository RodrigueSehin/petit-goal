import type {Match} from './match.ts'
import {plays,comboKeys} from './combos.ts'
import {badge} from './badges.ts'
import {club,member,roleLabel,matchShirts} from './squads.ts'
import {bi} from './i18n.ts'
import {portraitFor} from './portraits.ts'
import type {Device} from './glyphs.ts'

export function pauseRoster(m:Match,device:Device,second=false){
  const button=comboKeys(device).shot
  const piloted=second&&m.secondActive>=0?m.secondActive:m.active
  return ([0,1] as const).map(team=>{
    const squad=club(team)
    const cooldown=team?m.duoPose.away:m.boostCooldown
    const players=m.players.filter(p=>p.team===team).map(p=>{
      const info=member(p.id),s=m.techniques[p.id]
      const role=info.role==='Gardien'&&!m.hasKeepers?bi('Défense','Defender'):roleLabel(info.role)
      return {id:p.id,role,name:info.name,number:info.number,portrait:portraitFor(p.id,m.isKeeper(p.id)),
        active:p.id===piloted,skill:s.name,description:s.effect+' '+s.trigger+'.',
        command:bi('Maintiens ','Hold ')+button+' · '+s.charge.toLocaleString(bi('fr','en'))+' s'}
    })
    return {squad,team,players,cooldown}
  })
}
export function pauseMarkup(m:Match,d:Device,second=false){
  const teams=pauseRoster(m,d,second)
  const players=teams.flatMap(t=>t.players)
  const selected=players.find(p=>p.active)??players[0]
  const colors=matchShirts()
  const lineup=teams.map(({squad,team,players})=>{
    const combo=m.teamUsed[team]?bi('Utilisée','Used'):m.meter[team]+'/30 · '+comboKeys(d).team
    return `<section style="--team:${colors[team]}">
      <h3 aria-label="${squad.name}">${badge(squad)}<span>${squad.name}</span><span class="clubShort">${squad.short}</span></h3>
      ${players.map(p=>`<article tabindex="0" role="button" data-pause-player="${p.id}" class="${p.active?'piloted':''}"
          aria-current="${p.active}" aria-pressed="${p===selected}" aria-controls="pauseCard${p.id}">
        <div class="face">${p.portrait}</div><div class="bio"><b>${p.name}</b><strong>${p.skill}</strong></div>
      </article>`).join('')}
      <footer data-team="${team}">${plays[m.techniques[players[0].id].team].name} · ${combo}</footer>
    </section>`
  }).join('')
  const details=teams.map(({players,cooldown})=>{
    const status=cooldown>0?Math.ceil(cooldown)+' s<progress aria-hidden="true" value="'+(12-cooldown)+'" max="12"></progress>':bi('Prête','Ready')
    return players.map(p=>`<div id="pauseCard${p.id}" aria-hidden="${p!==selected}">
      <div class="pauseIdentity">
        <b>${p.name}</b><small>${bi('N° ','#')}${p.number} · ${p.role}</small>
        <span class="ready">${status}</span>
      </div>
      <p><strong>${p.skill}</strong> · ${p.description}</p>
      <em>${p.command}</em>
    </div>`).join('')
  }).join('')
  return `<div class="pauseTeams" style="--rows:${teams[0].players.length}">${lineup}</div>
    <div class="pauseCards" aria-live="polite" aria-atomic="true">${details}</div>`
}

export function selectPlayer(pane:HTMLElement,article:HTMLElement){
  if(article.getAttribute('aria-pressed')==='true')return
  const previous=pane.querySelector<HTMLElement>('article[aria-pressed="true"]')
  function show(row:HTMLElement,selected:boolean){
    row.setAttribute('aria-pressed',String(selected))
    pane.querySelector('#'+row.getAttribute('aria-controls'))?.setAttribute('aria-hidden',String(!selected))
  }
  if(previous)show(previous,false)
  show(article,true)
}

// Un seul rendu immobile si le tampon WebGL a déjà été présenté. Lire dans
// postrender avant la libération du tampon, puis ne plus solliciter la 3D.
type Render={autoRender:boolean;renderNextFrame:boolean;once:(event:string,fn:()=>void)=>unknown}
export function freezeFrame(app:Render,source:HTMLCanvasElement,dest:HTMLCanvasElement){
  app.autoRender=false
  app.once('postrender',()=>{
    dest.width=Math.max(1,Math.round(source.width/2))
    dest.height=Math.max(1,Math.round(source.height/2))
    const ctx=dest.getContext('2d')
    if(ctx){
      ctx.filter='blur(2px)'
      ctx.drawImage(source,-3,-3,dest.width+6,dest.height+6)
    }
  })
  app.renderNextFrame=true
}

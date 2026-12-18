import type {Match} from './match.ts'
import {plays,comboKeys} from './combos.ts'
import {club,member} from './squads.ts'
import {portraits} from './portraits.ts'
import type {Device} from './glyphs.ts'

export function pauseRoster(m:Match,device:Device,second=false){
  const button={keyboard:'K',ps:'Cercle',xbox:'B',touch:'Tir'}[device]
  return ([0,1] as const).map(team=>{
    const squad=club(team)
    const cooldown=team?m.duoPose.away:m.boostCooldown
    const players=m.players.filter(p=>p.team===team).map(p=>{
      const info=member(p.id),s=m.techniques[p.id]
      const role=info.role==='Gardien'&&!m.hasKeepers?'Défense':info.role
      return {id:p.id,role,name:info.name,number:info.number,portrait:portraits[p.id],
        active:p.id===(second?m.secondActive:m.active),skill:s.name,description:s.effect+' '+s.trigger+'.',
        command:'Maintiens '+button+' · '+s.charge.toLocaleString('fr')+' s'}
    })
    return {squad,team,players,cooldown}
  })
}
export function pauseMarkup(m:Match,d:Device,second=false){
  return pauseRoster(m,d,second).map(({squad,team,players,cooldown})=>{
    const status=cooldown>0?Math.ceil(cooldown)+' s':'Prête'
    return '<section style="--team:'+squad.primary+';--stripe:'+squad.accent+'"><h3>'+squad.name+'</h3>'+
      players.map(p=>'<article tabindex="0" data-pause-player="'+p.id+'" class="'+(p.active?'piloted':'')+'">'+
      '<div class="face">'+p.portrait+'</div><div class="bio"><b>'+p.name+' <small>N° '+p.number+' · '+p.role+'</small></b>'+
      '<strong>'+p.skill+'</strong><p>'+p.description+'</p><em>'+p.command+'</em></div>'+
      '<span class="ready">'+status+(cooldown>0?'<progress value="'+(12-cooldown)+'" max="12"></progress>':'')+'</span></article>').join('')+
      '<footer data-team="'+team+'">'+plays[squad.id].name+' · '+(m.teamUsed[team]?'Utilisée':m.meter[team]+'/30 · '+comboKeys(d).team)+'</footer></section>'
  }).join('')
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

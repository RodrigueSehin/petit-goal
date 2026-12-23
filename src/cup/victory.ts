import {bi} from '../i18n.ts'
import {squads} from '../squads.ts'
import type {createScene} from '../scene.ts'
import type {Match} from '../match.ts'
import type {Cup} from './competition.ts'
import type {ControlsState} from '../controls.ts'
import {moveFocus} from './desk.ts'
import {measure} from '../audience.ts'
type Stage=Awaited<ReturnType<typeof createScene>>
const palette=['#ffca2e','#05e09b','#ff4637','#fff0b0','#ffe150']
const tau=Math.PI*2
const unit=(n:number)=>n-Math.floor(n)

// Les fusées s’ouvrent sur les côtés pour laisser la coupe visible au centre.
function fireworks(ctx:CanvasRenderingContext2D,t:number,w:number,h:number){
  ctx.save()
  for(let i=0;i<4;i++){
    const a=unit(t/2.24-i*.25)
    const x=w*[.17,.84,.28,.74][i],y=h*[.2,.26,.34,.16][i]
    ctx.lineWidth=Math.max(1,w/750)
    ctx.globalAlpha=(1-a)**2
    for(let j=0;j<34;j++){
      const angle=j*tau/34,r=(.15+.064*Math.cos(j*7))*h
      const radius=(age:number)=>r*(1-(1-age)**3)
      ctx.strokeStyle=palette[(i+j%3)%palette.length]
      ctx.beginPath()
      for(const age of [Math.max(0,a-.116),a]){
        ctx.lineTo(x+Math.sin(angle)*radius(age),y+Math.cos(angle)*radius(age)+h*.15*age**2)
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}
export function decorate(ctx:CanvasRenderingContext2D,t:number,w:number,h:number){
  fireworks(ctx,t,w,h)
  const size=Math.min(w,h)/95
  for(let i=0;i<126;i++){
    const a=unit(t*(.19+.08*unit(i*.328))+i*.618)
    const x=unit(i*.957+Math.sin(t*1.6+i)*.032)
    const y=a*1.15-.1
    // La rangée des quatre visages dépasse la largeur du trophée.
    if(y<.76&&Math.abs(x-.5)<(y>.3&&y<.58?.51*h/w:.2))continue
    ctx.save()
    ctx.translate(x*w,y*h)
    ctx.rotate(t*3+i)
    ctx.fillStyle=palette[i%5]
    ctx.fillRect(-size*.4,0,size*Math.cos(i+t*4),size*1.6)
    ctx.restore()
  }
}

export class Victory{
  private exit:()=>void
  private root=document.createElement('dialog')
  private shot?:HTMLCanvasElement
  private elapsed=0
  private lifted=false
  private cup!:Cup
  private confetti!:HTMLCanvasElement
  private snap!:HTMLButtonElement
  constructor(exit:()=>void){
    this.exit=exit
    this.root.id='cupWin'
    document.body.append(this.root)
    this.root.oncancel=e=>{e.preventDefault();this.continue()}
  }
  get active(){return this.root.open}
  start(cup:Cup){
    this.elapsed=0;this.lifted=false;this.shot=undefined;this.cup=cup
    const team=squads[cup.team]
    const d=this.root
    d.classList.remove('lifted')
    d.innerHTML=`<canvas aria-hidden="true"></canvas><h2>${bi('Champions !','Champions!')}</h2>
    <div><strong>${team.name}</strong>
      <button id="cupPhoto" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>${bi('Photo souvenir','Save photo')}</button>
      <button id="cupContinue">${bi('Passer','Skip')}</button></div>`
    this.confetti=d.querySelector('canvas')!
    this.snap=d.querySelector('#cupPhoto')!
    this.snap.onclick=()=>this.download()
    d.querySelector<HTMLButtonElement>('#cupContinue')!.onclick=()=>this.continue()
    d.setAttribute('aria-label',bi('Remise de la coupe','Trophy ceremony'))
    d.showModal()
  }
  private continue(){
    if(this.elapsed<5.5){this.elapsed=5.5;return}
    this.root.close()
    this.root.replaceChildren()
    this.shot=undefined
    this.exit()
  }
  key(e:KeyboardEvent){
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      moveFocus(this.root,/Left|Up/.test(e.key)?-1:1,0)
    }
    if(e.key==='Escape')e.preventDefault()
  }
  frame(scene:Stage,m:Match,input:ControlsState,dt:number,reduced:boolean,cheer:()=>void){
    if(input.back||input.pause||input.confirm){
      if(input.confirm&&document.activeElement===this.snap)this.download()
      else this.continue()
      if(!this.active)return
    }else if(input.navX||input.navY)moveFocus(this.root,input.navX||input.navY,0)
    const quiet=reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
    this.elapsed=Math.max(quiet?5.5:0,this.elapsed+dt)
    this.root.classList.toggle('quiet',quiet)
    const t=this.elapsed,ready=scene.ceremony(m,t,quiet)
    if(t>=3.43&&!this.lifted){
      this.lifted=true
      this.root.classList.add('lifted')
      cheer()
    }
    const layer=this.confetti
    if(!quiet&&this.lifted){
      if(layer.width!==innerWidth||layer.height!==innerHeight){layer.width=innerWidth;layer.height=innerHeight}
      const ctx=layer.getContext('2d')!
      ctx.clearRect(0,0,layer.width,layer.height)
      decorate(ctx,t-3.43,layer.width,layer.height)
    }
    if(t>=5.5&&this.root.querySelector('#cupContinue')!.textContent!==bi('Mon parcours','My run')){
      this.root.querySelector('#cupContinue')!.textContent=bi('Mon parcours','My run')
    }
    if(ready&&!this.shot)scene.app.once('postrender',()=>{
      if(!this.active)return
      // Lire le framebuffer immédiatement, avant son effacement par WebGL.
      const pitch=document.querySelector<HTMLCanvasElement>('#pitch')!
      const canvas=document.createElement('canvas')
      canvas.width=pitch.width;canvas.height=pitch.height
      const ctx=canvas.getContext('2d')!
      ctx.drawImage(pitch,0,0)
      this.shot=canvas
      this.snap.hidden=false
    })
  }
  private download(){
    measure({name:'share'})
    const shot=this.shot
    if(!shot)return
    const photo=document.createElement('canvas'),w=photo.width=shot.width,h=photo.height=shot.height
    const ctx=photo.getContext('2d')!
    ctx.drawImage(shot,0,0)
    decorate(ctx,2.24,w,h)
    const size=Math.min(h,w*.84)
    const bar=ctx.createLinearGradient(0,0,0,h)
    bar.addColorStop(0,'#022132e8');bar.addColorStop(.16,'#02213200')
    bar.addColorStop(.8,'#02213200');bar.addColorStop(1,'#021a2b')
    ctx.fillStyle=bar;ctx.fillRect(0,0,w,h)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.shadowColor='#031922';ctx.shadowBlur=6
    ctx.fillStyle='#ffde58';ctx.font=`${size*.066}px "Permanent Marker"`
    ctx.fillText(bi('Champions !','Champions!'),w/2,h*.057,w*.94)
    ctx.font=`${size*.043}px Anton`;ctx.fillStyle='#fff8dc'
    ctx.fillText(squads[this.cup.team].name.toUpperCase(),w/2,h*.91,w*.92)
    ctx.fillStyle='#7bf4d8';ctx.font=`bold ${size*.032}px "Barlow Condensed"`
    const final=this.cup.rounds.at(-1)![0]
    const fromHome=(s:number[])=>final.a===this.cup.team?s.join(' – '):s[1]+' – '+s[0]
    const score=fromHome(final.score!)+(final.pens?' ('+fromHome(final.pens)+')':'')
    ctx.fillText('PETIT POTO   ★   '+bi('COUPE TCHIN-TCHIN','TCHIN-TCHIN CUP')+'   ·   '+bi('FINALE ','FINAL ')+score,w/2,h*.962,w*.96)
    const link=document.createElement('a')
    link.download='Petit-Poto-'+squads[this.cup.team].short+'-Champions.png'
    link.href=photo.toDataURL('image/png')
    link.click()
  }
}

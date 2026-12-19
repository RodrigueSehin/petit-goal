import { bi, onLanguageChange } from '../i18n.ts'
import { buttonIcon, glyph, type Device } from '../glyphs.ts'
import type { ControlsState } from '../controls.ts'
import { modes } from '../shootout/modes.ts'
import './warmupBar.css'

/** La recherche utilise le terrain et les commandes du match. Seuls
 * les raccourcis libres peuvent ici interrompre l'échauffement. */
export class WarmupBar {
  private bar=document.createElement('aside')
  private back=document.createElement('button')
  private cpu=document.createElement('button')
  private retry=document.createElement('button')
  private title=document.createElement('strong')
  private status=document.createElement('span')
  private lastDevice?:Device
  private rule=0
  private error?:()=>string
  private found=false

  constructor(private device:()=>Device,back:()=>void,cpu:()=>void,retry:()=>void){
    this.bar.id='duoWarmup'
    this.bar.hidden=true
    this.back.id='warmupBack'
    this.cpu.id='warmupCpu'
    this.retry.id='warmupRetry'
    this.back.onclick=back
    this.cpu.onclick=cpu
    this.retry.onclick=retry
    this.status.setAttribute('role','status')
    const info=document.createElement('div')
    info.append(this.title,this.status)
    this.bar.append(info,this.retry,this.cpu,this.back)
    document.getElementById('hud')!.append(this.bar)
    onLanguageChange(()=>{if(this.active)this.render()})
    window.addEventListener('keydown',e=>{
      if(!this.active||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
      if(e.key==='Enter'&&!this.found&&!(e.target instanceof HTMLButtonElement)){
        e.preventDefault()
        cpu()
      }else if(e.code==='KeyR'&&this.error){
        e.preventDefault()
        retry()
      }
    })
  }
  get active(){return !this.bar.hidden}
  show(rule:number){
    this.rule=rule
    this.bar.hidden=false
    document.body.classList.add('warming')
  }
  hide(){
    this.bar.hidden=true
    this.error=undefined
    document.body.classList.remove('warming')
  }
  searching(){
    this.error=undefined
    this.found=false
    this.render()
  }
  connecting(){
    this.found=true
    this.render()
  }
  failed(message:()=>string){
    this.found=false
    this.error=message
    this.render()
  }
  read(input:ControlsState){
    if(this.device()!==this.lastDevice)this.render()
    if(input.pause)this.back.click()
    else if(input.watchDemo&&!this.found)this.cpu.click()
    else if(this.error&&input.retrySearch)this.retry.click()
    else return false
    return true
  }
  private render(){
    const device=this.lastDevice=this.device()
    const key=(name:string)=>device==='touch'?'':buttonIcon(device,name)
    this.bar.classList.toggle('failed',!!this.error)
    this.title.textContent=modes[this.rule][1]+' · '+bi('Échauffement','Warm-up')
    this.status.textContent=this.error?this.error():this.found?
      bi('Adversaire trouvé ! Connexion…','Opponent found! Connecting…'):
      bi('Recherche d’un adversaire…','Finding an opponent…')
    this.back.innerHTML=(device==='touch'?'':glyph(device,'pause'))+bi('Retour','Back')
    this.cpu.innerHTML=key(device==='ps'?'L2':device==='xbox'?'LT':'enter')+bi('Jouer contre l’IA','Play vs AI')
    this.cpu.hidden=this.found
    this.retry.hidden=!this.error
    this.retry.innerHTML=key(device==='ps'?'L3':device==='xbox'?'LS':'R')+bi('Réessayer','Retry')
  }
}

import {bi,onLanguageChange} from './i18n.ts'
// En paysage comme en portrait, le navigateur ne reçoit de demande
// qu'après un appui. Certains appareils limitent le plein écran à la vidéo.
type WebkitDocument = Document & {
  webkitFullscreenEnabled?:boolean
  webkitFullscreenElement?:Element|null
  webkitExitFullscreen?:()=>void|Promise<void>
}

export function setupFullscreen(doc:WebkitDocument,button:HTMLElement){
  const root=doc.documentElement as HTMLElement & {webkitRequestFullscreen?:()=>void|Promise<void>}
  const standard=doc.fullscreenEnabled && !!root.requestFullscreen && !!doc.exitFullscreen
  const legacy=doc.webkitFullscreenEnabled && !!root.webkitRequestFullscreen && !!doc.webkitExitFullscreen
  button.hidden=!standard&&!legacy
  if(button.hidden)return
  const active=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement)
  const update=()=>{
    const on=active()
    const label=on?bi('Quitter le plein écran','Exit full screen'):bi('Plein écran','Full screen')
    button.setAttribute('aria-label',label)
    button.title=label
    button.querySelector('span')!.textContent=on?bi('Réduire','Exit'):label
    button.querySelector('use')!.setAttribute('href',on?'#min':'#max')
  }
  doc.addEventListener(standard?'fullscreenchange':'webkitfullscreenchange',update)
  onLanguageChange(update)
  update()
  button.onclick=async()=>{
    try{
      if(active()){
        if(standard)await doc.exitFullscreen()
        else await doc.webkitExitFullscreen!()
      }else if(standard)await root.requestFullscreen()
      else await root.webkitRequestFullscreen!()
    }catch{
      // Une autorisation refusée sur cet appui ne condamne pas le bouton.
      button.title=bi('Plein écran indisponible pour le moment','Full screen is currently unavailable')
      return
    }
    update()
  }
}

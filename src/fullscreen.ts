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
    const label=on?'Quitter le plein écran':'Plein écran'
    button.setAttribute('aria-label',label)
    button.title=label
    button.querySelector('span')!.textContent=on?'Réduire':label
    button.querySelector('use')!.setAttribute('href',on?'#min':'#max')
  }
  doc.addEventListener(standard?'fullscreenchange':'webkitfullscreenchange',update)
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
      button.title='Plein écran indisponible pour le moment'
      return
    }
    update()
  }
}

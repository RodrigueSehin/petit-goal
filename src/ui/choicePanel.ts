import {bi} from '../i18n.ts'

export type Entry={text:string;done?:boolean}
type Field={trigger:HTMLButtonElement;label:string;entries:Entry[];index:number;pick:(index:number)=>void}

const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 8 8-8 8" stroke="currentColor" stroke-width="3.5" fill="none"/></svg>'

// Le panneau garde ses dimensions. La liste occupe sa surface et seul
// l'intérieur de la liste défile, même avec onze clubs sur un petit écran.
export function choicePanel(host:HTMLElement){
  const fields=new Map<string,Field>()
  const form=document.createElement('div'),popup=document.createElement('div')
  form.className='pgFields'
  popup.className='pgOptions'
  popup.hidden=true
  host.replaceChildren(form,popup)
  let active:Field|undefined, cursor=0
  function close(restore=true){
    if(!active)return false
    const {trigger}=active
    active=undefined
    trigger.setAttribute('aria-expanded','false')
    trigger.removeAttribute('aria-controls')
    popup.hidden=true
    popup.replaceChildren()
    form.inert=false
    if(restore)trigger.focus({preventScroll:true})
    return true
  }
  function point(n:number){
    const rows=popup.querySelectorAll<HTMLButtonElement>('[role=option]')
    if(!rows.length)return
    rows[cursor].tabIndex=-1
    cursor=(n+rows.length)%rows.length
    const item=rows[cursor]
    item.tabIndex=0
    item.focus({preventScroll:true})
    item.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function choose(field:Field,index:number){
    field.index=(index+field.entries.length)%field.entries.length
    field.trigger.querySelector('span')!.textContent=field.entries[field.index].text
    field.pick(field.index)
  }
  function open(field:Field){
    active=field
    const id=field.trigger.id+'Choices'
    field.trigger.setAttribute('aria-expanded','true')
    field.trigger.setAttribute('aria-controls',id)
    form.inert=true
    popup.hidden=false
    popup.innerHTML='<button class="pgPickBack" aria-label="'+bi('Retour','Back')+'">'+arrow+field.label+'</button>'+
      '<div role="listbox" id="'+id+'" aria-label="'+field.label+'"></div>'
    popup.querySelector('button')!.onclick=()=>close()
    const list=popup.lastElementChild!
    field.entries.forEach((entry,i)=>{
      const item=document.createElement('button')
      item.type='button'
      item.tabIndex=-1
      item.setAttribute('role','option')
      item.setAttribute('aria-selected',String(i===field.index))
      item.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b><span></span>'+(entry.done?'<i>✓</i>':'')
      item.querySelector('span')!.textContent=entry.text
      item.onclick=()=>{choose(field,i);close()}
      list.append(item)
    })
    cursor=field.index
    point(cursor)
  }
  function add(id:string,label:string,entries:Entry[],index:number,pick:(i:number)=>void){
    const row=document.createElement('div')
    row.className='pgChoice'
    row.innerHTML='<label id="'+id+'Label" for="'+id+'">'+label+'</label><div class="pgPick">'+
      '<button aria-label="'+bi('Précédent','Previous')+'">'+arrow+'</button>'+
      '<button id="'+id+'" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="'+id+'Label '+id+'"><span></span>'+arrow+'</button>'+
      '<button aria-label="'+bi('Suivant','Next')+'">'+arrow+'</button></div>'
    form.append(row)
    const [prev,trigger,next]=row.querySelectorAll('button')
    const field={trigger,label,entries,index,pick}
    fields.set(id,field)
    trigger.querySelector('span')!.textContent=entries[index].text
    trigger.onclick=()=>open(field)
    prev.onclick=()=>choose(field,field.index-1)
    next.onclick=()=>choose(field,field.index+1)
    return (options:Entry[],index:number)=>{
      field.entries=options
      choose(field,index)
    }
  }
  function navigate(id:string,delta:number,confirm:boolean){
    if(active){
      if(confirm){
        if(document.activeElement===popup.firstElementChild)close()
        else{choose(active,cursor);close()}
      }else point(cursor+delta)
      return true
    }
    const field=fields.get(id)
    if(!field)return false
    if(confirm)open(field)
    else if(delta)choose(field,field.index+delta)
    return true
  }
  popup.onkeydown=e=>{
    if(e.key==='Home'||e.key==='End'){
      e.preventDefault()
      point(e.key==='Home'?0:-1)
    }
  }
  popup.addEventListener('focusout',e=>{if(e.relatedTarget instanceof Element&&!popup.contains(e.relatedTarget))close(false)})
  return {form,add,close,navigate,get open(){return !!active}}
}

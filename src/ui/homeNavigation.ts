export const homeItems=['careerStrip','clubs','rules','levels','start','duo','cup','roster','train','guide','sound','fullscreen','dusk'] as const
export type HomeItem=typeof homeItems[number]
type Action={focus:HomeItem}|{row:0|1,delta:number}|{activate:HomeItem}

// Le parcours vertical lit toute la colonne de jeu avant la barre d’outils.
// Les directions horizontales règlent les deux sélecteurs sans les quitter.
export function navigateHome(current:HomeItem,x:number,y:number,confirm:boolean,items:readonly HomeItem[]=homeItems):Action{
  const i=items.indexOf(current)
  if(y)return {focus:items[(i+y+items.length)%items.length]}
  if(current==='rules'||current==='levels')return {row:current==='rules'?0:1,delta:x||Number(confirm)}
  if(confirm)return {activate:current}
  if(i>=items.indexOf('roster')){
    if(current==='roster'&&x<0)return {focus:'clubs'}
    return {focus:items[i+x]??current}
  }
  if(current==='start'&&x>0)return {focus:'duo'}
  if(current==='duo'&&x<0)return {focus:'start'}
  return {focus:x>0?'roster':current}
}

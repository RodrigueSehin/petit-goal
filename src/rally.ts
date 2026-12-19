// La cour a son propre tirage. Seules les touches à venir sont tirées,
// une fois par échange, indépendamment du débit d'images et du match.
export type Touch={who:number,foot:number,kind:'foot'|'around'|'head'|'shoulder'}
export type Flight={from:Touch,to:Touch,t:number,duration:number}

export function rally(random=Math.random){
  const pick=(n:number)=>Math.floor(random()*n)
  const bag:Touch['kind'][]=[]
  const lastPlayer=new Map<Touch['kind'],number>()
  const queue:Touch[]=[]
  let previous=-1,last:Touch['kind']|undefined
  let remaining:number[]=[]
  function touch():Touch{
    if(!queue.length){
      // Les trois jongleurs reçoivent le ballon, sans imposer un sens de rotation.
      if(!remaining.length)remaining=[0,1,2]
      const choices=remaining.filter(i=>i!==previous)
      const player=choices[pick(choices.length)]
      remaining.splice(remaining.indexOf(player),1)
      previous=player
      if(!bag.length)bag.push('around','head','shoulder','foot')
      const available=bag.filter(k=>k!==last)
      const fresh=available.filter(k=>lastPlayer.get(k)!==player)
      const pool=fresh.length?fresh:available
      const kind=pool[pick(pool.length)]
      bag.splice(bag.indexOf(kind),1)
      lastPlayer.set(kind,player)
      last=kind
      const foot=pick(2)
      const add=(kind:Touch['kind'],side=foot)=>queue.push({who:player,foot:side,kind})
      if(kind==='around'){
        if(random()<.4)add('foot',1-foot)
        add('around')
        add('foot') // Le même pied repasse sous le ballon.
      }else if(kind==='foot'){
        add('foot')
        if(random()<.62)add('foot',1-foot)
      }else{
        add('foot')
        add(kind)
        if(kind==='head'&&random()<.38)add('head')
        // Une épaule extérieure redescend au pied avant la passe. Sinon le
        // renvoi vers le fond de la cour couperait le chemin de la tête.
        const outside=kind==='shoulder'&&player!==2&&foot!==player
        if(random()<.55||outside)add('foot',kind==='shoulder'?foot:1-foot)
      }
    }
    return queue.shift()!
  }
  function duration(a:Touch,b:Touch){
    if(a.kind==='around')return .54+.035*random()
    if(a.kind==='head'&&b.kind==='head')return .49+.09*random()
    if(a.kind==='head'||b.kind==='head')return .91+.08*random()
    if(a.kind==='shoulder'||b.kind==='shoulder')return .84+.12*random()
    return a.who===b.who?.78+.13*random():.91+.17*random()
  }
  let from=touch(),to=touch(),start=0,flight=duration(from,to)
  return (time:number):Flight=>{
    while(time>=start+flight){
      start+=flight
      from=to;to=touch();flight=duration(from,to)
    }
    return {from,to,t:Math.max(0,time-start),duration:flight}
  }
}

// L’horloge ne dépend ni du chrono du match ni du nombre d’images rendues.
// Revenir vers le jour reprend exactement au point courant sur le même chemin.
export const SKY_SECONDS=3.2
const unit=(x:number)=>Math.min(1,Math.max(0,x))
const smooth=(x:number)=>x*x*(3-2*x)
export function lightAt(time:number){
  const night=smooth(unit(time))
  const amber=4*night*(1-night)
  const lamps=smooth(unit((night-.35)/.58))
  const insects=smooth(unit((night-.64)/.36))
  return {night,amber,lamps,insects}
}

export class Twilight {
  private time=0
  private target=0
  private started=false
  private readonly apply:(light:ReturnType<typeof lightAt>)=>void
  constructor(apply:(light:ReturnType<typeof lightAt>)=>void){this.apply=apply}
  select(dusk:boolean|number){
    this.target=unit(Number(dusk))
    if(!this.started){
      this.started=true
      this.time=this.target
      this.apply(lightAt(this.time))
    }
  }
  update(dt:number,reduced=false){
    if(this.time===this.target||dt<=0)return
    const step=Math.min(.1,dt)/(reduced?.5:SKY_SECONDS)
    const t=this.time+Math.sign(this.target-this.time)*step
    this.time=Math.abs(this.target-this.time)<=step+1e-9?this.target:unit(t)
    this.apply(lightAt(this.time))
  }
}

import type { Match, Input } from './match'

// Retarder seulement une frappe chargeable. Toute autre impulsion reste immédiate.
export class Charge {
  value = 0
  private owner = -1
  clear(){ this.owner=-1; this.value=0 }

  apply(m:Match, input:Input & {shootHeld:boolean}, dt:number):Input {
    const can=m.phase==='play' && !m.restartKind && m.missTime===0 &&
      m.owner===m.active && !m.isKeeper(m.active) && m.owner>=0 && m.owner<3 && m.boostCooldown<=0
    const passing=input.pass||input.through||input.lob
    if(!can || passing || this.owner!==m.owner)this.clear()
    if(can && input.shoot && !passing)this.owner=m.owner
    if(this.owner<0)return input
    this.value=Math.min(1,this.value+dt/.58)
    const boost=this.value>=1, shoot=boost||!input.shootHeld
    if(shoot)this.clear()
    return {...input, shoot, boost}
  }
}

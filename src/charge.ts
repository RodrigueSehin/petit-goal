import type { Match, Input } from './match'

// Retarder seulement une frappe chargeable. Toute autre impulsion reste immédiate.
export class Charge {
  value = 0
  private owner = -1
  private aimX = 0
  private aimZ = 0
  clear(){ this.owner=-1; this.value=0; this.aimX=this.aimZ=0 }

  apply(m:Match, input:Input & {shootHeld:boolean}, dt:number,second=false):Input {
    const can=second?m.secondBoost:m.canBoost
    const passing=input.pass||input.through||input.lob
    if(!can || passing || this.owner!==m.owner)this.clear()
    if(passing && can && input.shoot)return {...input,shoot:false,boost:false}
    if(can && input.shoot && !passing)this.owner=m.owner
    if(this.owner<0)return input
    // Le bouton et le stick peuvent revenir ensemble au repos. Conserver
    // la dernière visée maintenue pour cette seule impulsion de relâchement.
    if(input.shootHeld||input.shoot||input.x||input.z){
      this.aimX=input.x
      this.aimZ=input.z
    }
    this.value=Math.min(1,this.value+dt/.58)
    const boost=this.value>=1, shoot=boost||!input.shootHeld
    const x=this.aimX, z=this.aimZ
    if(shoot)this.clear()
    return {...input, x, z, shoot, boost}
  }
}

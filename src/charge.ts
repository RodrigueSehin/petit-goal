import { bind } from './specials/visual.ts'
import type { Match, Input } from './match'

// Retarder seulement une frappe chargeable. Toute autre impulsion reste immédiate.
export class Charge {
  value = 0
  private owner = -1
  private aimX = 0
  private aimZ = 0
  clear(){ this.owner=-1; this.value=0; this.aimX=this.aimZ=0 }

  apply(m:Match, input:Input & {shootHeld:boolean}, dt:number,second=false):Input {
    bind(m,second,this)
    if(input.gesture||input.flick&&this.owner>=0){this.clear();return {...input,shoot:false,boost:false}}
    const target=m.chargeTarget(second), can=target>=0
    const passing=input.pass||input.through||input.lob
    if(!can || passing || this.owner!==target)this.clear()
    if(passing && can && input.shoot)return {...input,shoot:false,boost:false}
    if(can && input.shoot && !passing)this.owner=target
    if(this.owner<0)return input
    // Le bouton et le stick peuvent revenir ensemble au repos. Conserver
    // la dernière visée maintenue pour cette seule impulsion de relâchement.
    if(input.shootHeld||input.shoot||input.x||input.z){
      this.aimX=input.x
      this.aimZ=input.z
    }
    this.value=Math.min(1,this.value+dt/m.techniques[target].charge+1e-12)
    const boost=this.value>=1, shoot=boost||!input.shootHeld
    const x=this.aimX, z=this.aimZ
    if(shoot)this.clear()
    // Au gardien, Sprint + Tir prépare une relance avec l’appui.
    // Le stick seul oriente la relance, sans sortie intempestive sur la charge.
    const relay=m.isKeeper(target)&&m.techniques[target].legacy!==undefined&&!m.keeperRoaming(target)
    return {...input, x, z, shoot, boost, sprint:relay&&!shoot?false:input.sprint}
  }
}

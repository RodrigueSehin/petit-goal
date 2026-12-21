import * as pc from 'playcanvas'
import {paint} from '../scenery.ts'
import type {PlayerRig} from '../scene.ts'
import type {Rule} from '../matchRules.ts'
import {club} from '../squads.ts'
import type {winnerCeremony} from './ceremony.ts'
import {createCoach} from './coach.ts'
import {busPath,ease,entranceOrder,lineupAt,streetZ,walkers,type Shot} from './entrance.ts'
import {access,rostrum,streamers} from './forecourt.ts'
import {processionPose,type Incarner} from './procession.ts'

const {PI,sin,cos,max}=Math
type Prize=ReturnType<ReturnType<typeof winnerCeremony>['prepare']>

// Montage dans le contexte et sur le terrain de la partie. Le cadre vertical
// suit une portière et, en plan large, recule pour inclure les deux équipes.
function camera(cam:pc.Entity,frame:Shot,final:boolean,rule:Rule){
  const {shot,t}=frame
  const aspect=innerWidth/innerHeight,portrait=aspect<.96
  // En portrait, garder la caméra du plan de groupe devant la première
  // rangée de la tribune, même sur les écrans les plus étroits.
  const group=portrait&&shot==='teams'
  const width=rule==='mini'?4.6:5.55
  const fov=group?max(47,Math.atan(width/(aspect*12.6))*360/PI):portrait?47:36
  cam.camera!.fov=fov
  const orbit=(x:number,y:number,z:number,angle:number,lift:number,halfHeight:number,halfWidth:number)=>{
    const d=max(halfHeight,halfWidth/aspect)/Math.tan(fov*PI/360)
    cam.setPosition(x+d*sin(angle),y+lift,z+d*cos(angle))
    cam.lookAt(x,y,z)
  }
  if(shot==='convoy'){
    const a=ease(t/2.46),lead=busPath(t,1)
    const x=lead.x+(portrait?1.34:-.8-3.66*a)
    orbit(x,1.39,streetZ,.84-.37*a,3.4-1.94*a,3.24,portrait?3.24:7.25+5.18*a)
  }else if(frame.street){
    const side=shot==='home'?0:1,sign=side?1:-1
    const hero=walkers(frame,final,side,0,rule)
    const u=ease((t-(side?4.67:2.46))/2.18)
    const x=hero.x+(side?.36*u:.23*u)
    const z=max(hero.z-.52,streetZ+1.26)-(side?.55:0)
    orbit(x,side?1.02:1.32-.38*u,z,-sign*(side?.62-.24*u:.42-.15*u),
      side?.27-.48*u:-.48+.31*u,side?1.75:1.81-.22*u,portrait?1.08:2.13)
  }else if(shot==='trophy'){
    const u=ease((t-lineupAt)/2.04)
    orbit(0,1.39,1.08,-.83+u*1.02,.19-.34*u,.65+.08*u,.51)
  }else{
    const u=ease((t-(final?8.84:lineupAt))/(final?3.96:4))
    const target=final?-1.18+.85*u:-1.95+1.75*u
    const lift=1.22-.98*u+(group?max(0,12.6*Math.tan((fov/2-36)*PI/180)):0)
    orbit(0,1.26,target,.24*(1-u),lift,2.93,width-.38*u)
  }
}

export function createArrival(app:pc.Application,cam:pc.Entity,sun:pc.Entity,rigs:PlayerRig[],shadows:pc.Entity[],
  ball:pc.Entity,incarner:Incarner,prize?:Prize,rule:Rule='timed'){
  const ranks=entranceOrder[rule][0].length
  const root=new pc.Entity('Avant-match')
  app.root.addChild(root)
  const lane=new pc.Entity('Arrivée des équipes'),stage=new pc.Entity('Rond central')
  root.addChild(lane);root.addChild(stage)
  const mat=paint(),lit=paint(true)
  const cars=[createCoach(app,lane,club(0)),createCoach(app,lane,club(1))]
  access(app,lane,mat)
  rostrum(app,stage,mat,lit,!!prize)
  const confetti=streamers(app,stage,lit)
  const gaze=new pc.Vec3()
  function pose(frame:Shot,cut:boolean,dt:number,still:boolean){
    const {t,street}=frame
    camera(cam,frame,!!prize,rule)
    lane.enabled=street
    stage.enabled=!street
    if(street){
      for(const [side,c] of cars.entries()){
        const path=busPath(t,side)
        c.root.setLocalPosition(path.x,0,streetZ)
        c.pose(path.travel,path.open)
      }
    }else confetti(still?0:t-(prize?10.6:8.61))
    if(prize){
      prize.root.enabled=!street
      prize.root.setPosition(0,1,1.08)
      prize.root.setEulerAngles(0,0,0)
      prize.breeze.setValue(still?0:t)
    }
    ball.enabled=!street&&!prize?.ready
    if(ball.enabled){
      ball.setLocalScale(.423,.423,.423)
      ball.setPosition(0,1.207,1.08)
    }
    // Les huit modèles sont réutilisés d’un match à l’autre, ombres comprises.
    for(let id=2*ranks;id<rigs.length;id++)rigs[id].entity.enabled=shadows[id].enabled=false
    for(let side=0;side<2;side++)for(let i=0;i<ranks;i++){
      const walk=walkers(frame,!!prize,side,i,rule)
      const {id,x,z,yaw,visible,door}=walk
      const r=rigs[id],shadow=shadows[id]
      const first=cut||!r.entity.enabled
      r.entity.enabled=visible
      shadow.enabled=visible&&(door===undefined||door>.05)
      if(!visible)continue
      r.lod(false)
      r.entity.setPosition(x,0,z)
      r.entity.setEulerAngles(0,yaw*180/PI,0)
      processionPose(r,id,t,dt,{...walk,cut:first},incarner)
      shadow.setPosition(x,.012,z)
      gaze.set(x+2*sin(yaw),door!==undefined&&door<.6?.26:1.54,z+2*cos(yaw))
      r.down=r.gaze(t,sun,walk.wave>.4?cam.getPosition():gaze)
    }
  }
  function destroy(){
    if(prize)prize.root.enabled=false
    root.destroy()
    mat.destroy()
    lit.destroy()
  }
  return {pose,destroy}
}

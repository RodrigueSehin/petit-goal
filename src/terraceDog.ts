import type * as pc from 'playcanvas'
import {Scenery,type XYZ} from './scenery.ts'
import {locateTraffic,type Route} from './traffic.ts'

const {sin,cos,PI}=Math
const cream=0xffedc1,ear=0x85402a,ink=0x301f25,collar=0x00ada2
const hip=.345,bone=.184,paw=.035,degrees=180/PI

export function terraceDog(app:pc.Application,root:pc.Entity,solid:pc.StandardMaterial,route:Route,
  moves:((t:number,age:number,pulse:number)=>void)[]){
  const coat=route.color,body=new Scenery()
  // Des hanches au poitrail, le ventre remonte juste derrière les côtes.
  const sections=[
    [-.314,.389,.056,.052],[-.218,.366,.143,.133],[-.069,.395,.109,.102],
    [.123,.375,.153,.139],[.215,.38,.157,.144],[.303,.413,.089,.077]
  ].map(([x,y,h,w])=>Array.from({length:8},(_,i):XYZ=>[x,y+h*cos(i*PI/4),w*sin(i*PI/4)]))
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    body.face(coat,sections[0][j],sections[0][i],[-.335,.39,0])
    for(let k=1;k<sections.length;k++){
      const a=sections[k-1],b=sections[k]
      body.face(i===3||i===4||k===5?cream:coat,a[i],a[j],b[j],b[i])
    }
    body.face(cream,sections[5][i],sections[5][j],[.318,.43,0])
  }
  body.rod([.186,.397,0],[.246,.481,0],.131,coat,.126,8)
  body.rod([.246,.481,0],[.286,.537,0],.126,collar,.118,8)
  body.rod([.286,.537,0],[.316,.579,0],.118,coat,.105,8)
  body.oval(.357,.399,0,.021,.043,.034,0xffb634,5)
  const dog=body.build(app,root,route.label,solid)
  dog.setLocalEulerAngles(0,route.reverse?180:0,0)
  const towardPitch=Math.sign(route.path)*(route.reverse?-1:1)

  const face=new Scenery()
  face.oval(.056,.035,0,.157,.149,.158,coat,8)
  face.oval(.187,-.035,0,.108,.044,.084,ink,6)
  face.oval(.235,-.074,0,.038,.046,.047,0xf57976,5)
  face.oval(.184,.003,0,.119,.065,.103,cream,7)
  face.oval(.286,.038,0,.043,.038,.057,ink,6)
  for(const s of [-1,1]){
    face.oval(-.034,.035,s*.125,.077,.125,.054,ear,6)
    face.oval(.142,.075,s*.108,.029,.033,.023,ink,5)
    face.oval(.154,.088,s*.125,.009,.009,.009,0xfffdf4,4)
    face.oval(.117,.119,s*.088,.036,.014,.022,cream,4)
  }
  const head=face.build(app,dog,'Museau',solid,false)
  head.setLocalPosition(.287,.553,0)

  const plume=new Scenery()
  plume.rod([0,0,0],[-.157,.063,0],.043,coat,.062)
  plume.rod([-.137,.045,0],[-.251,.173,0],.061,coat,.053)
  plume.rod([-.237,.145,0],[-.265,.26,0],.054,cream,.024)
  plume.oval(-.265,.26,0,.025,.031,.023,cream,5)
  const tail=plume.build(app,dog,'Queue en panache',solid,false)
  tail.setLocalPosition(-.278,.414,0)

  // Les deux pattes d'une diagonale se posent ensemble. Les pieds partagent
  // un maillage et restent à plat pendant la flexion des deux articulations.
  const pairs=[-1,1].map(side=>{
    const feet=new Scenery()
    const legs=[-1,1].map(front=>{
      const x=front*.212,z=side*front*.091
      const thigh=new Scenery(),shin=new Scenery()
      thigh.rod([0,0,0],[0,-bone,0],front>0?.069:.083,coat,.039,5)
      thigh.oval(0,-bone,0,.042,.043,.041,coat,4)
      shin.rod([0,0,0],[0,-.118,0],.039,coat,.027,5)
      shin.rod([0,-.118,0],[0,-bone,0],.028,cream,.032,5)
      feet.oval(x+.015,paw,z,.059,paw,.046,cream,5)
      const upper=thigh.build(app,dog,front>0?'Épaule':'Cuisse',solid,false)
      upper.setLocalPosition(x,hip,z)
      const lower=shin.build(app,upper,'Patte',solid,false)
      lower.setLocalPosition(0,-bone,0)
      return {front,upper,lower}
    })
    return {legs,feet:feet.build(app,dog,'Pieds',solid,false)}
  })
  moves.push(t=>{
    const {x,y,z}=locateTraffic(route,t)
    const stride=.78,cycle=t*route.speed/stride,phase=2*PI*cycle
    const bob=.018*cos(phase+.31)**2
    dog.setLocalPosition(x,y+bob,z)
    if(Math.abs(x)>48)return
    head.setLocalEulerAngles(0,towardPitch*(9+10*sin(2.3*t)),3*sin(2*phase-.7))
    tail.setLocalEulerAngles(0,29*sin(12*t),6*sin(phase)+8*cos(6*t))
    for(let i=0;i<2;i++){
      const {legs,feet}=pairs[i],u=(cycle+i*.5)%1
      // En appui, le déplacement local annule celui du trajet. Au retour
      // le pied parcourt une foulée avec une vitesse continue aux extrémités.
      const swing=Math.max(0,(u-.4)/.6)
      const dx=stride*(.2-u+swing*swing*(3-2*swing)),lift=.098*sin(PI*swing)**2
      feet.setLocalPosition(dx,lift-bob,0)
      const down=hip+bob-paw-lift,axis=Math.atan2(dx,down)
      const flex=Math.acos(Math.min(1,Math.hypot(dx,down)/(2*bone)))
      for(const {upper,lower,front} of legs){
        upper.setLocalEulerAngles(0,0,degrees*(axis-front*flex))
        lower.setLocalEulerAngles(0,0,2*degrees*front*flex)
      }
    }
  })
  return dog
}

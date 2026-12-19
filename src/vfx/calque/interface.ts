import {audienceSize} from '../../cup/atmosphere.ts'
import {bi,english} from '../../i18n.ts'
// Famille « interface » sur le calque 2D : bulles du public. Seul reste
// du calque qui appartient vraiment à l'écran. La bulle s'accroche à un
// spectateur du bon camp quand il est à l'image, sinon au bord d'écran le
// plus proche de sa tribune ; elle évite le ballon, le porteur et tout
// élément de l'interface (placement : ../familles/interface.ts).
// Rien n'est alloué par image : libellé, police et largeur sont gardés
// d'une image à l'autre, les projections passent par deux vecteurs fixes.
import * as pc from 'playcanvas'
import { crowd } from '../../neighborhood'
import { penaltyCaption } from '../../penalty'
import type { Caption } from '../../sound'
import { clamp,type Layer,type Point } from './calque.ts'
import { vue } from '../ecran.ts'
import { zones,zone,place,placeBulle,ENTREE,SORTIE } from '../familles/interface.ts'

// Éléments de l'interface à ne jamais recouvrir : le calque est dessiné
// sous eux, une bulle glissée dessous serait illisible.
const HUD=['tools','timer','meters','activeCard','restart','rush','tips','cue','goalFlash','practice','stick','duoBadge','pgFilm','face']
const QUERIES=['#hud .score','#teamAction b','#touch .actions','#hud .skillHint']

export function createInterface(){
  const world=new pc.Vec3(),screen=new pc.Vec3(),point:Point=[0,0,0]
  const avoid=zones(40),spot=place()
  // Projection : x, y, et 1 si le point est devant la caméra.
  const p=new Float32Array(3)
  let nodes:(HTMLElement|null)[]|null=null,hud:HTMLElement|null=null
  let prior:Caption|null=null,fan=-1,step=-1,recheck=0
  let label='',tagged=false,labelEnglish=english,far=false,font='',fontSize=0,width=0
  // Entrée et sortie de la bulle, au minutage des autres annonces : âge, sortie écoulée,
  // puis sa dernière place (centre, bas, pointe, hauteur) pour la laisser sortir sur place.
  const life=new Float32Array(2),last=new Float32Array(5)
  let leaving=false
  // La bulle, cernée comme les plaques de l'interface : aplat, trait d'encre, ombre dure.
  function draw(c:CanvasRenderingContext2D,x:number,y:number,height:number,tail:number,tip:number,sx:number,sy:number,alpha:number){
    c.save()
    c.globalAlpha=alpha
    c.translate(x,y);c.rotate(-.045);c.scale(sx,sy)
    c.lineJoin='round'
    c.fillStyle='#061c2b'
    c.beginPath();c.roundRect(-width/2,-height+3,width,height,8);c.fill()
    c.fillStyle='#fff2d0';c.strokeStyle='#061c2b';c.lineWidth=2.5
    c.beginPath();c.roundRect(-width/2,-height,width,height,8);c.stroke();c.fill()
    if(tail){
      c.beginPath();c.moveTo(-8,-1);c.lineTo(tip,tail);c.lineTo(6,-1)
      c.stroke();c.fill()
    }
    c.font=font
    c.fillStyle='#061c2b';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,-height/2)
    c.restore()
  }
  function project(l:Layer,x:number,y:number,z:number){
    const camera=vue.camera
    if(camera){
      camera.worldToScreen(world.set(x,y,z),screen)
      p[0]=screen.x;p[1]=screen.y;p[2]=screen.z>0?1:0
    }else{
      // Avant la première image du système d'effets : projection du calque.
      point[0]=x;point[1]=y;point[2]=z
      const at=l.project(point)
      p[0]=at.x;p[1]=at.y;p[2]=1
    }
  }
  const seen=(w:number,h:number)=>p[2]>0&&p[0]>35&&p[0]<w-35&&p[1]>8&&p[1]<h*.84
  // Spectateur du bon camp, à l'image, le plus proche du groupe qui crie.
  function pick(l:Layer,x:number){
    let best=-1,near=1e9
    for(let i=0,n=audienceSize(l.m);i<n;i++){
      const c=crowd[i]
      if(c[0]*x<=0)continue
      project(l,c[0],c[1],c[2])
      const d=Math.abs(c[0]-x)
      if(seen(l.w,l.h)&&d<near){near=d;best=i}
    }
    return best
  }
  // Boîte d'un élément dans l'écran, sans créer de rectangle.
  function box(node:HTMLElement|null,centered:boolean){
    if(!node||!node.offsetWidth||!node.offsetHeight)return
    let x=0,y=0
    for(let e:HTMLElement|null=node;e&&e!==hud;e=e.offsetParent as HTMLElement|null){x+=e.offsetLeft;y+=e.offsetTop}
    // Ces deux bandeaux sont centrés par une translation que offsetLeft ignore.
    if(centered)x-=node.offsetWidth/2
    zone(avoid,x,y,x+node.offsetWidth,y+node.offsetHeight)
  }
  function obstacles(l:Layer){
    const {m,k,goal,w}=l
    if(!nodes){
      hud=document.getElementById('hud')
      nodes=HUD.map(id=>document.getElementById(id))
      for(const q of QUERIES)nodes.push(document.querySelector<HTMLElement>(q))
    }
    avoid.n=0
    for(let i=0;i<nodes.length;i++){
      // Le rappel de geste est créé puis retiré par le match : relu s'il a changé.
      if(i===nodes.length-1&&!nodes[i]?.isConnected)nodes[i]=document.querySelector<HTMLElement>(QUERIES[3])
      box(nodes[i],i===4||i===6)
    }
    // Bandeau de but : toute la largeur, même pendant son entrée.
    const flash=nodes[8]
    if(flash&&flash.offsetHeight)zone(avoid,0,flash.offsetTop-6,w,flash.offsetTop+flash.offsetHeight+6)
    const b=m.ball,r=20*k
    project(l,goal?l.contact?.[0]??b.x:b.x,goal?l.contact?.[1]??b.y:b.y,goal?l.contact?.[2]??b.z:b.z)
    if(p[2])zone(avoid,p[0]-r,p[1]-r,p[0]+r,p[1]+r)
    // Le porteur d'abord, puis tous les joueurs : de la tête aux pieds.
    // Les zones en trop sont ignorées, le porteur passe donc en premier.
    const owner=goal?m.goalPlayer:m.owner
    for(let n=-1;n<m.players.length;n++){
      const q=m.players[n<0?owner:n]
      if(!q||(n>=0&&n===owner))continue
      project(l,q.x,0,q.z)
      const fx=p[0],fy=p[1],front=p[2]
      project(l,q.x,1.9,q.z)
      if(!front||!p[2])continue
      const half=Math.max(14*k,Math.abs(fy-p[1])*.24)
      zone(avoid,Math.min(fx,p[0])-half,Math.min(fy,p[1])-4,Math.max(fx,p[0])+half,Math.max(fy,p[1])+4)
    }
  }
  return {
    bulles(l:Layer){
      const {c,m,goal,w,h,speech,dt}=l
      if(!speech){
        // Le cri est fini : la bulle s'aplatit sur place (ou fond, en effets réduits), puis disparaît.
        if(prior&&label)leaving=true
        prior=null
        if(!leaving)return
        const e=(life[1]+=dt)/SORTIE
        if(e>=1||!label){leaving=false;label='';return}
        draw(c,last[0],last[1],last[2],last[3],last[4],1,vue.reduit?1:1-e,vue.reduit?1-e:1-.5*e)
        return
      }
      const penalty=!goal&&(m.penaltyActive||m.shootout)
      const hidden=(goal>0&&goal<.69)||m.penaltyActive
      if(speech!==prior){
        prior=speech;step=-1;recheck=0;label='';far=false;leaving=false
        life[0]=life[1]=0
        fan=hidden?-1:pick(l,speech.x)
      }
      life[0]+=dt
      // Le spectateur choisi doit rester à l'image ; sinon on en cherche un autre, quatre fois par seconde au plus.
      let anchored=false
      if(fan>=0&&!hidden){
        const s=crowd[fan]
        project(l,s[0],s[1],s[2])
        anchored=seen(w,h)
      }
      if(!anchored&&!hidden&&--recheck<0){
        recheck=15
        fan=pick(l,speech.x)
        if(fan>=0){
          const s=crowd[fan]
          project(l,s[0],s[1],s[2])
          anchored=true
        }
      }
      const ax=p[0],ay=p[1]
      // Sans spectateur à l'image, ou repoussée loin de lui, la bulle dit d'où vient le cri.
      const tag=penalty||!anchored||far
      if(tag&&labelEnglish!==english)label=''
      if(!label||tag!==tagged){
        labelEnglish=english
        tagged=tag
        label=tag?bi('Public  ·  ','Crowd  ·  ')+speech.text:speech.text
        width=0
      }
      const size=Math.round(clamp(h*.023,14,22))
      if(size!==fontSize||!font){fontSize=size;font='700 '+size+'px "Barlow Condensed",sans-serif';width=0}
      if(!width){c.font=font;width=Math.ceil(c.measureText(label).width)+23}
      const height=Math.round(size*1.65),tail=anchored&&!penalty&&!far?11:0
      let x:number,y:number
      if(penalty){
        point[0]=Math.sign(m.ball.x)*m.pitch.halfLength;point[1]=m.crossbar;point[2]=0
        const bar=l.project(point)
        const anchor=penaltyCaption(w,h,bar.y,width,height)
        x=anchor.x;y=anchor.y
      }else{
        let ix=ax,iy=ay-14
        if(!anchored){
          // Vers la tribune du camp : le long du bord haut, du côté du groupe.
          project(l,speech.x,2,-m.pitch.halfWidth-2.45)
          const front=p[2]>0&&p[1]<h*.7
          ix=front?clamp(p[0],w*.16,w*.84):speech.x<0?w*.25:w*.75
          iy=front?clamp(p[1],height+8,h*.34):h*.22
        }
        obstacles(l)
        placeBulle(spot,w,h,width+6,height+tail+6,ix,iy,avoid,step)
        step=spot.pas
        x=spot.x;y=spot.y-tail-3
        // Trop loin du spectateur pour lui être attribuée : la mention reste jusqu'à la fin du cri.
        if(anchored&&(Math.abs(spot.y-iy)>height*1.6||Math.abs(x-ix)>width))far=true
      }
      const tip=clamp(ax-x,-width*.43,width*.43),pointed=tail&&!far&&Math.abs(ax-x)<width*.6?tail:0
      last[0]=x;last[1]=y;last[2]=height;last[3]=pointed;last[4]=tip
      // Entrée : léger rebond en 0,18 s, comme les plaques ; un simple fondu en effets réduits.
      const t=Math.min(1,life[0]/ENTREE),back=1+2.2*(t-1)**3+1.2*(t-1)**2
      const grow=vue.reduit?1:.84+.16*back
      draw(c,x,y,height,pointed,tip,grow,grow,vue.reduit?t:Math.min(1,t/.55))
    }
  }
}

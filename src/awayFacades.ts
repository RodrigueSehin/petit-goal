import {Scenery,type XYZ} from './scenery.ts'
export type AwayGround='rose'|'dakar'|'abidjan'|'atlas'
const cream=0xffedc5,ink=0x36303d,teal=0x007558
const {PI,cos,sin}=Math

// Les claveaux sont des surfaces distinctes. Les arcades s'ouvrent sur
// un renfoncement sombre qui laisse voir les montants en perspective.
function arch(g:Scenery,x:number,y:number,z:number,r:number,col:number){
  const arc=(i:number,w:number):XYZ=>[x+w*cos(i*PI/10),y+w*sin(i*PI/10),z]
  for(let i=0;i<10;i++){
    g.face(i===4||i===5?cream:col,arc(i,r),arc(i,r+.132),arc(i+1,r+.132),arc(i+1,r))
  }
}

export function gallery(g:Scenery,lit:Scenery,id:AwayGround,base:number,w:number,n:number,j:number){
  const r=w/2,h=2.8*n
  if(id==='rose'){
    g.box(0,h*.5,-1.7,w,h,3.4,base)
    g.box(0,h+.06,-1.24,w+.3,.21,5,0xa74940)
    for(let i=0;i<n;i++){
      const y=i*2.8
      g.box(0,y+.07,.49,w,.13,1.15,cream)
      for(let k=-1;k<=1;k++){
        const x=k*w/3
        g.panel(x,y+1.14,.02,1.29,2.14,ink)
        g.panel(x,y+1.14,.03,1.15,2,0x196c66)
        g.panel(x,y+1.14,.04,.044,2,cream)
        g.box(x-w/6+.055,y+1.4,.91,.14,2.8,.17,cream)
        arch(g,x,y+1.61,1,w/6-.14,0xf0b486)
        if(i){
          g.panel(x,y+.52,.97,w/3,.74,0xcc654c)
          g.box(x,y+.94,.98,w/3,.089,.21,cream)
          for(let a=-2;a<=2;a++)g.panel(x+a*.28,y+.56,.991,.138,.26,0xffc374)
        }
      }
    }
    g.box(r-.057,h/2,.91,.14,h,.17,cream)
  }else if(id==='dakar'){
    g.box(0,h/2,-2.21,w,h,4.42,base)
    g.box(0,h,0,w+.18,.18,.33,cream)
    g.panel(0,.41,.029,w,.82,j%2?0x327493:0x257b74)
    for(let i=0;i<n;i++)for(let k=-1;k<=1;k++){
      const x=k*w*.3,y=i*2.8
      g.panel(x,y+1.25,.041,1.37,1.84,cream)
      g.panel(x,y+1.25,.06,1.17,1.69,0x224057)
      for(let b=-2;b<=2;b++)g.panel(x+b*.223,y+1.23,.073,.136,1.6,j%2?0x38818e:0x2263a3)
      for(let a=-1;a<=1;a++)g.panel(x+a*.31,y+2.49,.04,.17,.19,0x744635)
    }
    if(j%2){
      g.rod([1,h,-1],[1,h+1.4,-1],.74,0x525362,.74,10)
      g.oval(1,h+1.39,-1,.74,.1,.74,0x363445,6)
    }else for(const s of [-1,1])g.box(s*(r-.16),h*.55,.036,.22,h*1.1,.22,0xcf7e4a)
  }else if(id==='abidjan'){
    g.box(0,h/2,-1.71,w,h,3.42,base)
    g.face(0x6b4a3b,[-r-.37,h-.12,1.8],[r+.37,h-.12,1.8],[r+.37,h+.44,-3.92],[-r-.37,h+.44,-3.92])
    g.box(0,h-.16,1.76,w+.74,.17,.17,0xe07b25)
    g.panel(0,h*.48,.015,w-.45,h-.5,0x382d39)
    for(let k=-2;k<=2;k++){
      const x=k*(w-.4)/4
      g.box(x,h/2,1.24,.124,h,.14,0x894936)
      lit.panel(x,h-.55,1.32,.075,.24,0xffb338)
      if(k!==2)g.panel(x+w*.12,.46,1.28,w*.215,.92,k%2?0x278067:0xe78338)
    }
  }else{
    // Bâtiment d'angle du parc, guichets et loges vitrées.
    g.box(0,h/2,-2,w,h,4,0xefe1bd)
    g.box(0,h,-1.66,w+.2,.2,5.14,teal)
    for(let i=0;i<n;i++){
      const y=i*2.8
      g.panel(0,y+1.48,.02,w-.43,2.1,0x244a54)
      for(let k=-2;k<=2;k++)g.panel(k*w*.18,y+1.48,.05,.108,2.11,cream)
      g.box(0,y+.22,.1,w,.42,.42,base)
    }
  }
}

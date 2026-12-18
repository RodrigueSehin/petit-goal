import type { Profile } from './supporters.ts'

type V=[number,number,number]
// Hauteur, deux demi-axes, décalage du centre, teinte de l'anneau, relief.
type Ring=[number,number,number,number?,number?,number?,number?]
export type Lod=0|1|2
const {PI,cos,sin,sqrt,hypot,abs}=Math
const tau=PI*2
const skin=0,hair=1,top=2,trim=3,trouser=4,prop=5,team=6,second=7,iris=8,white=9,ink=10,lip=11,gold=12,wood=13,sole=14,glass=15
// Les coordonnées sont propres à chaque os. radius, profondeur en mètres.
// Les Y des segments articulés sont normalisés entre leurs deux articulations.
export class Costume {
  lod:Lod
  xyz:number[]=[]
  normals:number[]=[]
  uv:number[]=[]
  details:number[]=[]
  triangles:number[]=[]
  bone=0
  constructor(lod:Lod){this.lod=lod}
  vert(x:number,y:number,z:number,nx:number,ny:number,nz:number,color:number,shade:number,detail:number){
    this.xyz.push(x,y,z);this.normals.push(nx,ny,nz)
    this.uv.push(this.bone,color);this.details.push(shade,detail)
  }
  join(n:number,i:number){
    for(let j=0;j<n;j++){
      const a=i+j,b=i+(j+1)%n
      this.triangles.push(a,b,a+n,a+n,b,b+n)
    }
  }
  rings(col:number,rows:Ring[],n=14,detail=0,shade=1,inside=false){
    const count=this.lod?Math.min(8,Math.ceil(n*.55)):n
    for(let k=0;k<rows.length;k++){
      const [y,w,d,x=0,z=0,c=col,fold=0]=rows[k]
      const r=rows[k+1]??rows[k],p=rows[k-1]??rows[k]
      const dy=(r[0]-p[0])*(this.bone>=3&&this.bone<=14&&this.bone%3!==2?.34:1)
      const slope=-(r[1]-p[1])/(dy||.0001)
      for(let j=0;j<count;j++){
        const a=tau*j/count,s=sin(a),b=cos(a),wave=fold*sin(6*a+y*9)
        const nx=s-wave*21*b,nz=b+wave*21*s,h=(inside?-1:1)/hypot(nx,nz,slope)
        this.vert(x+s*(w+wave),y,z+b*(d+wave),nx*h,h*slope,h*nz,c,shade,detail)
      }
      if(k)this.join(count,this.xyz.length/3-count*2)
    }
  }
  // L'ourlet retourne vers l'intérieur. Aucun triangle au centre de l'ouverture.
  hem(c:number,y:number,w:number,d:number,length:number,n=16){
    this.rings(c,[[y,w,d],[y+length,w-.002,d-.002]],n)
    this.rings(ink,[[y-.001,w,d],[y,w-.005,d-.005],[y+length*.88,w-.009,d-.009]],n,0,.86,true)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,color:number,n=10,detail=0,shade=1){
    const count=this.lod?Math.min(n,5):n,m=this.lod?3:Math.ceil(count*.52)
    for(let i=0;i<=m;i++){
      const t=PI*(i/m-.5),a=cos(t),b=sin(t)
      for(let j=0;j<count;j++){
        const angle=tau*j/count,nx=a*sin(angle),nz=a*cos(angle)
        this.vert(x+w*nx,y+h*b,z+d*nz,nx,b,nz,color,shade,detail)
      }
      if(i)this.join(count,this.xyz.length/3-count*2)
    }
  }
  line(points:V[],radius:number,col:number,detail=0,end=radius,n=6,shade=1){
    const count=this.lod?4:n
    for(let k=0;k<points.length;k++){
      const p=points[k-1]??points[k],q=points[k+1]??points[k]
      const a=q[0]-p[0],b=q[1]-p[1],c=q[2]-p[2],norm=hypot(a,b,c)||1
      const len=hypot(a,c),ux=len?c/len:1,uz=len?-a/len:0
      const vx=b*uz/norm,vy=(c*ux-a*uz)/norm,vz=-b*ux/norm
      const r=radius+(end-radius)*k/(points.length-1)
      const [x,y,z]=points[k]
      for(let j=0;j<count;j++){
        const t=tau*j/count,ct=cos(t),st=sin(t)
        const nx=ct*ux+st*vx,ny=st*vy,nz=ct*uz+st*vz
        this.vert(x+r*nx,y+r*ny,z+r*nz,nx,ny,nz,col,shade,detail)
      }
      if(k)this.join(count,this.xyz.length/3-count*2)
    }
  }
  // Découpes articulées pour les vues lointaines.
  panel(color:number,x:number,y:number,z:number,w:number,h:number,detail=0,upper=w){
    const n=this.xyz.length/3
    for(const side of [-1,1])for(const j of [-1,1])
      this.vert(x+j*(side<0?w:upper),y+side*h,z,j*.4,0,.92,color,1,detail)
    this.triangles.push(n,n+1,n+2,n+2,n+1,n+3)
  }
}

function face(g:Costume,p:Profile){
  g.bone=1
  const near=!g.lod,kid=p.shape==='enfant',age=p.shape==='aîné'
  const jaw=p.female?.083:kid?.09:.106
  const eyes=kid?.175:.191
  const brow=p.female?.006:.009
  g.rings(skin,[
    [-.014,.045,.048,0,.025],[.009,jaw,.106,0,.038],[.065,.15,.147,0,.014],
    [.142,.18,.173,0,.002],[.211,.178,.176],[.3,.151,.154],[.355,.093,.104],[.372,0,0]
  ],24)
  for(const side of [-1,1]){
    const x=.071*side
    g.oval(side*.177,.141,0,.038,.052,.031,skin)
    if(near){
      g.oval(side*.185,.145,.023,.019,.032,.012,lip,8,0,.9)
      g.line([[side*.18,.127,.036],[side*.19,.147,.036],[side*.177,.165,.031]],.0057,skin)
      if(p.female&&!kid)g.oval(side*.192,.098,.012,.012,.021,.013,gold)
    }
    // Le cercle de l'iris passe sous les paupières pendant un clignement.
    const t=kid?11:10
    g.oval(x,eyes,.155,.054,.039,.018,ink,14,t)
    g.oval(x,eyes-.002,.159,.051,.034,.019,white,16,t)
    g.oval(x*.954,eyes,.175,.026,.031,.009,iris,14,t+2)
    g.oval(x*.945,eyes+.004,.181,.017,.023,.006,ink,12,t+2)
    g.oval(x*.94-.009,eyes+.017,.187,.008,.009,.004,white,8,t+2)
    if(near){
      g.oval(x+.008,eyes-.018,.184,.004,.005,.003,gold,6,t+2)
      g.line([[side*.023,eyes+.014,.179],[side*.054,eyes+.037,.181],[side*.097,eyes+.037,.172],
        [side*.134,eyes+.018,.155],[side*.15,eyes+.027,.142]],.0034,ink,t,.0067)
      g.line([[side*.038,eyes-.035,.174],[side*.063,eyes-.04,.169],[side*.112,eyes-.033,.157]],.0026,ink,t,.001)
      for(let i=0;i<3;i++)g.oval(side*(.094+i*.011),.133+.005*(i%2),.155-.004*i,.0024,.0023,.0022,skin,5,0,.59)
    }
    g.line([[side*.034,eyes+.061,.177],[side*.084,eyes+.077,.156],[side*.125,eyes+.073,.122],
      [side*.146,eyes+.056,.105]],brow*1.42,ink,14,brow*.57,7)
    if(p.glasses){
      const frame:V[]=[]
      for(let j=0;j<=16;j++){
        const a=tau*j/16
        frame.push([side*(.082+.071*cos(a)),eyes+.057*sin(a),.196-.011*cos(a)])
      }
      g.line(frame,.0063,age?wood:ink)
      g.line([[side*.153,eyes,.184],[side*.181,eyes+.015,.08],[side*.18,.17,-.026]],.0045,ink)
      g.line([[0,eyes+.012,.198],[side*.015,eyes+.006,.2]],.004,ink)
    }
    if(age&&near)g.line([[side*.088,.128,.15],[side*.11,.126,.137],[side*.122,.132,.125]],.002,skin,0,.001,4,.72)
  }
  g.oval(0,.145,.17,.021,.038,.018,skin,12)
  g.oval(0,.127,.185,p.female?.023:.028,.017,.019,skin,14,0,1.055)
  if(near){
    for(const side of [-1,1])g.oval(side*.015,.118,.198,.0057,.0034,.0033,lip,6,0,.58)
    g.oval(-.005,.134,.203,.006,.004,.002,skin,7,0,1.34)
  }
  if(p.beard){
    g.rings(hair,[[-.03,.063,.07,0,.041],[-.003,.117,.122,0,.036],[.055,.154,.149,0,.021],[.068,.151,.141,0,.021]],18)
    g.line([[-.082,.078,.152],[-.03,.092,.168],[0,.087,.17],[.03,.092,.168],[.082,.078,.152]],.009,hair)
  }
  g.oval(0,.059,.171,.059,.016,.007,lip,14,15)
  g.oval(0,.062,.176,.053,.012,.007,ink,14,15)
  g.oval(0,.066,.182,.042,.006,.004,white,12,15)
  for(const side of [-1,1])g.line([[0,.06,.182],[side*.042,.063,.179],[side*.065,.077,.159]],.0035,ink,15,.002)
}
function coiffure(g:Costume,p:Profile){
  g.bone=1
  const cut=p.hair,near=!g.lod
  // Implantation commune en retrait du front, mèches et contours par coupe.
  g.oval(0,.223,-.053,.191,.188,.165,hair,18)
  g.oval(0,.312,-.003,.179,.084,.173,hair,18)
  for(const side of [-1,1])g.oval(side*.161,.238,.039,.025,.081,.058,hair)
  if(cut==='headwrap'||cut==='bonnet'){
    const wrap=cut==='headwrap'
    g.oval(0,.309,-.024,.213,wrap?.163:.143,.203,prop,18,1+p.print)
    g.rings(top,[[.232,.205,.203,0,-.019],[.268,.214,.21,0,-.017],[.301,.206,.21,0,-.013]],24,1+p.print)
    g.rings(trim,[[.241,.209,.207,0,-.019],[.253,.214,.212,0,-.017]],24)
    if(wrap){
      g.oval(.09,.432,.05,.13,.101,.108,trim,13)
      g.oval(-.035,.448,.093,.099,.069,.097,prop,12,3)
      g.line([[-.173,.306,.12],[-.072,.36,.162],[.075,.389,.13],[.165,.407,.047]],.024,trim)
    }else g.oval(0,.467,-.039,.054,.054,.057,trim)
    return
  }
  if(cut==='cap'||cut==='sunhat'){
    const hat=cut==='sunhat'
    g.oval(0,.316,-.017,.204,.119,.201,hat?sole:team,20)
    g.oval(0,.264,hat?0:.158,hat?.265:.188,.018,hat?.266:.16,hat?wood:second,20)
    g.rings(hat?team:trim,[[.272,.193,.191,0,-.013],[.306,.206,.207,0,-.013]],22)
    g.oval(0,.435,-.017,.024,.013,.024,second,8)
    if(!hat){
      g.oval(0,.335,.18,.032,.032,.012,white,12)
      g.oval(0,.335,.189,.021,.022,.007,team,10)
    }
    if(near)for(let j=0;j<7;j++){
      const t=tau*j/7
      g.line([[0,.437,-.017],[sin(t)*.139,.405,cos(t)*.139-.017],[sin(t)*.196,.345,cos(t)*.196-.017]],.0023,ink)
    }
    return
  }
  if(cut==='puffs'||cut==='pony'){
    for(const side of cut==='pony'?[0]:[-1,1]){
      const d=side?.039:-.139
      g.oval(.173*side,.36,d-.08,.089,.086,.083,trim)
      g.oval(.211*side,.418,d-.1,.135,.131,.139,hair,14)
      for(let j=0;j<(near?12:6);j++){
        const t=j*2.4
        g.oval(.211*side+.09*cos(t),.422+.09*sin(t),d-.1+.054*sin(3*t),.065,.068,.061,hair,8,0,1+.07*(j%3))
      }
    }
  }else if(cut==='curls'){
    for(let j=0;j<(near?40:12);j++){
      const t=j*2.4,r=.136*sqrt((j+.25)/(near?40:12))
      g.oval(1.26*r*sin(t),.423-.158*(r/.136)**2,1.24*r*cos(t),.081,.085,.079,hair,9,0,1+.07*(j%4))
    }
  }else if(cut==='braids'||cut==='bob'){
    for(let j=-6;j<=6;j++){
      const t=j*.31,x=.186*sin(t),z=-.172*cos(t)
      const end=cut==='bob'?.082:.038+.047*cos(4*t)
      g.line([[x*.78,.337,z*.7],[x,.253,z],[x*1.11,.163,z],[x*1.15,end,z*1.1]],cut==='bob'?.051:.038,hair,16,.024,8,1+.07*((j+6)%3))
      if(cut==='braids'){
        g.oval(x*1.15,end+.012,z*1.1,.029,.023,.028,j%2?trim:gold,9,16)
        if(near)for(let k=0;k<6;k++)g.oval(x*1.11,.24-.029*k,z*1.04,.035,.028,.036,hair,7,16,k%2?1.2:1)
      }
    }
  }
  if(cut!=='puffs'&&cut!=='curls'&&cut!=='braids'){
    const volume=cut==='fade'?.106:cut==='crop'?.04:.071
    for(let j=-4;j<=4;j++){
      const x=j*.035,y=.325-.025*abs(j)/4
      g.line([[x*.91,y-.014,.165-.006*j*j],[x,y+volume*.59,.092],
        [x+.039,y+volume,.02],[x+.04,y+.018,-.106]],.026,hair,16,.041,8,1+.075*(j%3))
      if(near)g.line([[x,y,.18-.006*j*j],[x+.007,y+volume*.6+.023,.109],[x+.046,y+volume+.026,.042]],.003,hair,16,.001,5,1.7)
    }
  }
}

function clothes(g:Costume,p:Profile){
  const near=!g.lod,cold=p.jacket,uniform=p.child,pattern=p.print?1+p.print:0
  g.bone=0
  // Haut de poitrine et cou communs, du creux de la clavicule au crâne.
  g.rings(skin,[[.467,.154,.122],[.526,.142,.125],[.553,.089,.086],
    [.589,.074,.073],[.662,.077,.078],[.715,.098,.104]],18)
  g.rings(skin,[[.603,.076,.076],[.641,.081,.081]],16,0,.72)
  const border=uniform?trim:top
  g.rings(top,[[-.058,.264,.2],[.014,.245,.181,0,0,top,.006],[.075,.222,.159,0,0,top,.012],
    [.106,.213,.156,0,.004,top,.004],[.139,.219,.16,0,0,top,.007],
    [.24,.204,.149],[.348,.223,.165,0,.006],[.456,.24,.155,0,0,top,.005],
    [.51,.228,.134],[.546,.154,.121],[.552,.116,.106]],24,pattern)
  g.hem(border,-.067,.266,.204,.027,24)
  g.rings(trim,[[.538,.147,.123],[.565,.121,.116],[.574,.117,.111]],24)
  g.rings(ink,[[.574,.117,.111],[.572,.11,.104],[.542,.109,.103]],24,0,.85,true)
  if(uniform){
    g.rings(trim,[[.175,.22,.161],[.213,.217,.158]],24)
    g.rings(white,[[.214,.216,.157],[.227,.213,.155]],24)
    for(const s of [-1,1]){
      g.line([[s*.168,.532,.101],[s*.17,.44,.121],[s*.159,.328,.132],[s*.154,.201,.115]],.018,white)
    }
  }
  if(cold){
    g.oval(0,.486,-.144,.228,.123,.097,top,16)
    g.line([[0,-.067,.189],[0,.138,.17],[0,.364,.179],[0,.483,.164],[0,.541,.126]],.008,ink)
    g.oval(0,.415,.173,.012,.032,.012,gold)
    for(const s of [-1,1])g.line([[s*.105,.131,.149],[s*.167,.204,.109]],.012,trim)
  }else if(!p.print&&!uniform){
    // Tunique de supporter sans marque, un écusson inventé sur le cœur.
    g.line([[-.18,.48,.112],[-.084,.416,.162],[0,.371,.177],[.084,.416,.162],[.18,.48,.112]],.022,trim)
  }
  if(near){
    for(const s of [-1,1]){
      g.line([[s*.199,.094,.069],[s*.155,.124,.12],[s*.108,.12,.146]],.006,top,0,.001,5,.6)
      g.line([[s*.193,.456,.102],[s*.147,.412,.134],[s*.109,.385,.151]],.006,top,0,.001,5,.73)
      g.line([[s*.158,.042,.131],[s*.087,.044,.164],[s*.016,.031,.171]],.004,top,0,.001,5,1.22)
    }
  }
  g.oval(.098,.326,.161,.044,.046,.014,ink,12)
  g.oval(.098,.326,.166,.038,.039,.013,uniform?white:team,12)
  g.line([[.074,.331,.18],[.098,.308,.182],[.121,.334,.179]],.006,uniform?trim:second)
  if(cold||p.habit==='scarf'){
    g.rings(team,[[.506,.144,.149],[.539,.163,.163],[.579,.135,.137],[.597,.113,.116]],20)
    g.rings(second,[[.522,.158,.158],[.54,.164,.164]],20)
    for(const s of [-1,1]){
      const z=.184+s*.008
      g.line([[s*.107,.538,.125],[s*.074,.481,z],[s*.064,.281+.048*s,z]],.037,team)
      for(let k=0;k<3;k++)g.oval(s*.064,.29+.048*s+k*.028,z,.039,.009,.039,second,9)
    }
  }
  if(p.skirt){
    g.bone=15
    g.rings(trouser,[[-.47,.312,.299,0,.006,trouser,.009],[-.242,.28,.23,0,.006,trouser,.007],[-.087,.229,.169],[.013,.201,.139]],24,pattern)
    g.hem(trim,-.49,.321,.31,.028,24)
  }else{
    g.bone=15
    g.oval(0,-.032,0,.213,.134,.146,trouser,16)
  }
  for(let side=-1;side<=1;side+=2){
    const arm=side===1?6:3,leg=arm+6
    g.bone=arm
    g.rings(cold?top:skin,[[-.098,.045,.045],[.092,.073,.072],[.56,.081,.079]],14)
    g.rings(top,[[.361,.112,.11],[.51,.103,.107],[.8,.106,.107],[1,.101,.093],[1.169,.057,.062],[1.21,0,0]],16,pattern)
    g.hem(trim,.323,.114,.113,.087)
    if(near){
      g.line([[side*.068,.449,.089],[side*.042,.51,.099],[side*.031,.582,.102]],.008,top,0,.002,5,.67)
      g.line([[side*.038,.85,.102],[side*.019,.775,.107],[side*.028,.684,.105]],.005,top,0,.001,5,1.28)
    }
    g.bone=arm+1
    g.rings(cold?top:skin,[[-.033,.043,.047],[.103,.052,.053],[.628,.074,.069],[.939,.072,.069],[1.093,.059,.057],[1.171,0,0]],12)
    if(cold||side>0)g.hem(cold?trim:team,.065,cold?.075:.057,cold?.076:.059,.109,12)
    g.bone=arm+2
    g.oval(0,0,0,.052,.068,.047,skin,12)
    g.oval(-side*.042,-.004,.029,.024,.046,.024,skin,9)
    if(near)for(let j=0;j<4;j++)g.oval(side*(j-1.5)*.021,-.044,.016,.013,.043-.005*abs(j-1),.025,skin,7)
    const jeans=cold||p.shape==='aîné'||p.habit==='phone'
    g.bone=leg
    if(!p.skirt&&!jeans)g.rings(skin,[[-.092,.083,.083],[.058,.088,.09],[.367,.096,.098]],14)
    if(!p.skirt){
      g.rings(trouser,[[.151,.124,.131],[.238,.116,.127],[.31,.122,.13],[.523,.117,.128],[.812,.107,.114],[.977,.093,.102]],16)
      if(jeans)g.oval(0,.016,0,.095,.273,.105,trouser)
      if(near){
        g.line([[side*.112,.557,.04],[side*.089,.531,.088],[side*.049,.44,.121]],.006,trouser,0,.001,5,.64)
        g.line([[side*.096,.302,.081],[side*.061,.327,.112],[side*.014,.335,.131]],.007,trouser,0,.001,5,1.3)
      }
      g.hem(jeans?trouser:uniform?trim:trouser,.109,.128,.136,.068)
      if(near)g.line([[side*.126,.21,.014],[side*.123,.47,0],[side*.12,.77,.003]],.006,uniform?white:trouser,0,.005,5,1.28)
    }
    g.bone=leg+1
    g.rings(jeans?trouser:skin,[[0,.063,.061],[.31,.07,.074],[.62,.09,.091,0,-.01],[.91,.081,.083],[1.12,.085,.083],[1.184,0,0]],14)
    if(jeans)g.hem(trouser,.05,.078,.081,.123)
    else{
      g.rings(white,[[.028,.066,.069],[.293,.072,.076],[.397,.079,.082]],14)
      g.hem(trim,.323,.081,.084,.051,12)
    }
    g.bone=leg+2
    g.rings(sole,[[-.094,0,0,0,.047],[-.094,.099,.164,0,.047],[-.063,.102,.171,0,.048],[-.055,.101,.169,0,.048]],18)
    g.rings(p.child?trim:prop,[[-.056,.101,.17,0,.048],[-.013,.096,.158,0,.043],[.033,.085,.095],[.056,.077,.086],[.067,.062,.062]],18)
    if(near){
      g.rings(ink,[[-.083,.101,.166,0,.047],[-.077,.103,.169,0,.048]],18)
      g.oval(0,.047,.073,.047,.015,.063,p.child?top:ink,12)
      for(let k=0;k<4;k++)g.line([[-.044,.046-.009*k,.052+k*.026],[0,.065-.007*k,.052+k*.026],[.044,.046-.009*k,.052+k*.026]],.005,white)
      for(const s of [-1,1])g.line([[s*.052,.045,.048],[s*.071,.016,.079],[s*.081,-.027,.117]],.005,ink)
      g.line([[-.083,.054,0],[-.072,.052,.025],[-.056,.051,.051]],.004,white)
    }
  }
}
function accessories(g:Costume,p:Profile){
  if(p.child||p.local)return
  g.bone=5
  if(p.habit==='drink'){
    g.rings(prop,[[-.064,.046,.046],[.11,.056,.056]],12)
    g.rings(white,[[.098,.058,.058],[.117,.058,.058],[.12,0,0]],12)
    g.line([[.016,.117,0],[.016,.166,0],[0,.178,-.022]],.006,team)
  }
  if(p.habit==='peanuts'){
    g.rings(sole,[[-.054,.031,.03],[.06,.074,.058],[.097,.067,.056]],9)
    g.rings(prop,[[.027,.061,.054],[.057,.075,.06]],9)
    for(let j=0;j<8;j++)g.oval(.049*sin(3*j),.092+.015*cos(j),.029*cos(3*j),.014,.019,.017,wood,7)
  }
  if(p.habit==='phone'){
    g.panel(ink,.082,.025,.056,.064,.098)
    g.panel(glass,.082,.025,.055,.053,.081)
    g.oval(.045,.09,.059,.014,.014,.008,glass,8)
  }
  if(p.habit==='bag'){
    g.bone=0
    g.line([[-.161,.527,.074],[-.041,.386,.186],[.09,.228,.153],[.245,.088,.058]],.022,wood)
    g.oval(.25,.028,.072,.114,.151,.086,prop,12)
    g.oval(.25,.081,.128,.101,.066,.039,wood)
    g.oval(.25,.064,.165,.018,.021,.009,gold)
  }
  if(p.habit==='sit'){
    g.bone=2
    g.rings(wood,[[.356,.245,.18,0,-.328],[.402,.244,.18,0,-.328],[.406,0,0,0,-.328]],12)
    for(const s of [-1,1])for(const j of [-1,1])
      g.line([[s*.156,.36,-.328+j*.094],[s*.193,0,-.328+j*.13]],.026,ink)
  }
  g.bone=8
  if(p.habit==='flag'){
    g.line([[0,-.16,0],[0,.847,0]],.013,wood)
    for(let i=0;i<6;i++){
      const f=(i+1)/6,y=.736-.12*f
      g.panel(i%3?team:second,.05+i*.1,y,0,.051,.155,17)
    }
    g.oval(0,.851,0,.024,.024,.024,gold)
  }else if(p.habit==='umbrella'){
    g.line([[0,-.096,0],[0,1.09,0]],.012,ink)
    g.rings(prop,[[.785,.56,.56],[.92,.406,.406],[1.029,.189,.189],[1.066,0,0]],18,4)
    for(let i=0;i<9;i++){
      const a=tau*i/9
      g.line([[0,1.07,0],[.19*sin(a),1.03,.19*cos(a)],[.41*sin(a),.921,.41*cos(a)],[.56*sin(a),.785,.56*cos(a)]],.007,trim)
    }
  }
}

function crowdBillboards(g:Costume,p:Profile){
  g.bone=0;g.panel(top,0,.218,0,.234,.306,0,.248)
  g.panel(trim,0,.427,.021,.206,.036)
  g.panel(skin,0,.579,0,.079,.082)
  g.bone=1;g.panel(skin,0,.141,0,.129,.151,0,.184)
  g.panel(p.hair==='headwrap'?prop:hair,0,.315,0,.191,.098,0,.127)
  if(p.hair==='cap'||p.hair==='sunhat')g.panel(team,0,.333,.03,.218,.062)
  for(const s of [-1,1]){
    const a=s===1?6:3,leg=a+6
    g.bone=1;g.panel(ink,s*.08,.182,.036,.031,.016)
    if(p.hair==='puffs'||p.hair==='braids')g.panel(hair,s*.176,p.hair==='puffs'?.348:.222,-.026,.081,.101)
    g.bone=a;g.panel(top,0,.66,0,.11,.455)
    g.panel(skin,0,.15,0,.069,.2)
    g.bone=a+1;g.panel(p.jacket?top:skin,0,.5,0,.059,.542,0,.073)
    g.bone=a+2;g.panel(skin,0,0,0,.058,.071)
    g.bone=leg;g.panel(trouser,0,.5,0,.117,.554)
    g.bone=leg+1;g.panel(p.jacket?trouser:skin,0,.5,0,.063,.551,0,.087)
    g.bone=leg+2;g.panel(sole,0,-.031,0,.102,.064)
  }
  if(p.habit==='flag'||p.habit==='umbrella'){
    g.bone=8;g.panel(wood,0,.45,0,.02,.52)
    if(p.habit==='flag')g.panel(team,.28,.809,0,.28,.16,17)
    else g.panel(prop,0,.9,0,.55,.13,0,.22)
  }
}

export function makeCostume(p:Profile,lod:Lod){
  const g=new Costume(lod)
  if(lod===2)crowdBillboards(g,p)
  else{clothes(g,p);face(g,p);coiffure(g,p);accessories(g,p)}
  if(p.local&&p.habit==='sit')return g
  g.bone=2
  for(const i of [-1,1])for(const k of [-1,1])
    g.vert(.435*k,0,.25*i,0,1,0,ink,1,18)
  const n=g.xyz.length/3-4
  g.triangles.push(n,n+1,n+2,n+2,n+1,n+3)
  return g
}

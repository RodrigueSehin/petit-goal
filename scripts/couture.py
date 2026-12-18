"""Patrons de match. Les volumes extérieurs sont cousus avant de construire
leur doublure. Les ourlets relient les deux peaux sans boucher les trous."""
from math import sin,cos,pi,sqrt
from patron import Mesh,trunk,crotch,clamp,TAU,mix

def brush(m,rows,x,y,dx,dy,width):
    # Les touches d’encre épousent les facettes, y compris en mouvement.
    prev=None
    for k in range(5):
        t=k*.25
        segment=[]
        for side in [-1,1]:
            u=x+t*dx;v=y+t*dy+width*side*(.025+sin(pi*t))
            i,j=int(u),int(v)
            tri=[m.v[rows[r][q%len(rows[r])]] for r,q in [(j,i),(j,i+1),(j+1,i)]]
            a,b=u-i,v-j
            if a+b>1:
                tri[0]=m.v[rows[j+1][(i+1)%len(rows[j+1])]]
                a,b=1-b,1-a
            p=[sum(w*s['p'][n] for w,s in zip([1-a-b,a,b],tri)) for n in range(3)]
            w={}
            for weight,q in zip([1-a-b,a,b],tri):
                for bone,val in q['w'].items():w[bone]=w.get(bone,0)+weight*val
            norm=sqrt(p[0]**2+p[2]**2)
            segment.append(m.point(p[0]+.002*p[0]/norm,p[1],p[2]+.002*p[2]/norm,w,.36,'stroke',zone='chest'))
        if prev:
            m.faces.extend([[prev[0],segment[0],segment[1]],[prev[0],segment[1],prev[1]]])
        prev=segment

def jersey(long=False):
    m=Mesh()
    def ribs(j,a,i,profile):
        y,rx,rz=profile
        x,z=sin(a),cos(a)
        # Plis de l’aisselle vers le sternum et d’un flanc vers l’autre.
        t=clamp((y-.94)/.45)
        fold=.0051*sin(6*a+9*t)+.0023*cos(4*a-17*t)
        fold*=1-.69*t
        y+=.006*cos(3*a)*(1-t)+.006*sin(4*a+8*t)*(1-t)
        drop=clamp((y-1.292)/.114)
        y-=drop*(.068*max(0,z)**4+.008*abs(x)**2)
        # Ligne d'épaule : le rang de la couture descend de 4 mm de plus sur
        # le côté pour amorcer la pente dès le col.
        if j==9:y-=.004*abs(x)**2
        shoulder=clamp((y-1.22)/.108)
        w={'Body':1-shoulder,'Chest':shoulder}
        if j==10:color='collar'
        elif j>=11:color='trim'
        elif j==0:color='hem'
        elif i in (6,18):color='stripe'
        else:color='main'
        depth=(rz+fold)*z+.043*max(0,z)**2*clamp((j-8)/4)
        return m.point((rx+fold)*x,y,depth,w,.92+fold*16 if j!=0 else .65,color,
            zone='chest',a=a,row=j)
    rows,holes=trunk(m,[(.938,.256,.176),(.948,.258,.179),(.955,.257,.174),(.999,.244,.166),
         (1.108,.209,.155),(1.207,.193,.148),(1.252,.222,.148),(1.297,.229,.149),(1.341,.219,.139),
         (1.379,.175,.124),(1.39,.124,.118),(1.397,.115,.109),(1.405,.098,.095)],ribs)
    m.loops['ourlet']=rows[0]
    m.loops['col']=rows[-1]
    for s,label in [(1,'L'),(-1,'R')]:
        arm=holes[s]
        sleeve=[(1.306,.224,.066,.086,.59),(1.274,.246,.082,.094,.89),
              (1.216,.265,.086,.092,1),(1.169,.279,.089,.094,1),(1.157,.283,.093,.098,1),
              (1.143,.288,.095,.1,1),(1.137,.29,.096,.101,1)]
        if long:
            sleeve=sleeve[:2]+[(1.145,.28,.08,.085,1),(1.055,.305,.076,.081,1),
                (.984,.322,.074,.078,1),(.876,.341,.066,.067,1),(.854,.342,.062,.065,1),(.817,.347,.058,.061,1)]
        for j,(y,x,r,d,t) in enumerate(sleeve):
            def cover(a,i):
                fold=.004*cos(3*a+6*j)*sin(pi*j/6)
                side=sin(a)*s
                # Tête de manche sous le prolongement de la ligne col → épaule
                # (20°), puis arrondi du deltoïde. La moitié tournée vers le
                # corps garde l'inclinaison d'origine : l'aisselle ne change pas.
                tilt=(.25 if side>0 else .81) if j==0 else (.22 if side>0 else .43) if j==1 else .28
                h=y+side*r*tilt+.005*cos(a*3)+(.014*abs(cos(a)) if j<2 else 0)
                shift=0
                joint={'Arm'+label:t,'Chest':1-t}
                if long and j>=2:
                    shift=[0,0,0,.001,.017,.064,.07,.085][j]
                    bend=clamp((1.116-y)/.142)
                    joint={'Arm'+label:1-bend,'Forearm'+label:bend}
                return m.point(s*x+sin(a)*(r+fold),h,shift+(d+fold)*cos(a),joint,
                               .89+side*.11+fold*16,('trim' if j>=(6 if long else 4) else 'main'),zone=('long' if long else 'arm')+label,a=a,row=j)
            ring=m.ring('manche'+label+str(j),16,cover)
            m.sew(ring,arm);arm=ring
        m.loops['revers'+label]=arm
    m.check(4)
    return m,lambda:[brush(m,rows,*spec) for spec in [(1.1,4.7,2.85,1.1,.08),(20.2,5.55,2.1,-.8,.12),
          (2.3,8.3,.95,.55,.1),(20.05,8.87,1.72,-.82,.14),(14.9,3.5,1.5,.9,.12),(8.62,3.4,1.17,-.66,.09)]]

def shorts():
    m=Mesh();current=None
    for j,(y,r,d) in enumerate([(.839,.209,.129),(.913,.196,.126),(.987,.181,.118),(.991,.182,.12),(1.017,.181,.118)]):
        def belt(a,i):
            return m.point(r*sin(a),y,d*cos(a),'Body',.76 if j>1 else .96,'stripe' if i in (6,18) else 'main',zone='belt',a=a,row=j)
        ring=m.ring('taille'+str(j),24,belt)
        if current:m.sew(current,ring)
        else:low=ring
        current=ring
    inner=crotch(m,low,.766,.065,'main')
    for s,label in [(1,'L'),(-1,'R')]:
        leg=inner[s]
        for j,(y,x,r,d,t) in enumerate([(.797,.108,.104,.115,.71),(.737,.117,.107,.117,.89),(.67,.123,.113,.121,1),
            (.623,.126,.115,.123,1),(.602,.128,.117,.124,1),(.588,.129,.118,.126,1),(.58,.129,.119,.127,1)]):
            def panel(a,i):
                fold=.0058*sin(5*a+.44*j)*sin(j*pi/6)
                rear=clamp(-cos(a))
                vent=clamp((.622-y)/.042)*max(0,sin(a)*s)**13
                return m.point(s*x+(r+fold)*sin(a),y+.053*rear**2*clamp((.779-y)/.175)+.041*vent+.004*sin(a*3)*clamp((.75-y)/.15),
                     .014+(d+fold)*cos(a),{'Thigh'+label:t,'Body':1-t},.92+16*fold if j<6 else .66,
                     'stripe' if sin(a)*s>.96 else 'main',zone='leg'+label,a=a,row=j)
            ring=m.ring('short'+label+str(j),16,panel)
            m.sew(ring,leg);leg=ring
        m.loops['ouverture'+label]=leg
    m.check(3)
    return m,None

def socks():
    m=Mesh()
    for s,label in [(1,'L'),(-1,'R')]:
        calf=None
        for j,(y,x,z,r,d) in enumerate([(.093,.12236,-.019,.038,.046),(.17,.12236,-.021,.042,.05),
             (.243,.125,-.013,.045,.054),(.296,.127,-.012,.057,.065),(.346,.126,-.004,.066,.074),
             (.386,.125,.002,.064,.071),(.39,.125,.004,.07,.078),
             (.414,.122,.008,.064,.07),(.441,.122,.015,.062,.069),(.441,.122,.015,.057,.064)]):
            def boot(a,i):
                return m.point(x*s+r*sin(a),y,z+d*cos(a),'Shin'+label,
                    .64 if j in (0,5,9) else .98,'trim' if j>=6 else 'main',zone='shin'+label,a=a,row=j)
            ring=m.ring('chaussette'+label+str(j),16,boot)
            if calf:m.sew(calf,ring)
            calf=ring
    m.check(4)
    return m,None

def outfits(body):
    out={}
    from transfert import weights
    pieces={part:generate() for part,generate in [('Jersey',jersey),('Keeper',lambda:jersey(True)),('Shorts',shorts),('Socks',socks)]}
    weights(body,{part:m for part,(m,_) in pieces.items()})
    for part,(m,stroke) in pieces.items():
        garment=m.export()
        garment['shell']=len(m.faces)
        if stroke:stroke()
        out[part]=garment
    return out

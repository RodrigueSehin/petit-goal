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

def seam(m,rows,x,y,dx,dy,width):
    # Couture : un trait d'encre de largeur constante le long d'une ligne du patron.
    prev=None
    for k in range(5):
        t=k/4
        segment=[]
        for side in [-1,1]:
            u=x+t*dx+width*side;v=y+t*dy
            i,j=int(u),int(v)
            tri=[m.v[rows[r][q%len(rows[r])]] for r,q in [(j,i),(j,i+1),(j+1,i)]]
            a,b=u-i,v-j
            if a+b>1:
                tri[0]=m.v[rows[j+1][(i+1)%len(rows[j+1])]]
                a,b=1-b,1-a
            p=[sum(w*q['p'][n] for w,q in zip([1-a-b,a,b],tri)) for n in range(3)]
            w={}
            for weight,q in zip([1-a-b,a,b],tri):
                for bone,val in q['w'].items():w[bone]=w.get(bone,0)+weight*val
            norm=sqrt(p[0]**2+p[2]**2)
            segment.append(m.point(p[0]+.0025*p[0]/norm,p[1]+.001,p[2]+.0025*p[2]/norm,w,.5,'stroke',zone='chest'))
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
        # Bas légèrement arrondi : 9 mm plus long devant et derrière que sur
        # les hanches, où le tissu remonte sur le short.
        y+=.006*cos(3*a)*(1-t)+.006*sin(4*a+8*t)*(1-t)-.009*cos(2*a)*clamp((1.0-y)/.06)
        drop=clamp((y-1.292)/.114)
        y-=drop*(.068*max(0,z)**4+.008*abs(x)**2)
        # Le bord-côte garde sa largeur à la pointe du V : les rangs sous lui
        # y descendent davantage (22 mm entre le haut et le bas du bord-côte).
        y-={8:.012,9:.019,10:.0165,11:.015}.get(j,0)*max(0,z)**4
        # Ligne d'épaule : le rang de la couture descend de 4 mm de plus sur
        # le côté pour amorcer la pente dès le col.
        if j==9:y-=.004*abs(x)**2
        shoulder=clamp((y-1.22)/.108)
        w={'Body':1-shoulder,'Chest':shoulder}
        # Le bord-côte du col commence au rang 11 : même hauteur que la
        # couture d'encolure (rang 10), 4 mm en relief, puis il se referme.
        if j>=11:color='trim'
        elif j==0:color='hem'
        elif i in (6,18):color='stripe'
        else:color='main'
        # Tube plutôt qu'ellipse : du ventre à la poitrine, le tissu garde de
        # l'ampleur sur les diagonales, là où ni le bras ni le sternum ne le
        # retiennent. Rien sur les côtés : le bras y laisse 13 mm.
        full=1+.07*sin(2*a)**2*clamp((y-.9)/.1)*clamp((1.31-y)/.08)
        # Le devant du col avance de 28 mm (43 avant) : assez pour passer à
        # 15 mm des clavicules sur les côtés du V, 32 mm du sternum à sa pointe.
        depth=(rz+fold)*z*full+.028*max(0,z)**2*clamp((j-8)/2)
        # Le dos du col recule de 4 mm : le cou élargi sous la mâchoire (patron.py)
        # avait ramené l'ouverture de la nuque de 27 à 23 mm.
        depth-=.004*max(0,-z)**2*clamp((j-10)/2)
        # Ombre propre sous l'aisselle et sous le bord-côte.
        shade=.92+fold*16-.16*abs(x)**6*clamp((y-1.02)/.1)*clamp((1.26-y)/.05)
        if j==10:shade=.8
        if j==13:shade=.7
        return m.point((rx+fold)*x*full,y,depth,w,shade if j!=0 else .65,color,
            zone='chest',a=a,row=j)
    # Le tissu s'appuie sur les pectoraux et les omoplates (19 mm), puis pend
    # en A jusqu'à l'ourlet. Col : encolure élargie (32 mm du cou sur les
    # côtés, 38 mm derrière), bord-côte de 25 mm en relief de 4 mm.
    rows,holes=trunk(m,[(.938,.256,.176),(.948,.258,.179),(.955,.257,.174),(.999,.244,.167),
         (1.108,.214,.157),(1.207,.195,.148),(1.252,.222,.142),(1.297,.229,.138),(1.341,.219,.127),
         (1.379,.175,.115),(1.39,.134,.11),(1.3915,.1375,.114),(1.405,.115,.102),(1.4035,.109,.096)],ribs)
    m.loops['ourlet']=rows[0]
    m.loops['col']=rows[-1]
    for s,label in [(1,'L'),(-1,'R')]:
        arm=holes[s]
        # La manche suit le deltoïde puis s'ouvre en cloche : 32 mm d'air à
        # l'extérieur du bras au bord (55 avant), 12 mm contre le flanc, 45 mm
        # devant et derrière. Le bord est coupé en biais, plus bas sous le bras.
        # Rangs 4 et 5 au même endroit : le revers est en relief de 3 mm.
        sleeve=[(1.306,.224,.066,.086,.59),(1.274,.243,.07,.092,.89),
              (1.216,.263,.067,.093,1),(1.176,.278,.0705,.095,1),(1.1635,.2825,.0725,.097,1),
              (1.163,.283,.0755,.1,1),(1.137,.2895,.0765,.1005,1)]
        if long:
            # Les trois premiers anneaux sont ceux de la manche courte : la
            # tête de manche a la même aisance (45 mm devant et derrière) et
            # le bras en mouvement reste dedans. Du biceps au coude, six anneaux
            # aux hauteurs de ceux de la peau, à 30 mm d'elle (36 au creux du
            # coude, que le pli écrase), avec les mêmes
            # poids : la manche plie comme le bras. Un seul tronçon sur l'avant-bras,
            # puis le poignet en relief de 3 mm comme le revers de la manche courte.
            sleeve=sleeve[:3]+[(1.121,.281,.082,.086,1),(1.079,.295,.078,.084,1),(1.049,.303,.076,.083,1),
                (1.026,.309,.077,.08,1),(1.006,.315,.076,.076,1),(.979,.323,.074,.075,1),
                (.858,.3415,.0625,.0655,1),(.857,.3418,.0655,.0685,1),(.817,.347,.061,.064,1)]
        for j,(y,x,r,d,t) in enumerate(sleeve):
            def cover(a,i):
                fold=.004*cos(3*a+6*j)*sin(pi*j/6)
                side=sin(a)*s
                # Tête de manche sous le prolongement de la ligne col → épaule
                # (20°), puis arrondi du deltoïde. La moitié tournée vers le
                # corps garde l'inclinaison d'origine : l'aisselle ne change pas.
                # Manche longue : même inclinaison d'anneau que la peau (0,24 puis 0).
                tilt=(.25 if side>0 else .81) if j==0 else (.22 if side>0 else .43) if j==1 else (.24 if y>1.07 else 0) if long and j>2 else .28+.03*j
                h=y+side*r*tilt+.005*cos(a*3)+(.014*abs(cos(a)) if j<2 else 0)
                # La tête de manche tombe de l'épaule au lieu de la prolonger :
                # son dessus, côté extérieur, descend de 7 mm au deuxième anneau (de face, elle
                # se lisait encore comme une épaulette).
                if j<2 and not long:h-=(0,.007)[j]*max(0,side)**2
                # Bras en arrière, le dos de la manche devient son dessus vu de
                # profil : le revers est coupé en biais derrière (14 mm plus haut),
                # le coin arrondi au lieu d'un angle droit.
                if j>=2 and not long:h+=(.006 if j==2 else .014)*max(0,-cos(a))**2
                shift=0
                joint={'Arm'+label:t,'Chest':1-t}
                if long and j>=3:
                    shift=[0,0,0,.002,.001,.001,.003,.008,.017,.069,.07,.085][j]
                    # Même pli que la peau du coude (patron.py), anneau par anneau.
                    bend=clamp((1.097-y)/.101)
                    joint={'Arm'+label:1-bend,'Forearm'+label:bend}
                cuff=j>=(10 if long else 5)
                return m.point(s*x+sin(a)*(r+fold),h,shift+(d+fold)*cos(a),joint,
                               (.89+side*.11+fold*16)*(.84 if j==(9 if long else 4) else 1),('trim' if cuff else 'main'),zone=('long' if long else 'arm')+label,a=a,row=j,bend=joint.get('Forearm'+label))
            ring=m.ring('manche'+label+str(j),16,cover)
            m.sew(ring,arm);arm=ring
        m.loops['revers'+label]=arm
    m.check(4)
    # Quatre coutures raglan, du col vers l'aisselle : une couture de manche
    # montée se confondrait avec le bord de la silhouette.
    def marks():
        for spec in [(1.1,4.7,2.85,1.1,.08),(20.2,5.55,2.1,-.8,.12),(14.9,3.5,1.5,.9,.12),(8.62,3.4,1.17,-.66,.09)]:
            brush(m,rows,*spec)
        for x,dx in [(3.3,.62),(20.7,-.62),(8.7,-.62),(15.3,.62)]:
            seam(m,rows,x,9.97,dx,-3.55,.045)
    return m,marks

def shorts():
    m=Mesh();current=None
    # Ceinture élastique : les trois rangs du haut sont 7 mm plus étroits que
    # le tissu qu'ils froncent.
    for j,(y,r,d) in enumerate([(.839,.209,.129),(.913,.197,.127),(.985,.186,.122),(.991,.178,.115),(1.017,.177,.114)]):
        def belt(a,i):
            pleat=.0035*sin(12*a)*clamp((y-.9)/.08) if j<3 else 0
            return m.point((r+pleat)*sin(a),y,(d+pleat)*cos(a),'Body',.76 if j>1 else .96,'stripe' if i in (6,18) else 'main',zone='belt',a=a,row=j)
        ring=m.ring('taille'+str(j),24,belt)
        if current:m.sew(current,ring)
        else:low=ring
        current=ring
    inner=crotch(m,low,.766,.065,'main')
    for s,label in [(1,'L'),(-1,'R')]:
        leg=inner[s]
        # Le short pend des hanches et des fesses : au bord, 26 mm d'air
        # devant la cuisse, 51 mm dehors, 80 mm derrière (54 partout avant).
        for j,(y,x,r,d,t,zc) in enumerate([(.797,.108,.104,.115,.71,.014),(.737,.117,.107,.117,.89,.012),(.67,.122,.112,.12,1,.006),
            (.623,.123,.113,.1215,1,0),(.602,.123,.113,.1215,1,-.003),(.588,.123,.113,.1215,1,-.005),(.58,.123,.113,.1215,1,-.006)]):
            def panel(a,i):
                fold=.0058*sin(5*a+.44*j)*sin(j*pi/6)
                rear=clamp(-cos(a))
                vent=clamp((.622-y)/.042)*max(0,sin(a)*s)**13
                return m.point(s*x+(r+fold)*sin(a),y+.053*rear**2*clamp((.779-y)/.175)+.041*vent+.004*sin(a*3)*clamp((.75-y)/.15),
                     zc+(d+fold)*cos(a),{'Thigh'+label:t,'Body':1-t},.92+16*fold if j<6 else .66,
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

def distance(p,a,b,c):
    """Distance d'un point à un triangle."""
    sub=lambda u,v:[u[i]-v[i] for i in range(3)]
    dot=lambda u,v:u[0]*v[0]+u[1]*v[1]+u[2]*v[2]
    ab,ac,ap=sub(b,a),sub(c,a),sub(p,a)
    d1,d2=dot(ab,ap),dot(ac,ap)
    if d1<=0 and d2<=0:return sqrt(dot(ap,ap))
    bp=sub(p,b);d3,d4=dot(ab,bp),dot(ac,bp)
    if d3>=0 and d4<=d3:return sqrt(dot(bp,bp))
    cp=sub(p,c);d5,d6=dot(ab,cp),dot(ac,cp)
    if d6>=0 and d5<=d6:return sqrt(dot(cp,cp))
    vc=d1*d4-d3*d2
    if vc<=0 and d1>=0 and d3<=0:
        t=d1/(d1-d3);q=[a[i]+t*ab[i] for i in range(3)]
    else:
        vb=d5*d2-d1*d6
        if vb<=0 and d2>=0 and d6<=0:
            t=d2/(d2-d6);q=[a[i]+t*ac[i] for i in range(3)]
        else:
            va=d3*d6-d5*d4
            if va<=0 and d4-d3>=0 and d5-d6>=0:
                t=(d4-d3)/((d4-d3)+(d5-d6));q=[b[i]+t*(c[i]-b[i]) for i in range(3)]
            else:
                k=1/(va+vb+vc);q=[a[i]+ab[i]*vb*k+ac[i]*vc*k for i in range(3)]
    return sqrt(sum((p[i]-q[i])**2 for i in range(3)))

def ease(pieces,body):
    """Aisance au repos, en millimètres : distance de points du vêtement à la
    surface du corps entier (parties cachées comprises) ou du short, et tours
    du maillot. Rangée dans le modèle, relue par tests/tenues.test.mjs."""
    def gap(p,m,near=.16):
        best=9
        for f in m.faces:
            a,b,c=(m.v[i]['p'] for i in f)
            if min(abs(a[1]-p[1]),abs(b[1]-p[1]),abs(c[1]-p[1]))>near:continue
            if min(abs(a[0]-p[0]),abs(b[0]-p[0]),abs(c[0]-p[0]))>near:continue
            best=min(best,distance(p,a,b,c))
        return round(1000*best,1)
    shirt,short=pieces['Jersey'][0],pieces['Shorts'][0]
    at=lambda m,loop,i:m.v[m.loops[loop][i]]['p']
    def girth(m,loop):
        row=[m.v[i]['p'] for i in m.loops[loop]]
        return round(sum(sqrt(sum((p[k]-q[k])**2 for k in range(3))) for p,q in zip(row,row[1:]+row[:1])),4)
    # Anneaux du tronc : 24 points, 0 devant, 6 côté gauche, 12 dos. Anneaux
    # des membres : 16 points, 0 devant, 4 dehors (gauche), 8 derrière, 12 dedans.
    out=dict(
        epaule=gap(at(shirt,'torse9',6),body),
        poitrine=gap(at(shirt,'torse7',0),body),omoplates=gap(at(shirt,'torse7',12),body),
        flanc=gap(at(shirt,'torse5',6),body),flanc_diagonale=gap(at(shirt,'torse5',3),body),
        ventre=gap(at(shirt,'torse4',0),body),reins=gap(at(shirt,'torse4',12),body),cotes=gap(at(shirt,'torse4',6),body),
        taille=gap(at(shirt,'torse3',0),body),
        col_cote=gap(at(shirt,'torse13',6),body),col_nuque=gap(at(shirt,'torse13',12),body),col_v=gap(at(shirt,'torse13',0),body),
        manche_dehors=gap(at(shirt,'mancheL6',4),body),manche_dedans=gap(at(shirt,'mancheL6',12),body),
        manche_devant=gap(at(shirt,'mancheL6',0),body),manche_derriere=gap(at(shirt,'mancheL6',8),body),
        short_devant=gap(at(short,'shortL6',0),body),short_dehors=gap(at(short,'shortL6',4),body),
        short_derriere=gap(at(short,'shortL6',8),body),short_dedans=gap(at(short,'shortL6',12),body),
        ourlet_devant=gap(at(shirt,'torse0',0),short),ourlet_cote=gap(at(shirt,'torse0',6),short),ourlet_dos=gap(at(shirt,'torse0',12),short),
        tours={name:girth(shirt,'torse'+str(j)) for name,j in [('ourlet',0),('taille',3),('ventre',4),('flanc',5)]})
    return out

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
    out['Jersey']['aisance']=ease(pieces,body)
    return out

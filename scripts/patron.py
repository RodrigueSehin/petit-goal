"""Patrons en mètres, dans le repère glTF (Y vertical, Z vers les buts).
La même grille sert au corps de référence, au patron de coupe et aux contrôles.
Le compilateur transmet les anneaux des mâchoires du GLB source."""
from math import sin, cos, pi, exp, sqrt, atan2
from collections import Counter
import json, sys
TAU=2*pi

def clamp(x,low=0,high=1): return min(high,max(x,low))
def mix(x,y,k): return x+(y-x)*k

class Mesh:
    def __init__(self):
        self.v=[]; self.faces=[]; self.loops={}; self.groups={}
    def point(self,x,y,z,bone,shade=1,tag='skin',**data):
        idx=len(self.v)
        self.v.append(dict(p=[x,y,z],w={bone:1} if isinstance(bone,str) else bone,c=shade,tag=tag,**data))
        return idx
    def ring(self,name,n,point):
        row=[point(i*TAU/n,i) for i in range(n)]
        if name:self.loops[name]=row
        return row
    def sew(self,low,top,skip=()):
        """Fermeture éclair. Accepte des boucles de résolutions différentes."""
        i=j=0
        n,m=len(low),len(top)
        while i<n or j<m:
            a,b=low[i%n],top[j%m]
            next_a=(i+1)*m; next_b=(j+1)*n
            if next_a<=next_b:
                if i not in skip:self.faces.append([a,low[(i+1)%n],b])
                i+=1
            if next_b<=next_a:
                if (i-int(next_a==next_b)) not in skip:self.faces.append([low[i%n],top[(j+1)%m],b])
                j+=1
    def crop(self,until,name):
        self.groups[name]=list(range(until,len(self.faces)))
    def check(self,openings):
        directed=Counter((a,b) for f in self.faces for a,b in zip(f,f[1:]+f[:1]))
        assert max(directed.values())==1, 'pli retourné'
        rim={a:b for (a,b) in directed if (b,a) not in directed}
        n=0
        while rim:
            start=next(iter(rim)); i=rim.pop(start)
            while i!=start:i=rim.pop(i)
            n+=1
        assert n==openings,(n,openings)
    def export(self):
        return dict(vertices=self.v,triangles=self.faces,loops=self.loops,hide=self.groups)

# Pivots au repos (mètres), côté gauche. Le compilateur vérifie qu'ils sont
# ceux de scripts/squelette.mjs avant d'écrire le modèle.
PIVOTS=dict(Spine=[0,1.07,0],Chest=[0,1.29,0],Clavicle=[.025,1.355,.03],Arm=[.205,1.314,0],
            Forearm=[.304,1.045,.001],Hand=[.324,.819,.026])
def smooth(x):
    x=clamp(x)
    return x*x*(3-2*x)
def along(p,a,b):
    """Abscisse de p sur l'axe a → b, 0 en a et 1 en b."""
    d=[b[i]-a[i] for i in range(3)]
    return sum((p[i]-a[i])*d[i] for i in range(3))/sum(v*v for v in d)
def girdle(x,y):
    """Part de la ceinture scapulaire : nulle au sternum, sous l'aisselle et
    sur le cou, entière sur le dessus de l'épaule."""
    return smooth((abs(x)-.07)/.11)*smooth((y-1.24)/.08)*(1-smooth((y-1.375)/.04))
# Raccord de l'épaule : part du bras sur le bord de l'emmanchure, puis part de
# la ceinture scapulaire sur les anneaux 0 et 1 du bras (côté extérieur, et
# supplément du côté tourné vers le corps).
JUNCTION=(.4,.35,.12,.35,.2)
def refine(p,w,ring=None):
    """Répartit les poids d'avant la 0.10 sur les os ajoutés, sans rien
    déplacer au repos : Body → Pelvis et Spine, Chest → Chest et Clavicle,
    Arm → ArmTwist et Arm, Forearm → Forearm et ses deux os de torsion.
    `ring` est le rang de l'anneau du bras (0 à l'épaule), None ailleurs.
    Les vêtements, eux, sont pondérés depuis les poids d'origine (`w0`)."""
    x,y,z=p
    label='L' if x>=0 else 'R'
    q=[abs(x),y,z]
    out={}
    def put(k,v):
        if v>0:out[k]=out.get(k,0)+v
    c=girdle(x,y)
    for k,v in w.items():
        if k=='Body':
            t=smooth((y-.99)/.16)
            put('Pelvis',v*(1-t));put('Spine',v*t)
        elif k=='Chest':
            put('Chest',v*(1-c));put('Clavicle'+label,v*c)
        elif k.startswith('Arm'):
            # La torsion retenue à l'épaule se relâche sur 55 % du bras.
            hold=1-clamp(along(q,PIVOTS['Arm'],PIVOTS['Forearm'])/.55)
            put('ArmTwist'+k[-1],v*hold);put(k,v*(1-hold))
        elif k.startswith('Forearm'):
            # Chapeaux linéaires centrés sur 0, 1/3 et 2/3 de l'avant-bras.
            t=3*clamp(along(q,PIVOTS['Forearm'],PIVOTS['Hand']),0,2/3)
            names=[k,'ForearmTwist1'+k[-1],'ForearmTwist2'+k[-1]]
            i=min(1,int(t))
            put(names[i],v*(1-(t-i)));put(names[i+1],v*(t-i))
        else:put(k,v)
    # Raccord de l'épaule, sous le maillot : le bord de l'emmanchure prend une
    # part du bras, les deux premiers anneaux du bras une part de la ceinture
    # scapulaire. Sans lui, tout le pli tient sur une seule rangée d'arêtes.
    d=sqrt(sum((q[i]-PIVOTS['Arm'][i])**2 for i in range(3)))
    if not JUNCTION:return out
    if ring is None:
        # Le rang du haut de l'emmanchure borde la peau visible dans le col :
        # il garde ses poids, pour ne pas bouger avec le bras sous le maillot.
        share=JUNCTION[0]*smooth((.135-d)/.085) if q[0]>.15 and y<1.35 and 'Neck' not in w else 0
        out={k:v*(1-share) for k,v in out.items()}
        put('ArmTwist'+label,share)
    elif ring<2:
        # Le côté de l'anneau tourné vers le corps reste davantage au thorax.
        outer=clamp(.5+.5*(q[0]-PIVOTS['Arm'][0])/.05)
        share=JUNCTION[1+ring]+JUNCTION[3+ring]*(1-outer)
        out={k:v*(1-share) for k,v in out.items()}
        put('Clavicle'+label,share*(.3+.7*outer));put('Chest',share*.7*(1-outer))
    return out

def trunk(m,sections,point):
    """Emmanchures carrées dans le patron à plat, arrondies au montage.
    Les bras partagent les 16 sommets de chaque ouverture avec le torse."""
    rows=[]
    for j,profile in enumerate(sections):
        row=m.ring('torse'+str(j),24,lambda a,i:point(j,a,i,profile))
        skip=(*range(4,8),*range(16,20)) if 5<j<=9 else ()
        if rows:m.sew(rows[-1],row,skip)
        rows.append(row)
    holes={}
    for s,k in ((1,6),(-1,18)):
        # Tour depuis l'avant, par le deltoïde, le dos puis l'aisselle.
        path=[(5,i) for i in range(-2,2)]+[(j,2) for j in range(5,9)]
        path+=[(9,i) for i in range(2,-2,-1)]+[(j,-2) for j in range(9,5,-1)]
        ring=[rows[j][k+i] for j,i in path][::-1]
        # Sur L, l'avant est au milieu de l'arête i=-2, sur R à i=2.
        front=ring.index(rows[7][k-2*s])
        holes[s]=ring[front:]+ring[:front]
    return rows,holes

def crotch(m,belt,drop,depth,tag):
    """Une seule entrejambe commune, sans superposition de deux tubes."""
    middle=[m.point(0,drop+.013*abs(i),depth*i,'Body',.69,tag) for i in (-1,0,1)]
    first=belt[:13]+middle
    other=belt[:1]+middle[::-1]+belt[12:]
    # La moitié du bassin contient 12 secteurs extérieurs et quatre
    # d’entrejambe. Aligner le pli de côté sur le quart de tour de cuisse.
    return {1:first[2:]+first[:2],-1:other[-2:]+other[:-2]}

# Anneaux du cou : hauteur, demi-largeur, demi-profondeur, avancée, part de Neck, part de Head.
# La part de rotation de la tête reçue par chaque anneau (0,3 × Neck + Head,
# la nuque reprenant environ 30 % de la tête) monte par pas de 0,17 environ :
# 0,10 ; 0,27 ; 0,44 ; 0,61 ; 0,78, puis 0,90 au menton et 1 à la mâchoire. Des pas inégaux
# retournaient les triangles du haut du cou une fois le cou élargi.
NECK=[(1.391,.088,.074,.004,.33,0),(1.411,.088,.074,.007,.7,.06),
      (1.429,.091,.077,.008,.7,.23),(1.446,.097,.08,.009,.5,.46),(1.462,.104,.085,.01,.32,.68)]
def skin(jaw):
    m=Mesh()
    def ribs(j,a,i,profile):
        y,rx,rz=profile
        # La clavicule dessine une pente vers les épaules.
        x,z=sin(a),cos(a)
        w=clamp((y-1.08)/.23)
        ridge=.005*exp(-((y-1.36-.02*abs(x))/.023)**2)*max(0,z)
        # Pente du trapèze : le haut de l'emmanchure (rang 9) descend de 4 mm
        # de plus sur le côté, la base du cou (rang 10) ne bouge pas.
        slope=.014 if j==9 else .009
        return m.point(x*rx,y-slope*abs(x)**2*clamp((y-1.3)*12),z*rz+ridge,{'Body':1-w,'Chest':w},.94+ridge*12)
    rows,holes=trunk(m,[(.83,.174,.101),(.906,.171,.105),(.996,.165,.106),(1.066,.162,.104),(1.154,.172,.112),(1.206,.187,.117),
                        (1.251,.192,.121),(1.296,.198,.119),(1.335,.181,.097),(1.368,.177,.087),(1.376,.115,.08)],ribs)
    # Garder le plastron et les clavicules sous le V.
    m.groups['cache_maillot']=[j for j,f in enumerate(m.faces) if max(m.v[i]['p'][1] for i in f)<1.30 or (min(abs(m.v[i]['p'][0]) for i in f)>.107 and min(m.v[i]['p'][1] for i in f)<1.355)]
    current=rows[-1]
    # Cou : il reste dans l'ouverture du col (98 mm de demi-largeur à 1,405 m)
    # jusqu'au deuxième anneau, puis s'élargit vers la mâchoire. Les deux
    # derniers anneaux suivent surtout la tête, dont l'os porte une échelle de
    # 0,89 : rendus, ils font 93 et 96 mm de demi-largeur, contre 74 et 80 avant.
    for j,(y,rx,rz,shift,neck,head) in enumerate(NECK):
        def neckring(a,i):
            x,z=sin(a),cos(a)
            tendon=exp(-((abs(x)-.42-.118*j)/.144)**2)*max(0,z)
            nape=max(0,-z)
            # Ombre du menton : le haut du cou fonce, surtout devant.
            return m.point((rx+.005*tendon)*x,y+.007*nape*j/4,
                shift+(rz+.005*tendon+.005*nape)*z,{'Chest':1-neck-head,'Neck':neck,'Head':head},
                .9+.1*tendon-(.1+.18*max(0,z))*(j/4)**1.5)
        row=m.ring('cou'+str(j),32,neckring);m.sew(current,row); current=row
    # Reprendre les indices du visage source à partir de la ligne de la mâchoire.
    # Le menton descend vers l'avant tandis que la nuque remonte sous les oreilles.
    def chin(a,i):
        front=max(0,cos(a))**3
        # Sous le menton l'anneau garde une part de nuque ; sur la nuque il est
        # presque collé à la mâchoire et suit la tête.
        neck=.07+.03*max(0,cos(a))
        return m.point(.11*sin(a),1.48-.034*front+.013*max(0,-cos(a)),.018+(.112 if cos(a)>0 else .1)*cos(a)+.024*front,{'Head':1-neck,'Neck':neck},.72-.12*max(0,cos(a)))
    row=m.ring('menton',32,chin);m.sew(current,row)
    loop=[m.point(*p,'Head',1) for p in jaw]
    m.sew(row,loop);m.loops['machoire']=loop
    inner=crotch(m,rows[0],.795,.048,'skin')
    for s,label in [(1,'L'),(-1,'R')]:
        arm=holes[s]
        for j,(y,x,z,r,d) in enumerate([(1.313,.222,0,.057,.065),(1.247,.232,0,.059,.061),(1.178,.274,0,.052,.053),
          (1.162,.277,-.002,.054,.056),(1.121,.281,.002,.052,.054),(1.079,.295,.001,.046,.047),
          (1.049,.303,.001,.044,.045),(1.026,.309,.003,.046,.046),(1.006,.315,.008,.049,.049),(.979,.323,.017,.052,.054),
          (.944,.33,.035,.047,.051),(.893,.339,.057,.036,.041),(.855,.342,.07,.032,.037),(.837,.344,.079,.032,.036)]):
            elbow=clamp((1.097-y)/.101)
            ws={'Arm'+label:1-elbow,'Forearm'+label:elbow}
            # Le premier anneau porte le dessus du deltoïde : sa moitié
            # extérieure est presque à plat, dans le prolongement du trapèze.
            def lift(a):
                side=sin(a)*s
                return side*r*((.04 if side>0 else .24) if j==0 else .24 if j<6 else 0)
            ring=m.ring('bras'+label+str(j),16,lambda a,i:m.point(s*x+sin(a)*r,y+lift(a),z+d*cos(a),ws,.73 if j<=2 else .97+.05*cos(a)))
            start=len(m.faces)
            m.sew(ring,arm)
            if j<3:m.groups['cache_maillot']+=list(range(start,len(m.faces)))
            arm=ring
        leg=inner[s]
        for j,(y,x,z,r,d) in enumerate([(.794,.096,0,.083,.09),(.713,.106,.004,.078,.086),(.646,.113,.012,.073,.078),
          (.619,.116,.016,.066,.07),(.581,.118,.017,.067,.073),(.547,.12,.019,.064,.071),(.506,.121,.019,.057,.065),
          (.48,.12236,.016,.055,.063),(.459,.12236,.016,.054,.061),(.435,.12236,.015,.051,.059),
          (.412,.12236,.008,.052,.059),(.379,.125,.002,.059,.067),(.346,.126,-.004,.062,.07),
          (.296,.127,-.012,.053,.061),(.243,.125,-.013,.041,.05),(.17,.12236,-.021,.038,.046),(.099,.12236,-.019,.034,.042)]):
            knee=clamp((.525-y)/.1)
            ws={'Thigh'+label:1-knee,'Shin'+label:knee}
            ring=m.ring('jambe'+label+str(j),16,lambda a,i:m.point(s*x+sin(a)*r,y+.042*max(-cos(a),0)**2*clamp((y-.54)*12),z+d*cos(a),ws,.75 if j<3 else .98+.05*cos(a)))
            start=len(m.faces)
            m.sew(ring,leg)
            if j<4:m.groups.setdefault('cache_short',[]).extend(range(start,len(m.faces)))
            leg=ring
    m.groups['cache_chaussettes']=[j for j,f in enumerate(m.faces) if max(m.v[i]['p'][1] for i in f)<.412]
    m.check(5)
    rings={i:j for name,row in m.loops.items() if name.startswith('bras') for j in [int(name[5:])] for i in row}
    for i,v in enumerate(m.v):
        v['w0']=v['w']
        v['w']=refine(v['p'],v['w'],rings.get(i))
    return m

def rotation(axis,degrees):
    """Matrice 3 × 3 d'une rotation autour de X, Y ou Z, ou d'un axe quelconque."""
    x,y,z={'x':(1,0,0),'y':(0,1,0),'z':(0,0,1)}[axis] if isinstance(axis,str) else axis
    n=sqrt(x*x+y*y+z*z);x,y,z=x/n,y/n,z/n
    c,s=cos(degrees*pi/180),sin(degrees*pi/180);t=1-c
    return [[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]]
def mul(a,b):return [[sum(a[i][k]*b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def turn(r,v):return [sum(r[i][k]*v[k] for k in range(3)) for i in range(3)]
IDENTITY=rotation('x',0)
ARM_BONES=('Arm','ArmTwist','Forearm','ForearmTwist1','ForearmTwist2')
def deform(m,clavicle=IDENTITY,arm=IDENTITY,held=IDENTITY):
    """Peau du côté gauche après rotation de la clavicule autour de son
    pivot, puis du bras autour de l'épaule. `held` remplace la rotation du
    bras pour ArmTwist (torsion retenue à l'épaule). Skinning linéaire.
    Renvoie les positions et, par sommet, la rotation mélangée de ses os."""
    def about(r,pivot,p):
        return [pivot[i]+v for i,v in enumerate(turn(r,[p[k]-pivot[k] for k in range(3)]))]
    points=[];blends=[]
    for v in m.v:
        p=[0,0,0];blend=[[0,0,0],[0,0,0],[0,0,0]]
        for bone,w in v['w'].items():
            q=v['p'];r=IDENTITY
            if bone.endswith('L') and bone[:-1] in ARM_BONES:
                r=held if bone=='ArmTwistL' else arm
                q=about(r,PIVOTS['Arm'],q)
            if bone.endswith('L') and (bone[:-1] in ARM_BONES or bone=='ClavicleL'):
                r=mul(clavicle,r)
                q=about(clavicle,PIVOTS['Clavicle'],q)
            for i in range(3):
                p[i]+=w*q[i]
                for k in range(3):blend[i][k]+=w*r[i][k]
        points.append(p);blends.append(blend)
    return points,blends
def strain(m,pose):
    """Triangles retournés et étirement des arêtes entre le repos et la pose,
    sur le haut du corps du côté gauche. Un triangle est retourné quand sa
    normale s'oppose à celle que la rotation mélangée de ses os prévoit."""
    posed,blends=pose
    def normal(pts,f):
        a,b,c=(pts[i] for i in f)
        u=[b[i]-a[i] for i in range(3)];w=[c[i]-a[i] for i in range(3)]
        return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
    rest=[v['p'] for v in m.v]
    flipped=0;count=0;longest=1;shortest=1
    for f in m.faces:
        if min(rest[i][0] for i in f)<0 or min(rest[i][1] for i in f)<1.0:continue
        if all(max(abs(posed[i][k]-rest[i][k]) for k in range(3))<1e-9 for i in f):continue
        count+=1
        before=normal(rest,f);expected=[0,0,0]
        for i in f:
            k=turn(blends[i],before)
            for j in range(3):expected[j]+=k[j]
        n=normal(posed,f)
        if sum(n[i]*expected[i] for i in range(3))<=0:flipped+=1
        for a,b in zip(f,f[1:]+f[:1]):
            was=sqrt(sum((rest[a][i]-rest[b][i])**2 for i in range(3)))
            now=sqrt(sum((posed[a][i]-posed[b][i])**2 for i in range(3)))
            if was>1e-6:
                longest=max(longest,now/was);shortest=min(shortest,now/was)
    return dict(triangles=count,retournes=flipped,etirement=round(longest,3),ecrasement=round(shortest,3))
def measures(m):
    """Mesures de la forme et du débattement de l'épaule sur le patron
    complet, parties cachées par le maillot comprises. Le compilateur les
    range dans le modèle et tests/squelette.test.mjs les contrôle."""
    neck=m.v[m.loops['torse10'][6]]['p'];top=m.v[m.loops['brasL0'][4]]['p']
    out=dict(pente=round(atan2(neck[1]-top[1],top[0]-neck[0])*180/pi,2),
             cou=[round(v,4) for v in neck],deltoide=[round(v,4) for v in top],clavicule={},bras={})
    # Clavicule : ±20° en élévation (autour de Z, vers l'avant) et en avancée
    # (autour de Y), seules puis combinées. Côté gauche, rotation positive
    # autour de Z = épaule qui monte.
    for name,(up,forward) in dict(monte=(20,0),descend=(-20,0),avance=(0,-20),recule=(0,20),
            monte_avance=(20,-20),monte_recule=(20,20),descend_avance=(-20,-20),descend_recule=(-20,20)).items():
        r=mul(rotation('z',up),rotation('y',forward))
        out['clavicule'][name]=strain(m,deform(m,clavicle=r))
    shoulder,_=deform(m,clavicle=rotation('z',20))
    arm=shoulder[m.loops['brasL0'][4]]
    out['montee']=round(arm[1]-top[1],4)
    # Bras : écarté puis levé sur le côté, levé devant, tiré derrière, avec la
    # clavicule qui l'accompagne (0,15° par degré au-delà de 30°, 18° au plus).
    def lift(degrees):return clamp(.15*(degrees-30),0,18)
    for name,r,c in [('cote90',rotation('z',90),rotation('z',lift(90))),('cote150',rotation('z',150),rotation('z',lift(150))),
                     ('devant90',rotation('x',-90),rotation('y',-18)),('devant170',rotation('x',-170),mul(rotation('z',18),rotation('y',-10))),
                     ('derriere50',rotation('x',50),rotation('y',7.5))]:
        out['bras'][name]=strain(m,deform(m,clavicle=c,arm=r,held=r))
    # Torsion du bras de 90° autour de son axe : la calotte en reçoit le quart.
    axis=[PIVOTS['Forearm'][i]-PIVOTS['Arm'][i] for i in range(3)]
    out['bras']['torsion90']=strain(m,deform(m,arm=rotation(axis,90),held=rotation(axis,22.5)))
    return out

def assemble(data):
    from couture import outfits
    body=skin(data[0])
    clothes=outfits(body)
    report=measures(body)
    return [dict(Skin=skin(jaw).export(),pivots=PIVOTS,mesures=report,**clothes) for jaw in data]

if __name__=='__main__':
    import tempfile,subprocess,os,shutil
    from pathlib import Path
    blender=os.getenv('BLENDER') or shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender'
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'patron.json'
        path.write_text(sys.stdin.read())
        subprocess.run([blender,'-b','--factory-startup','-t','3','--python-exit-code','1',
                        '-P',str(Path(__file__).with_name('transfert.py')),'--',str(path)],
                       stdout=sys.stderr,check=True)
        sys.stdout.write(path.read_text())

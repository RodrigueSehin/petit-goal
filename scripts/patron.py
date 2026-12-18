"""Patrons en mètres, dans le repère glTF (Y vertical, Z vers les buts).
La même grille sert au corps de référence, au patron de coupe et aux contrôles.
Le compilateur transmet les anneaux des mâchoires du GLB source."""
from math import sin, cos, pi, exp, sqrt, atan2
from collections import Counter
import json, sys
TAU=2*pi

def clamp(x): return min(1,max(x,0))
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

def skin(jaw):
    m=Mesh()
    def ribs(j,a,i,profile):
        y,rx,rz=profile
        # La clavicule dessine une pente vers les épaules.
        x,z=sin(a),cos(a)
        w=clamp((y-1.08)/.23)
        ridge=.005*exp(-((y-1.36-.02*abs(x))/.023)**2)*max(0,z)
        return m.point(x*rx,y-.009*abs(x)**2*clamp((y-1.3)*12),z*rz+ridge,{'Body':1-w,'Chest':w},.94+ridge*12)
    rows,holes=trunk(m,[(.83,.174,.101),(.906,.171,.105),(.996,.165,.106),(1.066,.162,.104),(1.154,.172,.112),(1.206,.187,.117),
                        (1.251,.192,.121),(1.296,.198,.119),(1.335,.181,.097),(1.368,.177,.087),(1.376,.115,.08)],ribs)
    # Garder le plastron et les clavicules sous le V.
    m.groups['cache_maillot']=[j for j,f in enumerate(m.faces) if max(m.v[i]['p'][1] for i in f)<1.30 or (min(abs(m.v[i]['p'][0]) for i in f)>.107 and min(m.v[i]['p'][1] for i in f)<1.36)]
    current=rows[-1]
    for j,(y,rx,rz,shift,neck,head) in enumerate([(1.391,.085,.07,.004,.25,0),(1.416,.078,.067,.007,.63,.06),
          (1.438,.076,.067,.008,.73,.21),(1.456,.079,.072,.01,.47,.53),(1.47,.089,.081,.014,.15,.85)]):
        def neckring(a,i):
            x,z=sin(a),cos(a)
            tendon=exp(-((abs(x)-.42-.118*j)/.144)**2)*max(0,z)
            nape=max(0,-z)
            return m.point((rx+.004*tendon)*x,y+.012*nape*j/4,
                shift+(rz+.004*tendon+.005*nape)*z,{'Chest':1-neck-head,'Neck':neck,'Head':head},
                .89+.13*tendon-.19*(j/4)**2)
        row=m.ring('cou'+str(j),32,neckring);m.sew(current,row); current=row
    # Reprendre les indices du visage source à partir de la ligne de la mâchoire.
    # Le menton descend vers l'avant tandis que la nuque remonte sous les oreilles.
    def chin(a,i):
        front=max(0,cos(a))**3
        return m.point(.095*sin(a),1.48-.04*front+.02*max(0,-cos(a)),.018+.094*cos(a)+.041*front,'Head',.71)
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
            ring=m.ring('bras'+label+str(j),16,lambda a,i:m.point(s*x+sin(a)*r,y+sin(a)*s*r*(.24 if j<6 else 0),z+d*cos(a),ws,.73 if j<=2 else .97+.05*cos(a)))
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
    return m

def assemble(data):
    from couture import outfits
    clothes=outfits(skin(data[0]))
    return [dict(Skin=skin(jaw).export(),**clothes) for jaw in data]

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

"""Petit Goal. Rebuild the six jointed characters with Blender 5.3, in background mode.

blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
Optional contact sheets: append -- /absolute/path/to/lineup.png /absolute/path/to/sprint.png
"""
from pathlib import Path
from math import pi, cos, sin, sqrt
from random import Random
import sys, json, struct
import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parents[1]
TAU = 2*pi
HERO=False
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.view_settings.view_transform = 'Standard'
cloth = bpy.data.materials.new('Pigments • Petit Goal')
cloth.use_nodes = True
cloth.use_backface_culling = True
shader = cloth.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .88
pigment = cloth.node_tree.nodes.new('ShaderNodeVertexColor')
pigment.layer_name = 'Pigment'
pigment.location.x -= 360
cloth.node_tree.links.new(pigment.outputs['Color'], shader.inputs['Base Color'])

def rgb(value):
    if not isinstance(value,str): return value
    return tuple(int(value[q:q+2],16)/255 for q in (0,2,4))
def shade(col,k):
    return tuple(min(1,v*k) for v in rgb(col))
def mix(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(rgb(a),rgb(b)))

class Part:
    """Geometry in the bind pose, grouped by joint. One material, no image textures."""
    def __init__(self, name, origin, parent=None):
        self.org=Vector(origin)
        self.name=name
        self.parent=parent
        self.v=[]; self.c=[]; self.f=[]

    def point(self, v, col):
        self.v.append(Vector(v)-self.org)
        self.c.append(rgb(col))
        return len(self.v)-1

    def shell(self, rings, caps=True):
        for a,b in zip(rings,rings[1:]):
            for i in range(len(a)):
                self.f.append((a[i-1],a[i],b[i],b[i-1]))
        if caps:
            self.f.append(tuple(reversed(rings[0])))
            self.f.append(tuple(rings[-1]))

    def lathe(self, sections, col, n=12, reshape=None, caps=True, ink=0):
        # Rows are z, half-width, half-depth, center X/Y, optional tint.
        rings=[]
        for j,(z,rx,ry,x,y,*tint) in enumerate(sections):
            ring=[]
            for i in range(n):
                a=i*TAU/n
                pos=(x+rx*sin(a),y-ry*cos(a),z)
                if reshape: pos=reshape(j,a,*pos)
                ring.append(self.point(pos,tint[0] if tint else col))
            rings.append(ring)
        self.shell(rings,caps)
        if ink:
            # Inverted hull accent, part of the same indexed primitive as the character.
            outline=[]
            for j,loop in enumerate(rings):
                reach=(j/(len(rings)-1)*2-1)*ink
                stroke=[]
                for i,v in enumerate(loop):
                    angle=TAU*i/n
                    w=ink*(1+.133*sin(3*angle))
                    dx=Vector((sin(angle)*w,-cos(angle)*w,reach))
                    stroke.append(self.point(self.v[v]+self.org+dx, '321F30'))
                outline.append(stroke[::-1])
            self.shell(outline,caps)

    def orb(self, xyz, scale, col, n=8, m=5, tilt=0):
        x,y,z=xyz; rx,ry,rz=scale
        def bend(j,a,u,v,w):
            return (x+(u-x)*cos(tilt)-(w-z)*sin(tilt),v,z+(u-x)*sin(tilt)+(w-z)*cos(tilt))
        rows=[]
        for j in range(m+1):
            a=(j/m-.5)*pi*.96
            rows.append((z+rz*sin(a),rx*cos(a),ry*cos(a),x,y,shade(col,.925+.075*sin(a))))
        self.lathe(rows,col,n,bend if tilt else None)

    def line(self, points, radii, col, n=6):
        # Tapered swept tube with a parallel-transport frame.
        if self.name.endswith('_Hair') and len(points)>3 and n>=6:
            # Catmull-Rom through the art-directed control points. Taper along
            # the curl to keep the irregular, wispy outline against the sky.
            path=list(map(Vector,points))
            radii2=[radii[0]]
            path2=[path[0]]
            tones=[col[0]] if isinstance(col,list) else None
            for a in range(len(path)-1):
                p,q=path[a],path[a+1]
                prev=path[max(0,a-1)]
                after=path[min(len(path)-1,a+2)]
                path2.extend([.5625*(p+q)-.0625*(prev+after),q])
                radii2.extend([.5*(radii[a]+radii[a+1]),radii[a+1]])
                if tones:
                    tones.extend([mix(col[a],col[a+1],.5),col[a+1]])
            points=path2
            radii=radii2
            if tones:col=tones
            n=min(n,6)
        rings=[]; u=None
        for i,pt in enumerate(points):
            w=(Vector(points[min(len(points)-1,i+1)])-Vector(points[max(0,i-1)])).normalized()
            if u is None: u=w.orthogonal().normalized()
            else: u=(u-w*u.dot(w)).normalized()
            v=w.cross(u)
            r=radii[i] if isinstance(radii,(list,tuple)) else radii
            c=col[i] if isinstance(col,list) else col
            rings.append([self.point(Vector(pt)+r*(cos(j*TAU/n)*u+sin(j*TAU/n)*v),c) for j in range(n)])
        self.shell(rings)

    def patch(self, points, col, normal):
        ids=tuple(self.point(p,col) for p in points)
        a,b,c=(self.v[p] for p in ids[:3])
        self.f.append(ids if (b-a).cross(c-b).dot(Vector(normal))>0 else ids[::-1])

    def finish(self):
        data=None
        if self.v:
            data=bpy.data.meshes.new(self.name)
            data.from_pydata(self.v,[],self.f)
            data.update()
            data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
            # Dense variation inside each curl is visible at close range.
            if self.name.endswith('_Hair'):
                fibre_rng=Random(910+idx)
                self.c=[shade(tone,fibre_rng.uniform(.81,1.19)) if tone[0]<.59 else tone for tone in self.c]
            colors=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
            colors.data.foreach_set('color_srgb',[v for rgb in self.c for v in (*rgb,1.)])
            data.materials.append(cloth)
            fibre=data.attributes.new('Fibre',type='FLOAT',domain='POINT')
            scalp_start=getattr(self,'roots',len(self.v))
            fibre.data.foreach_set('value',[float(i>=scalp_start or self.name.endswith('_Hair')) for i in range(len(self.v))])
            flags=data.attributes.new('Ink', type='FLOAT', domain='POINT')
            flags.data.foreach_set('value',[float(c==rgb('321F30')) for c in self.c])
        self.obj=bpy.data.objects.new(self.name,data)
        collection.objects.link(self.obj)
        if self.parent:
            self.obj.parent=self.parent.obj
            self.obj.location=self.org-self.parent.org
        else:
            self.obj.empty_display_type='CIRCLE'
            self.obj.empty_display_size=.25
        return self

# Heights in metres in the rest pose. The hip pivots sit at 0.91.
WARDROBE = [
  # tee, shorts, sneakers, laces, low socks, torso hem, sleeves, shorts
  ('078D94','986D44','EDD7AB','F5E9CE','E6D7C0',1.021,1.143,.625),
  ('10B9AE','324567','C96438','FFE9BC','F9DBAB',1.027,1.182,.667),
  ('0BA6BA','435860','282940','ECDABE','3F3841',1.018,1.134,.616),
  ('EB4842','313C61','F5D9AB','2E474E','E7CAB3',1.019,1.165,.623),
  ('DB3557','A97037','254B52','EFD4B9','E5CCAE',1.029,1.176,.66),
  ('FE5D47','596D85','B14C39','FFDEB1','6D656A',1.022,1.139,.62),
]
# Tone-on-tone cotton, an inner shadow and a fine contrast stitch.
RIBBING = [
    ('065960','9AD9B8'), ('04685E','FFDC72'), ('034F63','BCE8DD'),
    ('A42E3B','FFAC73'), ('952443','FFC790'), ('943A39','FFE5B8')
]

# Temporary boundaries for geometric checks. No extra nodes or materials.
cuts={}
def mark(part,item):
    cuts[(part.name,item)]=len(part.v)

def torso(root):
    b=Part(prefix+'Body',(0,0,.91),root)
    hem=WARDROBE[idx][5]
    rib,thread=RIBBING[idx]
    # One stationary yoke across both hips. All moving leg panels terminate
    # inside this yoke. The waistband and jersey keep their common horizontal
    # line even when a knee is raised.
    belt=mix(shorts,'151425',.42)
    width=(1.,.965,1.,1.034,.968,.986)[idx]
    def tailored(j,a,x,y,z):
        return x*width,y,z+.002*sin(a*2+idx)-.003*cos(a)
    b.lathe([(.815,.066,.043,0,.002,shade(shorts,.81)),
             (.837,.113,.058,0,.002,shade(shorts,1.04)),
             (.861,.157,.071,0,.001,shade(shorts,1.075)),(.899,.174,.092,0,.001,shade(shorts,1.064)),
             (.933,.184,.114,0,.001),(.961,.181,.118,0,.002),
             (hem-.038,.18,.118,0,.003,shade(shorts,.87)),
             (hem-.034,.181,.119,0,.003,belt),
             (hem-.03,.185,.123,0,.003,shade(belt,1.27)),
             (hem-.022,.184,.123,0,.003,belt),
             (hem-.018,.184,.122,0,.003,shade(belt,1.27)),
             (hem+.008,.182,.12,0,.003,shade(belt,.82)),
             (hem+.03,.156,.095,0,.003,shade(belt,.7))],shorts,22,tailored,ink=.0014)
    # Short placket and set-in front pockets are sewn onto the yoke.
    b.line([(.017,-.12,hem-.023),(.018,-.118,.965),(.017,-.113,.931),
            (.009,-.113,.925),(-.003,-.112,.924)],
           (.0012,.002,.0024,.002,.0007),shade(shorts,.59),4)
    if idx in (1,3,5):
        b.orb((.004,-.122,hem-.019),(.008,.004,.008),mix(thread,'715849',.34),7,4)
        for s in (-1,1):
            b.line([(.101*s,-.095,hem-.034),(.124*s,-.091,.964),
                    (.156*s,-.061,.944),(.169*s,-.048,.934)],
                   (.0007,.0024,.002,.001),shade(shorts,1.32),4)
    else:
        # Cotton drawstring and two worn aglets in the colour of the shoe laces.
        cord=mix(WARDROBE[idx][3],shorts,.44)
        for s in (-1,1):
            x=s*.012
            low=hem-.077+.006*s
            b.line([(x,-.116,hem-.022),(x,-.127,hem-.024),(x*1.5,-.131,hem-.042),
                    (x*1.3,-.135,low+.012),(x*1.56,-.134,low)],(.003,.004,.003,.003,.0025),
                   [belt,cord,cord,cord,belt],5)
    # A closed neck tucked under the ribbing. Its base stays inside the collar.
    b.lathe([(1.338,.073,.068,0,-.003,shade(skin,.58)),
             (1.392,.075,.071,0,-.006,shade(skin,.83)),
             (1.444,.071,.069,0,-.009,shade(skin,.9)),
             (1.546,.075,.069,0,-.016,shade(skin,.65))],skin,16)
    mark(b,'top')
    sw=(1.01,.95,.995,1.045,.954,.985)[idx]
    def cloth_fold(j,a,x,y,z):
        # All creases vanish at the stitched hem. Keep the collar in a
        # separate plane that descends over the chest, not through the neck.
        t=max(0.,min(1.,(z-hem)/.245))
        hem_wave=.0023*sin(2*a+idx)+.0017*sin(5*a+.3*idx)-.004*cos(a)
        fold=sin(4*a+idx+t*2.3)+.63*sin(7*a-t*4+.4*idx)+.52*cos(3*a+idx*.31)
        puff=(.0018+.0058*sin(pi*t))*fold
        tuck=idx==4 and a>pi
        if tuck:puff+=.004*sin(6*a)*sin(pi*t)
        # Let the fold fan out diagonally between the waist and side seam.
        offset=(.017*sin(2*a+1.3*idx)+.008*cos(3*a+idx*.63))*sin(pi*t)**2
        puff+=.004*cos(3.8*pi*t+a*(1 if idx%2 else -1)+idx*.61)*sin(pi*t)
        return (x*sw+puff*sin(a),y-puff*cos(a),z+(1-t)*hem_wave+offset)
    shadow=shade(rib,.58)
    trim=mix(shirt,thread,.31)
    b.lathe([(hem,.164,.107,0,.002,shadow),
             (hem+.001,.201,.136,0,.002,shadow),
             (hem+.004,.206,.142,0,.002,rib),
             (hem+.009,.207,.143,0,.002,rib),
             (hem+.011,.207,.143,0,.002,shade(shirt,.87)),
             (hem+.018,.206,.142,0,.002,shirt),
             (hem+.020,.206,.142,0,.002,trim),
             (hem+.022,.206,.142,0,.002,shirt),
             (hem+.025,.204,.14,0,.002,shade(shirt,.86)),
             (hem+.043,.207,.144,0,.001,shade(shirt,1.035)),
             (hem+.066,.197,.139,0,.002),
             (hem+.083,.199,.14,0,.003,shade(shirt,.936)),
             (hem+.095,.197,.139,0,.003,shade(shirt,1.034)),
             (1.134,.191,.137,0,.001),(1.185,.199,.143,0,0),
             (1.235,.215,.149,0,-.002),(1.286,.227,.147,0,.001),
             (1.323,.229,.14,0,.004),(1.351,.212,.126,0,.005),
             (1.372,.165,.106,0,.005),(1.387,.109,.093,0,.001),
             (1.389,.075,.068,0,-.005,shade(rib,.85))],shirt,24,cloth_fold,ink=.0023)
    def neckline(j,a,x,y,z):
        front=max(0.,cos(a))
        low=(.032 if idx in (1,4) else .024)
        notch=max(0.,1-abs(sin(a))*1.65)*front if idx in (2,5) else 0
        return x,y-.027*front-.008*notch,z-low*front**2-.019*notch
    b.lathe([(1.378,.125,.096,0,-.001,shadow),(1.382,.125,.097,0,-.001,rib),
             (1.386,.121,.096,0,-.001,shade(rib,1.13)),
             (1.390,.114,.092,0,-.001,mix(rib,thread,.62)),
             (1.393,.111,.091,0,-.001,rib),(1.398,.099,.087,0,-.001,rib),
             (1.403,.091,.082,0,-.001,shade(rib,1.26)),(1.405,.082,.075,0,-.001,rib),
             (1.4,.072,.066,0,-.002,shadow),(1.381,.069,.065,0,-.002,shadow)],
             rib,22,neckline,False)
    # Tiny woven tab. The thread follows the actual stitched hem.
    if idx in (0,1,3,5):
        sign=1 if idx in (0,5) else -1
        tab=[]
        for a,z in [(1.048,.012),(.871,.012),(.871,.036),(1.048,.036)]:
            tab.append(cloth_fold(8,sign*a,.212*sin(sign*a),.001-.148*cos(a),hem+z))
        b.patch(tab,shade(rib,.85),(sign,-1,0))
        for k in (0,1):
            t=.021+.006*k
            b.line([cloth_fold(8,sign*a,.213*sin(sign*a),.001-.15*cos(a),hem+t)
                    for a in (.91,.956,1.005)],(.0006,.0013,.0006),thread,3)
    # Turn a portion of the hem under on the left side of P4.
    if idx==4:
        b.orb((-.182,-.056,hem+.047),(.032,.031,.023),shirt,9,5)
        b.line([(-.176,-.056,hem+.048),(-.204,-.086,hem+.041),(-.218,-.081,hem+.014)],
               (.012,.021,.003),shade(shirt,.89))
    return b.finish()

def leg(body,s,label):
    x=s*.092
    thigh=Part(prefix+'Thigh'+label,(x,0,.91),body)
    hem=WARDROBE[idx][7]
    # Cut off the hidden thigh a few millimetres inside the opening. There
    # is no underlying upper leg waiting to punch through a cargo pocket.
    mark(thigh,'skin')
    def back_of_knee(j,a,x,y,z):
        heel=max(0.,-cos(a))
        # Higher at the back so the cuff clears a bent knee. Close the
        # underside with the inner thigh, following the same crease.
        pull=min(1.,max(0.,(z-.525)/(hem-.525)))
        offset=max(.021,.738-hem)*heel**2*pull
        return x,y-.029*heel*pull,z+offset
    thigh.lathe([(.434,.022,.025,x*1.33,-.012),(.457,.043,.044,x*1.33,-.017),
                 (.492,.054,.063,x*1.33,-.017),(.524,.061,.068,x*1.31,-.02),
                 ((.524+hem)*.5,.066,.073,x*1.30,-.017),
                 (hem-.019,.069,.075,x*1.29,-.014,shade(skin,.9)),
                 (hem+.008,.068,.073,x*1.26,-.012,shade(skin,.72)),
                 (hem+.031,.059,.067,x*1.22,-.01,shade(skin,.58))],
                 skin,14,back_of_knee,ink=.0016)
    mark(thigh,'panel')
    def fit(j,a,x,y,z):
        k=max(0.,min(1.,(.81-z)/.12))
        sag=.005*sin(3*a+.421*idx)+.006*sin(a)*s+.004*sin(5*a)
        wrinkle=.0036*sin(4*a+idx+z*6.1)*k
        heel=max(0.,-cos(a))
        u=max(0.,min(1.,(.805-z)/(.805-hem)))
        scoop=max(.021,.738-hem)*heel**2*u
        return (x+wrinkle*sin(a),y-wrinkle*cos(a)-.033*heel**2*k,z+k*sag+scoop)
    seam=mix(shorts,'261A30',.38)
    light=mix(shorts,'FFE2B1',.14)
    # A separate leg opening with its own inset, raised hem and topstitch.
    # The taper near the hip is entirely inside the fixed waistband.
    thigh.lathe([(hem+.013,.084,.087,x*1.25,-.01,shade(seam,.46)),
                 (hem,.093,.096,x*1.24,-.009,shade(seam,.53)),
                 (hem+.001,.101,.107,x*1.23,-.008,seam),
                 (hem+.005,.103,.108,x*1.23,-.008,shade(shorts,1.05)),
                 (hem+.018,.103,.108,x*1.23,-.008,shorts),
                 (hem+.020,.103,.108,x*1.23,-.008,light),
                 (hem+.023,.102,.107,x*1.23,-.008,shade(shorts,.83)),
                 (hem+.032,.101,.105,x*1.226,-.008),
                 (hem+.053,.1,.104,x*1.206,-.006),
                 (.737,.1,.092,x*1.166,.001),
                 (.775,.095,.08,x*1.126,.005),
                 (.808,.095,.077,x*1.077,.005),
                 (.849,.096,.083,x*1.029,.005,shade(shorts,.951)),
                 (.892,.09,.082,x,.002,shade(shorts,.91)),
                 (.921,.068,.063,x,.002,shade(shorts,.91)),
                 (.94,.038,.034,x,.002,shade(shorts,.64))],shorts,16,fit,ink=.0017)
    mark(thigh,'cap')
    thigh.line([(s*.214,.003,hem+.023),(s*.212,.001,hem+.052),
                (s*.208,.002,.738),(s*.196,.005,.775),(s*.187,.004,.817)],
               (.001,.0026,.0028,.002,.001),seam,4)
    if idx in (0,2,4):
        # Keep the flap inside the leg's sagittal envelope during flexion.
        base=max(.671,hem+.038)
        thigh.lathe([(base,.017,.052,.203*s,.01,seam),
                     (base+.007,.024,.064,.204*s,.01),
                     (.776,.021,.063,.195*s,.009)],shorts,8,ink=.0012)
        thigh.lathe([(.747,.029,.069,.198*s,.009,seam),
                     (.755,.03,.072,.198*s,.009,light),
                     (.784,.024,.067,.192*s,.009)],shorts,8)
        thigh.orb((.225*s,.009,.761),(.004,.008,.008),seam,6,4)
    else:
        # A pair of faint wear marks in the denim just above the hem.
        for k in (0,1):
            z=hem+.046+.013*k
            thigh.line([(.083*s,-.107,z+.002),(.115*s,-.112,z),
                        (.151*s,-.104,z-.005)],(.0004,.0016-.0006*k,.0004),shade(shorts,1.35),4)
    thigh.finish()
    x*=1.33
    tib=Part(prefix+'Shin'+label,(x,-.016,.475),thigh)
    # Round cap bridges the two segments when the lower leg folds behind.
    # Bare calves and low socks, with a warmer tint at the knee.
    def knee(j,a,x,y,z):
        # Rounded patella and the indentation below it. The joint still
        # overlaps the thigh at full flexion.
        facing=max(0.,cos(a))**3
        y-=facing*(.0045*max(0,1-abs(z-.465)/.068)-.002*max(0,1-abs(z-.418)/.03))
        return x,y,z
    tib.lathe([(.106,.033,.041,x,.02,shade(skin,.73)),
               (.173,.038,.046,x,.021),(.215,.039,.048,x+.002*s,.019),
               (.27,.045,.055,x+.004*s,.019),(.313,.059,.068,x+.006*s,.016),
               (.349,.064,.072,x+.005*s,.009),(.378,.06,.066,x+.004*s,.003),
               (.425,.052,.061,x,-.008,mix(skin,'A65039',.076)),
               (.449,.054,.063,x,-.012,mix(skin,'D47950',.054)),
               (.461,.055,.065,x,-.015,mix(skin,'CB7549',.052)),
               (.475,.055,.065,x,-.016,mix(skin,'CB7549',.036)),
               (.491,.052,.062,x,-.017),(.504,.047,.054,x,-.017),
               (.516,.038,.041,x,-.016),(.526,.025,.028,x,-.016),(.532,.012,.012,x,-.016)],
              skin,14,knee,ink=.0014)
    sock=WARDROBE[idx][4]
    tip=(.172,.205,.177,.189,.163,.222)[idx]
    tib.lathe([(.081,.047,.055,x,.018),(tip-.02,.046,.055,x,.021),
               (tip-.012,.048,.054,x,.02,shade(sock,.82)),(tip,.048,.056,x,.019)],sock)
    tib.lathe([(tip-.012,.0487,.0556,x,.02),(tip-.007,.049,.056,x,.02)],shade(sock,.87),12,caps=False)
    sole='D8BB94'; boot=WARDROBE[idx][2]; lace=WARDROBE[idx][3]
    # Worn canvas sneakers, raised toe and a darker contact layer.
    def toe(j,a,x,y,z):
        return x,y,z+.029*max(0,cos(a))**4+.005*max(0,-cos(a))**5
    tib.lathe([(0,.065,.139,x,-.056,'4F3D37'),(.009,.073,.149,x,-.057,'8A694F'),
               (.015,.075,.15,x,-.057,sole),(.035,.075,.15,x,-.057,'E1C9A5'),
               (.04,.071,.147,x,-.055,shade(boot,.61))],sole,16,toe)
    tib.lathe([(.033,.073,.146,x,-.055),(.064,.074,.146,x,-.056),
               (.089,.071,.13,x,-.043),(.112,.065,.092,x,-.015),(.138,.055,.059,x,.02,shade(boot,.67))],
              boot,16,lambda j,a,x,y,z:(x,y,z+(.029 if j==0 else -.004)*max(0,cos(a))**5),ink=.003)
    for k in (-1,1):
        tib.line([(x+.06*k,-.135,.075),(x+.072*k,-.075,.081),
                  (x+.064*k,.019,.095),(x+.037*k,.066,.103)],(.001,.004,.004,.001),shade(boot,.66),5)
        tib.line([(x+.025*k,-.135,.095),(x+.031*k,-.08,.116),(x+.038*k,-.018,.133)],(.008,.01,.006),shade(boot,.88))
    for j in range(3):
        z=.104+.009*j; y=-.126+.028*j
        tib.line([(x-.032,y,z-.006),(x,y-.006,z+.006),(x+.032,y,z-.006)],.0048,lace,5)
    for k in (-1,1):
        tib.line([(x,-.088,.122),(x+.022*k,-.075,.139),(x+.036*k,-.058,.123),
                  (x+.032*k,-.076,.111),(x,-.084,.121)],.0036,lace,4)
    for _ in range(4):
        a=rng.choice((-.64,.53,-.36,.22,1.33,2.3))+.06*rng.random()
        v=.047+.009*rng.random()+.028*max(0,cos(a))**4
        tib.line([(x+.076*sin(a),-.057-.151*cos(a),v),(x+.076*sin(a+.09),-.057-.151*cos(a+.09),v-.004)],
                 (.003,.001),mix(boot,'995A2B',.52),4)
    # Heel tab, double row of stitching and worn toe.
    for k in (-1,1):
        tib.line([(x+.071*k,-.077,.061),(x+.067*k,-.109,.077),
                  (x+.036*k,-.146,.087),(x,-.154,.09)],(.001,.0023,.002,.001),mix(boot,lace,.54),4)
        tib.line([(x+.055*k,.039,.059),(x+.05*k,.055,.072),
                  (x+.022*k,.077,.103),(x,.078,.114)],(.001,.003,.004,.001),mix(boot,lace,.52),4)
    tib.line([(x,.076,.107),(x,.077,.134),(x,.069,.155)],(.009,.014,.011),shade(boot,.73),6)
    # Raised tread follows the outsole. A central groove interrupts each rib.
    for j in range(7):
        y=-.151+j*.032
        width=(.036,.048,.05,.051,.05,.047,.037)[j]
        z=.005+.023*max(0,(-y-.056)/.137)**4
        for k in (-1,1):
            tib.line([(x+k*.006,y,z),(x+k*width*.63,y+.005,z),
                      (x+k*width,y+.011,z)],(.003,.005,.002), '302532',4)
    tib.finish()

def arm(body,s,label):
    a=Part(prefix+'Arm'+label,(s*.205,0,1.314),body)
    h=WARDROBE[idx][6]
    rolled=idx in (1,3,4)
    rib,thread=RIBBING[idx]
    # Follow the turned-back seam rather than modelling skin hidden in the
    # sleeve. The last skin ring sits inside the cotton liner on every side.
    end=.286-(h-1.09)*.36
    mark(a,'skin')
    a.lathe([(1.008,.02,.02,s*.305,.0),(1.035,.043,.042,s*.305,.001),
             (1.069,.048,.05,s*.299,.002),(1.096,.053,.055,s*.292,.002),
             (h-.024,.056,.058,s*(end+.009),.002,shade(skin,.95)),
             (h+.009,.056,.057,s*(end-.003),.002,shade(skin,.78)),
             (h+.038,.049,.051,s*(end-.012),.002,shade(skin,.65))],skin,12,ink=.0014)
    mark(a,'panel')
    def seam(j,angle,x,y,z):
        cuff=max(0.,min(1.,(1.35-z)/.118))
        wave=.0024*sin(angle*5+idx+15*(z-h))+.0017*sin(angle*3+s+idx)
        crease=(wave-.003*max(0.,cos(3*angle-8*(z-h)+idx))**6)*cuff
        return (x+sin(angle)*crease,y-cos(angle)*crease,
                z+cuff*(s*(x-s*end)*.244+.004*sin(angle*3+s+idx))
                -(1-cuff)*s*(x-.189*s)*.29)
    shade_cuff=mix(rib,shirt,.105)
    cotton=mix(shirt,thread,(.14,.31,.09,.27,.28,.74)[idx])
    top=mix(shirt,rib,(.04,.08,.47,.08,.17,.1)[idx])
    a.lathe([(h+.011,.064,.066,s*end,0,shade(rib,.51)),
             (h,.071,.073,s*end,0,shade(rib,.69)),
             (h+.003,.078,.083,s*end,0,shade_cuff),
             (h+.009,.081,.085,s*(end-.002),0,shade_cuff),
             (h+.012,.081,.085,s*(end-.002),0,mix(cotton,thread,.35)),
             (h+.016,.081,.085,s*(end-.003),0,cotton),
             (h+.025,.08,.084,s*(end-.006),0,cotton),
             (h+.029,.078,.082,s*(end-.008),0,shade(shirt,.82)),
             (h+.039,.075,.08,s*(end-.012),0,top),
             ((h+.039+1.281)*.5,.076,.081,s*(end*.5+.106),0,shade(top,1.036)),
             (1.281,.076,.086,s*.223,0),(1.312,.074,.085,s*.214,0),
             (1.338,.065,.075,s*.205,.001),(1.356,.052,.059,s*.196,.001),
             (1.365,.038,.038,s*.184,.002),(1.367,.024,.021,s*.177,.003)],top,16,seam,ink=.0012)
    mark(a,'cap')
    if rolled:
        a.lathe([(h+.022,.075,.080,s*(end-.005),0,shade(shirt,.69)),
                 (h+.028,.082,.088,s*(end-.007),0,cotton),
                 (h+.038,.082,.087,s*(end-.011),0,cotton),
                 (h+.043,.07,.076,s*(end-.013),0,shade(shirt,.78))],shirt,16,seam,caps=False)
    a.finish()
    f=Part(prefix+'Forearm'+label,(s*.304,-.001,1.045),a)
    f.lathe([(.787,.029,.033,s*.346,-.096),(.83,.033,.036,s*.343,-.083),
             (.88,.035,.039,s*.338,-.063),(.95,.047,.053,s*.33,-.03),
             (.987,.053,.055,s*.321,-.014),(1.023,.049,.049,s*.311,-.003),
             (1.045,.048,.049,s*.304,-.001),(1.069,.042,.041,s*.303,.0),
             (1.085,.029,.028,s*.304,.0),(1.093,.014,.013,s*.304,.0)],skin,12,ink=.0016)
    if s==(-1 if idx%2 else 1) and idx not in (0,4):
        for i,col in enumerate([accent,'F4CA80','39304B']):
            h=.823+.01*i
            f.lathe([(h,.04,.041,s*.344,-.088+.004*i),(h+.009,.04,.041,s*.343,-.085+.004*i)],col,10)
    # A runner keeps the palms relaxed. Each finger bends at its joints and
    # has a slightly different length. The thumb opposes the four fingers.
    def palm(j,a,x,y,z):
        return (x+s*(z-.81)*.023,y+.4*(z-.81),z)
    f.lathe([(.742,.021,.031,s*.351,-.093),(.756,.028,.044,s*.351,-.091),
             (.781,.032,.048,s*.349,-.088),(.799,.032,.043,s*.347,-.087),
             (.822,.031,.035,s*.344,-.086)],skin,12,palm)
    for j in range(4):
        t=(j-1.5)/1.5
        y=-.111+(j-1.5)*.021
        x=.351-abs(t)*.006
        width=(.012,.012,.011,.0095)[j]
        reach=(.072,.081,.076,.059)[j]
        curl=(.024,.029,.036,.041)[j]
        # The little finger curls in more than the index finger.
        joints=[(s*x,y,.775),(s*(x+.003),y-.009,.748),
                (s*(x+.004-curl*.18),y-.019+t*.006,.747-reach*.43),
                (s*(x-curl*.56),y-.022+t*.011,.747-reach*.74),
                (s*(x-curl*.95),y-.023+t*.014,.747-reach*.84),
                (s*(x-curl*1.03),y-.024+t*.014,.747-reach*.816)]
        f.line(joints,[width*.91,width*1.14,width*.94,width*.88,width*.71,width*.29],skin,7)
        # A small rounded nail follows each fingertip on its outer surface.
        base,tip=map(Vector,joints[3:5])
        direction=(tip-base).normalized()
        normal=Vector((-s*direction.z,0.,s*direction.x)).normalized()
        f.line([base+normal*(width*.71),base.lerp(tip,.56)+normal*(width*.77),
                tip+normal*(width*.59)],(.001,.0037,.001),mix(skin,'E6A383',.28),5)
    f.line([(s*.343,-.109,.794),(s*.331,-.131,.778),(s*.322,-.148,.765),
            (s*.317,-.159,.745),(s*.315,-.16,.733),(s*.315,-.16,.729)],
           (.018,.021,.017,.014,.011,.004),skin,8)
    f.finish()

def scalp(h):
    # Immobile hair roots stay on the head when the tips swing.
    def hairline(j,a,x,y,z):
        c=cos(a)
        if j<2:
            z += .103*c+.054*max(0,c)**.65+.008*cos(4*a+idx*.74)
            y -= .024*max(0,c)
            if c<0:
                y*=1+.34*c if j==0 else 1+.064*c
                x*=1+.17*c if j==0 else 1-.018*c
                z-=.041*c
        return x,y,z
    fade=mix(hair,skin,.44 if idx in (0,2,3,5) else .1)
    h.lathe([(1.603,.197,.204,0,.003,fade),(1.63,.211,.214,0,.001,mix(hair,fade,.47)),
             (1.795,.211,.22,0,-.006),(1.849,.179,.187,0,-.006),
             (1.898,.127,.136,0,0),(1.92,.044,.053,0,0)],hair,22,hairline)
    if idx in (1,4):
        for i in range(25):
            a=i*TAU/25
            h.line([(.181*sin(a),-.207*cos(a),1.731+.043*cos(a)),
                    (.197*sin(a),-.203*cos(a),1.789+.016*cos(a)),
                    (.177*sin(a),-.143*cos(a)+.002,1.857),
                    (.108*sin(a),.079-.078*cos(a),1.913),
                    (.053*sin(a),.133-.034*cos(a),1.916)],
                   (.012,.025,.03,.026,.012),shade(hair,rng.uniform(.75,1.48)),6)
            h.line([(.209*sin(a),-.229*cos(a),1.781+.013*cos(a)),
                    (.211*sin(a+.026),-.219*cos(a+.026),1.821+.014*cos(a)),
                    (.176*sin(a+.027),-.154*cos(a+.027),1.879),
                    (.11*sin(a),.05-.113*cos(a),1.939),
                    (.041*sin(a),.127-.047*cos(a),1.947)],
                   (.0005,.004,.0035,.003,.0005),shade(hair,rng.uniform(1.03,1.89)),4)
        # Small, individually tapered curls along the hairline.
        for sign in (-1,1):
            for t in range(3):
                x=.151+.012*t
                y=-.157+.014*t
                h.line([(sign*x,y,1.797),(sign*(x+.01),y-.003,1.751-.006*t),
                        (sign*(x-.004),y-.012,1.742-.006*t),(sign*(x-.011),y-.015,1.748-.006*t)],
                       (.004,.006,.003,.0003),shade(hair,1.3),4)
    if idx==1:
        # Narrow knotted cotton scarf.
        h.lathe([(1.754,.214,.228,0,-.012,shade(accent,.72)),
                 (1.767,.222,.24,0,-.012),(1.79,.224,.246,0,-.012),
                 (1.801,.208,.226,0,-.012)],accent,22,
                lambda j,a,x,y,z:(x,y,z+.009*sin(a*2+.4)+.016*cos(a)))
        h.orb((.192,-.119,1.804),(.043,.035,.036),accent,8,5)
        for level,colour in ((1.766,shade(accent,.72)),(1.789,mix(accent,'FFF0AA',.4))):
            edge=[]
            for step in range(23):
                a=(step/22-.5)*TAU
                edge.append((.224*sin(a),-.012-.244*cos(a),level+.009*sin(a*2+.4)+.016*cos(a)))
            h.line(edge,.0018,colour,3)
    for s in (-1,1):
        h.line([(.175*s,-.11,1.755),(.194*s,-.068,1.702),(.187*s,-.079,1.662)],
               (.024,.019,.002),hair,6)

def hairdo(head):
    loc=((0,0,1.796),(0,.119,1.89),(0,0,1.801),
         (0,0,1.793),(.04,.118,1.87),(0,0,1.825))[idx]
    h=Part(prefix+'Hair',loc,head)
    def stroke(points,r,col):
        # Broad, tapering curved locks, with a narrow highlight on a few tips.
        points=[Vector(p) for p in points]
        c=shade(col,rng.uniform(.92,1.16))
        # Bias the curve toward the tip for an organic edge, even on a tiny screen.
        points[1]=points[0]*.12+points[1]*.72+points[2]*.16
        points[3]=points[2]*.16+points[3]*.68+points[4]*.16
        points[2]=points[1]*.23+points[2]*.54+points[3]*.23
        h.line(points,(r*.37,r*.894,r,r*.684,.001),[shade(c,.87),c,shade(c,1.14),shade(c,1.16),c],7)
        if rng.random()<.76:
            path=[]
            for j in range(1,5):
                d=(points[j]-Vector((0,0,1.756))).normalized()
                axis=(points[min(j+1,4)]-points[j-1]).normalized()
                n=(d-axis*d.dot(axis)).normalized()
                path.append(points[j]+r*(0,.91,1.,.602,.006)[j]*n)
            h.line(path,(.0004,.0024,.0017,.0001),mix(c,'D19061',.22),4)
    def twist(points,widths,base,tip=None,turns=1.8,bead=False):
        """Two counterposed ridges follow the lock. The lay rotates around
        a transported frame so the parting follows bends without a hard seam."""
        path=list(map(Vector,points))
        phase=rng.uniform(0,TAU)
        count=19 if len(points)>6 else 14
        n=8
        rings=[]
        loose=[]
        secondary=[]
        u=None
        def spline(t):
            q=max(0.,min(1.,t))*(len(path)-1)
            j=min(len(path)-2,int(q))
            p,a,b,c=path[max(j-1,0)],path[j],path[j+1],path[min(j+2,len(path)-1)]
            k=q-j
            point=a+.5*k*((b-p)+k*((2*p-5*a+4*b-c)+k*(3*(a-b)-p+c)))
            return point,widths[j]*(1-k)+widths[j+1]*k
        for j in range(count):
            t=j/(count-1)
            center,r=spline(t)
            axis=(spline(t+.01)[0]-spline(t-.01)[0]).normalized()
            u=axis.orthogonal().normalized() if u is None else (u-axis*axis.dot(u)).normalized()
            v=axis.cross(u)
            phi=t*TAU*turns+phase
            ring=[]
            bead_area=bead and .765<t<.91
            tone=mix(base,tip,max(0.,t-.63)/.37) if tip else base
            for k in range(n):
                a=TAU*k/n
                light=cos(2*(a-phi))
                reach=(1.16 if bead_area else (1+light*.216+.043*cos(7*a+phi)))
                vertex=center+(cos(a)*u+sin(a)*v)*r*reach
                col=shade(accent,1.09 if j%2 else .77) if bead_area else shade(tone,1.19+.57*light)
                ring.append(h.point(vertex,col))
            rings.append(ring)
            loose.append(center+(u*cos(phi)+v*sin(phi))*r*1.25)
            secondary.append(center-(u*cos(phi+.34)+v*sin(phi+.34))*r*(1.18+.13*sin(22*t)))
        h.shell(rings)
        strand=loose[:int(count*.74)] if bead else loose
        h.line(strand,[.0018*(sin(pi*k/(len(strand)-1))+.05) for k in range(len(strand))],
               mix(base,'A97854',.33),3)
        strand=secondary[:int(count*.74)] if bead else secondary
        h.line(strand,[.0023*(sin(pi*k/(len(strand)-1))+.05) for k in range(len(strand))],
               shade(base,1.8),3)
    def puff(center,radii,count,variation=.1):
        """A padded, irregular foundation carrying short, individually curled tips."""
        center=Vector(center)
        loose=Random(51+idx)
        def shell(d):
            a,b,c=d
            clump=(.38*sin(9*a+7*b-3*c)+.28*sin(12*b+5*c+8*a)
                   +.26*cos(13*c-4*a+4*b)+.29*cos(10*a-13*c+7*b))
            fine=.019*cos(29*b+11*c-3*a)+.021*sin(27*a-14*b+36*c)
            p=Vector([radii[i]*(1.+variation*clump+fine)*d[i] for i in range(3)])
            if idx==3:
                p.x-=.033*max(0.,d.z)
                p.z+=.027*(max(0.,d.z)-d.x*.35)
                if p.z<-.03:
                    p.x*=.94
                    p.y*=.94
            if idx==1:
                p.x-=.025*c
                p.z+=.016*sin(5.*b+2.*c)*sin(4.*a)
            return center+p
        def shadecurl(d,rnd):
            dye='CC7442' if idx==5 else '895434'
            dye_factor=(.12+.54*max(0.,d.z)**.55 if idx==5 else .042)
            return shade(mix(hair,dye,dye_factor),rnd.uniform(.64,1.37))
        rings=[]
        for j in range(24):
            lat=(j/23-.5)*pi*.981
            row=[]
            for i in range(51):
                a=i*TAU/51
                d=Vector((sin(a)*cos(lat),-cos(a)*cos(lat),sin(lat)))
                row.append(h.point(shell(d),shadecurl(d,loose)))
            rings.append(row)
        h.shell(rings)
        for i in range(count):
            a=(i+loose.uniform(-.22,.22))*TAU/1.61803398875
            z=loose.uniform(-.15,.998) if idx==5 else (i+loose.uniform(.08,.94))*1.88/count-.88
            if idx==3 and z<-.38:continue
            r=sqrt(1-z*z)
            d=Vector((cos(a)*r,sin(a)*r,z))
            p=shell(d)
            tangent=d.orthogonal().normalized()
            bitangent=d.cross(tangent)
            angle=loose.uniform(-pi,pi)
            scale=(.83 if idx==5 else 1.)*loose.uniform(.68,1.16)
            amplitude=loose.uniform(.011,.020)*scale
            wind=loose.uniform(.003,.018)
            height=loose.uniform(.014,.033)*scale
            coil=loose.uniform(1.04,1.76)*TAU
            tint=shadecurl(d,loose)
            widths=[.009,.011,.013,.012,.009,.008,.006,.003,.0004]
            path=[]
            for j in range(9):
                t=j/8
                theta=coil*t+angle
                drift=d*(-.012+height*(1.19*sin(t*2.27)+.11*t))+.004*tangent*t
                sweep=tangent*(amplitude*cos(theta)+wind*t)+bitangent*(amplitude*sin(theta))
                path.append(p+drift+sweep)
            h.line(path,[v*scale for v in widths],
                   [shade(tint,.67+.62*sin(j*.31)) for j in range(9)],3)
            if i%5==0 or HERO:
                # Loose filaments extend beyond the silhouette. Only the density
                # changes for the close-up illustration, never the main shape.
                h.line([v+d*(sin(j*.41)*.013) for j,v in enumerate(path[1:])],
                       (.0015,.002,.002,.002,.0017,.0014,.001,.00025),shade(tint,1.19),3)
            if HERO:
                for strand in (1,2):
                    curls=[]
                    for j in range(13):
                        t=j/12
                        phi=theta+strand*3.14+2.1*TAU*t
                        curls.append(p+(d*sin(pi*.81*t))*(height+.015+strand*.003)
                                      +tangent*(amplitude*.71*cos(phi)+wind*t)
                                      +bitangent*(amplitude*.75*sin(phi)))
                    h.line(curls,[.0011*(1-.91*(k/12)**3) for k in range(13)],shade(tint,1+.18*strand),3)
    if idx==0:
        # Short backward twists, closer at the temples and free at the top.
        h.orb((.0,.009,1.852),(.21,.208,.105),hair,18,9)
        for i in range(18):
            a=i*TAU/18
            sn,cs=sin(a),cos(a)
            twist([(.16*sn,-.171*cs,1.796),(.199*sn,-.188*cs+.019,1.829),
                  (.193*sn-.022,-.187*cs+.031,1.877),
                  (.176*sn-.037,-.163*cs+.059,1.912),
                  (.148*sn-.064,-.158*cs+.109,1.896+.025*cs)],
                  (.024,.037,.036,.025,.007),shade(hair,rng.uniform(.91,1.4)),turns=1.24)
        for i in range(12):
            x=(i-5.5)*.029
            k=rng.uniform(.74,1.16)
            high=1.998-.073*(x/.181)**2+.026*sin(i*2)
            twist([(x*.81,-.144,1.842),(x*.97,-.144,high-.082),
                  (x-.021,-.09,high-.022),(x-.047,.016,high),
                  (x-.079,.099,high-.018),(x-.094,.155,high-.065)],
                  (.021,.034*k,.032*k,.036*k,.023,.006),shade(hair,rng.uniform(.93,1.55)),turns=1.66)
    if idx==3:
        puff((-.004,-.005,1.843),(.242,.235,.14),420,.136)
        for x,tip in [(-.118,1.742),(-.071,1.755),(.083,1.743)]:
            h.line([(x+.029,-.16,1.831),(x+.031,-.204,1.809),(x,-.236,1.783),
                    (x-.016,-.232,tip+.018),(x,-.224,tip),(x+.019,-.21,tip+.021)],
                   (.008,.017,.016,.013,.006,.0003),shade(hair,.95),5)
    if idx==5:
        puff((0,-.004,1.824),(.202,.206,.113),217,.083)
        for side in (-1,1):
            for j in range(2):
                h.line([(.18*side,-.106,1.706-j*.017),(.207*side,-.046,1.731-j*.017),
                        (.209*side,.023,1.717-j*.017)],(.001,.004,.001),shade(skin,.9))
    if idx==2:
        for layer,(count,dist,height) in enumerate([(14,.143,1.874),(8,.065,1.907)]):
            for i in range(count):
                a=TAU*(i+rng.uniform(-.16,.16))/count+.27*layer
                r=dist
                tip=height-.09-.057*cos(a*4)-.037*sin(7*a)-.045*sin(a)
                c=shade(hair,rng.uniform(.93,1.31))
                tan=cos(a)*rng.uniform(.015,.058)
                twist([(r*sin(a),-r*cos(a),height-.069),
                        (r*sin(a)+.023,-r*cos(a),height+.01),
                        ((r+.047)*sin(a)+.043,-(r+.047)*cos(a),height+.03),
                        ((r+.093)*sin(a)+.047,-(r+.095)*cos(a),height-.013),
                        ((r+.11)*sin(a)+.05,-(r+.108)*cos(a),tip+.025),
                        ((r+.108)*sin(a)+.046+tan,-(r+.102)*cos(a),tip-.008)],
                        (.024,.034,.034,.027,.019,.009),c,'D38853' if i%3==1 else None,turns=1.4)
        for s in (-1,1):
            h.line([(.181*s,-.12,1.746),(.205*s,-.062,1.754),(.209*s,.007,1.729)],(.002,.005,.002),shade(skin,.8))
    if idx==1:
        h.orb((0,.12,1.927),(.077,.062,.045),'E79D45')
        puff((-.038,.204,1.985),(.18,.163,.137),265,.145)
        for s in (-1,1):
            stroke([(.136*s,-.142,1.838),(.17*s,-.15,1.797),(.191*s,-.15,1.702),
                    (.203*s,-.151,1.635),(.219*s,-.139,1.602)],.016,hair)
            h.line([(.188*s,-.148,1.714),(.204*s,-.152,1.664),(.213*s,-.139,1.627),
                    (.219*s,-.139,1.604),(.235*s,-.138,1.599),(.241*s,-.133,1.608),
                    (.237*s,-.131,1.616)],(.011,.012,.009,.006,.004,.003,.0005),shade(hair,1.29),6)
            stroke([(.193,-.121,1.803),(.227,-.126,1.817),(.237+s*.013,-.114,1.84+s*.019),
                    (.258,-.082,1.844+s*.029),(.293,-.054,1.835+s*.044)],.023,accent)
    if idx==4:
        h.orb((0,.157,1.919),(.092,.067,.052),hair)
        for side in (-1,1):
            h.line([(.126*side,-.169,1.779),(.161*side,-.167,1.714),(.174*side,-.153,1.616),
                    (.171*side,-.15,1.578),(.163*side,-.142,1.559),(.155*side,-.14,1.534)],
                   (.022,.019,.014,.017,.018,.009),[hair,hair,hair,accent,accent,hair])
            twist([(.126*side,-.144,1.81),(.183*side,-.126,1.765),
                   (.208*side,-.108,1.694),(.219*side,-.121,1.623),
                   (.214*side,-.141,1.56),(.226*side,-.148,1.511),
                   (.219*side,-.146,1.487)],
                  (.014,.016,.014,.014,.013,.012,.003),shade(hair,1.41),turns=1.67,bead=True)
        # Strongly asymmetric sweep, leaving room for the shoulder and torso.
        for i in range(13):
            a=TAU*i/13
            x=.121*sin(a)
            y=.081*cos(a)
            end=1.27+rng.random()*.22
            c=shade(hair,rng.uniform(.93,1.38))
            bead=accent if i in (3,7,8) else c
            twist([(0,.175,1.916),(.055+x*.64,.212+y*.22,1.993+.031*sin(2*a)),
                    (.096+x*.88,.314+y*.31,1.897),(.094+x,.354+y,1.756),
                    (x+.016,.338+y,1.579),(.063+x,.3+y,end+.124),(.11+x,.289+y,end+.049),
                    (.123+x,.282+y,end+.018),(.154+x,.265+y,end)],
                   (.023,.03,.034,.032,.026,.024,.022,.019,.005),c,turns=2.29,bead=bead==accent)
            h.line([(.094+x,.31+y,1.889),(.088+x*1.13,.364+y*1.18,1.756),
                    (.019+x*1.2,.335+y*1.18,1.579),(.048+x*1.23,.3+y*1.17,end+.118),
                    (.1+x,.29+y,end+.066)],(.002,.006,.004,.004,.0007),shade(c,1.45),5)
    return h.finish()

def lips(h):
    """One curved ribbon per colour, rather than a flat texture pasted on a face."""
    shapes={}
    def curve(mode,u,strip,edge):
        smirk=(.013,.019,.014,-.002,.011,.016)[idx]
        excited=(idx in (1,5))
        if mode=='Smile':
            width=.064
            rise=.02
            top=1.542
            opening=.043
            teeth=.014
        elif mode=='Focus':
            width=.041
            rise=-.003
            top=1.526
            opening=.009
            teeth=.0
        else:
            width=.046
            rise=smirk
            top=1.530 if excited else 1.524
            opening=.019 if excited else .008
            teeth=.007 if excited else .0002
        t=1.0-abs(u)**1.8
        crest=top+rise*u*u-.002+.0025*u*(1 if idx%2 else -1)
        x=u*width
        depth=opening*t+.001
        # Four coloured bands. The bottom lip catches some warm light.
        ys=(0.,.003*t,(.003+teeth)*t,depth,depth+.004*t)
        z=crest-ys[strip+edge]
        y=-.212+.013*u*u*(width/.062)**2+max(0,1.52-z)*.335
        return Vector((x,y,z))
    for stripe,col in enumerate(('371422','FFF1D7','491B22',mix(skin,'E88072',.27))):
        ring=[]
        for i in range(13):
            u=i/6.-1.
            pair=[]
            for edge in [0,1]:
                vert=h.point(curve('Idle',u,stripe,edge),col)
                pair.append(vert)
                shapes[vert]={key:curve(key,u,stripe,edge)-h.org for key in ['Smile','Focus']}
            ring.append(pair)
        for a,b in zip(ring,ring[1:]):
            h.f.append((a[1],b[1],b[0],a[0]))
    return shapes

def expressions(h,faces,mouth):
    """Three independent, named blend shapes, attached to the original head mesh."""
    h.obj.shape_key_add(name='Basis',from_mix=False)
    for name in ('Smile','Blink','Focus'):
        key=h.obj.shape_key_add(name=name,from_mix=False)
        key.value=0.0
        if name!='Blink':
            for k,pairs in mouth.items():
                key.data[k].co=pairs[name]
        for feature,indices in faces:
            for k in indices:
                v=h.v[k]+h.org
                q=abs(v.x)
                if name=='Blink':
                    if feature in ('iris','white'):
                        v.y+=.041
                        v.z=1.622+.025*(v.z-1.63)
                    elif feature=='lid':
                        v.z=1.619+.009*((q-.075)/.06)**2+(v.z-1.64)*.17
                        v.y-=.002
                    elif feature=='brow':
                        v.z-=.005
                if name=='Smile':
                    if feature=='brow':
                        v.z+=.024-(q/.15)*.014
                    elif feature=='lid':
                        v.z+=.003
                    elif feature=='iris':
                        v.z+=.002
                if name=='Focus':
                    if feature=='iris':
                        v.z-=.008
                        v.x*=.951
                    if feature=='white':
                        v.z=1.627+.9*(v.z-1.63)
                    if feature=='brow':
                        v.z+=.027*(q-.142)/.124
                    if feature=='lid':
                        v.z-=.009*(.15-q)/.125
                key.data[k].co=v-h.org

def head(body):
    features=[]
    h=Part(prefix+'Head',(0,-.013,1.448),body)
    def face(j,a,x,y,z):
        # Flatten the front slightly to give a broad brow and a short chin.
        c=max(0,cos(a))
        y-=.195*((1.-c)-(1.-c)**1.34)
        if idx in (1,4) and j<3: x*=.955
        return x,y,z
    h.lathe([(1.442,.048,.061,0,-.094,shade(skin,.78)),(1.47,.106,.129,0,-.055),
             (1.52,.159,.172,0,-.032),(1.594,.194,.201,0,-.009),
             (1.673,.202,.207,0,-.003),(1.773,.193,.193,0,-.003,shade(skin,.92)),
             (1.839,.156,.144,0,0),(1.883,.077,.068,0,0)],skin,24,face,ink=.0035)

    for s in (-1,1):
        h.orb((s*.189,-.005,1.613),(.042,.039,.063),skin,9,5,-s*.22)
        h.orb((s*.203,-.034,1.613),(.018,.016,.035),mix(skin,'560F10',.37),7,4)
        if idx in (1,4):
            h.orb((s*.207,-.027,1.569),(.012,.011,.012),accent,6,4)
        # The eyes follow the cheeks to avoid floating pupils when seen in profile.
        girl=idx in (1,4)
        def eye(x,y,z,r,col,n=9,m=5):
            a=len(h.v)
            h.orb((s*x,y,z),r,col,n,m)
            for k in range(a,len(h.v)):
                xx=abs(h.v[k].x)
                h.v[k].y+=.2*(1-sqrt(max(0,1-(xx/.201)**2)))**1.34
        first=len(h.v)
        eye(.077,-.204,1.63,(.051,.013,.041 if girl else .034),'FFF7E9',12,6)
        features.append(("white",range(first,len(h.v))))
        first=len(h.v)
        eye(.072,-.214,1.629,(.026,.008,.032 if girl else .029),'462221' if idx!=4 else '4C3327',11,6)
        eye(.071,-.219,1.631,(.018,.006,.025),'160F1A',10,5)
        eye(.07-s*.007,-.225,1.643,(.006,.002,.007),'FFF9F0',6,4)
        features.append(('iris',range(first,len(h.v))))
        first=len(h.v)
        h.line([(s*.027,-.208,1.637),(s*.05,-.211,1.66),
                (s*.093,-.205,1.669 if girl else 1.663),(s*.128,-.185,1.648),(s*.136,-.174,1.635)],
               (.0015,.005,.006,.006,.002),'22111B')
        if girl:
            h.line([(s*.107,-.201,1.663),(s*.128,-.194,1.656),(s*.145,-.178,1.666)],
                   (.005,.006,.001),hair)
        features.append(("lid",range(first,len(h.v))))
        first=len(h.v)
        off=.011 if (s==1 and idx in (1,3,5)) else 0
        h.line([(s*.027,-.214,1.691+off),(s*.07,-.209,1.706+off),
                (s*.11,-.194,1.713+off),(s*.146,-.163,1.698+off)],
               (.004,.008,.008,.001) if girl else (.006,.012,.012,.002),hair,6)
        features.append(("brow",range(first,len(h.v))))
    h.orb((0,-.207,1.576),(.028,.018,.021),shade(skin,1.07),9,5)
    for i in (-1,1):
        h.orb((i*.018,-.218,1.569),(.008,.004,.005),shade(skin,.73),6,3)
    if idx in (1,2,5):
        for side in (-1.,1.):
            for x,z in [(.093,1.579),(.116,1.588),(.105,1.565),(.128,1.577)]:
                y=-.209+.198*(1-sqrt(max(0,1-(x/.191)**2)))**1.34
                h.orb((x*side,y,z),(.0031,.003,.0031),shade(skin,.61),5,3)
    mouth=lips(h)
    h.roots=len(h.v)
    scalp(h)
    h.finish()
    expressions(h,features,mouth)
    # Keep the neck pivot fixed while narrowing the head and scaling all moving hair with it.
    face_scale=(.886,.91,.867,.88,.90,.863)[idx]
    h.obj.scale=(face_scale,face_scale+.01,face_scale+.027)
    hairdo(h)
    return h

def player(i):
    global idx, skin, shirt, shorts, accent, hair, root, prefix, rng, collection
    idx=i; prefix=f'P{i}_'
    collection=bpy.data.collections.new(f'P{i}')
    scene.collection.children.link(collection)
    skin=['985139','643728','A85C3C','87422E','5B3128','B56949'][i]
    hair=['161218','201518','231715','221417','191315','24181A'][i]
    shirt,shorts=WARDROBE[i][:2]
    accent=('E6AE53','FFBE31','E3AA61','F0CF92','F2AC48','FADB99')[i]
    rng=Random(28+i)
    root=Part('P'+str(i),(0,0,0)).finish()
    body=torso(root)
    for s,label in ((1,'L'),(-1,'R')):
        leg(body,s,label)
        arm(body,s,label)
    head(body)
    root.obj.location.x=(i-2.5)*1.14


def check_fit(ids,posed=False):
    """Read triangles after construction. Hidden lining and inside joins
    overlap deliberately. Test exposed panels and the clearance at the waist."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Euler, Matrix
    def part(key,lo=0,hi=None,wall=False):
        data=bpy.data.objects[key].data
        data.calc_loop_triangles()
        hi=hi if hi is not None else len(data.vertices)
        coords=[v.co.copy() for v in data.vertices[lo:hi]]
        faces=[]
        # Both cuff profiles start at the inner facing, then the lip,
        # followed by the exterior from ring 2 onwards. The second half
        # contains the same profile with its normals reversed for the ink.
        for tri in data.loop_triangles:
            verts=[v-lo for v in tri.vertices]
            if min(verts)<0 or max(verts)>=hi-lo:continue
            if wall and any(i%((hi-lo)//2)<32 for i in verts):continue
            faces.append(tuple(verts))
        return coords,faces
    def tree(mesh,mat=None):
        pts,faces=mesh
        if mat is not None:pts=[mat@p for p in pts]
        return BVHTree.FromPolygons(pts,faces,all_triangles=True)
    def affine(key,x,y=0,z=0):
        q=Euler(tuple(a*pi/180 for a in (x,y,z)))
        return Matrix.Translation(bpy.data.objects[key].location)@q.to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for i in ids:
        key=f'P{i}_'
        torso=key+'Body'
        top=tree(part(torso,cuts[(torso,'top')]))
        for side,s in (('L',1),('R',-1)):
            leg=key+'Thigh'+side
            thigh=part(leg)
            poses=[bpy.data.objects[leg].matrix_local] if posed else [
                affine(leg,x,-4*s,z) for x in (-96,-86,-65,-40,-20,0,35) for z in (-16,0,16)]
            for transform in poses:
                assert not top.overlap(tree(thigh,transform)),(leg,'shorts crossing T-shirt')
            for segment,lower,angles in (('Thigh','Shin',range(0,141,5)),
                                         ('Arm','Forearm',range(-95,1,5))):
                a=key+segment+side
                b=key+lower+side
                start=cuts[(a,'panel')]
                end=cuts[(a,'cap')]
                skin_surface=tree(part(a,cuts[(a,'skin')],start))
                exterior=tree(part(a,start,end,True))
                assert not skin_surface.overlap(exterior),(a,'skin outside clothing')
                cuff=tree(part(a,start))
                limb=part(b)
                if posed:
                    assert not cuff.overlap(tree(limb,bpy.data.objects[b].matrix_local)),(b,'cuff')
                else:
                    for x in angles:
                        assert not cuff.overlap(tree(limb,affine(b,x))),(b,'cuff',x)
    print('Clothing clearance OK:',list(ids),'posed' if posed else 'joint sweep')

def export():
    output=BASE/'public/models/players.glb'
    output.parent.mkdir(parents=True, exist_ok=True)
    (BASE/'art').mkdir(exist_ok=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='VERTEX'
                space.shading.show_backface_culling=True
                space.overlay.show_overlays=False
                space.region_3d.view_location=(0,0,1)
                space.region_3d.view_rotation=Vector((0,1,-.14)).to_track_quat('-Z','Y')
                space.region_3d.view_distance=5.6
                space.region_3d.view_perspective='ORTHO'
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
        export_vertex_color='ACTIVE',export_texcoords=False,export_animations=False,
        export_morph=True,export_morph_normal=False,export_try_sparse_sk=False,
        export_lights=False,export_cameras=False,export_normals=True)
    studio_shader()
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'art/players.blend'),compress=True)
    buf=output.read_bytes()
    desc=json.loads(buf[20:20+struct.unpack_from('<I',buf,12)[0]])
    prim=[p for m in desc['meshes'] for p in m['primitives']]
    assert len(prim)==66 and all('COLOR_0' in p['attributes'] for p in prim)
    nodes={node['name']:node for node in desc['nodes']}
    assert all('rotation' not in n for n in nodes.values())
    assert len(nodes)==72 and len(desc['materials'])==1
    for i in range(6):
        joints=['Body','Head','Hair','ThighL','ShinL','ArmL','ForearmL','ThighR','ShinR','ArmR','ForearmR']
        assert f'P{i}' in nodes
        mesh=desc['meshes'][nodes[f'P{i}_Head']['mesh']]
        assert mesh['extras']['targetNames']==['Smile','Blink','Focus']
        assert len(mesh['primitives'][0]['targets'])==3
        assert not any(mesh.get('weights',[]))
        assert f'P{i}_Hair' in [desc['nodes'][n]['name'] for n in nodes[f'P{i}_Head']['children']]
        assert all(f'P{i}_{part}' in nodes for part in joints)
        for side in 'LR':
            # Terrain height when the character is in the rest pose.
            names=[f'P{i}_Body',f'P{i}_Thigh{side}',f'P{i}_Shin{side}']
            foot=desc['meshes'][nodes[names[-1]]['mesh']]['primitives'][0]
            floor=desc['accessors'][foot['attributes']['POSITION']]['min'][1]
            assert abs(sum(nodes[k]['translation'][1] for k in names)+floor)<.0001
    print('GLB',len(buf),'bytes  |  segments',len(prim),'  |  triangles',sum(desc['accessors'][p['indices']]['count']//3 for p in prim))

def studio_shader():
    # Cycles needs explicit back-face handling for the fine ink silhouettes.
    tree=cloth.node_tree
    # Micro-relief confined to fibres in Blender. The in-game shader uses
    # the detailed geometric tips and colour variation at the vertices.
    fibres=tree.nodes.new('ShaderNodeAttribute')
    fibres.attribute_name='Fibre'
    fibres.location=(-1360,610)
    noise=tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=143.
    noise.inputs['Detail'].default_value=3.
    noise.inputs['Roughness'].default_value=.73
    noise.location=(-1060,720)
    texcoord=tree.nodes.new('ShaderNodeTexCoord')
    texcoord.location=(-1360,310)
    tree.links.new(texcoord.outputs['Object'],noise.inputs['Vector'])
    bump=tree.nodes.new('ShaderNodeBump')
    bump.location=(-530,140)
    bump.inputs['Distance'].default_value=.008
    tree.links.new(fibres.outputs['Fac'],bump.inputs['Strength'])
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    geom=tree.nodes.new('ShaderNodeNewGeometry')
    back=tree.nodes.new('ShaderNodeBsdfTransparent')
    mix_shader=tree.nodes.new('ShaderNodeMixShader')
    output=tree.nodes.get('Material Output')
    geom.location=(180,450)
    back.location=(120,-340)
    mix_shader.location=(530,40)
    output.location=(820,40)
    # Ink should only affect primary rays. Otherwise the outer hull obscures lights.
    path=tree.nodes.new('ShaderNodeLightPath')
    flags=tree.nodes.new('ShaderNodeAttribute')
    flags.attribute_name='Ink'
    sub=tree.nodes.new('ShaderNodeMath'); sub.operation='SUBTRACT'
    either=tree.nodes.new('ShaderNodeMath'); either.operation='MAXIMUM'
    path.location=(-480,700)
    flags.location=(-680,970)
    sub.location=(-50,810)
    either.location=(260,730)
    tree.links.new(flags.outputs['Fac'],sub.inputs[0])
    tree.links.new(path.outputs['Is Camera Ray'],sub.inputs[1])
    tree.links.new(sub.outputs[0],either.inputs[0])
    tree.links.new(geom.outputs['Backfacing'],either.inputs[1])
    tree.links.new(either.outputs[0],mix_shader.inputs[0])
    tree.links.new(shader.outputs[0],mix_shader.inputs[1])
    tree.links.new(back.outputs[0],mix_shader.inputs[2])
    tree.links.new(mix_shader.outputs[0],output.inputs[0])

def photo(i,running):
    """Pose the presentation sheet only. The exported rig remains at rest."""
    def rotate(obj,x=0,y=0,z=0):
        obj.rotation_euler=[v*pi/180 for v in (x,y,z)]
    def joint(name,*degrees):
        rotate(bpy.data.objects[f'P{i}_'+name],*degrees)
    root=bpy.data.objects[f'P{i}']
    keys=bpy.data.objects[f'P{i}_Head'].data.shape_keys.key_blocks
    if running:
        yaw=(72,87,51,-69,-84,-48)[i]
        lead=('R','L','R','L','R','L')[i]
        side=1 if lead=='L' else -1
        pitch=(19,25,10,24,16,14)[i]
        joint('Body',pitch,-side*4,side*8)
        joint('Head',-pitch*.59,side*3,-side*9-yaw*.13)
        joint('Hair',8.,2*side,-side*3)
        for label,s in [('L',1),('R',-1)]:
            front=lead==label
            if front:
                leg,shin,arm,elbow=[(-72,39,26,-71),(-85,55,38,-54),(-63,18,14,-75),
                                     (-82,59,23,-57),(-75,42,33,-60),(-40,32,27,-71)][i]
            else:
                leg,shin,arm,elbow=[(2,72,-57,-70),(9,74,-68,-70),(6,39,-37,-72),
                                    (11,71,-55,-85),(22,54,-68,-60),(1,87,-38,-73)][i]
            joint('Thigh'+label,leg,-s*4,-side*8)
            joint('Shin'+label,shin)
            joint('Arm'+label,arm,-s*11,-s*7 if not front else s*4)
            joint('Forearm'+label,elbow,0,-s*10)
        lift=(.028,.067,.016,.055,.025,.004)[i]
        mood,closed,attentive=(0.,0.,1.)
    else:
        yaw=(16,-12,25,-18,9,-22)[i]
        bend=(5,-4,3,8,-4,3)[i]
        joint('Body',bend,(4,7,-6,4,-6,-4)[i],(-7,7,-5,4,5,-3)[i])
        joint('Head',-bend*.6,(2,-8,-6,2,3,-3)[i],-yaw*.61)
        joint('Hair',4.,3,3)
        # Opposite shifts of weight and different arm gestures, including celebrations.
        limbs=[((-19,14,14,-38),(-6,11,-29,-61)),
               ((-18,34,-3,-12),(-5,7,2,-9)),
               ((-1,10,18,-42),(-27,20,8,-21)),
               ((-36,26,-10,-31),(4,21,-31,-73)),
               ((-3,12,17,-64),(-22,35,5,-12)),
               ((-19,24,-21,-47),(-5,11,20,-69))][i]
        spreads=((11,10),(136,124),(19,14),(20,15),(17,153),(6,24))
        for j,(label,s) in enumerate([('L',1),('R',-1)]):
            leg,shin,arm,elbow=limbs[j]
            joint('Thigh'+label,leg,-s*(4+j),s*5)
            joint('Shin'+label,shin)
            joint('Arm'+label,arm,-s*spreads[i][j],s*3)
            joint('Forearm'+label,elbow,0,-s*12)
        lift=0
        mood,closed,attentive=[(.36,0,0),(1,0,0),(.2,0,0),(0,0,.82),(.84,0,0),(.58,0,0)][i]
    for key,value in zip(['Smile','Blink','Focus'],(mood,closed,attentive)):
        keys[key].value=value
    rotate(root,0,0,yaw)
    root.location=((i-2.5)*(1.775 if running else 1.17),0,0)
    bpy.context.view_layer.update()
    feet=[bpy.data.objects[f'P{i}_Shin{side}'] for side in 'LR']
    floor=min((ob.matrix_world@vert.co).z for ob in feet for vert in ob.data.vertices)
    root.location.z+=lift-floor

def preview(path,sprint=None):
    # This studio setup is used only for inspection, after saving both assets.
    world=bpy.data.worlds.new('Studio')
    scene.world=world
    world.color=(.42,.39,.35)
    def area(location,color,energy,size):
        light=bpy.data.lights.new('Softbox',type='AREA')
        light.energy=energy; light.color=color; light.shape='DISK'; light.size=size
        o=bpy.data.objects.new('Softbox',light)
        scene.collection.objects.link(o)
        o.location=location
        o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    area((-3,-4,5),(1.,.91,.82),450,4.)
    area((4,-2,2.5),(.65,.78,1),210,3.)
    area((0,2,4),(1,.88,.58),620,3.)
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor=bpy.data.materials.new('Ground'); floor.diffuse_color=(.121,.212,.24,1)
    floor.use_nodes=True
    floor.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.083,.138,.156,1)
    bpy.context.object.data.materials.append(floor)
    data=bpy.data.cameras.new('Overview')
    data.type='ORTHO'; data.ortho_scale=7.05
    cam=bpy.data.objects.new('Overview',data)
    scene.collection.objects.link(cam)
    cam.location=(0,-12,2.57)
    cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    scene.render.engine='CYCLES'
    scene.cycles.samples=15; scene.cycles.max_bounces=2
    scene.render.resolution_x=2160
    scene.render.resolution_y=790
    scene.render.resolution_percentage=100
    for running,target in enumerate((path,sprint)):
        if not target:continue
        for i in range(6):
            photo(i,running)
        check_fit(range(6),posed=True)
        if running:
            data.ortho_scale=10.72
            scene.render.resolution_x=2770
            scene.render.resolution_y=592
        scene.render.filepath=target
        bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for i in range(6): player(i)
    check_fit(range(6))
    export()
    if '--' in sys.argv: preview(*sys.argv[sys.argv.index('--')+1:])

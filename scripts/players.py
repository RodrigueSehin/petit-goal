"""Petit Goal. Rebuild the eight jointed characters with Blender 5.3, in background mode.

blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
Optional contact sheets: append -- /absolute/path/to/lineup.png /absolute/path/to/sprint.png /absolute/path/to/faces.png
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
            # Restrained variation keeps the broad strokes readable in sunlight.
            if self.name.endswith('_Hair'):
                fibre_rng=Random(910+idx)
                self.c=[shade(tone,fibre_rng.uniform(.93,1.07)) if tone[0]<.59 else tone for tone in self.c]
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
  ('078D94','986D44','EDD7AB','F5E9CE','E6D7C0',1.021,1.182,.625),
  ('10B9AE','324567','C96438','FFE9BC','F9DBAB',1.027,1.203,.667),
  ('0BA6BA','435860','282940','ECDABE','3F3841',1.018,1.181,.616),
  ('EB4842','313C61','F5D9AB','2E474E','E7CAB3',1.019,1.193,.623),
  ('DB3557','A97037','254B52','EFD4B9','E5CCAE',1.029,1.201,.66),
  ('FE5D47','596D85','B14C39','FFDEB1','6D656A',1.022,1.18,.62),
  ('0AA99D','394C64','EFD4AD','08615E','233044',1.023,1.186,.636),
  ('EF394A','444462','F1D8AA','C73148','FFDCAD',1.025,1.199,.655),
]
# Tone-on-tone cotton, an inner shadow and a fine contrast stitch.
RIBBING = [
    ('065960','9AD9B8'), ('04685E','FFDC72'), ('034F63','BCE8DD'),
    ('A42E3B','FFAC73'), ('952443','FFC790'), ('943A39','FFE5B8'),
    ('084E55','FFF2C7'), ('821B37','FFC65A')
]

CAST_SIZE=len(WARDROBE)
assert CAST_SIZE==len(RIBBING)
# Display teams side by side without renumbering the original players.
PHOTO_ORDER=(0,1,2,6,3,4,5,7)

# Temporary boundaries for geometric checks. No extra nodes or materials.
cuts={}
def mark(part,item):
    cuts[(part.name,item)]=len(part.v)

def brush(part,first,n,path,color,side=1,turn=0,lift=.0019):
    """A tapered brush stroke following an existing garment panel.
    Horizontal coordinates are fractions of a sector, vertical coordinates
    are ring numbers. Sampling the sewn mesh keeps each mark on its fold."""
    def sample(x,y):
        x=x*side+turn
        i=int(x//1)
        r=int(y//1)
        def row(j):
            a=part.v[first+n*j+(i%n)]
            b=part.v[first+n*j+(i+1)%n]
            return a.lerp(b,x-i)
        p=row(r).lerp(row(r+1),y-r)+part.org
        angle=x*TAU/n
        return p+Vector((lift*sin(angle),-lift*cos(angle),0))
    cols=[]
    for j,(x,y,w) in enumerate(path):
        if j:
            a,b,c=path[j-1]
            steps=max(1,round(max(abs(x-a)*1.9,abs(y-b)*.9)))
            for k in range(1,steps):
                t=k/steps
                cols.append((a+(x-a)*t,b+(y-b)*t,c+(w-c)*t))
        cols.append((x,y,w))
    stroke=[(part.point(sample(x,y-w),color),part.point(sample(x,y+w),color)) for x,y,w in cols]
    for a,b in zip(stroke,stroke[1:]):
        quad=(a[0],b[0],b[1],a[1])
        part.f.append(quad if side==1 else quad[::-1])

def tee_ink(b,first):
    """Asymmetric, tapered folds across both faces. No team emblems."""
    dim=shade(shirt,.69)
    mid=shade(shirt,.83)
    deep=mix(shirt,'19142E',.64)
    flash=mix(shirt,'FFF6C8',.25)
    parity=(-1,1,1,-1,-1,1,1,-1)[idx]
    for back in (0,12):
        def draw(points,col,s=1):
            brush(b,first,24,points,col,s*parity,back)
        # Long compressed planes by the waist, shorter tucks at the shoulders.
        if not back:
            draw([(-5.6,13.6,.002),(-4.5,12.75,.45),(-3.3,12.3,.78),
                  (-2,12.06,.67),(-.5,12.43,.21),(1.84,13.74,.004)],dim)
            draw([(-4.6,12.1,.001),(-3.4,11.74,.22),(-1.7,11.57,.004)],deep)
            draw([(-3.5,10.5,.001),(-2.4,10.2,.31),(-.9,10.24,.3),(.1,10.51,.01)],flash)
            draw([(-1.7,15.56,.001),(.55,15.42,.086),(2.15,15.63,.27),
                  (3.31,16.13,.42),(4.48,17.55,.01)],mid)
            draw([(2.1,15.5,.01),(3.35,15.87,.17),(4.3,16.91,.003)],dim)
            draw([(1.3,11.14,.02),(2.77,11.73,.42),(3.75,12.9,.01)],dim)
            draw([(2.37,9.08,.001),(3.85,9.63,.68),(5.6,10.6,.002)],mid)
        else:
            draw([(-4.3,13.61,.004),(-3.1,12.46,.39),(-1.,11.75,.61),
                  (1.4,11.77,.18),(3.8,12.57,.006)],dim)
            draw([(-1.4,10.93,.01),(.48,10.21,.36),(2.16,10.14,.006)],mid)
            draw([(-4.8,15.2,.002),(-3.2,15.63,.34),(-.96,15.22,.23),(1.,14.81,.003)],mid)
            draw([(-3.9,17.7,.01),(-2.,18.12,.16),(.5,18.39,.29),(2.9,18.23,.02)],flash)
        for side in (-1,1):
            draw([(2.3,18.62,.001),(3.02,18.44,.36),(3.92,18.08,.52),
                  (4.97,17.2,.002)],flash,side)
            draw([(3.2,17.27,.01),(4.,16.58,.23),(5.,14.9,.02)],deep,side)
            draw([(3.5,14.71,.01),(4.4,15.11,.29),(5.14,16.5,.01)],dim,side)
            draw([(4.5,10.12,.001),(5.24,11.48,.46),(5.82,14.67,.012)],dim,side)
            draw([(4.05,9.83,.003),(5.,9.26,.17),(5.43,8.63,.002)],deep,side)

def leg_ink(part,first,s):
    mid=shade(shorts,.68)
    dark=mix(shorts,'17102B',.66)
    shine=mix(shorts,'FFE2BE',.22)
    for back in (0,8):
        side=s if back==0 else -s
        def draw(line,col):brush(part,first,16,line,col,side,back,.0015)
        draw([(-2.,10.74,.006),(-1.32,10.2,.27),(.46,9.87,.3),(2.,10.24,.003)],mid)
        draw([(-2.55,11.81,.003),(-1.81,11.13,.14),(-.8,10.76,.002)],dark)
        draw([(-1.68,7.11,.01),(-.4,7.32,.41),(.71,7.92,.22),(1.66,8.45,.001)],mid)
        draw([(.41,6.5,.02),(1.2,7.2,.35),(1.97,8.34,.01)],shine)
        draw([(-2.1,7.53,.01),(-1.12,8.01,.12),(.46,8.39,.01)],dark)

def sleeve_ink(part,first,s):
    for back in (0,8):
        def draw(line,col):brush(part,first,16,line,col,s if not back else -s,back)
        draw([(-2.21,10.15,.004),(-1.,9.62,.34),(.34,9.1,.29),(2.69,8.35,.01)],shade(shirt,.69))
        draw([(-1.81,9.29,.01),(-.63,8.65,.18),(.54,8.35,.004)],mix(shirt,'27142E',.55))
        draw([(-.63,12.63,.01),(.91,12.31,.46),(2.1,11.57,.23),
              (3.91,10.71,.01)],mix(shirt,'FFEDBB',.29))

def torso(root):
    b=Part(prefix+'Body',(0,0,.91),root)
    hem=WARDROBE[idx][5]
    rib,thread=RIBBING[idx]
    # One stationary yoke across both hips. All moving leg panels terminate
    # inside this yoke. The waistband and jersey keep their common horizontal
    # line even when a knee is raised.
    belt=mix(shorts,'151425',.42)
    width=(1.,.965,1.,1.034,.968,.986,1.011,.965)[idx]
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
    if idx in (1,3,5,7):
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
    sw=(1.01,.95,.995,1.045,.954,.985,1.02,.946)[idx]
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
        offset=(.018*sin(2*a+1.3*idx)+.008*cos(3*a+idx*.63))*sin(pi*t)**2
        puff+=.004*cos(3.8*pi*t+a*(1 if idx%2 else -1)+idx*.61)*sin(pi*t)
        chest=max(0.,1-abs(z-1.26)/.154)
        tucked=max(0.,1-abs(z-1.155)/.097)
        return (x*sw+puff*sin(a)-.006*sin(a)*tucked,y-puff*cos(a)-.006*chest,
                z+(1-t)*hem_wave+offset)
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
             (1.323,.233,.139,0,.004),(1.351,.218,.124,0,.005),
             (1.372,.165,.106,0,.005),(1.387,.109,.093,0,.001),
             (1.389,.075,.068,0,-.005,shade(rib,.85))],shirt,24,cloth_fold,ink=.0023)
    tee_ink(b,cuts[(b.name,'top')])
    # A lower tension fold ends at the side seam. Both strokes track the
    # actual body mesh, so they cannot cross into a moving sleeve.
    for side in (-1,1):
        start=cuts[(b.name,'top')]
        brush(b,start,24,[(5.05,8.16,.004),(5.77,9.59,.26),
                          (6.06,10.94,.46),(6.44,11.31,.18),(7.5,12.05,.004)],
              mix(shirt,rib,.66),side)
        brush(b,start,24,[(3.91,18.42,.001),(5.16,18.96,.119),
                          (6.57,19.17,.12),(7.83,18.61,.004)],
              mix(shirt,rib,.69),side)
        brush(b,start,24,[(4.89,17.76,.001),(5.58,18.27,.19),
                          (6.62,18.69,.17),(7.62,18.34,.005)],
              mix(shirt,thread,.3),side)

    def neckline(j,a,x,y,z):
        front=max(0.,cos(a))
        low=(.032 if idx in (1,4,7) else .024)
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
    if idx in (0,1,3,5,7):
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
        offset=max(.021,.767-hem)*heel**1.5*pull
        return x,y-.041*heel*pull,z+offset
    thigh.lathe([(.429,.018,.021,x*1.33,-.016),(.444,.039,.042,x*1.33,-.015),
                 (.461,.05,.055,x*1.33,-.016),(.48,.054,.06,x*1.33,-.018),
                 (.496,.055,.06,x*1.326,-.019),(.517,.057,.064,x*1.32,-.021),
                 (.537,.061,.069,x*1.31,-.02),
                 ((.546+hem)*.5,.066,.073,x*1.3,-.018),
                 (hem-.019,.069,.075,x*1.29,-.015,shade(skin,.91)),
                 (hem+.008,.068,.073,x*1.26,-.012,shade(skin,.76)),
                 (hem+.031,.059,.067,x*1.22,-.01,shade(skin,.58))],
                 skin,16,back_of_knee,ink=.0013)
    # The teardrop of the quadriceps trails into the patella.
    brush(thigh,0,16,[(-2.1,6.95,.01),(-1.93,5.7,.19),(-1.28,4.85,.006)],
          mix(skin,'6D2731',.37),s,0,.0015)
    brush(thigh,0,16,[(.21,5.65,.01),(.94,6.14,.28),(1.82,7.09,.006)],
          mix(skin,'FFC37C',.29),s,0,.0012)
    mark(thigh,'panel')
    def fit(j,a,x,y,z):
        k=max(0.,min(1.,(.81-z)/.12))
        sag=.005*sin(3*a+.421*idx)+.006*sin(a)*s+.004*sin(5*a)
        wrinkle=.0036*sin(4*a+idx+z*6.1)*k
        heel=max(0.,-cos(a))
        u=max(0.,min(1.,(.805-z)/(.805-hem)))
        scoop=max(.021,.767-hem)*heel**1.5*u
        # The heel approaches the back panel when the lower leg folds.
        # Ease the volume at mid-thigh, fading to zero at the waistband.
        pull=.041*heel**1.5*k+.018*heel**1.62*max(0.,1-abs(z-.764)/.109)
        return (x+wrinkle*sin(a),y-wrinkle*cos(a)-pull,z+k*sag+scoop)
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
    leg_ink(thigh,cuts[(thigh.name,'panel')],s)
    thigh.line([(s*.214,.003,hem+.023),(s*.212,.001,hem+.052),
                (s*.208,.002,.738),(s*.196,.005,.775),(s*.187,.004,.817)],
               (.001,.0026,.0028,.002,.001),seam,4)
    if idx in (0,2,4,6):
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
        # A low rounded kneecap. The front edge turns inward below the tendon.
        facing=max(0.,cos(a))**3
        notch=max(0.,1-abs(z-.438)/.018)
        bump=max(0.,1-abs(z-.474)/.044)
        y-=facing*(.0048*bump-.0022*notch)
        return x,y,z
    warm=mix(skin,'CB7648',.13)
    tib.lathe([(.106,.033,.041,x,.02,shade(skin,.73)),
               (.173,.038,.046,x,.021),(.215,.038,.045,x+.002*s,.012),
               (.257,.042,.051,x+.003*s,.013),(.294,.052,.059,x+.005*s,.012),
               (.324,.059,.068,x+.005*s,.008),(.347,.062,.07,x+.004*s,.004),
               (.369,.06,.067,x+.003*s,-.0005),(.399,.055,.062,x+.002*s,-.005),
               (.421,.051,.059,x,-.01),(.442,.051,.059,x,-.015),
               (.455,.053,.061,x,-.016,warm),(.469,.055,.062,x,-.016,warm),
               (.481,.054,.061,x,-.016,warm),(.494,.051,.057,x,-.016),
               (.506,.045,.051,x,-.016),(.517,.036,.039,x,-.016),
               (.526,.026,.027,x,-.016),(.534,.011,.011,x,-.016)],skin,16,knee,ink=.0012)
    shadow=mix(skin,'5B1636',.34)
    # Angular accent on the front plane of the knee and the tibial ridge.
    brush(tib,0,16,[(-1.34,12.3,.004),(-.42,12.78,.38),(.29,12.7,.49),
                    (.99,12.12,.12),(1.4,11.59,.004)],mix(skin,'FFD288',.36),s)
    brush(tib,0,16,[(-1.4,11.04,.008),(-.67,10.39,.19),(.63,10.13,.004)],shadow,s)
    brush(tib,0,16,[(1.29,11.9,.003),(1.62,11.21,.29),(1.84,9.82,.004)],shadow,s)
    brush(tib,0,16,[(.09,3.38,.004),(.36,5.18,.4),(.74,6.65,.18),
                    (1.19,7.39,.01)],mix(skin,'FFA568',.31),s)
    brush(tib,0,16,[(1.08,4.39,.004),(2.33,5.64,.29),(3.17,7.24,.005)],shadow,s,8)
    sock=WARDROBE[idx][4]
    tip=(.172,.205,.177,.189,.163,.222,.179,.197)[idx]
    # Draw long socks close to the ankle. Keep the shoe contact unchanged.
    def sock_fit(j,a,x,y,z):
        return x,y-.015*max(0.,min(1.,(z-.184)/.018))*max(0.,-cos(a))**2,z
    tib.lathe([(.081,.047,.055,x,.018),(tip-.02,.046,.055,x,.021),
               (tip-.012,.048,.054,x,.02,shade(sock,.82)),(tip,.048,.056,x,.019)],sock,reshape=sock_fit)
    tib.lathe([(tip-.012,.0487,.0556,x,.02),(tip-.007,.049,.056,x,.02)],shade(sock,.87),12,sock_fit,caps=False)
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
    rolled=idx in (1,3,4,7)
    rib,thread=RIBBING[idx]
    # Follow the turned-back seam rather than modelling skin hidden in the
    # sleeve. The last skin ring sits inside the cotton liner on every side.
    end=.286-(h-1.09)*.36
    mark(a,'skin')
    # Taper below the biceps, with the point of the elbow behind the joint.
    a.lathe([(1.003,.013,.016,s*.304,.001),(1.013,.028,.031,s*.304,.003),
             (1.028,.038,.041,s*.304,.003),(1.042,.044,.045,s*.304,.002),
             (1.055,.044,.045,s*.302,.002),(1.07,.046,.046,s*.298,.002),
             (1.089,.049,.049,s*.293,.001),(1.113,.052,.054,s*.284,-.002),
             (h-.022,.055,.057,s*(end+.01),.001,shade(skin,.97)),
             (h+.009,.056,.057,s*(end-.003),.002,shade(skin,.79)),
             (h+.038,.049,.051,s*(end-.012),.002,shade(skin,.66))],skin,16,ink=.0012)
    brush(a,0,16,[(2.03,6.36,.004),(2.98,6.89,.25),(3.63,7.9,.004)],
          mix(skin,'FFD289',.24),s)
    brush(a,0,16,[(.18,5.91,.004),(.56,5.45,.09),(1.42,5.11,.01)],
          mix(skin,'5F2739',.47),s)
    mark(a,'panel')
    def seam(j,angle,x,y,z):
        cuff=max(0.,min(1.,(1.35-z)/.118))
        wave=.0024*sin(angle*5+idx+15*(z-h))+.0017*sin(angle*3+s+idx)
        crease=(wave-.003*max(0.,cos(3*angle-8*(z-h)+idx))**6)*cuff
        return (x+sin(angle)*crease,y-cos(angle)*crease,
                z+cuff*(s*(x-s*end)*.173+.014*max(0,cos(angle))**2+.004*sin(angle*3+s+idx))
                -(1-cuff)*s*(x-.189*s)*.29)
    shade_cuff=mix(rib,shirt,.105)
    cotton=mix(shirt,thread,(.14,.31,.09,.27,.28,.74,.14,.19)[idx])
    top=mix(shirt,rib,(.04,.08,.47,.08,.17,.1,.26,.11)[idx])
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
             (1.338,.065,.074,s*.206,.001),(1.354,.052,.058,s*.198,.001),
             (1.364,.038,.037,s*.183,.002),(1.368,.024,.021,s*.175,.003)],top,16,seam,ink=.0012)
    mark(a,'cap')
    sleeve_ink(a,cuts[(a.name,'panel')],s)
    for turn,sign in ((0,s),(8,-s)):
        brush(a,cuts[(a.name,'panel')],16,
              [(1.95,11.68,.005),(3.08,11.97,.15),(4.23,12.08,.23),
               (5.55,11.81,.08),(6.18,11.49,.002)],mix(top,rib,.78),sign,turn)

    if rolled:
        a.lathe([(h+.022,.075,.080,s*(end-.005),0,shade(shirt,.69)),
                 (h+.028,.082,.088,s*(end-.007),0,cotton),
                 (h+.038,.082,.087,s*(end-.011),0,cotton),
                 (h+.043,.07,.076,s*(end-.013),0,shade(shirt,.78))],shirt,16,seam,caps=False)
    a.finish()
    forearm(a,s,label)

def hand(f,s,grip):
    """Four fingers and an opposing thumb. The two poses have matching rings.
    Coordinates are millimetres in the bind pose, mirrored at the centreline."""
    def digit(points,width,tone,thumb=False):
        path=[Vector((x*s*.001,y*.001,z*.001)) for x,y,z in points]
        rings=[]
        frames=[]
        for j,p in enumerate(path):
            axis=(path[min(j+1,len(path)-1)]-path[max(j-1,0)]).normalized()
            # The same nail side must face outwards through every degree of
            # flexion. An arbitrary frame can turn through 180° at closure.
            if thumb:
                u=Vector((0,axis.z,-axis.y)).normalized()
            else:u=Vector((-s*axis.z,0,s*axis.x)).normalized()
            v=axis.cross(u)
            w=width[j]*.001
            frames.append((u,v,w))
            col=shade(tone,(.83,1.01,1.06,1.,.96,1.03,1.,.98,.99,1,1)[j])
            ring=[]
            for k in range(8):
                a=k*TAU/8
                point=p+w*(u*cos(a)+.93*v*sin(a))
                ring.append(f.point(point,shade(col,.93+.07*cos(a))))
            rings.append(ring)
        f.shell(rings)
        # Nail beds, knuckle creases and a short highlight wrapping over the tip.
        for start,end,front,span,col in (
                (len(path)-4,len(path)-1,1.025,.47,mix(skin,'FFBE94',.46)),
                (2,4,1.035,.27,mix(skin,'502139',.39))):
            bands=[]
            for j in range(start,end+1):
                u,v,w=frames[j]
                p=path[j]+u*w*front
                edge=v*w*span*(.54 if j==start or j==end else 1.)
                bands.append((f.point(p-edge,col),f.point(p+edge,col)))
            for a,b in zip(bands,bands[1:]):
                f.f.append((a[0],a[1],b[1],b[0]))
        # A short crease on the palm side, visible on an open hand.
        u,v,w=frames[4]
        p=path[4]-u*w*1.028
        f.patch((p-v*w*.68,p+u.cross(v)*.002,p+v*w*.56),
                shade(skin,.69),-u)
    for j in range(4):
        t=j-1.5
        x=355-abs(t)*3.2
        z=750+abs(t)*2.5
        h=(.97,1.05,.99,.8)[j]
        width=(1.02,1.06,.99,.88)[j]
        if grip:
            # Bent finger pads return towards the palm behind the knuckles.
            arc=[(0,8,19),(4,2,4),(5,0,0),(4,-2,-10),(-2,-5,-21),
                 (-11,-7,-26),(-24,-8,-27),(-35,-6,-22),(-40,-4,-12),
                 (-42,-3,-3),(-41,-3,1)]
            spread=.975
        else:
            curl=1+t*.13
            arc=[(0,8,19),(3,3,4),(3,0,0),(2,-6,-15),(0,-11,-29),
                 (-3*curl,-14,-36),(-8*curl,-18,-49),(-12*curl,-20,-55),
                 (-19*curl,-22,-62),(-24*curl,-24,-65),(-28*curl,-25,-66)]
            spread=1.
        joints=[(x+dx, -109+t*22*spread+dy+(k*.86*t if not grip else 0),z+dz*h)
                for k,(dx,dy,dz) in enumerate(arc)]
        digit(joints,[width*v for v in (11,13,13.3,11.1,11.5,10.6,9.4,9.8,9.1,7.2,3.4)],skin)
    if grip:
        thumb=[(340,-110,794),(329,-127,788),(319,-141,779),
               (309,-147,763),(304,-146,751),(301,-139,741),
               (300,-129,735),(300,-121,732),(301,-115,730)]
    else:
        thumb=[(341,-107,794),(334,-125,789),(326,-141,782),
               (318,-152,773),(314,-158,763),(310,-162,753),
               (307,-164,746),(303,-164,742),(301,-163,740)]
    digit(thumb,[18,19,17,15,14.5,13.8,12.3,9.4,3.7],skin,True)

def forearm(a,s,label):
    f=Part(prefix+'Forearm'+label,(s*.304,-.001,1.045),a)
    # The palm centre (349, -98, 774) matches the game handOffset.
    # A single loft connects the metacarpals, wrist and forearm. The elbow cap
    # rolls around the local origin and stays tucked under the triceps.
    def armshape(j,angle,x,y,z):
        rear=max(0.,-cos(angle))
        if j<6:
            y+=.0022*cos(angle*2+s*.21)
            z+=.009*rear*max(0.,(.81-z)/.07)
        elif j>14:
            y+=.004*rear**3*max(0.,1-abs(z-1.042)/.05)
        return x,y,z
    f.lathe([(.741,.013,.029,s*.351,-.111,shade(skin,.81)),
             (.748,.02,.043,s*.351,-.11),(.757,.023,.048,s*.35,-.106),
             (.774,.026,.049,s*.349,-.098),(.789,.029,.045,s*.348,-.094),
             (.801,.029,.038,s*.347,-.089),(.813,.0285,.0335,s*.346,-.088),
             (.823,.0305,.033,s*.344,-.085),(.837,.032,.036,s*.344,-.079),
             (.855,.032,.037,s*.342,-.07),(.889,.036,.04,s*.339,-.057),
             (.927,.042,.05,s*.334,-.042),(.958,.05,.053,s*.328,-.028),
             (.982,.052,.054,s*.322,-.017),(1.008,.049,.049,s*.315,-.008),
             (1.028,.045,.045,s*.308,-.003),(1.042,.044,.045,s*.304,-.001),
             (1.052,.044,.044,s*.304,-.001),(1.065,.038,.039,s*.304,-.001),
             (1.076,.031,.032,s*.304,-.001),(1.085,.021,.021,s*.304,-.001),
             (1.09,.008,.009,s*.304,-.001)],skin,14,armshape,ink=.0014)
    def brushline(turn,points,col):
        brush(f,0,14,points,col,s,turn,.0009)
    shadow=mix(skin,'602237',.4)
    warm=mix(skin,'FFBA71',.29)
    brushline(0,[(1.74,10.1,.005),(2.96,12.28,.33),(3.3,14.58,.01)],warm)
    brushline(7,[(-1.2,10.15,.01),(-.76,12.52,.22),(.02,14.5,.01)],shadow)
    brushline(0,[(1.07,6.18,.015),(2.51,6.31,.12),(3.5,6.02,.01)],shadow)
    brushline(0,[(-4.95,4.05,.01),(-3.1,3.24,.1),(-1.8,3.86,.01)],shadow)
    brushline(0,[(1.1,1.96,.01),(1.93,2.36,.21),(3.4,3.48,.01)],warm)
    # Small double cord with one contrasting thread, fitted to the wrist.
    if s==(-1 if idx%2 else 1) and idx not in (0,4):
        for j,col in enumerate([accent,'F4CA80','39304B']):
            z=.819+.008*j
            origin=-.086+.0031*j
            f.lathe([(z,.034,.037,s*.345,origin,shade(col,.55)),
                     (z+.0017,.0365,.04,s*.345,origin+.0008,col),
                     (z+.006,.037,.04,s*.344,origin+.002,col),
                     (z+.008,.035,.038,s*.344,origin+.003,shade(col,.79))],col,12,caps=False)
    start=len(f.v)
    hand(f,s,False)
    f.finish()
    pose=Part(f.name,f.org)
    hand(pose,s,True)
    assert len(pose.v)==len(f.v)-start
    f.obj.shape_key_add(name='Basis',from_mix=False)
    key=f.obj.shape_key_add(name='Grip',from_mix=False)
    key.value=0.
    for j,p in enumerate(pose.v,start):key.data[j].co=p
    cuts[(f.name,'hand')]=start
    return f

def scalp(h):
    # Immobile hair roots stay on the head when the tips swing.
    def hairline(j,a,x,y,z):
        c=cos(a)
        if j<2:
            z += .103*c+.054*max(0,c)**.65+.008*cos(4*a+idx*.74)
            y -= .024*max(0,c)
            z += .021*max(0,c)**3 if idx in (1,4,7) else .005*max(0,c)**2
            if c<0:
                y*=1+.34*c if j==0 else 1+.065*c
                x*=1+.17*c if j==0 else 1-.022*c
                z-=.041*c
        elif j==2:
            z+=.082*c+.022*max(0.,c)**.7
            y-=.003*max(0.,c)
        elif j==3:
            y*=1-.04*min(0.,c)
            z+=.034*max(0.,c)**2
        return x,y,z
    fade=mix(hair,skin,.44 if idx in (0,2,3,5,6) else .1)
    h.lathe([(1.603,.197,.204,0,.003,fade),(1.63,.211,.214,0,.001,mix(hair,fade,.47)),
             (1.709,.214,.227,0,-.003),(1.795,.211,.22,0,-.006),(1.849,.179,.187,0,-.006),
             (1.898,.127,.136,0,0),(1.92,.044,.053,0,0)],hair,22,hairline)
    # Curved wisps follow the nape. Their roots move with the skull.
    if idx in (0,2,3,5,6):
        for j in range(-4,5):
            a=pi+j*.238
            sn,cs=sin(a),cos(a)
            step=.003*sin(12*a+idx)
            h.line([(.209*sn,-.227*cs,1.72+step),
                    (.213*sn,-.222*cs,1.665+step),
                    (.213*sn,-.223*cs,1.622-.008*cs+step),
                    (.202*sn,-.206*cs,1.586-.005*cs+step)],
                   (.001,.007,.004,.0004),shade(hair,1.19),4)
    if idx in (1,4,7):
        for i in range(25):
            a=i*TAU/25
            h.line([(.181*sin(a),-.207*cos(a),1.731+.043*cos(a)),
                    (.197*sin(a),-.203*cos(a),1.789+.016*cos(a)),
                    (.177*sin(a),-.143*cos(a)+.002,1.857),
                    (.108*sin(a),.079-.078*cos(a),1.913),
                    (.053*sin(a),.133-.034*cos(a),1.916)],
                   (.012,.025,.03,.026,.012),shade(hair,rng.uniform(.75,1.48)),6)
            h.line([(.204*sin(a),-.223*cos(a),1.781+.013*cos(a)),
                    (.208*sin(a+.026),-.218*cos(a+.026),1.821+.014*cos(a)),
                    (.176*sin(a+.027),-.154*cos(a+.027),1.879),
                    (.098*sin(a),.106-.114*cos(a),1.918),
                    (.041*sin(a),.127-.047*cos(a),1.936)],
                   (.0005,.004,.0035,.003,.0005),shade(hair,rng.uniform(1.03,1.89)),4)
        # Calligraphic, split highlights following the pulled back sections.
        for i in range(-5,6):
            a=i*TAU/25
            sn,cs=sin(a),cos(a)
            path=[(.203*sn,-.23*cs,1.782+.025*cs),
                  (.211*sn,-.228*cs,1.82+.012*cs),
                  (.194*sn,-.197*cs+.006,1.853+.006*cs),
                  (.166*sn,-.151*cs+.022,1.894),
                  (.093*sn,.065-.091*cs,1.919)]
            width=.013+.006*cos(3*a+idx)
            h.line(path,(.0001,width,width*.82,width*.21,.0002),
                   ['281A31','443044','5A4053','402C46','21192F'],4)
            if i%3:
                h.line([(.206*sn,-.228*cs,1.814+.013*cs),
                        (.205*sn,-.22*cs,1.84+.01*cs),
                        (.184*sn,-.178*cs+.003,1.875)],
                       (.0001,.004,.0001),'986C62',4)
        # Small, individually tapered curls along the hairline.
        for sign in (-1,1):
            for t in range(3):
                x=.151+.012*t
                y=-.157+.014*t
                h.line([(sign*x,y,1.797),(sign*(x+.01),y-.003,1.751-.006*t),
                        (sign*(x-.004),y-.012,1.742-.006*t),(sign*(x-.011),y-.015,1.748-.006*t)],
                       (.004,.006,.003,.0003),shade(hair,1.3),4)
    if idx in (1,4):
        # Keep the tie on the fixed hair roots when the ponytail swings.
        elastic='F62A65' if idx==4 else 'F3AD24'
        h.lathe([(1.897,.081,.091,0,.117,shade(elastic,.8)),
                 (1.929,.115,.139,0,.088,shade(elastic,.91)),
                 (1.943,.115,.141,0,.091,elastic),
                 (1.956,.108,.126,0,.1,mix(elastic,'FFF4A2',.44)),
                 (1.96,.071,.085,0,.13,elastic)],elastic,18)
    if idx==1:
        # Narrow knotted cotton scarf.
        h.lathe([(1.754,.216,.23,0,-.012,shade(accent,.72)),
                 (1.767,.226,.24,0,-.012),(1.79,.231,.246,0,-.012),
                 (1.803,.224,.237,0,-.012)],accent,22,
                lambda j,a,x,y,z:(x,y,z+.009*sin(a*2+.4)+.016*cos(a)))
        h.orb((.192,-.119,1.804),(.043,.035,.036),accent,8,5)
        for level,colour in ((1.766,shade(accent,.72)),(1.789,mix(accent,'FFF0AA',.4))):
            edge=[]
            for step in range(23):
                a=(step/22-.5)*TAU
                edge.append((.232*sin(a),-.012-.247*cos(a),level+.009*sin(a*2+.4)+.016*cos(a)))
            h.line(edge,.0018,colour,3)
    if idx in (0,2,5,6):
        for side in (-1,1):
            for z in (1.693,1.713):
                h.line([(.182*side,-.131,z-.013),(.189*side,-.11,z-.001),
                        (.207*side,-.075,z+.011),(.211*side,-.034,z+.018)],
                       (.0008,.005,.005,.0007),mix(skin,'FFB575',.25),4)
    for s in (-1,1):
        h.line([(.175*s,-.11,1.755),(.194*s,-.068,1.702),(.187*s,-.079,1.662)],
               (.024,.019,.002),hair,6)

def hairdo(head):
    loc=((0,0,1.796),(0,.119,1.89),(0,0,1.801),
         (0,0,1.793),(.04,.118,1.87),(0,0,1.825),(0,0,1.8),(0,.02,1.851))[idx]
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
    def lock(points,widths,base,tip=None):
        """A flat turning tuft, bounded by a dark ridge. The silhouette and
        the graphic strokes share the same curve and local frame."""
        path=list(map(Vector,points))
        start=Vector((.01,0.,1.755))
        outer=(path[2]-start).normalized()
        u=None; n=9; rings=[]; highlights=[]
        # Cubic interpolation keeps the last point sharp and curved.
        for j in range(2*len(path)-1):
            i=j//2
            if j%2:
                p,q=path[i],path[i+1]
                center=(p+q)*.5625-(path[max(0,i-1)]+path[min(len(path)-1,i+2)])*.0625
                axis=(q-p).normalized()
                width=(widths[i]+widths[i+1])*.5
            else:
                center=path[i]
                axis=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
                width=widths[i]
            if u is None and idx==2:
                u=Vector((path[3].y,-path[3].x,0.)).normalized()
                u=(u-axis*axis.dot(u)).normalized()
                v=u.cross(axis)
            elif u is None:
                if path[0].y<-.14:outer=Vector((0.,-1.,.34))
                v=(outer-axis*axis.dot(outer)).normalized()
                u=axis.cross(v).normalized()
            else:
                u=(u-axis*axis.dot(u)).normalized()
                v=u.cross(axis)
            t=j/(2*len(path)-2)
            gold=tip and t>.63
            tone=tip if gold else base
            if tip and .54<t<=.63:tone=mix(base,'A34422',.52)
            row=[]
            for l in range(n):
                a=TAU*l/n
                k=cos(a)
                col=shade(tone,.49 if k<-.35 else .63 if k<.2 else 1.04 if l==0 else 1.33)
                row.append(h.point(center+width*(.83*v*k+1.15*u*sin(a)),col))
            rings.append(row)
            highlights.append((center,width,u,v))
        h.shell(rings)
        # Two paint strokes laid across broad facets of the lock.
        for offset,pairs,color in ((.27,[(2,.002),(3,.152),(4,.32),(5,.095),(6,.21),(8,.001)],mix(base,'FBD7C0',.27)),
                                  (-.53,[(1,.006),(3,.12),(5,.08),(7,.007)],'150F21')):
            path=[]
            key=sin(132.7*points[0][0]+4.3*points[0][1])
            if offset>0:
                color=mix(base,'FFD4AF',.18+.094*key)
                if key>.4:pairs=pairs[1:]
                elif key<-.4:pairs=pairs[:-1]
            for j,w in pairs:
                center,r,u,v=highlights[j]
                bend=offset+.16*sin(j*1.12+key)
                w*=.84+.43*key
                point=center+v*r*(.895-.21*bend*bend)+u*r*bend
                path.append((h.point(point-r*u*w,color),h.point(point+r*u*w,color)))
            for a,b in zip(path,path[1:]):
                h.f.append((a[0],a[1],b[1],b[0]))
        if tip:
            kern=[points[-2],points[-1]]
            center,r,u,v=highlights[-3]
            h.patch([center+r*v*.92,center+r*(u*.6+v*.69),
                    Vector(kern[1])+v*.003],'FFF49F',v)
    def puff(center,radii,count,variation=.1):
        """Ridged rosettes on a broken silhouette, with a dark inner loop.
        Spiral radius and the slope of the two-colour band vary per curl."""
        center=Vector(center)
        loose=Random(51+idx)
        def shell(d):
            a,b,c=d
            clump=(.38*sin(9*a+7*b-3*c)+.28*sin(12*b+5*c+8*a)
                   +.26*cos(13*c-4*a+4*b)+.29*cos(10*a-13*c+7*b))
            p=Vector([radii[i]*(1+variation*clump)*d[i] for i in range(3)])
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
        def tone(d):
            if idx!=5:return shade(hair,loose.uniform(.88,1.22))
            return mix('6D2828','DE6C28',max(.06,d.z*.93))
        rings=[]
        for j in range(14):
            lat=(j/13-.5)*pi*.98
            row=[]
            for i in range(31):
                a=i*TAU/31
                d=Vector((sin(a)*cos(lat),-cos(a)*cos(lat),sin(lat)))
                row.append(h.point(shell(d),shade(tone(d),.76)))
            rings.append(row)
        h.shell(rings)
        for i in range(count):
            angle=(i+loose.uniform(-.1,.1))*TAU/1.61803398875
            base={1:-.87,3:-.3,5:-.15,7:-.71}[idx]
            z=base+(i+loose.uniform(.08,.92))*(1.-base)/count
            r=sqrt(1-z*z)
            d=Vector((cos(angle)*r,sin(angle)*r,z))
            p=shell(d)
            t=d.orthogonal().normalized()
            b=d.cross(t)
            phi=loose.uniform(-pi,pi)
            width=({5:.82,7:.76}.get(idx,1.))*loose.uniform(.78,1.1)
            tint=tone(d)
            glint=mix(tint,'FFCA88' if idx==5 else 'DDB1AA',.68 if idx==5 else .29)
            points=[];colors=[];norms=[]
            widths=(.014,.021,.024,.023,.021,.019,.017,.018,.016,.012,.007,.0014)
            sense=1 if i%3 else -1
            for j in range(12):
                a=phi+j*.765*sense
                radial=t*cos(a)+b*sin(a)
                radial.z*=1.24
                radial.normalize()
                norms.append(radial)
                dist=(.024+.011*sin(j*.54))*max(.03,1-(j/11)**3)
                push=-.014+.053*min(1.,j/3.)+.005*max(0,j-7)
                points.append(p+width*(d*push+radial*dist))
                colors.append(shade(tint,.48 if j<3 else 1.26 if j<7 else 1 if j<10 else .49))
            h.line(points,[w*width for w in widths],colors,4)
            # A crisp spiral of ink and a short warm accent on the upper turn.
            h.line([points[j]+d*width*(widths[j]*.86+.001) for j in range(3,12)],
                   (.0001,.0019,.004,.004,.004,.004,.004,.003,.0006),
                   '69242B' if idx==5 else '180F24',3)
            j=max(range(3,8),key=lambda j:norms[j].z)
            p0=points[j]+widths[j]*width*d*.98
            p1=points[j+1]+widths[j+1]*width*d*.99
            p2=points[j-1]+widths[j-1]*width*d*.98
            h.patch([p0-norms[j]*.002,p1,p0+norms[j]*.015,p2],glint,d)
            if i%7==0:
                trail=[]
                for q in range(7):
                    a=phi+.6*q*sense
                    trail.append(p+width*(d*(.032+.033*sin(q*.52))+
                                         (t*cos(a)+b*sin(a))*.029))
                h.line(trail,(.002,.003,.003,.0028,.0022,.0017,.0001),tint,3)
    if idx==0:
        # Swept quiff with tapered side locks. The whole front leans left.
        h.orb((-.011,.005,1.867),(.205,.208,.121),hair,18,9)
        for i in range(15):
            a=i*TAU/15
            sn,cs=sin(a),cos(a)
            y=-.184*cs
            lock([(.162*sn,y*.89,1.799),(.204*sn,y,1.837),
                  (.209*sn-.011,y+.027,1.875),(.181*sn-.046,y+.052,1.941),
                  (.176*sn-.123,y+.078,1.932+.05*cs)],
                  (.014,.047,.046,.025,.001),shade(hair,rng.uniform(.95,1.35)))
        for i in range(8):
            x=(i-3.5)*.046
            root=1.773+.019*abs(x/.163)
            high=2.021-.055*(x/.181)**2+.018*sin(i*2)
            lock([(x,-.149,root+.014),(x-.006,-.18,root+.055),
                  (x-.012,-.159,high-.071),(x-.056,-.128,high-.015),
                  (x-.121,-.115,high),(x-.163,-.074,high-.028)],
                  (.016,.044,.049,.037,.017,.001),shade(hair,rng.uniform(.95,1.33)))
        # The middle rank bridges the upright front to the cropped back
        # when the camera follows from the side. Each tip sweeps separately.
        for i in range(6):
            x=(i-2.5)*.063
            q=sin(4.24*i)
            high=2.011-.056*(x/.2)**2+.014*q
            lock([(x,-.034,1.873),(x+.015,-.038,1.918),
                  (x-.009,-.029,high-.026),(x-.039,.008,high),
                  (x-.098,.089+.029*q,high-.014),(x-.126,.135,high-.045)],
                  (.021,.038,.047,.039,.022,.001),shade(hair,1.13+.21*q))
        for level in range(2):
            y=-.09+.16*level
            lock([(-.14,y,1.805),(-.19,y,1.821),(-.22,y,1.865),
                  (-.259,y+.01,1.882),(-.303,y+.02,1.852)],
                  (.011,.035,.032,.018,.001),shade(hair,1.15))
    if idx==3:
        puff((-.004,-.005,1.843),(.218,.21,.125),102,.128)
        for x,tip in [(-.12,1.753),(-.053,1.736),(.089,1.741)]:
            flip=1 if x<0 else -1
            h.line([(x+.022*flip,-.157,1.825),(x+.018*flip,-.212,1.802),(x,-.235,1.773),
                    (x-.019*flip,-.241,tip+.017),(x,-.244,tip),(x+.015*flip,-.246,tip+.012),
                    (x+.006*flip,-.248,tip+.021),(x,-.248,tip+.014)],
                   (.014,.019,.018,.016,.013,.011,.007,.0002),shade(hair,1.14),6)
    if idx==5:
        puff((0,-.004,1.824),(.188,.196,.099),75,.083)
    if idx==2:
        # Uneven fringe, curled ends. Copper points punctuate the silhouette.
        h.orb((.0,.009,1.824),(.204,.204,.112),hair,18,8)
        for layer,(count,dist,height) in enumerate([(15,.151,1.881),(8,.069,1.914)]):
            for i in range(count):
                a=TAU*(i+rng.uniform(-.16,.16))/count+.27*layer
                r=dist
                tip=height-.092-.048*cos(a*4)-.028*sin(7*a)-.041*sin(a)
                c=shade(hair,rng.uniform(.93,1.31))
                if cos(a)>.43:tip=max(1.735,tip)
                tan=cos(a)*rng.uniform(.044,.09)
                lock([(r*sin(a),-r*cos(a),height-.069),
                      (r*sin(a)+.01,-r*cos(a),height+.011),
                      ((r+.053)*sin(a)+.019,-(r+.047)*cos(a),height+.018),
                      ((r+.082)*sin(a)+.012,-(r+.092)*cos(a),height-.046),
                      ((r+.104)*sin(a)+.023,-(r+.106)*cos(a),tip+.016),
                      ((r+.113)*sin(a)+.014+tan,-(r+.105)*cos(a),tip+.021)],
                      (.021,.043,.045,.042,.021,.0025),c,'FEA635' if i%3==0 and not layer else None)
    if idx==1:
        h.orb((0,.134,1.926),(.081,.08,.056),'E79D45')
        puff((-.034,.178,1.996),(.165,.152,.118),87,.132)
        for s in (-1,1):
            stroke([(.136*s,-.142,1.838),(.17*s,-.15,1.797),(.191*s,-.15,1.702),
                    (.203*s,-.151,1.635),(.219*s,-.139,1.602)],.016,hair)
            h.line([(.188*s,-.148,1.714),(.204*s,-.152,1.664),(.213*s,-.139,1.627),
                    (.219*s,-.139,1.604),(.235*s,-.138,1.599),(.241*s,-.133,1.608),
                    (.237*s,-.131,1.616)],(.011,.012,.009,.006,.004,.003,.0005),shade(hair,1.29),6)
            stem=[(.19,-.124,1.8),(.225,-.135,1.813),(.266,-.145,1.846+s*.025),
                  (.318,-.13,1.845+s*.035),(.355,-.103,1.818+s*.034),
                  (.389,-.081,1.821+s*.042)]
            h.line(stem,(.006,.016,.024,.021,.013,.0003),
                   ['BF661F','F49B1E','FFCA28','FFDE47','FFC433','F5A829'],6)
            h.line([(x,y-k,z+.004) for (x,y,z),k in
                    zip(stem,(.008,.018,.024,.022,.014,.002))],
                   (.0002,.004,.006,.005,.003,.0003),'FFF79D',4)
    if idx==4:
        h.orb((.023,.141,1.943),(.079,.078,.048),hair,11,5)
        for side in (-1,1):
            h.line([(.126*side,-.169,1.779),(.161*side,-.167,1.714),(.174*side,-.153,1.616),
                    (.171*side,-.15,1.578),(.163*side,-.142,1.559),(.155*side,-.14,1.534)],
                   (.022,.019,.014,.017,.018,.009),[hair,hair,hair,accent,accent,hair])
            # Segmented beads stay on the hair pivot.
            x=side*.171
            h.lathe([(1.552,.018,.017,x,-.147,'6B352A'),
                     (1.555,.02,.02,x,-.147,'FFDD7C'),
                     (1.567,.021,.02,x,-.147,'E28B2A'),
                     (1.571,.019,.018,x,-.147,'7A3524'),
                     (1.574,.021,.02,x,-.147,'FFCE40'),
                     (1.593,.02,.019,x,-.147,'FBA02F'),
                     (1.596,.017,.017,x,-.147,'FFFFA5')],accent,8)
            h.line([(x-.004,-.166,1.56),(x-.004,-.169,1.581),(x-.004,-.166,1.591)],
                   (.0001,.0038,.001),'FFF899',4)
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
    if idx==6:
        # Nono's short crest. Follow the crown from the forehead to the
        # nape. Leave the temple fade exposed on both sides.
        h.orb((0,.001,1.87),(.114,.201,.096),hair,13,6)
        for j in range(6):
            y=-.176+j*.066
            for k in range(3):
                x=(k-1)*.067+.012*sin(3.1*j+k)
                drift=(k-1)*.026
                z=1.915-.072*(y/.178)**2-.026*abs(k-1)
                sweep=.042*sin(1.44*j+.29*k)+.012
                if j==0:sweep=-.065
                top=z+.093+.022*sin(j*2.94+k*3.65)
                tip=('24DEBC','37C7BE','15ACAC')[(j+k)%3] if (j+k)%4!=2 else None
                twist([(x*.72,y*.79,z-.056),(x,y,z),
                       (x+drift*.6,y+sweep*.28,z+.04),
                       (x+drift+.018,y+sweep*.68,top-.014),
                       (x+drift+.03,y+sweep,top),
                       (x+drift+.042,y+sweep*1.26,top-.029)],
                      (.022,.037,.034,.031,.021,.008),
                      shade(hair,rng.uniform(.85,1.28)),tip,turns=1.31)
    if idx==7:
        # Grâce's two compact puffs. Offset the loose strands and the
        # angle of each tie so the silhouette reads from either side.
        for s in (-1,1):
            x=.157*s
            h.orb((x,.047,1.883),(.078,.072,.069),hair,10,5)
            h.lathe([(1.855,.06,.064,x,.047,'CA7129'),
                     (1.866,.084,.081,x,.047,accent),
                     (1.881,.085,.082,x,.047,'FFE488'),
                     (1.893,.068,.067,x,.047,accent)],accent,12,
                    lambda j,a,u,v,w:(u,v,w-.67*(u-x)*s))
            puff((.202*s,.083,1.948+.01*s),(.101,.115,.108),37,.115)
            twist([(.138*s,-.118,1.799),(.154*s,-.162,1.744),
                   (.18*s,-.161,1.693),(.193*s,-.16,1.622),
                   (.191*s,-.148,1.586),(.176*s,-.131,1.553)],
                  (.016,.015,.014,.013,.012,.003),shade(hair,1.2),turns=2.12)
            twist([(.159*s,-.094,1.806),(.188*s,-.129,1.761),
                   (.211*s,-.119,1.706),(.217*s,-.111,1.65),
                   (.225*s,-.113,1.613),(.24*s,-.11,1.605)],
                  (.009,.013,.011,.012,.009,.001),hair,turns=2.22)
    return h.finish()

INK='201728'
# Face charts are in mm, centred at eye level. The projected strokes live on
# the same mesh as the head. No texture filtering or extra draws at pitch scale.
def lips(h,surface):
    targets={}
    def profile(mode,u,k):
        if mode=='Smile':
            width,smirk,top,opening,teeth,tongue=72,22,-86,44,15,16
        elif mode=='Focus':
            width,smirk,top,opening,teeth,tongue=48,(-2,12,3,-4,4,11,4,9)[idx],-99,2,0,0
        else:
            width=(66,64,61,53,57,66,58,67)[idx]
            smirk=(16,18,11,-6,14,17,10,16)[idx]
            top=-95
            opening=(24,31,3,1,12,23,3,28)[idx]
            teeth=(21,14,0,0,8,20,0,18)[idx]
            tongue=(0,9,0,0,0,0,0,6)[idx]
        depth=max(0.,1-abs(u)**1.7)
        crest=top+smirk*u*u+(2+idx%3)*u*(1 if idx%2 else -1)
        line=depth*7+1.4
        d=opening*depth
        white=min(d,teeth*depth**.72)
        pink=tongue*max(0.,1-(u/.61)**2)
        offset=(0,line, line+white, line+d-pink, line+d,
                line+d+6*depth, line+d+12*depth)[k]
        return surface(width*u,crest-offset,3.7)
    for band,col in enumerate((INK,'FFF8E7','541B2C','FF7467',INK,mix(skin,'FFAC7A',.39))):
        row=[]
        for i in range(15):
            u=i/7-1
            pair=[]
            for k in (band,band+1):
                j=h.point(profile('Rest',u,k),col)
                targets[j]={mode:profile(mode,u,k)-h.org for mode in ('Smile','Focus')}
                pair.append(j)
            row.append(pair)
        for a,b in zip(row,row[1:]):
            h.f.append((a[1],b[1],b[0],a[0]))
    return targets

def eye(h,s,surface,targets):
    """Almond contour, two-tone sclera, copper iris and tapered lashes.
    All eye layers use the same shear. The blink can be played over either mood."""
    girl=idx in (1,4,7)
    deep=mix(skin,'500E28',.59)
    # Angular upper lid, more rounded lower arc. Deliberately asymmetric.
    x=[23,35,49,65,80,97,113,128,141]
    top=[8,17,26,33,38,40,39,34,29]
    low=[-18,-24,-29,-32,-33,-30,-24,-13,29]
    k=(.91,1.11,1.,.87,1.11,.99,.94,1.09)[idx]
    tilt=(-.002,.008,.01,.04,.002,.009,.016,.006)[idx]+.031*s*(idx in (0,2,5,6))
    def pt(q,z,d,col,feature='eye'):
        z=z*k+tilt*(q-85)
        def projection(mode):
            y=z
            if feature=='brow':
                if mode=='Smile':y+=10-.099*(q-35)
                if mode=='Focus':y+=.196*(q-128)
                if mode=='Blink':y-=3
            else:
                if mode=='Smile':y+=1
                if mode=='Focus':y+=.116*(q-112)-1.
                if mode=='Blink':
                    y=-7+11*((q-83)/61)**2
                    if feature=='liner':
                        lid=top[x.index(q)] if q in x else top[-1]
                        y+=.64*(z-lid*k-5-tilt*(q-85))
            return surface(q*s,y,d if mode!='Blink' or feature in ('liner','brow') else d*.35)
        j=h.point(projection('Rest'),col)
        targets[j]={mode:projection(mode)-h.org for mode in ('Smile','Blink','Focus')}
        return j
    def strip(xs,bottom,upper,d,col,feature='eye'):
        row=[(pt(u,a,d,col,feature),pt(u,b,d,col,feature)) for u,a,b in zip(xs,bottom,upper)]
        for a,b in zip(row,row[1:]):
            quad=(a[0],b[0],b[1],a[1])
            h.f.append(quad if s==1 else quad[::-1])
    def mark(poly,d,col,feature='eye'):
        vertices=[pt(q,z,d,col,feature) for q,z in poly]
        signed=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1]))
        h.f.append(tuple(vertices if s*signed>0 else vertices[::-1]))
    def ellipse(cx,z,rx,rz,d,col):
        mark([(cx+rx*cos(j*TAU/10),z+rz*sin(j*TAU/10)) for j in range(10)],d,col)
    outer=[23,33,48,64,81,98,115,132,152]
    strip(outer,[v-5 for v in low],[v+3 for v in top],3,INK)
    strip(x,low,top,4.1,'FFF7E8')
    # Slight cool shadow directly beneath the upper lid.
    strip(x,[max(b,a-11) for a,b in zip(top,low)],top,5.1,'D9C7D9')
    cx=(73,80,76,74,78,75,74,77)[idx]-2*s
    # Rounded iris is clipped against the actual upper and lower eyelid arcs.
    def limit(q,profile):
        j=next(j for j in range(8) if x[j]<=q<=x[j+1])
        return profile[j]+(profile[j+1]-profile[j])*(q-x[j])/(x[j+1]-x[j])
    def iris(r,depth,color,cy,ry):
        xs=[]; bot=[]; upper=[]
        for j in range(15):
            t=pi*j/14
            u=cx-r*cos(t)
            xs.append(u)
            bot.append(max(limit(u,low),cy-ry*sin(t)))
            upper.append(min(limit(u,top),cy+ry*sin(t)))
        strip(xs,bot,upper,depth,color)
    iris(32,6.1,INK,6,40)
    iris(26.7,7.1,'9A4527',6,34.8)
    iris(22.5,8,'F9A342',4,29)
    iris(21.2,9,INK,15,29)
    ellipse(cx-s*12,19,9.7,10,10.1,'FFFDFF')
    ellipse(cx+s*16,-12.5,4,4.2,10.2,'FFF7F1')
    # Upper eyeliner is a distinct geometry layer, still visible on closing.
    thick=[2,7,10,13,15,16,16,14,0]
    strip([*x[:-1],158],[a-2 for a in top],[a+b for a,b in zip(top,thick)],11,INK,'liner')
    if girl:
        mark([(118,40),(149,55),(136,36)],11.6,INK,'liner')
        mark([(131,32),(155,42),(142,24)],11.8,INK,'liner')
    browrise=(3,8,4,-4,7,4,3,6)[idx]+s*(6 if idx in (1,2,5) else 2)
    q=[21,35,70,102,122,141,156]
    baseline=[44+browrise,50+browrise,66+browrise,77+browrise,77,72,63]
    shadow=[v-11 for v in baseline]
    strip(q,shadow,baseline,4.4,deep,'brow')
    weights=(0,12,15,18,15,9,0) if girl else (0,16,22,22,17,10,0)
    strip(q,baseline,[a+b for a,b in zip(baseline,weights)],7.1,INK,'brow')
    if idx in (0,5) and s==1:
        mark([(94,78),(106,101),(113,102),(100,78)],9.3,skin,'brow')

def expressions(h,targets):
    """Named blend shapes on the original mesh. Test all strokes for finiteness."""
    from math import isfinite
    h.obj.shape_key_add(name='Basis',from_mix=False)
    for name in ('Smile','Blink','Focus'):
        key=h.obj.shape_key_add(name=name,from_mix=False)
        key.value=0.0
        moved=0
        for k,pairs in targets.items():
            if name not in pairs:continue
            position=pairs[name]
            delta=(position-h.v[k]).length
            assert isfinite(delta) and delta<.15
            moved+=delta>1e-5
            key.data[k].co=position
        assert moved>150

def head(body):
    h=Part(prefix+'Head',(0,-.013,1.448),body)
    portrait=idx in (1,4,7)
    def face(j,a,x,y,z):
        c=max(0,cos(a))
        # Lift the jaw under the ear while leaving the projection chart intact.
        if j<4:
            z+=max(0,-cos(a))*(.009,.013,.016,.008)[j]
        return x,y-.206*((1.-c)-(1.-c)**1.46),z
    # A narrow chin, angular jaw, wide cheek planes and a high forehead.
    w=.96 if portrait else 1.
    dark=mix(skin,'43132C',.52)
    warm=mix(skin,'FFC071',.49)
    rows=[(1.44,.029,.043,0,-.119,dark),(1.456,.066*w,.102,0,-.084,shade(skin,.92)),
          (1.489,.116*w,.144,0,-.054),(1.548,.178*w,.19,0,-.02),
          (1.604,.198,.21,0,-.004),(1.68,.203,.213,0,0),
          (1.773,.193,.193,0,-.003,shade(skin,.87)),
          (1.839,.156,.144,0,0),(1.883,.077,.068,0,0)]
    count=32
    h.lathe(rows,skin,count,face,ink=.0053)
    # Follow the exact front arcs of the skin, including the sides of the head.
    def surface(x,level,offset):
        z=1.63+level*.001
        x*=.001
        j=next(j for j in range(len(rows)-1) if rows[j][0]<=z<=rows[j+1][0])
        t=(z-rows[j][0])/(rows[j+1][0]-rows[j][0])
        def depth(i):
            a=h.v[i*count]+h.org
            for p in range(i*count+1,i*count+count//4+1):
                b=h.v[p]+h.org
                if b.x>=abs(x):return a.y+(b.y-a.y)*(abs(x)-a.x)/(b.x-a.x)
                a=b
            return a.y
        return Vector((x,depth(j)*(1-t)+depth(j+1)*t-offset*.001,z))
    def accent_mark(points,col,d=3):
        # Use the signed area of the entire brush stroke for concave shapes.
        signed=sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(points,points[1:]+points[:1]))
        inds=tuple(h.point(surface(x,z,d),col) for x,z in points)
        h.f.append(inds if signed>0 else inds[::-1])
    targets={}
    for s in (-1,1):
        def slash(poly,col,d=3):accent_mark([(s*x,y) for x,y in poly],col,d)
        # Graphic, two-tone ear and a fine hand-drawn inner helix.
        h.orb((s*.194,-.018,1.607),(.046,.046,.066),dark,11,6,-s*.32)
        h.orb((s*.201,-.023,1.608),(.042,.045,.061),skin,11,6,-s*.32)
        h.line([(s*.197,-.014,1.554),(s*.221,-.017,1.565),
                (s*.237,-.025,1.609),(s*.241,-.031,1.633),
                (s*.225,-.053,1.653),(s*.208,-.061,1.653)],
               (.0003,.0026,.004,.0035,.002,.0006),mix(skin,'FFA36D',.55),4)
        h.orb((s*.207,-.049,1.618),(.026,.022,.035),dark,8,4,-s*.32)
        h.line([(s*.188,-.061,1.63),(s*.209,-.068,1.645),(s*.223,-.066,1.638),
                (s*.224,-.066,1.622),(s*.204,-.068,1.606)],(.001,.005,.005,.004,.0002),warm,4)
        if portrait:
            h.orb((s*.21,-.061,1.563),(.014,.014,.015),accent,7,4)
            h.orb((s*.206,-.074,1.569),(.006,.003,.005),'FFF1A1',6,3)
        eye(h,s,surface,targets)
        # Tapering cheek planes, cross-hatching and a slash along the lower jaw.
        slash([(100,-44),(141,-35),(162,-13),(152,-43),(134,-54)],warm,3.6)
        slash([(110,-63),(148,-50),(115,-70)],mix(skin,warm,.7),3.8)
        slash([(155,-54),(147,-76),(121,-99),(74,-131),(128,-83)],dark,3.6)
        slash([(22,-157),(76,-138),(41,-161)],mix(skin,dark,.8))
        if idx in (1,2,5):
            for x,z,r in [(87,-48,3.9),(116,-50,4.3),(104,-64,3),(129,-58,3)]:
                slash([(x+r*cos(phi*TAU/6),z+r*sin(phi*TAU/6)) for phi in range(6)],
                      mix(INK,dark,.35),5.6)
        if (idx==0 and s==-1) or (idx==3 and s==1) or idx==4:
            for j in (0,1):
                x=106+14*j
                slash([(x,-51),(x+3,-49),(x+13,-68),(x+8,-66)],dark,5.1)
    # A small faceted nose with a true profile and a warm brush stroke.
    nose=[surface(x,z,d) for x,z,d in [(0,-3,1),(-12,-44,10),(-25,-64,3),
           (0,-75,6),(25,-64,3),(13,-48,9),(0,-57,24)]]
    for j,col in enumerate((skin,warm,dark,shade(dark,.95),shade(skin,.82),shade(skin,.88))):
        h.patch([nose[j],nose[(j+1)%6],nose[6]],col,(0,-1,0))
    h.line([nose[2],nose[3],nose[4]],(.001,.0032,.001),INK,4)
    targets.update(lips(h,surface))
    h.roots=len(h.v)
    scalp(h)
    h.finish()
    expressions(h,targets)
    # Keep the neck pivot fixed while narrowing the head and scaling all moving hair with it.
    face_scale=(.886,.91,.867,.88,.90,.863,.879,.895)[idx]
    h.obj.scale=(face_scale,face_scale+.01,face_scale+.027)
    hairdo(h)
    return h

def player(i):
    global idx, skin, shirt, shorts, accent, hair, root, prefix, rng, collection
    idx=i; prefix=f'P{i}_'
    collection=bpy.data.collections.new(f'P{i}')
    scene.collection.children.link(collection)
    skin=['BA603F','8A4835','D97E49','A05438','793F32','DC8658','743E30','B96742'][i]
    hair=['251A31','241A33','302039','271E34','241932','2D1D31','21182E','23172D'][i]
    shirt,shorts=WARDROBE[i][:2]
    accent=('E6AE53','FFBE31','E3AA61','F0CF92','F2AC48','FADB99','23DCBC','FFC32D')[i]
    rng=Random(28+i)
    root=Part('P'+str(i),(0,0,0)).finish()
    body=torso(root)
    for s,label in ((1,'L'),(-1,'R')):
        leg(body,s,label)
        arm(body,s,label)
    h=head(body)
    root.obj.location.x=((i-2.5) if i<6 else (-3.5 if i==6 else 3.5))*1.14
    return h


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
            for segment,lower,angles in (('Thigh','Shin',(*range(0,148,5),148)),
                                         ('Arm','Forearm',(-118,*range(-115,1,5)))):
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
                space.region_3d.view_distance=7.3
                space.region_3d.view_perspective='ORTHO'
    bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
        export_vertex_color='ACTIVE',export_texcoords=False,export_animations=False,
        export_morph=True,export_morph_normal=True,export_try_sparse_sk=True,
        export_lights=False,export_cameras=False,export_normals=True)
    studio_shader()
    bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'art/players.blend'),compress=True)
    buf=output.read_bytes()
    desc=json.loads(buf[20:20+struct.unpack_from('<I',buf,12)[0]])
    prim=[p for m in desc['meshes'] for p in m['primitives']]
    assert len(prim)==CAST_SIZE*11 and all('COLOR_0' in p['attributes'] for p in prim)
    nodes={node['name']:node for node in desc['nodes']}
    assert all('rotation' not in n for n in nodes.values())
    assert len(nodes)==CAST_SIZE*12 and len(desc['materials'])==1
    assert not desc['materials'][0].get('doubleSided',False)
    assert not desc.get('textures') and not desc.get('images')
    # Check the exported binary itself. Sparse glTF channels replace just
    # the affected rows of the default all-zero displacement array.
    def vectors(channel):
        acc=desc['accessors'][channel]
        assert acc['componentType']==5126 and acc['type']=='VEC3'
        def raw(view_id,offset,fmt,n):
            view=desc['bufferViews'][view_id]
            start=28+struct.unpack_from('<I',buf,12)[0]+view.get('byteOffset',0)+offset
            stride=struct.calcsize(fmt)
            assert view.get('byteStride',stride)==stride
            return struct.iter_unpack(fmt,buf[start:start+n*stride])
        def coords(a,n):return raw(a['bufferView'],a.get('byteOffset',0),'<fff',n)
        result=list(coords(acc,acc['count'])) if 'bufferView' in acc else [(0.,0.,0.)]*acc['count']
        if 'sparse' in acc:
            sparse=acc['sparse']
            ids=sparse['indices']
            fmt={5121:'<B',5123:'<H',5125:'<I'}[ids['componentType']]
            indices=raw(ids['bufferView'],ids.get('byteOffset',0),fmt,sparse['count'])
            prev=-1
            for (j,),v in zip(indices,coords(sparse['values'],sparse['count'])):
                assert prev<j<len(result)
                result[j]=v
                prev=j
        return result
    def check_shapes(key,expected):
        mesh=desc['meshes'][nodes[key]['mesh']]
        assert mesh['extras']['targetNames']==expected
        prim=mesh['primitives'][0]
        assert len(prim['targets'])==len(expected)
        assert not any(mesh.get('weights',[]))
        for target in prim['targets']:
            offsets=vectors(target['POSITION'])
            normals=vectors(target['NORMAL'])
            assert len(offsets)==len(normals)==desc['accessors'][prim['attributes']['POSITION']]['count']
            distances=[sum(x*x for x in p) for p in offsets]
            assert all(0<=d<.15**2 for d in distances)
            assert sum(d>1.e-10 for d in distances)>150
            assert all(0<=sum(x*x for x in n)<=4.001 for n in normals)
            if expected==['Grip']:
                # All weights leave the elbow and the grip solver's palm unchanged.
                base=vectors(prim['attributes']['POSITION'])
                assert all(d<1.e-12 for d,p in zip(distances,base) if p[1]>-.22)
                assert max(distances)>.045**2
        return mesh
    for i in range(CAST_SIZE):
        joints=['Body','Head','Hair','ThighL','ShinL','ArmL','ForearmL','ThighR','ShinR','ArmR','ForearmR']
        assert f'P{i}' in nodes
        check_shapes(f'P{i}_Head',['Smile','Blink','Focus'])
        for side in 'LR':
            check_shapes(f'P{i}_Forearm{side}',['Grip'])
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

    if not HERO:
        # Strict, repeatable colour keys for inspection of the drawn planes.
        # This graph only affects the .blend. PlayCanvas lights the GLB itself.
        def node(key,x,y):
            value=tree.nodes.new('ShaderNode'+key)
            value.location=(x,y)
            return value
        dot=node('VectorMath',-50,1180)
        dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=(-.46,-.66,.593)
        tree.links.new(geom.outputs['Normal'],dot.inputs[0])
        bands=node('ValToRGB',170,1180)
        palette=bands.color_ramp
        palette.interpolation='CONSTANT'
        palette.elements[0].position=0
        palette.elements[0].color=(.45,.31,.47,1.)
        palette.elements[1].position=.91
        palette.elements[1].color=(1.38,1.34,1.18,1.)
        palette.elements.new(.07).color=(.75,.61,.76,1.)
        palette.elements.new(.36).color=(1.07,1.01,1.05,1.)
        tree.links.new(dot.outputs['Value'],bands.inputs['Fac'])
        colored=node('MixRGB',490,1120)
        colored.blend_type='MULTIPLY'
        colored.inputs[0].default_value=1.
        tree.links.new(pigment.outputs['Color'],colored.inputs[1])
        tree.links.new(bands.outputs['Color'],colored.inputs[2])
        emission=node('Emission',720,980)
        tree.links.new(colored.outputs[0],emission.inputs['Color'])
        visible=node('MixShader',940,690)
        tree.links.new(path.outputs['Is Camera Ray'],visible.inputs[0])
        tree.links.new(shader.outputs[0],visible.inputs[1])
        tree.links.new(emission.outputs[0],visible.inputs[2])
        mix_shader.location=(1175,450)
        output.location=(1380,450)
        tree.links.new(visible.outputs[0],mix_shader.inputs[1])

def photo(i,running):
    """Pose the presentation sheet only. The exported rig remains at rest."""
    def rotate(obj,x=0,y=0,z=0):
        obj.rotation_euler=[v*pi/180 for v in (x,y,z)]
    def joint(name,*degrees):
        rotate(bpy.data.objects[f'P{i}_'+name],*degrees)
    root=bpy.data.objects[f'P{i}']
    keys=bpy.data.objects[f'P{i}_Head'].data.shape_keys.key_blocks
    pose=(0,1,2,3,4,5,2,4)[i]
    place=PHOTO_ORDER.index(i)-.5*(CAST_SIZE-1)
    if running:
        yaw=(72,87,51,-69,-84,-48)[pose]
        lead=('R','L','R','L','R','L')[pose]
        side=1 if lead=='L' else -1
        if i==6:yaw=64
        if i==7:yaw=-77
        pitch=(19,25,10,24,16,14)[pose]
        joint('Body',pitch,-side*4,side*8)
        joint('Head',-pitch*.59,side*3,-side*9-yaw*.13)
        joint('Hair',8.,2*side,-side*3)
        for label,s in [('L',1),('R',-1)]:
            front=lead==label
            if front:
                leg,shin,arm,elbow=[(-72,39,26,-71),(-85,55,38,-54),(-63,18,14,-75),
                                     (-82,59,23,-57),(-75,42,33,-60),(-40,32,27,-71)][pose]
            else:
                leg,shin,arm,elbow=[(2,72,-57,-70),(9,74,-68,-70),(6,39,-37,-72),
                                    (11,71,-55,-85),(22,54,-68,-60),(1,87,-38,-73)][pose]
            joint('Thigh'+label,leg,-s*4,-side*8)
            joint('Shin'+label,shin)
            joint('Arm'+label,arm,-s*11,-s*7 if not front else s*4)
            joint('Forearm'+label,elbow,0,-s*10)
        lift=(.028,.067,.016,.055,.025,.004)[pose]
        mood,closed,attentive=(0.,0.,(.91,.81,.67,1.,.92,.74)[pose])
    else:
        yaw=(16,-12,25,-18,9,-22)[pose]
        if i==6:yaw=-23
        if i==7:yaw=18
        bend=(5,-4,3,8,-4,3)[pose]
        joint('Body',bend,(4,7,-6,4,-6,-4)[pose],(-7,7,-5,4,5,-3)[pose])
        joint('Head',-bend*.6,(2,-8,-6,2,3,-3)[pose],-yaw*.61)
        joint('Hair',4.,3,3)
        # Opposite shifts of weight and different arm gestures, including celebrations.
        limbs=[((-19,14,14,-38),(-6,11,-29,-61)),
               ((-18,34,-3,-12),(-5,7,2,-9)),
               ((-1,10,18,-42),(-27,20,8,-21)),
               ((-36,26,-10,-31),(4,21,-31,-73)),
               ((-3,12,17,-64),(-22,35,5,-12)),
               ((-19,24,-21,-47),(-5,11,20,-69))][pose]
        spreads=((11,10),(136,124),(19,14),(20,15),(17,153),(6,24))
        if i==6:limbs=((-14,18,-17,-44),(-8,23,-24,-67))
        if i==7:limbs=((-18,36,16,-67),(-12,22,-23,-55))
        for j,(label,s) in enumerate([('L',1),('R',-1)]):
            leg,shin,arm,elbow=limbs[j]
            joint('Thigh'+label,leg,-s*(4+j),s*5)
            joint('Shin'+label,shin)
            spread=((17,10) if i==6 else (29,37) if i==7 else spreads[pose])[j]
            joint('Arm'+label,arm,-s*spread,s*3)
            joint('Forearm'+label,elbow,0,-s*12)
        lift=0
        mood,closed,attentive=[(.11,0,0),(.83,0,0),(.01,0,0),(0,0,.82),(.84,0,0),(.13,0,0)][pose]
        if i==6:mood,closed,attentive=(.05,0,.11)
        if i==7:mood,closed,attentive=(.54,0,.0)
    for j,label in enumerate(('L','R')):
        grip=bpy.data.objects[f'P{i}_Forearm'+label].data.shape_keys.key_blocks['Grip']
        grip.value=(.37+.25*(lead==label)) if running else ((.14,.24),(.04,.03),(.28,.52),(.84,.71),(.3,1.),(.1,.091))[pose][j]
    for key,value in zip(['Smile','Blink','Focus'],(mood,closed,attentive)):
        keys[key].value=value
    rotate(root,0,0,yaw)
    root.location=(place*(1.775 if running else 1.17),0,0)
    bpy.context.view_layer.update()
    feet=[bpy.data.objects[f'P{i}_Shin{side}'] for side in 'LR']
    floor=min((ob.matrix_world@vert.co).z for ob in feet for vert in ob.data.vertices)
    root.location.z+=lift-floor

def preview(path,sprint=None,faces=None):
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
    data.type='ORTHO'; data.ortho_scale=9.45
    cam=bpy.data.objects.new('Overview',data)
    scene.collection.objects.link(cam)
    cam.location=(0,-12,2.57)
    cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    scene.render.engine='CYCLES'
    scene.cycles.samples=6; scene.cycles.max_bounces=2
    scene.render.resolution_x=2880
    scene.render.resolution_y=790
    scene.render.resolution_percentage=100
    for running,target in enumerate((path,sprint)):
        if not target:continue
        for i in range(CAST_SIZE):
            photo(i,running)
        check_fit(range(CAST_SIZE),posed=True)
        if running:
            data.ortho_scale=14.22
            scene.render.resolution_x=3712
            scene.render.resolution_y=592
        scene.render.filepath=target
        bpy.ops.render.render(write_still=True)
    if faces:
        # A tight expression proof. Set only after all body/foot tests.
        for i in range(CAST_SIZE):
            photo(i,False)
            ob=bpy.data.objects[f'P{i}']
            head=bpy.data.objects[f'P{i}_Head']
            ob.location.x=(PHOTO_ORDER.index(i)-.5*(CAST_SIZE-1))*.81
            ob.location.z+=1.455-head.matrix_world.translation.z
            for side in ('L','R'):
                bpy.data.objects[f'P{i}_Arm{side}'].rotation_euler=(0,0,0)
        data.ortho_scale=6.48
        scene.render.resolution_x=3360
        scene.render.resolution_y=452
        cam.location=(0,-12,1.735)
        cam.rotation_euler=Vector((0,1,0)).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=faces
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    heads=[player(i) for i in range(CAST_SIZE)]
    # La peau et la tenue sont un seul patron par type de pièce. Les sommets
    # de la mâchoire sont partagés sans recouvrement avec la peau du torse.
    sys.path.insert(0,str(BASE/'scripts'))
    import os, patron
    jaws=[]
    for h in heads:
        jaws.append([(x,z,-y) for x,y,z in (v+h.org for v in h.v[64:96])])
    clothes=patron.assemble(jaws)
    check_fit(range(CAST_SIZE))
    export()
    if '--' in sys.argv: preview(*sys.argv[sys.argv.index('--')+1:])

    # Compiler la version livrée et importer aussi une copie modifiable dans Blender.
    import runpy, subprocess, tempfile
    subprocess.run(['node','--experimental-strip-types','scripts/clips.mjs'],cwd=BASE,check=True)
    compiler=['node',str(BASE/'scripts/motion-glb.mjs')]
    with tempfile.TemporaryDirectory() as tmp:
        patterns=Path(tmp)/'patrons.json'
        patterns.write_text(json.dumps(clothes))
        env=dict(os.environ,PG_COUTURE=str(patterns))
        subprocess.run(compiler,cwd=BASE,env=env,check=True)
        model=str(Path(tmp)/'editable.glb')
        subprocess.run(compiler+[model],cwd=BASE,env=env,check=True)
        sys.argv=['blender','--',model,str(BASE/'art/motion.blend')]
        runpy.run_path(str(BASE/'scripts/studio.py'),run_name='__main__')

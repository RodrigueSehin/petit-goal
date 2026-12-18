"""Petit Goal. Rebuild the six jointed characters with Blender 5.3, in background mode.

blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
Optional contact sheet: append -- /absolute/path/to/lineup.png
"""
from pathlib import Path
from math import pi, cos, sin, sqrt
from random import Random
import sys, json, struct
import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parents[1]
TAU = 2*pi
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
            colors=data.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
            colors.data.foreach_set('color_srgb',[v for rgb in self.c for v in (*rgb,1.)])
            data.materials.append(cloth)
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

# Each player wears a borrowed everyday tee. The numbers index GLB roots, not jerseys.
WARDROBE = [
  # tee,     shorts,   sneakers,  laces,    low socks, hems (tee, sleeves, shorts)
  ('078D94','B08454','EDD7AB','F5E9CE','E6D7C0',.869,1.087,.584),
  ('10B9AE','344668','C96438','FFE9BC','F9DBAB',.93,1.173,.641),
  ('0BA6BA','536565','282940','ECDABE','3F3841',.853,1.109,.537),
  ('EB4842','354165','F5D9AB','2E474E','E7CAB3',.863,1.139,.57),
  ('DB3557','BD7F40','254B52','EFD4B9','E5CCAE',.931,1.155,.615),
  ('FE5D47','637589','B14C39','FFDEB1','6D656A',.891,1.091,.555),
]

def torso(root):
    b=Part(prefix+'Body',(0,0,.91),root)
    b.lathe([(.852,.145,.057,0,0),(.89,.169,.098,0,.002),(.965,.147,.11,0,.002)],shorts,14)
    b.lathe([(1.33,.092,.083,0,0),(1.41,.074,.076,0,-.006,shade(skin,.88)),
             (1.56,.082,.079,0,-.018,shade(skin,.63))],skin)
    # Gradual sags, uneven edge and asymmetrical folds, cut separately for each shirt.
    hem=WARDROBE[idx][5]
    sw=(1,.93,1.01,1.06,.944,.983)[idx]
    seam_color=shade(shirt,.62)
    def cloth_fold(j,a,x,y,z):
        wave=max(0,min(1,(1.24-z)/.28))
        side=1 if idx in (1,3,5) else -1
        periodic=sin(4*a+idx)*.010+.008*sin(7*a+idx*.31)+.009*sin(3*a+idx*.77)
        # Wind catching the bottom of one side.
        flare=wave*(periodic+.011*sin(3*a+1.3*z*idx))
        gather=wave*max(0,side*sin(a))**2
        turn=max(0,min(1,(z-1.33)/.043))
        hang=turn*max(0,cos(a))**3
        return (x*sw+sin(a)*(flare*.64+.013*wave)-.008*side*wave,
                y-cos(a)*(flare*.76+.018*wave)-.036*hang+wave*.003,
                z+periodic*wave+.017*sin(2*a+idx)*wave+gather*(.047 if idx in (1,4) else .022)-.041*hang)
    collar=shade(shirt,.63 if idx in (0,2,4) else .78)
    b.lathe([(hem,.216,.156,0,.004,shade(shirt,.37)),
             (hem+.008,.221,.161,0,.004,seam_color),(hem+.017,.217,.16,0,.004,shirt),
             (hem+.069,.201,.149,0,0,shade(shirt,.95)),
             (hem+.087,.208,.148,0,0,shade(shirt,1.022)),
             (hem+.105,.198,.142,0,0,shade(shirt,.86)),
             (1.109,.199,.148,0,0),(1.245,.216,.152,0,0),(1.307,.218,.144,0,.002),
             (1.353,.209,.134,0,.005),(1.378,.155,.108,0,.004),
             (1.387,.115,.101,0,.003),(1.389,.111,.104,0,.002,shade(collar,.88)),
             (1.405,.089,.089,0,.002,collar),(1.41,.077,.079,0,0,shade(collar,.86))],shirt,24,cloth_fold,ink=.0036)
    # Draw loose fabric creases in a tint of the shirt, thinner at either end.
    for side in (-1,1):
        for k in range(2):
            a0=side*(1.192-.29*k+.124*idx)
            path=[]
            for m in range(5):
                t=m/4; a=a0-side*t*.69
                z=hem+.075-.013*t+.032*k+.02*sin(pi*t)
                path.append(cloth_fold(4,a,.213*sin(a),-.154*cos(a),z))
            b.line(path,(.0003,.0016,.0021,.0013,.0003),shade(shirt,.69),4)
    if idx==4:
        # A tucked corner at the hip.
        b.orb((-.186,-.058,.975),(.042,.043,.04),shirt)
        b.line([(-.183,-.05,.968),(-.219,-.093,.957),(-.239,-.084,.915)],
               (.018,.033,.003),shade(shirt,.89))
    return b.finish()

def leg(body,s,label):
    x=s*.092
    thigh=Part(prefix+'Thigh'+label,(x,0,.91),body)
    hem=WARDROBE[idx][7]
    thigh.lathe([(.427,.026,.03,x*1.33,-.012),(.47,.056,.064,x*1.33,-.016),
                 (.512,.06,.068,x*1.31,-.013), (hem,.069,.073,x*1.26,-.009,shade(skin,.83)),
                 (.69,.078,.089,x*1.21,0,shade(skin,.72)),
                 (.81,.084,.095,x,0,shade(skin,.63))],skin,12,ink=.003)
    def fit(j,a,x,y,z):
        k=min(1.,(.91-z)/.24)
        z+=k*(.014*sin(3*a+.421*idx)+.02*sin(a)*s+.006*sin(5*a))
        return (x+.008*k*sin(a)*sin(4*a+idx),y-.01*k*cos(a)*sin(4*a+idx),z)
    seam=mix(shorts,'261A30',.3)
    light=mix(shorts,'FFE2B1',.13)
    thigh.lathe([(hem,.104,.114,x*1.217,-.009,shade(seam,.62)),
                 (hem+.008,.11,.118,x*1.217,-.009,seam),
                 (hem+.026,.107,.116,x*1.217,-.009,light),
                 (hem+.035,.101,.11,x*1.217,-.009,shade(shorts,.91)),
                 (hem+.086,.105,.114,x*1.209,-.005),
                 (.791,.104,.111,x*1.086,.004),
                 (.87,.099,.089,x,.004,shade(shorts,.83)),
                 (.932,.073,.068,x*.94,.003,shade(shorts,.51))],shorts,16,fit,ink=.0038)
    thigh.line([(s*.212,.005,hem+.037),(s*.221,.003,hem+.099),
                (s*.207,.006,.815),(s*.19,.003,.898)],
               (.0024,.004,.003,.001),seam,5)
    if idx in (0,2,4):
        # Cargo side pocket with a folded flap.
        thigh.lathe([(.68,.019,.065,.205*s,.009,seam),(.7,.027,.076,.205*s,.009),
                    (.794,.023,.074,.2*s,.009)],shorts,8,ink=.0024)
        thigh.lathe([(.763,.029,.083,.202*s,.009,seam),(.77,.03,.083,.202*s,.009,light),
                     (.805,.026,.081,.201*s,.009)],shorts,8)
        thigh.orb((.231*s,.009,.777),(.005,.01,.01),seam,6,4)
    else:
        # Diagonal denim pocket and topstitching.
        thigh.line([(.13*s,-.106,.883),(.16*s,-.092,.845),
                    (.193*s,-.061,.82),(.206*s,-.033,.81)],(.002,.004,.004,.001),shade(shorts,.69),5)
        thigh.line([(.073*s,-.109,.707),(.126*s,-.119,.71),(.185*s,-.097,.678)],
                   (.0006,.003,.0008),shade(shorts,1.19),4)
    thigh.finish()
    x*=1.33
    tib=Part(prefix+'Shin'+label,(x,-.016,.475),thigh)
    tib.orb((x,-.015,.473),(.0575,.064,.059),skin,10,5)
    # Bare calves and low socks, with a warmer tint at the knee.
    tib.lathe([(.103,.037,.047,x,.022,shade(skin,.75)),
               (.168,.04,.047,x,.021),(.234,.046,.055,x,.019),
               (.33,.062,.067,x,.008),(.386,.058,.065,x,-.001),
               (.421,.055,.062,x,-.009,mix(skin,'A65039',.15)),
               (.466,.047,.058,x,-.015)],skin,12,ink=.003)
    sock=WARDROBE[idx][4]
    tip=(.167,.208,.173,.193,.16,.21)[idx]
    tib.lathe([(.081,.047,.055,x,.018),(tip-.02,.046,.055,x,.021),
               (tip-.012,.048,.054,x,.02,shade(sock,.82)),(tip,.048,.056,x,.019)],sock)
    sole='D8BB94'; boot=WARDROBE[idx][2]; lace=WARDROBE[idx][3]
    # Worn canvas sneakers, raised toe and a darker contact layer.
    def toe(j,a,x,y,z):return (x,y,z+.029*max(0,cos(a))**4+.006*max(0,-cos(a))**5)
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
    tib.finish()

def arm(body,s,label):
    a=Part(prefix+'Arm'+label,(s*.205,0,1.314),body)
    a.lathe([(1.002,.018,.022,s*.306,-.001),(1.03,.048,.048,s*.305,-.002),(1.068,.051,.054,s*.3,0),
             (1.131,.06,.061,s*.28,.001,shade(skin,.88)),(1.245,.061,.062,s*.25,.001,shade(skin,.69))],skin,12,ink=.002)
    h=WARDROBE[idx][6]
    def seam(j,angle,x,y,z):
        return x,y,z+s*(x-s*.262)*.243+.009*sin(angle*3+s+idx)
    end=.287-(h-1.09)*.3
    rolled=idx in (1,3,4)
    edge=mix(shirt,'FFE0BA',.12 if rolled else .022)
    a.lathe([(h,.082,.094,s*end,0,shade(shirt,.42)),(h+.009,.097,.108,s*end,0,shade(shirt,.87)),
             (h+.04,.1,.107,s*(end-.012),0,edge),(h+.046,.094,.103,s*(end-.012),0,shade(shirt,.75)),
             (h+.061,.098,.106,s*(end-.017),0),
             (1.31,.093,.109,s*.22,0),(1.35,.07,.091,s*.204,0),
             (1.38,.03,.038,s*.182,.003)],shirt,16,seam,ink=.0035)
    if rolled:
        a.lathe([(h+.032,.101,.114,s*(end-.009),0,shade(shirt,.73)),(h+.047,.105,.115,s*(end-.01),0,edge),
                 (h+.060,.103,.114,s*(end-.014),0,edge)],shirt,15,seam)
    a.finish()
    f=Part(prefix+'Forearm'+label,(s*.304,-.001,1.045),a)
    f.lathe([(.79,.031,.033,s*.346,-.096),(.84,.035,.038,s*.34,-.079),(.973,.052,.052,s*.324,-.023),
             (1.043,.05,.051,s*.305,0),(1.077,.027,.029,s*.301,0)],skin,10,ink=.0025)
    if s==(-1 if idx%2 else 1) and idx not in (0,4):
        for i,col in enumerate([accent,'F4CA80','39304B']):
            h=.823+.01*i
            f.lathe([(h,.04,.041,s*.344,-.088+.004*i),(h+.009,.04,.041,s*.343,-.085+.004*i)],col,10)
    f.orb((s*.345,-.103,.783),(.043,.048,.061),skin,9,5)
    for j in range(4):
        f.orb((s*.34,-.138+j*.023,.758+.005*abs(j-1)),(.029,.016,.033),skin,6,4)
    f.orb((s*.321,-.143,.791),(.025,.033,.034),skin,7,4)
    f.finish()

def scalp(h):
    # Immobile hair roots stay on the head when the tips swing.
    def hairline(j,a,x,y,z):
        c=cos(a)
        if j<2:
            z += .103*c+.054*max(0,c)**.65+.008*cos(4*a+idx*.74)
            y -= .024*max(0,c)
            if c<0:
                y*=1+.25*c if j==0 else 1-.024*c
                x*=1+.12*c if j==0 else 1-.01*c
                z-=.012*c
        return x,y,z
    h.lathe([(1.603,.197,.204,0,.003,shade(hair,1.28)),(1.63,.208,.211,0,.001),
             (1.795,.205,.213,0,-.007),(1.849,.179,.187,0,-.006),
             (1.898,.127,.136,0,0),(1.92,.044,.053,0,0)],hair,22,hairline)
    if idx in (1,4):
        for i in range(14):
            a=i*TAU/14
            h.line([(.181*sin(a),-.207*cos(a),1.731+.043*cos(a)),
                    (.197*sin(a),-.203*cos(a),1.789+.016*cos(a)),
                    (.177*sin(a),-.143*cos(a)+.002,1.857),
                    (.108*sin(a),.079-.078*cos(a),1.913),
                    (.053*sin(a),.133-.034*cos(a),1.916)],
                   (.016,.028,.033,.028,.013),shade(hair,rng.uniform(.93,1.37)),7)
    if idx==1:
        # Narrow knotted cotton scarf.
        h.lathe([(1.754,.214,.228,0,-.012,shade(accent,.72)),
                 (1.767,.222,.24,0,-.012),(1.79,.224,.246,0,-.012),
                 (1.801,.208,.226,0,-.012)],accent,22,
                lambda j,a,x,y,z:(x,y,z+.009*sin(a*2+.4)+.016*cos(a)))
        h.orb((.192,-.119,1.804),(.043,.035,.036),accent,8,5)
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
        if rng.random()<.40:
            path=[]
            for j in range(1,5):
                d=(points[j]-Vector((0,0,1.756))).normalized()
                axis=(points[min(j+1,4)]-points[j-1]).normalized()
                n=(d-axis*d.dot(axis)).normalized()
                path.append(points[j]+r*(0,.91,1.,.602,.006)[j]*n)
            h.line(path,(.0004,.0024,.0017,.0001),mix(c,'D19061',.22),4)
    def puff(center,radii,count=32,amplitude=.14):
        """A single softly lobed surface, plus loose bent coils at the silhouette."""
        center=Vector(center)
        lumps=[]
        for i in range(count):
            a=(i+rng.random()*.39)*TAU/1.618033988
            z=(i+rng.uniform(.1,.91))/count*2-1
            r=sqrt(1-z*z)
            lumps.append((Vector((sin(a)*r,cos(a)*r,z)),rng.uniform(.32,1.13)))
        def shell(d):
            high=max(h*(1.-21.*(1.-d.dot(axis))) for axis,h in lumps)
            wav=.022*sin(d.x*14+d.z*6)*cos(d.y*14+d.z*8)+.033*sin(9*d.z-3*d.x+8*d.y)
            reach=1+high*amplitude+wav
            return center+Vector([radii[i]*reach*d[i] for i in range(3)])
        rings=[]
        for j in range(22):
            lat=(j/21-.5)*pi*.978
            row=[]
            for i in range(40):
                a=i*TAU/40
                d=Vector((sin(a)*cos(lat),-cos(a)*cos(lat),sin(lat)))
                row.append(h.point(shell(d),shade(hair,1.134+.12*sin(lat)+.051*sin(4*a+.31*j))))
            rings.append(row)
        h.shell(rings)
        for i,(d,_) in enumerate(lumps):
            if d.z<-.56:continue
            p=shell(d)-d*.022
            t=d.orthogonal().normalized()
            u=t.cross(d).normalized()
            w=rng.uniform(.81,1.19)
            r=.053*w if idx==1 else .059*w
            c=shade(hair,rng.uniform(.94,1.27))
            # A C-shaped curl lies against the puff, catching the light at one edge.
            points=[p-u*r*.98-d*r*.65,p+t*r*.65-u*r*.6,
                    p+t*r*.85+u*r*.34+d*r*.15,p+u*r*.73+d*r*.19,
                    p-t*r*.62+u*r*.31,p-t*r*.58-u*r*.45-d*r*.18]
            h.line(points,(r*.44,r*.8,r*.82,r*.71,r*.46,.001),c,7)
            if i%3==0:
                strand=[p-d*.024,p+t*r+d*.023,p+t*1.28*r+d*.053+u*r*.72,
                         p+t*.44*r+d*.061+u*r,p+d*.053+u*r*.87,p+t*.25*r+d*.026+u*r*.31]
                h.line(strand,(.007,.006,.004,.0034,.0027,.0005),shade(c,1.33),5)
    if idx==0:
        # Long windswept locks, each curving outwards from the crown.
        h.orb((.0,.009,1.852),(.218,.212,.126),hair,16,8)
        for i in range(19):
            a=i*TAU/19
            s,c=sin(a),cos(a)
            tip=1.801-.085*c+.025*sin(7*a)
            stroke([(-.012,.05,1.936),(.12*s,.024-.105*c,1.947),
                    (.169*s-.021*c,-.172*c,1.893),
                    (.208*s-.045*c,-.211*c,1.815),
                    (.237*s-.031*c,-.234*c+.039,tip)],rng.uniform(.032,.064),hair)
        for i in range(9):
            x=(i-4)*.039
            k=rng.uniform(.75,1.17)
            stroke([(x*.55,-.08,1.842),(x*.85,-.109,1.894),
                    (x-.022,-.064,1.937),(x-.064,.014,1.973),
                    (x-.103,.126,1.967+.084*k*sin(i*2))],.047*k,hair)
    if idx==3:
        puff((-.016,.0,1.83),(.233,.207,.17),85,.15)
        for x,tip in [(-.118,1.719),(-.071,1.74),(.083,1.729)]:
            h.line([(x+.029,-.13,1.811),(x+.031,-.201,1.812),(x,-.226,1.783),
                    (x-.016,-.221,tip+.018),(x,-.217,tip),(x+.019,-.21,tip+.021)],
                   (.013,.03,.031,.02,.012,.0003),shade(hair,.964),7)
    if idx==5:
        h.lathe([(1.773,.201,.214,0,-.009),(1.842,.192,.202,0,-.009),
                 (1.896,.148,.169,0,.002),(1.928,.096,.105,0,.0),(1.939,.018,.018,0,0)],
                 mix(hair,'C17243',.25),21,lambda j,a,x,y,z:(x,y,z+.008*sin(a*6)))
        for j,n in enumerate((16,14,9)):
            for i in range(n):
                a=(i+rng.uniform(-.18,.18)+.43*j)*TAU/n
                s,c=sin(a),cos(a)
                reach=(.179,.134,.076)[j]+rng.uniform(-.008,.008)
                center=Vector((reach*s,-reach*c,(1.829,1.88,1.916)[j]+rng.uniform(-.017,.019)))
                t=Vector((c,s,rng.uniform(-.4,.56))); u=Vector((s*.54,-c*.54,.81))
                r=rng.uniform(.027,.044)
                col=mix(hair,'B76839',rng.uniform(.31,.69))
                h.line([center-u*r,center+t*r,center+u*r+t*r*.66,center+u*r*1.11-t*r*.48,
                        center-t*r*.88,center-u*r*.42],(.012,.031,.029,.028,.014,.002),col,7)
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
                h.line([(r*sin(a),-r*cos(a),height-.069),
                        (r*sin(a)+.023,-r*cos(a),height+.01),
                        ((r+.047)*sin(a)+.043,-(r+.047)*cos(a),height+.03),
                        ((r+.093)*sin(a)+.047,-(r+.095)*cos(a),height-.013),
                        ((r+.11)*sin(a)+.05,-(r+.108)*cos(a),tip+.025),
                        ((r+.108)*sin(a)+.046+tan,-(r+.102)*cos(a),tip-.008)],
                        (.028,.038,.043,.031,.021,.006),[c,c,c,c,'945139' if i%4==1 else c,'BE7A4A' if i%4==1 else c],7)
        for s in (-1,1):
            h.line([(.181*s,-.12,1.746),(.205*s,-.062,1.754),(.209*s,.007,1.729)],(.002,.005,.002),shade(skin,.8))
    if idx==1:
        h.orb((0,.12,1.927),(.077,.062,.045),'E79D45')
        puff((-.026,.221,1.979),(.155,.154,.131),58,.155)
        for s in (-1,1):
            stroke([(.136*s,-.142,1.838),(.17*s,-.15,1.797),(.191*s,-.15,1.702),
                    (.179*s,-.154,1.625),(.208*s,-.138,1.573)],.019,hair)
            stroke([(.193,-.121,1.803),(.227,-.126,1.817),(.237+s*.013,-.114,1.84+s*.019),
                    (.258,-.082,1.844+s*.029),(.293,-.054,1.835+s*.044)],.023,accent)
    if idx==4:
        h.orb((0,.157,1.919),(.092,.067,.052),'D89255')
        for side in (-1,1):
            h.line([(.126*side,-.169,1.779),(.161*side,-.167,1.714),(.174*side,-.153,1.616),
                    (.171*side,-.15,1.578),(.163*side,-.142,1.559),(.155*side,-.14,1.534)],
                   (.022,.019,.014,.017,.018,.009),[hair,hair,hair,accent,accent,hair])
        # Strongly asymmetric sweep, leaving room for the shoulder and torso.
        for i in range(13):
            a=TAU*i/13
            x=.121*sin(a)
            y=.081*cos(a)
            end=1.27+rng.random()*.22
            c=shade(hair,rng.uniform(.93,1.38))
            bead=accent if i in (3,7,8) else c
            h.line([(0,.175,1.916),(.02+x*.5,.212+y*.22,1.962),
                    (.044+x*.88,.314+y*.31,1.873),(.038+x,.354+y,1.756),
                    (x+.016,.338+y,1.579),(.063+x,.3+y,end+.124),(.11+x,.289+y,end+.049),
                    (.123+x,.282+y,end+.018),(.154+x,.265+y,end)],
                   (.023,.032,.036,.034,.032,.029,.023,.022,.005),[c,c,c,c,c,c,bead,bead,c])
    return h.finish()

def head(body):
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
        eye(.077,-.204,1.63,(.051,.013,.041 if girl else .034),'FFF7E9',12,6)
        eye(.072,-.214,1.629,(.026,.008,.032 if girl else .029),'462221' if idx!=4 else '4C3327',11,6)
        eye(.071,-.219,1.631,(.018,.006,.025),'160F1A',10,5)
        eye(.07-s*.007,-.225,1.643,(.006,.002,.007),'FFF9F0',6,4)
        h.line([(s*.027,-.208,1.637),(s*.05,-.211,1.66),
                (s*.093,-.205,1.669 if girl else 1.663),(s*.128,-.185,1.648),(s*.136,-.174,1.635)],
               (.0015,.005,.006,.006,.002),'22111B')
        if girl:
            h.line([(s*.107,-.201,1.663),(s*.128,-.194,1.656),(s*.145,-.178,1.666)],
                   (.005,.006,.001),hair)
        off=.011 if (s==1 and idx in (1,3,5)) else 0
        h.line([(s*.027,-.214,1.691+off),(s*.07,-.209,1.706+off),
                (s*.11,-.194,1.713+off),(s*.146,-.163,1.698+off)],
               (.004,.008,.008,.001) if girl else (.006,.012,.012,.002),hair,6)
    h.orb((0,-.207,1.576),(.028,.018,.021),shade(skin,1.07),9,5)
    for i in (-1,1):
        h.orb((i*.018,-.218,1.569),(.008,.004,.005),shade(skin,.73),6,3)
    sm=(.012,.025,.017,-.005,.019,.021)[idx]
    if idx in (1,2,5):
        for side in (-1.,1.):
            for x,z in [(.093,1.579),(.116,1.588),(.105,1.565),(.128,1.577)]:
                y=-.209+.198*(1-sqrt(max(0,1-(x/.191)**2)))**1.34
                h.orb((x*side,y,z),(.0031,.003,.0031),shade(skin,.61),5,3)
    if idx in (1,5):
        h.orb((0,-.206,1.525),(.036,.006,.012),'3D141B',10,4)
        h.line([(-.036,-.203,1.534),(-.023,-.212,1.531),(0,-.214,1.529),
                (.024,-.211,1.532),(.035,-.203,1.534)],(.002,.004,.005,.004,.002),'FFEFCC',6)
    h.line([(-.047,-.199,1.517+sm),(-.024,-.208,1.517),(.0,-.21,1.513),
            (.031,-.207,1.52),(.047,-.2,1.518+sm)],(.002,.004,.005,.004,.002),'35151B')
    h.line([(-.022,-.206,1.505),(0,-.21,1.505),(.021,-.206,1.505)],(.001,.004,.001),mix(skin,'E88072',.23))
    scalp(h)
    h.finish()
    hairdo(h)
    return h

def player(i):
    global idx, skin, shirt, shorts, accent, hair, root, prefix, rng, collection
    idx=i; prefix=f'P{i}_'
    collection=bpy.data.collections.new(f'P{i}')
    scene.collection.children.link(collection)
    skin=['985139','643728','A85C3C','87422E','5B3128','B56949'][i]
    hair=['20192A','261E2F','2F1E29','362231','211827','261E29'][i]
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

def preview(path):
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
    scene.cycles.samples=8; scene.cycles.max_bounces=2
    scene.render.resolution_x=1860
    scene.render.resolution_y=680
    scene.render.resolution_percentage=100
    scene.render.filepath=path
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for i in range(6): player(i)
    export()
    if '--' in sys.argv: preview(sys.argv[sys.argv.index('--')+1])

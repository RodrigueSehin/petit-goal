"""Génère le quartier fictif de Petit Goal. Depuis la racine du dépôt,
blender --background --factory-startup --python-exit-code 1 --python scripts/neighborhood.py

-- --preview /chemin/absolu/vue.png produit une vue de contrôle hors export.
"""
from pathlib import Path
from math import sin,cos,pi,sqrt
import bpy, random, sys
from mathutils import Vector as V

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'public/models/neighborhood.glb'
source=ROOT/'art/neighborhood.blend'
for f in [out,source]: f.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
random.seed(237)
rnd=random.uniform
pick=random.choice
scene=bpy.context.scene

# Toutes les couleurs sont codées en sRGB. Blender les convertit pour le glTF.
def color(value,scale=1):
    if isinstance(value,str): value=tuple(int(value[i:i+2],16) for i in (0,2,4))
    return tuple(min(255,max(0,round(ch*scale))) for ch in value)
def mix(a,b,f): return tuple(round(i*(1-f)+j*f) for i,j in zip(color(a), color(b)))
paint=bpy.data.materials.new("Pigments vernis mats")
if bpy.app.version < (5,0,0):paint.use_nodes=True
shader=paint.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.94
tint=paint.node_tree.nodes.new('ShaderNodeVertexColor')
tint.layer_name='Pigment'
tint.location=(-320,280)
paint.node_tree.links.new(tint.outputs[0],shader.inputs[0])
verts=[]; faces=[]; tints=[]; rounded=[]
def add(pts,polys,col,smooth=False):
    i=len(verts)
    for x,y,z in pts: verts.append((ox+x*cs-y*sn,oy+y*cs+x*sn,oz+z))
    faces.extend([tuple(i+k for k in p) for p in polys])
    rounded.extend([smooth]*len(polys))
    if type(col)==list: tints.extend([color(t) for t in col])
    else: tints.extend([color(col)]*len(pts))
def flush(name):
    if not verts: return
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    assert not mesh.validate(),name
    mesh.polygons.foreach_set("use_smooth",rounded)
    mesh.materials.append(paint)
    mesh.update()
    attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color_srgb',[x for col in tints for x in (col[0]/255,col[1]/255,col[2]/255,1.)])
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    verts.clear();faces.clear();tints.clear();rounded.clear()
    return ob
def frame(x=0,y=0,z=0,rot=0):
    global ox,oy,oz,cs,sn
    ox,oy,oz=x,y,z
    sn,cs=sin(rot),cos(rot)
frame()
fbox=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(x,y,z,w,d,h,c,grade=0):
    a,b,k=w/2,d/2,h/2
    pts=[(x-i*a,y-j*b,z+l*k) for l in [-1,1] for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]]
    add(pts,fbox,[color(c,1-grade)]*4+[color(c)]*4 if grade else c)
def strip(a,b,c,d,t):
    add([a,b,c,d],[(0,1,2,3)],t)
def face(x,y,z,w,h,c):
    strip((x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2),c)
def rod(start,end,r,tc,r2=None,n=5,cap=True):
    a,b=V(start),V(end); k=(b-a).normalized()
    u=k.cross(V((0,1,0)) if abs(k.y)<.9 else V((1,0,0))).normalized()
    v=k.cross(u)
    ring=[cos(i*2*pi/n)*u+sin(i*2*pi/n)*v for i in range(n)]
    sides=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    if cap: sides+=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    add([a+t*r for t in ring]+[b+t*(r2 if r2 is not None else r) for t in ring],sides,tc)
def cable(a,b,sag,r,col,nb=14):
    def at(f): return V(a).lerp(V(b),f)-V((0,0,sag*f*(1-f)*4))
    for i in range(nb): rod(at(i/nb),at((i+1)/nb),r,col,n=3,cap=False)
    return at
# Ellipsoïdes de feuillage, avec un dégradé peint de l'ombre au soleil.
def dome(x,y,z,sx,sy,sz,c,n=7,m=4,noise=.16):
    p=[(x,y,z-sz)];cols=[color(c,.62)];pol=[]
    for j in range(1,m):
        lat=pi*j/m-pi/2
        for i in range(n):
            az=2*pi*(i+.4*(j%2))/n
            q=cos(lat)*rnd(1-noise,1+noise)
            p.append((x+sx*q*cos(az),y+sy*q*sin(az),z+sz*(sin(lat)+rnd(-noise,noise)*.48)))
            cols.append(color(c,rnd(.95,1.04)*(.89+.22*sin(lat))))
            a=1+i+(j-1)*n;b=1+(i+1)%n+(j-1)*n
            if j==1: pol.append((0,b,a))
            else: pol.extend(((a-n,b-n,a),(b-n,b,a)))
            if j==m-1:pol.append((a,b,1+(m-1)*n))
    p.append((x,y,z+sz));cols.append(color(c,1.13))
    add(p,pol,cols,True)

cream='fff0bf';gold='ffb731';green='147961';teal='154944';red='d74a30';ink='283842'
pink='e78862';sky='739eaf';rust='b16343';wood='875438';iron='50414a';clay='c48458'
tiles=['c15936','9d4940','be6449','d56f43','c08264','67878d','769495']
walls=['edbc7d','ffd384','df976d','f8e2ae','67bba8','efa282','f4bb63','f9db9c']
dark=['264453','234449','373c43','285455','493e43']
# Lettrage original à la brosse plate, condensé et très légèrement incliné.
glyphs={
 'A':['01110','10001','10001','11111','10001','10001','10001'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],
 'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],
 'G':['01111','10000','10000','10111','10001','10001','01110'],
 'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],
 'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','11011','10101','10001','10001','10001'],
 'N':['10001','11001','11001','10101','10011','10011','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],
 'P':['11110','10001','10001','11110','10000','10000','10000'],
 'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],
 'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],
 'V':['10001','10001','10001','10001','01010','01010','00100'],
 'Z':['11111','00001','00010','00100','01000','10000','11111'],
 ' ':['00']*7}
def title(s,x,y,z,w,h,tc):
    a=w/(sum(len(glyphs[letter][0])+1.65 for letter in s)-1.65)
    b=h/7
    xp=x-w/2
    for letter in s:
        for i,bits in enumerate(glyphs[letter]):
            lead=-1
            for j,bit in enumerate(bits+'0'):
                if bit=='1' and lead<0:lead=j
                if bit=='0' and lead>=0:
                    x1=xp+(lead+.10*(6-i))*a
                    x2=xp+(j+.10*(6-i)+.26)*a
                    z1=z+(2.5-i)*b
                    strip((x1,y,z1),(x2,y,z1),(x2+a*.1,y,z1+b),(x1+a*.1,y,z1+b),tc)
                    lead=-1
        xp+=(len(glyphs[letter][0])+1.65)*a

def roof(w,d,z,c,rise=1.1,detail=True):
    # Toit à deux pentes, nervures intégrées de la tôle.
    a=w/2+.36;b=d/2+.38;h=z+rise
    add([(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(-a,0,h),(a,0,h)],
        [(0,3,2,1),(0,1,5,4),(4,5,2,3),(0,4,3),(1,2,5)],c)
    if not detail:return
    box(0,-b,z,.04+2*a,.1,.13,color(c,.77))
    box(0,0,h,2*a+.06,.17,.12,color(c,1.05))
    for i in range(int(w*1.8)):
        x=-a+i*.55+.17
        rod((x,-b,z),(x,0,h),.025,color(c,1.21),n=4,cap=False)
    for q in (-1,1):
        rod((q*a,-b,z),(q*a,0,h),.064,color(c,.84),n=4)
        rod((q*a,b,z),(q*a,0,h),.064,color(c,.84),n=4)
def win(x,y,z,w,h,trim,grille=True,shutters=False):
    face(x,y-.013,z,w+.15,h+.15,trim)
    face(x,y-.025,z,w,h,pick(dark))
    for q in (-1,1):
        xx=x+q*w*.24
        face(xx,y-.04,z+.1*w,w*.426,h*.64,pick(['4f8587','50727b','668c8c']))
        if shutters:
            box(x+q*w*.74,y-.09,z,.38*w,.12,h,teal)
            for a in range(4):face(x+q*w*.74,y-.162,z+h*(a-1.5)/4,.35*w,.044,green)
    box(x,y-.07,z-h/2-.06,w+.29,.23,.095,trim)
    if grille:
        for i in range(-2,3): face(x+i*w/6,y-.062,z,.018,h,ink)
        face(x,y-.066,z+.05,w,.035,ink)
def antenna(x,y,z):
    rod((x,y,z),(x,y,z+1.58),.028,iron)
    rod((x-.52,y,z+1.48),(x+.52,y,z+1.48),.024,iron)
    for n in range(-3,4): rod((x+n*.15,y-.33,z+1.48),(x+n*.15,y+.33,z+1.48),.019,iron,cap=False)
def house(x,y,w,d,levels=1,rot=0,wall=None,rc=None,detail=1,base=0,balcony=True,flat=False):
    frame(x,y,base,rot)
    wall,rc=wall or pick(walls),rc or pick(tiles)
    if not detail:
        wall=mix(wall,'648c8f',.15)
        rc=mix(rc,'628286',.18)
    trim=pick([cream,'fff5d7',color(wall,1.19)])
    a=w/2;b=d/2
    lh=3.17;h=lh*levels
    box(0,0,h/2-.15,w,d,h+.3,wall,.16)
    box(0,0,.38,w+.04,d+.07,.78,mix(wall,rust,.52),.1)
    box(0,0,h-.085,w+.09,d+.09,.15,trim)
    if flat:
        box(0,0,h+.1,w+.46,d+.46,.22,trim)
        box(0,0,h+.36,w,d,.33,color(wall,.96))
        rod((.22*w,0,h+.28),(.22*w,0,h+1.71),.7,ink,n=10)
        for l in [.52,.92,1.32,1.6]:
            rod((.22*w,0,h+l),(.22*w,0,h+l+.06),.726,'4b6265',n=10,cap=False)
    else: roof(w,d,h,rc,w*.12,bool(detail))
    count=max(2,round(w/2.6))
    for level in range(levels):
        z=level*lh
        if level:box(0,0,z,w+.12,d+.12,.14,color(wall,.8))
        patio=detail and level==1 and balcony
        if patio:
            box(0,-b-.53,z,w+.15,1.19,.21,trim)
            for k in [-1,1]:
                box(k*(a-.19),-b-.99,z/2,.24,.24,z,trim)
                box(k*(a-.19),-b-.99,z+.52,.13,.14,.87,teal)
            for j in range(int(w*3.5)):
                box(-a+.14+j*.285,-b-1.095,z+.61,.048,.05,1,teal)
            for l in [.23,1.10]:box(0,-b-1.1,z+l,w,.085,.068,teal)
        for j in range(count):
            xx=(j-(count-1)/2)*w/count
            if j==count//2 and (level==0 or patio):
                face(xx,-b-.021,z+1.15,1.32,2.3,trim)
                face(xx,-b-.038,z+1.10,1.14,2.19,pick(dark))
                if detail:
                    face(xx-.16,-b-.053,z+1.06,.73,2.11,pick([wood,teal,rust]))
                    face(xx-.16,-b-.066,z+1.47,.54,.76,'284a50')
                    box(xx,-b-.21,z+.05,1.56,.54,.1,'b79a77')
            elif detail:win(xx,-b,z+1.72,1.22,1.33,trim,True,j==0 and count>=3 and not patio)
            else:
                face(xx,-b-.035,z+1.68,1.1,1.34,mix(pick(dark),'678f90',.41))
                face(xx,-b-.055,z+1.016,1.29,.097,trim)
                face(xx,-b-.069,z+1.83,.091,1.01,mix(wall,teal,.39))
                face(xx,-b-.062,z+2.08,.93,.11,'89a8a6')
        for side in (-1,1):
            for q in (-1,1):
                box(side*(a+.026),q*d*.216,z+1.65,.066,1.08,1.29,pick(dark))
                if detail:
                    box(side*(a+.06),q*d*.216,z+1.02,.21,1.2,.11,trim)
                    box(side*(a+.073),q*d*.216,z+1.72,.044,.051,1.1,cream)
    if detail and rnd(0,1)<.63:antenna(-w*.23,-.3,h+(0 if flat else w*.12))
    if not detail:
        if round(3*x+y)%4==0:antenna(.3*w,0,h+w*.12)
        if round(x+y)%3==0:
            rod((-w*.16,-.59,h),(-w*.16,-.59,h+1.42),.535,'364b4c',n=8)
            for z in [h+1.02,h+1.31]:
                rod((-w*.16,-.59,z),(-w*.16,-.59,z+.06),.55,'4f6162',n=8,cap=False)
        if levels>1 and abs(x)<23:
            for k in [-1,1]:
                xx=k*(count-1)*w/(count*2)
                box(xx,-b-.166,lh+2.45,1.35,.5,.082,color(rc,1.21))
                if round(x)%2:
                    box(xx,-b-.233,lh+1.1,1.6,.6,.11,color(trim,.91))
                    for n in range(-2,3):box(xx+n*.36,-b-.477,lh+1.41,.044,.045,.61,ink)
                    box(xx,-b-.477,lh+1.7,1.53,.062,.046,ink)
    frame()

def awning(x,y,z,w,d,h,tone,count=11):
    shade=color(tone,.76)
    for j in range(count):
        col=tone if j%2==0 else cream
        a=x-w/2+w*j/count;b=a+w/count
        strip((a,y-d,z-h),(b,y-d,z-h),(b,y,z),(a,y,z),col)
        add([(a,y-d,z-h),(a,y-d,z-h-.14),(a+.08,y-d,z-h-.22),
             (b-.08,y-d,z-h-.22),(b,y-d,z-h-.14),(b,y-d,z-h)],[(0,1,2,3,4,5)],color(col,.92))
    for s in (-1,1):
        edge=x+s*(w*.5-.11)
        rod((edge,y-d+.07,-.15),(edge,y-d+.07,z-h),.056,shade,n=5)
        rod((edge,y-d+.07,z-h),(edge,y,z),.042,shade,n=4)

def crate(x,y,z,w,c,veg=None):
    box(x,y,z+.172,w,.53,.34,color(c,.71))
    for j in range(3):box(x,y-.268,z+.058+.117*j,w,.038,.08,c)
    for q in (-1,1):box(x+q*(w/2-.035),y,z+.192,.085,.61,.382,c)
    if veg:
        for i in range(4):
            for j in range(2):
                dome(x+(i-1.5)*w*.21,y-.11+.20*j,z+.38+rnd(-.03,.05),
                    .11,.11,.12,color(veg,rnd(.75,1.19)),5,3,.04)

def boutique():
    frame(8.35,17.52,0,-.062)
    w=7.52; b=2.56; a=w/2; y=-b
    box(0,0,2.11,w,b*2,4.28,'ffcf7a',.14)
    box(0,0,.52,w+.05,b*2+.07,1.1,teal,.22)
    box(0,-b-.9,.05,w+.25,1.92,.13,'b88b69')
    box(0,-b-.06,1.10,w,.12,.11,cream)
    roof(w,b*2,4.22,'c55534',1.02,True)
    for i in (-1,1):
        box(i*(a-.12),y-.047,1.67,.21,.19,3.34,red)
        box(i*3.78,.6,1.69,.13,1.47,1.64,'30444a')
        box(i*3.85,.6,.85,.19,1.69,.09,cream)
        for j in range(-2,3):box(i*3.87,.6+j*.26,1.67,.035,.028,1.59,teal)
    # Tables, rangées de bouteilles, porte ouverte et caisses.
    box(.99,y-.085,1.74,4.44,.17,1.82,'523c35')
    face(.99,y-.18,1.76,4.23,1.59,'302e33')
    for j in range(3):
        z=1.04+j*.485
        box(1.02,y-.21,z,4.33,.18,.065,wood)
        for k in range(17):
            h=rnd(.23,.38);xx=1.04+(k-8)*.234
            cc=pick(['6d9258','f29d41','c94025','d7c269','da8952','477a5e'])
            face(xx,y-.222,z+h/2,.139,h*.76,cc)
            face(xx,y-.228,z+h*.94,.074,h*.24,color(cc,1.2))
            face(xx,y-.235,z+h*.44,.13,h*.27,cream)
    face(-2.37,y-.10,1.38,1.84,2.53,teal)
    face(-2.37,y-.14,1.36,1.62,2.47,'292f35')
    face(-2.94,y-.17,1.36,.48,2.47,'478272')
    box(1,y-.47,.615,4.54,.72,1.04,'0e7564',.3)
    box(1,y-.48,1.16,4.7,.9,.115,cream)
    for xx in (-.3,1.05,2.4):
        crate(xx,y-.49,1.18,1.02,'bb804d',pick(['e83926','d9b733','b3c043']))
    crate(2.8,y-1.31,.12,.81,'d09955')
    crate(2.8,y-1.31,.49,.81,'c47938','e94827')
    crate(1.8,y-1.31,.12,.81,'c58339','f2a036')
    # Peinture de l'enseigne. Les lettres font partie du maillage.
    box(0,y-.47,3.98,w+.19,.26,1.24,'1d5047')
    face(0,y-.606,3.98,w-.02,1.05,'fcdda3')
    for s in (-1,1):
        face(0,y-.627,3.98+s*.449,w-.23,.042,red)
        for j in [-1,0,1]: face(s*(3.16+.08*abs(j)),y-.626,3.98+j*.162,.41-.14*abs(j),.066,red)
    title('CHEZ MADO',-.015,y-.635,3.975,5.32,.656,'0c5349')
    awning(0,y-.08,3.35,7.67,2.11,.59,'ec5833',13)
    # Congélateur glaces et petite ardoise.
    box(-2.29,y-1.22,.53,1.6,.71,.82,'359e9a')
    box(-2.29,y-1.22,.96,1.65,.76,.13,cream)
    title('GLACES',-2.29,y-1.595,.535,1.25,.26,cream)
    for q in (-1,1):box(-.34+.47*q,y-2.18,.58,.056,.081,1.16,wood)
    box(-.34,y-2.17,.71,1.02,.077,.91,'bd8036')
    face(-.34,y-2.214,.71,.912,.79,'1a4942')
    for j in range(4):face(-.34,y-2.23,.91-j*.14,.59 if not j else rnd(.31,.55),.034,cream if j else gold)
    frame()

def wall(x1,y1,x2,y2,h,c='dfb987',paint=False):
    w=sqrt((x2-x1)**2+(y2-y1)**2)
    from math import atan2
    frame((x1+x2)/2,(y1+y2)/2,0,atan2(y2-y1,x2-x1))
    box(0,0,h/2-.12,w,.22,h+.24,c,.18)
    box(0,0,h+.035,w,.29,.11,color(c,1.19))
    box(0,0,.105,w,.25,.22,color(c,.72))
    n=max(1,round(w/3.25))
    for j in range(n+1):
        xx=(j/n-.5)*w
        box(xx,0,h/2,.32,.32,h+.14,color(c,.89),.1)
        box(xx,0,h+.128,.393,.39,.108,color(c,1.09))
    for i in range(int(w*1.6)):
        xx=rnd(-.47,.47)*w;z=rnd(.23,h-.09)
        face(xx,-.12,z,rnd(.06,.29),rnd(.036,.092),color(c,rnd(.785,.93)))
    if paint:
        for j in range(n):
            a=w/n;xx=(j+.5)*a-.5*w
            face(xx,-.129,h*.55,a-.32,h*.68,'147268')
            for k in (-1,0,1):
                u=xx+k*a*.25;v=h*.55
                strip((u-a*.142,-.14,v),(u,-.14,v-h*.28),(u+a*.142,-.14,v),(u,-.14,v+h*.28),cream)
                strip((u-a*.073,-.152,v),(u,-.152,v-h*.15),(u+a*.073,-.152,v),(u,-.152,v+h*.15),red)
    frame()
def linewash(x,y,w,z):
    for xx in (x-w/2,x+w/2):
        rod((xx,y,0),(xx,y,z+.18),.058,wood,n=5)
    at=cable((x-w/2,y,z),(x+w/2,y,z),.19,.014,ink)
    for i in range(6):
        base=at((i+.5)/6)
        xx,yy,hh=base.x,base.y,base.z
        col=pick([cream,red,'60b5c6',gold,'22725d'])
        k=w/6*.89
        face(xx,yy,hh-.34,k*.78,.74,col)
        face(xx,yy-.01,hh-.12,k,.23,col)
        if i%3==0:face(xx,yy-.02,hh-.45,k*.76,.12,cream)
def bench(x,y,rot):
    frame(x,y,0,rot)
    for i in (-1,1):
        box(i*1.15,0,.234,.15,.37,.47,wood)
    for j in (-1,1):box(0,j*.117,.488,2.75,.214,.091,'bb8152')
    frame()

# Le tissu urbain le plus proche, de l'autre côté de la touche.
house(-11.5,18.14,8.6,6.6,2,.104,'e9a572','a74130',flat=False)
house(-4.45,18.0,5.15,5.6,1,-.128,'5dbaab','6e777f')
frame(-4.45,18.0,0,-.128)
awning(0,-2.82,2.92,4.45,1.27,.46,'148b70',9)
frame()
house(-20.8,17.65,7.91,6.22,1,.227,'ffc667','bd6e47')
house(16.46,18.1,7.35,6.8,2,-.201,'86bcac','576a76',flat=True)
house(24.21,16.48,6.43,6.91,1,-.23,'f2b378','bc5230')
flush('01 • Habitations de la place')
boutique()
flush('02 • Chez Mado')
wall(-18.6,11.35,-8.19,11.31,.97,'cea87f',True)
wall(-7.12,11.46,-3.45,11.51,.73,'e6b16d')
wall(12.65,11.61,18.7,11.24,.92,'d39e72',True)
wall(18.7,11.24,18.77,.82,.948,'ddae75')
wall(18.77,-1.14,18.59,-6.25,.94,'ddae75')
wall(-18.52,-6.51,-18.66,3.48,.94,'d6a682')
wall(-18.66,5.68,-18.61,11.35,.942,'d6a682')
bench(-1.37,11.46,.07)
bench(-10.34,12.09,.09)
bench(3.86,11.49,.115)
linewash(-12.3,12.89,5.49,2.21)
linewash(16.38,13.14,4.59,2.44)
flush('03 • Murets et bancs')
for side in [-1,1]:
    house(side*24.9,7.57,7.71,6.15,2,-side*1.381,pick(walls),pick(tiles),flat=side<0)
    house(side*24.2,-1.67,8.76,5.53,1,-side*1.44,pick(walls),pick(tiles))
flush('04 • Ailes de la place')

# La montée centrale laisse une échappée vers les collines.
# Aucun sommet ne pénètre sur le terrain de foot.
for j in range(8):
    y=15+3*j;z=j*.58
    startC='c98e5d' if not j else 'c88e62'
    strip((-1.71+.5*j,y,z-.01),(4.24+.5*j,y,z-.01),(4.74+.5*j,y+3,z+.57),(-1.21+.5*j,y+3,z+.57),
          [color(startC,.79),color(startC,.88),color('c88e62',.88),color('c88e62',.79)])
    for xx in (-.84,1.77):
        a=xx+.5*j
        b=a+1.61
        strip((a,y,z-.002),(b,y,z-.002),(b+.50,y+3,z+.578),(a+.5,y+3,z+.578),'c58a5e')
    for i in range(4):
        yy=rnd(.05,.87);xx=rnd(-1.28,3.95)+.5*(j+yy)
        dz=z+yy*.58+.012
        strip((xx,y+yy*3,dz),(xx+.32,y+yy*3,dz),(xx+.32,y+yy*3+.19,dz+.037),(xx,y+yy*3+.19,dz+.037),'e5a778')
for j in range(5):
    k=1.15*j
    house(-4.81+1.12*j,23.79+j*6.4,5.64,5.91,pick([1,2]),.16,detail=0,base=k+.51)
    house(9.22+1.09*j,23.8+j*6.4,5.87,6.43,pick([1,2]),-.15,detail=0,base=k+.53)
    for s in (-1,1):
        box(1.71+s*13.02+1.09*j,23.7+j*6.4,k-1.75,19.91,6.48,4.3,'aa795a')
for s in (-1,1):
    for j in range(4):
        house(s*(12.5+7.65*j),25+rnd(-1.5,1.5),6.61,5.72,pick([2,2,3]),rnd(-.2,.2),detail=0)
        house(s*(14.3+j*8.52),33+rnd(-1.5,1.5),7.51,6.15,pick([2,3]),rnd(-.2,.2),detail=0,base=2.08)
        house(s*34.5,-2.4+j*7.39,6.49,6.72,pick([1,2,3]),-s*1.32,detail=0)
flush('05 • Quartier en pente')

# Les couleurs d'une même frondaison suivent l'exposition au soleil.
shadowgreen=['24554a','195941','286647','315f3c']
lowleaf=['3b7c40','346b3d','447e49','2c7749']
sleaf=['689636','6ba13b','739e3c','67a64c']
highleaf=['91bb49','a3bc42','b1c64c','9cc444']
def leaf(a,b,k,t,arc=.15,steps=5):
    start=V(a);end=V(b)
    perp=(end-start).cross(V((0,0,-1))).normalized()
    stripL=[];stripR=[];vein=[]
    for i in range(steps+1):
        f=i/steps; rad=sin(pi*f)**.76
        pt=start.lerp(end,f)+V((0,0,arc*rad))
        offset=V((0,0,rad*k*.315))
        stripL.append(pt+perp*rad*k*rnd(.78,1.04)-offset)
        stripR.append(pt-perp*rad*k*rnd(.78,1.04)-offset)
        vein.append(pt)
    # Faces en rubans, avec une arête claire au milieu.
    for i in range(steps):
        c1,c2=color(t,.79+i/steps*.32),color(t,.93+i/steps*.23)
        if i==0:
            add([vein[i],vein[i+1],stripL[i+1]],[(0,1,2)],c1)
            add([vein[i],stripR[i+1],vein[i+1]],[(0,1,2)],c2)
        elif i==steps-1:
            add([vein[i],vein[i+1],stripL[i]],[(0,1,2)],c1)
            add([vein[i],stripR[i],vein[i+1]],[(0,1,2)],c2)
        else:
            strip(vein[i],vein[i+1],stripL[i+1],stripL[i],c1)
            strip(vein[i],stripR[i],stripR[i+1],vein[i+1],c2)

def crown(x,y,z,r,n=14,details=True):
    dome(x,y,z,r,r*.88,.69*r,pick(shadowgreen),8,5)
    for j in range(n):
        a=j*2.4
        lat=j/n
        f=.89-.56*lat*lat
        qx=x+cos(a)*r*f
        qy=y+sin(a)*r*f
        qz=z+r*(lat-.24)
        sc=r*rnd(.41,.67)
        base=pick(lowleaf if lat<.26 else sleaf if lat<.7 else highleaf)
        bright=color(base,rnd(.86,1.08))
        dome(qx,qy,qz,sc,sc*.95,sc*.71,bright,7,4)
        if details:
            # Touches de couleur sur les bords. Le générateur est local pour
            # que le nombre de feuilles ne modifie pas le reste du village.
            rng=random.Random(round((qx+qy+qz)*130))
            for j in range(12):
                ph=rng.uniform(0,2*pi)
                la=rng.uniform(-.58,1.22)
                dx,dy=cos(ph),sin(ph)
                here=V((qx+dx*sc*cos(la)*.94,qy+dy*sc*cos(la)*.94,qz+sc*.7*sin(la)))
                scale=rng.uniform(.092,.197)*sc
                outward=V((dx,dy,rng.uniform(-.86,.87)))*scale
                half=V((-dy,dx,.31))*scale*.7
                lgt=1.08+.18*sin(la)
                add([here-outward*.72,here+half,here+outward,here-half],[(3,2,1,0)],
                    [color(bright,lgt*.87),color(bright,lgt),color(bright,lgt*1.13),color(bright,lgt)])
            for u in range(5):
                ph=rnd(-pi,pi)
                cx=qx+cos(ph)*sc*.89
                cy=qy+sin(ph)*sc*.89
                cz=qz+sc*rnd(-.1,.55)
                e=rnd(.076,.19)*sc
                add([(cx-e,cy,cz),(cx,cy+e*.29,cz-e*.35),
                     (cx+e,cy-.08,cz+e*.52),(cx+.16*e,cy,cz+e*.71)],
                    [(0,1,2,3)],color(bright,rnd(.95,1.37)))
def mango(x,y,h,r,quality=1):
    tx=rnd(-.55,.55);ty=rnd(-.3,.3)
    p=(x+tx,y+ty,h*.39);q=(x+tx*1.3,y+ty*1.4,h*.62)
    rod((x,y,-.08),p,r*.125,'654631',r*.066,7)
    rod(p,q,r*.073,'815335',r*.048)
    for i in range(4):
        a=i*pi*.5+.5
        u=(x+tx+r*.32*cos(a),y+ty+r*.36*sin(a),h*rnd(.54,.61))
        v=(x+tx+r*.73*cos(a),y+ty+r*.69*sin(a),h*rnd(.63,.72))
        rod(p,u,r*.05,'684331',r*.036,6)
        rod(u,v,r*.037,'63472d',r*.017,5)
        crown(*v,r*.535,8 if quality else 4,bool(quality))
    crown(*q,r*.89,15 if quality else 9,bool(quality))
    crown(x+tx*.6,y+ty,h*.834,r*.57,9 if quality else 5,bool(quality))
    if quality:
        for i in range(13):
            a=rnd(0,pi*2);l=rnd(.67,1.15)*r
            qx=x+tx+cos(a)*l;qy=y+ty+sin(a)*l
            qz=h*rnd(.51,.68)
            rod((qx,qy,qz),(qx,qy,qz-.33),.012,wood,n=3)
            dome(qx,qy,qz-.36,.054,.048,.09,pick(['cbb92e','dee163','f3b641']),5,3)
def banana(x,y,h,r):
    shift=rnd(-.34,.34)
    tip=V((x+shift,y,h*.66))
    rod((x,y,0),tip,r*.116,'86903e',r*.07,6)
    for j in range(11):
        a=j*2.4
        f=rnd(.82,1.16)*r
        target=tip+V((cos(a)*f,sin(a)*f,h*(-.23+j*.058)))
        leaf(tip,target,r*rnd(.125,.225),pick(sleaf+lowleaf),r*.41,6)
    for j in range(3):
        a=rnd(0,2*pi)
        leaf(tip,tip+V((r*.4*cos(a),r*.4*sin(a),h*.4)),r*.12,pick(highleaf),r*.12,4)
def palm(x,y,h,r,seed=0):
    anchor=V((x,y,-.2))
    stem=V((x+rnd(-.75,.75),y+rnd(-.44,.44),h*.49))
    tip=V((x+rnd(-.35,.35),y+rnd(-.25,.25),h))
    rod(anchor,stem,.28,'77563f',.155,8)
    rod(stem,tip,.163,'856047',.178,8)
    for j in range(8):
        t=stem.lerp(tip,j/8)
        rod(t,t+V((0,0,.092)),.187,'674936',.17,7,False)
    for i in range(12):
        az=i*2.4+seed
        cir=V((cos(az),sin(az),0))
        up=V((0,0,1))
        wing=V((-sin(az),cos(az),0))
        s=r*rnd(.74,1.15)
        rise=rnd(.23,.39)
        fall=(i*.12-1)*s
        def at(t):return tip+cir*s*t+up*(s*sin(pi*t)*rise+t*fall)
        for k in range(7):
            p=at(k/7);q=at((k+1)/7)
            rod(p,q,.026,'649544',n=3,cap=False)
            for side in (-1,1):
                fan=(.17+.11*sin(pi*k/7))*s*rnd(.8,1.1)
                feather=(wing*side*.75+cir*.6-up*.43)*fan
                add([p,q,q+feather-cir*.025*s,p+feather*.91+cir*.036*s],[(0,1,2,3)] if side>0 else [(3,2,1,0)],pick(lowleaf if i<3 else sleaf))
    for j in range(-2,3):
        dome(tip.x+j*.112,tip.y-.12,tip.z-rnd(.12,.5),.16,.16,.21,'8b792a',5,3)
def hedge(x,y,h,w,flowers=False):
    dome(x,y,h*.31,w*.67,w*.45,h*.61,pick(shadowgreen),7,3)
    for j in range(6):
        a=j*2.4;k=rnd(.16,.3)*w
        px=x+cos(a)*w*.48;py=y+sin(a)*w*.36;pz=h*rnd(.32,.69)
        dome(px,py,pz,k,k*.8,.5*h,pick(lowleaf+sleaf),6,3,.24)
        if flowers:
            for i in range(5):
                q=(px+rnd(-k,k),py-k*.67,pz+rnd(0,.52)*h)
                dome(*q,.092,.075,.099,pick(['dc2c52','ed3554','ff9279','ff7c56']),4,2,.08)
    for i in range(8):
        a=rnd(-pi,pi)
        leaf((x,y,0),(x+cos(a)*w*.72,y+sin(a)*w*.67,h*rnd(.43,.85)),
             w*.073,pick(sleaf+highleaf),h*.34,3)

mango(15.69,13.36,7.81,2.96)
mango(-7.91,12.82,6.31,2.72)
mango(-18.38,12.89,8.32,3.62)
flush('06 • Manguiers de la place')
mango(19.83,3.76,7.96,3.23,0)
mango(-20.14,-.59,7.63,2.76,0)
mango(21.44,13.57,7.54,3.38,0)
flush('07 • Manguiers des ailes')
palm(3.29,17.81,7.14,2.64)
palm(-1.96,18.39,5.52,2.09,2.8)
palm(14.81,16.25,9.82,2.52,.51)
palm(-16.32,15.89,8.74,2.86,.2)
palm(20.84,-3.78,8.56,2.41,.77)
flush('08 • Palmiers')
for x,y in [(-16.7,12.6),(-6.85,13.31),(3.52,14.25),(12.58,15.62),(20.16,9.14),(-20.15,6.8),(20.18,-4.36)]:
    banana(x,y,rnd(2.91,4.11),rnd(1.2,1.74))
    banana(x-.55,y-.63,rnd(1.9,2.42),1.17)
flush('09 • Bananiers')
for i,(x,y) in enumerate([(-17.69,12.01),(-14.64,11.82),(-9.28,11.93),(-6.53,12.05),(-5.31,12.04),(-4.19,12.51),
              (3.29,12.64),(12.76,12.44),(13.74,12.38),(16.75,11.94),(18.04,11.94),(19.57,8.82),
              (-19.44,10.06),(-19.77,8.78),(19.98,5.73),(19.74,3.84),(-19.62,-2.1),(-19.81,-.18),(19.34,-3.1)]):
    hedge(x,y,rnd(1.2,1.61),rnd(1.01,1.37),i%2==1)
flush('10 • Hibiscus et massifs')

# Éclairage public, lignes et guirlandes entre poteaux.
def pole(x,y,h,streetlight=False):
    rod((x,y,-.31),(x,y,h+.33),.155,'8f8170',.086,7)
    rod((x,y,.06),(x,y,1.18),.158,'fbce70',.148,7)
    for z in [.32,.77]:rod((x,y,z),(x,y,z+.21),.16,'453c39',.156,7)
    for z in [h-.11,h-.67]:
        box(x,y,z,1.39,.137,.118,wood)
        for j in (-1,0,1):
            rod((x+.54*j,y,z),(x+.54*j,y,z+.23),.055,ink,n=6)
            rod((x+.54*j,y,z+.1),(x+.54*j,y,z+.18),.086,iron,n=6)
    box(x-.03,y-.16,2.46,.32,.246,.59,'665f57')
    face(x-.03,y-.293,2.46,.239,.44,'bea989')
    if streetlight:
        rod((x,y,h-1.21),(x+.48,y-.91,h-.65),.059,ink)
        rod((x+.48,y-.91,h-.65),(x+.83,y-1.55,h-.53),.056,ink)
        dome(x+.83,y-1.6,h-.514,.234,.433,.14,'31434a',7,4,.02)
        dome(x+.83,y-1.6,h-.59,.213,.385,.12,'ffeb97',7,3,.02)
poles=[(-19.98,-4.98,6.53),(-17.92,11.81,6.95),(-3.06,12.46,6.12),
       (12.54,11.47,7.13),(20.42,10.88,6.83),(19.31,-5.48,6.7)]
for j,p in enumerate(poles):pole(*p,streetlight=j in (1,2,4))
for i,(a,b) in enumerate(zip(poles,poles[1:])):
    for k,(offset,drop) in enumerate([(-.54,-.46),(.53,.1),(0,.1)]):
        sag=1.45 if k==0 else 1.12
        if i==2:sag=.87
        cable((a[0]+offset,a[1],a[2]+drop),(b[0]+offset,b[1],b[2]+drop),sag+.12*k,.017,ink,12)
def pennants(a,b,nb,drop):
    pos=cable(a,b,drop,.013,iron,14)
    for j in range(nb):
        p=pos((j+.17)/nb);q=pos((j+.81)/nb)
        r=p.lerp(q,.41)+V((rnd(-.069,.069),rnd(-.09,.09),-rnd(.34,.47)))
        add([p,r,q],[(0,1,2)],['0e9453','e8402a','ffcf3c','fef3ce'][j%4])
pennants((-17.94,11.84,5.03),(-3.05,12.46,4.72),23,1.21)
pennants((-3.05,12.46,5.04),(3.49,17.65,4.61),14,1.06)
pennants((12.51,11.47,4.9),(20.42,10.88,4.32),14,.82)
pennants((20.42,10.88,4.61),(19.3,-5.48,4.2),21,1.38)
flush('11 • Fils et fanions')

# Relief et profondeur atmosphérique. Les couleurs se refroidissent au loin.
for j in range(-5,6):
    x=12*j
    h=rnd(13.8,19.2) if j else 15.6
    dome(x,rnd(58,62),-4,rnd(15,22),10,h+4,pick(['8db6af','87b7aa','94bdb1']),9,6,.112)
    dome(x+3,48,-5,14,8,rnd(14.21,18.2),pick(['599d7f','71aa8e','66a48d']),9,6,.10)
for j in range(64):
    x=rnd(-43,43);y=rnd(39,46)
    dome(x,y,rnd(3,8.5),rnd(2,5),rnd(1,3.2),rnd(1.4,3.52),pick(['64997b','699e6b','639368','679571']),7,4,.23)
for i in [-1,1]:
    for j in range(6):
        dome(i*43.5,1.95+j*7,-4,6,rnd(7,11),rnd(10.1,17.8),'699380',8,5,.09)
flush('12 • Collines')

# Départ de la montée, à droite du passage. Taxi sans marque ni plaque réelle.
def taxi():
    frame(1.35,20.16,1.01,.099)
    start=len(verts)
    sun='ffb72e'; ochre='dd8121'; rubber='222a30'
    # Carrosserie et vitrages légèrement inclinés.
    def taper(z1,z2,y1,y2,w1,w2,d1,d2,c):
        pts=[(w*i,y+d*j,z) for (z,y,w,d) in [(z1,y1,w1,d1),(z2,y2,w2,d2)]
             for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        add(pts,fbox,[color(c,.84)]*4+[c]*4)
    taper(.28,.68,0,0,.81,.93,1.92,2.04,sun)
    taper(.68,.92,0,.03,.93,.89,2.04,1.93,sun)
    taper(.92,1.49,.29,.39,.855,.747,1.36,.856,'3a5a69')
    taper(1.49,1.555,.39,.39,.77,.69,.91,.81,sun)
    box(0,.12,1.63,.51,.245,.17,cream)
    for n in range(-2,3):face(n*.074,-.013,1.633,.04,.075,ink)
    for side in (-1,1):
        for y in [-1.24,1.21]:
            rod((side*.764,y,.33),(side*.953,y,.33),.337,rubber,n=12)
            rod((side*.953,y,.33),(side*.963,y,.33),.196,'b8a685',n=10)
            rod((side*.964,y,.33),(side*.971,y,.33),.091,'594c42',n=8)
        box(side*.925,0,.638,.032,3.83,.064,ink)
        box(side*.926,-.723,1.074,.183,.164,.104,sun)
        box(side*.687,-1.99,.717,.399,.094,.227,cream)
        box(side*.822,-2.013,.729,.127,.067,.211,ochre)
        for y1,y2 in [(-1.07,-.47),(.38,.4),(1.65,1.24)]:
            rod((side*.856,y1,.92),(side*.749,y2,1.488),.043,sun,n=4)
        rod((side*.843,-1.088,.94),(side*.748,-.505,1.47),.032,'d6c78f',n=4)
    box(0,-2.012,.489,1.808,.113,.176,rubber)
    box(0,-2.071,.513,.478,.042,.149,'e2bf68')
    box(0,-2.008,.732,.91,.089,.205,ink)
    for h in [.689,.753,.812]:face(0,-2.058,h,.816,.019,'bfb798')
    # Rotation dans la pente de la rue avant fusion.
    for i in range(start,len(verts)):
        x,y,z=verts[i]
        verts[i]=(x,y,z+(y-20.16)*.19333)
    frame()
taxi()
# Murets en pente et plantes le long de la ruelle.
for i in range(5):
    v0=16.58+4.25*i; v1=v0+4.25
    for side in (-1,1):
        a=1.24+side*2.93+(v0-15)/6; b=a+4.25/6
        c=(v0-15)*.193; d=(v1-15)*.193
        rod((a,v0,c),(b,v1,d),.081,'c59a77',n=4)
        if i>0:
            x=a+side*.12
            rod((x,v0,c),(x,v0,c+.49),.089,'c7a081',n=4)
            rod((x,v0,c+.27),(b+side*.12,v1,d+.27),.097,'9c724f',n=4)
            for k in range(3):
                dome(x+side*rnd(.14,.55),v0+rnd(.06,.5),c+rnd(.37,1.1),.53,.46,.77,pick(sleaf+lowleaf),6,3)
flush('13 • Montée et taxi')
# Habitations miniatures dans les reliefs, silhouettes irrégulières.
for j in range(60):
    x=rnd(-46,46)
    y=rnd(43,51)
    z=9.21+sin(x*.254)*1.09+rnd(-.77,.71)
    tone=pick(['658f77','598775','629779','619775','6d9b7b','769b7c'])
    dome(x,y,z,rnd(1.3,3.4),rnd(1.1,2.7),rnd(1.61,3.3),tone,7,4,.23)
    if j%3==0:
        frame(x,y-1.89,z+.13,rnd(-.19,.19))
        box(0,0,0,3.96,2.7,2.8,mix(pick(walls),'84aba9',.56))
        roof(3.96,2.7,1.4,mix(pick(tiles),'84aba9',.58),.5,False)
        for dx in [-1.4,-.48,.48,1.4]:face(dx,-1.38,.63,.39,.61,'476f73')
        frame()
flush('14 • Faubourgs')

# Petits groupes sur la touche. Leurs vêtements et poses se distinguent
# des silhouettes vertes et rouges des footballeurs actifs.
def costume(rows,n=10):
    # (hauteur, demi-largeur, demi-profondeur, abscisse, ordonnée, teinte)
    pp=[];ff=[];cc=[]
    for j,(z,w,d,x,y,t) in enumerate(rows):
        for i in range(n):
            a=2*pi*i/n
            pp.append((x+w*sin(a),y-d*cos(a),z))
            cc.append(t)
            if j:
                b=j*n+i; q=j*n+(i+1)%n
                ff.append((b-n,q-n,q,b))
    ff.extend([tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))])
    add(pp,ff,cc,True)

def fan(x,y,k,rot,skin,shirt,pants,hair,pose,skirt=False,band=None):
    frame(x,y,0,rot)
    start=len(verts)
    head='271e2e'
    white='f5e5bc'
    trim=band or color(shirt,.8)
    feminine=skirt or hair in ('puff','braids','wrap')
    shoulder=.175 if feminine else .196
    width=.152 if feminine else .171
    # Silhouettes et positions de repos asymétriques.
    for side in (-1,1):
        hip=side*.09
        u=side*(.14+(.03 if pose in ['arms','wave'] else 0))
        v=-.092 if side==1 and pose in ['arms','clap','phone'] else .021
        shoe=pick(['efe0be','272841','30343f']) if side<0 else shoe
        dome(u,v-.045,.065,.078,.147,.066,shoe,8,4,.009)
        dome(u,v-.058,.03,.083,.148,.025,white,7,3,.009)
        if skirt:
            rod((u,v,.066),(hip,0,.59),.042,skin,.075,6)
        else:
            costume([(.088,.055,.072,u,v,color(pants,.8)),(.126,.061,.076,u,v,pants),
                     (.461,.073,.088,hip*1.26,-.032,pants),(.737,.093,.103,hip,0,pants),
                     (.896,.098,.113,hip,.01,color(pants,.82))],7)
    if skirt:
        costume([(.285,.254,.21,.022,-.014,pants),(.319,.254,.21,.022,-.014,trim),
                 (.354,.244,.209,.02,0,pants),(.71,.219,.174,0,.005,pants),
                 (.827,.191,.154,0,.009,color(pants,.87)),(.913,.149,.133,0,0,pants)])
        for j in range(-2,3):
            a=j*.51
            strip((.256*sin(a),-.216*cos(a)-.007,.395),
                  (.249*sin(a+.163),-.208*cos(a+.163)-.007,.493),
                  (.239*sin(a),-.197*cos(a)-.007,.601),
                  (.249*sin(a-.163),-.208*cos(a-.163)-.007,.493),trim)
    else:
        costume([(.788,.184,.115,0,.002,pants),(.843,.191,.124,0,.004,pants),
                 (.902,.186,.122,0,.005,pants)],10)
    waist=.143 if feminine else .173
    costume([(.863,width+.021,.14,0,.001,color(shirt,.88)),(.902,width+.025,.144,0,0,shirt),
             (1.046,waist,.119,0,0,shirt),(1.171,shoulder+.006,.15,0,-.012,shirt),
             (1.273,shoulder+.032,.137,0,-.013,shirt),(1.331,shoulder-.019,.113,0,-.011,shirt),
             (1.367,.083,.09,0,-.015,trim)])
    if band:
        costume([(1.122,shoulder-.005,.151,0,-.013,trim),(1.156,shoulder+.008,.154,0,-.013,trim)])
        costume([(1.181,shoulder+.013,.153,0,-.012,trim),(1.198,shoulder+.014,.151,0,-.013,trim)])
    rod((0,-.015,1.349),(0,-.025,1.476),.072,color(skin,.83),.063,7)
    # Huit poses, dont la photo à deux mains et la boisson.
    for side in (-1,1):
        shoulderPt=V((side*shoulder,-.004,1.27))
        elbow=V((side*.263,-.027,1.003))
        hand=V((side*.24,-.121,.771))
        if pose=='arms':
            elbow=V((side*.261,-.108,1.042))
            hand=V((-side*.074,-.21,1.091+side*.043))
        if pose=='clap':
            elbow=V((side*.215,-.211,1.082))
            hand=V((side*.041,-.343,1.286+side*.011))
        if pose=='hips' or pose=='wave' and side<0:
            elbow=V((side*.387,.014,1.114))
            hand=V((side*.18,-.082,.955))
        if pose=='wave' and side>0:
            elbow=V((side*.412,-.06,1.431))
            hand=V((side*.472,-.128,1.671))
        if pose=='goal':
            elbow=V((side*.398,-.056,1.48))
            hand=V((side*.48,-.078,1.742))
        if pose=='phone':
            elbow=V((side*.25,-.24,1.181))
            hand=V((side*.101,-.364,1.337))
        if pose=='cup' and side<0:
            elbow=V((side*.281,-.152,1.027))
            hand=V((side*.141,-.32,1.133))
        half=shoulderPt.lerp(elbow,.59)
        rod(shoulderPt,half,.071,shirt,.075,7)
        dome(*shoulderPt,.073,.074,.076,shirt,6,3,.018)
        rod(half,elbow,.054,skin,.048,7)
        rod(elbow,hand,.052,skin,.033,7)
        dome(*elbow,.049,.048,.049,skin,6,3,.019)
        dome(*hand,.046,.047,.069,skin,6,4,.02)
    if pose=='phone':
        box(0,-.373,1.365,.174,.031,.089,'151827')
        face(.051,-.391,1.373,.032,.031,'88989f')
    elif pose=='cup':
        rod((-.148,-.339,1.087),(-.148,-.339,1.233),.04,'f19125',.056,7)
        rod((-.148,-.339,1.226),(-.148,-.339,1.249),.061,white,n=7)
        rod((-.151,-.339,1.249),(-.116,-.334,1.323),.006,'bb402b',n=4)
    # Visages aux traits lisibles même à petite échelle.
    costume([(1.438,.074,.104,0,-.059,color(skin,.81)),(1.486,.131,.146,0,-.036,skin),
             (1.587,.166,.17,0,-.024,skin),(1.707,.159,.175,0,-.014,color(skin,.94)),
             (1.764,.106,.136,0,-.01,skin)],12)
    for side in (-1,1):
        dome(.16*side,-.017,1.552,.033,.033,.044,skin,6,3,.01)
        if feminine:
            dome(.177*side,-.039,1.51,.017,.017,.024,gold,5,3,.01)
        if hair!='cap':
            dome(.061*side,-.184,1.57,.017,.014,.024,'20172a',6,3,.01)
            rod((.036*side,-.199,1.623),(.089*side,-.175,1.612),.009,head,n=4)
        else:
            dome(.064*side,-.188,1.572,.064,.023,.04,'141c29',7,4,.01)
    if hair=='cap':box(0,-.203,1.576,.087,.017,.017,'15172a')
    dome(0,-.196,1.535,.024,.026,.018,color(skin,1.06),5,3,.017)
    if pose in ['wave','clap','goal']:
        strip((-.024,-.192,1.471),(.024,-.192,1.471),(.045,-.194,1.495),(-.045,-.194,1.495),'512830')
        face(0,-.197,1.49,.069,.009,'ffe6ba')
    else:
        rod((-.036,-.189,1.492),(0,-.195,1.486),.007,color(skin,.59),n=4)
        rod((.036,-.189,1.492),(0,-.195,1.486),.007,color(skin,.59),n=4)
    if hair not in ['cap','wrap']:dome(0,.004,1.704,.183,.205,.113,head,9,4,.033)
    else:dome(0,.015,1.688,.172,.17,.092,head,9,4,.018)
    if hair=='puff':
        for side in (-1,1):
            dome(side*.142,.039,1.798,.128,.143,.128,head,7,4,.16)
            dome(side*.161,.095,1.849,.104,.11,.092,'36263a',6,3,.15)
    elif hair=='braids':
        for i in range(10):
            a=i*pi/9
            p=(.158*cos(a),-.068+.215*sin(a),1.711)
            q=(.186*cos(a),-.03+.153*sin(a),1.272+.085*sin(2*a))
            rod(p,q,.041,head,.028,5)
            dome(*q,.025,.026,.029,gold if i in (0,4,7,9) else head,5,3,.017)
    elif hair=='wrap':
        dome(0,.008,1.755,.196,.206,.134,trim,10,4,.011)
        dome(.075,.045,1.864,.118,.136,.096,shirt,7,4,.034)
        costume([(1.7,.197,.208,0,-.016,shirt),(1.744,.207,.213,0,-.012,shirt)])
    elif hair=='cap':
        dome(0,.013,1.722,.192,.21,.124,trim,10,4,.004)
        dome(0,-.212,1.687,.176,.145,.024,trim,9,3,.005)
        face(0,-.202,1.75,.056,.034,cream)
    elif hair=='curls':
        for i in range(10):
            a=pi*2*i/10
            dome(.129*sin(a),-.14*cos(a),1.721,.084,.078,.093,head,6,3,.18)
        dome(0,.01,1.8,.156,.166,.109,head,8,4,.17)
    elif hair=='fade':
        rod((0,.004,1.693),(0,.004,1.788),.177,head,.162,9)
    for i in range(start,len(verts)):
        a,b,c=verts[i];verts[i]=(x+(a-x)*k,y+(b-y)*k,c*k)
    frame()
fan(-14.56,10.39,.926,.43,'a05b3f','eea349','174664','puff','clap',True,'fff0c4')
fan(-13.66,10.09,1.01,.33,'773c32','426780','344652','cap','wave',False,'f7d58a')
fan(-12.81,10.50,.93,.28,'a96440','fae4ba','476969','curls','arms')
fan(-7.13,10.54,1.026,.14,'693128','ac5948','242d51','fade','phone')
fan(-6.23,10.11,.882,.33,'ad6547','f9bb41','1f455e','braids','hips',False,'eb7938')
fan(-5.52,10.52,.971,.05,'934d35','68adad','4f345b','wrap','cup',True,'f1c259')
flush('15 • Public côté balcon')
fan(5.54,10.44,.965,-.32,'b06945','f1bb56','514464','wrap','clap',True,'cb4d3f')
fan(6.46,10.17,.983,-.29,'6c3a30','eee1c0','354b69','fade','goal',False,'27837e')
fan(7.39,10.62,.936,-.21,'864638','5973a1','253845','cap','arms',False,'ffc454')
fan(13.22,10.41,1.012,-.38,'884632','dab391','385070','curls','cup',False,'598e7a')
fan(13.98,9.99,.931,-.45,'a56146','cc6d5b','394865','puff','wave')
fan(14.84,10.37,.958,-.45,'693628','659891','873e43','braids','arms',True,'ffca78')
flush('16 • Public côté boutique')

# Le cadrage et l'éclairage sont ceux du moteur web. La scène enregistrée n'en contient aucun.
scene.view_settings.view_transform='Standard'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='VERTEX'
        space.shading.type='SOLID'
        space.region_3d.view_rotation=V((0,1,-.32)).to_track_quat('-Z','Y')
        space.region_3d.view_distance=35
        space.region_3d.view_location=(0,10,2)
triangles=sum(len(poly.vertices)-2 for ob in scene.objects for poly in ob.data.polygons)
print('Triangles de décor :', triangles)
assert triangles<150000
assert all(v.co.y>=-7 and (abs(v.co.x)>14 or v.co.y>8) for ob in scene.objects for v in ob.data.vertices)
assert all(v.co.z>2.5 or abs(v.co.x)>18 or v.co.y>=9.6 for ob in scene.objects for v in ob.data.vertices)
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                          export_animations=False,export_texcoords=False,export_vertex_color='MATERIAL',
                          export_cameras=False,export_lights=False)
# Vérifier la sortie réellement lue par le navigateur.
import json, struct
with out.open('rb') as glb:
    magic,version,total,size,kind=struct.unpack('<4s4I',glb.read(20))
    assert magic==b'glTF' and version==2 and total==out.stat().st_size
    header=json.loads(glb.read(size))
primitives=[primitive for mesh in header['meshes'] for primitive in mesh['primitives']]
assert len(primitives)<80
assert all('COLOR_0' in p['attributes'] for p in primitives)
assert 'cameras' not in header and 'images' not in header
assert sum(header['accessors'][p['indices']]['count']//3 for p in primitives)==triangles
print(f'GLB vérifié, {len(primitives)} primitives, {total:,} octets.')
if '--preview' in sys.argv:
    # Contrôle local uniquement, ajouté après sauvegarde.
    frame()
    box(0,0,-.12,120,120,.2,'c98e5d')
    flush('Sol de contrôle')
    scene.render.engine='CYCLES'
    scene.cycles.samples=3
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_percentage=100
    scene.render.resolution_x=1500
    scene.render.resolution_y=744
    scene.world=bpy.data.worlds.new('Ciel de contrôle')
    if bpy.app.version < (5,0,0):scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.50,.746,1.0,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.77
    bpy.ops.object.light_add(type='SUN',location=(-8,-4,12))
    sun=bpy.context.object
    sun.data.energy=3.64
    sun.data.color=(1,.835,.603)
    sun.data.angle=.078
    sun.rotation_euler=V((.66,.57,-.75)).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(0,-18,8.63))
    cam=scene.camera=bpy.context.object
    cam.data.lens=27
    if '--close' in sys.argv:
        cam.location=(4,-6,3.15)
        cam.data.lens=40
    cam.rotation_euler=(V((0,13,3.13) if '--close' not in sys.argv else (7,13,3.23))-cam.location).to_track_quat('-Z','Y').to_euler()
    if '--fans' in sys.argv:
        cam.location=(6.5,4.4,1.64)
        cam.data.lens=55
        cam.rotation_euler=(V((6.5,10,1.04))-cam.location).to_track_quat('-Z','Y').to_euler()
    if '--match' in sys.argv:
        cam.location=(6,-16,11.25)
        cam.data.lens=20.5
        cam.rotation_euler=(V((5,0,1.5))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=sys.argv[sys.argv.index('--preview')+1]
    bpy.ops.render.render(write_still=True)

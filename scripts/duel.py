"""Scene generated from the Petit Goal characters. Offline key art only."""
from pathlib import Path
import bpy,math,sys,bmesh
from mathutils import Vector, Matrix, Euler
from math import radians
BASE=Path(__file__).resolve().parents[1]
sys.dont_write_bytecode=True
sys.path.insert(0,str(BASE/'scripts'))
import players
players.HERO=True
from players import player,Part,shade,studio_shader
studio_shader()
scene=bpy.context.scene
def rotation(euler):
    return Euler(tuple(radians(a) for a in euler)).to_quaternion()
def aim(v,up):
    """Rotate a downward bone towards its target, keeping its front in the pole plane."""
    down=v.normalized()
    front=(up-down*down.dot(up)).normalized()
    return Matrix([front.cross(down),-front,-down]).transposed().to_quaternion()

def joint(obj,world):
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=obj.parent.matrix_world.to_quaternion().inverted() @ world
    bpy.context.view_layer.update()

def reach(i,side,leg,goal,pole,forward):
    """Two bones, one world-space endpoint, one preferred bending direction."""
    start='Thigh' if leg else 'Arm'
    second='Shin' if leg else 'Forearm'
    upper=bpy.data.objects[f'P{i}_{start}{side}']
    lower=bpy.data.objects[f'P{i}_{second}{side}']
    top=upper.matrix_world.translation
    # Each shoe and hand remains part of its original segment.
    base_axis=lower.location.copy()
    hand=Vector((.039 if side=='L' else -.039,-.085,-.238))
    tip_axis=Vector((0,.036,-.35)) if leg else hand
    la=base_axis.length
    lb=tip_axis.length
    d=Vector(goal)-top
    k=min(d.length,la+lb-.006)
    nd=d.normalized()
    elbow_plane=(Vector(pole)-top)
    bend=(elbow_plane-nd*nd.dot(elbow_plane)).normalized()
    a=(la*la-lb*lb+k*k)/(2*k)
    height=math.sqrt(max(0,la*la-a*a))
    mid=top+nd*a+bend*height
    end=top+nd*k
    front=bend if leg else -bend
    upper_rot=aim(mid-top,front) @ aim(base_axis,Vector((0,-1,0))).inverted()
    lower_rot=aim(end-mid,Vector(forward)) @ aim(tip_axis,Vector((0,-1,0))).inverted()
    joint(upper,upper_rot)
    joint(lower,lower_rot)


def pose(i,hips,yaw,body,head,hair,focus,smile):
    player(i)
    root=bpy.data.objects[f'P{i}']
    root.rotation_euler[2]=radians(yaw)
    root.location=Vector(hips)-Vector((0,0,.91))
    bpy.data.objects[f'P{i}_Body'].rotation_euler=rotation(body).to_euler()
    bpy.context.view_layer.update()
    face=bpy.data.objects[f'P{i}_Head']
    joint(face,rotation(head))
    locks=bpy.data.objects[f'P{i}_Hair']
    locks.rotation_euler=rotation(hair).to_euler()
    face.data.shape_keys.key_blocks['Focus'].value=focus
    face.data.shape_keys.key_blocks['Smile'].value=smile
    bpy.context.view_layer.update()

# P1 cuts in from the right, still one step ahead of P3.
pose(1,(.51,-.206,.771),-38,(26,-9,-2),(26,6,-24),(6,3,1),.58,.41)
reach(1,'R',True,(.189,-.718,.227),(-.14,-1.12,.777),(-.93,-.73,-.33))
reach(1,'L',True,(1.165,.032,.421),(1.011,-.619,.12),(-.48,-.31,-1))
reach(1,'L',False,(.347,-.866,.985),(1.043,-.517,.665),(.08,-.16,.94))
reach(1,'R',False,(.025,-.038,.725),(-.069,.235,1.219),(.336,-.886,.417))

pose(3,(-.651,.062,.721),34,(29,9,8),(29,-10,25),(7,-4,3),1.,0.)
reach(3,'L',True,(-.297,-.504,.153),(.145,-.814,.624),(.79,-.74,-.26))
reach(3,'R',True,(-1.115,.409,.235),(-1.073,-.52,.019),(.75,-1,-.47))
reach(3,'R',False,(-.993,-.149,.768),(-1.126,-.054,1.136),(.15,-.86,.46))
reach(3,'L',False,(-.176,-.227,.933),(-.219,.21,.446),(.636,-.31,.841))

def panelball():
    # Project pentagons and hexagons from an icosahedron, then round each panel.
    b=bmesh.new()
    bmesh.ops.create_icosphere(b,subdivisions=1,radius=1)
    ball=Part('Ball',(0,0,0))
    def edge(v,w):return (2*v.co+w.co).normalized()
    def panel(vertices,col):
        center=sum(vertices,Vector()).normalized()
        if (vertices[1]-vertices[0]).cross(vertices[2]-vertices[1]).dot(center)<0:vertices.reverse()
        n=len(vertices);a=ball.point(center,col);prev=[a]*n
        for row,(k,depth,coat) in enumerate(((.58,.999,col),(.935,.995,col),(.982,.989,shade(col,.82)),(1,.977,'252538'))):
            ring=[]
            for j in range(n):
                for t in (0.,.333,.666):
                    pt=vertices[j].lerp(vertices[(j+1)%n],t)
                    d=center.lerp(pt.normalized(),k).normalized()
                    ring.append(ball.point(d*depth,coat))
            if row==0:
                for j in range(len(ring)):ball.f.append((a,ring[j-1],ring[j]))
            else:ball.shell([ring,prev],False)
            prev=ring
    for face in b.faces:
        panel([edge(face.verts[i],face.verts[j]) for i,j in ((0,1),(1,0),(1,2),(2,1),(2,0),(0,2))],'FFF6DF')
    for v in b.verts:
        n=v.co.normalized();x=n.orthogonal().normalized();y=n.cross(x)
        ring=[edge(v,e.other_vert(v)) for e in v.link_edges]
        ring.sort(key=lambda p:math.atan2(p.dot(y),p.dot(x)))
        panel(ring,'202137')
    b.free()
    ball.finish()
    ball.obj.location=(-.065,-.952,.193)
    ball.obj.scale=(.178,.178,.178)
    ball.obj.rotation_euler=(.07,-.2,.22)
panelball()
players.check_fit((1,3),posed=True)
world=bpy.data.worlds.new('Studio')
scene.world=world
world.color=(.32,.41,.52)
def area(location,color,energy,size):
    light=bpy.data.lights.new('Softbox',type='AREA')
    light.energy=energy; light.color=color; light.shape='DISK'; light.size=size
    o=bpy.data.objects.new('Softbox',light)
    scene.collection.objects.link(o)
    o.location=location
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
area((-3,-4,5),(1.,.91,.77),510,4.)
area((3,-2,2),(.65,.78,1),127,3.)
area((-.38,-3,.99),(1.,.74,.57),64,2.3)
area((0,2.3,4.3),(1,.77,.41),1050,2.7)
area((-2,.7,2.8),(1,.88,.54),270,2.)
data=bpy.data.cameras.new('Composition'); data.type='PERSP'; data.lens=40
cam=bpy.data.objects.new('Composition',data)
scene.collection.objects.link(cam)
cam.location=(.041,-3.535,.536)
cam.rotation_euler=(Vector((.064,0,.919))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
scene.view_settings.exposure=-.255
scene.render.engine='CYCLES'
scene.cycles.samples=40; scene.cycles.max_bounces=3
scene.render.resolution_x=1320
scene.render.resolution_y=1104
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.filepath='//duel.png'
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.show_backface_culling=True
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
            space.region_3d.view_perspective='CAMERA'
# Verify ground contact and separation before writing the scene.
bpy.context.view_layer.update()
ball=bpy.data.objects['Ball']
for i in (1,3):
    for side in 'LR':
        obj=bpy.data.objects[f'P{i}_Shin{side}']
        verts=[obj.matrix_world @ v.co for v in obj.data.vertices]
        ground=min(v.z for v in verts)
        clearance=min((ball.location-v).length for v in verts)-ball.scale.x
        assert ground>=-.002 and clearance>=-.002
        if i==1 and side=='R':assert clearance<.012
        if i==3 and side=='R':assert ground<.012
        print(f'P{i} {side}: floor {ground:.3f} m, ball {clearance:.3f} m')
(BASE/'art').mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'art/duel.blend'),compress=True)
if '--' in sys.argv:
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)

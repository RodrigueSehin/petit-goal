"""Scene generated from the Petit Goal characters. Offline key art only."""
from pathlib import Path
import bpy,math,sys,bmesh
from mathutils import Vector
from math import radians
BASE=Path(__file__).resolve().parents[1]
sys.dont_write_bytecode=True
sys.path.insert(0,str(BASE/'scripts'))
from players import player,Part,shade,studio_shader
studio_shader()
scene=bpy.context.scene
def pose(i,position,yaw,tilt,roll,head,arm_l,arm_r,elbows,thigh_l,thigh_r,shins):
    player(i)
    root=bpy.data.objects[f'P{i}']
    root.rotation_euler[2]=radians(yaw)
    root.location=position
    def part(name,ax=0,ay=0,az=0):
        bpy.data.objects[f'P{i}_{name}'].rotation_euler=[radians(m) for m in (ax,ay,az)]
    part('Body',tilt,roll)
    part('Head',*head)
    part('ThighL',*thigh_l)
    part('ShinL',shins[0])
    part('ThighR',*thigh_r)
    part('ShinR',shins[1])
    part('ArmL',*arm_l)
    part('ForearmL',elbows[0])
    part('ArmR',*arm_r)
    part('ForearmR',elbows[1])

pose(1,(-.23,0,.115),-18,20,-5,(-4,-2,15),(34,-18,8),(-44,23,-19),(-43,-78),(-66,8,2),(21,-20,4),(27,63))
pose(3,(.85,.44,.0),-34,20,6,(-4,1,-3),(-47,-22,-6),(30,24,16),(-59,-39),(15,-4,-3),(-57,-9,4),(73,44))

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
    ball.obj.location=(-.43,-1.12,.296)
    ball.obj.scale=(.229,.229,.229)
    ball.obj.rotation_euler=(.07,-.2,.22)
panelball()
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
area((3,-2,2),(.65,.78,1),120,3.)
area((0,2.3,4.3),(1,.81,.48),820,3.)
area((-2,.7,2.8),(1,.88,.54),270,2.)
data=bpy.data.cameras.new('Composition'); data.type='PERSP'; data.lens=38
cam=bpy.data.objects.new('Composition',data)
scene.collection.objects.link(cam)
cam.location=(.035,-3.7,.61)
cam.rotation_euler=(Vector((.075,0,.91))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
scene.render.engine='CYCLES'
scene.cycles.samples=24; scene.cycles.max_bounces=3
scene.render.resolution_x=1100
scene.render.resolution_y=920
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
(BASE/'art').mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'art/duel.blend'),compress=True)
if '--' in sys.argv:
    scene.render.filepath=sys.argv[sys.argv.index('--')+1]
    bpy.ops.render.render(write_still=True)

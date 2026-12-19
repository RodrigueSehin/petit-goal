"""Original Petit Goal cup, rendered in Blender 5.x.

From the project root, run
    blender --background --factory-startup --python-exit-code 1 --python art/cup/trophy.py
Use -- --preview for a quick preview in a temporary directory, -- --blend FILE
for the editable scene. Final output requires the WebP command-line tools.
Blender coordinates use Z up, -Y toward the camera. glTF uses Y up, +Z front.
"""
import argparse
import math
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector

pi, tau, sin, cos = math.pi, math.tau, math.sin, math.cos
parser = argparse.ArgumentParser()
parser.add_argument("--preview", action="store_true")
parser.add_argument("--blend", type=Path)
parser.add_argument("--temp", type=Path)
parser.add_argument("--still", action="store_true")
parser.add_argument("--glb", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
scratch = tempfile.TemporaryDirectory(prefix="pg-trophy-")
temp = args.temp.resolve() if args.temp else Path(tempfile.mkdtemp(prefix="pg-preview-") if args.preview else scratch.name)
temp.mkdir(parents=True, exist_ok=True)
out = Path(__file__).resolve().parents[2] / "public" / "cup"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def paint(name, color, metal=0, rough=.29, coat=.16):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple((c/255)**2.2 for c in bytes.fromhex(color))+(1,)
    mat.diffuse_color = rgb
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    for key, value in [("Base Color", rgb), ("Metallic", metal),
                       ("Roughness", rough), ("Coat Weight", coat)]:
        bsdf.inputs[key].default_value = value
    return mat


gold = paint("Or du quartier", "ffb532", .87, .23)
light = paint("Or clair", "ffdb71", .85, .20)
bronze = paint("Or ancien", "ab4e11", .8, .29)
engraving = paint("Inscription", "ffe79a", .34, .29)
dark = paint("Obsidienne", "09232b", .46, .24)
green = paint("Émail vert", "007357", .35, .24)
red = paint("Émail rouge", "bc1026", .30, .26)
cloth = [paint("Ruban "+name, code, .05, .54, .03)
         for name, code in [("vert","008063"), ("rouge","e8142d"), ("jaune","ffcb09")]]


def mesh(name, verts, faces, material, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    if smooth:
        for poly in data.polygons:
            poly.use_smooth = True
    return obj


def edge(obj, size, divisions=2):
    mod = obj.modifiers.new("Arête", "BEVEL")
    mod.width = size
    mod.segments = divisions
    mod.harden_normals = True
    weight = obj.modifiers.new("Reflet", "WEIGHTED_NORMAL")
    weight.keep_sharp = True
    return obj


def block(name, loc, dims, material, bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    return edge(obj, bevel, 3)


def cut(name, outline, y, thick, material, bevel):
    # Front elevation in XZ, with constant extrusion in Y.
    verts = [(x, y+d, z) for d in (-thick/2, thick/2) for x,z in outline]
    n = len(outline)
    faces = [list(range(n)), list(reversed(range(n,n*2)))]
    for i in range(n):
        j = (i+1)%n
        faces.append([i, i+n, j+n, j])
    obj = mesh(name, verts, faces, material)
    if obj.data.polygons[0].normal.y > 0:
        obj.data.flip_normals()
    return edge(obj, bevel)


def lathe(name, profile, mat, n=48):
    verts = [(r*sin(i*tau/n), -r*cos(i*tau/n),z) for r,z in profile for i in range(n)]
    quads = []
    for k in range(len(profile)-1):
        for i in range(n):
            a,b = k*n+i,k*n+(i+1)%n
            quads.append((a,b,b+n,a+n))
    return mesh(name, verts, quads, mat, True)


def drum(name, r, z, h, material, bevel=.012, face=False):
    pos = (0,-face, z) if face else (0,0,z)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=h,
        location=pos, rotation=(pi/2 if face else 0, 0, 0))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    return edge(obj, bevel)


def sign(title, z, w, height):
    bpy.ops.object.text_add(location=(0,-.485,z), rotation=(pi/2,0,0))
    text = bpy.context.object
    text.name = title
    t = text.data
    t.body = title
    t.align_x = t.align_y = "CENTER"
    t.space_character = 1.12
    t.offset = .025
    t.extrude = .005
    t.bevel_depth = .003
    t.bevel_resolution = 0
    bpy.context.view_layer.update()
    text.scale = (w/text.dimensions.x,height/text.dimensions.y,.20)
    t.materials.append(engraving)


# Charcoal plinth, stepped gold mouldings, enamel plaque.
block("Pied", (0,0,.045), (1.69,1.02,.09), dark, .04)
block("Semelle", (0,0,.119), (1.66,1,.075), gold, .03)
block("Socle", (0,0,.30), (1.53,.89,.36), dark, .042)
block("Filet bas", (0,0,.172), (1.555,.9,.03), light, .012)
block("Corniche", (0,0,.485), (1.63,.98,.075), light, .029)
block("Corniche d’or", (0,0,.545), (1.50,.88,.072), gold, .028)
block("Plaque", (0,-.447,.32), (1.388,.044,.251), gold,.017)
block("Émail", (0,-.467,.32), (1.35,.032,.223), dark,.013)
sign("PETIT GOAL", .365, .99,.095)
sign("COUPE DES QUARTIERS", .265, 1.10,.055)
for side in (-1,1):
    x = side*.613
    cut("Losange", [(x,.274),(x+.033,.32),(x,.366),(x-.033,.32)],-.487,.018,light,.004)

# Stem and flare, warm facets separated by thin dark grooves.
drum("Ancrage", .407, .599, .06, bronze)
drum("Col", .39, .636, .055, light)
lathe("Fût", [(.375,.64),(.374,.675),(.325,.72),(.24,.76),(.183,.826),
              (.176,.94),(.211,1.037),(.337,1.149),(.39,1.17)], gold)
drum("Anneau vert", .344, .712, .046, green)
drum("Bijou", .354, .744, .03, light)
drum("Col haut", .265, 1.053, .060, bronze)
drum("Bague haute", .31, 1.096, .060, light)
lathe("Vasque", [(.22,1.1),(.357,1.125),(.548,1.262),(.728,1.472),
     (.837,1.699),(.894,1.92),(.931,2.164),(.943,2.34),
     (.836,2.333),(.81,2.16),(.71,1.916),(.24,1.71),(.001,1.68)], gold)
for i in range(24):
    verts = []
    for radius,z,width in [(.337,1.106,.02),(.548,1.262,.078),(.728,1.472,.08),
                            (.837,1.699,.06),(.894,1.92,.03),(.922,2.095,.002)]:
        for part in (-1,0,1):
            a = (i+.5)*tau/24 + part*width+(z-1.1)*.32
            r = radius + (.033 if part==0 else -.004)
            verts.append((sin(a)*r,-cos(a)*r,z))
    faces = [(j,j+1,j+4,j+3) for j in range(len(verts)-3) if j%3<2]
    mesh("Ciselure", verts, faces, light if i%2==0 else gold)

# Racing diamonds around the lip echo the geometric bands on Petit Goal's UI.
drum("Frise",.948,2.244,.168,dark)
drum("Jonc bas",.961,2.151,.054,light)
for i in range(32):
    verts = []
    for scale,r in [(1,.954),(.5,.956)]:
        for d,h in [(0,-.063),(.087,0),(0,.063),(-.087,0)]:
            a = i*tau/32+d*scale
            verts.append((r*sin(a),-r*cos(a),2.247+h*scale))
    obj=mesh("Pointes", verts, [(j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4)],
             light if i%2 else cloth[1 if i%4 else 0])
lathe("Lèvre", [(.92,2.322),(.982,2.322),(1.005,2.345),(1.003,2.389),
                (.976,2.415),(.896,2.415),(.87,2.391),(.867,2.34),(.845,2.32)], light)
drum("Coussin", .865, 2.337,.048, bronze)
drum("Assise", .476,2.413,.125,gold,.045)

# A folded five-point star set in the national colours.
z0 = 1.866
for r,y,t,m in [(.443,.826,.206,bronze),(.421,.928,.082,light),
                (.385,.97,.052,green),(.335,.996,.046,gold),(.308,1.018,.032,red)]:
    drum("Médaillon",r,z0,t,m,.012,face=y)
verts = [(0,-1.145,z0)]
for i in range(10):
    a = -i*tau/10
    r = .296 if i%2==0 else .141
    verts.append((sin(a)*r,-1.035,z0+cos(a)*r))
star=mesh("Étoile",verts,[(0,i+1,(i+1)%10+1) for i in range(10)],light)
star.data.materials.append(gold)
for p in star.data.polygons:
    p.material_index=p.index%2


# The handles trace two low portable goals, with an inset support.
for signum in (-1,1):
    outline = [(.884,2.304),(.893,2.441),(1.193,2.441),(1.244,2.395),
               (1.244,1.835),(1.176,1.736),(.796,1.49),(.761,1.624),
               (1.09,1.855),(1.09,2.304)]
    cut("Cage",[(signum*x,z) for x,z in outline],0,.17,gold,.027)
    for depth in (-1,1):
        xz = [(.914,2.343),(.916,2.396),(1.174,2.396),(1.197,2.372),
              (1.197,1.853),(1.139,1.77),(.804,1.557),(.817,1.627),
              (1.138,1.84),(1.138,2.343)]
        cut("Montant",[(signum*x,z) for x,z in xz],depth*.084,.018,light,.006)
    block("Traverse",(1.167*signum,0,2.266),(.181,.196,.12),green,.021)
    for z in (2.19,2.345):
        block("Bague",(1.167*signum,0,z),(.186,.213,.039),light,.012)

# Sewn Cameroon-coloured ribbons. The camera orbits the trophy. Each strand
# is tethered at its knot for the entire loop.
ribbons = []
for side in (-1,1):
    for layer in (0,1):
        segments = 24
        columns = 4
        verts = [(0,0,0)] * ((segments+1)*columns)
        faces = []
        for j in range(segments):
            for k in range(columns-1):
                i = j*columns+k
                faces.append([i,i+columns,i+columns+1,i+1])
        obj = mesh("Ruban",verts,faces,cloth[1],True)
        for m in cloth:
            obj.data.materials.append(m)
        for p in obj.data.polygons:
            c = p.index%3
            p.material_index = 1+c if not layer else 1+(1 if side<0 else 0)
        emblem = None
        if not layer:
            emblem = mesh("Écusson", [(0,0,0)]*11,
                          [(0,i+1,(i+1)%10+1) for i in range(10)],cloth[2],True)
        ribbons.append((obj,side,layer,emblem))


def flutter(phase):
    for obj,side,layer,emblem in ribbons:
        for i,v in enumerate(obj.data.vertices):
            j,k = divmod(i,4)
            t = j/24
            spread = k/3-.5
            sway = phase+side*pi*.3+layer*.87
            a = t*7.4 + sway
            x = 1.162 + sin(1.35*pi*t)*(.120 if layer else .08)
            x += t*(.174 if layer else -.14) + .065*t*sin(a)
            y = (.115 if layer else -.124) + t*(.28 if layer else -.15)
            y += .105*sin(10*t+sway)*t
            z = 2.322 - (1.08 if layer else 1.40)*t
            width = (.128 if layer else .226) * (.54+.46*min(1,t*8))
            twist = .50*sin(1+7*t+sway)
            v.co=(side*x + width*spread*cos(twist),
                  y+width*(spread*sin(twist)-.36*spread**2),
                  z+spread*.064*sin(6*t+sway)*t + (abs(spread)*-.126 if j==24 else 0))
        obj.data.update()
        if emblem:
            row = 12*4
            v = obj.data.vertices
            u = (v[row+2].co-v[row+1].co).normalized()
            z = (v[row-3].co-v[row+5].co).normalized()
            normal = u.cross(z).normalized()
            center = .5*(v[row+1].co+v[row+2].co) + .011*normal
            up = normal.cross(u)
            emblem.data.vertices[0].co = center
            for i in range(10):
                r = .032 if i%2==0 else .015
                a = -i*tau/10
                emblem.data.vertices[i+1].co = center + r*(u*sin(a)+up*cos(a))
            emblem.data.update()


flutter(0)

# The 12 pentagons and 20 hexagons come from truncating an icosahedron.
# A separate bronze sphere shows through the gaps between the curved panels.
def football(radius=0.632):
    center = Vector((0,0,3.60-radius))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1)
    ico = bpy.context.object
    rotation = Vector((0,0,1)).rotation_difference(Vector((-.1,-1,.3)).normalized())
    vertices = [rotation@v.co for v in ico.data.vertices]
    shapes = []
    for f in ico.data.polygons:
        corner = list(f.vertices)
        p = []
        for j,i in enumerate(corner):
            for other in (corner[j-1], corner[(j+1)%3]):
                p.append((vertices[i]*2 + vertices[other]).normalized())
        shapes.append(p)
    for v in vertices:
        points = [(v*2+u).normalized() for u in vertices if .3 < (u-v).length < 1.18]
        assert len(points)==5
        a = v.orthogonal().normalized()
        b = v.cross(a)
        shapes.append(sorted(points,key=lambda pt:math.atan2(pt.dot(b),pt.dot(a))))
    bpy.data.objects.remove(ico,do_unlink=True)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=radius*.978,location=center)
    core = bpy.context.object
    core.name = "Couture"
    core.data.materials.append(bronze)
    for points in shapes:
        mid = sum(points,Vector()).normalized()
        if (points[1]-points[0]).cross(points[2]-points[1]).dot(mid)<0:
            points.reverse()
        curve = []
        for j,v in enumerate(points):
            w = points[(j+1)%len(points)]
            curve.extend([v,(v+w).normalized()])
        n = len(curve)
        positions = [center + mid*radius]
        faces = [(0,1+j,1+(j+1)%n) for j in range(n)]
        for depth,(f,r) in enumerate([(.50,1),(.91,1),(.954,.991),(.961,.958)]):
            for j,v in enumerate(curve):
                positions.append(center + mid.lerp(v,f).normalized()*(r*radius))
                if depth:
                    x,y = 1+(depth-1)*n+j,1+(depth-1)*n+(j+1)%n
                    faces.append((x,x+n,y+n,y))
        m=dark if len(points)==5 else gold
        mesh("Panneau",positions,faces,m,True)


football()

# Large soft boxes and the bundled studio environment keep the cutout readable
# against both the match and the dark menu, without a painted drop shadow.
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
nodes=scene.world.node_tree.nodes
background = nodes["Background"]
env = Path(bpy.utils.system_resource("DATAFILES"))/"studiolights/world/studio.exr"
if env.is_file():
    e = nodes.new("ShaderNodeTexEnvironment")
    e.image = bpy.data.images.load(str(env))
    scene.world.node_tree.links.new(e.outputs[0],background.inputs[0])
    background.inputs[1].default_value = .58
else:
    background.inputs[0].default_value = (.4,.36,.31,1)


def aim(obj, focus):
    obj.rotation_euler = (Vector(focus)-obj.location).to_track_quat('-Z','Y').to_euler()


def boxlight(loc, size, height, power, color):
    bpy.ops.object.light_add(type="AREA",location=loc)
    lamp = bpy.context.object
    lamp.data.shape = "RECTANGLE"
    lamp.data.size = size
    lamp.data.size_y = height
    lamp.data.energy = power
    lamp.data.color = color
    aim(lamp,(0,0,1.7))


boxlight((-3.8,-4.1,5.76),2.4,3.9,430,(1,.89,.68))
boxlight((3.2,-3.4,3.95),1.2,4.6,285,(.86,.94,1))
boxlight((2.12,1.1,3.7),.65,3.6,300,(1,.86,.42))
boxlight((-1.8,2.2,3.0),.84,4.4,255,(.59,.92,1))
boxlight((0,-.2,6.2),3.0,2.2,255,(1,.96,.84))
bpy.ops.object.camera_add(location=(0,-10,3.2))
camera = bpy.context.object
camera.data.type = "ORTHO"
camera.data.ortho_scale = 3.88
scene.camera = camera


def pose(phase):
    yaw = .355*sin(phase)
    camera.location = (10*sin(yaw),-10*cos(yaw),3.42+.13*cos(phase))
    aim(camera,(0,0,1.775))
    flutter(phase)


pose(0)
scene.render.engine = 'CYCLES'
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.use_persistent_data = True


def render(path, width, samples):
    scene.render.resolution_x = width
    scene.render.resolution_y = width*5//4
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


if args.preview:
    render(temp/"preview.png", 480, 8)
    for i in (1,2,3):
        pose(i*tau/4)
        render(temp/f"view-{i}.png", 320, 7)
    pose(0)
    print("Preview",temp/"preview.png")


if args.blend:
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.cycles.samples = 48
    scene.render.filepath = "//coupe-des-quartiers.png"
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)


def export_mesh():
    # Combine once for the field camera. Retain the gold colour even
    # when the match renderer has no studio reflection probe.
    bpy.ops.object.select_all(action="DESELECT")
    objects = [obj for obj in scene.objects if obj.type in {"MESH","FONT"}]
    for obj in objects:
        if obj.type=="FONT":
            obj.data.resolution_u = 2
            obj.data.bevel_depth = 0
            obj.data.extrude = 0
        for mod in obj.modifiers:
            if mod.type=="BEVEL":
                mod.segments=1
        obj.select_set(True)
    for m in bpy.data.materials:
        if m.node_tree:
            p = m.node_tree.nodes.get("Principled BSDF")
            if p:
                p.inputs["Metallic"].default_value *= .41
                p.inputs["Coat Weight"].default_value = 0
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    trophy = bpy.context.object
    trophy.name = "Coupe des Quartiers"
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    print("Trophy", trophy.dimensions, "triangles", len(trophy.data.loop_triangles))
    bpy.ops.export_scene.gltf(filepath=str(out/"trophy.glb"), export_format="GLB",
        export_yup=True, use_selection=True, export_animations=False, export_texcoords=False)





def pack_frames(frames):
    # Compress a full cycle within the portable edition budget. Do not
    # duplicate the first frame at the loop boundary.
    dest = temp / "spin.webp"
    for quality in (74, 66, 58):
        subprocess.run(["img2webp", "-loop", "0", "-kmin", "11", "-kmax", "20",
                        "-lossy", "-q", str(quality), "-m", "5", "-d", "67",
                        *map(str,frames), "-o", str(dest)], check=True)
        if dest.stat().st_size <= 1_600_000:
            break
    shutil.copyfile(dest, out / "spin.webp")


full = not (args.preview or args.glb or args.still or args.blend)
if full or args.still:
    front = temp / "front.png"
    render(front,640,48)
    subprocess.run(["cwebp","-q","91","-m","6","-alpha_q","98",str(front),
                    "-o",str(out/"trophy.webp")], check=True)
if full:
    frames=[]
    for i in range(90):
        pose(tau*i/90)
        frame = temp / f"spin-{i:03d}.png"
        render(frame,320,20)
        frames.append(frame)
    pack_frames(frames)
    pose(0)
if full or args.glb:
    export_mesh()

"""Petit Poto. Prepare le trophee de la Coupe du Monde de Maracana pour le jeu, avec Blender 5.3 en arriere-plan.

Le modele d'origine (genere par IA) pese 168 Mo : un seul maillage de 5 millions de triangles et trois textures
de 4096 px. scripts/optimize-trophy.mjs le ramene d'abord a un modele detaille mais transportable (textures
d'origine conservees, ~700 000 triangles), puis ce script :
  1. fait un maillage leger par simplification (collapse),
  2. lui calcule un nouveau depliage de texture propre (l'atlas d'origine est coupe en une multitude d'ilots),
  3. cuit sur ce maillage la couleur, le relief et le couple metal/rugosite du modele detaille,
  4. exporte un GLB (images JPEG) que scripts/optimize-trophy.mjs compresse ensuite.

Depuis la racine du projet (le lanceur du Microsoft Store n'affiche rien : lire le journal .log) :
  blender --background --factory-startup --python-exit-code 1 --python art/maracana/trophy.py -- detaille.glb sortie.glb [triangles=50000] [texture=1024]
"""
import bpy, sys, os, math, time, traceback

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if len(args) < 2:
    raise SystemExit('Usage : -- detaille.glb sortie.glb [triangles] [texture]')
HIGH, OUT = os.path.abspath(args[0]), os.path.abspath(args[1])
TRIS = int(args[2]) if len(args) > 2 else 50000
SIZE = int(args[3]) if len(args) > 3 else 1024
LOG = OUT + '.log'
open(LOG, 'w').close()
t0 = time.time()


def log(*a):
    line = '[%6.1fs] %s' % (time.time() - t0, ' '.join(str(x) for x in a))
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=HIGH)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    log('import :', len(meshes), 'maillage(s),', sum(len(o.data.polygons) for o in meshes), 'faces')
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    high = bpy.context.view_layer.objects.active
    high.name = 'detaille'
    mat = high.active_material or high.material_slots[0].material
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    out_node = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')

    def source(socket_name):
        link = bsdf.inputs[socket_name].links
        return link[0].from_socket if link else None
    color_src, metal_src, rough_src = source('Base Color'), source('Metallic'), source('Roughness')
    log('sources : couleur', bool(color_src), 'metal', bool(metal_src), 'rugosite', bool(rough_src))

    # Maillage leger : simplification par fusion d'aretes, sans contrainte de texture.
    low = high.copy()
    low.data = high.data.copy()
    low.name = 'trophee'
    bpy.context.scene.collection.objects.link(low)
    while low.data.uv_layers:
        low.data.uv_layers.remove(low.data.uv_layers[0])
    low.data.materials.clear()
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    # Le modele importe est coupe aux anciennes coutures de texture : on soude les sommets confondus,
    # sinon chaque bord de morceau reste fige et la simplification s'arrete trop tot.
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.00005)
    bpy.ops.mesh.delete_loose()
    bpy.ops.object.mode_set(mode='OBJECT')
    log('apres soudure :', len(low.data.vertices), 'sommets,', len(low.data.polygons), 'triangles')
    ratio = min(1.0, TRIS / max(1, len(low.data.polygons)))
    mod = low.modifiers.new('simplifie', 'DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()
    log('maillage leger :', len(low.data.polygons), 'triangles')

    # Nouveau depliage.
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, area_weight=0.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    log('depliage fait')

    # Cuisson avec Cycles : un echantillon suffit, les valeurs sont deterministes.
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 1
    sc.cycles.use_denoising = False
    b = sc.render.bake
    b.use_selected_to_active = True
    b.cage_extrusion = 0.03
    b.max_ray_distance = 0.08
    b.margin = 8
    b.margin_type = 'EXTEND'
    b.use_clear = True

    def image(name, srgb):
        img = bpy.data.images.new(name, SIZE, SIZE, alpha=False, float_buffer=False)
        img.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
        return img

    img_color, img_normal, img_rm = image('couleur', True), image('relief', False), image('metal_rugosite', False)
    low_mat = bpy.data.materials.new('trophee')
    low_mat.use_nodes = True
    low.data.materials.append(low_mat)
    ltree = low_mat.node_tree
    target = ltree.nodes.new('ShaderNodeTexImage')

    def bake(kind, img, **kw):
        target.image = img
        ltree.nodes.active = target
        bpy.ops.object.select_all(action='DESELECT')
        high.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        bpy.ops.object.bake(type=kind, **kw)
        log('cuisson', img.name, 'faite')

    def emit_from(socket):
        """Le materiau detaille n'affiche plus que cette valeur, en emission, pour la cuire telle quelle."""
        for n in [n for n in tree.nodes if n.name == 'cuisson']:
            tree.nodes.remove(n)
        em = tree.nodes.new('ShaderNodeEmission')
        em.name = 'cuisson'
        tree.links.new(socket, em.inputs['Color'])
        tree.links.new(em.outputs['Emission'], out_node.inputs['Surface'])

    if color_src:
        emit_from(color_src)
        bake('EMIT', img_color)
    # Metal et rugosite : une image, rugosite dans G, metal dans B (disposition glTF).
    gather = tree.nodes.new('ShaderNodeCombineColor')
    gather.mode = 'RGB'
    gather.inputs['Red'].default_value = 1.0
    gather.inputs['Green'].default_value = bsdf.inputs['Roughness'].default_value
    gather.inputs['Blue'].default_value = bsdf.inputs['Metallic'].default_value
    if rough_src:
        tree.links.new(rough_src, gather.inputs['Green'])
    if metal_src:
        tree.links.new(metal_src, gather.inputs['Blue'])
    emit_from(gather.outputs['Color'])
    bake('EMIT', img_rm)
    # Relief : normales tangentes du modele detaille (reliefs de la geometrie et carte de normales).
    tree.links.new(bsdf.outputs['BSDF'], out_node.inputs['Surface'])
    bake('NORMAL', img_normal, normal_space='TANGENT')

    # Materiau final : base, normale et metal/rugosite lisibles par l'exporteur glTF.
    for n in list(ltree.nodes):
        if n.type not in {'OUTPUT_MATERIAL'}:
            ltree.nodes.remove(n)
    p = ltree.nodes.new('ShaderNodeBsdfPrincipled')
    out = next(n for n in ltree.nodes if n.type == 'OUTPUT_MATERIAL')
    ltree.links.new(p.outputs['BSDF'], out.inputs['Surface'])

    def tex(img):
        t = ltree.nodes.new('ShaderNodeTexImage')
        t.image = img
        return t
    tc, tn, tr = tex(img_color), tex(img_normal), tex(img_rm)
    ltree.links.new(tc.outputs['Color'], p.inputs['Base Color'])
    nm = ltree.nodes.new('ShaderNodeNormalMap')
    ltree.links.new(tn.outputs['Color'], nm.inputs['Color'])
    ltree.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    sep = ltree.nodes.new('ShaderNodeSeparateColor')
    ltree.links.new(tr.outputs['Color'], sep.inputs['Color'])
    ltree.links.new(sep.outputs['Green'], p.inputs['Roughness'])
    ltree.links.new(sep.outputs['Blue'], p.inputs['Metallic'])

    bpy.data.objects.remove(high, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='JPEG',
                              export_jpeg_quality=90, export_apply=True, export_yup=True)
    log('export :', OUT, os.path.getsize(OUT), 'octets')


try:
    main()
    open(OUT + '.done', 'w').write('ok')
except Exception:
    log(traceback.format_exc())
    open(OUT + '.done', 'w').write('echec')

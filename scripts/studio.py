"""Load the uncompressed game skeleton back into Blender, check weights and store an editable copy."""
import bpy, sys
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.import_scene.gltf(filepath=str(Path(args[0]).resolve()),import_pack_images=False)
arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
assert len(arms)==8, len(arms)
for obj in arms:
    assert {b.name for b in obj.data.bones} >= {'ShinR','FootL','Hem0Tip','ShortR'}
    # Squelette 0.10 : bassin, clavicules, os de torsion et os de tissu du haut.
    assert {b.name for b in obj.data.bones} >= {'Pelvis','ClavicleL','ArmTwistR','ForearmTwist1L','ForearmTwist2R','Drape','YokeL','BackR','Collar','Bib'}
    assert len(obj.data.bones)==66, len(obj.data.bones)
    assert obj.data.bones['ArmL'].parent.name=='ClavicleL' and obj.data.bones['Neck'].parent.name=='Chest'
    obj.show_in_front=True
    obj.data.display_type='STICK'
for ob in bpy.context.scene.objects:
    if ob.type=='MESH':
        if 'Surface' in ob.name:
            assert max(len(v.groups) for v in ob.data.vertices)<=4
            assert ob.find_armature()
        if '_Skin' in ob.name:
            assert 'Surprise' in ob.data.shape_keys.key_blocks
bpy.ops.object.select_all(action='DESELECT')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.overlay.show_overlays=False
from mathutils import Vector
for i in range(8):
    node=bpy.data.objects.get('P'+str(i))
    if node: node.location.x=(i-3.5)*1.38
bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()),compress=True)
print('Checked',len(arms),'Blender armatures')

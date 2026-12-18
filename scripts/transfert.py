"""Transfert de poids sur le patron extérieur avant de coudre la doublure."""
import sys
from math import pi,cos,sin
import bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from patron import clamp

def object_from(name,mesh):
    data=bpy.data.meshes.new(name)
    data.from_pydata([v['p'] for v in mesh.v],[],mesh.faces)
    data.update()
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    return ob

def weights(body,pieces):
    source=object_from('Peau de référence',body)
    # Les vêtements partent des poids de la peau d'avant la 0.10 (`w0`) : ils
    # ne prennent rien sur les clavicules ni sur les os de torsion, et le bas
    # du maillot reste sur Body.
    folded=[v.get('w0',v['w']) for v in body.v]
    groups=sorted({k for w in folded for k in w})
    for name in groups:source.vertex_groups.new(name=name)
    for i,w in enumerate(folded):
        for bone,value in w.items():
            if value>0:source.vertex_groups[bone].add([i],value,'REPLACE')
    for group,faces in body.groups.items():
        mask=source.vertex_groups.new(name=group)
        mask.add(list({i for f in faces for i in body.faces[f]}),1,'REPLACE')
    for name,m in pieces.items():
        dest=object_from(name,m)
        bpy.ops.object.select_all(action='DESELECT')
        dest.select_set(True)
        bpy.context.view_layer.objects.active=dest
        for bone in groups:dest.vertex_groups.new(name=bone)
        mod=dest.modifiers.new('Interpolation sur peau','DATA_TRANSFER')
        mod.object=source
        mod.use_vert_data=True
        mod.data_types_verts={'VGROUP_WEIGHTS'}
        mod.vert_mapping='POLYINTERP_NEAREST'
        mod.layers_vgroup_select_src='ALL'
        mod.layers_vgroup_select_dst='NAME'
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.object.vertex_group_smooth(group_select_mode='ALL',factor=.47,repeat=6)
        bpy.ops.object.mode_set(mode='OBJECT')
        for i,v in enumerate(m.v):
            # Protéger les coutures proches d’une autre partie du corps.
            # Une manche sous l’aisselle est souvent plus près du thorax.
            original=v['w']
            transferred={dest.vertex_groups[g.group].name:g.weight for g in dest.data.vertices[i].groups}
            allowed={k:w for k,w in transferred.items() if k in original and w>0}
            total=sum(allowed.values())
            if total:
                v['w']={k:.22*val+.78*allowed.get(k,0)/total for k,val in original.items()}
            distribute(v)
            # La ceinture et le haut des jambes du short suivent le bassin.
            if name=='Shorts' and 'Body' in v['w']:v['w']['Pelvis']=v['w'].pop('Body')
        bpy.data.objects.remove(dest,do_unlink=True)
    bpy.data.objects.remove(source,do_unlink=True)

def distribute(v):
    x,y,z=v['p']
    zone=v.get('zone','belt')
    a=v.get('a',0)
    j=v.get('row',0)
    s=zone[-1]
    secondary={}
    amount=0
    if zone=='belt':
        k=clamp((.921-y)/.135)*.6
        side=clamp((x+.07)/.14)
        v['w']={'Body':1-k,'ThighL':k*side,'ThighR':k*(1-side)}
    if zone.startswith('shin'):
        ankle=clamp((.195-y)/.1)
        v['w']={'Shin'+s:1-ankle,'Foot'+s:ankle}
    if zone=='chest':
        amount=.56*clamp((1.19-y)/.235)
        sector=(a%(2*pi))*4/pi
        previous=int(sector)
        for k,w in [(previous,1-(sector-previous)),(previous+1,sector-previous)]:
            secondary['Hem'+str(k%8)+('Tip' if y<1.06 else '')]=w
    elif zone.startswith('arm'):
        amount=.53*clamp((j-.7)/4)
        secondary={'Sleeve'+s:1}
    elif zone.startswith('long'):
        amount=.48*clamp((j-4)/3)
        secondary={'Cuff'+s:1}
    elif zone.startswith('leg'):
        if j<3:
            thigh=[.73,.89,.983][j]
            transferred=v['w'].get('Thigh'+s,0)
            blend=thigh*.87+transferred*.13
            v['w']={'Thigh'+s:blend,'Body':1-blend}
        amount=.54*clamp((j-.5)/4)
        secondary={'Short'+s:.5+.5*cos(a),'Rear'+s:.5-.5*cos(a)}
    v['w']={**{k:w*(1-amount) for k,w in v['w'].items()},**{k:w*amount for k,w in secondary.items()}}

if __name__=='__main__':
    import json
    import os
    import sys
    from pathlib import Path
    path=Path(sys.argv[-1])
    from patron import assemble
    path.write_text(json.dumps(assemble(json.loads(path.read_text())),separators=(',',':')))

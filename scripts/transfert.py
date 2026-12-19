"""Transfert de poids sur le patron extérieur avant de coudre la doublure."""
import sys
from math import pi,cos,sin
import bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from patron import clamp,along,PIVOTS

def smooth(x):
    x=clamp(x)
    return x*x*(3-2*x)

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
        # Os de tissu du haut (recherche tissu § 3.1). Le bas du maillot pend
        # de Drape et non du bassin ; le poids du buste se partage entre le
        # col, l'empiècement d'épaule, le panneau du dos et le plastron.
        w=v['w']
        if 'Body' in w:w['Drape']=w.pop('Body')
        chest=w.pop('Chest',0)
        side='L' if x>=0 else 'R'
        # Empiècement : même champ que la part de clavicule de la peau
        # (`girdle` de patron.py, sans sa retombée vers le cou), pour que
        # l'épaule du maillot suive la peau qu'elle couvre.
        yoke=smooth((abs(x)-.07)/.11)*smooth((y-1.24)/.08)
        rest=1-yoke
        collar=rest*(.62 if j>=10 else .2 if j==9 else 0)
        back=rest*.4*smooth(-z/.07)*smooth((y-1.19)/.06)*(1-smooth((y-1.33)/.05)) if j<10 else 0
        bib=rest*.42*smooth(z/.08)*smooth((y-1.1)/.08)*(1-smooth((y-1.29)/.05)) if j<10 else 0
        left=smooth((x+.05)/.1)
        for bone,share in [('Collar',collar),('Yoke'+side,yoke),('BackL',back*left),('BackR',back*(1-left)),('Bib',bib)]:
            if share*chest>0:w[bone]=share*chest
        w['Chest']=chest*(1-collar-yoke-back-bib)
        # Les particules de l'ourlet (src/drape.ts) donnent leur direction à
        # Hem et HemTip : le bas du maillot leur appartient à 80 %.
        amount=.8*clamp((1.2-y)/.2)
        sector=(a%(2*pi))*4/pi
        previous=int(sector)
        for k,share in [(previous,1-(sector-previous)),(previous+1,sector-previous)]:
            secondary['Hem'+str(k%8)+('Tip' if y<1.06 else '')]=share
    elif zone.startswith('arm') or zone.startswith('long'):
        # Un tube de tissu ne tourne pas avec l'humérus : la manche tient à
        # Sleeve (le repère du bras sans sa torsion) et sa tête à l'empiècement.
        w=v['w']
        arm=w.pop('Arm'+s,0);chest=w.pop('Chest',0)
        # Tête de manche : la peau qu'elle couvre tient à 40 % à la clavicule
        # et au thorax jusqu'à 3 cm sous l'épaule. Avec 20 % seulement, bras
        # levé devant, le devant de la manche entrait dans le haut du torse
        # (touche : 230 croisements en match simulé).
        shares=[.5,.2,0] if zone.startswith('long') else [.6,.42,.18]
        head=max(chest,shares[j]*(arm+chest)) if j<3 else chest
        w['Yoke'+s]=head;w['Sleeve'+s]=arm+chest-head
        if zone.startswith('long'):
            # Du coude au poignet, la manche longue plie exactement comme la
            # peau qu'elle couvre : pas de poids transféré puis lissé.
            if v.get('bend') is not None:
                v['w']=w={'Sleeve'+s:1-v['bend'],'Forearm'+s:v['bend']}
            # La manche longue entoure l'avant-bras jusqu'au poignet : sa part de
            # Forearm se répartit sur les os de torsion comme celle de la peau
            # (chapeaux à 0, 1/3 et 2/3, patron.py). Pondérée sur Forearm seul,
            # elle restait en place quand l'avant-bras tournait dedans.
            fore=w.pop('Forearm'+s,0)
            if fore>0:
                t=3*clamp(along([abs(x),y,z],PIVOTS['Forearm'],PIVOTS['Hand']),0,2/3)
                names=['Forearm'+s,'ForearmTwist1'+s,'ForearmTwist2'+s]
                i=min(1,int(t))
                for name,share in [(names[i],1-(t-i)),(names[i+1],t-i)]:
                    if share>0:w[name]=w.get(name,0)+fore*share
            amount=.48*clamp((j-8)/2)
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

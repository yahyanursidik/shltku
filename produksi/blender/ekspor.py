"""Read bapakanak.blend in Blender background mode. Build an independent web asset scene."""
from math import atan2, pi
from pathlib import Path
import bpy
from mathutils import Vector, Matrix
import numpy as np

root = Path(__file__).resolve().parents[2]
source = bpy.data.scenes['TSB • Ayah dan Anak']
scene = bpy.data.scenes.new('Ikhwan - bagian untuk IK')
bpy.context.window.scene = scene
rig = bpy.data.objects['Rig Anak']

# Build a level coordinate frame from both ears and the original forward direction.
face = bpy.data.objects['Anak • Wajah dan telinga']
ears = [v.co for v in face.data.vertices if abs(v.co.x + .588) > .412]
def center(coords):
    return Vector(np.mean(np.array(coords), axis=0))
left, right = (center([p for p in ears if p.x > -.55]), center([p for p in ears if p.x < -.55]))
axis = (left - right).normalized()
print('Ear axis',axis)
up = Vector((0,0,1))
def basis(x,z):
    y=z.cross(x).normalized()
    return Matrix((x.normalized(),y,x.cross(y).normalized())).transposed().to_4x4()
head = basis(axis,up)
nose = Vector((-.595,-.365,2.902))
def transform(point, orientation, off):
    return Matrix.Translation(Vector(off)) @ orientation.inverted() @ Matrix.Translation(-point)
head_frame = transform(nose, head, (0, -.05, .427))
chest_frame = transform(Vector((-.545,-.287,1.063)),Matrix.Rotation(-.17,4,'Z'),(0,0,0))
skin = {}
def webmesh(suffix, name, mat, where, factor=.43):
    old=bpy.data.objects['Anak • '+suffix]
    data=old.data.copy()
    data.transform(mat)
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=where
    ob.data.name=name
    for i,m in enumerate(ob.data.materials):
        if m.name not in skin:
            simple=bpy.data.materials.new('Web '+m.name)
            simple.diffuse_color=m.diffuse_color
            simple.use_nodes=True
            node=next(n for n in simple.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            node.inputs[0].default_value=m.diffuse_color
            node.inputs['Roughness'].default_value=.74
            skin[m.name]=simple
        ob.data.materials[i]=skin[m.name]
    mod=ob.modifiers.new('Ringkas','DECIMATE')
    mod.ratio=factor
    bpy.context.view_layer.objects.active=ob
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob
webmesh('Baju koko','Baju',chest_frame,(0,0,1.12),.38)
for source_name,dest in [('Wajah dan telinga','Wajah'),('Senyum','Senyum'),('Peci • beludru','Peci'),('Rambut','Rambut')]:
    ob=webmesh(source_name,dest,head_frame,(0,0,2.515),.55)
    coords=np.array([v.co[:] for v in ob.data.vertices])
    print(dest, coords.min(axis=0),coords.max(axis=0))
for i,k in ((-1,'R'),(1,'L')):
    wrist=rig.data.bones['Telapak.'+k].head_local
    end=rig.data.bones['Tengah.'+k].tail_local
    direct=(end-wrist).normalized()
    thumb=rig.data.bones['Telunjuk.'+k].tail_local-rig.data.bones['Kelingking.'+k].tail_local
    # Both meshes extend along local +X with thumb on +Z. Local Y is palm normal for right hand.
    h=webmesh('Tangan.'+k,'Tangan'+k,transform(wrist,basis(direct,thumb),(0,0,0)),(.57*i,0,1.76),.47)
    h.rotation_euler[1]=pi/2
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(root/'public/model/ikhwan.glb'),use_active_scene=True,export_format='GLB',export_animations=False,export_yup=True)
bpy.context.window.scene=source
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'produksi/blender/Ikhwan.blend'),copy=True,compress=True)

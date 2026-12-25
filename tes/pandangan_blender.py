"""Check the plain face and the direction of the head in Blender."""
import bpy
from mathutils import Vector

scene = bpy.data.scenes['Shalat']
bpy.context.window.scene = scene
timeline = scene.timeline_markers

def objects(prefix):
    return [o for o in scene.objects if o.name.startswith('Shalat_'+prefix+'_')]

def single(part):
    found = objects(part)
    assert len(found) == 1, (part, [o.name for o in found])
    return found[0]

def points(obj):
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [mesh.matrix_world @ v.co for v in mesh.data.vertices]

# Verify that the export contains no hidden eye or brow nodes.
for obj in bpy.data.objects:
    assert not any(token in obj.name for token in ('_Mata_', '_Pupil_', '_Kelopak_', '_Sklera_', '_Iris_', '_Alis_', '_Arah_')), obj.name

def forward(part):
    return (single(part).matrix_world.to_3x3() @ Vector((0,-1,0))).normalized()

def sample(name):
    scene.frame_set(timeline[name].frame)

sample('Dahi dan hidung di sajadah')
face = single('Wajah_1')
vertices = list(zip(face.data.vertices, points(face)))
forehead = min((point for v,point in vertices if .55 < v.co.z < .644),key=lambda p:p.z)
nose = min((point for v,point in vertices if .35 < v.co.z < .47),key=lambda p:p.z)
assert all(abs(p.z) < .004 for p in (forehead,nose)), (forehead,nose)
assert min(p.z for p in points(single('Peci_1'))) > .008
print('Dahi dan hidung', forehead, nose)
for name in ['Pandangan ke tempat sujud', 'Kepala sejajar punggung', 'Pandangan saat iftirasy', 'Pandangan saat tawarruk']:
    sample(name)
    direction=forward('Kepala')
    assert direction.z<0, (name, direction)
    if 'punggung' in name:
        assert direction.z<-.99 and direction.angle(forward('Dada'))<.003
    elif 'saat' in name:
        assert direction.x<-.1 and direction.z<-.25
    print(name, 'OK')
for suffix in ['', ' saat iftirasy']:
    for label,sign in [('kanan',-1),('kiri',1)]:
        name = 'Salam '+label+suffix
        sample(name)
        direction=forward('Kepala')
        assert direction.x * sign > .9 and direction.z < 0, (name,direction)
        print(name,'OK')

"""Check fractional frames on the actual evaluated Akhwat rig after import."""
import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.data.scenes['Shalat']
bpy.context.window.scene = scene
meshes = [o for o in scene.objects if o.type == 'MESH' and o.active_material and not o.hide_render]


def parts(*names):
    return [o for o in meshes if o.active_material.name.split('.')[0] in names]


def surface(obj, graph):
    current = obj.evaluated_get(graph)
    points = [current.matrix_world @ p.co for p in current.data.vertices]
    faces = [tuple(t.vertices) for t in current.data.loop_triangles]
    return BVHTree.FromPolygons(points, faces, all_triangles=True), faces, points


def sample(clip, offset):
    frame = scene.timeline_markers['Shalat_' + clip].frame + int(offset)
    scene.frame_set(frame, subframe=offset - int(offset))
    return bpy.context.evaluated_depsgraph_get()


cape, = parts('Khimar_sulam')
skirt, = parts('Rok_mukena')
sleeves = parts('Lengan_kanan', 'Lengan_kiri')
inner = parts('Baju_2', 'Pinggang', 'Celana_kanan', 'Celana_kiri')
socks = parts('Telapak_kaki', 'Jari_kaki')
hands = parts('Ibu_jari', 'Tangan', 'Jari')
fingers = [obj for obj in hands if any('Kelingking' in g.name for g in obj.vertex_groups)]
assert [len(group) for group in (sleeves, inner, socks, hands, fingers)] == [2, 4, 4, 12, 2]

# Both endpoints were clear when the finger clipped the front between
# frames 7 and 8. Inspect the rotation of the whole hand around that turn.
for clip in ['sujud_sedekap', 'sujud_lutut_sedekap']:
    smallest = float('inf')
    for tick in range(5 * 16, 10 * 16 + 1):
        graph = sample(clip, tick / 16)
        cloth = surface(cape, graph)[0]
        for finger in fingers:
            digit, _, points = surface(finger, graph)
            assert not cloth.overlap(digit), (clip, tick / 16, finger.name)
            smallest = min(smallest, min(cloth.find_nearest(p)[3] for p in points))
    assert smallest > 0.001, (clip, smallest)
    print(clip, 'jarak titik kelingking terdekat', smallest, flush=True)


def joined(first, second, i, j):
    # Two separate meshes share the coordinates of the sewn sleeve edge.
    return any((first[2][a] - second[2][b]).length < 1e-5
               for a in first[1][i] for b in second[1][j])


windows = [
    ('sujud_sedekap', 3, 26), ('sujud_lutut_sedekap', 3, 26),
    ('sujud', 13, 25), ('sujud_lutut', 13, 23),
    # The trunk travels furthest over the toes here. Cover both landing
    # orders and the return from the floor, not just the settled poses.
    ('sujud', 56, 85), ('sujud_lutut', 56, 79),
    ('bangkit_langsung', 43, 74), ('bangkit', 108, 124),
    ('duduk', 23, 40), ('sujud_kedua', 65, 83),
    ('bangkit', 68, 97), ('bangkit_langsung', 0, 28), ('bangkit_ketiga', 8, 33),
    # The palms roll off the mat, then the right hand passes the left cuff.
    ('bangkit', 124, 138), ('bangkit', 159, 184), ('bangkit_langsung', 97, 136),
    ('bangkit_ketiga', 56, 69), ('bangkit_ketiga', 117, 136),
    ('ruku', 80, 104), ('itidal', 0, 17), ('duduk', 75, 88), ('sujud_kedua', 12, 24),
    ('tasyahud', 81, 93), ('akhir', 8, 21), ('akhir', 81, 98),
]
count = 0
for clip, start, end in windows:
    for tick in range(start * 4, end * 4):
        if tick % 4 == 0:
            continue
        context = (clip, tick / 4)
        graph = sample(*context)
        outer, lap = surface(cape, graph), surface(skirt, graph)
        assert not outer[0].overlap(lap[0]), (context, 'rok dan mukena')
        for layer in (outer, lap):
            tree, faces, points = layer
            assert min(p.z for p in points) > 0, (context, 'sajadah')
            for i, j in tree.overlap(tree):
                if i < j and set(faces[i]).isdisjoint(faces[j]):
                    assert joined(layer, layer, i, j), (context, 'lipatan', i, j)
        for obj in hands + inner + sleeves + socks:
            other = surface(obj, graph)
            assert not lap[0].overlap(other[0]), (context, 'rok', obj.name)
            for i, j in outer[0].overlap(other[0]):
                assert obj in sleeves and joined(outer, other, i, j), (context, obj.name, i, j)
        count += 1
    print(clip, start, end, 'lulus', (end - start) * 3, 'sampel', flush=True)
print('Sampel sela bingkai pada lipatan mukena', count, flush=True)

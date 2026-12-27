"""Check all eight exported Wudhu actions and the gaps between NLA strips."""
import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.data.scenes['Wudhu']
bpy.context.window.scene = scene
markers = scene.timeline_markers
objects = [o for o in scene.objects if o.type == 'MESH' and o.active_material]


def parts(*names):
    return [o for o in objects if o.active_material.name.split('.')[0] in names]


def frame(name):
    return markers['Wudhu_' + name].frame


def evaluate(f):
    scene.frame_set(int(f), subframe=f - int(f))
    return bpy.context.evaluated_depsgraph_get()


def points(o, graph):
    mesh = o.evaluated_get(graph)
    transform = mesh.matrix_world
    return [transform @ v.co for v in mesh.data.vertices]


arms = parts('Lengan_gulung_kanan', 'Lengan_gulung_kiri')
hands = parts('Tangan', 'Ibu_jari', 'Jari')
feet = parts('Celana_kanan', 'Celana_kiri', 'Telapak_kaki', *('Jari_kaki_' + str(i) for i in range(1, 6)))
head = [o for o in objects if o.name.startswith(('Wudhu_Wajah_', 'Wudhu_Rambut_'))]
lever = [o for o in objects if o.parent and o.parent.name.startswith('Wudhu_Gagang_keran_')]
assert (len(head), len(lever)) == (4, 3), [o.name for o in head + lever]
assert (len(arms), len(hands), len(feet)) == (2, 12, 14), [o.name for o in arms + hands + feet]
assert markers['Ganti tangan'].frame == frame('siku') + 252
assert markers['Ganti kaki'].frame == frame('kaki') + 324

# During each gap between two NLA strips the player must hold the last
# pose, including the subframes that Blender evaluates for motion blur.
for step in ('tangan', 'mulut', 'wajah', 'siku', 'usap', 'kaki', 'tutup'):
    start = frame(step) - 1
    graph = evaluate(start)
    held = {o: points(o, graph)[::23] for o in arms + hands + feet + head + lever}
    for offset in (.25, .5, .75, 1):
        graph = evaluate(start + offset)
        for obj, before in held.items():
            after = points(obj, graph)[::23]
            drift = max((a - b).length for a, b in zip(before, after))
            assert drift < .0001, (step, obj.name, offset, drift)

graph = evaluate(frame('siku'))
sides = [[o for o in arms + hands if (sum(v.x for v in points(o, graph)) > 0) == i] for i in range(2)]
assert [len(s) for s in sides] == [7, 7]
triangles = {o: [tuple(f.vertices) for f in o.evaluated_get(graph).data.loop_triangles]
             for o in arms + hands + feet + head + lever}


def tree(o, graph):
    return BVHTree.FromPolygons(points(o, graph), triangles[o], all_triangles=True)


actions = [('siap', 4), ('tangan', 12), ('mulut', 12), ('wajah', 10),
           ('siku', 21), ('usap', 12), ('kaki', 27), ('tutup', 4)]
for index, (action, seconds) in enumerate(actions):
    start = frame(action)
    end = frame(actions[index + 1][0]) - 1 if index + 1 < len(actions) else scene.frame_end
    count = 2 * (end - start)
    assert count == seconds * 48
    for tick in range(count + 1):
        graph = evaluate(start + tick / 2)
        right, left = [[tree(o, graph) for o in group] for group in sides]
        assert not any(a.overlap(b) for a in right for b in left), (action, tick, 'lengan dan tangan')
        targets = {'kaki': feet, 'siap': lever, 'tutup': lever,
                   'mulut': head, 'wajah': head, 'usap': head}.get(action, [])
        obstacles = [tree(o, graph) for o in targets]
        assert not any(a.overlap(b) for a in right + left for b in obstacles), (action, tick, 'kontak')
    print('Wudhu', action, count + 1, 'poses OK', flush=True)

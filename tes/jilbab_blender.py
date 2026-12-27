"""Inspect the evaluated cloth and hands through all eight wudhu clips."""
import sys
import bpy
from mathutils.bvhtree import BVHTree

scene = bpy.data.scenes['Wudhu']
bpy.context.window.scene = scene
marker = lambda name: scene.timeline_markers['Wudhu_' + name].frame
scene.frame_set(marker('wajah'))
meshes = [o for o in scene.objects if o.type == 'MESH' and o.active_material and not o.hide_render]


def parts(*names):
    return [o for o in meshes if o.active_material.name.split('.')[0] in names]


# Armature deformation preserves topology. Cache indices, never positions.
topology = {}


def surface(obj, graph):
    current = obj.evaluated_get(graph)
    world = current.matrix_world
    points = [world @ p.co for p in current.data.vertices]
    if obj not in topology:
        topology[obj] = [tuple(t.vertices) for t in current.data.loop_triangles]
    faces = topology[obj]
    return BVHTree.FromPolygons(points, faces, all_triangles=True), points, faces


hood, = parts('Kerudung')
cape, = parts('Khimar_sulam')
face, = parts('Rona_wajah')
sleeves = parts('Lengan_kanan', 'Lengan_kiri')
hands = parts('Ibu_jari', 'Tangan', 'Jari')
assert len(hands) == 12 and len(sleeves) == 2
# The two cupped hands start on opposite sides. Keep these identities as
# the free hand crosses the midline, even for meshes reparented on import.
side = {o: o in parts('Lengan_kiri') for o in sleeves}
graph = bpy.context.evaluated_depsgraph_get()
for obj in hands:
    _, points, _ = surface(obj, graph)
    side[obj] = sum(p.x for p in points) > 0
assert sum(side.values()) == 7


# Include the turns between arms, the return from the ears, and the
# sections of the foot wash where the hem comes closest to the lining.
turns = {
    'wajah': (.26, .26 + 1 / 3, .26 + 2 / 3),
    'siku': (.47, .97),
    'usap': (.965,),
    'kaki': (.197, .5, .92),
}


def inspect(name, after, seconds):
    start = marker(name)
    end = marker(after) - 1
    assert end - start == scene.render.fps * seconds
    smallest = float('inf')
    skirt, = parts('Rok_wudhu')
    palms = parts('Tangan')
    socks = parts('Telapak_kaki', 'Jari_kaki')
    pants = parts('Celana_kanan', 'Celana_kiri')
    assert len(palms) == 2 and len(socks) == 4 and len(pants) == 2
    samples = 0
    frames = end - start
    for quarter in range(4 * frames + 1):
        p = quarter / (4 * frames)
        near = min(
            abs(p - t) for t in (0, 1, *turns.get(name, ()))
        ) * seconds <= .4
        if quarter % 2 and not near:
            continue
        samples += 1
        tick = quarter / 2
        scene.frame_set(start + quarter // 4, subframe=(quarter % 4) * .25)
        graph = bpy.context.evaluated_depsgraph_get()
        assert not hood.hide_render and not cape.hide_render
        cloth, points, faces = surface(cape, graph)
        skull, head, _ = surface(hood, graph)
        assert min(p.z for p in head) > (1.4 if name == 'kaki' else 1.6) and max(p.z for p in head) < 3.1
        skin, _, _ = surface(face, graph)
        layers = {}
        if name == 'kaki' or near:
            assert not skirt.hide_render and all(not o.hide_render for o in socks)
            lower, hem, _ = surface(skirt, graph)
            assert min(p.z for p in hem) > 0
            assert not cloth.overlap(lower), ('rok dan jilbab', tick)
            feet = [surface(obj, graph)[0] for obj in socks + pants]
            assert all(not lower.overlap(part) for part in feet), ('rok dan kaki', tick)
        for obj in hands + sleeves:
            mesh, vertices, indices = surface(obj, graph)
            label = (name, tick / 2, obj.name)
            assert not skull.overlap(mesh), ('kerudung', label)
            assert not skin.overlap(mesh), ('wajah', label)
            if name == 'kaki' or near:
                assert not lower.overlap(mesh), ('rok', label)
                if name == 'kaki' and abs(tick - frames) <= 8 and obj in palms:
                    gap = min(lower.find_nearest(p)[3] for p in vertices)
                    assert 0 < gap < .015, ('telapak di lutut', label, gap)
                assert all(not mesh.overlap(part) for part in feet), ('kaki', label)
            for a, b in cloth.overlap(mesh):
                # Corresponding seam vertices are the only permitted contact.
                assert obj in sleeves and any(
                    (points[i] - vertices[j]).length < 1e-5
                    for i in faces[a] for j in indices[b]
                ), ('jilbab', label, a, b)
            if name != 'usap':
                for other, layer in layers.items():
                    if side[obj] != side[other]:
                        assert not mesh.overlap(layer), ('lengan menyilang', label, other.name)
            layers[obj] = mesh
            if name == 'usap' and obj in hands and tick % 8 == 0:
                smallest = min(smallest, min(skull.find_nearest(p)[3] for p in vertices))
        if name == 'mulut' and tick % 192 in (85, 131):
            dist = min(skin.find_nearest(p)[3] for o in hands if not side[o]
                       for p in surface(o, graph)[1])
            assert 0 < dist < .026, (name, tick, dist)
        if name == 'siku' and tick % 168 == 124:
            # Each pass should actually approach the elbow it demonstrates.
            held = next(o for o in sleeves if side[o] == (tick >= 504))
            dist = min(layers[held].find_nearest(p)[3] for o in hands if side[o] != side[held]
                       for p in surface(o, graph)[1])
            assert 0 < dist < .028, (name, tick, dist)
    if name == 'usap':
        assert 0 < smallest < .024, smallest
    print(name, samples, 'sampel', flush=True)


def inspect_transitions():
    # The frames on either side can match perfectly while the NLA stack
    # falls back to the bind pose between them. Inspect the actual skin.
    layers = [hood, cape, face] + sleeves + hands + parts('Rok_wudhu', 'Telapak_kaki', 'Jari_kaki')
    assert len(layers) == 22

    def points(frame, offset=0):
        scene.frame_set(frame, subframe=offset)
        graph = bpy.context.evaluated_depsgraph_get()
        out = []
        for obj in layers:
            assert not obj.hide_render, (frame, offset, obj.name)
            mesh = obj.evaluated_get(graph)
            out.extend(mesh.matrix_world @ p.co for p in mesh.data.vertices)
        return out

    for name in ('tangan', 'mulut', 'wajah', 'siku', 'usap', 'kaki', 'tutup'):
        start = marker(name)
        last = points(start - 1)
        for offset in (.25, .5, .75, 1):
            current = points(start - 1, offset) if offset < 1 else points(start)
            assert len(current) == len(last)
            delta = max((a - b).length for a, b in zip(last, current))
            assert delta < .00002, (name, offset, delta)
    print('7 sambungan wudhu pada seperempat bingkai', flush=True)


def inspect_teaching_foot():
    start = marker('kaki_detail')
    frames = scene.render.fps * 27
    assert scene.frame_end - start == frames
    guides = [o for o in scene.objects if o.type == 'MESH' and o.active_material
              and o.active_material.name.startswith(('Peraga_', 'Batas_mata_kaki'))]
    skirt, = parts('Rok_wudhu')
    for tick in range(2 * frames + 1):
        scene.frame_set(start + tick // 2, subframe=(tick % 2) * 0.5)
        graph = bpy.context.evaluated_depsgraph_get()
        assert hood.hide_render and cape.hide_render and skirt.hide_render
        foot = [o for o in guides if not o.hide_render]
        shown = [o.active_material.name.split('.')[0] for o in foot]
        name = 'kanan' if tick < frames else 'kiri'
        assert 'Peraga_' + name in shown and 'Batas_mata_kaki' in shown, (tick, shown)
        assert sum(n.startswith('Peraga_jari_') for n in shown) == 5
        objects = {o: surface(o, graph)[0] for o in foot}
        for obj in hands:
            assert not obj.hide_render
            palm = surface(obj, graph)[0]
            for other, layer in objects.items():
                if other in side and side[obj] == side[other]:
                    continue
                assert not palm.overlap(layer), ('kaki_detail', tick / 2, obj.name, other.name)
            objects[obj] = palm
    print('kaki_detail', tick + 1, 'sampel', flush=True)


def inspect_teaching_head():
    start = marker('usap_detail')
    frames = marker('kaki_detail') - start - 1
    assert frames == scene.render.fps * 12
    head = [o for o in scene.objects if o.type == 'MESH'
            and o.name.startswith(('Wudhu_Skema_kepala_', 'Wudhu_Skema_Wajah_'))]
    assert len(head) == 3, [o.name for o in head]
    for tick in range(2 * frames + 1):
        scene.frame_set(start + tick // 2, subframe=(tick % 2) * 0.5)
        graph = bpy.context.evaluated_depsgraph_get()
        assert hood.hide_render and cape.hide_render and face.hide_render
        assert not any(o.hide_render for o in head + hands)
        model = [surface(o, graph)[0] for o in head]
        for obj in hands:
            hand = surface(obj, graph)[0]
            assert not any(hand.overlap(shape) for shape in model), ('usap_detail', tick / 2, obj.name)
    print('usap_detail', tick + 1, 'sampel', flush=True)


inspect_teaching_head()
if '--peraga-kepala' not in sys.argv:
    inspect_transitions()
    inspect_teaching_foot()
    inspect('kaki', 'tutup', 27)
    inspect('siap', 'tangan', 4)
    inspect('tutup', 'usap_detail', 4)
    inspect('tangan', 'mulut', 12)
    inspect('mulut', 'wajah', 12)
    inspect('wajah', 'siku', 10)
    inspect('siku', 'usap', 21)
    inspect('usap', 'kaki', 12)

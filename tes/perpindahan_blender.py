"""Check actual weight-bearing surfaces in the exported prayer clips."""
import bpy

scene = bpy.data.scenes['Shalat']
bpy.context.window.scene = scene
timeline = scene.timeline_markers

def paired(part):
    found = [o for o in scene.objects if o.type == 'MESH' and o.active_material
             and o.active_material.name.split('.')[0] in {part, part+'_kanan', part+'_kiri'}]
    assert len(found) == 2, (part, [o.name for o in found])
    return found

def floor(mesh):
    current = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return min((current.matrix_world @ v.co).z for v in current.data.vertices)

hands = paired('Tangan')
legs = paired('Celana')
toes = paired('Jari_kaki')
face, = [o for o in scene.objects if o.name.startswith('Shalat_Wajah_1_')]
# The lowest point on the trouser mesh is the knee when kneeling.
for marker, palms, kneeling, head in [
    ('Lutut sebelum tangan',False,True,False),
    ('Tangan menyusul setelah lutut',True,True,False),
    ('Dahi dan hidung setelah lutut',True,True,True),
    ('Angkat kepala dari sujud kedua',True,True,False),
    ('Bangkit tanpa duduk istirahat',False,True,False),
    ('Kedua lutut beranjak dari alas',False,False,False),
    ('Tekuk kedua lutut', False, False, False),
    ('Tangan sebelum lutut', True, False, False),
    ('Kedua lutut menapak', True, True, False),
    ('Dahi dan hidung di sajadah', True, True, True),
    ('Kembali dari duduk ke sujud', True, True, False),
    ('Kedua telapak di paha', False, True, False),
    ('Kedua telapak di lutut', False, True, False),
    ('Kedua tangan lepas dari lutut', False, True, False),
    ('Kembali menumpu setelah tangan di lutut', True, True, False),
    ('Duduk istirahat', False, True, False),
    ('Tangan menumpu untuk bangkit', True, True, False),
    ('Lutut terangkat', True, False, False),
    ('Luruskan tungkai', False, False, False),
    ('Bertumpu setelah tasyahud awal', True, True, False),
    ('Angkat tangan pada rakaat ketiga', False, False, False),
]:
    scene.frame_set(timeline[marker].frame)
    for group, contact in [(hands, palms), (legs, kneeling), ([face], head)]:
        for obj in group:
            z = floor(obj)
            assert (-.003 < z < .009 if contact else z > .025), (marker, obj.name, z)
    assert abs(min(map(floor, toes))) < .003, marker
    print(scene.frame_current, marker, 'OK')

# Repeat the check on every frame of the support interval, not just its ends.
for clip, start, end in [('sujud', 81, 135), ('bangkit', 96, 123), ('bangkit_ketiga', 28, 54), ('sujud_lutut',99,138), ('bangkit_langsung',0,27)]:
    first = timeline['Shalat_'+clip].frame
    anchor = []
    for offset in range(start, end+1):
        scene.frame_set(first+offset)
        centres = [o.matrix_world.translation.copy() for o in hands]
        if not anchor:
            anchor = centres
        assert all((p-q).length < .002 for p,q in zip(centres, anchor)), (clip, offset)
        assert all(-.002 < floor(obj) < .009 for obj in hands), (clip, offset)
    print(clip, 'tumpuan stabil', end-start+1, 'bingkai')

# The teaching collection is separate from the complete four-rak'ah scene.
# Check the entire NLA layout and both sides of all 31 movement boundaries.
lessons=[s.name for s in bpy.data.scenes if 'Isya' in s.name]
assert len(lessons)==60
for lesson in lessons:
    scene=bpy.data.scenes[lesson]
    bpy.context.window.scene = scene
    starts = sorted(m.frame for m in scene.timeline_markers)
    assert len(starts) == 32 and starts[0] == 1
    animated = [o for o in scene.objects if o.animation_data and o.animation_data.nla_tracks]
    assert len(animated) == len([ob for ob in bpy.data.scenes['Shalat'].objects if ob.animation_data and ob.animation_data.nla_tracks])
    assert animated
    actions = [strip.action.name for strip in animated[0].animation_data.nla_tracks[0].strips]
    index = ('_illallah' if 'Illallah' in lesson else '') + ('_gerak' if 'Gerak' in lesson else '')
    grip = '_genggam' if 'Genggam' in lesson else ''
    if lesson.endswith(('-Lutut-Kiri','-Dua-Lutut')):
        grip += '_lutut_kiri'
    if lesson.endswith(('-Lutut-Kanan','-Dua-Lutut')):
        grip += '_lutut_kanan'
    assert actions.count('Shalat_tasyahud'+index+grip)==actions.count('Shalat_akhir'+index+grip)==1
    assert actions[-1]==('Shalat_salam_kedua' if 'Sesudah' in lesson else 'Shalat_salam')+grip
    lift = '_telinga' if 'Telinga' in lesson else ''
    fold = '_sedekap' if 'Sedekap' in lesson else ''
    knees = '_lutut' if 'Isya-Lutut-' in lesson else ''
    assert actions.count('Shalat_sujud'+knees+fold)==4
    assert actions.count('Shalat_takbir'+lift)==1 and actions.count('Shalat_ruku'+lift)==4
    assert actions.count('Shalat_itidal'+lift+fold)==4
    assert actions.count('Shalat_bangkit_langsung')==(2 if 'Langsung' in scene.name else 0)
    between = '_tangan_lutut' if lesson == 'Isya-Tangan-di-Lutut' or (lesson.startswith(('Isya-Telunjuk-Antara-', 'Isya-Isyarat-Doa-', 'Isya-Antara-Kiri-')) and lesson.endswith('-Lutut')) else ''
    if lesson.endswith('-Kiri-Terbuka'):
        between += '_terbuka'
    if '-Kiri-Pegang-' in lesson:
        between += '_pegang'
    if '-Kiri-Paha-' in lesson:
        between += '_paha'
    pulse = '_gerak_doa' if 'Isyarat-Doa' in lesson else ''
    if 'Telunjuk-Antara' in lesson or pulse:
        between += '_telunjuk'
        if '-Lingkaran-' in lesson:
            between += '_lingkaran'
    assert actions.count('Shalat_duduk'+between+pulse)==actions.count('Shalat_sujud_kedua'+between)==4
    assert actions.count('Shalat_bangkit_ketiga'+lift+grip)==1
    for obj in animated:
        strips = obj.animation_data.nla_tracks[0].strips
        assert len(strips) == len(starts)
        for n, strip in enumerate(strips):
            end = starts[n+1]-1 if n+1 < len(starts) else scene.frame_end
            assert abs(strip.frame_start-starts[n]) < .001 and abs(strip.frame_end-end) < .001
            assert strip.action_slot is not None and abs(strip.scale-1)<.001
    parts = [o for o in scene.objects if o.name.startswith(('Shalat_Kepala_', 'Shalat_Telapak_kanan_',
             'Shalat_Telapak_kiri_', 'Shalat_Kaki_kanan_', 'Shalat_Kaki_kiri_', 'Shalat_Pinggang_'))]
    assert len(parts)==6, [o.name for o in parts]
    for at in starts[1:]:
        scene.frame_set(at-1)
        before = [ob.matrix_world.copy() for ob in parts]
        scene.frame_set(at)
        for obj, prev in zip(parts,before):
            curr = obj.matrix_world
            delta = (curr.translation-prev.translation).length
            assert delta<.001 and curr.translation.length>.08, (at,obj.name,delta,curr.translation)
            for row in range(3):
                assert (curr[row]-prev[row]).length < .002, (at,obj.name,prev,curr)
    print(scene.name, len(animated), 'animated objects,', len(starts)-1,'continuous joins,',scene.frame_end,'frames OK')

"""Verify finger motion in the imported skeleton and in the assembled lessons."""
import bpy
from mathutils import Vector

def hand(scene,side='kanan'):
    rig, = (o for o in scene.objects if o.type == 'ARMATURE' and 'Telunjuk' in o.name
            and o.parent.name.startswith('Shalat_Telapak_'+side+'_'))
    return rig

def tip(rig):
    bone, = (b for b in rig.pose.bones if 'Telunjuk_sendi_2_' in b.name)
    return rig.matrix_world @ bone.matrix @ Vector((0, .145*.303, 0))

def other_tips(rig):
    points=[]
    for digit, joint, length in [('Ibu_jari',1,.071), ('Tengah',2,.161*.303)]:
        arm, = (o for o in rig.parent.children if o.type=='ARMATURE' and digit in o.name)
        bone, = (b for b in arm.pose.bones if digit+'_sendi_'+str(joint)+'_' in b.name)
        points.append(arm.matrix_world @ bone.matrix @ Vector((0,length,0)))
    return points

scene = bpy.data.scenes['Shalat']
bpy.context.window.scene = scene
rig = hand(scene)
left = hand(scene,'kiri')

def left_points():
    return [left.parent.matrix_world.translation.copy(), tip(left), *other_tips(left)]

def anchored(before):
    return all((a-b).length < .001 for a,b in zip(before,left_points()))

def sample(clip, p):
    name = 'Shalat_' + clip
    scene.frame_set(scene.timeline_markers[name].frame + round(bpy.data.actions[name].frame_range[1] * p))
    return tip(rig)

# Check the open palms, then the optional gesture on each support.
for suffix in ('', '_tangan_lutut'):
    held = []
    for clip, fraction in [('duduk', .916), ('duduk', 1), ('sujud_kedua', 0)]:
        sample(clip+suffix, fraction)
        current = []
        for arm, z in [(rig, .9547), (left, .9696)]:
            wrist = arm.parent.matrix_world.translation.copy()
            index = tip(arm)
            thumb, middle = other_tips(arm)
            assert index.z < wrist.z and (thumb-middle).length > .075
            assert (-middle.y-z > .08 if suffix else -middle.y-z < -.04), (clip,suffix,middle)
            current.extend((wrist,index,thumb,middle))
        if held:
            assert max((a-b).length for a,b in zip(held,current)) < .001, (clip, suffix)
        held = current
    print('Kedua tangan di antara dua sujud', 'lutut' if suffix else 'paha', 'OK')
    seat = 'duduk'+suffix+'_telunjuk'
    down = 'sujud_kedua'+suffix+'_telunjuk'
    flat = sample(seat,.56)
    placed = left_points()
    ready = sample(seat,.67)
    wrist = rig.parent.matrix_world.translation.copy()
    raised = sample(seat,.916)
    assert anchored(placed) and raised.z > ready.z+.035 and raised.z > wrist.z+.075, seat
    assert (rig.parent.matrix_world.translation-wrist).length < .001
    assert (sample(down,0)-raised).length < .001
    assert (sample(down,.067)-ready).length < .002 and anchored(placed)
    assert (sample(down,.18)-flat).length < .002 and anchored(placed)
    print('Isyarat di antara dua sujud',seat,'OK')
    still = sample(seat,.84)
    assert (still-raised).length < .001
    moving = seat+'_gerak_doa'
    for t in (.77*6.6/8.6, .74, .831, 1):
        current = sample(moving,t)
        assert anchored(placed) and (rig.parent.matrix_world.translation-wrist).length < .001
        if t == .74:
            assert ready.z+.008 < current.z < raised.z-.014, (moving,ready,current,raised)
        else:
            assert (current-raised).length < .001
    assert (current-sample(down,0)).length < .001
    print('Gerak telunjuk saat mengulang doa',moving,'OK')
    for shape in ('', '_lingkaran'):
        for clip, t in [(seat+shape, .67), (seat+shape, .916), (seat+shape+'_gerak_doa', .74),
                        (seat+shape+'_gerak_doa', 1), (down+shape, 0), (down+shape, .067)]:
            sample(clip, t)
            thumb, middle = other_tips(rig)
            assert anchored(placed) and (rig.parent.matrix_world.translation-wrist).length < .001
            gap = (thumb-middle).length
            assert (gap < .014 if shape else gap > .075), (clip, t, gap)
        assert (sample(down+shape,.18)-flat).length < .002 and anchored(placed)
        print('Bentuk tangan di antara dua sujud', seat+shape, 'OK')

for support in ('_pegang','_tangan_lutut_pegang','_tangan_lutut_paha'):
    sample('duduk'+support,.916)
    contact = left_points()
    assert (-contact[-1].y > 1.049 if support.endswith('_pegang') else -contact[-1].y < .93), (support,contact)
    for gesture in ('','_telunjuk','_telunjuk_lingkaran'):
        exit_clip='sujud_kedua'+support+gesture
        for move in (('', '_gerak_doa') if gesture else ('',)):
            seat='duduk'+support+gesture+move
            sample(seat,.916)
            assert anchored(contact),seat
            sample(seat,1)
            assert anchored(contact),seat
            sample(exit_clip,0)
            assert anchored(contact),exit_clip
        sample(exit_clip,.647 if gesture else .569)
        assert tip(left).z < .08,exit_clip
    print('Tangan kiri di antara dua sujud',support,'OK')

# Each right-hand position has exactly the same articulation with the
# left hand on the thigh, open on the knee, or cupping the knee.
for same_left in (('', '_tangan_lutut_paha'), ('_terbuka', '_tangan_lutut'), ('_pegang','_tangan_lutut_pegang')):
    for gesture in ('','_telunjuk','_telunjuk_lingkaran'):
        for pulse in (('','_gerak_doa') if gesture else ('',)):
            for phase,p in [('duduk',.916), ('sujud_kedua',0), ('sujud_kedua',.647)]:
                suffix=gesture+(pulse if phase=='duduk' else '')
                for on_knee,support in enumerate(same_left):
                    clip=phase+support+suffix
                    index=sample(clip,p)
                    wrist=rig.parent.matrix_world.translation.copy()
                    if not on_knee:
                        keep=left_points()
                    else:
                        assert anchored(keep), (clip,p)
                    if p==.647:
                        assert index.z < .08 and wrist.z < .15, (clip,wrist,index)
                    else:
                        assert (-wrist.y > .77 if on_knee else -wrist.y < .66), (clip,wrist)
                        if gesture:
                            assert index.z>wrist.z+.075, (clip,index)
                        else:
                            assert index.z<wrist.z, (clip,index)
    print('Letak tangan kanan di antara dua sujud',same_left,'OK')

for seat in ('tasyahud', 'akhir'):
  for grip in (base+end for end in ('','_lutut_kanan')
               for base in ('', '_genggam','_lutut_kiri','_genggam_lutut_kiri')):
    for suffix in ('', '_gerak', '_illallah', '_illallah_gerak'):
        clip = seat+suffix+grip
        start = .7 if 'illallah' in suffix else .48
        ready = sample(clip, .47)
        placed = left_points()
        wrist_at_rest = rig.parent.matrix_world.translation.copy()
        # Z in the web scene is -Y in Blender. The wrist is farther
        # forward on the knee, independently of the index and left hand.
        dz = -wrist_at_rest.y - .9547
        knee = '_lutut_kanan' in grip
        assert (-.14 < dz < -.07 if knee else -.35 < dz < -.3), (clip,dz)
        # In Blender -Y points forward. The middle fingertip reaches over
        # the kneecap when cupping, and stops short on the thigh.
        forward = -placed[-1].y - (.9696 if seat=='tasyahud' else 1.0706)
        assert forward>.08 if 'lutut_kiri' in grip else forward<-.02, (clip,forward)
        pads = other_tips(rig)
        gap = (pads[0]-pads[1]).length
        assert gap>.075 if 'genggam' in grip else gap<.015, (clip,gap)
        raised = sample(clip, .783)
        assert raised.z > ready.z+.085, (clip,raised,ready)
        assert raised.y < wrist_at_rest.y-.25, clip
        assert (rig.parent.matrix_world.translation-wrist_at_rest).length < .001,clip
        mid = sample(clip,.61)
        assert (mid-ready).length<.002 if start>.6 else mid.z>ready.z+.055, (clip,mid,ready)
        wrist = rig.parent.matrix_world.copy()
        low = sample(clip,.86)
        assert anchored(placed),clip
        assert all((a-b).length < .001 for a,b in zip(pads,other_tips(rig))),clip
        assert (rig.parent.matrix_world.translation-wrist.translation).length<.0001
        if 'gerak' in suffix:
            assert .019 < raised.z-low.z < .039, (clip,raised,low)
        else:
            assert (raised-low).length<.001, clip
        assert (raised-sample(clip,1)).length<.001
        assert anchored(placed),clip
        print(clip,'OK')
    greeting = 'salam_subuh' if seat=='tasyahud' else 'salam'
    rest = sample(greeting+grip,1)
    dz = -rig.parent.matrix_world.translation.y - .9547
    assert (-.14 < dz < -.1 if knee else -.4 < dz < -.35), (grip, dz)
    assert anchored(placed),greeting
    assert (sample(greeting+grip,.116)-rest).length<.001
    assert (sample(greeting+'_kedua'+grip,.88)-raised).length<.001
    assert anchored(placed),greeting
    assert all((a-b).length < .001 for a,b in zip(pads,other_tips(rig)))
    assert (sample(greeting+'_kedua'+grip,1)-rest).length<.001
    print(greeting+grip,'OK')
for scene in bpy.data.scenes:
    if 'Isya' not in scene.name:
        continue
    bpy.context.window.scene=scene
    rig=hand(scene)
    left=hand(scene,'kiri')
    starts = sorted(m.frame for m in scene.timeline_markers)
    for f in starts[1:]:
        scene.frame_set(f-1)
        end = tip(rig)
        pads = other_tips(rig)
        placed = left_points()
        scene.frame_set(f)
        assert anchored(placed), (scene.name, f, 'tangan kiri')
        assert (end-tip(rig)).length<.001, (scene.name, f)
        assert all((a-b).length < .001 for a,b in zip(pads,other_tips(rig))), (scene.name,f)
    print('Telunjuk',scene.name, len(starts)-1,'OK')

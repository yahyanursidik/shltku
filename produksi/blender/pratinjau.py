"""Assemble the collection of clips and an uninterrupted four-rak'ah review."""
import bpy as b
import json
import sys
from mathutils import Vector
from pathlib import Path
folder=Path(__file__).resolve().parent
akhwat='--akhwat' in sys.argv
prefix='Akhwat-' if akhwat else ''
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0

def material(name,rgb):
    m=b.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    node=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    node.inputs[0].default_value=m.diffuse_color
    return m

def box(name,pos,size,mat):
    b.ops.mesh.primitive_cube_add(size=1,location=pos)
    ob=b.context.object
    ob.name=name
    ob.dimensions=size
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.data.materials.append(mat)
    bevel=ob.modifiers.new('Tepi halus','BEVEL')
    bevel.width=min(min(size)*.23,.037)
    bevel.segments=3

def face(obj,point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()

def studio(scene,title):
    scene.render.engine='CYCLES'
    scene.cycles.samples=16
    scene.render.fps=24
    scene.render.resolution_x=1000
    scene.render.resolution_y=840
    scene.render.resolution_percentage=100
    world=b.data.worlds.new('Cahaya serambi')
    scene.world=world
    world.color=(.82,.9,1)
    for point,power,size in [((-4,-4,6),440,4.5),((2,3,6),530,3.5)]:
        b.ops.object.light_add(type='AREA',location=point)
        lamp=b.context.object
        lamp.data.energy=power
        lamp.data.shape='DISK'
        lamp.data.size=size
        face(lamp,(0,0,1.6))
    wood=material('Kayu madu',(.64,.39,.19))
    gold=material('Kuningan',(.96,.54,.068))
    teal=material('Hijau serambi',(.04,.36,.29))
    mint=material('Mint',(.36,.72,.66))
    box('Lantai',(0,0,-.08),(22,22,.09),mint if title=='Wudhu' else wood)
    if title=='Wudhu':
        box('Dudukan',(0,.046,.572),(1.04,.81,.126),wood)
        for i in [-1,1]:
            for j in [-1,1]:
                box('Kaki bangku',(.393*i,.271*j+.05,.26),(.129,.125,.57),wood)
        box('Dinding keran',(0,-1.625,.996),(1.47,.24,2.08),teal)
        box('Keran',(0,-1.26,1.95),(.114,.56,.13),gold)
        box('Ujung keran',(0,-1.05,1.89),(.134,.13,.14),gold)
    if title=='Shalat':
        box('Sajadah',(0,-1.014,-.022),(1.84,3.9,.043),teal)
        for i in [-1,1]:
            box('Bis samping',(.82*i,-1.014,.001),(.035,3.72,.004),gold)
            box('Bis ujung',(0,-1.014+1.85*i,.001),(1.68,.035,.004),gold)
    b.ops.object.camera_add(location=(-7,-2.4,3.18) if title!='Salam-serambi' else (0,-8,2.73))
    camera=b.context.object
    scene.camera=camera
    camera.data.type='ORTHO'
    camera.data.ortho_scale=5.6
    face(camera,(0,-.86 if title=='Shalat' else 0,1.64))
    for ob in scene.objects:
        # Studio view should show the same vertex colours as the web model.
        # Explicit colour data also keeps solid-colour pieces visible here.
        if ob.type=='MESH' and ob.active_material:
            attributes=ob.data.color_attributes
            if not len(attributes):
                fill=attributes.new(name='Warna',type='FLOAT_COLOR',domain='POINT')
                rgba=ob.active_material.diffuse_color[:]
                fill.data.foreach_set('color',list(rgba)*len(fill.data))
            attributes.active_color_index=0
        ob.select_set(False)
    b.context.view_layer.objects.active=camera

def create(title,clips,first=False):
    scene=b.context.scene if first else b.data.scenes.new(title)
    scene.name=title
    b.context.window.scene=scene
    scene.render.fps=24
    b.ops.import_scene.gltf(filepath=str(folder/(prefix+title+'.glb')))
    start=1
    names=[title+'_'+item for item in clips.split()]
    for name in names:
        action=b.data.actions[name]
        scene.timeline_markers.new(name,frame=start)
        for ob in scene.objects:
            ad=ob.animation_data
            if not ad: continue
            ad.action=None
            tr=ad.nla_tracks.get(name)
            if not tr:continue
            tr.mute=False
            st=tr.strips[0]
            # Blender stores both bounds independently. Keep one action frame
            # per timeline frame when moving a strip far from its import time.
            # One frame separates the last key and the next strip. Extend
            # both ranges equally to hold that key at fractional times.
            # HOLD_FORWARD would override later, lower NLA tracks.
            if akhwat and title=='Wudhu' and name not in ('Wudhu_tutup','Wudhu_usap_detail','Wudhu_kaki_detail'):
                st.action_frame_end+=1
            length=st.action_frame_end-st.action_frame_start
            st.frame_start=start
            st.frame_end=start+length
            assert abs(st.frame_end-st.frame_start-length)<.002 and abs(st.scale-1)<.002, (st.name, st.frame_start, st.frame_end, st.scale)
            st.extrapolation='NOTHING'
        end=round(action.frame_range[1])
        assert abs(action.frame_range[1]-end)<.001, name
        start+=end+1
    scene.frame_start=1
    scene.frame_end=start-1
    studio(scene,title)
    scene.frame_set(1)
    print(title,len(scene.objects),'objects',len(names),'clips',start-1,'frames')
    return scene

between_supports = ('','_tangan_lutut','_pegang','_tangan_lutut_pegang','_tangan_lutut_paha','_terbuka')
grips = [seat+suffix for seat in ('tasyahud','akhir')
         for suffix in ('', '_gerak','_illallah','_illallah_gerak')]
grips += ['bangkit_ketiga','bangkit_ketiga_telinga','salam','salam_subuh','salam_kedua','salam_subuh_kedua']
s=create('Shalat','tegak takbir sedekap ruku itidal sujud duduk sujud_kedua bangkit tasyahud bangkit_ketiga akhir salam salam_subuh sujud_lutut bangkit_langsung takbir_telinga ruku_telinga itidal_telinga itidal_sedekap itidal_telinga_sedekap sujud_sedekap sujud_lutut_sedekap bangkit_ketiga_telinga '
         'tasyahud_gerak akhir_gerak tasyahud_illallah akhir_illallah tasyahud_illallah_gerak akhir_illallah_gerak salam_kedua salam_subuh_kedua '
         + ' '.join(key+suffix for suffix in ('_genggam','_lutut_kiri','_genggam_lutut_kiri',
           '_lutut_kanan','_genggam_lutut_kanan','_lutut_kiri_lutut_kanan','_genggam_lutut_kiri_lutut_kanan') for key in grips)
         + ' ' + ' '.join(motion+support for support in between_supports[1:] for motion in ('duduk','sujud_kedua'))
         + ' ' + ' '.join(motion+support+'_telunjuk'+shape+move
             for shape in ('','_lingkaran') for support in between_supports
             for motion,move in (('duduk',''),('duduk','_gerak_doa'),('sujud_kedua',''))),True)
for clip,label,offset in [
 ('takbir','Telapak sejajar bahu',51),
 ('takbir_telinga','Telapak sejajar telinga',51),
 ('ruku_telinga','Sebelum rukuk sejajar telinga',30),
 ('itidal','Tangan di samping badan',115),
 ('itidal_telinga','Bangkit dari rukuk sejajar telinga',65),
 ('itidal_sedekap','Bersedekap saat i’tidal',115),
 ('itidal_telinga_sedekap','Dari telinga ke sedekap',91),
 ('sujud_sedekap','Lepas sedekap sebelum tangan menumpu',13),
 ('sujud_lutut_sedekap','Lepas sedekap sebelum lutut menumpu',13),
 ('bangkit_ketiga_telinga','Rakaat ketiga sejajar telinga',105),
 ('sedekap','Tangan kanan di atas kiri',84),
 ('ruku','Kedua lutut',109),
 ('sujud_lutut','Lutut sebelum tangan',76),
 ('sujud_lutut','Tangan menyusul setelah lutut',101),
 ('sujud_lutut','Dahi dan hidung setelah lutut',133),
 ('bangkit_langsung','Angkat kepala dari sujud kedua',18),
 ('bangkit_langsung','Bangkit tanpa duduk istirahat',44),
 ('bangkit_langsung','Kedua lutut beranjak dari alas',67),
 ('sujud','Tekuk kedua lutut',46),
 ('sujud','Tangan sebelum lutut',81),
 ('sujud','Kedua lutut menapak',99),
 ('sujud_kedua','Kembali dari duduk ke sujud',71),
 ('bangkit','Duduk istirahat',65),
 ('bangkit','Tangan menumpu untuk bangkit',106),
 ('bangkit','Lutut terangkat',120),
 ('bangkit','Luruskan tungkai',143),
 ('bangkit_ketiga','Bertumpu setelah tasyahud awal',38),
 ('bangkit_ketiga','Angkat tangan pada rakaat ketiga',105),
 ('sujud','Telapak di sajadah',132),
 ('tasyahud','Telunjuk kanan',155),
 ('tasyahud','Tangan kanan di paha saat iftirasy',155),
 ('tasyahud_lutut_kanan','Tangan kanan di lutut saat iftirasy',155),
 ('akhir','Tangan kanan di paha saat tawarruk',155),
 ('akhir_lutut_kanan','Tangan kanan di lutut saat tawarruk',155),
 ('bangkit_ketiga_lutut_kanan','Lepas tangan dari lutut kanan',12),
 ('salam_subuh_kedua_genggam_lutut_kanan','Tangan kanan saat salam Subuh',126),
 ('tasyahud','Tangan kiri di atas paha saat iftirasy',96),
 ('akhir','Tangan kiri di atas paha saat tawarruk',96),
 ('tasyahud_lutut_kiri','Pegang lutut kiri saat iftirasy',96),
 ('akhir_lutut_kiri','Pegang lutut kiri saat tawarruk',96),
 ('bangkit_ketiga_lutut_kiri','Lepas lutut untuk bertumpu',12),
 ('salam_subuh_kedua_genggam_lutut_kiri','Tangan kiri saat salam Subuh',126),
 ('tasyahud','Lingkaran ibu jari dan jari tengah',237),
 ('tasyahud_genggam','Genggam selain telunjuk',237),
 ('akhir_genggam','Genggaman saat tawarruk',237),
 ('akhir_illallah_gerak_genggam','Telunjuk bergerak di atas genggaman',217),
 ('bangkit_ketiga_genggam','Buka genggaman untuk bangkit',14),
 ('salam_kedua_genggam','Buka genggaman usai salam kedua',136),
 ('akhir','Telunjuk saat tawarruk',155),
 ('tasyahud','Mulai mengangkat sejak At-tahiyyatu',121),
 ('tasyahud_gerak','Gerak saat doa di tasyahud awal',157),
 ('tasyahud_illallah','Menunggu illallah',156),
 ('tasyahud_illallah','Mulai mengangkat saat illallah',176),
 ('akhir_illallah','Telunjuk terangkat dan tenang',215),
 ('akhir_illallah_gerak','Gerak saat doa di tasyahud akhir',217),
 ('bangkit_ketiga','Turunkan telunjuk sebelum berdiri',14),
 ('salam','Telunjuk turun sebelum salam pertama',16),
 ('salam_kedua','Tahan sampai salam kedua',128),
 ('salam_kedua','Turun setelah kedua salam',144),
 ('salam_subuh_kedua','Turun setelah kedua salam saat iftirasy',144),
 ('sujud','Ujung jari kedua kaki',128),
 ('duduk','Duduk di atas kaki kiri',101),
 ('duduk','Kedua telapak di paha',101),
 ('duduk_tangan_lutut','Kedua telapak di lutut',101),
 ('duduk','Telapak kanan di paha kanan',101),
 ('duduk_tangan_lutut_paha','Telapak kanan di atas lutut kanan',101),
 ('duduk_terbuka','Tangan kanan di paha dan kiri di lutut',101),
 ('sujud_kedua_terbuka','Lepas tangan kanan dari paha',28),
 ('sujud_kedua_tangan_lutut_paha','Telapak kanan kembali menumpu',71),
 ('duduk_pegang','Tangan kiri memegang lutut',101),
 ('duduk_tangan_lutut_paha','Tangan kiri di paha dan kanan di lutut',101),
 ('duduk_tangan_lutut_pegang','Tangan kanan terbuka dan kiri memegang lutut',101),
 ('sujud_kedua_pegang','Tangan kiri melepas lutut',28),
 ('sujud_kedua_pegang','Telapak kiri kembali menumpu',71),
 ('sujud_kedua_tangan_lutut','Kedua tangan lepas dari lutut',29),
 ('sujud_kedua_tangan_lutut','Kembali menumpu setelah tangan di lutut',71),
 ('duduk_telunjuk','Telunjuk di antara dua sujud di paha',145),
 ('duduk_tangan_lutut_telunjuk','Telunjuk di antara dua sujud di lutut',145),
 ('duduk_telunjuk_gerak_doa','Mulai doa di paha',122),
 ('duduk_telunjuk_gerak_doa','Tekuk sedikit telunjuk di paha',152),
 ('duduk_telunjuk_gerak_doa','Ulangi doa di paha',171),
 ('duduk_tangan_lutut_telunjuk_gerak_doa','Mulai doa di lutut',122),
 ('duduk_tangan_lutut_telunjuk_gerak_doa','Tekuk sedikit telunjuk di lutut',152),
 ('duduk_tangan_lutut_telunjuk_gerak_doa','Ulangi doa di lutut',171),
 ('sujud_kedua_telunjuk','Buka tangan kanan di paha',26),
 ('sujud_kedua_tangan_lutut_telunjuk','Buka tangan kanan di lutut',26),
 ('duduk_telunjuk_lingkaran','Lingkaran saat berdoa di paha',145),
 ('duduk_tangan_lutut_telunjuk_lingkaran','Lingkaran saat berdoa di lutut',145),
 ('duduk_telunjuk_lingkaran_gerak_doa','Lingkaran saat mengulang doa di paha',152),
 ('duduk_tangan_lutut_telunjuk_lingkaran_gerak_doa','Lingkaran saat mengulang doa di lutut',152),
 ('sujud_kedua_telunjuk_lingkaran','Lepas lingkaran di paha',26),
 ('sujud_kedua_tangan_lutut_telunjuk_lingkaran','Lepas lingkaran di lutut',26),
 ('sujud_kedua','Kedua tumit terangkat',108),
 ('tasyahud','Kaki saat iftirasy',145),
 ('akhir','Kaki kiri melintas di bawah betis',83),
 ('akhir','Panggul kiri di sajadah',149),
 ('sedekap','Pandangan ke tempat sujud',91),
 ('ruku','Kepala sejajar punggung',113),
 ('sujud','Dahi dan hidung di sajadah',135),
 ('tasyahud','Pandangan saat iftirasy',157),
 ('akhir','Pandangan saat tawarruk',158),
 ('salam','Salam kanan',61),
 ('salam','Salam kiri',133),
 ('salam_subuh','Salam kanan saat iftirasy',61),
 ('salam_subuh','Salam kiri saat iftirasy',133),
]:
    s.timeline_markers.new(label,frame=s.timeline_markers['Shalat_'+clip].frame+offset)
def continuous_review(source,name,knees=False,direct=False,ears=False,fold=False,index='',after=False,clench=False,left_knee=False,right_knee=False,between=False,dua=False,move_dua=False,ring_dua=False,between_left=''):
    if akhwat and name!='Latihan-Isya':
        # Individual variants are all selectable in the main Shalat scene.
        return
    # Reuse the imported action slots. Only the new scene has a continuous
    # NLA track, so individual clips and markers stay available in Shalat.
    b.context.window.scene=source
    b.ops.scene.new(type='FULL_COPY')
    scene=b.context.window.scene
    scene.name=name
    scene.timeline_markers.clear()
    order=json.loads((folder/'isya.json').read_text())
    frame=1
    for step in order:
        if step['clip'] in ('Shalat_duduk','Shalat_sujud_kedua'):
            if between:
                step['clip']+='_tangan_lutut'
            step['clip']+=between_left
            if dua or move_dua:
                step['clip']+='_telunjuk'
                if ring_dua:
                    step['clip']+='_lingkaran'
                if move_dua and step['clip'].startswith('Shalat_duduk'):
                    step['clip']+='_gerak_doa'
        if knees and step['clip']=='Shalat_sujud':
            step['clip']='Shalat_sujud_lutut'
        if direct and step['clip']=='Shalat_bangkit':
            step['clip']='Shalat_bangkit_langsung'
        if ears and step['clip'] in ('Shalat_takbir','Shalat_ruku','Shalat_itidal','Shalat_bangkit_ketiga'):
            step['clip']+='_telinga'
        if fold and step['clip'] in ('Shalat_itidal','Shalat_itidal_telinga','Shalat_sujud','Shalat_sujud_lutut'):
            step['clip']+='_sedekap'
        if step['clip'] in ('Shalat_tasyahud','Shalat_akhir'):
            step['clip']+=index
        if step['clip']=='Shalat_salam' and after:
            step['clip']+='_kedua'
        if step['clip'].removeprefix('Shalat_') in grips:
            if clench:
                step['clip']+='_genggam'
            if left_knee:
                step['clip']+='_lutut_kiri'
            if right_knee:
                step['clip']+='_lutut_kanan'
        step['start']=frame
        scene.timeline_markers.new(step['label'],frame=frame)
        frame+=round(b.data.actions[step['clip']].frame_range[1])+1
    for obj in scene.objects:
        ad=obj.animation_data
        if not ad or not ad.nla_tracks:
            continue
        slots={t.name:t.strips[0].action_slot for t in ad.nla_tracks}
        for track in list(ad.nla_tracks):
            ad.nla_tracks.remove(track)
        track=ad.nla_tracks.new()
        track.name='Latihan empat rakaat'
        for step in order:
            action=b.data.actions[step['clip']]
            strip=track.strips.new(step['label'],step['start'],action)
            strip.action_slot=slots[step['clip']]
            strip.action_frame_start=0
            strip.action_frame_end=round(action.frame_range[1])
            strip.frame_end=step['start']+strip.action_frame_end
            strip.extrapolation='NOTHING'
            strip.name=step['label']
            assert abs(strip.scale-1)<.001, (obj.name,strip.name,strip.scale)
    scene.frame_start=1
    scene.frame_end=frame-1
    scene.frame_set(1)
    print(scene.name,len(order),'steps',scene.frame_end,'frames')

for knees,direct,name in [(False,False,'Latihan-Isya'),(True,False,'Isya-Lutut-Duduk'),
                          (False,True,'Isya-Tangan-Langsung'), (True,True,'Isya-Lutut-Langsung')]:
    for ears,fold,suffix in [(False,False,''),(True,False,'-Telinga'),
                             (False,True,'-Sedekap'),(True,True,'-Telinga-Sedekap')]:
        continuous_review(s,name+suffix,knees,direct,ears,fold)
for move in (False,True):
    for late in (False,True):
        for after in (False,True):
            name='Isya-'+('Illallah' if late else 'Awal')+('-Gerak' if move else '-Diam')+('-Sesudah' if after else '-Sebelum')
            index=('_illallah' if late else '')+('_gerak' if move else '')
            if move or late or after:
                continuous_review(s,name,index=index,after=after)
            continuous_review(s,name+'-Genggam'+('-Telinga' if late else ''),ears=late,index=index,after=after,clench=True)
            # Two matched pairs make it possible to compare the two hands
            # without changing the timing of the recitation.
            if move == late == after:
                for clench in (False,True):
                    pair = name+('-Genggam' if clench else '')+('-Telinga' if late and clench else '')
                    for suffix,left,right in [('-Lutut-Kiri',True,False),('-Lutut-Kanan',False,True),('-Dua-Lutut',True,True)]:
                        continuous_review(s,pair+suffix,ears=late and clench,index=index,after=after,
                                          clench=clench,left_knee=left,right_knee=right)
continuous_review(s,'Isya-Tangan-di-Lutut',between=True)
continuous_review(s,'Isya-Telunjuk-Antara-Paha',dua=True)
continuous_review(s,'Isya-Telunjuk-Antara-Lutut',between=True,dua=True)
continuous_review(s,'Isya-Isyarat-Doa-Paha',move_dua=True)
continuous_review(s,'Isya-Isyarat-Doa-Lutut',between=True,move_dua=True)
for knee,place in [(False,'Paha'),(True,'Lutut')]:
    continuous_review(s,'Isya-Telunjuk-Antara-Lingkaran-'+place,between=knee,dua=True,ring_dua=True)
    continuous_review(s,'Isya-Isyarat-Doa-Lingkaran-'+place,between=knee,move_dua=True,ring_dua=True)
for label, knee, placement in [('Pegang-Paha',False,'_pegang'), ('Pegang-Lutut',True,'_pegang'), ('Paha-Lutut',True,'_paha')]:
    continuous_review(s,'Isya-Antara-Kiri-'+label,between=knee,between_left=placement)
    continuous_review(s,'Isya-Isyarat-Doa-Lingkaran-Kiri-'+label,between=knee,between_left=placement,move_dua=True,ring_dua=True)
continuous_review(s,'Isya-Antara-Kanan-Paha-Kiri-Terbuka',between_left='_terbuka')
continuous_review(s,'Isya-Isyarat-Doa-Lingkaran-Kanan-Paha-Kiri-Terbuka',between_left='_terbuka',move_dua=True,ring_dua=True)
wet=create('Wudhu','siap tangan mulut wajah siku usap kaki tutup' + (' usap_detail kaki_detail' if akhwat else ''))
if akhwat:
    palms=wet.timeline_markers['Wudhu_tangan'].frame
    rinse=wet.timeline_markers['Wudhu_mulut'].frame
    for label,offset in [('Pertemuan telapak',28),('Putaran pergelangan',73)]:
        wet.timeline_markers.new(label,frame=palms+offset)
    for label,offset in [('Menadah air',8),('Berkumur',42),('Membersihkan hidung',65),('Menurunkan tangan',85)]:
        wet.timeline_markers.new(label,frame=rinse+offset)
    brow=wet.timeline_markers['Wudhu_wajah'].frame
    arms=wet.timeline_markers['Wudhu_siku'].frame
    for label,offset in [('Dahi',34),('Pipi',48),('Dagu',61)]:
        wet.timeline_markers.new(label,frame=brow+offset)
    for side,offset in [('kanan',0),('kiri',252)]:
        wet.timeline_markers.new('Pergelangan '+side,frame=arms+offset+31)
        wet.timeline_markers.new('Siku '+side,frame=arms+offset+62)
    wet.timeline_markers.new('Ganti tangan',frame=arms+252)
wet.timeline_markers.new('Sela jari tangan',frame=wet.timeline_markers['Wudhu_tangan'].frame+144)
for side,offset in [('kanan',0),('kiri',324)]:
    for n,t in enumerate((.2,1.4/6,1.6/6,.3),1):
        wet.timeline_markers.new(f'Sela jari kaki {side} {n}',frame=wet.timeline_markers['Wudhu_kaki'].frame+offset+round(648*t))
start=wet.timeline_markers['Wudhu_usap'].frame
for name,offset in [('Dahi',60),('Belakang kepala',119),('Kembali ke depan',173),('Daun telinga',238)]:
    wet.timeline_markers.new(name,frame=start+offset)
if akhwat:
    # Skin and nail details never appear on the feet of the dressed child.
    # While teaching, switch cameras to the two independent, mint models.
    feet=wet.timeline_markers['Wudhu_kaki'].frame
    diagram=wet.timeline_markers['Wudhu_usap_detail'].frame
    finish=wet.timeline_markers['Wudhu_tutup'].frame
    teaching=wet.timeline_markers['Wudhu_kaki_detail'].frame
    left=teaching+(finish-feet)//2
    for side,offset in [('kanan',0),('kiri',324)]:
        wet.timeline_markers.new('Mata kaki '+side,frame=feet+offset+74)
        for n,t in enumerate((.2,1.4/6,1.6/6,.3),1):
            wet.timeline_markers.new(f'Peraga sela {side} {n}',frame=teaching+offset+round(648*t))
    wet.timeline_markers.new('Kaki kanan menapak',frame=feet+319)
    wet.timeline_markers.new('Ganti kaki',frame=feet+324)
    wet.timeline_markers.new('Mulai angkat kaki kiri',frame=feet+330)
    main_camera=wet.camera
    def guide_camera(label,point,target,size):
        cam=main_camera.copy()
        cam.data=main_camera.data.copy()
        wet.collection.objects.link(cam)
        cam.name=label
        cam.location=point
        cam.data.ortho_scale=size
        face(cam,target)
        return cam
    wet.timeline_markers['Wudhu_siap'].camera=main_camera
    wet.timeline_markers['Wudhu_usap'].camera=guide_camera('Kamera jilbab',(-4,-2.2,3.67),(0,-.42,2.04),3.12)
    wet.timeline_markers['Wudhu_usap_detail'].camera=guide_camera('Kamera usapan',(-4,-2.4,4.6),(0,-.53,2.04),2.44)
    wet.timeline_markers['Wudhu_kaki'].camera=guide_camera('Kamera rok dan lengan',(-3.5,-4.6,3.12),(0,-.67,1.42),3.86)
    wet.timeline_markers['Wudhu_kaki_detail'].camera=guide_camera('Kamera alat peraga kaki',(2.3,-4,2.84),(0,-1,.59),1.56)
    wet.timeline_markers['Wudhu_tutup'].camera=main_camera
    layers=[(1,'anak'),(start,'anak'),(feet,'anak'),(finish,'anak'),(diagram,'kepala'),(teaching,'kanan'),(left,'kiri')]
    layers_by_object={}
    for ob in list(wet.objects):
        if ob.type!='MESH': continue
        node=ob
        ancestors=[]
        while node:
            ancestors.append(node.name)
            node=node.parent
        if any(x.startswith(('Wudhu_Telapak_kiri_', 'Wudhu_Telapak_kanan_')) for x in ancestors):
            continue
        # The shader outline is specific to WebGL.
        if any(x.startswith('Wudhu_Garis_skema_') for x in ancestors):
            ob.hide_viewport=ob.hide_render=True
            continue
        layer='kepala' if any(x.startswith('Wudhu_Skema_usap_') for x in ancestors) else 'anak'
        for side in ('kanan','kiri'):
            # Blender can move a skinned mesh out of its original parent.
            key='Peraga_'+side
            if any(key in x for x in ancestors) or key in getattr(ob.active_material,'name',''):
                layer=side
        layers_by_object[ob.name]=layer
        for frame,show in layers:
            ob.hide_viewport=ob.hide_render=show!=layer or (frame==feet and ob.name.startswith(('Keran','Ujung keran','Dinding keran')))
            ob.keyframe_insert(data_path='hide_viewport',frame=frame)
            ob.keyframe_insert(data_path='hide_render',frame=frame)
    for frame,expected in layers+[(1,'anak')]:
        wet.frame_set(frame)
        visible=[ob.name for ob in wet.objects if ob.type=='MESH' and not ob.hide_render]
        shown=[name for name in visible if name in layers_by_object]
        assert {layers_by_object[name] for name in shown}=={expected},shown
        # The moving hood is now skinned. glTF gives its name to the armature.
        assert any(getattr(wet.objects[name].active_material, 'name', '').split('.')[0] == 'Kerudung'
                   for name in visible)==(expected=='anak')
        assert any('Skema_kepala' in name for name in visible)==(expected=='kepala')
        if expected in ('kanan','kiri'):
            assert len(shown)==7,shown
        print('Peragaan',frame,expected,len(visible),'meshes',flush=True)
create('Salam-serambi','sapa')
b.context.window.scene=s
for screen in b.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.shading.color_type='VERTEX'
            space.shading.light='STUDIO'
s.frame_set(s.timeline_markers['Tangan kiri memegang lutut'].frame)
output_file='Akhwat.blend' if akhwat else 'Langkah Ibadahku.blend'
b.ops.wm.save_as_mainfile(filepath=str(folder/output_file),compress=True)
if akhwat:
    # Do not overwrite any of the existing Ikhwan renders.
    sys.exit(0)
for scene,key,offset,target in [
    (s,'Shalat_takbir_telinga',51,'takbir-telinga'),
    (s,'Shalat_itidal_sedekap',115,'itidal-sedekap'),
    (s,'Shalat_itidal',115,'itidal-samping'),
    (wet,'Wudhu_tangan',144,'sela-tangan'),
    (wet,'Wudhu_kaki_detail' if akhwat else 'Wudhu_kaki',151,'sela-kanan'),
    (wet,'Wudhu_kaki_detail' if akhwat else 'Wudhu_kaki',497,'sela-kiri'),
    (s,'Shalat_ruku',110,'cek'),
    (s,'Shalat_sujud_lutut',76,'lutut-dahulu'),
    (s,'Shalat_sujud_lutut',101,'tangan-menyusul'),
    (s,'Shalat_bangkit_langsung',44,'tanpa-istirahat'),
    (s,'Shalat_bangkit_langsung',67,'bangkit-langsung'),
    (s,'Shalat_sujud',46,'tekuk'),
    (s,'Shalat_sujud',81,'tangan-dahulu'),
    (s,'Shalat_sujud',99,'lutut-turun'),
    (s,'Shalat_bangkit',65,'istirahat'),
    (s,'Shalat_bangkit',106,'tumpuan'),
    (s,'Shalat_bangkit',120,'angkat-lutut'),
    (s,'Shalat_bangkit',143,'naik'),
    (s,'Shalat_bangkit_ketiga',105,'bangkit-ketiga'),
    (s,'Shalat_sujud',133,'sujud'),
    (s,'Shalat_takbir',51,'takbir'),
    (s,'Shalat_sedekap',84,'sedekap'),
    (s,'Shalat_ruku',109,'lutut'),
    (s,'Shalat_sujud',132,'telapak'),
    (s,'Shalat_tasyahud',155,'telunjuk'),
    (s,'Shalat_tasyahud',155,'paha-kanan'),
    (s,'Shalat_tasyahud_lutut_kanan',155,'lutut-kanan'),
    (s,'Shalat_akhir_genggam',155,'paha-kanan-akhir'),
    (s,'Shalat_akhir_genggam_lutut_kanan',155,'lutut-kanan-akhir'),
    (s,'Shalat_tasyahud',96,'paha-kiri'),
    (s,'Shalat_tasyahud_lutut_kiri',96,'lutut-kiri'),
    (s,'Shalat_akhir',96,'paha-kiri-akhir'),
    (s,'Shalat_akhir_lutut_kiri',96,'lutut-kiri-akhir'),
    (s,'Shalat_tasyahud_genggam',155,'genggam'),
    (s,'Shalat_akhir_genggam',237,'genggam-akhir'),
    (s,'Shalat_akhir',237,'lingkaran-akhir'),
    (s,'Shalat_tasyahud_illallah',156,'menunggu-illallah'),
    (s,'Shalat_tasyahud_illallah',197,'saat-illallah'),
    (s,'Shalat_akhir_illallah_gerak',217,'telunjuk-gerak'),
    (s,'Shalat_salam',16,'telunjuk-sebelum'),
    (s,'Shalat_salam_kedua',128,'telunjuk-tahan'),
    (s,'Shalat_salam_kedua',144,'telunjuk-turun'),
    (s,'Shalat_akhir',155,'akhir'),
    (s,'Shalat_sujud',128,'jari-kaki'),
    (s,'Shalat_duduk',101,'duduk'),
    (s,'Shalat_duduk',101,'antara-paha'),
    (s,'Shalat_duduk',101,'antara-kanan-paha'),
    (s,'Shalat_duduk_tangan_lutut_paha',101,'antara-kanan-lutut'),
    (s,'Shalat_duduk_terbuka',101,'antara-kanan-paha-kiri-terbuka'),
    (s,'Shalat_duduk_tangan_lutut',101,'antara-kanan-lutut-kiri-terbuka'),
    (s,'Shalat_sujud_kedua_terbuka',28,'antara-kanan-lepas'),
    (s,'Shalat_sujud_kedua_tangan_lutut_paha',71,'antara-kanan-menumpu'),
    (s,'Shalat_duduk',101,'antara-kiri-paha'),
    (s,'Shalat_duduk_pegang',101,'antara-kiri-pegang'),
    (s,'Shalat_duduk_tangan_lutut_paha',101,'antara-kiri-paha-kanan-lutut'),
    (s,'Shalat_duduk_tangan_lutut_pegang',101,'antara-kiri-pegang-kanan-lutut'),
    (s,'Shalat_sujud_kedua_pegang',28,'antara-kiri-lepas'),
    (s,'Shalat_sujud_kedua_pegang',71,'antara-kiri-menumpu'),
    (s,'Shalat_duduk_tangan_lutut',101,'antara-lutut'),
    (s,'Shalat_sujud_kedua_tangan_lutut',29,'antara-lepas'),
    (s,'Shalat_sujud_kedua_tangan_lutut',71,'antara-menumpu'),
    (s,'Shalat_duduk_telunjuk',145,'antara-isyarat-paha'),
    (s,'Shalat_duduk_tangan_lutut_telunjuk',145,'antara-isyarat-lutut'),
    (s,'Shalat_duduk_telunjuk',145,'antara-genggam-paha'),
    (s,'Shalat_duduk_telunjuk_lingkaran',145,'antara-lingkaran-paha'),
    (s,'Shalat_duduk_tangan_lutut_telunjuk',145,'antara-genggam-lutut'),
    (s,'Shalat_duduk_tangan_lutut_telunjuk_lingkaran',145,'antara-lingkaran-lutut'),
    (s,'Shalat_duduk_telunjuk_gerak_doa',122,'antara-angkat-paha'),
    (s,'Shalat_duduk_telunjuk_gerak_doa',152,'antara-tekuk-paha'),
    (s,'Shalat_duduk_tangan_lutut_telunjuk_gerak_doa',152,'antara-tekuk-lutut'),
    (s,'Shalat_duduk_tangan_lutut_telunjuk_gerak_doa',171,'antara-ulang-lutut'),
    (s,'Shalat_sujud_kedua_telunjuk',26,'antara-buka-paha'),
    (s,'Shalat_sujud_kedua_tangan_lutut_telunjuk',26,'antara-buka-lutut'),
    (s,'Shalat_sujud_kedua',108,'tumit'),
    (s,'Shalat_tasyahud',145,'iftirasy'),
    (s,'Shalat_akhir',83,'lintasan'),
    (s,'Shalat_akhir',149,'tawarruk'),
    (s,'Shalat_sedekap',91,'kepala-berdiri'),
    (s,'Shalat_ruku',113,'kepala-rukuk'),
    (s,'Shalat_sujud',135,'dahi-hidung'),
    (s,'Shalat_tasyahud',157,'kepala-iftirasy'),
    (s,'Shalat_akhir',158,'kepala-tawarruk'),
    (s,'Shalat_salam',61,'salam-kanan'),
    (s,'Shalat_salam',133,'salam-kiri'),
    (s,'Shalat_salam_subuh',61,'salam-kanan-belakang'),
    (s,'Shalat_salam_subuh',133,'salam-kiri-belakang'),
    (wet,'Wudhu_usap',87,'usap'),
    (wet,'Wudhu_usap',239,'telinga'),
    (b.data.scenes['Salam-serambi'],'Salam-serambi_sapa',30,'sapa')
]:
    if '--antara' in sys.argv and target != 'duduk' and not target.startswith('antara-'):
        continue
    if '--kanan-antara' in sys.argv and not target.startswith('antara-kanan-'):
        continue
    if '--kiri-antara' in sys.argv and not target.startswith('antara-kiri-'):
        continue
    b.context.window.scene=scene
    scene.frame_set(scene.timeline_markers[key].frame+offset)
    details={
      'takbir-telinga': ((-.55,-4,2.93),(0,-.24,2.69),2.19),
      'itidal-sedekap': ((-.77,-4,2.54),(0,-.25,2.25),1.84),
      'itidal-samping': ((-.77,-4,2.41),(0,-.17,1.95),2.61),
      'sela-tangan': ((-2,-3.8,2.21),(0,-1.073,1.51),.684),
      'sela-kanan': ((-1.38,-4,3.12),(0,-1.1,.575),.61),
      'sela-kiri': ((-1.02,-4,3.15),(0,-1.1,.575),.61),
      'lutut-dahulu': ((-4,-1.73,1.72),(0,-1.12,1.014),3.48),
      'tangan-menyusul': ((-4,-1.82,1.49),(0,-1.16,.804),3.44),
      'tanpa-istirahat': ((-4,-1.74,1.68),(0,-1.016,.96),3.47),
      'bangkit-langsung': ((-4,-1.55,1.83),(0,-.726,1.165),3.65),
      'tekuk': ((-4,-1.1,1.77),(0,-0.41,1.19),3.44),
      'tangan-dahulu': ((-4,-1.75,1.44),(0,-1.18,0.864),3.37),
      'lutut-turun': ((-4,-1.67,1.34),(0,-1.18,0.812),3.36),
      'istirahat': ((-4,-1.8,1.89),(0,-0.63,1.23),3.58),
      'tumpuan': ((-4,-1.63,1.48),(0,-0.8,0.855),3.13),
      'angkat-lutut': ((-4,-1.63,1.47),(0,-0.84,0.844),3.18),
      'naik': ((-4,-2.2,2.13),(0,-0.44,1.37),3.92),
      'bangkit-ketiga': ((-0.93,-4,2.19),(0,-0.23,1.81),4.94),
      'takbir': ((-.4,-4,2.83),(0,-.29,2.45),1.82),
      'sedekap': ((-.88,-3,3.88),(0,-.344,2.119),1.04),
      'lutut': ((-.36,-3,1.16),(0,-.157,.902),1.28),
      'telapak': ((-.56,-5,2.26),(0,-2.13,.261),1.97),
      'paha-kanan': ((-1.183,-1.10,1.028),(-.183,-.83,.432),.78),
      'lutut-kanan': ((-1.183,-1.237,1.028),(-.183,-.967,.432),.78),
      'paha-kanan-akhir': ((-1.183,-1.10,.983),(-.183,-.83,.387),.78),
      'lutut-kanan-akhir': ((-1.183,-1.237,.983),(-.183,-.967,.387),.78),
      'telunjuk': ((.152,-.749,1.018),(-.178,-.781,.531),.56),
      'paha-kiri': ((1.291,-1.306,.996),(.291,-.846,.376),.74),
      'lutut-kiri': ((1.291,-1.44,.996),(.291,-.98,.376),.74),
      'paha-kiri-akhir': ((1.444,-1.407,.953),(.444,-.947,.333),.74),
      'lutut-kiri-akhir': ((1.444,-1.541,.953),(.444,-1.081,.333),.74),
      'lingkaran-akhir': ((.152,-.734,.946),(-.178,-.781,.459),.56),
      'akhir': ((-2.2,-.94,1.3),(-.19,-.83,.418),.78),
      'jari-kaki': ((-3,-1.96,1.06),(0,-.43,.326),1.34),
      'duduk': ((-.41,2.6,.926),(0,-.49,.359),1.48),
      'antara-paha': ((-1.31,-3.6,2.65),(.04,-.82,.45),1.24),
      'antara-lutut': ((-1.31,-3.6,2.65),(.04,-.82,.45),1.24),
      'antara-lepas': ((-2.5,-3.9,2.05),(0,-1.027,.514),1.69),
      'antara-menumpu': ((-3.6,-3.9,1.32),(0,-1.38,.54),2.56),
      'tumit': ((-.52,2.6,.972),(0,-.42,.312),1.32),
      'iftirasy': ((-2.43,1.28,.986),(0,-.49,.359),1.6),
      'lintasan': ((-.52,2.6,.994),(0,-.49,.359),1.56),
      'tawarruk': ((-2.4,1.03,.956),(0,-.49,.359),1.61),
      'kepala-berdiri': ((-.95,-4,2.26),(0,-.18,3.09),1.37),
      'kepala-rukuk': ((-4,-1.02,1.36),(0,-.824,1.34),2.86),
      'dahi-hidung': ((-4,-2.5,.54),(0,-1.94,.376),1.48),
      'kepala-iftirasy': ((-4,-1.3,1.6),(.05,-.63,1.303),2.97),
      'kepala-tawarruk': ((-1.4,-4,.46),(.22,-.563,1.72),1.57),
      'salam-kanan': ((.26,-4,1.944),(.26,-.3,1.78),1.82),
      'salam-kiri': ((.26,-4,1.944),(.26,-.3,1.78),1.82),
      'salam-kanan-belakang': ((.1,4,2.25),(.1,-.3,1.94),1.82),
      'salam-kiri-belakang': ((.1,4,2.25),(.1,-.3,1.94),1.82)
    }
    details['genggam']=details['telunjuk']
    details['antara-kanan-paha']=details['paha-kanan']
    details['antara-kanan-lutut']=details['lutut-kanan']
    for label in ('antara-kanan-paha-kiri-terbuka','antara-kanan-lutut-kiri-terbuka'):
        details[label]=((-1.31,-3.6,2.65),(.03,-.82,.45),1.32)
    details['antara-kanan-lepas']=((-2.5,-3.9,2.05),(0,-1.027,.514),1.69)
    details['antara-kanan-menumpu']=((-3.6,-3.9,1.32),(0,-1.38,.54),2.56)
    details['antara-kiri-paha']=details['paha-kiri']
    details['antara-kiri-pegang']=details['lutut-kiri']
    for label in ('antara-kiri-paha-kanan-lutut','antara-kiri-pegang-kanan-lutut'):
        details[label]=((1.31,-3.6,2.65),(.04,-.82,.45),1.24)
    details['antara-kiri-lepas']=((2.5,-3.9,2.05),(0,-1.027,.514),1.69)
    details['antara-kiri-menumpu']=((3.6,-3.9,1.32),(0,-1.38,.54),2.56)
    for grip in ('genggam','lingkaran'):
        details['antara-'+grip+'-paha']=((.018,-.762,.821),(-.178,-.781,.531),.49)
        details['antara-'+grip+'-lutut']=((.21,-.97,.946),(-.12,-1.002,.459),.55)
    for label in ('antara-angkat-paha','antara-tekuk-paha'):
        details[label]=((-2.89,.17,2.28),(-.176,-.755,.516),.60)
    for label in ('antara-tekuk-lutut','antara-ulang-lutut'):
        details[label]=((-2.89,-.15,2.28),(-.166,-.994,.428),.60)
    for label in ('antara-isyarat-paha','antara-isyarat-lutut','antara-buka-paha','antara-buka-lutut'):
        details[label]=((-3.6,-1.16,3.61),(.04,-.82,.455),1.19)
    details['genggam-akhir']=details['lingkaran-akhir']
    for label in ('menunggu-illallah','saat-illallah','telunjuk-gerak','telunjuk-sebelum','telunjuk-tahan','telunjuk-turun'):
        details[label]=details['telunjuk']
    if target in details:
        pos,point,size=details[target]
        scene.camera.location=pos
        face(scene.camera,point)
        scene.camera.data.ortho_scale=size
    if target=='telinga':
        scene.camera.location=(-2,1.6,4.5)
        face(scene.camera,(-.38,-.32,2.22))
        scene.camera.data.ortho_scale=.77
    if scene==wet:
        scene.objects['Dinding keran'].hide_render=target.startswith('sela-')
    scene.render.resolution_percentage=55
    scene.render.filepath='/tmp/Langkah-'+target+'.png'
    b.ops.render.render(write_still=True)

"""Check actual foot and trouser surfaces after re-opening the exported Blender scene."""
import bpy


scene = bpy.data.scenes["Shalat"]
bpy.context.window.scene = scene
markers = {
    "Ujung jari kedua kaki": "sujud",
    "Duduk di atas kaki kiri": "duduk",
    "Kedua tumit terangkat": "sujud_kedua",
    "Kaki saat iftirasy": "tasyahud",
    "Kaki kiri melintas di bawah betis": "akhir",
    "Panggul kiri di sajadah": "akhir",
}

for label, clip in markers.items():
    timeline = scene.timeline_markers
    frame = timeline[label].frame
    name = "Shalat_" + clip
    duration = bpy.data.actions[name].frame_range[1]
    assert 0 <= frame - timeline[name].frame <= duration, label
    scene.frame_set(frame)
    graph = bpy.context.evaluated_depsgraph_get()
    limits = {}
    for obj in scene.objects:
        if obj.type != 'MESH' or not obj.active_material:
            continue
        part = obj.active_material.name.split(".")[0]
        if part not in {"Jari_kaki", "Telapak_kaki", "Celana_kanan", "Celana_kiri"}:
            continue
        mesh = obj.evaluated_get(graph)
        height = min((mesh.matrix_world @ v.co).z for v in mesh.data.vertices)
        limits.setdefault(part, []).append(height)
        assert height >= -0.002, (label, part, height)
    for side in ["Celana_kanan", "Celana_kiri"]:
        assert min(limits[side]) < 0.006, (label, side, limits)
    toes = limits["Jari_kaki"]
    assert len(toes) == len(limits["Telapak_kaki"]) == 2
    assert min(toes) < 0.002, (label, toes)
    if clip.startswith("sujud"):
        assert max(toes) < 0.002, (label, toes)
    print(frame, label, "OK")

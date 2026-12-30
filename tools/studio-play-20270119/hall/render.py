"""blender -b --factory-startup -t 8 -P render.py -- <row|shoe> <view> <out.png> [height] [samples] [CPU|GPU]"""
import bpy, sys, os, importlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, layout
a = sys.argv[sys.argv.index('--') + 1:]; hall, view, out = a[:3]; h = int(a[3]) if len(a) > 3 else 560; spp = int(a[4]) if len(a) > 4 else 48; dev = a[5] if len(a) > 5 else 'CPU'
bpy.ops.wm.read_factory_settings(use_empty=True)
import hall_b as mod; t0 = time.time(); mod.build(view, hall)
v = layout.HALLS[hall]['cameras'][view]; asp = {'phone': 1170 / 2532, 'family': 3.75}.get(view, 1.6)
kit.camera(v['at'], v['look'], v['fov'], asp); sc = bpy.context.scene; r = sc.render
if v.get('focus'): c = sc.camera.data; c.dof.use_dof = True; c.dof.focus_distance = v['focus']; c.dof.aperture_fstop = v.get('f', 2.8)
r.resolution_y = h; r.resolution_x = round(h * asp); r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.filepath = out
c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02 if spp < 100 else .012
if dev == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'
else: c.device = 'CPU'; r.threads_mode = 'FIXED'; r.threads = 8
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('ex_'))
print('HALL', hall, view, 'built in %.1f s' % (time.time() - t0), 'shell triangles', tris, 'materials', len(kit.MATS))
if view in ('wide', 'phone'):   # where the interface layer finds each machine: rectangles in css pixels, and how much of the name can be seen
    import json; from bpy_extras.object_utils import world_to_camera_view as wcv; bpy.context.view_layer.update(); cam = sc.camera; W, Hh = (390, 844) if view == 'phone' else (1440, 900); dg = bpy.context.evaluated_depsgraph_get(); eye = cam.matrix_world.translation; found = []
    def rectangle(ps): q = [wcv(sc, cam, p) for p in ps]; xs, ys = [p.x * W for p in q], [(1 - p.y) * Hh for p in q]; return [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)]
    for key, c4 in mod.PLATES.items():
        ob = (kit.PLACED.get(key) or [None])[0] if key != 'lineFollower' else None; seen = 0
        for i in range(12):
            for j in range(4):
                u, w_ = (i + .5) / 12, (j + .5) / 4; p = c4[0].lerp(c4[1], u).lerp(c4[3].lerp(c4[2], u), w_); d = p - eye; hit, loc, *_ = sc.ray_cast(dg, eye, d.normalized(), distance=d.length - .05); q = wcv(sc, cam, p); seen += (not hit) and 0 < q.x < 1 and 0 < q.y < 1
        m = rectangle(c4); from mathutils import Vector; box = rectangle([ob.matrix_world @ Vector(k) for k in ob.bound_box]) if ob else [m[0], m[3], m[2], round(m[3] + (m[2] - m[0]) * .55, 1)]
        found.append(dict(key=key, box=box, marquee=m, seen=round(seen / 48, 2))); print('PLATE', key, 'box', box, 'marquee', m, 'seen %d%%' % (100 * seen / 48))
    json.dump(found, open(os.path.splitext(out)[0] + '.json', 'w'), indent=1)
if len(a) > 6: bpy.ops.wm.save_as_mainfile(filepath=a[6], compress=True)
t0 = time.time(); bpy.ops.render.render(write_still=True); print('RENDER %.0f s' % (time.time() - t0))

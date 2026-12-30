"""blender -b --factory-startup -t 10 -P render2.py -- <A|B|C> <view> <out.png> [height] [samples] [CPU|GPU] [keys,...]"""
import bpy, sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, layout2, hall_v2 as mod
from mathutils import Vector; from bpy_extras.object_utils import world_to_camera_view as wcv
a = sys.argv[sys.argv.index('--') + 1:]; look, view, out = a[:3]; h = int(a[3]) if len(a) > 3 else 400; spp = int(a[4]) if len(a) > 4 else 32; dev = a[5] if len(a) > 5 else 'CPU'; only = a[6].split(',') if len(a) > 6 else None
bpy.ops.wm.read_factory_settings(use_empty=True); t0 = time.time(); mod.build(view, look, only); v = layout2.CAMERAS[view]; asp = 1170 / 2532 if view == 'phone' else 1.6; kit.camera(v['at'], v['look'], v['fov'], asp); sc = bpy.context.scene; r = sc.render
r.resolution_y = h; r.resolution_x = round(h * asp); r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.filepath = out; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
if dev == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'
else: c.device = 'CPU'; r.threads_mode = 'FIXED'; r.threads = 10
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('ex_')); print('HALL', look, view, 'built in %.1f s' % (time.time() - t0), 'triangles', tris, 'materials', len(kit.MATS), 'lamps', len([o for o in bpy.data.objects if o.type == 'LIGHT']))
bpy.context.view_layer.update(); W, Hh = (390, 844) if view == 'phone' else (1440, 900); cam = sc.camera; dg = bpy.context.evaluated_depsgraph_get(); eye = cam.matrix_world.translation; found = []
for key, c4 in mod.HB.PLATES.items():
    seen = 0
    for i in range(12):
        for j in range(4): p = c4[0].lerp(c4[1], (i + .5) / 12).lerp(c4[3].lerp(c4[2], (i + .5) / 12), (j + .5) / 4); d = p - eye; hit, *_ = sc.ray_cast(dg, eye, d.normalized(), distance=d.length - .10); q = wcv(sc, cam, p); seen += (not hit) and 0 < q.x < 1 and 0 < q.y < 1 and q.z > 0
    q = [wcv(sc, cam, p) for p in c4]; box = [round(f(k), 1) for f, k in ((min, [p.x * W for p in q]), (min, [(1 - p.y) * Hh for p in q]), (max, [p.x * W for p in q]), (max, [(1 - p.y) * Hh for p in q]))]; found.append(dict(key=key, sign=box, seen=round(seen / 48, 2)))
json.dump(found, open(os.path.splitext(out)[0] + '.json', 'w'), indent=1); print('SIGNS', ' '.join('%s:%d' % (f['key'], 100 * f['seen']) for f in found))
t0 = time.time(); bpy.ops.render.render(write_still=True); print('RENDER %.0f s' % (time.time() - t0))

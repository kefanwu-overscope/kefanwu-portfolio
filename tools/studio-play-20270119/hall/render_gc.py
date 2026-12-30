"""blender -b --factory-startup -t 10 -P render_gc.py -- <view,view,...> <out folder/prefix> [height] [samples] [CPU|GPU] [keys,...|-] [save.blend]   one build, many eye-height views"""
import bpy, sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, hall_layout as LY, hall_gc as mod
from mathutils import Vector; from bpy_extras.object_utils import world_to_camera_view as wcv
a = sys.argv[sys.argv.index('--') + 1:]; views, out = a[0].split(','), a[1]; h = int(a[2]) if len(a) > 2 else 400; spp = int(a[3]) if len(a) > 3 else 32; dev = a[4] if len(a) > 4 else 'CPU'; only = a[5].split(',') if len(a) > 5 and a[5] != '-' else None
bpy.ops.wm.read_factory_settings(use_empty=True); t0 = time.time(); mod.build(views[0], only); sc = bpy.context.scene; r = sc.render; c = sc.cycles
for o in bpy.data.objects:      # the washes of the ceiling are not seen as white patches in the floor; the lines of light are
    if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('ex_')); print('HALL built in %.1f s' % (time.time() - t0), 'triangles', tris, 'materials', len(kit.MATS), 'lamps', len([o for o in bpy.data.objects if o.type == 'LIGHT']))
if dev == 'GPU':
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'
else: c.device = 'CPU'; r.threads_mode = 'FIXED'; r.threads = 10
if len(a) > 6: bpy.ops.wm.save_as_mainfile(filepath=a[6], compress=True)
for view in views:
    asp = {'phone': 1170 / 2532, 'plan': .86}.get(view, 1.6); eye_, to = LY.VIEWS.get(view, ((0, 0), (0, 0, 0))); fv = {'phone': 76}.get(view) or math.degrees(2 * math.atan(math.tan(math.radians(LY.FOV / 2)) / asp)); cam = kit.camera((*eye_, LY.EYE), to, fv, asp)
    if view == 'plan': cam.data.type = 'ORTHO'; cam.data.ortho_scale = LY.ROOM['y'][1] + 1.2; cam.data.sensor_fit = 'VERTICAL'; cam.location = (0, LY.ROOM['y'][1] / 2, 40); cam.rotation_euler = (0, 0, 0)
    hh = {'phone': round(h * 2532 / 1500)}.get(view, h); r.resolution_y = hh; r.resolution_x = round(hh * asp); r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.filepath = out + view + '.png'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    bpy.context.view_layer.update(); W, Hh = (390, 844) if view == 'phone' else (1440, 900); dg = bpy.context.evaluated_depsgraph_get(); eye = cam.matrix_world.translation; found = []
    for key, c4 in mod.HB.PLATES.items():
        seen = 0
        for i in range(12):
            for j in range(4): p = c4[0].lerp(c4[1], (i + .5) / 12).lerp(c4[3].lerp(c4[2], (i + .5) / 12), (j + .5) / 4); d = p - eye; hit, *_ = sc.ray_cast(dg, eye, d.normalized(), distance=d.length - .10); q = wcv(sc, cam, p); seen += (not hit) and 0 < q.x < 1 and 0 < q.y < 1 and q.z > 0
        q = [wcv(sc, cam, p) for p in c4]
        if seen: found.append(dict(key=key, sign=[round(f(k), 1) for f, k in ((min, [p.x * W for p in q]), (min, [(1 - p.y) * Hh for p in q]), (max, [p.x * W for p in q]), (max, [(1 - p.y) * Hh for p in q]))], seen=round(seen / 48, 2)))
    json.dump(found, open(out + view + '.json', 'w'), indent=1); print('SIGNS', view, ' '.join('%s:%d' % (f['key'], 100 * f['seen']) for f in found)); t0 = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', view, '%.0f s' % (time.time() - t0), flush=True)

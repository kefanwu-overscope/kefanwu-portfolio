"""The arcade hall all round, seen from one machine's own place: the picture behind a game that is played at a table (TIG MASTER, BEAT THE CURE). The hall's file is only read.
  blender -b --factory-startup -P weld-hall.py -- <hall.blend> <machine id> <x,y,z in the machine's own frame, metres> <out.png> [width] [samples]
The machine itself is left out (whatever stands on its own floor, hall_layout.py says how large that is): the game draws its own. Equirectangular; its middle looks straight ahead, as
somebody does who stands at the machine; its two ends look the other way, out into the hall. Which part stands behind the game is the game's (it turns the ball the picture is on).
The web copy: python weld-hall-web.py <out.png> <picture.webp> [blur in degrees] [width]"""
import bpy, mathutils, sys, os, math, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hall'))
import hall_layout as LY
a = sys.argv[sys.argv.index('--') + 1:]; me = next(i for i in LY.ITEMS if i['id'] == a[1]); at = [float(v) for v in a[2].split(',')]; out = a[3]; W = int(a[4]) if len(a) > 4 else 2048; spp = int(a[5]) if len(a) > 5 else 96
turn = math.radians(me['turn']); bpy.ops.wm.open_mainfile(filepath=a[0]); sc = bpy.context.scene; r, c = sc.render, sc.cycles
for o in bpy.data.objects:
    if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False      # (as in render_scene.py)
    if o.type not in ('LIGHT', 'CAMERA', 'EMPTY'):
        box = [o.matrix_world @ mathutils.Vector(v) for v in o.bound_box]; low, high = [[f(v[i] for v in box) for i in range(3)] for f in (min, max)]; m = [(p + q) / 2 for p, q in zip(low, high)]; dx, dy = m[0] - me['at'][0], m[1] - me['at'][1]
        u, v = dx * math.cos(turn) + dy * math.sin(turn), -dx * math.sin(turn) + dy * math.cos(turn)
        if abs(u) < me['w'] / 2 + .05 and me['y0'] < v < me['y1'] and max(high[0] - low[0], high[1] - low[1]) < 3.2: o.hide_render = True; print('LEFT OUT', o.name, [round(q, 2) for q in (u, v, m[2])])
x, y, z = at; place = (me['at'][0] + x * math.cos(turn) - y * math.sin(turn), me['at'][1] + x * math.sin(turn) + y * math.cos(turn), z)
cam = bpy.data.cameras.new('round'); cam.type = 'PANO'; cam.clip_start = .03; cam.panorama_type = 'EQUIRECTANGULAR'
o = bpy.data.objects.new('round', cam); sc.collection.objects.link(o); o.location = place; o.rotation_euler = (math.radians(90), 0, turn); sc.camera = o
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); c.device = 'GPU'
for d in pr.devices: d.use = d.type == 'OPTIX'
r.resolution_x, r.resolution_y, r.resolution_percentage = W, W // 2, 100; r.image_settings.file_format = 'PNG'; r.filepath = out; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; t0 = time.time(); bpy.ops.render.render(write_still=True); print('DONE', out, '%.0f s' % (time.time() - t0), [round(v, 3) for v in place], flush=True)

"""blender -b --factory-startup -t 10 -P scan_gc.py -- <out.png>   the big screen of POINT CLOUD NINE: rays cast through this very hall from nine places at eye height, each hit one point, coloured by its height"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit, hall_gc, hall_layout as LY; from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); hall_gc.build('plan'); sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); rng = np.random.default_rng(3)
W, H = 1620, 1020; img = np.zeros((H, W, 3)); cam = Vector((-14.3, -10.0, 16.6)); look = Vector((.2, 9.6, .0)); f = (look - cam).normalized(); r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f); k0 = W * .95; n = 0
stops = [(0, (.02, .10, .55)), (.12, (.0, .45, .95)), (.35, (.0, .85, .75)), (.55, (.35, .95, .15)), (.75, (1, .75, .05)), (1, (1, .22, .05))]
def colour(t): return np.array([np.interp(t, [s[0] for s in stops], [s[1][i] for s in stops]) for i in range(3)])
spots = [(0, 1.1), (.4, 5.2), (-5.4, 6.5), (5.5, 6.5), (-1.7, 10.2), (2.6, 10.9), (-5.2, 12.4), (5.6, 13.6), (0, 18.7), (5.6, 19.4), (-6.6, 19.6)]
for x, y in spots:
    eye = Vector((x, y, 1.55))
    for a, e in zip(rng.uniform(0, 2 * math.pi, 62000), np.radians(rng.uniform(-56, 26, 62000))):
        ok, p, *_ = sc.ray_cast(dg, eye, Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))), distance=30)
        if not ok or p.z > 3.4 or ((p.x < -8.2 or p.y < .3) and p.z > .3): continue      # the two near walls stay open
        q = p - cam; z = q.dot(f); X, Y = q.dot(r) / z * k0 + W / 2, H / 2 - q.dot(u) / z * k0
        if 0 <= X < W - 1 and 0 <= Y < H - 1: c = colour(max(0, min(1, p.z / 2.7))) * (.30 if p.z < .02 else .85); i, j = int(Y), int(X); img[i, j] += c; img[i, j + 1] += c * .5; img[i + 1, j] += c * .5; n += 1
v = 1 - np.exp(-1.25 * img); v = np.concatenate([v + np.array([.006, .010, .020]), np.ones((H, W, 1))], 2); im = bpy.data.images.new('scan', W, H); im.pixels = np.flipud(np.clip(v, 0, 1)).astype(np.float32).ravel(); im.filepath_raw = sys.argv[-1]; im.file_format = 'PNG'; im.save(); print('SCAN points', n)

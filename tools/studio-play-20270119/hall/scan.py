"""blender -b --factory-startup -P scan.py -- <out.png>: the wall screen's picture. Rays are cast through this very hall from five places at the
scanner's height; each hit is one amber point. Schematic: the project's scanner measured from one place"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit, layout; from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); import hall_b
hall_b.wall_screen = lambda L: None; hall_b.big_sign = lambda *a: None; hall_b.build('over', 'row'); sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); rng = np.random.default_rng(3)
W, H = 1980, 570; img = np.zeros((H, W)); cam = Vector((-11.5, -3.0, 7.4)); look = Vector((.4, 5.4, .35)); f = (look - cam).normalized(); r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f); k0 = W / 1.42; n = 0
for eye, m in ((Vector((.3, 14.6, 1.45)), 90000), (Vector((0, 5.6, 1.6)), 90000), (Vector((0, 1.2, 1.6)), 90000), (Vector((-1.2, -2.2, 1.5)), 90000), (Vector((3.2, 12.4, 1.6)), 40000)):
    for a, e in zip(rng.uniform(0, 2 * math.pi, m), np.radians(rng.uniform(-48, 24, m))):
        ok, p, *_ = sc.ray_cast(dg, eye, Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))), distance=26)
        if not ok or p.z > 2.95 or p.x < -4.75: continue
        q = p - cam; z = q.dot(f); x, y = q.dot(r) / z * k0 + W / 2, H / 2 - q.dot(u) / z * k0
        if 0 <= x < W - 1 and 0 <= y < H - 1: k = (.16 if p.z < .02 else .26 if abs(p.x) > 4.7 or p.y > 17.6 else .62 + .12 * p.z); img[int(y), int(x)] += k; img[int(y), int(x) + 1] += k * .45; img[int(y) + 1, int(x)] += k * .45; n += 1
v = 1 - np.exp(-1.5 * img); rgb = np.stack([v, v * (.50 + .22 * v), v * (.10 + .30 * v ** 2), np.ones_like(v)], 2) + np.array([.012, .009, .006, 0]); im = bpy.data.images.new('scan', W, H); im.pixels = np.flipud(np.clip(rgb, 0, 1)).astype(np.float32).ravel(); im.filepath_raw = sys.argv[-1]; im.file_format = 'PNG'; im.save(); print('SCAN points', n)

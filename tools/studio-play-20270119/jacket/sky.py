# The far land and the sky of the three climates of KEEP YOUR COOL, seen from the road: made here from numbers alone (no photograph, no bought model) and rendered once with Cycles.
#   blender -b --factory-startup -P sky.py -- <desert|blizzard|volcano> <work folder> [width of the front picture] [samples] [back: only that one]
# Blender: +Y is the way the road runs, +X to the right. Two pictures: <name>-front.npy, 140 degrees round the road's way, and <name>-back.npy, the other 220; from 4 degrees under
# the horizon to 36 above it. sky-pack.py makes the files the game loads out of them.
import bpy, sys, math, os, time
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:]
NAME, OUT = args[0], args[1]
WIDE = int(args[2]) if len(args) > 2 else 1024
SAMPLES = int(args[3]) if len(args) > 3 else 48
ONLY_BACK = len(args) > 4 and args[4] == 'back'
LOW, HIGH, FRONT = -4.0, 36.0, 140.0
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- noise
def perlin(x, y, seed):
    rng = np.random.default_rng(seed); perm = rng.permutation(256).astype(np.int32); perm = np.concatenate([perm, perm]); ang = rng.random(256) * 2 * np.pi; gx, gy = np.cos(ang).astype(np.float32), np.sin(ang).astype(np.float32)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); xf, yf = (x - xi).astype(np.float32), (y - yi).astype(np.float32); xi &= 255; yi &= 255
    u, v = xf ** 3 * (xf * (xf * 6 - 15) + 10), yf ** 3 * (yf * (yf * 6 - 15) + 10)
    def dot(i, j): h = perm[(perm[(xi + i) & 255] + yi + j) & 255]; return gx[h] * (xf - i) + gy[h] * (yf - j)
    a, b = dot(0, 0), dot(1, 0); c, d = dot(0, 1), dot(1, 1); top = a + u * (b - a); return (top + v * (c + u * (d - c) - top)) * 1.42
def fbm(x, y, seed, octaves=6, gain=0.5, lac=2.03):
    out, amp, all_ = 0, 1.0, 0
    for k in range(octaves): out = out + amp * perlin(x + 17.3 * k, y - 9.1 * k, seed + k); all_ += amp; amp *= gain; x = x * lac; y = y * lac
    return out / all_
def ridged(x, y, seed, octaves=7, gain=0.55, lac=2.05):
    out, amp, all_, w = 0, 1.0, 0, 1.0
    for k in range(octaves):
        n = 1 - np.abs(perlin(x + 11.7 * k, y + 5.3 * k, seed + k)); n = n * n; out = out + amp * n * w; w = np.clip(n * 1.6, 0, 1); all_ += amp; amp *= gain; x = x * lac; y = y * lac
    return out / all_
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t

# ---------------------------------------------------------------- the lands: height in metres over (x to the right, y ahead)
# d azimuth in degrees to the right of the road's way, r distance
def butte(x, y, az, r, radius, height, seed, squash=1.0, turn=0.0, talus=0.36):
    cx, cy = r * math.sin(math.radians(az)), r * math.cos(math.radians(az)); dx, dy = x - cx, y - cy; t = math.radians(turn); u, v = dx * math.cos(t) + dy * math.sin(t), (-dx * math.sin(t) + dy * math.cos(t)) / squash
    d = np.hypot(u, v); a = np.arctan2(v, u); near = d < radius * 3.4 + height * 2
    out = np.zeros_like(x); 
    if not near.any(): return out
    dn, an, xn, yn = d[near], a[near], x[near], y[near]; ca, sa = np.cos(an), np.sin(an)
    edge = radius * (1 + 0.30 * fbm(ca * 1.3 + seed, sa * 1.3, seed, 4) + 0.13 * ridged(ca * 5 + seed, sa * 5, seed + 5, 4) + 0.045 * ridged(ca * 19, sa * 19 + seed, seed + 9, 3))
    s = edge - dn # inside positive
    cliff = 0.0
    for k, (at, part) in enumerate([(0.0, 0.46), (0.055, 0.22), (0.12, 0.20), (0.21, 0.12)]): w = radius * 0.018; cliff = cliff + part * smooth(-w, w, s - radius * at * (1 + 0.8 * fbm(xn / radius * 3, yn / radius * 3, seed + 20 + k, 3)))
    foot = talus * height * np.clip(1 + s / (talus * height * 1.75), 0, 1) ** 1.15 * (1 - 0.16 * ridged(ca * 9, sa * 9, seed + 30, 4))
    h = np.maximum(foot, 0) + (1 - talus) * height * cliff * (s > -radius * 0.05); h = np.where(s > 0, np.maximum(h, talus * height + (1 - talus) * height * cliff), h)
    out[near] = h * (1 + 0.03 * fbm(xn / 60, yn / 60, seed + 40, 3)); return out

def desert(x, y):
    r = np.hypot(x, y); w = 260 * fbm(x / 900, y / 900, 3, 3); ph = (x * 0.55 + y * 0.84 + w) / 190; saw = ph - np.floor(ph); dune = np.where(saw < 0.72, (saw / 0.72) ** 1.7, ((1 - saw) / 0.28) ** 1.2)
    much = smooth(-0.15, 0.55, fbm(x / 1500, y / 1500, 8, 3)); h = 1.6 * fbm(x / 210, y / 210, 1, 5) + dune * (3 + 15 * much) * smooth(150, 700, r) + 26 * fbm(x / 2600, y / 2600, 12, 4) * smooth(400, 2600, r)
    for b in [(-33, 2300, 360, 430, 11, 0.62, 25), (-22.5, 2500, 64, 390, 12, 1.0, 0), (-20.4, 2600, 26, 300, 32, 1.0, 0), (-14.5, 5200, 640, 420, 13, 0.55, 10), (-3.6, 7600, 380, 470, 15, 0.8, 40), (4.8, 8600, 900, 420, 16, 0.5, 0), (15.5, 3100, 260, 560, 17, 0.75, -30), (21.6, 2900, 54, 470, 18, 1.1, 0), (23.6, 2960, 30, 330, 19, 1.0, 0), (34, 1900, 430, 380, 20, 0.6, -35), (44, 4700, 900, 470, 21, 0.6, 20), (-47, 3600, 520, 380, 22, 0.7, 30), (-62, 2300, 300, 290, 23, 0.7, 0), (62, 2600, 260, 330, 24, 0.8, 0), (66.5, 2700, 60, 300, 25, 1, 0),
              (90, 3200, 700, 380, 26, 0.6, 0), (125, 4200, 800, 420, 27, 0.6, 30), (160, 3000, 500, 340, 28, 0.7, 0), (-95, 3600, 600, 360, 29, 0.6, 0), (-130, 3000, 420, 330, 30, 0.7, 0), (-165, 5200, 900, 420, 31, 0.5, 0)]:
        az, rr, rad, hh, seed, sq, turn = b; h = np.maximum(h, h * 0.4 + butte(x, y, az, rr, rad, hh, seed, sq, turn))
    far = smooth(10500, 11200, r + 900 * fbm(x / 2500, y / 2500, 50, 5)); h = h + far * (560 + 240 * fbm(x / 5200, y / 5200, 51, 3)); return h

def blizzard(x, y):
    r = np.hypot(x, y); h = 5 * fbm(x / 260, y / 260, 1, 5) * smooth(60, 400, r) + 40 * fbm(x / 1700, y / 1700, 5, 4) * smooth(400, 2000, r)
    wx, wy = x + 420 * fbm(x / 1500, y / 1500, 60, 4), y + 420 * fbm(x / 1500, y / 1500, 64, 4)
    a = np.degrees(np.arctan2(x, y)); valley = 0.42 + 0.58 * smooth(4, 26, np.abs(a + 3)); peaks = ridged(wx / 3900, wy / 3900, 70, 9, 0.47) ** 1.35; h = h + smooth(1500, 5200, r) * peaks * 2300 * valley; return h

CONE = (5.0, 7600.0) # azimuth, distance of the volcano
def cone(x, y):
    cx, cy = CONE[1] * math.sin(math.radians(CONE[0])), CONE[1] * math.cos(math.radians(CONE[0])); dx, dy = x - cx, y - cy; d = np.hypot(dx, dy); a = np.arctan2(dy, dx); return dx, dy, d, a
def volcano(x, y):
    r = np.hypot(x, y); open_ = smooth(16, 44, np.abs(np.degrees(np.arctan2(x, y)) - CONE[0])); h = 5 * ridged(x / 130, y / 130, 1, 7) * smooth(120, 900, r) + (14 + 110 * open_) * ridged(x / 1500, y / 1500, 5, 6) * smooth(1200, 5200, r) + 520 * open_ * ridged(x / 2700 + 3, y / 2700, 15, 8) ** 1.3 * smooth(3800, 8200, r)
    dx, dy, d, a = cone(x, y); ca, sa = np.cos(a), np.sin(a); warp = d / 1000 + 0.35 * fbm(x / 900, y / 900, 9, 4)
    H, rim = 1760.0, 330.0; body = H * np.exp(-np.clip(d - rim, 0, None) / 1750) * (1 - 0.10 * smooth(rim, 6000, d)); gully = ridged(ca * 3.4 + 2 + 0.16 * warp, sa * 3.4 + 0.16 * warp, 21, 5, 0.6); body = body - (90 + 0.10 * body) * gully * smooth(rim * 0.9, 1800, d) * np.exp(-d / 5200)
    lip = 1 + 0.045 * fbm(ca * 2.2, sa * 2.2, 33, 4); body = np.where(d < rim, H * lip * (0.80 + 0.20 * (d / rim) ** 3), body * mix(lip, 1, smooth(rim, 1000, d))); body = body + 30 * ridged(x / 240, y / 240, 41, 6) * smooth(rim, 900, d) * np.exp(-d / 2600) * smooth(400, 2500, r); h = np.maximum(h, body)
    for az, rr, hh, w, seed in [(-41, 8800, 1050, 1500, 72), (57, 6900, 620, 800, 74), (100, 6000, 800, 1200, 75), (-100, 5600, 700, 1100, 76), (170, 7000, 900, 1500, 77)]:
        cx, cy = rr * math.sin(math.radians(az)), rr * math.cos(math.radians(az)); e = np.hypot(x - cx, y - cy); b = np.arctan2(y - cy, x - cx); m = hh * np.exp(-np.clip(e - 90, 0, None) / w) - 0.16 * hh * ridged(np.cos(b) * 3 + seed, np.sin(b) * 3, seed, 5) * smooth(100, w, e); h = np.maximum(h, m)
    return h
# rivers of lava down the cone: from the rim outward along a few bearings, wandering, wider and duller the further they are
def rivers(x, y):
    dx, dy, d, a = cone(x, y); deg = np.degrees(a) # -90 is the side towards the road
    hot = np.zeros_like(d)
    for at, reach, wide, seed in [(-97, 4600, 34, 81), (-78, 3300, 24, 82), (-118, 2700, 20, 83), (-60, 2300, 16, 84), (-88, 1700, 15, 85)]:
        bend = at + 9.0 * fbm(d / 1100, np.full_like(d, seed), seed, 4) * smooth(200, 1400, d) * 2.0; off = np.radians((deg - bend + 180) % 360 - 180) * d; w = wide * (0.55 + 0.9 * smooth(300, reach, d)) * (1 + 0.5 * fbm(d / 160, np.full_like(d, seed + 3), seed + 5, 3)); on = np.exp(-(off / w) ** 2) * smooth(reach, reach * 0.72, d) * smooth(230, 330, d); hot = np.maximum(hot, on * mix(1.0, 0.42, smooth(300, reach, d)))
    return hot
LAND = {'desert': desert, 'blizzard': blizzard, 'volcano': volcano}[NAME]

# ---------------------------------------------------------------- the scene
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.volume_bounces = 2; sc.render.film_transparent = NAME != 'desert' # (the closed skies of the other two are laid behind the land by sky-pack.py); sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.cycles.volume_step_rate = 1.0
sc.view_layers[0].use_pass_z = True

def grid(az0, az1, n, r0=26.0, r1=16000.0, m=1000):
    a = np.radians(np.linspace(az0, az1, n, dtype=np.float64)); r = np.exp(np.linspace(math.log(r0), math.log(r1), m)); A, R = np.meshgrid(a, r); x, y = R * np.sin(A), R * np.cos(A); z = LAND(x, y); z = z - z[:1].mean() * 0; near = smooth(26, 90, R); z = z * near
    me = bpy.data.meshes.new('land'); co = np.stack([x, y, z], -1).astype(np.float32).reshape(-1, 3); i = np.arange((m - 1) * (n - 1)).reshape(m - 1, n - 1); row = i // (n - 1); k = (i + row).reshape(-1); f = np.stack([k, k + n, k + n + 1, k + 1], -1).astype(np.int32)
    me.vertices.add(len(co)); me.vertices.foreach_set('co', co.reshape(-1)); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.reshape(-1)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(f), 4, np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update()
    if NAME == 'volcano': at = me.attributes.new('hot', 'FLOAT', 'POINT'); at.data.foreach_set('value', rivers(x, y).astype(np.float32).reshape(-1))
    ob = bpy.data.objects.new('land', me); sc.collection.objects.link(ob); return ob

mat = bpy.data.materials.new('land'); mat.use_nodes = True; nt = mat.node_tree; N, L = nt.nodes, nt.links; bsdf = N['Principled BSDF']; bsdf.inputs['Roughness'].default_value = 0.9; bsdf.inputs['Specular IOR Level'].default_value = 0.2
def node(kind, **k):
    n = N.new(kind)
    for a, b in k.items(): setattr(n, a, b)
    return n
def noise(scale, detail=8, rough=0.55, vec=None, distort=0.0): n = node('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = distort; L.new(vec or GEO, n.inputs['Vector']); return n.outputs['Fac']
def ramp(fac, stops): n = node('ShaderNodeValToRGB'); e = n.color_ramp.elements; [e.new(0.5) for _ in range(len(stops) - 2)]; [(setattr(e[k], 'position', p), setattr(e[k], 'color', (*c, 1) if isinstance(c, tuple) else (c, c, c, 1))) for k, (p, c) in enumerate(stops)]; L.new(fac, n.inputs[0]); return n.outputs[0]
def blend(fac, a, b, kind='MIX'): n = node('ShaderNodeMix', data_type='RGBA', blend_type=kind); (L.new(fac, n.inputs[0]) if not isinstance(fac, (int, float)) else setattr(n.inputs[0], 'default_value', fac)); [(L.new(v, n.inputs[i]) if not isinstance(v, tuple) else setattr(n.inputs[i], 'default_value', (*v, 1))) for i, v in ((6, a), (7, b))]; return n.outputs[2]
def calc(op, a, b=0.0, c=None): n = node('ShaderNodeMath', operation=op); [(L.new(v, n.inputs[i]) if not isinstance(v, (int, float)) else setattr(n.inputs[i], 'default_value', v)) for i, v in enumerate((a, b) if c is None else (a, b, c))]; return n.outputs[0]
def span(v, a, b): n = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
geo = node('ShaderNodeNewGeometry'); GEO = geo.outputs['Position']; sep = node('ShaderNodeSeparateXYZ'); L.new(GEO, sep.inputs[0]); Z = sep.outputs[2]; nor = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], nor.inputs[0]); UP = nor.outputs[2]
def stretched(sx, sy, sz): m = node('ShaderNodeMapping'); m.inputs['Scale'].default_value = (sx, sy, sz); L.new(GEO, m.inputs[0]); return m.outputs[0]
def bump(h, strength, dist, base=None): b = node('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; L.new(h, b.inputs['Height']); (L.new(base, b.inputs['Normal']) if base else None); return b.outputs[0]

world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; wt = world.node_tree; W, WL = wt.nodes, wt.links; back = W['Background']
sun = bpy.data.lights.new('sun', 'SUN'); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
def aim(az, el): # the sun stands at this bearing (degrees to the right of the road's way) and height
    so.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az))
def sky_noise(scale, detail, sx, sy, distort=0.6, seed=0.0, rough=0.58): # cloud sheets: the look upward laid on a plane
    co = W.new('ShaderNodeTexCoord'); s = W.new('ShaderNodeSeparateXYZ'); WL.new(co.outputs['Generated'], s.inputs[0]); a = W.new('ShaderNodeMath'); a.operation = 'ADD'; a.inputs[1].default_value = 0.09; WL.new(s.outputs[2], a.inputs[0]); m = W.new('ShaderNodeMath'); m.operation = 'MAXIMUM'; m.inputs[1].default_value = 0.02; WL.new(a.outputs[0], m.inputs[0]); c = W.new('ShaderNodeCombineXYZ'); 
    for i, k in enumerate((sx, sy)): d = W.new('ShaderNodeMath'); d.operation = 'DIVIDE'; WL.new(s.outputs[i], d.inputs[0]); WL.new(m.outputs[0], d.inputs[1]); e = W.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; e.inputs[1].default_value = k; WL.new(d.outputs[0], e.inputs[0]); WL.new(e.outputs[0], c.inputs[i])
    c.inputs[2].default_value = seed; n = W.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = distort; WL.new(c.outputs[0], n.inputs['Vector']); return n.outputs['Fac'], s.outputs[2]
def wspan(v, a, b, lo=0.0, hi=1.0): n = W.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; WL.new(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; n.inputs[3].default_value = lo; n.inputs[4].default_value = hi; return n.outputs[0]
def wmul(a, b): n = W.new('ShaderNodeMath'); n.operation = 'MULTIPLY'; [(WL.new(v, n.inputs[i]) if not isinstance(v, float) else setattr(n.inputs[i], 'default_value', v)) for i, v in enumerate((a, b))]; return n.outputs[0]
def wmix(f, a, b, kind='MIX'): n = W.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = kind; (WL.new(f, n.inputs[0]) if not isinstance(f, float) else setattr(n.inputs[0], 'default_value', f)); [(WL.new(v, n.inputs[i]) if not isinstance(v, tuple) else setattr(n.inputs[i], 'default_value', (*v, 1))) for i, v in ((6, a), (7, b))]; return n.outputs[2]

def toward(az, el, power): # 0..1: how near one looks to this place in the sky
    a, e = math.radians(az), math.radians(el); co = W.new('ShaderNodeTexCoord'); d = W.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; WL.new(co.outputs['Generated'], d.inputs[0]); d.inputs[1].default_value = (math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)); m = W.new('ShaderNodeMath'); m.operation = 'MAXIMUM'; m.inputs[1].default_value = 0.0; WL.new(d.outputs['Value'], m.inputs[0]); q = W.new('ShaderNodeMath'); q.operation = 'POWER'; q.inputs[1].default_value = power; WL.new(m.outputs[0], q.inputs[0]); return q.outputs[0]
def wadd(a, b, k=1.0): n = W.new('ShaderNodeMath'); n.operation = 'MULTIPLY_ADD'; [(WL.new(v, n.inputs[i]) if not isinstance(v, float) else setattr(n.inputs[i], 'default_value', v)) for i, v in ((0, b), (1, k), (2, a))]; return n.outputs[0]

if NAME == 'desert':
    aim(-78, 27); sun.energy = 4.6; sun.angle = math.radians(0.6); sun.color = (1.0, 0.80, 0.58)
    sky = W.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_disc = False; sky.sun_elevation = math.radians(27); sky.sun_rotation = math.radians(-78); sky.air_density = 1.0; sky.dust_density = 0.9; sky.ozone_density = 3.2; sky.altitude = 600
    c1, up = sky_noise(1.1, 12, 1.0, 0.42, 1.3, 2.0); c2, _ = sky_noise(4.2, 12, 1.0, 0.30, 1.8, 7.0, 0.62); veil = wmul(wmul(wspan(c1, 0.47, 0.74), wspan(c2, 0.36, 0.72)), wspan(up, 0.02, 0.14)); lit = wmix(wmul(veil, 0.92), sky.outputs[0], (7.2, 6.3, 5.4)); WL.new(lit, back.inputs[0]); back.inputs[1].default_value = 0.17
    strata = noise(0.030, 6, 0.6, stretched(0.16, 0.16, 1.0)); fine = noise(0.15, 5, 0.7, stretched(0.10, 0.10, 1.0)); rock = blend(0.55, ramp(strata, [(0.30, (0.36, 0.115, 0.045)), (0.45, (0.58, 0.215, 0.085)), (0.55, (0.47, 0.150, 0.058)), (0.70, (0.70, 0.34, 0.16))]), ramp(fine, [(0.35, (0.38, 0.13, 0.05)), (0.65, (0.68, 0.30, 0.13))]))
    streak = noise(0.05, 4, 0.6, stretched(1.0, 1.0, 0.07)); rock = blend(0.45, rock, ramp(streak, [(0.38, 0.45), (0.62, 1.0)]), 'MULTIPLY')
    sand = blend(noise(0.004, 5), (0.74, 0.41, 0.185), (0.62, 0.30, 0.125)); brush = span(noise(0.045, 3, 0.7), 0.60, 0.66); sand = blend(calc('MULTIPLY', brush, 0.55), sand, (0.20, 0.17, 0.075)); L.new(blend(span(UP, 0.93, 0.80), sand, rock), bsdf.inputs['Base Color'])
    b1 = bump(noise(0.06, 9, 0.65), 0.55, 9.0); L.new(bump(noise(0.10, 6, 0.6, stretched(1, 1, 0.12)), 0.5, 5.0, b1), bsdf.inputs['Normal']); HAZE, NEAR, FAR = 0.62, 1500.0, 12000.0
elif NAME == 'blizzard': # a closed sky of torn cloud, thin enough in one place to let the sun through as a pale disc
    aim(-46, 21); sun.energy = 2.7; sun.angle = math.radians(12); sun.color = (1.0, 0.93, 0.82)
    c1, up = sky_noise(0.75, 12, 1.0, 0.55, 1.1, 4.0); c2, _ = sky_noise(2.3, 12, 1.0, 0.45, 1.5, 9.0, 0.60); thick = wadd(wmul(c1, 0.68), c2, 0.32); cloud = wmix(wspan(thick, 0.40, 0.60), (0.40, 0.45, 0.51), (0.74, 0.775, 0.80)); cloud = wmix(wspan(up, 0.50, 0.02, 0.0, 0.62), cloud, (0.80, 0.815, 0.82))
    through = wspan(thick, 0.66, 0.38, 0.45, 1.0); lit = wadd(wadd(wmul(toward(-20, 17, 900.0), 2.6), toward(-20, 17, 90.0), 0.62), toward(-20, 17, 14.0), 0.26); lit = wmix(wmul(lit, through), (0.0, 0.0, 0.0), (1.0, 0.93, 0.80)); lit.node.clamp_factor = False; WL.new(wmix(1.0, cloud, lit, 'ADD'), back.inputs[0]); back.inputs[1].default_value = 0.52 # (this sky only lights the land. The one that is seen: clouds.py)
    rock = ramp(noise(0.006, 5, 0.5), [(0.35, (0.070, 0.078, 0.092)), (0.65, (0.165, 0.178, 0.198))]); lie = span(calc('ADD', UP, calc('MULTIPLY', noise(0.012, 8, 0.65), 0.45)), 0.78, 0.97); L.new(blend(lie, rock, (0.86, 0.91, 0.97)), bsdf.inputs['Base Color']); L.new(bump(noise(0.012, 9, 0.62), 0.62, 22.0), bsdf.inputs['Normal']); HAZE, NEAR, FAR = 0.42, 1500.0, 14000.0
else: # low ash cloud, cool and dark, with a pale break along the horizon; what is warm in it is lit from the crater alone
    aim(-52, 38); sun.energy = 0.62; sun.angle = math.radians(40); sun.color = (0.78, 0.88, 1.0)
    c1, up = sky_noise(0.80, 12, 1.0, 0.62, 1.2, 3.0, 0.60); c2, _ = sky_noise(2.4, 12, 1.0, 0.50, 1.7, 9.0, 0.62); thick = wadd(wmul(c1, 0.62), c2, 0.38); ash = wmix(wspan(thick, 0.42, 0.60), (0.150, 0.178, 0.205), (0.030, 0.036, 0.043))
    pale = wmul(wspan(up, 0.105, 0.0), wspan(thick, 0.62, 0.40, 0.25, 1.0)); left = wspan(toward(-34, 1, 5.0), 0.30, 0.95, 0.30, 1.0); ash = wmix(wmul(pale, left), ash, (0.42, 0.48, 0.505))
    near_ = wadd(wadd(wmul(toward(5, 14, 260.0), 0.42), toward(6, 17, 44.0), 0.20), toward(6, 12, 11.0), 0.045); under = wmul(near_, wspan(thick, 0.36, 0.62, 0.45, 1.25)); fire_ = wmix(under, (0.0, 0.0, 0.0), (1.0, 0.27, 0.055)); fire_.node.clamp_factor = False; WL.new(wmix(1.0, ash, fire_, 'ADD'), back.inputs[0]); back.inputs[1].default_value = 1.0
    crust = ramp(noise(0.02, 9, 0.62), [(0.35, (0.016, 0.014, 0.014)), (0.65, (0.055, 0.047, 0.044))]); L.new(crust, bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.72; L.new(bump(noise(0.045, 10, 0.65), 0.7, 12.0), bsdf.inputs['Normal'])
    vor = node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); vor.inputs['Scale'].default_value = 0.020; warp = node('ShaderNodeVectorMath', operation='ADD'); wn = node('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.012; wn.inputs['Detail'].default_value = 6; L.new(GEO, wn.inputs['Vector']); sc_ = node('ShaderNodeVectorMath', operation='SCALE'); sc_.inputs['Scale'].default_value = 70; L.new(wn.outputs['Color'], sc_.inputs[0]); L.new(GEO, warp.inputs[0]); L.new(sc_.outputs[0], warp.inputs[1]); L.new(warp.outputs[0], vor.inputs['Vector'])
    cr = calc('MULTIPLY', span(vor.outputs[0], 0.055, 0.0), span(noise(0.0016, 4, 0.55), 0.50, 0.62)); low = span(Z, 120, 30); cr = calc('MULTIPLY', cr, low); hot = node('ShaderNodeAttribute', attribute_name='hot').outputs['Fac']; skin = calc('ADD', 0.35, calc('MULTIPLY', noise(0.03, 5, 0.6), 1.1)); heat = calc('MAXIMUM', calc('MULTIPLY', cr, 0.62), calc('MULTIPLY', hot, skin)); L.new(ramp(heat, [(0.0, (0.0, 0.0, 0.0)), (0.16, (0.35, 0.014, 0.0)), (0.45, (1.0, 0.13, 0.008)), (0.80, (1.0, 0.42, 0.06))]), bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = 7.0
    HAZE, NEAR, FAR = 0.34, 1500.0, 9000.0
    # the pillar of smoke over the crater, lit from below by what boils in it
    cx, cy = CONE[1] * math.sin(math.radians(CONE[0])), CONE[1] * math.cos(math.radians(CONE[0])); bpy.ops.mesh.primitive_cube_add(size=1, location=(cx + 1500, cy, 3700)); dom = bpy.context.object; dom.scale = (8200, 3900, 4500); vm = bpy.data.materials.new('smoke'); vm.use_nodes = True; nt = vm.node_tree; N, L = nt.nodes, nt.links; N.remove(N['Principled BSDF']); out = N['Material Output']; g2 = N.new('ShaderNodeNewGeometry'); GEO = g2.outputs['Position']; sp = N.new('ShaderNodeSeparateXYZ'); L.new(GEO, sp.inputs[0]); X, Y, Z2 = sp.outputs
    t = calc('DIVIDE', calc('SUBTRACT', Z2, 1480.0), 3300.0); lean = calc('ADD', cx, calc('MULTIPLY', calc('POWER', calc('MAXIMUM', t, 0.0), 1.7), 2900.0)); wide = calc('ADD', 280.0, calc('MULTIPLY', calc('POWER', calc('MAXIMUM', t, 0.0), 0.7), 2050.0)); qx = calc('DIVIDE', calc('SUBTRACT', X, lean), wide); qy = calc('DIVIDE', calc('SUBTRACT', Y, cy), wide); q = calc('SQRT', calc('ADD', calc('MULTIPLY', qx, qx), calc('MULTIPLY', qy, qy)))
    puff = calc('ADD', calc('MULTIPLY', noise(0.0017, 9, 0.62, GEO, 0.7), 1.9), -0.95); body = span(calc('SUBTRACT', calc('ADD', 0.62, puff), calc('MULTIPLY', q, 0.95)), 0.0, 0.16); dens = calc('MULTIPLY', body, calc('MULTIPLY', span(Z2, 1450, 1700), 0.0125)); vol = N.new('ShaderNodeVolumePrincipled'); vol.inputs['Color'].default_value = (0.42, 0.41, 0.41, 1); vol.inputs['Anisotropy'].default_value = 0.25; L.new(dens, vol.inputs['Density']); L.new(vol.outputs[0], out.inputs['Volume']); dom.data.materials.append(vm); vm.cycles.volume_step_rate = 0.6 if hasattr(vm.cycles, 'volume_step_rate') else 1
    for z, power, size, color in [(1800, 3.4e9, 240, (1.0, 0.30, 0.05)), (2400, 1.9e9, 260, (1.0, 0.24, 0.04))]: la = bpy.data.lights.new('fire', 'POINT'); la.energy = power; la.shadow_soft_size = size; la.color = color; lo = bpy.data.objects.new('fire', la); lo.location = (cx, cy, z); sc.collection.objects.link(lo)
    rng = np.random.default_rng(4); fire = bpy.data.materials.new('fire'); fire.use_nodes = True; em = fire.node_tree.nodes['Principled BSDF']; em.inputs['Base Color'].default_value = (0, 0, 0, 1); em.inputs['Emission Color'].default_value = (1.0, 0.36, 0.05, 1); em.inputs['Emission Strength'].default_value = 17.0; bpy.ops.mesh.primitive_circle_add(vertices=48, radius=285, fill_type='NGON', location=(cx, cy, 1760 * 0.86)); bpy.context.object.data.materials.append(fire)
    # stones thrown up, each on its own arc
    P, F = [], []
    for k in range(620): v, b, e_ = 120 + 100 * rng.random(), rng.random() * 6.283, math.radians(66 + 23 * rng.random()); t0 = rng.random() * 26; p = np.array([cx + math.cos(b) * math.cos(e_) * v * t0, cy + math.sin(b) * math.cos(e_) * v * t0, 1540 + math.sin(e_) * v * t0 - 4.9 * t0 * t0]); vel = np.array([math.cos(b) * math.cos(e_) * v, 0, math.sin(e_) * v - 9.8 * t0]); vel /= np.linalg.norm(vel) + 1e-6; s_ = 1.6 + 3.2 * rng.random() ** 3; side = np.array([vel[2], 0, -vel[0]]); k0 = len(P); P += [tuple(p - vel * s_ * 3.4), tuple(p + side * s_), tuple(p + vel * s_ * 3.4), tuple(p - side * s_)]; F.append((k0, k0 + 1, k0 + 2, k0 + 3))
    me = bpy.data.meshes.new('stones'); me.from_pydata(P, [], F); me.materials.append(fire); sc.collection.objects.link(bpy.data.objects.new('stones', me))

cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.clip_end = 60000; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 5.0); co.rotation_euler = (math.radians(90), 0, 0); sc.collection.objects.link(co); sc.camera = co
def pano(name, mid, span_, w, h):
    co.rotation_euler = (math.radians(90), 0, math.radians(-mid)); c = cam if hasattr(cam, 'panorama_type') else cam.cycles; c.panorama_type = 'EQUIRECTANGULAR'; c.latitude_min = math.radians(LOW); c.latitude_max = math.radians(HIGH); c.longitude_min = -math.radians(span_ / 2); c.longitude_max = math.radians(span_ / 2)
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.use_nodes = True; ct = sc.node_tree; ct.nodes.clear(); rl = ct.nodes.new('CompositorNodeRLayers'); f = ct.nodes.new('CompositorNodeOutputFile'); f.base_path = OUT; f.format.file_format = 'OPEN_EXR'; f.format.color_depth = '32'; f.file_slots.clear(); [f.file_slots.new(k) for k in (f'{name}-all', f'{name}-z')]; ct.links.new(rl.outputs['Image'], f.inputs[0]); ct.links.new(rl.outputs['Depth'], f.inputs[1]); sc.frame_set(1); bpy.ops.render.render(write_still=False)
    got = []
    for k in (f'{name}-all', f'{name}-z'): im = bpy.data.images.load(os.path.join(OUT, f'{k}0001.exr')); im.colorspace_settings.name = 'Non-Color'; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); got.append(a.reshape(h, w, 4)); bpy.data.images.remove(im)
    np.save(os.path.join(OUT, f'{name}.npy'), np.concatenate([got[0][..., :3], got[1][..., :1], got[0][..., 3:]], -1).astype(np.float32)); print('done', name, round(time.time() - T0, 1))
T0 = time.time()
tall = lambda w, deg: int(round(w * (HIGH - LOW) / deg))
if not ONLY_BACK: land = grid(-FRONT / 2 - 2, FRONT / 2 + 2, int(WIDE * 1.06), m=int(260 + WIDE * 0.27)); land.data.materials.append(mat); pano(f'{NAME}-front', 0, FRONT, WIDE, tall(WIDE, FRONT)); bpy.data.objects.remove(land)
rest = max(384, WIDE * 2 // 3); land = grid(FRONT / 2 - 2, 360 - FRONT / 2 + 2, int(rest * 1.6), m=int(260 + WIDE * 0.12)); land.data.materials.append(mat); pano(f'{NAME}-back', 180, 360 - FRONT, rest, tall(rest, 360 - FRONT))
np.save(os.path.join(OUT, f'{NAME}-haze.npy'), np.array([HAZE, NEAR, FAR]))

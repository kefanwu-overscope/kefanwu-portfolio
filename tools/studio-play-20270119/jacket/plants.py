# What grows beside the road in KEEP YOUR COOL: cacti and scrub, firs under snow, burnt trees. Grown here from numbers, lit by the same suns as the skies, and rendered once,
# seen from the road: they always stand to the same side of the sun, so one flat picture of each is enough.      eight cells of 256 x 512; it prints how many metres high each cell is (SIZE in jacket-things.js)
#   blender -b --factory-startup -P plants.py -- <work folder> [samples]     then: python plants-pack.py <work folder> <out file.webp>
import bpy, sys, math, os, random, time
import numpy as np
from mathutils import Vector, Matrix
args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[0]; SAMPLES = int(args[1]) if len(args) > 1 else 64; os.makedirs(OUT, exist_ok=True); T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '32'; sc.render.resolution_x, sc.render.resolution_y = 512, 1024
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = world.node_tree.nodes['Background']; su = bpy.data.lights.new('s', 'SUN'); so = bpy.data.objects.new('s', su); sc.collection.objects.link(so)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.radians(90), 0, 0); sc.collection.objects.link(co); sc.camera = co
def aim(az, el, power, color, sky, much): so.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); su.energy = power; su.color = color; su.angle = 0.02; bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = much
def stuff(name, a, b, scale=6.0, rough=0.8, through=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], n.inputs['Vector']); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[1].position = 0.68; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Specular IOR Level'].default_value = 0.2
    if through: p.inputs['Subsurface Weight'].default_value = through; p.inputs['Subsurface Radius'].default_value = (0.05, 0.08, 0.1)
    return m
def mesh(name, P, F, mats, which=None, soft=True):
    me = bpy.data.meshes.new(name); me.from_pydata(P, [], F); [me.materials.append(m) for m in mats]
    if which is not None: me.polygons.foreach_set('material_index', np.array(which, np.int32))
    me.polygons.foreach_set('use_smooth', np.full(len(F), soft)); me.update(); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
def tube(path, radii, sides, ribs=0, deep=0.0): # a round body along a path
    P, F = [], []; n = len(path)
    for i, (p, r) in enumerate(zip(path, radii)):
        t = (Vector(path[min(n - 1, i + 1)]) - Vector(path[max(0, i - 1)])).normalized(); u = t.cross(Vector((0, 1, 0.01))).normalized(); v = t.cross(u)
        for k in range(sides): a = 2 * math.pi * k / sides; q = r * (1 + (deep * (abs(math.cos(a * ribs / 2)) ** 0.7 - 0.6) if ribs else 0)); P.append(tuple(Vector(p) + (u * math.cos(a) + v * math.sin(a)) * q))
    for i in range(n - 1):
        for k in range(sides): a, b = i * sides + k, i * sides + (k + 1) % sides; F.append((a, b, b + sides, a + sides))
    F.append(tuple(range((n - 1) * sides, n * sides))); return P, F
def saguaro(rng, tall, arms):
    green = stuff('green', (0.045, 0.085, 0.035), (0.115, 0.165, 0.065), 9); thorn = stuff('thorn', (0.42, 0.34, 0.20), (0.62, 0.52, 0.34)); obs = []
    def body(path, thick):
        n = len(path); radii = [thick * (0.82 + 0.18 * min(1, i / (n * 0.3))) * math.sqrt(max(0.02, 1 - max(0, (i - n * 0.88) / (n * 0.12 - 0.96)) ** 2)) for i in range(n)]; P, F = tube(path, radii, 112, 16, 0.24); obs.append(mesh('body', P, F, [green])); T, G = [], [] # tufts of thorns along each rib
        for i in range(1, n - 1, 1):
            for k in range(16):
                if rng.random() < 0.25: continue
                a = 2 * math.pi * k / 16; t = (Vector(path[i + 1]) - Vector(path[i - 1])).normalized(); u = t.cross(Vector((0, 1, 0.01))).normalized(); v = t.cross(u); out = u * math.cos(a) + v * math.sin(a); base = Vector(path[i]) + out * radii[i] * 1.09
                for _ in range(4): w = (out + Vector((rng.gauss(0, 0.6), rng.gauss(0, 0.6), rng.gauss(0, 0.6)))).normalized() * 0.055; s = w.cross(Vector((rng.random(), rng.random(), 1))).normalized() * 0.0032; j = len(T); T += [tuple(base - s), tuple(base + s), tuple(base + w)]; G.append((j, j + 1, j + 2))
        obs.append(mesh('thorns', T, G, [thorn], soft=False))
    lean = rng.gauss(0, 0.02); body([(lean * z * z * 0.3, 0, z) for z in np.concatenate([np.linspace(-0.2, tall - 0.42, 62), tall - 0.42 * (1 - np.linspace(0.1, 1, 9)) ** 1.4])], 0.25)
    for side, from_, out, top, thick in arms:
        path = [(side * (0.18 + t * out), 0.05 * side, from_ - 0.05 + 0.10 * math.sin(t * 3)) for t in np.linspace(0, 0.75, 12)]; x0, _, z0 = path[-1]; path += [(x0 + side * 0.25 * out * math.sin(a), 0.05 * side, z0 + 0.32 * (1 - math.cos(a))) for a in np.linspace(0.15, 1.45, 10)]; x1, _, z1 = path[-1]; path += [(x1 + side * 0.03 * math.sin(3 * t), 0.05 * side, z1 + t * (top - z1)) for t in np.concatenate([np.linspace(0.04, 0.84, 28), 1 - 0.16 * (1 - np.linspace(0.12, 1, 7)) ** 1.4])]; body(path, thick)
    return obs
def scrub(rng):
    wood = stuff('wood', (0.16, 0.10, 0.05), (0.30, 0.20, 0.11)); leaf = stuff('leaf', (0.16, 0.16, 0.055), (0.36, 0.30, 0.12), 14); P, F, W = [], [], []
    for _ in range(520):
        a = rng.random() * 6.283; e = math.acos(rng.random() * 0.92); long = 0.55 + 0.75 * rng.random(); d = Vector((math.cos(a) * math.sin(e), math.sin(a) * math.sin(e), math.cos(e) * 0.95 + 0.05)); p = Vector((rng.gauss(0, 0.05), rng.gauss(0, 0.05), 0)); r = 0.007; side = d.cross(Vector((0.3, 1, 0.2))).normalized()
        for i in range(9):
            q = p + d * long / 9; d = (d + Vector((rng.gauss(0, 0.16), rng.gauss(0, 0.16), rng.gauss(0.02, 0.12)))).normalized(); j = len(P); P += [tuple(p - side * r), tuple(p + side * r), tuple(q + side * r * 0.8), tuple(q - side * r * 0.8)]; F.append((j, j + 1, j + 2, j + 3)); W.append(0); p = q; r *= 0.86
            if i > 2:
                for _ in range(4): w = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0.4, 1))).normalized() * (0.022 + 0.03 * rng.random()); s = w.cross(Vector((rng.random(), rng.random(), 1))).normalized() * 0.009; j = len(P); P += [tuple(p), tuple(p + w * 0.5 + s), tuple(p + w), tuple(p + w * 0.5 - s)]; F.append((j, j + 1, j + 2, j + 3)); W.append(1)
    return [mesh('scrub', P, F, [wood, leaf], W, False)]
def fir(rng, tall, wide, bare=0.22):
    bark = stuff('bark', (0.030, 0.022, 0.018), (0.075, 0.055, 0.045)); needle = stuff('needle', (0.010, 0.032, 0.022), (0.030, 0.075, 0.045), 5); snow = stuff('snow', (0.84, 0.89, 0.95), (0.93, 0.96, 0.99), 3, 0.7, 0.3); T, G = tube([(0, 0, z) for z in np.linspace(-0.1, tall, 20)], [0.085 * tall / 7 * (1 - i / 20.5) + 0.01 for i in range(20)], 10); obs = [mesh('trunk', T, G, [bark])]; P, F = [], []; S, H = [], []; z = 0.09 * tall
    while z < tall * 0.985:
        u = z / tall; reach = wide * (1 - u) ** 0.86 * (0.86 + 0.28 * rng.random()) + 0.10; many = int(6 + 5 * (1 - u)); turn = rng.random() * 6.283
        for k in range(many):
            a = turn + 6.283 * k / many + rng.gauss(0, 0.13); out = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-math.sin(a), math.cos(a), 0)); l = reach * rng.choice((0.55, 0.8, 0.9, 1.0, 1.0, 1.12)) * rng.uniform(0.88, 1.08); zz = z + rng.gauss(0, 0.020 * tall * (1 - 0.6 * u)); sag = rng.uniform(0.28, 0.62); n = max(5, int(l / 0.07)); pts = [Vector((0, 0, zz)) + out * l * t + side * l * 0.10 * math.sin(3 * t + a) + Vector((0, 0, -sag * l * t ** 1.3 + 0.18 * l * t ** 4)) for t in np.linspace(0.03, 1, n)]
            for i in range(n - 1): # needles, a flat spray of them to both sides, hanging a little
                t = i / n; w = (0.26 * l * (1 - t) ** 0.7 * min(1, 0.35 + t * 4) + 0.05); p = pts[i]
                for _ in range(34): q = side * (rng.random() * 2 - 1) * w + out * w * 0.5 * rng.random() + Vector((0, 0, -0.22 * w * rng.random() - 0.02)); b = p + q * 0.35 * rng.random(); e = p + q; s = (e - b).cross(Vector((0.1, 0.2, 1))).normalized() * 0.0085; j = len(P); P += [tuple(b - s), tuple(b + s), tuple(e)]; F.append((j, j + 1, j + 2))
            if rng.random() > bare: # snow lies on the branch: a soft cushion, thick in the middle
                m, c = 9, 8; j = len(S)
                for i in range(m):
                    t = 0.10 + 0.92 * i / (m - 1); f = t * (n - 1); q = pts[min(n - 1, int(f))].lerp(pts[min(n - 1, int(f) + 1)], f - int(f)); w = 0.155 * l * (1 - 0.72 * t) * math.sin(math.pi * min(1, (i + 0.35) / (m - 0.3))) ** 0.5 * (0.75 + 0.5 * rng.random()) + 0.012; h = w * (0.42 + 0.22 * rng.random())
                    for x in range(c): b = math.pi * x / (c - 1); S.append(tuple(q + side * math.cos(b) * w + Vector((0, 0, math.sin(b) * h - 0.02 - 0.18 * w * abs(math.cos(b))))))
                for i in range(m - 1):
                    for x in range(c - 1): b = j + i * c + x; H.append((b, b + 1, b + c + 1, b + c))
        z += tall * 0.036 * (1.05 - 0.45 * u)
    obs += [mesh('needles', P, F, [needle], soft=False), mesh('snow', S, H, [snow])]; return obs
def burnt(rng, tall):
    coal = stuff('coal', (0.010, 0.009, 0.009), (0.040, 0.034, 0.031), 12); obs = []
    def limb(p, d, r, long, depth):
        n = 10; path, radii = [tuple(p)], [r]
        for i in range(n): d = (d + Vector((rng.gauss(0, 0.13), rng.gauss(0, 0.13), rng.gauss(0.03, 0.09)))).normalized(); p = p + d * long / n; path.append(tuple(p)); radii.append(r * (1 - 0.62 * (i + 1) / n))
        P, F = tube(path, radii, 9); obs.append(mesh('limb', P, F, [coal]))
        if depth: 
            for k in range(2 + (rng.random() < 0.6) + depth): i = int(rng.uniform(0.42, 0.98) * n); a = rng.random() * 6.283; w = (d + Vector((math.cos(a), math.sin(a) * 0.5, 0.15)) * rng.uniform(0.7, 1.25)).normalized(); limb(Vector(path[i]), w, radii[i] * 0.72, long * rng.uniform(0.42, 0.66), depth - 1)
    limb(Vector((0, 0, -0.1)), Vector((0.06, 0, 1)).normalized(), 0.15 * tall / 5, tall * 0.62, 3); return obs
D = (-78, 27, 5.2, (1.0, 0.80, 0.57), (0.40, 0.40, 0.44), 0.85); B = (-74, 26, 2.2, (1.0, 0.95, 0.88), (0.80, 0.93, 1.10), 0.85); V = (6, 17, 9.0, (1.0, 0.40, 0.13), (0.55, 0.20, 0.12), 1.0)
PLAN = [('saguaro-a', D, lambda r: saguaro(r, 5.2, [(1, 2.1, 0.95, 4.35, 0.165), (-1, 2.7, 0.85, 4.0, 0.155)])), ('saguaro-b', D, lambda r: saguaro(r, 4.5, [(-1, 1.7, 0.9, 3.2, 0.155), (1, 2.5, 0.65, 3.1, 0.12)])), ('saguaro-c', D, lambda r: saguaro(r, 2.75, [])), ('scrub', D, scrub), ('fir-a', B, lambda r: fir(r, 8.6, 2.2)), ('fir-b', B, lambda r: fir(r, 5.7, 1.55, 0.38)), ('burnt-a', V, lambda r: burnt(r, 5.6)), ('burnt-b', V, lambda r: burnt(r, 4.4))]
for i, (name, sun, grow) in enumerate(PLAN):
    obs = grow(random.Random(40 + i)); bpy.context.view_layer.update(); xs = [c for o in obs for v in o.data.vertices for c in (v.co.x,)]; lo, hi, top = min(xs), max(xs), max(v.co.z for o in obs for v in o.data.vertices); size = 1.03 * max(top + 0.02, 2 * (hi - lo)); aim(*sun); cam.ortho_scale = size; cam.clip_end = 200; co.location = ((lo + hi) / 2, -60, size / 2 - 0.03); sc.render.filepath = os.path.join(OUT, name); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath + '.exr'); im.colorspace_settings.name = 'Non-Color'; a = np.empty(512 * 1024 * 4, np.float32); im.pixels.foreach_get(a); np.save(os.path.join(OUT, f'{i}.npy'), a.reshape(1024, 512, 4)); [bpy.data.objects.remove(o) for o in obs]; print('done', name, 'size', round(size, 2), 'x', round((lo + hi) / 2, 2), round(time.time() - T0, 1))

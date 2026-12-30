# Models and photographs, in Blender, what the racing games' world is dressed with: twigs with leaves, tufts of grass and flowers, a square of
# turf, and people for the stand. Everything is built here by script; no scan, no photograph.  blender -b -P scenery-plants.py -- <out folder> [leaves|tufts|turf|people]
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, Euler, Quaternion
argv = sys.argv[sys.argv.index('--') + 1:]; OUT = argv[0]; WHAT = argv[1:] or ['leaves', 'tufts', 'turf', 'people']; os.makedirs(OUT, exist_ok=True)

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
        for d in p.devices: d.use = d.type == 'OPTIX'
        s.cycles.device = 'GPU'
    except Exception as e: print('no OptiX', e)
    s.render.film_transparent = True; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; s.sequencer_colorspace_settings.name = 'Non-Color'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; s.cycles.use_denoising = False; s.cycles.max_bounces = 3; s.cycles.filter_width = 1.1
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; return s

# One material that can show a thing three ways: its own colour (attribute 'tint', with the sky's shade), the way it faces, how much sky it sees.
def stuff(name='stuff'):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; out = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); t.links.new(e.outputs[0], out.inputs[0])
    a = N('ShaderNodeVertexColor'); a.layer_name = 'tint'; ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = 0.35; ao.name = 'ao'; g = N('ShaderNodeNewGeometry')
    # the normal towards the camera (Cycles turns it for back faces): x, z of the world and y towards the viewer
    v = N('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = (0.5, 0.5, 0.5); v.inputs[2].default_value = (0.5, 0.5, 0.5); t.links.new(g.outputs['Normal'], v.inputs[0]); m['v'] = 1; v.name = 'normal'; a.name = 'colour'; e.name = 'e'; return m
def show(m, what):
    t = m.node_tree; e = t.nodes['e']
    for l in list(e.inputs[0].links): t.links.remove(l)
    t.links.new({'colour': t.nodes['colour'].outputs[0], 'normal': t.nodes['normal'].outputs[0], 'ao': t.nodes['ao'].outputs['Color']}[what], e.inputs[0])

class Heap:
    def __init__(self): self.v, self.f, self.c = [], [], []
    def add(self, verts, faces, colours): n = len(self.v); self.v += verts; self.f += [tuple(i + n for i in f) for f in faces]; self.c += colours
    def object(self, m, name='heap', smooth=True):
        me = bpy.data.meshes.new(name); me.from_pydata(self.v, [], self.f); me.validate(); col = me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT'); flat = [x for c in self.c for x in (*c, 1.0)]; col.data.foreach_set('color', flat); me.materials.append(m)
        if smooth: me.shade_smooth()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def camera(w, h, size, at, to, up='Y'):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = size; c.clip_end = 100; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', up).to_euler(); s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; return o
def shoot(m, name, what, samples=24):
    s = bpy.context.scene
    for w in what: show(m, w); s.cycles.samples = samples * (3 if w == 'ao' else 1); s.render.filepath = os.path.join(OUT, f'{name}-{w}.png'); bpy.ops.render.render(write_still=True)

R = random.Random(5)
def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
# A leaf: a pointed oval, folded along its rib and bent down towards its tip. frame: where it sits, y along it, z its upper side.
def leaf(heap, M, long, wide, tint, fold=0.35, bend=0.5, shape=0.42):
    rows = 6; vs, cs, fs = [], [], []
    for i in range(rows + 1):
        t = i / rows; w = wide * (math.sin(math.pi * t ** (1 / (1 + (0.5 - shape) * 1.6))) ** 0.85) * 0.5 if 0 < i < rows else 0.0; y = long * t; z = -bend * long * t * t * 0.5
        for k in (-1, 0, 1): vs.append(tuple(M @ Vector((k * w, y, z + abs(k) * w * fold)))); cs.append(mix(tint, (tint[0] * 1.45, tint[1] * 1.3, tint[2] * 1.5), 0.55 if k == 0 else 0.0))
    for i in range(rows):
        for k in (0, 1): a = i * 3 + k; fs.append((a, a + 1, a + 4, a + 3))
    heap.add(vs, fs, cs)
def twig(heap, points, r0, r1, tint, sides=5):
    vs, fs, cs = [], [], []
    for i, p in enumerate(points):
        d = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); r = r0 + (r1 - r0) * i / (len(points) - 1)
        for k in range(sides): t = 2 * math.pi * k / sides; vs.append(tuple(p + a * r * math.cos(t) + b * r * math.sin(t))); cs.append(tint)
    for i in range(len(points) - 1):
        for k in range(sides): fs.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    heap.add(vs, fs, cs)
def grow(start, way, long, steps, droop, wander):
    p, d, out = Vector(start), Vector(way).normalized(), [Vector(start)]
    for _ in range(steps): d = (d + Vector((R.gauss(0, wander), R.gauss(0, wander * 0.6), R.gauss(0, wander) - droop / steps))).normalized(); p = p + d * long / steps; out.append(p.copy())
    return out

# ---- twigs: seen from -Y, one and a bit metres across, the foot of the twig at the lower middle
def spray(kind):
    h = Heap(); bark = (0.055, 0.050, 0.040)
    P = dict(broad=dict(greens=[(0.040, 0.092, 0.016), (0.066, 0.128, 0.020), (0.098, 0.165, 0.028)], long=(0.046, 0.074), wide=0.58, side=17, many=(14, 20), fan=1.25, reach=(0.42, 0.66), droop=0.25), airy=dict(greens=[(0.055, 0.108, 0.020), (0.092, 0.150, 0.026), (0.135, 0.190, 0.034)], long=(0.038, 0.058), wide=0.62, side=17, many=(13, 19), fan=1.1, reach=(0.36, 0.62), droop=0.55), dense=dict(greens=[(0.030, 0.078, 0.016), (0.050, 0.108, 0.020), (0.084, 0.150, 0.028)], long=(0.032, 0.052), wide=0.60, side=24, many=(16, 24), fan=1.4, reach=(0.38, 0.62), droop=0.1), needle=dict(greens=[(0.022, 0.056, 0.020), (0.032, 0.074, 0.024), (0.052, 0.100, 0.030)], long=(0.06, 0.09), wide=0.05, side=12, many=(60, 80), fan=1.1, reach=(0.32, 0.56), droop=0.05))[kind]
    stem = grow((0, 0, -0.56), (R.uniform(-.15, .15), 0, 1), 0.86, 9, P['droop'] * 0.3, 0.08); twig(h, stem, 0.011, 0.004, bark); arms = [stem]
    for k in range(P['side']):
        t = 0.06 + 0.92 * k / P['side']; i = min(len(stem) - 2, int(t * (len(stem) - 1))); at = stem[i].lerp(stem[i + 1], t * (len(stem) - 1) - i); side = 1 if k % 2 else -1; a = side * P['fan'] * R.uniform(0.55, 1.05) * (1.12 - 0.55 * t); long = R.uniform(*P['reach']) * (1.05 - 0.55 * t)
        arm = grow(at, (math.sin(a), R.uniform(-.45, .35), math.cos(a)), long, 7, P['droop'], 0.10); twig(h, arm, 0.006, 0.002, bark); arms.append(arm)
        for j in range(5):
            q = arm[1 + j]; b = a + R.choice((-1, 1)) * R.uniform(0.5, 1.0); sub = grow(q, (math.sin(b), R.uniform(-.5, .4), math.cos(b)), long * R.uniform(0.28, 0.5), 4, P['droop'], 0.12); twig(h, sub, 0.003, 0.0012, bark, 4); arms.append(sub)
    for arm in arms:
        n = R.randint(*P['many']); n = n if arm is stem or len(arm) > 5 else int(n * 0.7)
        for k in range(n):
            t = 0.12 + 0.88 * (k + R.random() * 0.6) / n; f = min(t, 0.999) * (len(arm) - 1); i = int(f); at = arm[i].lerp(arm[i + 1], f - i); d = (arm[i + 1] - arm[i]).normalized(); long = R.uniform(*P['long']) * (1.0 if kind != 'needle' else 1.0)
            face = Vector((R.gauss(0, .55), -1.0 + R.gauss(0, .35), 0.55 + R.gauss(0, .5))).normalized(); out = (d * (0.5 if kind != 'needle' else 0.9) + Vector((R.gauss(0, .75), R.gauss(0, .35), R.gauss(0, .6) - (0.15 if kind == 'airy' else 0)))).normalized()
            z = (face - out * face.dot(out)).normalized(); x = out.cross(z); M = Matrix((( x.x, out.x, z.x, at.x), (x.y, out.y, z.y, at.y), (x.z, out.z, z.z, at.z), (0, 0, 0, 1)))
            g = P['greens']; u = R.random(); tint = mix(g[0], g[1], u * 2) if u < 0.5 else mix(g[1], g[2], u * 2 - 1); tint = mix(tint, (tint[0] * 1.25, tint[1] * 1.02, tint[2] * 0.8), R.random() * 0.6)
            leaf(h, M, long, long * P['wide'], tint, fold=R.uniform(.15, .5), bend=R.uniform(.1, .9))
    return h
if 'leaves' in WHAT:
    for name, kind, seed in (('a', 'broad', 5), ('b', 'broad', 8), ('c', 'airy', 21), ('d', 'dense', 34)):
        R.seed(seed); s = clean(); m = stuff(); whole = Heap() # six twigs that grow from one place in all directions: a tuft of foliage without a stem of its own
        for k in range(7):
            one = spray(kind); big = R.uniform(.60, .76) if k < 6 else .62; M = Matrix.Rotation(2 * math.pi * (k + R.uniform(-.2, .2)) / 6, 4, 'Y') @ Matrix.Rotation(R.uniform(-.55, .25) if k < 6 else -1.2, 4, 'X') @ Matrix.Scale(big, 4) @ Matrix.Translation((0, 0, .50)); whole.add([tuple(M @ Vector(v)) for v in one.v], one.f, one.c)
        whole.object(m); camera(1024, 1024, 1.42, (0, -5, 0), (0, 0, 0), 'Y'); shoot(m, f'leaf-{name}', ('colour', 'normal', 'ao'))

# ---- tufts: grass from the side, its foot on the lower edge; 0.64 m wide, 0.32 m high
def blade(heap, at, long, wide, lean, way, root, tip, curl=1.0, segments=6):
    a = Vector((math.cos(way), math.sin(way), 0)); side = Vector((-math.sin(way), math.cos(way), 0)); twist = R.uniform(-.9, .9); vs, cs, fs = [], [], []; p = Vector(at); up = 0.0
    for i in range(segments + 1):
        t = i / segments; w = wide * (1 - t ** 2.2) * 0.5 + 0.0002; ang = lean * (0.25 + curl * t * t * 1.6); s2 = (side * math.cos(twist * t) + a * math.sin(twist * t)).normalized()
        c = mix(root, tip, t ** 0.8); vs += [tuple(p - s2 * w), tuple(p + s2 * w)]; cs += [c, c]
        if i < segments: p = p + (Vector((0, 0, 1)) * math.cos(ang) + a * math.sin(ang)) * long / segments; fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    heap.add(vs, fs, cs); return p
GREENS = [((0.020, 0.036, 0.008), (0.082, 0.150, 0.026)), ((0.024, 0.040, 0.009), (0.108, 0.176, 0.030)), ((0.030, 0.042, 0.010), (0.150, 0.190, 0.042)), ((0.050, 0.055, 0.018), (0.250, 0.235, 0.085))]
def pick(): u = R.random(); return GREENS[0 if u < .42 else 1 if u < .80 else 2 if u < .955 else 3]
if 'tufts' in WHAT:
    plans = dict(short=dict(n=230, long=(0.05, 0.115), spread=0.27, seeds=0, flowers=0), wild=dict(n=190, long=(0.09, 0.24), spread=0.25, seeds=10, flowers=0), daisy=dict(n=190, long=(0.06, 0.15), spread=0.27, seeds=2, flowers=9, petals=(0.80, 0.80, 0.76), eye=(0.75, 0.42, 0.02)), poppy=dict(n=190, long=(0.08, 0.20), spread=0.26, seeds=5, flowers=6, petals=(0.62, 0.030, 0.012), eye=(0.02, 0.02, 0.02)))
    for k, (name, p) in enumerate(plans.items()):
        R.seed(50 + k); s = clean(); m = stuff(); h = Heap()
        for _ in range(p['n']):
            x = R.gauss(0, p['spread'] * 0.52); x = max(-p['spread'], min(p['spread'], x)); long = R.uniform(*p['long']) * (1.05 - 0.55 * (abs(x) / p['spread']) ** 2); r, t = pick(); blade(h, (x, R.uniform(-.07, .07), -0.01), long, R.uniform(.0030, .0062), R.uniform(.1, .95), R.uniform(0, 6.28), r, t, R.uniform(.5, 1.4))
        for _ in range(p['seeds']):
            x = R.uniform(-.8, .8) * p['spread']; top = blade(h, (x, R.uniform(-.05, .05), 0), R.uniform(.2, .29), .0022, R.uniform(.05, .3), R.uniform(0, 6.28), (0.05, 0.06, 0.02), (0.24, 0.22, 0.09), .5, 8)
            for j in range(16): q = top - Vector((0, 0, 0.0035 * j)) + Vector((R.gauss(0, .003), R.gauss(0, .003), 0)); blade(h, q, R.uniform(.010, .018), .0032, R.uniform(.2, .6), R.uniform(0, 6.28), (0.22, 0.20, 0.09), (0.34, 0.30, 0.15), 1, 2)
        for _ in range(p['flowers']):
            x = R.uniform(-.85, .85) * p['spread']; top = blade(h, (x, R.uniform(-.08, .02), 0), R.uniform(.10, .22), .0026, R.uniform(.05, .35), R.uniform(0, 6.28), (0.03, 0.05, 0.012), (0.09, 0.15, 0.03), .6, 6); n = 15 if name == 'daisy' else 5; size = R.uniform(.011, .015) if name == 'daisy' else R.uniform(.020, .028); tilt = Euler((R.uniform(-1.3, -.3), R.uniform(-.4, .4), R.uniform(-.8, .8))).to_matrix().to_4x4()
            for j in range(n): M = Matrix.Translation(top) @ tilt @ Matrix.Rotation(2 * math.pi * j / n, 4, 'Z'); leaf(h, M, size, size * (0.42 if name == 'daisy' else 1.5), mix(p['petals'], tuple(c * .8 for c in p['petals']), R.random()), fold=.1 if name == 'daisy' else .5, bend=-.2 if name == 'daisy' else -1.1, shape=.62)
            for j in range(10): M = Matrix.Translation(top + Vector((0, 0, .001))) @ tilt @ Matrix.Rotation(2 * math.pi * j / 10, 4, 'Z'); leaf(h, M, size * .34, size * .3, p['eye'], bend=-.6)
        h.object(m, smooth=False); camera(1024, 512, 0.64, (0, -4, 0.158), (0, 0, 0.158), 'Y'); shoot(m, f'tuft-{name}', ('colour', 'ao'), 32)

# ---- turf: a square of mown grass from above that repeats without a seam (every blade also stands one square further on)
if 'turf' in WHAT:
    R.seed(9); s = clean(); m = stuff(); m.node_tree.nodes['ao'].inputs['Distance'].default_value = 0.05; h = Heap(); side = 1.5; many = 78000
    for k in range(many):
        x, y = R.uniform(0, side), R.uniform(0, side); r, t = pick(); long = R.uniform(.028, .075); lean, way, wide, curl, st = R.uniform(.3, 1.35), R.uniform(0, 6.28), R.uniform(.0030, .0056), R.uniform(.4, 1.3), R.getstate(); f = 0.8 + 0.4 * R.random(); t = tuple(c * f for c in t)
        for dx in (-side, 0, side):
            for dy in (-side, 0, side):
                if -.09 < x + dx < side + .09 and -.09 < y + dy < side + .09: R.setstate(st); R.random(); blade(h, (x + dx, y + dy, 0), long, wide, lean, way, mix(r, t, .3), t, curl, 3)
    n = len(h.v); h.add([(-1, -1, 0), (side + 1, -1, 0), (side + 1, side + 1, 0), (-1, side + 1, 0)], [(0, 1, 2, 3)], [(0.040, 0.062, 0.018)] * 4)
    h.object(m, smooth=False); camera(2048, 2048, side, (side / 2, side / 2, 3), (side / 2, side / 2, 0), 'Y'); shoot(m, 'turf', ('colour', 'ao', 'normal'), 16)
# ---- people for the stand, sixteen of them, seen from the front: 0.8 x 1.9 m each; everyday clothes, no writing
if 'people' in WHAT:
    from mathutils import noise
    R.seed(77); s = clean(); m = stuff(); m.node_tree.nodes['ao'].inputs['Distance'].default_value = 0.22; dark = lambda c, f: tuple(v * f for v in c)
    def rod(h, a, b, ra, rb, flat=1.0, sides=16): # a rounded rod, squeezed from front to back by flat
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); vs, fs = [], []; rows = [(a - d * ra * math.cos(q), ra * math.sin(q)) for q in (0.05, .4, .8, 1.2, 1.57)] + [(b + d * rb * math.sin(q), rb * math.cos(q)) for q in (0, .4, .8, 1.2, 1.52)]
        for p, r in rows:
            for k in range(sides): t = 2 * math.pi * k / sides; o = u * r * math.cos(t) + w * r * math.sin(t); vs.append((p.x + o.x, p.y + o.y * flat, p.z + o.z))
        for i in range(len(rows) - 1):
            for k in range(sides): fs.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
        fs += [tuple(range(sides))[::-1], tuple(range((len(rows) - 1) * sides, len(rows) * sides))]; h.add(vs, fs, [(1, 1, 1)] * len(vs))
    def grown(h, paint, voxel=0.011, soft=5, folds=0.0, seed=0): # the rods grow together into one skin, cloth folds, and every point gets its colour
        o = h.object(m, smooth=False); bpy.context.view_layer.objects.active = o; r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; q = o.modifiers.new('q', 'SMOOTH'); q.factor = .5; q.iterations = soft; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
        ns = [v.normal.copy() for v in me.vertices]; cs = []
        for v, n in zip(me.vertices, ns):
            c = v.co.copy()
            if folds: f = noise.noise(Vector((c.x * 9 + seed, c.y * 6, c.z * 15 + c.x * 7))) + .55 * noise.noise(Vector((c.x * 20 - seed, c.y * 10, c.z * 34 - c.x * 16))); f = abs(f) * -1.2 + .3; v.co = c + n * folds * f; k = 1 + .38 * f
            else: k = 1
            t = paint(c); cs += [t[0] * k, t[1] * k, t[2] * k, 1]
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', cs); me.materials.clear(); me.materials.append(m); me.shade_smooth(); o = bpy.data.objects.new('part', me); bpy.context.scene.collection.objects.link(o)
    NAVY, DENIM, WHITE, GREY, BLACK, OLIVE, BEIGE, WINE, SKY, RED, STRAW, FOREST, TEAL, CLAY = (.016, .028, .070), (.060, .105, .200), (.62, .62, .60), (.30, .31, .32), (.014, .014, .016), (.070, .078, .036), (.40, .32, .22), (.17, .016, .022), (.20, .35, .55), (.44, .034, .026), (.47, .29, .055), (.022, .085, .045), (.025, .18, .21), (.36, .13, .055)
    SKIN = [(.50, .29, .19), (.40, .22, .13), (.56, .35, .24), (.16, .078, .042), (.28, .145, .08), (.52, .32, .22)]; HAIR = [(.020, .013, .009), (.060, .032, .017), (.26, .165, .075), (.010, .009, .008), (.27, .26, .25), (.11, .045, .018)]; LEGS = [DENIM, NAVY, BLACK, (.24, .20, .145), DENIM, (.085, .09, .10)]
    # outer cloth, inner cloth, kind: 0 a T-shirt, 1 an open jacket, 2 a closed jacket with a collar, 3 stripes, 4 a waistcoat over a shirt; then the pose, long hair, hat, glasses
    WHO = [(NAVY, WHITE, 1, 0, 0, 0, 0), (WHITE, WHITE, 0, 1, 1, 0, 1), (RED, WHITE, 2, 2, 0, 1, 0), (SKY, SKY, 0, 3, 1, 0, 0), (OLIVE, GREY, 1, 0, 0, 1, 1), (STRAW, STRAW, 0, 1, 0, 0, 0), (GREY, BLACK, 2, 2, 1, 0, 0), (WHITE, NAVY, 3, 3, 0, 0, 1),
        (TEAL, WHITE, 1, 0, 1, 0, 0), (BEIGE, WHITE, 1, 1, 0, 0, 0), (WHITE, WHITE, 0, 2, 0, 1, 1), (WINE, GREY, 2, 3, 0, 0, 0), (DENIM, WHITE, 1, 0, 0, 0, 0), (FOREST, FOREST, 0, 1, 1, 0, 0), (NAVY, SKY, 4, 2, 0, 0, 1), (CLAY, WHITE, 2, 3, 1, 1, 0)]
    for k, (outer, inner, kind, pose, long, hat, glass) in enumerate(WHO):
        x, z = 0.8 * (k % 8) - 2.8, 1.9 * (k // 8); big = R.uniform(.90, 1.0) * (.96 if long else 1.0); wide = .90 if long else R.uniform(.97, 1.10); skin, hair, leg = SKIN[(k * 5 + 2) % 6], HAIR[(k * 7 + 1) % 6], LEGS[(k * 5 + 3) % 6]; sway = R.uniform(-.025, .025); turn = R.uniform(-.25, .25)
        P = lambda a, b, c: (x + (a * wide + sway * c) * big, b * big, z + c * big); own = lambda c: Vector(((c.x - x) / big / wide - sway * (c.z - z) / big, c.y / big, (c.z - z) / big))
        h = Heap() # shoes
        for q in (-1, 1): rod(h, P(q * .095, .02, .045), P(q * .125, -.15, .035), .045, .040)
        shoe = R.choice([WHITE, BLACK, (.20, .10, .05), WHITE]); grown(h, lambda c: WHITE if own(c).z < .022 else shoe)
        h = Heap(); bend = R.uniform(0, .04) # trousers
        for q in (-1, 1): rod(h, P(q * .098, .01, .075), P(q * .098, -.02 - bend * (q > 0), .49), .062, .066, 1.0); rod(h, P(q * .098, -.02 - bend * (q > 0), .49), P(q * .085, 0, .88), .068, .098, .95)
        rod(h, P(-.055, .01, .93), P(.055, .01, .93), .105, .105, .85); grown(h, lambda c: dark(leg, .72 if abs(abs(own(c).x) - .165) < .006 or abs(own(c).z - .085) < .008 else 1.0), folds=.009, seed=k)
        h = Heap(); arms = Heap(); short = kind in (0, 3) # the upper body: chest, waist, shoulders, sleeves; bare arms below short sleeves
        rod(h, P(-.05, .005, .945), P(.05, .005, .945), .125, .125, .98); rod(h, P(0, .01, 1.00), P(0, .01, 1.12), .160, .142, .76); rod(h, P(-.03, .005, 1.24), P(.03, .005, 1.24), .150, .150, .74); rod(h, P(-.135, .015, 1.385), P(.135, .015, 1.385), .066, .066, .95); rod(h, P(-.06, .015, 1.41), P(.06, .015, 1.41), .070, .070, .9)
        for q in (-1, 1):
            up = pose == 1 or (pose == 2 and q == 1); el = P(q * (.315 if up else .262), -.03 if up else .0, 1.50 if up else 1.115); hand = P(q * (.215 if up else (.045 if pose == 3 else .235)), -.09 if up else (-.24 if pose == 3 else -.09), 1.76 if up else (1.24 if pose == 3 else .885)); sh = P(q * .182, .015, 1.372); mid = tuple((Vector(sh) * .32 + Vector(el) * .68)); rod(h, sh, mid if short else el, .060, .055 if short else .050)
            if short: rod(arms, mid, el, .040, .036)
            else: rod(h, el, tuple(Vector(el).lerp(Vector(hand), .86)), .049, .040)
            rod(arms, el, hand, .036, .024); d = (Vector(hand) - Vector(el)).normalized(); rod(arms, hand, tuple(Vector(hand) + d * .055), .030, .034, .7); tip = Vector(hand) + d * .085
            for f in range(4): g = Vector(((f - 1.5) * .017 * q, 0, 0)); rod(arms, tuple(tip + g), tuple(tip + g * 1.3 + d * (.050 - .006 * abs(f - 1.4))), .0095, .0080, sides=6)
            rod(arms, tuple(Vector(hand) + d * .03 + Vector((-q * .024, 0, 0))), tuple(Vector(hand) + d * .07 + Vector((-q * .052, -.01, 0))), .0110, .0090, sides=6)
        if kind in (1, 2): rod(h, P(-.055, .02, 1.475), P(.055, .02, 1.475), .036, .036, 1.4) # a collar
        def cloth(c):
            q = own(c); front = q.y < .0; v = .012 + max(0, q.z - 1.12) * .22
            if kind == 1 and front and abs(q.x) < .040 + max(0, q.z - 1.05) * .14 and .94 < q.z: return dark(inner, .8 if abs(q.x) > .034 + max(0, q.z - 1.05) * .14 else 1)
            if kind == 2 and front and abs(q.x) < .005: return dark(outer, .35)
            if kind == 2 and q.z > 1.455 and abs(q.x) < .11: return dark(outer, .62)
            if kind == 3 and abs(q.x) < .32: return inner if (q.z * 24) % 1 < .42 else outer
            if kind == 4 and abs(q.x) > .150: return inner
            if kind == 4 and front and abs(q.x) < v * .9 and q.z > 1.12: return inner
            if q.z < .842: return dark(outer, .6)
            if kind == 0 and q.z > 1.440 and abs(q.x) < .095 and front: return dark(outer, .72)
            return outer
        grown(h, cloth, folds=.011, seed=30 + k); grown(arms, lambda c: skin, voxel=.0065, soft=3)
        H = lambda a, b, c: P((a * math.cos(turn) - b * math.sin(turn)) / wide, a * math.sin(turn) + b * math.cos(turn) - .012, c); f = Heap() # the head, turned a little: skull, jaw, nose, ears, neck
        rod(f, P(0, .02, 1.40), P(0, .012, 1.52), .056, .052); rod(f, H(0, .012, 1.635), H(0, .010, 1.665), .083, .086, 1.12); rod(f, H(0, -.030, 1.565), H(0, -.018, 1.62), .050, .068); rod(f, H(0, -.096, 1.612), H(0, -.086, 1.645), .0125, .008, sides=8)
        for q in (-1, 1): rod(f, H(q * .084, .012, 1.605), H(q * .087, .014, 1.635), .012, .015, sides=8)
        def face(c):
            q = Vector(((c.x - H(0, 0, 0)[0]) / big - sway * (c.z - z) / big * 0, c.y / big + .012, (c.z - z) / big)); u, d = q.x * math.cos(turn) + q.y * math.sin(turn), -q.x * math.sin(turn) + q.y * math.cos(turn)
            if d < -.045:
                for e in (-1, 1):
                    if ((u - e * .032) / .0145) ** 2 + ((q.z - 1.636) / .0075) ** 2 < 1: return (.02, .014, .012)
                    if abs(u - e * .033) < .019 and abs(q.z - 1.655 + abs(u - e * .033) * .12) < .0045: return dark(hair, 1.0)
                if (u / .024) ** 2 + ((q.z - 1.578) / .0060) ** 2 < 1: return (skin[0] * .62, skin[1] * .36, skin[2] * .36)
                if not long and k % 3 == 1 and q.z < 1.594 and abs(u) < .075: return mix(skin, hair, .55) # a short beard
            return mix(skin, (skin[0] * 1.02, skin[1] * .74, skin[2] * .70), max(0, 1 - ((abs(u) - .045) / .03) ** 2 - ((q.z - 1.600) / .03) ** 2) * .45 if d < 0 else 0)
        grown(f, face, voxel=.0048, soft=4)
        g = Heap(); rod(g, H(0, .030, 1.665), H(0, .022, 1.688), .091, .090, 1.10) # hair
        for q in (-1, 1): rod(g, H(q * .072, .035, 1.62), H(q * .066, .02, 1.70), .024, .040); rod(g, H(q * .02, -.040, 1.725), H(q * .062, -.020, 1.700), .026, .028)
        if long:
            for q in (-1, 1): rod(g, H(q * .080, .030, 1.44), H(q * .082, .020, 1.66), .026, .030); rod(g, H(q * .045, .070, 1.42), H(q * .04, .06, 1.62), .040, .055)
        grown(g, lambda c: dark(hair, .75 + .7 * abs(noise.noise(Vector((c.x * 90, c.y * 90, c.z * 12))))), voxel=.0055, soft=2, folds=.006, seed=60 + k)
        if hat:
            c_ = Heap(); rod(c_, H(0, .016, 1.700), H(0, .016, 1.722), .099, .094, 1.10); b = Heap(); rod(b, H(-.045, -.115, 1.700), H(.045, -.115, 1.700), .030, .030, 1.9); tone = [NAVY, WHITE, RED, STRAW][k % 4]
            for v in range(len(b.v)): b.v[v] = (b.v[v][0], b.v[v][1], (b.v[v][2] - H(0, 0, 1.700)[2]) * .22 + H(0, 0, 1.700)[2])
            grown(c_, lambda c: tone, voxel=.007, soft=2); grown(b, lambda c: dark(tone, .7), voxel=.005, soft=1)
        if glass:
            g = Heap()
            for q in (-1, 1): rod(g, H(q * .024, -.092, 1.638), H(q * .046, -.082, 1.638), .0165, .0165, .5, 10)
            rod(g, H(-.02, -.099, 1.646), H(.02, -.099, 1.646), .004, .004, 1, 6); grown(g, lambda c: (.012, .012, .014), voxel=.004, soft=1)
    camera(2048, 1216, 6.4, (0, -9, 1.9), (0, 0, 1.9), 'Y'); shoot(m, 'people', ('colour', 'ao', 'normal'), 32)
print('done')

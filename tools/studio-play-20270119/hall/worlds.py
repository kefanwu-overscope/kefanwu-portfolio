"""blender -b --factory-startup -P worlds.py -- <art folder> [names,...|-] [height] [samples]
The bright pictures on the five racing screens until the games have their own: one landscape generator (low sun, clear sky, green hills, trees), the project's own car, aircraft and jacket in it.
cone: autocross ground; lap: a circuit; send: the open road ahead, 80 degrees wide, horizon at the driver's eye; jet: rings between light gates; ride: desert road, a wall of snow is coming."""
import bpy, bmesh, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kit; from kit import *
from mathutils import Vector, Matrix, noise
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; WANT = a[1].split(',') if len(a) > 1 and a[1] != '-' else ['cone', 'lap', 'send', 'jet', 'ride']; H = int(a[2]) if len(a) > 2 else 900; SPP = int(a[3]) if len(a) > 3 else 96
ASPECT = dict(cone=1.875, lap=1.875, send=2.72, jet=1.137, ride=1.556)


@material('ground')
def ground(n, b, out, a=(.035, .085, .010), c=(.085, .170, .022), d=(.16, .17, .045), stripe=0., dry=.35):
    w = world(n); g = n.mix(n.noise(w, .06, 4, .6), a, c); g = n.mix(n.math('MULTIPLY', n.noise(w, .9, 6, .65), dry), g, d); g = n.mix(n.math('MULTIPLY', n.noise(w, 24, 4, .7), .45), g, tuple(.55 * q for q in a))
    if stripe: s = n.new('ShaderNodeSeparateXYZ'); n.set(s.inputs[0], w); q = n.math('GREATER_THAN', n.math('SINE', n.math('MULTIPLY', s.outputs[0], stripe)), 0.); g = n.mix(n.math('MULTIPLY', q, .35), g, c)
    n.set(b.inputs['Base Color'], g); b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .2; bump(n, b, n.noise(w, 14, 6, .75), .06, .8)


def bump(n, b, h, dist, strength):
    q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = strength; q.inputs['Distance'].default_value = dist; n.set(q.inputs['Height'], h); n.set(b.inputs['Normal'], q.outputs[0])


@material('tarmac')
def tarmac(n, b, out, col=(.060, .061, .066)):
    w = world(n); g = n.mix(n.noise(w, .5, 5, .6), tuple(.72 * q for q in col), tuple(1.25 * q for q in col)); n.set(b.inputs['Base Color'], n.mix(n.math('MULTIPLY', n.noise(w, 160, 2), .5), g, tuple(2.0 * q for q in col))); n.set(b.inputs['Roughness'], n.lerp(n.noise(w, 1.2, 4, .6), .42, .72)); bump(n, b, n.noise(w, 210, 3), .004, .5)


@material('leaves')
def leaves(n, b, out, a=(.020, .060, .008), c=(.075, .125, .016)):
    w = world(n); r = n.new('ShaderNodeObjectInfo').outputs['Random']; n.set(b.inputs['Base Color'], n.mix(r, n.mix(n.noise(w, 2.2, 4, .7), a, c), (.090, .110, .012))); b.inputs['Roughness'].default_value = .75; b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.2, .4, .05); bump(n, b, n.noise(w, 5, 5, .8), .25, 1.)


@material('snow')
def snow(n, b, out):
    w = world(n); n.set(b.inputs['Base Color'], n.mix(n.noise(w, .09, 5, .6), (.62, .70, .80), (.90, .93, .96))); b.inputs['Roughness'].default_value = .95; b.inputs['Subsurface Weight'].default_value = .35; b.inputs['Subsurface Radius'].default_value = (4, 5, 7); b.inputs['Subsurface Scale'].default_value = 1.


def clean(): bpy.ops.wm.read_factory_settings(use_empty=True); kit.MATS.clear(); kit.PLACED.clear()


def light(turn, up, power=1., haze=1.2, gain=.30):
    """clear sky, the sun low; turn: degrees to the right of straight ahead (+Y)"""
    sc = kit.setup((0, 0, 0), exposure=0., look='AgX - Medium High Contrast'); t = sc.world.node_tree; s = t.nodes.new('ShaderNodeTexSky'); s.sky_type = 'NISHITA'; s.sun_elevation = math.radians(up); s.sun_rotation = math.radians(turn); s.sun_size = math.radians(1.6); s.sun_intensity = .55 * power; s.air_density = 1.; s.dust_density = haze; s.ozone_density = 1.6
    t.links.new(s.outputs[0], t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value = gain; sc.cycles.sample_clamp_indirect = 4; return sc


def terrain(f, mat, x0=-260, x1=260, y0=-30, y1=520, step=2.5, name='land'):
    nx, ny = int((x1 - x0) / step), int((y1 - y0) / step); V = [(x0 + i * step, y0 + j * step, f(x0 + i * step, y0 + j * step)) for j in range(ny + 1) for i in range(nx + 1)]; F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def ribbon(cx, f, off, w, mat, y0=-20, y1=420, step=.8, lift=.02, pick=None):
    """a band that follows the road's middle line cx(y) at a sideways distance"""
    n = int((y1 - y0) / step); V, F = [], []
    for i in range(n + 1): y = y0 + i * step; d = (cx(y + .5) - cx(y - .5)); L = math.hypot(d, 1); nx, ny = 1 / L, -d / L; [V.append((cx(y) + nx * o, y + ny * o, f(cx(y), y) + lift)) for o in (off - w / 2, off + w / 2)]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n) if not pick or pick(i)]; me = bpy.data.meshes.new('r'); me.from_pydata(V, [], F); me.materials.append(mat); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); return o


def trees(spots, seed=1, size=(5, 11)):
    """six trees of our own, many times"""
    rnd = random.Random(seed); kinds = []
    for k in range(6):
        bm = bmesh.new(); tall = k % 2
        for c in range(9 if not tall else 7):
            r = rnd.uniform(.20, .34) * (1 if not tall else .8); at = Vector((rnd.uniform(-.24, .24), rnd.uniform(-.24, .24), rnd.uniform(.42, .84))) if not tall else Vector((rnd.uniform(-.08, .08), rnd.uniform(-.08, .08), .24 + c * .11)); r = r if not tall else .24 * (1.1 - c * .13); g = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
            for v in g['verts']: v.co = v.co * (1 + .42 * noise.fractal(v.co * 9 + Vector((c * 7, k * 5, 0)), 1., 2., 4)) + at
        heads = [v.co.copy() for v in bm.verts]      # the crown is closed by leaves: small faces all over the soft bodies
        for i in range(5200): c_ = heads[rnd.randrange(len(heads))] * rnd.uniform(.97, 1.035) + Vector([rnd.uniform(-.02, .02) for _ in 'xyz']); u, v_ = Vector([rnd.gauss(0, 1) for _ in 'xyz']).normalized(), Vector([rnd.gauss(0, 1) for _ in 'xyz']).normalized(); s_ = rnd.uniform(.008, .017); bm.faces.new([bm.verts.new(c_ + q_) for q_ in (u * s_, v_ * s_, -u * s_)])
        n0 = len(bm.faces); bmesh.ops.create_cone(bm, segments=8, radius1=.030, radius2=.018, depth=.5, matrix=Matrix.Translation((0, 0, .22))); bm.faces.ensure_lookup_table(); [setattr(q, 'material_index', 1) for q in bm.faces[n0:]]; me = bpy.data.meshes.new('tree'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(leaves()); me.materials.append(plain(col=(.05, .032, .020), rough=.9)); kinds.append(me)
    for x, y, z in spots: o = bpy.data.objects.new('tree', rnd.choice(kinds)); bpy.context.scene.collection.objects.link(o); s = rnd.uniform(*size); o.location = (x, y, z - .15); o.rotation_euler = (0, 0, rnd.uniform(0, 6.28)); o.scale = (s * rnd.uniform(.85, 1.2), s * rnd.uniform(.85, 1.2), s)


def tufts(spots, col=(.05, .11, .012), seed=2, size=(.10, .22)):
    rnd = random.Random(seed); kinds = []
    for k in range(4):
        V, F = [], []
        for i in range(46): t, r = rnd.uniform(0, 6.28), rnd.uniform(0, .5); x, y = r * math.cos(t), r * math.sin(t); h = rnd.uniform(.5, 1.); lx, ly = rnd.uniform(-.35, .35), rnd.uniform(-.35, .35); u = rnd.uniform(0, 3.14); dx, dy = .022 * math.cos(u), .022 * math.sin(u); n = len(V); V += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + lx, y + ly, h)]; F.append((n, n + 1, n + 2))
        me = bpy.data.meshes.new('tuft'); me.from_pydata(V, [], F); me.materials.append(plain(col=tuple(q * rnd.uniform(.8, 1.5) for q in col), rough=.8)); kinds.append(me)
    for x, y, z in spots: o = bpy.data.objects.new('tuft', rnd.choice(kinds)); bpy.context.scene.collection.objects.link(o); s = rnd.uniform(*size); o.location = (x, y, z); o.rotation_euler = (0, 0, rnd.uniform(0, 6.28)); o.scale = (s * 1.8, s * 1.8, s)


def cone(p, x, y, z=0., tip=(0, 0)):
    """an autocross cone, 46 cm, one white band"""
    q = Part('c'); o, w = plain(col=(.90, .115, .004), rough=.45, coat=.2), plain(col=(.80, .80, .78), rough=.5); R = lambda h: .125 - .104 * h / .44; q.box((.30, .30, .025), (0, 0, .0125), o, .012); q.lathe([(R(0), .02), (R(.17), .17)], (0, 0, .01), o, seg=28); q.lathe([(R(.17) + .001, .17), (R(.30) + .001, .30)], (0, 0, .01), w, seg=28); q.lathe([(R(.30), .30), (R(.44), .44), (R(.44) * .6, .452), (0, .454)], (0, 0, .01), o, seg=28); p.extend(q, Matrix.Translation((x, y, z)) @ Matrix.Rotation(tip[0], 4, 'X') @ Matrix.Rotation(tip[1], 4, 'Y'))


def carat(x, y, z, heading, name='cardriver'):
    o = exhibit(name); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(heading, 4, 'Z'); return o


def dust(x, y, z, n, size, col=(.75, .73, .70), dens=.5, seed=3):
    """tyre smoke or dust: soft bodies of thin fog"""
    rnd = random.Random(seed); m = bpy.data.materials.new('fog'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); v = t.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (*col, 1); g = t.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'; c = t.nodes.new('ShaderNodeTexCoord'); k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = dens; t.links.new(c.outputs['Object'], g.inputs[0]); t.links.new(g.outputs[1], k.inputs[0]); t.links.new(k.outputs[0], v.inputs['Density']); t.links.new(v.outputs[0], o.inputs['Volume'])
    for i in range(n): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(x + rnd.uniform(-.5, .5) * size, y - i * size * .55, z + size * .35 + i * size * .10)); q = bpy.context.object; q.scale = [size * (1 + i * .22)] * 3; q.data.materials.append(m)


def shoot(name, eye, to, fov_h, focus=None, exposure=0.):
    sc = bpy.context.scene; r = sc.render; asp = ASPECT[name]; c = kit.camera(eye, to, math.degrees(2 * math.atan(math.tan(math.radians(fov_h / 2)) / asp)), asp); c.data.clip_end = 3000
    if focus: c.data.dof.use_dof = True; c.data.dof.focus_distance = focus; c.data.dof.aperture_fstop = 5.6
    r.resolution_y, r.resolution_x, r.resolution_percentage = H, round(H * asp), 100; r.image_settings.file_format = 'PNG'; sc.view_settings.exposure = exposure; sc.cycles.samples = SPP; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; kit.compositor(.10, 1.3); pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; r.filepath = os.path.join(OUT, 'raw-%s.png' % name); bpy.ops.render.render(write_still=True); print('WORLD', name, flush=True)


HILL = lambda x, y, s=1., f=.006, seed=0.: s * noise.fractal(Vector((x * f + seed, y * f, .3)), 1., 2.1, 5)
def rolling(cx, keep=9., rise=.10, tall=17., seed=0.):
    def f(x, y): d = max(0, abs(x - cx(max(-20, min(420, y)))) - keep); k = min(1, d / 60) ** 1.4; far = max(0, y - 260) / 200; return k * (tall * (.45 + HILL(x, y, 1., .009, seed))) + d * rise * .25 + far * 10 - .0
    return f


def greens(f, cx, n, seed, near=13, x=(-150, 150), y=(10, 420)):
    rnd = random.Random(seed); out = []
    while len(out) < n:
        u, v = rnd.uniform(*x), rnd.uniform(*y)
        if abs(u - cx(v)) > near + 3 * rnd.random() and noise.noise(Vector((u * .03 + seed, v * .03, 0))) > -.12: out.append((u, v, f(u, v)))
    return out


def grass(f, cx, n, seed, lo, hi, y=(-6, 40)):
    rnd = random.Random(seed); return [(cx(v) + s * u, v, f(cx(v) + s * u, v)) for v, u, s in ((y[0] + (y[1] - y[0]) * rnd.random() ** 1.6, lo + (hi - lo) * rnd.random() ** 1.5, rnd.choice((-1, 1))) for _ in range(n))]


def cone_():
    clean(); light(128, 15, haze=.5); cx = lambda y: 0.; f = lambda x, y: max(0, abs(x) - 30) * .05 * (1 + HILL(x, y, 1., .02)) + max(0, y - 95) * .055 + (HILL(x, y, 9, .008, 4) + 4 if y > 120 else 0) * min(1, max(0, y - 120) / 60); terrain(f, ground()); p = Part('g'); p.box((58, 150, .04), (0, 46, .0), tarmac(col=(.070, .071, .075)), 0)
    white = plain(col=(.70, .70, .69), rough=.6); [p.box((.12, 150, .002), (s * 28, 46, .022), white, 0) for s in (-1, 1)]; rnd = random.Random(5)
    for i in range(7): y = 7.0 + i * 9.5; x = (-1.45 if i % 2 else 1.55); cone(p, x, y, .02); [cone(p, x + s * (3.4 + .3 * i), y + 1.5, .02) for s in (-1, 1) if (i + (s > 0)) % 2 or i > 3]
    [cone(p, -5.6 + .55 * math.sin(i), 4 + i * 4.2, .02) for i in range(14)]; [cone(p, 5.9 + .5 * math.cos(i), 5 + i * 4.6, .02) for i in range(13)]; cone(p, 2.35, 3.2, .10, (1.35, .5)); p.place(); trees(greens(f, cx, 330, 3, 36, y=(60, 330)) + greens(f, cx, 60, 9, 34, x=(-90, 90), y=(20, 90)), 3); tufts(grass(f, cx, 500, 4, 28.6, 36, (0, 60)), size=(.2, .4))
    carat(-.35, 1.4, .02, math.radians(-16)); dust(-1.05, .2, -.05, 3, .30, dens=.55, seed=7); shoot('cone', (-.15, -4.4, 1.62), (.15, 5.5, .62), 58, 6.4, .25)


def lap_():
    clean(); light(-122, 16, haze=.5); cx = lambda y: 0 if y < 18 else -.0042 * (y - 18) ** 2 if y < 110 else -.0042 * 92 ** 2 - .7728 * (y - 110); f = rolling(cx, 11, .08, 15, 2.); terrain(f, ground(stripe=.9), step=2.); ribbon(cx, f, 0, 9.6, tarmac(), lift=.06); red, wh = plain(col=(.62, .010, .012), rough=.5), plain(col=(.72, .72, .70), rough=.5)
    for s in (-1, 1): ribbon(cx, f, s * 5.25, .9, red, lift=.085, pick=lambda i: (i // 2) % 2 == 0); ribbon(cx, f, s * 5.25, .9, wh, lift=.085, pick=lambda i: (i // 2) % 2 == 1); ribbon(cx, f, s * 4.62, .14, wh, lift=.066); ribbon(cx, f, s * 7.6, 3.4, ground(a=(.03, .10, .012), c=(.06, .16, .02), stripe=0.), lift=.05)
    p = Part('b'); al = plain(col=(.55, .56, .58), rough=.35, metal=.8)      # rail outside the bend, three boards before the corner
    for i in range(46): y = 34 + i * 3.; x = cx(y) + 12.5; z = f(cx(y), y); d = -math.atan(cx(y + .5) - cx(y - .5)); p.box((.06, 3.3, .30), (x, y, z + .62), al, .01, (0, 0, d)); p.box((.10, .10, .80), (x + .08, y, z + .35), al, .01)
    for i, y in enumerate((26, 36, 46)): z = f(7.4, y); p.box((.95, .06, .62), (7.6, y, z + 1.05), wh, .01); [p.box((.12, .064, .66), (7.6 - .28 + k * .26, y, z + 1.05), red, 0, (0, .42, 0)) for k in range(3 - i)]; [p.box((.06, .06, .8), (7.6 + s * .35, y + .05, z + .4), al, .01) for s in (-1, 1)]
    p.place(); trees(greens(f, cx, 480, 8, 19), 8); tufts(grass(f, cx, 1500, 3, 6.0, 12, (-4, 45)), size=(.10, .20)); carat(.55, 1.6, .06, math.radians(2.5)); shoot('lap', (.75, -4.5, 1.70), (.05, 8, .72), 58, 6.4, .1)
    # the front discs glow while it brakes: a small light in each front wheel


def send_():
    clean(); light(17, 9.5, .7, .7, .42); cx = lambda y: 3.2 * math.sin(y * .021) * min(1, y / 60) ** 2 + .00055 * max(0, y - 60) ** 2; f = rolling(cx, 8, .06, 24, 6.); terrain(f, ground(dry=.5), -320, 320, -20, 620, 2.5); ribbon(cx, f, 0, 8.4, tarmac(), lift=.06, y1=430); wh = plain(col=(.72, .72, .70), rough=.5); [ribbon(cx, f, s * 3.9, .14, wh, lift=.068, y1=430) for s in (-1, 1)]; ribbon(cx, f, 0, .14, wh, lift=.068, y1=430, pick=lambda i: i % 9 < 4)
    trees(greens(f, cx, 560, 21, 22, (-190, 190), (30, 430)), 21, (5, 11)); tufts(grass(f, cx, 3800, 5, 4.4, 15, (0, 46)), size=(.12, .30)); p = Part('b'); al = plain(col=(.55, .56, .58), rough=.35, metal=.8)
    for i in range(60): y = 5 + i * 3.; s = 1; x = cx(y) + 5.6; z = f(cx(y), y); d = -math.atan(cx(y + .5) - cx(y - .5)); p.box((.05, 3.2, .28), (x, y, z + .62), al, .01, (0, 0, d)); p.box((.09, .09, .80), (x + .07, y, z + .35), al, .01)
    p.place(); shoot('send', (0, 0, 1.0), (0, 10, 1.0 + 10 * math.tan(math.radians(0))), 88, None, .15)


def jet_():
    clean(); light(-118, 17, haze=.5); cx = lambda y: -12 + 10 * math.sin(y * .013); f = lambda x, y: 26 * (.5 + HILL(x, y, 1., .007, 11)) + max(0, y - 300) * .10 + min(1, abs(x - cx(y)) / 70) * 14 - 30; terrain(f, ground(), -400, 400, -40, 900, 4.); q = plain(col=(.05, .16, .20), rough=.06, coat=1); bpy.ops.mesh.primitive_plane_add(size=1600, location=(0, 400, -23.0)); bpy.context.object.data.materials.append(q)
    rnd = random.Random(4); spots = []
    while len(spots) < 1100:
        u, v = rnd.uniform(-260, 260), rnd.uniform(30, 560); z = f(u, v)
        if z > -21.5 and (v > 75 or abs(u - 1.6) > 26) and noise.noise(Vector((u * .02, v * .02, 5))) > -.1: spots.append((u, v, z))
    trees(spots, 5, (6, 13)); p = Part('gate'); cy, rd, wh = (0, .52, 1), (1, .10, .0), plain(col=(.75, .76, .78), rough=.3, coat=.5)
    def em(c, k): return glow(col=c, power=k, body=.5)
    def ring(at, R, turn, c):
        w = Part('r'); w.pipe([(R * math.cos(t), 0, R * math.sin(t)) for t in [i * math.pi / 40 for i in range(80)]], R * .062, plain(col=tuple(.9 * q for q in c), rough=.3, coat=.6), closed=True, seg=16); w.pipe([(R * .955 * math.cos(t), -R * .035, R * .955 * math.sin(t)) for t in [i * math.pi / 40 for i in range(80)]], R * .026, em(c, 2.2), closed=True, seg=10); p.extend(w, Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z'))
    ring((2.2, 17, 4.1), 3.0, -.10, rd)
    for s in (-1, 1): x = 2.2 + s * 5.2; b = f(x, 17); p.cyl(.20, 9.6 - b, (x, 17, b), wh, seg=24); [p.cyl(.23, .5, (x, 17, 9 - 1.4 * i - .8), em(cy, 1.6), seg=24) for i in range(7)]
    ring((-9, 62, 6.5), 4.6, .25, (1, .45, 0)); ring((-26, 118, 11), 6, .5, cy); p.place()
    o = exhibit('javelin'); k = 4.0; o.matrix_world = Matrix.Translation((-.10, 2.75, 1.98)) @ Matrix.Rotation(math.radians(-7), 4, 'Z') @ Matrix.Rotation(math.radians(9), 4, 'X') @ Matrix.Rotation(math.radians(34), 4, 'Y') @ Matrix.Rotation(math.radians(-90), 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((0, 0, -.126)); shoot('jet', (-.55, -1.1, 2.72), (.75, 11, 2.75), 58, 3.8, .15)


def ride_():
    clean(); light(122, 14, 1.1, .5); cx = lambda y: 0.; dune = lambda x, y: min(1, max(0, abs(x) - 7) / 30) * (2.2 + HILL(x, y, 5, .03, 3)); terrain(dune, ground(a=(.33, .155, .055), c=(.50, .26, .10), d=(.62, .38, .18), dry=.5), -260, 260, -20, 400, 2.); ribbon(cx, dune, 0, 8.0, tarmac(col=(.062, .058, .056)), lift=.04, y1=300); wh = plain(col=(.70, .68, .62), rough=.5); ye = plain(col=(.75, .45, .02), rough=.5); [ribbon(cx, dune, s * 3.7, .13, wh, lift=.047, y1=300) for s in (-1, 1)]; ribbon(cx, dune, 0, .15, ye, lift=.047, y1=300, pick=lambda i: i % 9 < 4)
    for s, x, y, w, h in ((1, -120, 230, 60, 34), (2, 128, 250, 70, 30), (3, -62, 300, 34, 44), (4, 70, 330, 40, 26)):      # table mountains
        bm = bmesh.new(); rows = [[bm.verts.new(Vector((w * r * (1 + .22 * noise.noise(Vector((math.cos(t) * 1.6 + s * 5, math.sin(t) * 1.6, v)))) * math.cos(t), w * r * .8 * (1 + .22 * noise.noise(Vector((math.cos(t) * 1.6 + s * 5, math.sin(t) * 1.6, v)))) * math.sin(t), h * v))) for t in [i * math.pi / 48 for i in range(96)]] for v, r in ((-.1, 1.5), (.25, 1.12), (.45, .92), (.50, .78), (.95, .70), (1.0, .66), (1.01, .0001))]
        [bm.faces.new([a_[j], a_[(j + 1) % 96], b_[(j + 1) % 96], b_[j]]) for a_, b_ in zip(rows, rows[1:]) for j in range(96)]; me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.materials.append(ground(a=(.24, .080, .030), c=(.40, .16, .060), d=(.48, .24, .10), dry=.4)); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); o.location = (x, y, 0)
    tufts([(x, y, dune(x, y)) for x, y, z in grass(dune, cx, 260, 6, 4.8, 30, (0, 90))], col=(.13, .12, .035), size=(.25, .5))
    # the wall of snow: one deep bank of cloud whose edge is cut by noise, thicker towards the ground, with flakes in the air before it
    rnd = random.Random(12); m = bpy.data.materials.new('front'); m.use_nodes = True; q = m.node_tree; q.nodes.clear(); o = q.nodes.new('ShaderNodeOutputMaterial'); v = q.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (.90, .94, 1, 1); v.inputs['Anisotropy'].default_value = .25; n_ = kit.N(q); w = n_.new('ShaderNodeNewGeometry').outputs['Position']; s = n_.new('ShaderNodeSeparateXYZ'); n_.set(s.inputs[0], w); X, Y, Z = s.outputs
    big, small = n_.noise(w, .030, 3, .5), n_.noise(w, .115, 6, .62); M_ = lambda op, a_, b_: n_.math(op, a_, b_); top = M_('ADD', -3., M_('MULTIPLY', big, 44.)); near = M_('ADD', 146., M_('MULTIPLY', big, -52.)); puff = M_('MULTIPLY', M_('SUBTRACT', small, .5), 44.)
    up = M_('ADD', M_('SUBTRACT', top, Z), puff); inn = M_('ADD', M_('SUBTRACT', Y, near), M_('ADD', puff, M_('MULTIPLY', Z, -.16))); d = M_('MINIMUM', 1., M_('MAXIMUM', 0., M_('MULTIPLY', M_('MINIMUM', up, inn), .9))); n_.set(v.inputs['Density'], M_('MULTIPLY', d, 1.1)); q.links.new(v.outputs[0], o.inputs['Volume']); bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 150, 22)); bx = bpy.context.object; bx.scale = (330, 80, 56); bx.data.materials.append(m); c_ = bpy.context.scene.cycles; c_.volume_bounces = 5; c_.volume_step_rate = 2.; c_.volume_max_steps = 256; dust(0, 92, -6, 1, 34, (.92, .95, 1), .020, 4)
    p = Part('flakes'); wm = plain(col=(.92, .95, 1), rough=.8); fl = bmesh.new()
    for i in range(900): y = rnd.uniform(4, 90); x = rnd.uniform(-.75, .75) * (y + 6); bmesh.ops.create_icosphere(fl, subdivisions=1, radius=rnd.uniform(.010, .026) * (1 + y * .03), matrix=Matrix.Translation((x, y, rnd.uniform(.2, .62 * y + 2))) @ Matrix.Diagonal((1.7, 1, .8, 1)))
    m = bpy.data.meshes.new('fl'); fl.to_mesh(m); fl.free(); p._add(m, wm, Matrix()); p.place(); terrain(lambda x, y: dune(x, y) + .10 + .35 * min(1, max(0, y - 76 - 9 * noise.noise(Vector((x * .06, y * .06, 0)))) / 14) - .13 * (y < 80 + 10 * noise.noise(Vector((x * .06, y * .06, 0)))), snow(), -200, 200, 62, 150, 2., 'drift')
    # the rider: the project's own jacket and cooling backpack, life size
    R = Matrix.Rotation(math.radians(-5), 4, 'Y'); T = Matrix.Translation((.10, 0, .04)) @ R; o = exhibit('bikeroad'); o.matrix_world = T; j = exhibit('jacket'); j.matrix_world = T @ Matrix.Translation((0, -.24, .82)) @ Matrix.Rotation(math.radians(-9), 4, 'X') @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(1.0, 4) @ Matrix.Translation((0, .02, 0)); shoot('ride', (.46, -3.75, 2.05), (.13, 3.2, 1.62), 56, 3.7, -.12)


for n in WANT: globals()[{'cone': 'cone_', 'lap': 'lap_', 'send': 'send_', 'jet': 'jet_', 'ride': 'ride_'}[n]]()

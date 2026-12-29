# The soft pieces added on 2026-12-28 (label 20270118) round the shells cloth.py made: the hood lying behind the collar, the bag's lid and its front
# pocket. Each starts as a plain sheet laid out from numbers after the photographs (proportions by eye), its seam held, and Blender's cloth solver
# lets it settle on what is under it. No photograph, pattern or bought model goes in. Run with Blender 4.5:
#   blender -b --factory-startup -P tools/jacket-whole-20270113/cloth-soft.py -- <out dir> [hood] [lid] [pocket] [--preview]
# Reads cloth/jacket.json.gz and cloth/bag.json.gz (and the lid it has just made, under the hood). Millimetres in the module's CAD axes in the files;
# here metres, x right, y = -Z (towards the wearer), z = Y.
import bpy, bmesh, sys, os, json, math, gzip
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[0]; WHAT = [a for a in args[1:] if not a.startswith('--')] or ['lid', 'pocket', 'hood']; os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__)); scene = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def stored(name):
    own = os.path.join(OUT, f'{name}.json')
    d = json.load(open(own)) if os.path.exists(own) else json.loads(gzip.open(os.path.join(HERE, 'cloth', f'{name}.json.gz')).read())
    p = np.array(d['position']).reshape(-1, 3) / 1000; return [Vector((x, -z, y)) for x, y, z in p], np.array(d['index']).reshape(-1, 3).tolist()
def mesh_of(name, V, F):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V], [], F); m.update(); o = bpy.data.objects.new(name, m); scene.collection.objects.link(o); return o
def solid(o, gap, friction=8): o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.cloth_friction = friction; return o
def tube(name, a, b, r, n=32):
    a, b = Vector(a), Vector(b); w = (b - a).normalized(); u = w.orthogonal().normalized(); v = w.cross(u)
    V = [p + (u * math.cos(t) + v * math.sin(t)) * r for p in (a, b) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    return mesh_of(name, V, [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)] + [list(range(n))[::-1], list(range(n, 2 * n))])
# A sheet of rows x columns settles: `pins` are held where they are; it grows by `more` (what makes its folds) and is blown out a little by `air`.
def settle(name, V, F, pins, more, air, frames=70, stiff=.12, mass=.16, smooth=1, weight=1):
    o = mesh_of(name, V, F); vg = o.vertex_groups.new(name='pin'); vg.add(pins, 1, 'REPLACE')
    c = o.modifiers.new('cloth', 'CLOTH'); S = c.settings
    S.quality = 12; S.mass = mass; S.tension_stiffness = S.compression_stiffness = 18; S.shear_stiffness = 5; S.bending_stiffness = stiff; S.air_damping = 2; S.tension_damping = S.compression_damping = 8; S.bending_damping = .6
    S.vertex_group_mass = 'pin'; S.shrink_min = -more; S.use_pressure = air != 0; S.uniform_pressure_force = air; S.effector_weights.gravity = weight
    C = c.collision_settings; C.collision_quality = 4; C.distance_min = .002; C.use_self_collision = True; C.self_distance_min = .002
    c.point_cache.frame_end = frames; scene.frame_end = frames
    for f in range(1, frames + 1): scene.frame_set(f)
    done = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); n = bpy.data.objects.new(name, done); scene.collection.objects.link(n)
    free = n.vertex_groups.new(name='free'); held = set(pins); free.add([i for i in range(len(done.vertices)) if i not in held], 1, 'REPLACE'); s = n.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth; s.vertex_group = 'free'
    bpy.context.view_layer.objects.active = n; bpy.ops.object.modifier_apply(modifier='s'); return n
def write(name, o, lines=None):
    m = o.data; m.calc_loop_triangles(); V = [v.co.copy() for v in m.vertices]; T = [list(t.vertices) for t in m.loop_triangles]
    cad = lambda v: [round(v.x * 1000, 1), round(v.z * 1000, 1), round(-v.y * 1000, 1)]
    json.dump(dict(position=[c for v in V for c in cad(v)], index=[i for t in T for i in t], lines={k: [cad(V[i]) for i in ids] for k, ids in (lines or {}).items()}), open(os.path.join(OUT, f'{name}.json'), 'w')); print(name, len(V), len(T))
SM = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0., min(1., (v - a) / (b - a))))
sup = lambda t, a, b, p: (a * math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)), b * math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)))
made = []
# A sheet with a square grid, laid over a round-cornered outline: no middle where its lines meet. edge(q): the outline at q of its way round, from the
# middle of its bottom side; at(x, y, s, point of the edge): a place, s from 0 in the middle to 1 on the edge.
def sheet(m, edge, at):
    key, V, F = {}, [], []
    for i in range(-m, m + 1):
        for j in range(-m, m + 1):
            s = max(abs(i), abs(j)); u, w = (i / s, j / s) if s else (0, 0)
            q = (u + 1) / 8 if w == -1 else (2 + w + 1) / 8 if u == 1 else (4 + 1 - u) / 8 if w == 1 else (6 + 1 - w) / 8
            key[i, j] = len(V); V.append(at(s / m, edge((q - .125) % 1)))
    for i in range(-m, m):
        for j in range(-m, m): F.append([key[i, j], key[i + 1, j], key[i + 1, j + 1], key[i, j + 1]])
    def ring(s): return [key[i, -s] for i in range(-s, s)] + [key[s, j] for j in range(-s, s)] + [key[i, s] for i in range(s, -s, -1)] + [key[-s, j] for j in range(s, -s, -1)]
    return V, F, ring
def evenly(line):                             # a closed line of points -> the point at a share of its length
    run = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(line, line[1:])])]); return lambda q: tuple(np.interp(q * run[-1], run, [p[k] for p in line]) for k in range(len(line[0])))

sackV, sackT = stored('bag'); sack = mesh_of('sack', sackV, sackT); CX, CD = 6.5, 79.0         # the sack's middle: x, and how far off the board
if 'lid' in WHAT:
    solid(sack, .003); pipe = solid(tube('pipe', (-.175, -.078, .231), (.215, -.078, .231), .062), .002)
    def rim(t):                               # its edge: over the two openings at the sides, down to the front; round at the back's corners
        x, d = sup(t, 163, 113, 4.6 if math.sin(t) > 0 else 2.9); u = d / 113; front = SM(.50, .99, u)
        return x + CX, d + CD, 294 - 12 * SM(.4, 1, -u) - front * (108 - 30 * abs(x / 163) ** 2.4)
    edge = evenly([rim(t) for t in np.linspace(math.radians(-90), math.radians(270), 4001)])
    dome = lambda x, d: 340 - 26 * abs((x - CX) / 163) ** 3 - 58 * max(0, (d - CD) / 113) ** 2.2 - 16 * max(0, -(d - CD) / 113) ** 3
    def at(s, e):
        x, d, y = e; f = min(1, s / .80) ** .95; inner = .985 + .015 * SM(.8, 1, s); px, pd = CX + (x - CX) * f * inner, CD + (d - CD) * f * inner; top = dome(px, pd); k = max(0, (s - .80) / .20)
        return Vector((px, -pd, top + (y - top) * k ** 1.25 if k else top)) / 1000
    M = 34; V, F, ring = sheet(M, edge, at); F = [f[::-1] for f in F]; last = ring(M); lid = settle('lid', V, F, last, .045, .35, frames=60, stiff=.14, smooth=10); write('lid', lid, {'edge': last}); made.append(lid)
if 'pocket' in WHAT:
    tree = BVHTree.FromPolygons(sackV, sackT); solid(sack, .003)
    W, LOW, HIGH = 128, -156, 148; on = lambda x, y: tree.ray_cast(Vector((x / 1000, -.4, y / 1000)), Vector((0, 1, 0)))[0]
    cy = (LOW + HIGH) / 2
    def outline(t):
        x, y = sup(t, W, (HIGH - LOW) / 2, 4.4 if math.sin(t) < 0 else 3.2); return x + CX, y + cy + (10 * (1 - (x / W) ** 2) if y > 0 else 0)
    edge = evenly([outline(t) for t in np.linspace(math.radians(-90), math.radians(270), 4001)])
    def at(s, e):
        f = min(1, s / .80); x, y = CX + (e[0] - CX) * f, cy + (e[1] - cy) * f; p = on(x, y); d = -p.y * 1000 if p else 180
        out = 40 * (1 - max(0, (s - .72) / .28) ** 2.6) * (1.10 - .30 * (y - LOW) / (HIGH - LOW)); return Vector((x, -(d + 1.5 + out), y)) / 1000
    M = 30; V, F, ring = sheet(M, edge, at); last = ring(M)
    pocket = settle('pocket', V, F, last, .004, .8, frames=50, stiff=.35, smooth=16, weight=.3); write('pocket', pocket, {'edge': last, 'zip': ring(round(M * .82))}); made.append(pocket)
if 'hood' in WHAT:
    bodyV, bodyT = stored('jacket'); body = solid(mesh_of('body', bodyV, bodyT), .003); lidV, lidT = stored('lid'); solid(mesh_of('under', lidV, lidT), .004)
    n, R, FAR = 104, 34, 128; V, F = [], []; tree = BVHTree.FromPolygons(bodyV, bodyT); mid = lambda z: Vector((0, .168 + .012 * SM(.30, .40, z), z))
    def off(a, z):                            # the collar's own radius that way at that height
        w = Vector((math.sin(a), -math.cos(a), 0)); hit = tree.ray_cast(mid(z) + w * .20, -w)[0]; return (hit - mid(z)).length if hit else .088
    def spline(P, u):
        s = u * (len(P) - 1); i = min(len(P) - 2, int(s)); t = s - i; a, b, c, d = (P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)])
        return tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(2))
    for j in range(n):
        a = math.radians(-FAR + 2 * FAR * j / (n - 1)); k = max(0, math.cos(a * 90 / FAR)) ** 1.5; B = .010 + .102 * k; H = .034 + .052 * k; seam = .336 + .034 * (1 - k); r = off(a, seam) + .003; top = max(off(a, z) for z in (seam, .37, .398)) + .004
        P = [(r, seam), (r + .45 * B, seam - .010 * k), (r + .92 * B, seam + .22 * H), (r + B, seam + .62 * H), (r + .72 * B, seam + 1.05 * H), (max(top, r + .36 * B), seam + 1.06 * H), (max(top, r + .20 * B), seam + .72 * H), (max(top, r + .22 * B), seam + .42 * H)]
        for i in range(R + 1): q = spline(P, i / R); V.append(mid(q[1]) + Vector((math.sin(a), -math.cos(a), 0)) * q[0])
    for j in range(n - 1):
        for i in range(R): p = j * (R + 1) + i; F.append([p, p + R + 1, p + R + 2, p + 1])
    pins = [j * (R + 1) for j in range(n)] + [j * (R + 1) + i for j in (0, 1, n - 2, n - 1) for i in range(R + 1)]
    hood = settle('hood', V, F, sorted(set(pins)), .05, 0, frames=30, stiff=.12, mass=.05, weight=.62, smooth=9); write('hood', hood, {'seam': [j * (R + 1) for j in range(n)], 'edge': [j * (R + 1) + R for j in range(n)]}); made.append(hood)

if '--preview' in args:
    if 'hood' not in WHAT: V, T = stored('jacket'); made.append(mesh_of('b', V, T))
    made.append(sack)
    for name in ('lid', 'pocket'):
        if name not in WHAT and os.path.exists(os.path.join(OUT, f'{name}.json')): made.append(mesh_of(name, *stored(name)))
    for o in list(scene.objects):
        if o not in made and o.name not in ('body',): o.hide_render = True
    bpy.ops.object.light_add(type='SUN', rotation=(.9, 0, -.6)); bpy.context.object.data.energy = 2.4
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35; scene.world = w
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.5, .53, .56, 1); mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6
    for o in scene.objects:
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(mat); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .85
    scene.render.engine = 'BLENDER_EEVEE_NEXT'; scene.render.resolution_x = scene.render.resolution_y = 700; scene.view_settings.view_transform = 'Standard'
    for name, az, el in (('back', -5, .2), ('side', -75, .25), ('quarter', 40, .4), ('front', 200, .3)):
        d = Vector((math.sin(math.radians(az)), -math.cos(math.radians(az)), el)).normalized(); cam.location = Vector((0, .05, .05)) + d * 3; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = os.path.join(OUT, f'soft-{name}.png'); bpy.ops.render.render(write_still=True)

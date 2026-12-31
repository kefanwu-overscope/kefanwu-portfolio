# Small modelling tools for the ride's Blender scripts: everything is built from numbers, one object a part.
# X right, Y forward, Z up; metres. A part's material names what it is made of (ride-stuff.js), its custom property 'bone' what it moves with.
import bpy, bmesh, math, json, os, re, sys
import numpy as np
from mathutils import Vector as V, Matrix, Euler
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
WORK = os.environ.get('RIDE_WORK', '../tmp/ride/work')
text = open(os.path.join(ROOT, 'play/20270204/ride-stuff.js'), encoding='utf8').read()
STUFF = json.loads(re.search(r'/\*json\*/(.*?)/\*end\*/', text, re.S).group(1)); NAMES = list(STUFF)

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    s = STUFF[name]; m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*s['c'], 1); b.inputs['Roughness'].default_value = s['r']; b.inputs['Metallic'].default_value = s.get('m', 0); b.inputs['Coat Weight'].default_value = s.get('k', 0)
    m.diffuse_color = (*[min(1, c) ** .4545 for c in s['c']], 1); return m
def link(o): bpy.context.scene.collection.objects.link(o); return o
def obj(name, stuff, verts, faces, bone='body', smooth=35, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.validate(); o = link(bpy.data.objects.new(name, me)); return done(o, stuff, bone, smooth, uv)
def done(o, stuff, bone='body', smooth=35, uv=None):
    me = o.data
    if stuff: me.materials.clear(); me.materials.append(material(stuff))
    o['bone'] = bone; o['smooth'] = smooth; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(smooth))
    if uv is not None: layer = me.uv_layers.new(name='uv'); layer.data.foreach_set('uv', np.asarray(uv, dtype=np.float32).ravel())
    me.update(); return o
def from_bm(name, stuff, bm, bone='body', smooth=35):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return done(link(bpy.data.objects.new(name, me)), stuff, bone, smooth)
def modify(o, kind, **settings):
    m = o.modifiers.new('m', kind)
    for k, v in settings.items(): setattr(m, k, v)
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def move(o, matrix): o.data.transform(matrix); o.data.update(); return o
def copy(o, name=None): c = o.copy(); c.data = o.data.copy(); c.name = name or o.name; return link(c)
def mirror(o, name=None, bone=None):
    c = copy(o, name or o.name + ' (left)'); c.data.transform(Matrix.Scale(-1, 4, V((1, 0, 0)))); c.data.flip_normals(); c.data.update()
    b = bone or o['bone']; c['bone'] = b if bone else (b[:-1] + 'L' if b.endswith('R') else b); return c
def join(objs, name=None):
    objs = [o for o in objs if o]
    with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_editable_objects=objs, selected_objects=objs): bpy.ops.object.join()
    if name: objs[0].name = name
    return objs[0]
def recalc(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o

# ---- curves
def spline(points, n, closed=False, tension=.5):                  # through all points, evenly in length; points may have any number of columns
    P = np.asarray([tuple(p) for p in points], float); m = len(P); out = []
    if m == 2: dense = P[0] + (P[1] - P[0]) * np.linspace(0, 1, 40)[:, None]
    else:
        last = m if closed else m - 1
        for i in range(last):
            p1, p2 = P[i], P[(i + 1) % m]; p0 = P[(i - 1) % m] if closed or i > 0 else 2 * p1 - p2; p3 = P[(i + 2) % m] if closed or i + 2 < m else 2 * p2 - p1
            t = np.linspace(0, 1, 24, endpoint=False)[:, None]; m1, m2 = (p2 - p0) * tension, (p3 - p1) * tension
            out.append((2 * t ** 3 - 3 * t ** 2 + 1) * p1 + (t ** 3 - 2 * t ** 2 + t) * m1 + (-2 * t ** 3 + 3 * t ** 2) * p2 + (t ** 3 - t ** 2) * m2)
        dense = np.vstack(out + ([P[:1]] if closed else [P[-1:]]))
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(dense[:, :3], axis=0), axis=1))]; at = np.linspace(0, d[-1], n + 1 if closed else n)
    r = np.stack([np.interp(at, d, dense[:, c]) for c in range(P.shape[1])], 1); return r[:-1] if closed else r
def frames(path, up=(0, 0, 1)):                                    # a frame carried along a path without twist
    P = np.asarray(path, float)[:, :3]; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.asarray(up, float); out = []
    for t in T: u = u - t * u.dot(t); l = np.linalg.norm(u); u = u / l if l > 1e-6 else np.cross(t, [1, 0, 0]); out.append((t, u, np.cross(t, u)))
    return P, out

# ---- shapes
def grid(name, stuff, rows, closed=False, caps=False, bone='body', smooth=35, uv=None, flip=False):  # rows: rings of points
    A = np.asarray(rows, float); m, n = A.shape[:2]; verts = A.reshape(-1, 3); faces = []; loops = []
    for i in range(m - 1):
        for k in range(n if closed else n - 1):
            q = (i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k); w = [(i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k)]
            if flip: q = q[::-1]; w = w[::-1]
            faces.append(q); loops += [uv(*c) for c in w] if uv else []
    if caps:
        a, b = list(range(n)), [(m - 1) * n + k for k in range(n)]; a, b = (a, b[::-1]) if flip else (a[::-1], b); faces += [a, b]
        if uv: loops += [(0, 0)] * (2 * n)
    return obj(name, stuff, verts, faces, bone, smooth, loops if uv else None)
def tube(name, stuff, path, radius, sides=10, n=None, bone='body', caps=True, flat=None, up=(0, 0, 1), smooth=50, twist=0):
    P = spline(path, n or max(4, len(path) * 5)) if n != 0 else np.asarray([tuple(p) for p in path], float); P, F = frames(P, up); m = len(P)
    R = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(radius)), radius) if hasattr(radius, '__len__') else np.full(m, radius); a = np.linspace(0, 2 * math.pi, sides, endpoint=False) + twist
    f = flat or 1; rows = [p + r * (np.cos(a)[:, None] * u + f * np.sin(a)[:, None] * v) for p, r, (t, u, v) in zip(P, R, F)]
    return grid(name, stuff, rows, True, caps, bone, smooth, flip=False)
def lathe(name, stuff, profile, n=32, at=(0, 0, 0), axis=(1, 0, 0), bone='body', smooth=35, uv=None, a0=0, a1=2 * math.pi):  # profile: (along the axis, radius)
    ax = V(axis).normalized(); u = V((0, 0, 1)) if abs(ax.z) < .9 else V((0, 1, 0)); u = (u - ax * u.dot(ax)).normalized(); v = ax.cross(u); whole = abs(a1 - a0 - 2 * math.pi) < 1e-6
    t = np.linspace(a0, a1, n, endpoint=False) if whole else np.linspace(a0, a1, n); rows = [[V(at) + ax * p + (u * math.cos(a) + v * math.sin(a)) * r for a in t] for p, r in profile]
    o = grid(name, stuff, rows, whole, False, bone, smooth, uv, flip=True); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return done(o, None, bone, smooth)
def box(name, stuff, size, at=(0, 0, 0), bevel=.004, turn=(0, 0, 0), segments=2, bone='body', taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if taper and v.co.z > 0 else (1, 1); v.co = V((v.co.x * size[0] * k[0], v.co.y * size[1] * k[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=segments, profile=.6, affect='EDGES')
    o = from_bm(name, stuff, bm, bone, 40); return move(o, Matrix.Translation(V(at)) @ Euler(turn).to_matrix().to_4x4())
def plate(name, stuff, outline, depth, at=(0, 0, 0), x=(1, 0, 0), y=(0, 0, 1), holes=(), bevel=.0015, bone='body', smooth=30, round_=0, steps=2):   # a cut plate: outline in its plane, thickness both ways
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(1e-5, depth / 2 - bevel); cu.bevel_depth = bevel; cu.bevel_resolution = steps - 1; cu.offset = -bevel
    for loop in (outline, *holes):
        s = cu.splines.new('POLY'); s.points.add(len(loop) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, loop): p.co = (q[0], q[1], 0, 1)
    c = link(bpy.data.objects.new(name, cu)); me = bpy.data.meshes.new_from_object(c); bpy.data.objects.remove(c); o = link(bpy.data.objects.new(name, me))
    a, b = V(x).normalized(), V(y).normalized(); b = (b - a * b.dot(a)).normalized(); n = a.cross(b); M = Matrix((a, b, n)).transposed().to_4x4(); M.translation = V(at); o.data.transform(M); return done(o, stuff, bone, smooth)
def rounded(points, r, steps=4):                                   # a polygon with round corners (r: one radius or one a corner)
    out = []; m = len(points)
    for i, p in enumerate(points):
        p = np.array(p, float); a = np.array(points[i - 1], float) - p; b = np.array(points[(i + 1) % m], float) - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); rr = r[i] if hasattr(r, '__len__') else r; d = min(rr, la * .48, lb * .48)
        if d < 1e-5: out.append(tuple(p)); continue
        s, e = p + a / la * d, p + b / lb * d
        for t in np.linspace(0, 1, steps + 1): out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e))
    return out
def circle(r, n=16, at=(0, 0), a0=0): return [(at[0] + r * math.cos(a0 + 2 * math.pi * k / n), at[1] + r * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]
def bolt(name, at, way, r=.005, h=.004, stuff='screw', bone='body', sides=10):
    w = V(way).normalized(); return lathe(name, stuff, [(0, r), (h * .7, r), (h, r * .8), (h, r * .52), (h * .45, r * .45), (h * .45, 0)], sides, at, w, bone, 30)
def panel(name, stuff, stations, nu=24, nv=16, thick=.003, bone='body', smooth=32, across=None, flip=False, creases=()):
    # a panel through stations (each a line of control points, all of the same count) laid along the bike; thickness goes inwards
    S = np.asarray([[tuple(p) for p in s] for s in stations], float); m, c = S.shape[:2]; lines = [spline(S[:, k], nu) if m > 2 else spline(S[:, k], nu) for k in range(c)]
    # (evenly by parameter, so that the lines stay beside each other)
    par = np.linspace(0, m - 1, nu); lines = [np.stack([catmull(S[:, k, d], par) for d in range(3)], 1) for k in range(c)]; L = np.stack(lines, 1); q = np.linspace(0, c - 1, nv) if across is None else np.asarray(across, float)
    if creases:                                                       # every stretch between two creases is a line of its own
        cuts = [0, *creases, c - 1]; share = [max(2, round((nv - 1) * (b - a) / (c - 1))) for a, b in zip(cuts, cuts[1:])]
        rows = [np.vstack([np.stack([catmull(L[i, a:b + 1, d], np.linspace(0, b - a, k + 1)[(0 if a == 0 else 1):]) for d in range(3)], 1) for a, b, k in zip(cuts, cuts[1:], share)]) for i in range(nu)]
    else: rows = [np.stack([catmull(L[i, :, d], q) for d in range(3)], 1) for i in range(nu)]
    o = grid(name, stuff, rows, False, False, bone, smooth, flip=flip)
    if thick: modify(o, 'SOLIDIFY', thickness=thick, offset=-1, use_even_offset=True, use_rim=True); done(o, None, bone, smooth)
    return o
def catmull(y, at):                                               # a smooth line through values at 0, 1, 2 ...
    y = np.asarray(y, float); at = np.asarray(at, float); n = len(y); i = np.clip(np.floor(at).astype(int), 0, n - 2); t = at - i; g = lambda k: np.where(k < 0, 2 * y[0] - y[1], np.where(k > n - 1, 2 * y[-1] - y[-2], y[np.clip(k, 0, n - 1)]))
    p0, p1, p2, p3 = g(i - 1), y[i], y[i + 1], g(i + 2); return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)
def voxel(name, stuff, parts, size, smooth=4, bone='body', factor=.5):
    o = join(parts, name); modify(o, 'REMESH', mode='VOXEL', voxel_size=size)
    if smooth: modify(o, 'SMOOTH', factor=factor, iterations=smooth)
    return done(o, stuff, bone, 60)
def capsule(points, radii, stuff='shirt', sides=20, name='capsule'):  # a limb: spheres strung along a line, for voxel()
    bm = bmesh.new(); pts = [V(p) for p in points]
    for i in range(len(pts) - 1):
        l = (pts[i + 1] - pts[i]).length; steps = max(2, int(l / (min(radii) * .35)))
        for k in range(steps + (i == len(pts) - 2)): u = k / steps; bmesh.ops.create_uvsphere(bm, u_segments=sides, v_segments=max(8, sides // 2), radius=radii[i] + (radii[i + 1] - radii[i]) * u, matrix=Matrix.Translation(pts[i].lerp(pts[i + 1], u)))
    return from_bm(name, stuff, bm)
def cut(o, other, op='DIFFERENCE', keep=False):
    modify(o, 'BOOLEAN', object=other, operation=op, solver='EXACT')
    if not keep: bpy.data.objects.remove(other)
    return o
def lighter(o, share, uv=True):
    if share < .999: modify(o, 'DECIMATE', ratio=share, use_collapse_triangulate=True)
    return o
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

# ---- looking at it
def look(out, views, size=(1100, 1100), samples=48, sky=.9, sun=3.2, objects=None):  # views: name -> (towards the viewer, target, width shown)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons.get('cycles')
    if not p: bpy.ops.preferences.addon_enable(module='cycles'); p = bpy.context.preferences.addons['cycles']
    p.preferences.compute_device_type = 'OPTIX'; p.preferences.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.preferences.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    if not sc.world: sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = sky
    s = bpy.data.objects.get('see sun') or link(bpy.data.objects.new('see sun', bpy.data.lights.new('see sun', 'SUN'))); s.data.energy = sun; s.data.angle = .02; s.rotation_euler = (.75, .35, .4)
    f = bpy.data.objects.get('see floor')
    if not f: f = obj('see floor', None, [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)]); m = bpy.data.materials.new('see floor'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.23, .22, .21, 1); f.data.materials.append(m)
    c = bpy.data.objects.get('see camera') or link(bpy.data.objects.new('see camera', bpy.data.cameras.new('see camera'))); sc.camera = c; c.data.lens = 60; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'AgX'
    os.makedirs(out, exist_ok=True)
    for name, (d, at, w) in views.items():
        d = V(d).normalized(); c.location = V(at) + d * (w * 60 / 36); c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)

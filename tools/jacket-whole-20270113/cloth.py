# The jacket's shell (and the bag's skin) as cloth: Blender's own cloth solver drapes a plain garment over a plain form, the form is
# thrown away, and what is left is written as arrays for build.mjs. Everything is made here from numbers; no pattern, photograph or
# bought model is used. Run with Blender 4.5:
#   blender -b --factory-startup -P tools/jacket-whole-20270113/cloth.py -- <out dir> [jacket|bag] [--preview]
# Axes as in the package: x to the right, y into the module's board (towards the wearer), z up; metres here, the module's CAD
# millimetres in the files (X = x, Y = z, Z = -y).
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[0]; WHAT = args[1] if len(args) > 1 else 'jacket'; os.makedirs(OUT, exist_ok=True)
scene = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---- the form: how a person of a medium size stands, arms a little out and forward ----
CY = 0.168                                   # the chest's middle behind the board's plane
ARM = {s: [Vector((s * 0.158, CY + 0.004, 0.232)), Vector((s * 0.276, CY + 0.012, 0.000)), Vector((s * 0.322, CY + 0.105, -0.235))] for s in (-1, 1)}
HOLE_R = 0.0508                              # the 4 in opening
HOLE = {s: dict(at=Vector((s * 0.172, CY - 0.080, -0.205)), out=Vector((s * 0.80, -0.60, 0.0)).normalized()) for s in (-1, 1)}
HEM, COLLAR = -0.330, 0.402

def mesh_object(name, bm):
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); scene.collection.objects.link(o); return o

def loft(rows, n=48):                        # rows: [z, cx, cy, half width, half depth, squareness]
    bm = bmesh.new(); rings = []
    for z, cx, cy, a, b, p in rows:
        ring = []
        for k in range(n):
            t = 2 * math.pi * k / n; c, s = math.cos(t), math.sin(t)
            ring.append(bm.verts.new((cx + a * math.copysign(abs(c) ** (2 / p), c), cy + b * math.copysign(abs(s) ** (2 / p), s), z)))
        rings.append(ring)
    for r, q in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((r[k], r[(k + 1) % n], q[(k + 1) % n], q[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); return bm

def limb(points, radii, n=28, steps=14):
    bm = bmesh.new()
    P, R = [], []
    for i in range(len(points) - 1):
        for k in range(steps):
            u = k / steps; P.append(points[i].lerp(points[i + 1], u)); R.append(radii[i] + (radii[i + 1] - radii[i]) * u)
    P.append(points[-1]); R.append(radii[-1])
    for _ in range(4):
        P = [P[0]] + [(P[i - 1] + 2 * P[i] + P[i + 1]) / 4 for i in range(1, len(P) - 1)] + [P[-1]]
    for p, r in zip(P, R): bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=14, radius=r, matrix=Matrix.Translation(p))
    return bm

def union(name, bms, voxel, smooth):
    objs = [mesh_object(f'{name}{i}', bm) for i, bm in enumerate(bms)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.name = name
    m = o.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = 0.5; s.iterations = smooth
    bpy.ops.object.modifier_apply(modifier='v'); bpy.ops.object.modifier_apply(modifier='s'); return o

def torso(e, w=1.0):                          # e: how far the garment stands off the body
    return loft([[-0.42, 0, CY, .160 + e, .112 + e, 2.2], [-0.30, 0, CY, .160 + e, .112 + e, 2.2], [-0.14, 0, CY, .150 + e * w, .104 + e * w, 2.2], [0.02, 0, CY, .160 + e * w, .114 + e * w, 2.2], [0.14, 0, CY, .172 + e * w, .118 + e, 2.3],
                 [0.205, 0, CY, .172 + e, .106 + e, 2.3], [0.250, 0, CY - .002, .150 + e, .088 + e, 2.2], [0.285, 0, CY - .004, .112 + e, .072 + e, 2.0], [0.312, 0, CY - .004, .070 + e, .058 + e, 2.0]])

def export(name, data):
    with open(os.path.join(OUT, name), 'w') as f: json.dump(data, f)
def lighter(o, share):                        # fewer triangles where the cloth is plain; its open edges stay as they are
    if share >= 1: o.data.calc_loop_triangles(); return [v.co.copy() for v in o.data.vertices], [list(t.vertices) for t in o.data.loop_triangles]
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = share; g = o.vertex_groups.new(name='inner'); count = {}
    for f in o.data.polygons:
        for k in f.edge_keys: count[k] = count.get(k, 0) + 1
    rim = {v for k, n in count.items() if n == 1 for v in k}; g.add([v.index for v in o.data.vertices if v.index not in rim], 1, 'REPLACE'); d.vertex_group = 'inner'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); o.data.calc_loop_triangles()
    return [v.co.copy() for v in o.data.vertices], [list(t.vertices) for t in o.data.loop_triangles]
cad = lambda v: [round(v[0] * 1000, 2), round(v[2] * 1000, 2), round(-v[1] * 1000, 2)]
turn = lambda v: [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]

if WHAT == 'jacket':
    body = union('body', [torso(0), limb(ARM[-1], [.052, .044, .032]), limb(ARM[1], [.052, .044, .032]), loft([[0.25, 0, CY, .062, .060, 2], [0.36, 0, CY + .012, .056, .058, 2], [0.46, 0, CY + .02, .056, .058, 2]])], 0.008, 6)
    # the bag's back lies against the wearer's
    pad = bmesh.new(); bmesh.ops.create_cube(pad, size=1); bmesh.ops.scale(pad, vec=(.270, .05, .40), verts=pad.verts); bmesh.ops.translate(pad, vec=(.005, .006, .065), verts=pad.verts); bmesh.ops.bevel(pad, geom=pad.edges[:], offset=.02, segments=4, affect='EDGES'); pad = mesh_object('pad', pad)
    sleeve = {s: [ARM[s][0], ARM[s][1], ARM[s][2] + (ARM[s][2] - ARM[s][1]).normalized() * 0.03] for s in (-1, 1)}
    g = union('jacket', [torso(.045, 1.05), limb(sleeve[-1], [.082, .072, .055]), limb(sleeve[1], [.082, .072, .055]), loft([[0.24, 0, CY, .090, .086, 2], [0.32, 0, CY + .006, .082, .082, 2], [0.37, 0, CY + .012, .083, .083, 2], [0.46, 0, CY + .02, .088, .088, 2]])], 0.0098, 5)
    bm = bmesh.new(); bm.from_mesh(g.data)
    def cut(co, no):                          # takes away what lies on the normal's side
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]; bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
    cut((0, 0, HEM), (0, 0, -1)); cut((0, CY, COLLAR - .004), (0, -.10, 1))
    for s in (-1, 1):
        way = (sleeve[s][2] - sleeve[s][1]).normalized(); at = ARM[s][2] - way * 0.004
        off = lambda c: ((c - at) - way * (c - at).dot(way)).length      # from the forearm's own axis
        near = [v for v in bm.verts if off(v.co) < .085 and abs((v.co - at).dot(way)) < .12]
        geom = list({e for v in near for e in v.link_edges}) + list({f for v in near for f in v.link_faces}) + near
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=at, plane_no=way)
        gone = [f for f in bm.faces if (f.calc_center_median() - at).dot(way) > 1e-5 and off(f.calc_center_median()) < .085]
        bmesh.ops.delete(bm, geom=gone, context='FACES')
    # the front opening: the zip is closed up to the chest and open above it
    SLIT = 0.205
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0))
    split = [e for e in bm.edges if all(abs(v.co.x) < 1e-5 and v.co.y > CY and v.co.z > SLIT for v in e.verts)]
    bmesh.ops.split_edges(bm, edges=split)
    # the two 4 in openings
    for s, h in HOLE.items():
        def flat(v, h=h): d = v - h['at']; return d - h['out'] * d.dot(h['out'])
        side = lambda v, s=s, h=h: v.co.x * s > .05 and (v.co - h['at']).dot(h['out']) > -.07 and v.co.z < 0 and v.co.x * s < .235
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(side(v) for v in f.verts) and flat(f.calc_center_median()).length < HOLE_R], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(g.data)
    # pins: the hem's and the cuffs' rims, drawn in and pushed up (that is what gathers the cloth); the openings' rims, round and flat
    dl = lambda v: v[1]
    rims = {'hem': [], 'cuff-1': [], 'cuff1': [], 'hole-1': [], 'hole1': []}
    for v in bm.verts:
        if not v.is_boundary: continue
        c = v.co
        if c.z < HEM + .002: rims['hem'].append(v.index)
        for s in (-1, 1):
            way = (sleeve[s][2] - sleeve[s][1]).normalized()
            if c.x * s > .22 and abs((c - (ARM[s][2] - way * .004)).dot(way)) < .002: rims[f'cuff{s}'].append(v.index)
            if c.x * s > .05 and c.x * s < .236 and (c - HOLE[s]['at']).length < .085 and c.z > HEM + .02: rims[f'hole{s}'].append(v.index)
    target = {v.index: v.co.copy() for v in bm.verts}
    HEM_UP, CUFF_UP = .040, .046
    for i in rims['hem']:
        c = target[i]; target[i] = Vector((c.x * .90, CY + (c.y - CY) * .90, c.z + HEM_UP))
    for s in (-1, 1):
        way = (sleeve[s][2] - sleeve[s][1]).normalized(); mid = ARM[s][2] - way * .004
        for i in rims[f'cuff{s}']:
            d = target[i] - mid; target[i] = mid - way * CUFF_UP + (d - way * d.dot(way)) * .70
        h = HOLE[s]; ring = [target[i] for i in rims[f'hole{s}']]; depth = sum((c - h['at']).dot(h['out']) for c in ring) / len(ring)
        h['at'] = h['at'] + h['out'] * (depth + .012)
        for i in rims[f'hole{s}']:
            d = target[i] - h['at']; d -= h['out'] * d.dot(h['out']); target[i] = h['at'] + d.normalized() * HOLE_R
    # the collar stands by itself (it is stiff), open in front where the zip is
    collar = [v.index for v in bm.verts if v.co.z > .345]
    for v in bm.verts:
        if v.co.z <= .345: continue
        c = target[v.index]; up = (c.z - .345) / (COLLAR - .345); near = max(0, 1 - math.hypot(c.x, max(0, .10 - (c.y - CY))) / .085)
        side = 1 if (sum(f.calc_center_median().x for f in v.link_faces) > 0) else -1
        target[v.index] = Vector((c.x + side * (.004 + .040 * up) * near, c.y - .010 * up * near, c.z - .012 * up * near))
    rims['collar'] = collar; print('rims', {k: len(v) for k, v in rims.items()}, 'verts', len(bm.verts)); bm.free()
    pins = [i for v in rims.values() for i in v]
    vg = g.vertex_groups.new(name='pin'); vg.add(pins, 1.0, 'REPLACE')
    g.shape_key_add(name='Basis'); key = g.shape_key_add(name='gather')
    for i in pins: key.data[i].co = target[i]
    key.value = 0; key.keyframe_insert('value', frame=1); key.value = 1; key.keyframe_insert('value', frame=45)
    for o, d in ((body, .004), (pad, .003)):
        c = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = d; o.collision.cloth_friction = 12
    c = g.modifiers.new('cloth', 'CLOTH'); S = c.settings
    S.quality = 12; S.mass = .12; S.tension_stiffness = S.compression_stiffness = 14; S.shear_stiffness = 6; S.bending_stiffness = .30; S.air_damping = 1.2
    S.tension_damping = S.compression_damping = 6; S.bending_damping = .6
    S.vertex_group_mass = 'pin'; S.pin_stiffness = 1
    S.use_pressure = True; S.uniform_pressure_force = .25
    c.collision_settings.collision_quality = 4; c.collision_settings.distance_min = .003; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .003
    FRAMES = 105; c.point_cache.frame_end = FRAMES; scene.frame_end = FRAMES
    for f in range(1, FRAMES + 1): scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); done = bpy.data.meshes.new_from_object(g.evaluated_get(dg)); o = bpy.data.objects.new('done', done); scene.collection.objects.link(o)
    sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 6; vg2 = o.vertex_groups.new(name='free'); vg2.add([i for i in range(len(done.vertices)) if i not in set(pins)], 1, 'REPLACE'); sm.vertex_group = 'free'
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); done = o.data
    V = [v.co.copy() for v in done.vertices]; done.calc_loop_triangles(); T = [list(t.vertices) for t in done.loop_triangles]
    # ---- lines on the finished cloth: the zip, the seams, the bag's straps ----
    tree = BVHTree.FromPolygons(V, T)
    def drop(points, off=0.0):                # the nearest place on the cloth to each point, and which way is out there
        out = []
        for p in points:
            co, no, i, d = tree.find_nearest(p); axis = Vector((0, CY, co.z)); 
            if no.dot(co - axis) < 0: no = -no
            out.append([cad(co + no * off), turn(no)])
        return out
    def ray(p, d):
        co, no, i, dist = tree.ray_cast(p, d); return co
    lines = {}
    front = [ray(Vector((0.0005, CY + .4, z)), Vector((0, -1, 0))) for z in np.linspace(HEM + HEM_UP, SLIT, 70)]
    lines['zip'] = drop([p for p in front if p])
    def section(co, no, keep):                # the cloth cut by a plane, as one line in order
        co, no = Vector(co), Vector(no).normalized(); seg = []
        for a, b, c in T:
            tri = [V[a], V[b], V[c]]
            if not all(keep(p) for p in tri): continue
            d = [(p - co).dot(no) for p in tri]; cross = []
            for i in range(3):
                j = (i + 1) % 3
                if (d[i] > 0) != (d[j] > 0): u = d[i] / (d[i] - d[j]); cross.append(tri[i].lerp(tri[j], u))
            if len(cross) == 2: seg.append(cross)
        if not seg: return []
        chain = seg.pop(0)
        while seg:
            best = None
            for k, (p, q) in enumerate(seg):
                for end, at in ((chain[-1], 1), (chain[0], 0)):
                    for a, b in ((p, q), (q, p)):
                        d = (a - end).length
                        if best is None or d < best[0]: best = (d, k, at, b)
            if best[0] > .004: break
            seg.pop(best[1]); chain.append(best[3]) if best[2] else chain.insert(0, best[3])
        return chain
    for s in (-1, 1):
        lines[f'armhole{s}'] = drop(section((s * .188, CY, .20), (s * .93, 0, .36), lambda p, s=s: p.x * s > .10 and p.z > .02 and p.x * s < .27))
        # the light strip runs down inside the jacket's side, a little to the front; the side seam a little behind it
        for name, way, top in (('led', (s, .62, 0), .15), ('side', (s, .10, 0), .06)):
            lines[f'{name}{s}'] = drop([p for p in [ray(Vector((0, CY, z)), Vector(way).normalized()) for z in np.linspace(HEM + HEM_UP + .012, top, 60)] if p])
        # the bag's strap: from the top of its back over the shoulder, down the chest, under the arm to its lower corner
        guide = [Vector(p) for p in [(s * .062, .030, .262), (s * .078, CY - .075, .345), (s * .098, CY - .005, .36), (s * .112, CY + .085, .32), (s * .120, CY + .15, .23), (s * .124, CY + .19, .12), (s * .132, CY + .19, .02), (s * .158, CY + .13, -.06), (s * .205, CY + .02, -.095), (s * .195, CY - .08, -.110), (s * .150, .050, -.118)]]
        fine = []
        for i in range(len(guide) - 1):
            p0, p1, p2, p3 = guide[max(0, i - 1)], guide[i], guide[i + 1], guide[min(len(guide) - 1, i + 2)]
            for k in range(8):
                t = k / 8; fine.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
        fine.append(guide[-1]); lines[f'strap{s}'] = drop(fine)
    lines['yoke'] = drop(section((0, CY, .165), (0, .0, 1), lambda p: p.y < CY and abs(p.x) < .2))
    def ring(ids):                            # in order round its own middle
        P = [V[i] for i in ids]; mid = sum(P, Vector()) / len(P); no = sum(((a - mid).cross(b - mid) if (a - mid).cross(b - mid).z > 0 else (b - mid).cross(a - mid) for a, b in zip(P, P[7:])), Vector()).normalized()
        u = no.orthogonal().normalized(); w = no.cross(u); return [cad(p) for p in sorted(P, key=lambda p: math.atan2((p - mid).dot(w), (p - mid).dot(u)))]
    edge = {}                                 # the collar's top edge and the open front's two edges, as lines
    count = {}
    for t in T:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): k = (min(a, b), max(a, b)); count[k] = count.get(k, 0) + 1
    used = {i for k, v in rims.items() if k != 'collar' for i in v}; links = {}
    for (a, b), n in count.items():
        if n == 1 and a not in used and b not in used: links.setdefault(a, []).append(b); links.setdefault(b, []).append(a)
    if links:
        start = min(links, key=lambda i: V[i].z + (0 if V[i].y > CY else 9)); walkway = [start]; seen = {start}
        while True:
            on = [j for j in links[walkway[-1]] if j not in seen]
            if not on: break
            walkway.append(on[0]); seen.add(on[0])
        lines['opening'] = [[cad(V[i]), [0, 0, 0]] for i in walkway]; print('opening', len(walkway), len(links))
    RIMS = {k: ring(v) for k, v in rims.items() if k != 'collar'}; V, T = lighter(o, 1.0)
    export('jacket.json', dict(position=[c for v in V for c in cad(v)], index=[i for t in T for i in t], rims=RIMS, holes={str(s): dict(at=cad(HOLE[s]['at']), out=turn(HOLE[s]['out']), r=HOLE_R * 1000) for s in (-1, 1)},
        arms={str(s): [cad(p) for p in ARM[s]] for s in (-1, 1)}, lines=lines, middle=cad(Vector((0, CY, 0)))))
    print('done', len(V), len(T))
    show = [o]; g.hide_render = body.hide_render = pad.hide_render = True

if WHAT == 'bag':
    # millimetres here: x right, z = height in the CAD, y = minus the CAD's depth. The back lies at depth -14, the front bulges to 190.
    X0, X1, BACK, FRONT, LOW, HIGH = -153, 166, -28, 186, -168, 311
    cx, cy, a, b = (X0 + X1) / 2, -(BACK + FRONT) / 2, (X1 - X0) / 2, (FRONT - BACK) / 2
    rows = [[LOW, .86, .84, 3.2], [LOW + 7, .95, .94, 3.8], [LOW + 24, .995, .99, 4.6], [LOW + 60, 1, 1.0, 5], [60, 1, 1.0, 5], [215, 1, .985, 4.8], [262, .985, .95, 4.4], [290, .92, .86, 3.8], [HIGH, .70, .64, 3.0]]
    g = union('bag', [loft([[z, cx, cy, a * u, b * v, p] for z, u, v, p in rows], 72)], 8.6, 3)
    lid = lambda x, y: 154 - 12 * max(0, min(1, (-y - BACK) / (FRONT - BACK)))          # the lid's zip, between the heater's openings and the module's outlet
    def sink(v):                              # the top falls away to the front, as the slide's layout has it
        k = max(0, min(1, (v.z - 130) / 180)); t = max(0, min(1, (-v.y - BACK) / (FRONT - BACK))); v.z -= 62 * (k ** 1.1) * t ** 1.7
    bm = bmesh.new(); bm.from_mesh(g.data)
    for v in bm.verts: sink(v.co)
    ROUND = {'outlet': (-1, 63, 72, 61), 'intake': (-1, 231, 78, 41), 'warm': (1, 231, 78, 60)}
    def hole(c, k):
        if k == 'radiator': return c.x > 120 and abs(c.z - 18) < 136 and abs(-c.y - 72) < 60
        s, y, z, r = ROUND[k]; return c.x * s > 95 and math.hypot(c.z - y, -c.y - z) < r
    names = [*ROUND, 'radiator']
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(hole(f.calc_center_median(), k) for k in names)], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    rims = {k: [] for k in names}
    for v in bm.verts:
        if not v.is_boundary: continue
        c = v.co
        for k, (s, y, z, r) in ROUND.items():
            d = Vector((c.z - y, -c.y - z))
            if c.x * s > 80 and d.length < r + 14: d = d.normalized() * r; v.co = Vector((c.x, -(z + d.y), y + d.x)); rims[k].append(v.index)
        if c.x > 110 and c.z < 160 and v.index not in rims['warm']:
            u, w = (c.z - 18) / 136, (-c.y - 72) / 60; m = max(abs(u), abs(w)); q = min(1, (abs(u) ** 8 + abs(w) ** 8) ** -.125 * 1.0) if m else 1
            v.co = Vector((c.x, -(72 + 60 * w * q), 18 + 136 * u * q)); rims['radiator'].append(v.index)
    seam = lambda c: abs(c.z - lid(c.x, c.y)) < 5 or c.z < LOW + 12 or -c.y < BACK + 24 or (abs(abs(c.x - cx) - 112) < 5 and -c.y > 120 and c.z < lid(c.x, c.y))
    pins = sorted({v.index for v in bm.verts if seam(v.co)} | {i for r in rims.values() for i in r})
    for v in bm.verts: v.co = v.co / 1000
    bm.to_mesh(g.data); n = len(bm.verts); bm.free()
    vg = g.vertex_groups.new(name='pin'); vg.add(pins, 1.0, 'REPLACE')
    # (what is inside holds the skin from within, so no fold can sink into the module or the heater)
    core = loft([[z / 1000, cx / 1000, cy / 1000, a * u * .955 / 1000, b * v * .95 / 1000, p] for z, u, v, p in rows], 72)
    for v in core.verts: v.co *= 1000; sink(v.co); v.co /= 1000
    core = mesh_object('core', core); core.modifiers.new('c', 'COLLISION'); core.collision.thickness_outer = .002
    c = g.modifiers.new('cloth', 'CLOTH'); S = c.settings
    S.quality = 10; S.mass = .25; S.tension_stiffness = S.compression_stiffness = 20; S.shear_stiffness = 8; S.bending_stiffness = .25; S.air_damping = 2; S.tension_damping = S.compression_damping = 10; S.bending_damping = 1
    S.vertex_group_mass = 'pin'; S.shrink_min = -.045; S.use_pressure = True; S.uniform_pressure_force = 1.6
    c.collision_settings.collision_quality = 3; c.collision_settings.distance_min = .002; FRAMES = 70; c.point_cache.frame_end = FRAMES; scene.frame_end = FRAMES
    for f in range(1, FRAMES + 1): scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); done = bpy.data.meshes.new_from_object(g.evaluated_get(dg)); o = bpy.data.objects.new('done', done); scene.collection.objects.link(o)
    sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 5; free = o.vertex_groups.new(name='free'); free.add([i for i in range(len(done.vertices)) if i not in {j for r in rims.values() for j in r}], 1, 'REPLACE'); sm.vertex_group = 'free'
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); done = o.data
    V = [v.co.copy() for v in done.vertices]; done.calc_loop_triangles(); T = [list(t.vertices) for t in done.loop_triangles]; tree = BVHTree.FromPolygons(V, T); mid = Vector((cx, cy, 60)) / 1000
    def drop(points):
        out = []
        for p in points:
            co, no, i, d = tree.find_nearest(Vector(p) / 1000)
            if no.dot(co - Vector((mid.x, mid.y, co.z if co.z < .2 else .1))) < 0: no = -no
            out.append([cad(co), turn(no)])
        return out
    def walk(points, step=6):
        out = []
        for p, q in zip(points, points[1:]):
            n = max(1, int((Vector(q) - Vector(p)).length / step)); out += [Vector(p).lerp(Vector(q), k / n) for k in range(n)]
        return out + [Vector(points[-1])]
    section = [(cx + a * math.copysign(abs(math.cos(t)) ** (2 / 4.6), math.cos(t)), cy + b * math.copysign(abs(math.sin(t)) ** (2 / 4.6), math.sin(t))) for t in np.linspace(math.radians(152), math.radians(388), 120)]
    lines = {'lid': drop([(x, y, lid(x, y)) for x, y in section if -y > BACK + 26]),
        'cornerLeft': drop(walk([(cx - 112, -FRONT - 5, lid(0, -FRONT) - 2), (cx - 112, -FRONT - 5, LOW + 14)])), 'cornerRight': drop(walk([(cx + 112, -FRONT - 5, lid(0, -FRONT) - 2), (cx + 112, -FRONT - 5, LOW + 14)])),
        'pocket': drop([(cx - 110 + 220 * u, -FRONT - 8, 18 + 26 * math.sin(math.pi * u)) for u in np.linspace(0, 1, 50)]),
        'foot': drop([(x, y, LOW + 13) for x, y in section]), 'handle': drop([(cx - 34, -BACK - 40, 330), (cx + 34, -BACK - 40, 330)]),
        'loop': drop([(cx, -FRONT - 8, z) for z in (96, 70)])}
    RIMS = {k: [cad(V[i]) for i in v] for k, v in rims.items()}; V, T = lighter(o, .85)
    export('bag.json', dict(position=[c for v in V for c in cad(v)], index=[i for t in T for i in t], rims=RIMS, lines=lines, box=[X0, X1, LOW, HIGH, BACK, FRONT]))
    print('done', len(V), len(T)); show = [o]; g.hide_render = core.hide_render = True; CY = cy / 1000

if '--preview' in args:
    bpy.ops.object.light_add(type='SUN', rotation=(1.0, 0, -1.3)); bpy.context.object.data.energy = 2.2
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35; scene.world = w
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.6, .63, .66, 1); mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .7
    for o in show: o.data.materials.clear(); o.data.materials.append(mat); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .95
    scene.render.engine = 'BLENDER_EEVEE_NEXT'; scene.render.resolution_x = 700; scene.render.resolution_y = 800; scene.view_settings.view_transform = 'Standard'
    for name, az in (('back', -45), ('side', -90), ('front', -160)) if WHAT == 'jacket' else (('back', -40), ('side', 45), ('front', -5)):
        d = Vector((math.sin(math.radians(az)), -math.cos(math.radians(az)), .25)).normalized(); cam.location = Vector((0, CY, .03)) + d * 3; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = os.path.join(OUT, f'{WHAT}-{name}.png'); bpy.ops.render.render(write_still=True)

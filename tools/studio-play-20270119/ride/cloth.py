# The rider's clothes as cloth: a plain form of a riding person, the jacket (the published one's cut, collar, hem and its two 4 in openings,
# in the same places) with riding arms and air inside, and the trousers. Blender's own solver drapes them; made after
# tools/jacket-whole-20270113/cloth.py. Writes <work>/cloth-<what>.npz (dense meshes, lines on them).
#   blender -b --factory-startup -P cloth.py -- jacket|press|trousers [voxel in mm] [--look]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z
from sizes import V, TILT, worn, side
args = sys.argv[sys.argv.index('--') + 1:]; WHAT = args[0]; VOX = float(args[1]) / 1000 if len(args) > 1 and not args[1].startswith('-') else .0075
fresh(); scene = bpy.context.scene; CY = .168

def loft(rows, n=48, m=None):                 # [z, cx, cy, half width, half depth, squareness], in the jacket's axes unless m is given
    rings = []
    for z, cx, cy, a, b, p in rows:
        t = np.linspace(0, 2 * math.pi, n, endpoint=False); c, s = np.cos(t), np.sin(t)
        rings.append(np.stack([cx + a * np.copysign(np.abs(c) ** (2 / p), c), cy + b * np.copysign(np.abs(s) ** (2 / p), s), np.full(n, z)], 1))
    o = grid('loft', 'shirt', rings, True, True); return move(o, TILT if m is None else m)
def torso(e, w=1.0):
    return loft([[-.30, 0, CY, .160 + e, .112 + e, 2.2], [-.14, 0, CY, .150 + e * w, .104 + e * w, 2.2], [.02, 0, CY, .160 + e * w, .114 + e * w, 2.2], [.14, 0, CY, .172 + e * w, .118 + e, 2.3],
                 [.205, 0, CY, .172 + e, .106 + e, 2.3], [.250, 0, CY - .002, .150 + e, .088 + e, 2.2], [.285, 0, CY - .004, .112 + e, .072 + e, 2.0], [.312, 0, CY - .004, .070 + e, .058 + e, 2.0]])
def arms(r, over=0.0):
    out = []
    for s in (-1, 1):
        w = Z.WRIST[s]; out.append(capsule([worn((s * .135, .172, .225)), Z.SHOULDER[s], Z.ELBOW[s], w + (w - Z.ELBOW[s]).normalized() * over], [r[0], r[0], r[1], r[2]]))
    return out
def legs(r, over=0.0, knee=0.0):
    out = []
    for s in (-1, 1):
        a = Z.ANKLE[s]; k = Z.KNEE[s]; out.append(capsule([Z.HIPS[s] + V((-s * .012, 0, -.004)), Z.HIPS[s].lerp(k, .5), k + V((0, knee, 0)), k.lerp(a, .35), a + (a - k).normalized() * over], r))
    return out
def pelvis(e):
    return [capsule([Z.HIP + V((s * .060, -.035, -.005)) for s in (-1, 1)], [.108 + e, .108 + e]), capsule([Z.HIP + V((s * .05, .03, .06)) for s in (-1, 1)], [.092 + e, .092 + e])]
def body():
    parts = [torso(0), *arms([.054, .044, .031]), *legs([.086, .080, .062, .058, .040]), *pelvis(0), capsule([worn((0, CY - .004, .27)), Z.NECK, Z.HEAD], [.066, .060, .058])]
    return voxel('body', 'shirt', parts, .008, 6)
def run(o, frames, pins, S0, colliders, still=None, pressure=0, wind=0, self_=True, quality=10, gravity=1):
    vg = o.vertex_groups.new(name='pin'); vg.add(list(pins), 1.0, 'REPLACE')
    for q, d in colliders:
        q.modifiers.new('c', 'COLLISION'); q.collision.thickness_outer = d; q.collision.cloth_friction = 8; q.collision.use_culling = False
    c = o.modifiers.new('cloth', 'CLOTH'); S = c.settings; S.quality = quality
    for k, v in (dict(mass=.12, tension_stiffness=14, compression_stiffness=14, shear_stiffness=5, bending_stiffness=.12, air_damping=1.2, tension_damping=6, compression_damping=6, bending_damping=.5) | S0).items(): setattr(S, k, v)
    S.vertex_group_mass = 'pin'; S.pin_stiffness = 1; S.effector_weights.gravity = gravity
    if pressure: S.use_pressure = True; S.uniform_pressure_force = pressure
    k = c.collision_settings; k.collision_quality = 3; k.distance_min = .003; k.use_self_collision = self_; k.self_distance_min = .003
    if wind:
        w = link(bpy.data.objects.new('wind', None)); w.location = (0, 2, 1.2); w.rotation_euler = (math.pi / 2, 0, 0)
        with bpy.context.temp_override(object=w, active_object=w, selected_objects=[w]): bpy.ops.object.forcefield_toggle()
        w.field.type = 'WIND'; w.field.strength = wind; w.field.noise = 2.5; w.field.flow = 1
    c.point_cache.frame_end = frames; scene.frame_end = frames
    for f in range(1, frames + 1): scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); r = link(bpy.data.objects.new(o.name + ' draped', me)); o.hide_render = True; return r
def key(o, targets, a, b):                     # vertices that walk from where they are to `targets` between two frames
    if not o.data.shape_keys: o.shape_key_add(name='Basis')
    k = o.shape_key_add(name='to'); [setattr(k.data[i], 'co', p) for i, p in targets.items()]; k.value = 0; k.keyframe_insert('value', frame=a); k.value = 1; k.keyframe_insert('value', frame=b)
def soften(o, free, n=4):
    g = o.vertex_groups.new(name='free'); g.add(list(free), 1, 'REPLACE'); modify(o, 'SMOOTH', factor=.5, iterations=n, vertex_group='free'); return o
def store(name, o, **more):
    o.data.calc_loop_triangles(); P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); T = np.empty(len(o.data.loop_triangles) * 3, np.int32); o.data.loop_triangles.foreach_get('vertices', T)
    np.savez_compressed(os.path.join(WORK, f'cloth-{name}.npz'), P=P.reshape(-1, 3), T=T.reshape(-1, 3), **{k: np.asarray(v) for k, v in more.items()}); print('stored', name, len(P) // 3, 'points', len(T) // 3, 'triangles')
def tree(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])
def laid(points, t, off, axis):                # points brought onto a surface, `off` in front of it; with the way out there
    out = []
    for p in points:
        co, n, i, d = t.find_nearest(V(p)); a = axis(co); n = n if n.dot(co - a) > 0 else -n; out.append((co + n * off, n))
    return out
def band(name, line, width, thick):            # a flat band along a line of (place, way out)
    P = np.array([tuple(p) for p, n in line]); T = np.gradient(P, axis=0); rows = []
    for p, (q, n), t in zip(P, line, T):
        t = V(t).normalized(); n = (n - t * n.dot(t)).normalized(); w = t.cross(n); rows.append([V(p) + w * a * width / 2 + n * b * thick / 2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    return grid(name, 'webbing', rows, True, True)
mid = lambda p: worn((0, CY, 0)) + (worn((0, CY, 1)) - worn((0, CY, 0))) * max(-.33, min(.2, (V(p) - worn((0, CY, 0))).dot(worn((0, CY, 1)) - worn((0, CY, 0)))))
STRAP = {s: spline([(s * .100, .022, .268), (s * .112, CY - .080, .320), (s * .120, CY - .010, .330), (s * .124, CY + .080, .29), (s * .124, CY + .135, .20), (s * .126, CY + .15, .08), (s * .140, CY + .12, -.02), (s * .172, CY + .02, -.075), (s * .162, .035, -.098)], 60) for s in (-1, 1)}
BELT = spline([(-.160, .030, -.112), (-.195, CY - .06, -.118), (-.185, CY + .06, -.128), (-.10, CY + .125, -.128), (0, CY + .14, -.126), (.10, CY + .125, -.128), (.185, CY + .06, -.128), (.195, CY - .06, -.118), (.160, .030, -.112)], 90)

if WHAT == 'jacket':
    B = body(); bt = tree(B)
    pad = box('pad', 'bag', (.270, .05, .40), (.005, .006, .065), .02, segments=3); move(pad, TILT)
    R = [.096, .086, .060]; g = voxel('jacket', 'shell', [torso(.046, 1.05), *arms(R, .05), loft([[.24, 0, CY, .090, .086, 2], [.32, 0, CY + .006, .082, .082, 2], [.37, 0, CY + .012, .083, .083, 2], [.46, 0, CY + .016, .085, .085, 2]])], VOX, 3)
    bm = bmesh.new(); bm.from_mesh(g.data); up = (worn((0, 0, 1)) - worn((0, 0, 0))); fore = (worn((0, 1, 0)) - worn((0, 0, 0))); inv = TILT.inverted()
    def cutaway(co, no, only=None):
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:] if only is None else only; bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=only is None)
    HEM, SLOPE = -.342, .34                    # seated, the hem rises to the front, over the thighs
    hem_at = lambda y: HEM + (y - .011) * SLOPE
    cutaway(worn((0, .011, HEM)), (TILT.to_3x3() @ V((0, SLOPE, -1))).normalized()); cutaway(worn((0, CY, .398)), (TILT.to_3x3() @ V((0, -.10, 1))).normalized())
    way, end = {}, {}
    for s in (-1, 1):
        way[s] = (Z.WRIST[s] - Z.ELBOW[s]).normalized(); end[s] = Z.WRIST[s] + way[s] * .038
        off = lambda c, s=s: ((c - end[s]) - way[s] * (c - end[s]).dot(way[s])).length
        near = [v for v in bm.verts if off(v.co) < .09 and abs((v.co - end[s]).dot(way[s])) < .10]; geom = list({e for v in near for e in v.link_edges}) + list({f for v in near for f in v.link_faces}) + near
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=end[s], plane_no=way[s])
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.calc_center_median() - end[s]).dot(way[s]) > 1e-5 and off(f.calc_center_median()) < .09], context='FACES')
    HOLE = {s: dict(at=worn((s * .172, CY - .080, -.205)), out=(TILT.to_3x3() @ V((s * .80, -.60, 0))).normalized(), side=(TILT.to_3x3() @ V((s, 0, 0))).normalized()) for s in (-1, 1)}
    for s, h in HOLE.items():
        def ok(v, s=s, h=h): d = v.co - h['at']; q = inv @ v.co; return q.x * s > .05 and d.dot(h['out']) > -.07 and q.z < 0 and q.x * s < .245
        def flat(p, h=h): d = p - h['at']; return (d - h['out'] * d.dot(h['out'])).length
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(ok(v) for v in f.verts) and flat(f.calc_center_median()) < .0508], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(g.data)
    rims = {'hem': [], 'cuff-1': [], 'cuff1': [], 'hole-1': [], 'hole1': [], 'collar': []}; bm.verts.ensure_lookup_table(); q = {v.index: inv @ v.co for v in bm.verts}
    for v in bm.verts:
        c, p = v.co, q[v.index]
        if p.z > .330: rims['collar'].append(v.index)
        if not v.is_boundary: continue
        if abs(p.z - hem_at(p.y)) < .003: rims['hem'].append(v.index)
        for s in (-1, 1):
            if abs((c - end[s]).dot(way[s])) < .002 and (c - end[s]).length < .09: rims[f'cuff{s}'].append(v.index)
            if p.x * s > .05 and (c - HOLE[s]['at']).length < .09 and p.z > hem_at(p.y) + .006 and p.x * s < .245: rims[f'hole{s}'].append(v.index)
    to = {}
    for i in rims['hem']: p = q[i]; to[i] = worn((p.x * .90, CY + (p.y - CY) * .92, p.z + .046))
    for i in rims['collar']: p = q[i]; to[i] = worn(p)
    for s in (-1, 1):
        for i in rims[f'cuff{s}']: d = g.data.vertices[i].co - end[s]; to[i] = end[s] - way[s] * .056 + (d - way[s] * d.dot(way[s])) * .68
        h = HOLE[s]; ring = [g.data.vertices[i].co for i in rims[f'hole{s}']]; depth = sum((c - h['at']).dot(h['out']) for c in ring) / len(ring); h['at'] = worn((s * .18077, .08142, -.205)) if True else h['at'] + h['out'] * depth
        for i in rims[f'hole{s}']: d = g.data.vertices[i].co - h['at']; d -= h['out'] * d.dot(h['out']); to[i] = h['at'] + d.normalized() * .0508
    print({k: len(v) for k, v in rims.items()}, len(bm.verts)); bm.free(); key(g, to, 1, 45)
    pins = {i for v in rims.values() for i in v}
    r = run(g, 100, pins, {}, [(B, .004), (pad, .003)], pressure=1.05)
    soften(r, [i for i in range(len(r.data.vertices)) if i not in pins], 3)
    store('jacket-raw', r, **{f'rim_{k}': v for k, v in rims.items()}, pins=sorted(pins), hole_at=[HOLE[s]['at'] for s in (-1, 1)], hole_out=[HOLE[s]['out'] for s in (-1, 1)], cuff_at=[end[s] - way[s] * .056 for s in (-1, 1)], cuff_way=[way[s] for s in (-1, 1)]); store('body', B); WHAT = 'press'
if WHAT == 'press':
    # the bag's straps and its belt press the cloth down (worked out on the draped cloth: a flat way under them, a soft slope and small gathers beside them)
    fresh(); raw = dict(np.load(os.path.join(WORK, 'cloth-jacket-raw.npz'))); b = np.load(os.path.join(WORK, 'cloth-body.npz')); B = obj('body', 'shirt', b['P'], b['T']); bt = tree(B); P = raw['P'].astype(float); lines = {}; r = obj('jacket', 'shell', P, raw['T']); pins = set(raw['pins'].tolist())
    for name, line, w, level in (('strap-1', STRAP[-1], .052, .024), ('strap1', STRAP[1], .052, .024), ('belt', BELT, .036, .024)):
        L = laid([worn(p) for p in line], bt, level, mid); Q = np.array([tuple(p) for p, n in L]); N = np.array([tuple(n) for p, n in L])
        for _ in range(6): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4; N[1:-1] = (N[:-2] + 2 * N[1:-1] + N[2:]) / 4
        N /= np.linalg.norm(N, axis=1)[:, None]; T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; near = np.argmin(((P[:, None, :] - Q[None]) ** 2).sum(2), 1); d = P - Q[near]; h = (d * N[near]).sum(1); along = (d * T[near]).sum(1); across = np.abs((d * np.cross(T[near], N[near])).sum(1))
        reach = np.clip(1.4 - np.abs(along) / .05, 0, 1) * (h > -.05) * (h < .15); k = np.clip((across - w / 2 + .004) / np.clip(.045 + np.maximum(h, 0) * 1.3, .045, .16), 0, 1); k = (1 - k * k * (3 - 2 * k)) * reach; out = across - w / 2
        gather = .0024 * np.sin(near * 1.9 + np.sin(near * .7) * 1.4) * np.clip(out / .006, 0, 1) * np.clip(1 - out / .05, 0, 1) * reach; under = np.clip(1 - out / .02, 0, 1) * reach
        k *= np.clip((.235 - np.abs(P[:, 0])) / .05, 0, 1); move = N[near] * (np.where(h > -.002, (-.002 - h) * k, (-.002 - h) * under) + gather)[:, None]
        for i in np.nonzero(np.linalg.norm(move, axis=1) > .002)[0]:          # it stops at the body
            w = V(move[i]); l = w.length; hit = bt.ray_cast(V(P[i]), w / l, l + .006)[3]
            if hit is not None: move[i] *= max(0, hit - .006) / l
        P += move; lines[name] = np.hstack([Q, N])
    def outside(P, gap=.004):                                                 # nowhere behind the body's skin
        n = 0
        for i, p in enumerate(P):
            q, w, f, d = bt.find_nearest(V(p)); s = (V(p) - q).dot(w)
            if d < .05 and s < gap: P[i] = np.array(tuple(q + w * gap)); n += 1
        print('put outside', n); return P
    P = outside(P); r.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); r.data.update(); soften(r, [i for i in range(len(P)) if i not in pins], 3); X_ = np.empty(len(P) * 3, np.float32); r.data.vertices.foreach_get('co', X_); P = outside(X_.reshape(-1, 3).astype(float)); r.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); r.data.update()
    store('jacket', r, **{k: v for k, v in raw.items() if k not in ('P', 'T')}, **{f'line_{k}': v for k, v in lines.items()}); shown = [r, B] + [band(k, [(V(q[:3]), V(q[3:])) for q in v], .05 if 's' in k else .036, .008) for k, v in lines.items()]


if WHAT == 'trousers':
    B = body(); seat = box('seat', 'seat', (.27, .52, .10), (0, -.40, .762), .035, segments=4)
    e = .020; g = voxel('trousers', 'trousers', [*legs([.090 + e, .084 + e, .070 + e, .066 + e, .062 + .012], .06, .006), *pelvis(.020), capsule([worn((s * .05, CY, -.19)) for s in (-1, 1)], [.118, .118])], VOX, 3)
    bm = bmesh.new(); bm.from_mesh(g.data); top = worn((0, CY, -.17)); no = TILT.to_3x3() @ V((0, 0, 1)); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=top, plane_no=no, clear_outer=True); end, way = {}, {}
    for s in (-1, 1):
        way[s] = (Z.ANKLE[s] - Z.KNEE[s]).normalized(); end[s] = Z.ANKLE[s] + way[s] * .030; geom = [v for v in bm.verts if (v.co - end[s]).length < .16]; geom += list({x for v in geom for x in v.link_edges}) + list({f for v in geom for f in v.link_faces})
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=end[s], plane_no=way[s]); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.calc_center_median() - end[s]).dot(way[s]) > 1e-5 and (f.calc_center_median() - end[s]).length < .16], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(g.data); rims = {'waist': [], 'foot-1': [], 'foot1': []}
    for v in bm.verts:
        if not v.is_boundary: continue
        if abs((v.co - top).dot(no)) < .003: rims['waist'].append(v.index)
        for s in (-1, 1):
            if abs((v.co - end[s]).dot(way[s])) < .003 and (v.co - end[s]).length < .16: rims[f'foot{s}'].append(v.index)
    bm.free(); to = {i: g.data.vertices[i].co.copy() for i in rims['waist']}
    for s in (-1, 1):
        for i in rims[f'foot{s}']: d = g.data.vertices[i].co - end[s]; to[i] = end[s] - way[s] * .050 + (d - way[s] * d.dot(way[s])) * .92
    key(g, to, 1, 40); pins = {i for v in rims.values() for i in v}
    r = run(g, 90, pins, dict(bending_stiffness=.5, mass=.35) if False else {}, [(B, .004), (seat, .003)], pressure=.10); soften(r, [i for i in range(len(r.data.vertices)) if i not in pins], 3)
    store('trousers', r, **{f'rim_{k}': v for k, v in rims.items()}, foot_at=[end[s] - way[s] * .050 for s in (-1, 1)], foot_way=[way[s] for s in (-1, 1)]); shown = [r, seat, B]

if '--look' in args:
    WHAT = 'jacket' if WHAT == 'press' else WHAT
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = o not in shown
    look(os.path.join(WORK, '../see'), {f'{WHAT}-back': ((-.25, -1, .25), (0, -.1, 1.0), 1.25), f'{WHAT}-side': ((-1, -.1, .15), (0, -.05, 1.0), 1.25), f'{WHAT}-front': ((.6, 1, .35), (0, -.05, 1.0), 1.25)}, (1000, 1000))

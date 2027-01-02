"""The lower bearing cage as it is on the car: printed ring and fork, its square tube, two cross screws with nuts.

    blender -b --factory-startup -P cage.py            writes cage-mesh.json beside this file (build.mjs reads it)

Millimetres in the cage's own frame: z along the lower shaft toward the joint, x across the car, y away from the shaft along the fork; the
origin is the lower bearing's centre (../steering-assembly-20261223/parts.mjs, BEARINGS[2]). README.md says what each number comes from."""
import bpy, bmesh, json, math, os
from mathutils import Vector

# ---- from the CAD's own cage (mat_steel_part_14 of the package before): the ring, the bearing's seat, the three standoff holes; the tube's wall
OUTER, LOW, HIGH = 24.13, -5.874, 10.636
SEAT, SEAT_LOW, SEAT_HIGH, MOUTH = 20.638, -4.604, 5.556, 21.908
LIP = 12.28
STANDOFFS, STANDOFF_R, STANDOFF_FLOOR = [(19.05, 11), (-19.05, 11), (0, -22)], 0.8, 6.636
NEAR, FAR = 15.875, -24.13               # the fork's outer faces; in the CAD the thin cheek is on the other side
HALF, WALL = 9.525, 2.11                 # the 19.05 mm square tube
SCREW, CLEAR = 3.175, 3.3                # the CAD's screw and the hole it goes through
BLIND = -20.9                            # how far the holes reach into the thick cheek
# ---- from the photographs, read through the camera fitted to one of them: the fork and the tube's slope
TILT = math.radians(35.6); D = (math.cos(TILT), -math.sin(TILT)); N = (math.sin(TILT), math.cos(TILT))
MIDDLE = 32.5                            # the tube's middle line: how far it is from the origin, along N
HOLES = (47.4, 61.7)                     # along D
at = lambda d, n: (D[0] * d + N[0] * n, D[1] * d + N[1] * n)
TIP, TOP = 78.3, 42.9                    # the cheeks' end along D, their upper edge along N
CURVE = [(73.0, -26.4), (67.0, -23.5), (60.9, -19.8), (54.1, -15.9), (46.0, -12.0), (41.0, -9.9), (36.0, -8.2), (31.0, -6.8), (26.5, LOW)]
CHASSIS, CHASSIS_AT = 12.7, (157.9, 36.5)  # the chassis tube the square tube is fitted to (not drawn): its radius, and its middle along D and N, on the car
SHORTER = 29                             # on the car the ring sits about 38 mm further up the shaft than in the CAD; where the model has it, the tube has less far to go
UNDER = (-12.3, -27, 1.15)               # the thick cheek's underside: below the ring only a lip beside the tube is seen; from it the face is drawn rising outward
NUT_FLATS, NUT_HIGH, NUT_TURN = 11.1, 5.5, math.radians(20)
STUD, PITCH, THREAD = 27.2, 1.27, 0.62
GAP = 0.05

def solid(bm, name):
    me = bpy.data.meshes.new(name); bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def prism(points, axis, a, b, name='prism'):
    """points in the plane square to `axis` ('x': (y, z); 'z': (x, y)), from a to b"""
    put = (lambda p, v: (v, p[0], p[1])) if axis == 'x' else (lambda p, v: (p[0], p[1], v)); bm = bmesh.new()
    low, high = [[bm.verts.new(put(p, v)) for p in points] for v in (a, b)]; n = len(points)
    bm.faces.new(low); bm.faces.new(high)
    for i in range(n): bm.faces.new((low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]))
    return solid(bm, name)
def ring(r, n=96, c=(0, 0), turn=0.0): return [(c[0] + r * math.cos(turn + 2 * math.pi * i / n), c[1] + r * math.sin(turn + 2 * math.pi * i / n)) for i in range(n)]
def turned(loop, axis, c, n, radius=None):
    """a closed loop of (r, t) swept round an axis ('z' through (x, y); 'x' through (y, z)); radius(r, angle) bends it, for a nut's flats"""
    bm = bmesh.new(); rows = []; radius = radius or (lambda r, a: r)
    for r, t in loop:
        if r == 0: rows.append([bm.verts.new((t, *c) if axis == 'x' else (*c, t))]); continue
        row = []
        for i in range(n):
            a = 2 * math.pi * i / n; q = radius(r, a); u, v = c[0] + q * math.cos(a), c[1] + q * math.sin(a); row.append(bm.verts.new((t, u, v) if axis == 'x' else (u, v, t)))
        rows.append(row)
    for p, q in zip(rows, rows[1:] + rows[:1]):
        if len(p) == len(q) == 1: continue
        for i in range(n):
            j = (i + 1) % n; quad = [p[i % len(p)], p[j % len(p)], q[j % len(q)], q[i % len(q)]]; bm.faces.new(list(dict.fromkeys(quad)))
    return solid(bm, 'turned')
def cut(a, b, how='DIFFERENCE'):
    m = a.modifiers.new('b', 'BOOLEAN'); m.operation = how; m.solver = 'EXACT'; m.object = b; bpy.context.view_layer.objects.active = a
    bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(b); return a

bpy.ops.wm.read_factory_settings(use_empty=True)
# ---- the printed cage ----
profile = [(0, LOW), (0, HIGH), ((TOP - N[1] * HIGH) / N[0], HIGH), at(TIP, TOP), at(TIP, 23.9), *CURVE]
cage = cut(prism(ring(OUTER, 128), 'z', LOW, HIGH), prism(profile, 'x', FAR, NEAR), 'UNION')
slot = HALF + GAP; cut(cage, prism([at(-40, MIDDLE - slot), at(120, MIDDLE - slot), at(120, 90), at(-40, 90)], 'x', -slot, slot))   # the tube's way, open at the top
cut(cage, prism([(20, LOW), (20, -60), (120, -60), (120, LOW)], 'x', -slot, slot))                                                     # and nothing under it below the ring
cut(cage, turned([(0, LOW - 1), (MOUTH + 1, LOW - 1), (SEAT, SEAT_LOW), (SEAT, SEAT_HIGH), (LIP, SEAT_HIGH), (LIP, HIGH + 1), (0, HIGH + 1)], 'z', (0, 0), 128))
for c in STANDOFFS: cut(cage, prism(ring(STANDOFF_R, 20, c), 'z', STANDOFF_FLOOR, HIGH + 1))
holes = [at(d, MIDDLE) for d in HOLES]
for c in holes: cut(cage, prism(ring(CLEAR, 40, c), 'x', BLIND, NEAR + 1))
x, z, k = UNDER; wedge = prism([(x, z), (x - 30, z + 30 * k), (x - 30, z - 20), (x, z - 20)], 'z', 24.5, 120); wedge.data.transform(__import__('mathutils').Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))); wedge.data.flip_normals(); cut(cage, wedge)
# ---- the square tube: flush with the ring's top at this end, fitted round the chassis tube at the other ----
def box(h, a, b): return prism([at(a, MIDDLE - h), at(b, MIDDLE - h), at(b, MIDDLE + h), at(a, MIDDLE + h)], 'x', -h, h)
def square_tube(shorter):
    d, n = CHASSIS_AT[0] - shorter, CHASSIS_AT[1]; end = d + 2.1
    tube = cut(box(HALF, -40, end), box(HALF - WALL, -50, end + 10)); cut(tube, prism([(-80, HIGH - 0.25), (-80, 90), (140, 90), (140, HIGH - 0.25)], 'x', -20, 20))
    cut(tube, prism(ring(CHASSIS, 96, at(d, n)), 'x', -20, 20)); cut(tube, prism([at(d, n), at(end + 9, n), at(end + 9, 90), at(d, 90)], 'x', -20, 20))
    for c in holes: cut(tube, prism(ring(CLEAR, 40, c), 'x', -20, 20))
    return tube
# ---- the screws' threaded ends and nuts ----
def screw(c):
    ridge, loop = [], [(0, BLIND + 0.3), (SCREW - 0.5, BLIND + 0.3), (SCREW, BLIND + 0.8), (SCREW, NEAR + NUT_HIGH - 0.6)]; t = NEAR + NUT_HIGH - 0.6
    while t + PITCH < STUD - 0.5: ridge += [(SCREW - THREAD, t + 0.5 * PITCH - 0.1), (SCREW - THREAD, t + 0.5 * PITCH + 0.1), (SCREW, t + PITCH - 0.08), (SCREW, t + PITCH + 0.08)]; t += PITCH
    return turned(loop + ridge[:-1] + [(SCREW - 0.9, STUD), (0, STUD)], 'x', c, 40)
def nut(c):
    s, e = NEAR + GAP, NEAR + GAP + NUT_HIGH; flat = NUT_FLATS / 2; hexagon = lambda a: flat / math.cos((a - NUT_TURN + math.pi / 6) % (math.pi / 3) - math.pi / 6); far = flat / math.cos(math.pi / 6)
    # (the corners are cut by a cone at each end; a band of rings follows it)
    def radius(r, a): return min(r, hexagon(a)) if r > flat - 0.4 else r
    slope = math.tan(math.radians(30)); bands = [flat - 0.3, flat + 0.25, flat + 0.5, far]
    return turned([(SCREW + 0.03, s), *[(r, s + max(0, r - flat + 0.3) * slope) for r in bands], *[(r, e - max(0, r - flat + 0.3) * slope) for r in reversed(bands)], (SCREW + 0.03, e)], 'x', c, 72, radius)
parts = {'cage': [cage], 'tube': [square_tube(SHORTER)], 'tube_on_the_car': [square_tube(0)], 'screw_1': [screw(holes[0]), nut(holes[0])], 'screw_2': [screw(holes[1]), nut(holes[1])]}

# ---- out: triangles, with a normal per corner; faces less than 32 degrees apart are one round surface ----
def mesh(objects):
    position, normal, index, seen = [], [], [], {}
    for k, o in enumerate(objects):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
        bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE', ngon_method='BEAUTY'); bm.normal_update()
        for e in bm.edges: assert len(e.link_faces) == 2, f'{o.name}: an open edge'
        for f in bm.faces:
            if f.calc_area() < 1e-7: continue
            for v in f.verts:
                n = Vector()
                for g in v.link_faces:
                    if g.normal.dot(f.normal) > math.cos(math.radians(32)):
                        a, b = [l.edge.other_vert(v).co - v.co for l in g.loops for l in (l,) if l.vert == v] + [next(l.link_loop_prev.vert.co - v.co for l in g.loops if l.vert == v)]
                        n += g.normal * a.angle(b, 0)
                n.normalize(); key = (k, *[round(x, 4) for x in v.co], *[round(x, 3) for x in n])
                if key not in seen: seen[key] = len(position) // 3; position += [round(x, 4) for x in v.co]; normal += [round(x, 4) for x in n]
                index.append(seen[key])
        bm.free()
    return {'position': position, 'normal': normal, 'index': index}
out = {name: mesh(objects) for name, objects in parts.items()}
here = os.path.dirname(os.path.abspath(__file__)); open(os.path.join(here, 'cage-mesh.json'), 'w', newline='\n').write(json.dumps({'unit': 'mm', 'frame': 'the lower bearing: x across the car, y along the fork, z along the shaft toward the joint', **out}, separators=(',', ':')) + '\n')
print('CAGE', {n: (len(m['index']) // 3, len(m['position']) // 3) for n, m in out.items()})

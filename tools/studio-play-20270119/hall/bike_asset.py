"""blender -b --factory-startup -P bike_asset.py -- <out.blend>
A sport-touring motorbike of our own, without a maker's name or shape: ex_bike (no windscreen, it would stand before the player's eyes), ex_bikeroad the same with a windscreen and a figure from the waist down, a helmet and gloves, for the picture on the screen. Forward is +Y; the tyres stand on z = 0. Wheelbase 1.42 m, seat 0.76 m."""
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit import *; import kit
from mathutils import Vector, Matrix
out = sys.argv[-1]; bpy.ops.wm.read_factory_settings(use_empty=True)


@material('lacquer')
def lacquer(n, b, o, col=(0, .1, .16), flake=.35):
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = flake; b.inputs['Roughness'].default_value = .30; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .04


PAINT, DARK, RIM = lambda: lacquer(), lambda: plain(col=(.014, .015, .017), rough=.42, coat=.25), lambda: plain(col=(.030, .031, .034), rough=.32, metal=.5, coat=.3)
ALU, STEEL, BLACK = lambda: plain(col=(.42, .43, .45), rough=.30, metal=1.), lambda: plain(col=(.55, .55, .56), rough=.18, metal=1.), lambda: rubber(col=(.014, .014, .015), rough=.66, grain=700)


def spline(keys, t):
    """Catmull-Rom through rows of numbers, t from 0 to 1 along the rows' first value"""
    n = len(keys); y = keys[0][0] + (keys[-1][0] - keys[0][0]) * t; i = max(0, min(n - 2, next((k for k in range(n - 1) if (keys[k + 1][0] - y) * (keys[-1][0] - keys[0][0]) >= 0), n - 2))); a, b = keys[i], keys[i + 1]; s = (y - a[0]) / (b[0] - a[0]); p, q = keys[max(0, i - 1)], keys[min(n - 1, i + 2)]; r = [y]
    for c in range(1, len(a)): m0 = (b[c] - p[c]) / ((b[0] - p[0]) or 1) * (b[0] - a[0]); m1 = (q[c] - a[c]) / ((q[0] - a[0]) or 1) * (b[0] - a[0]); r.append((2 * s ** 3 - 3 * s ** 2 + 1) * a[c] + (s ** 3 - 2 * s ** 2 + s) * m0 + (-2 * s ** 3 + 3 * s ** 2) * b[c] + (s ** 3 - s ** 2) * m1)
    return r


def loft(p, keys, mat, n=44, m=56, x=0., cut=None, lines=()):
    """a smooth closed body: rows of (y, half width, low, high, how square at the top, how square below); cut(x, y, z) leaves faces out, along clean lines (point, normal) laid first"""
    bm = bmesh.new(); rows = []
    for i in range(n + 1):
        t = i / n; t = t if n < 12 else (1 - math.cos(math.pi * t)) / 2 * .5 + t * .5; y, w, lo, hi, a, b = spline(keys, t); w = max(w, .002); hi = max(hi, lo + .002); mid, h = (lo + hi) / 2, (hi - lo) / 2; r = []
        for j in range(m): u = 2 * math.pi * j / m; c, s = math.cos(u), math.sin(u); e = 2 / (a if s > 0 else b); r.append(bm.verts.new((x + w * math.copysign(abs(c) ** e, c), y, mid + h * math.copysign(abs(s) ** e, s))))
        rows.append(r)
    for a, b in zip(rows, rows[1:]): [bm.faces.new([a[j], a[(j + 1) % m], b[(j + 1) % m], b[j]]) for j in range(m)]
    for r in (rows[0], rows[-1]): bm.faces.new(r)
    for co, no in lines: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    if cut: bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if cut(*f_.calc_center_median())], context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return p._add(me, mat, Matrix())


def tube(p, pts, radii, mat, m=20, n=10):
    """a limb: a round body along points with its own radius at each"""
    P = rounded3([Vector(q) for q in pts], .09, False, n); L = [0.]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    K = [0.]
    for a, b in zip(pts, pts[1:]): K.append(K[-1] + (Vector(b) - Vector(a)).length)
    bm = bmesh.new(); rows = []
    for i, q in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = t.cross(Vector((1, 0, 0))); u = u.normalized() if u.length > .1 else Vector((0, 0, 1)); v = t.cross(u); s = L[i] / L[-1] * K[-1]; k = next((k for k in range(len(K) - 1) if s <= K[k + 1] + 1e-9), len(K) - 2); f = (s - K[k]) / (K[k + 1] - K[k]); f = f * f * (3 - 2 * f); r = radii[k] * (1 - f) + radii[k + 1] * f; rows.append([bm.verts.new(q + (u * math.cos(2 * math.pi * j / m) + v * math.sin(2 * math.pi * j / m)) * r) for j in range(m)])
    for a, b in zip(rows, rows[1:]): [bm.faces.new([a[j], a[(j + 1) % m], b[(j + 1) % m], b[j]]) for j in range(m)]
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); return p._add(me, mat, Matrix())


def wheel(p, y, R, w, disc, sides=(-1, 1)):
    n = 72; r = w * .52; prof = [(R - .100, -w * .42), (R - .060, -w * .50)] + [(R - .044 + .044 * math.cos(a), w * .5 * math.sin(a) * 1.0) for a in [math.radians(-78 + i * 156 / 12) for i in range(13)]] + [(R - .060, w * .50), (R - .100, w * .42), (R - .100, -w * .42)]
    p.lathe(prof, (0, y, R), BLACK(), 'x', n); p.lathe([(R - .096, -w * .43), (R - .088, -w * .45), (R - .100, -w * .34), (R - .118, -w * .20), (R - .118, w * .20), (R - .100, w * .34), (R - .088, w * .45), (R - .096, w * .43), (R - .106, w * .33), (R - .128, w * .20), (R - .128, -w * .20), (R - .106, -w * .33), (R - .096, -w * .43)], (0, y, R), RIM(), 'x', n)
    p.cyl(.040, .11, (-.055, y, R), RIM(), 'x', .006, 36); p.cyl(.011, .27, (-.135, y, R), STEEL(), 'x', .003, 20)
    for i in range(5):
        t = i * 2 * math.pi / 5 + .2
        for s in (-1, 1): u = t + s * .10; v = t + s * .22; p.pipe([(s * .012, y + .034 * math.cos(u), R + .034 * math.sin(u)), (0, y + (R - .122) * math.cos(v), R + (R - .122) * math.sin(v))], .0095, RIM(), seg=8)
    for s in sides:
        q = Part('d'); q.plate(circle(0, 0, disc, 72), .005, (0, 0, 0), STEEL(), holes=[circle(0, 0, disc - .036, 60)] + [circle((disc - .018) * math.cos(a), (disc - .018) * math.sin(a), .0042, 8) for a in [i * 2 * math.pi / 30 for i in range(30)]], plane='yz', bevel=.0006); q.plate(circle(0, 0, disc - .038, 48), .005, (0, 0, 0), DARK(), holes=[circle(0, 0, disc - .062, 40)], plane='yz', bevel=.0006); [q.pipe([(0, .036 * math.cos(a), .036 * math.sin(a)), (0, (disc - .05) * math.cos(a + .35), (disc - .05) * math.sin(a + .35))], .006, DARK(), seg=6) for a in [i * math.pi / 3 for i in range(6)]]; p.extend(q, Matrix.Translation((s * .072, y, R)))


def bike(road):
    p = Part('bike'); R = .30; wheel(p, .71, R, .120, .155); wheel(p, -.71, R, .180, .115, (1,))
    # fork, yokes, mudguard; the wheel turns with the bars
    ax = Vector((0, -.42, .907)); f0 = Vector((0, .71, R)) + Vector((0, -.035, -.015))
    for s in (-1, 1): a = f0 + Vector((s * .098, 0, 0)); p.pipe([a, a + ax * .34], .027, DARK(), seg=16); p.pipe([a + ax * .30, a + ax * .76], .0225, STEEL(), seg=16); p.box((.034, .080, .10), (s * .098, .655, .33), DARK(), .010, (.42, 0, 0)); p.box((.040, .070, .115), (s * .088, .58, .37), plain(col=(.02, .021, .023), rough=.35, coat=.3), .012, (.42, 0, 0))
    for h in (.54, .72): p.box((.25, .055, .030), f0 + ax * h, DARK(), .010, (.42, 0, 0))
    n = 26; bm = bmesh.new(); rows = [[bm.verts.new((.078 * math.sin(u), .71 + (R + .030 + .012 * math.cos(u)) * math.cos(t), R + (R + .030 + .012 * math.cos(u)) * math.sin(t))) for u in [math.pi / 2 * (j / 5 - 1) for j in range(11)]] for t in [math.radians(28 + i * 122 / n) for i in range(n + 1)]]; [bm.faces.new([a[j], a[j + 1], b[j + 1], b[j]]) for a, b in zip(rows, rows[1:]) for j in range(10)]; bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); p._add(me, PAINT(), Matrix())
    # swinging arm, engine, exhaust
    for s in (-1, 1): p.pipe([(s * .125, -.71, R), (s * .125, -.42, R + .055), (s * .105, -.10, .40)], .030, RIM(), bend=.10, seg=12); p.box((.020, .10, .055), (s * .135, -.71, R), ALU(), .006)
    p.box((.30, .42, .32), (0, .15, .46), plain(col=(.040, .041, .045), rough=.45, metal=.4), .05, seg=4); p.box((.25, .20, .26), (0, .30, .62), plain(col=(.036, .037, .041), rough=.5, metal=.4), .04, (-.35, 0, 0), 4)
    for s, r0 in ((1, .098), (-1, .088)): p.cyl(r0, .045, (s * .150 - (.045 if s < 0 else 0), .06, .42), plain(col=(.075, .077, .082), rough=.35, metal=.7), 'x', .014, 48); [p.bolt((s * .195, .06 + (r0 - .012) * math.cos(a), .42 + (r0 - .012) * math.sin(a)), 'x' if s > 0 else '-x', .008, STEEL()) for a in [i * math.pi / 4 for i in range(8)]]
    p.pipe([(.05, .40, .50), (.06, .44, .32), (.08, .20, .20), (.12, -.10, .22), (.155, -.32, .30)], .026, plain(col=(.34, .31, .28), rough=.28, metal=1.), bend=.10, seg=14); q = Part('s'); q.lathe([(0, 0), (.034, 0), (.052, .05), (.056, .12), (.056, .34), (.048, .40), (.030, .405), (.030, .36), (0, .36)], (0, 0, 0), plain(col=(.30, .305, .315), rough=.30, metal=1.), seg=40); p.extend(q, Matrix.Translation((.170, -.33, .305)) @ Vector((.05, -1, .42)).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    # coachwork: belly and flanks in two tones, nose, tank, seats, tail
    side = [(-.06, .150, .34, .60, 3, 2.6), (.08, .196, .235, .72, 3, 2.4), (.24, .218, .20, .78, 3, 2.3), (.40, .222, .24, .82, 2.8, 2.3), (.52, .206, .36, .84, 2.6, 2.4), (.62, .170, .52, .85, 2.6, 2.6)]
    vent = lambda x, y, z: (abs(x) > .10 and .08 + (z - .40) * .5 < y < .24 + (z - .40) * .5 and .36 < z < .62) or abs(x) < .10 and y > .30 or z > .76 and abs(x) < .15
    LN = [((0, .08, .40), (0, 1, -.5)), ((0, .24, .40), (0, 1, -.5)), ((0, 0, .36), (0, 0, 1)), ((0, 0, .62), (0, 0, 1)), ((0, .2, .3355), (0, -.22, 1)), ((.10, 0, 0), (1, 0, 0)), ((-.10, 0, 0), (1, 0, 0)), ((0, .30, 0), (0, 1, 0)), ((0, 0, .76), (0, 0, 1)), ((.15, 0, 0), (1, 0, 0)), ((-.15, 0, 0), (1, 0, 0))]
    loft(p, side, PAINT(), 60, 72, lines=LN, cut=lambda x, y, z: vent(x, y, z) or z < .335 + (y - .2) * .22); loft(p, [(k[0], k[1] - .004, *k[2:]) for k in side], DARK(), 60, 72, lines=LN, cut=lambda x, y, z: vent(x, y, z) or z > .336 + (y - .2) * .22)
    for s in (-1, 1): [p.box((.012, .020, .22), (s * .176, .115 + k * .045 + .045, .49), DARK(), .004, (-.46, 0, s * .5)) for k in range(3)]
    nose = [(.40, .190, .72, .86, 2.2, 1.6), (.54, .222, .62, .925, 2.0, 1.5), (.68, .205, .60, .930, 1.9, 1.45), (.82, .158, .63, .875, 1.8, 1.4), (.94, .098, .675, .810, 1.7, 1.4), (1.0, .036, .715, .765, 1.6, 1.5)]; loft(p, nose, PAINT(), 56, 72, lines=[((0, .64, .89), (0, .35, 1)), ((0, .60, 0), (0, 1, 0)), ((.16, 0, 0), (1, 0, 0)), ((-.16, 0, 0), (1, 0, 0))], cut=lambda x, y, z: z - .89 + (y - .64) * .35 > 0 and y < .70 or y < .60 and abs(x) < .16)
    for s in (-1, 1):      # lamps: two slim ones under a dark glass
        p.pipe([(s * .040, .985, .735), (s * .100, .955, .755), (s * .165, .860, .800)], .0125, plain(col=(.010, .010, .012), rough=.10, coat=1), bend=.05, seg=12); p.pipe([(s * .048, .993, .737), (s * .100, .966, .757), (s * .158, .872, .800)], .0060, glow(col=(1, .97, .92), power=7), bend=.05, seg=8); p.pipe([(s * .222, .66, .70), (s * .218, .72, .72)], .008, glow(col=(1, .42, .03), power=2.2), seg=8)
    loft(p, [(-.10, .085, .70, .795, 2.6, 2.6), (.02, .125, .69, .875, 2.6, 2.6), (.14, .165, .69, .935, 2.5, 2.8), (.27, .180, .70, .955, 2.4, 2.8), (.39, .165, .72, .935, 2.4, 2.6), (.47, .120, .76, .885, 2.4, 2.4)], PAINT(), 48, 64); p.lathe([(0, 0), (.036, 0), (.036, .004), (.030, .008), (0, .008)], (0, .25, .952), ALU(), seg=40); [p.bolt((.027 * math.cos(a), .25 + .027 * math.sin(a), .960), 'z', .005, DARK()) for a in [i * math.pi / 3 for i in range(6)]]
    loft(p, [(-.44, .125, .715, .770, 3, 2.6), (-.34, .150, .700, .768, 3, 2.6), (-.20, .140, .690, .755, 3, 2.6), (-.06, .095, .690, .775, 2.8, 2.6), (.03, .060, .720, .830, 2.6, 2.4)], BLACK(), 40, 56); loft(p, [(-.86, .070, .855, .890, 3, 2.4), (-.74, .108, .820, .884, 3, 2.4), (-.58, .118, .780, .868, 3, 2.4), (-.46, .112, .735, .840, 3, 2.4), (-.42, .100, .730, .790, 3, 2.4)], BLACK(), 36, 56)
    loft(p, [(-1.00, .030, .855, .880, 2.4, 2.2), (-.90, .095, .800, .870, 2.6, 2.2), (-.70, .142, .720, .845, 2.8, 2.2), (-.48, .156, .660, .770, 2.8, 2.2), (-.25, .150, .610, .725, 2.8, 2.4), (-.05, .110, .600, .705, 2.6, 2.4)], PAINT(), 48, 64); p.pipe([(-.060, -.985, .858), (.060, -.985, .858)], .011, glow(col=(1, .012, .01), power=3.0), seg=10); p.pipe([(-.075, -.955, .845), (.075, -.955, .845)], .020, plain(col=(.05, .004, .004), rough=.15, coat=1), seg=12)
    for s in (-1, 1): p.pipe([(s * .125, -.40, .80), (s * .150, -.60, .855), (s * .120, -.86, .900), (s * .060, -.93, .905)], .011, DARK(), bend=.08, seg=10); p.pipe([(s * .10, -.13, .50), (s * .175, -.14, .345)], .014, ALU(), seg=10); p.cyl(.013, .095, (s * .175 - (.095 if s < 0 else 0), -.14, .345), BLACK(), 'x', .003, 20); p.box((.006, .13, .11), (s * .165, -.17, .43), ALU(), .003); p.pipe([(s * .19, -.13, .345), (s * .19, .02, .33)], .007, ALU(), seg=8)
    p.box((.16, .30, .010), (0, -.98, .62), DARK(), .004, (.95, 0, 0));
    # bars, levers, mirrors, a small dark instrument
    for s in (-1, 1):
        g = Vector((s * .345, .345, .985)); b = Vector((s * .110, .455, .985)); p.pipe([b, b + Vector((s * .05, -.01, .012)), g - Vector((s * .10, -.028, 0)), g], .0115, DARK(), bend=.03, seg=12); d = (g - (g - Vector((s * .10, -.028, 0)))).normalized(); p.pipe([g - d * .060, g + d * .060], .0175, rubber(col=(.012, .012, .013), rough=.8, grain=900), seg=16); p.pipe([g + d * .060, g + d * .082], .0165, ALU(), seg=16); p.box((.052, .046, .042), g - d * .092, DARK(), .010, (0, 0, -s * .27)); p.pipe([g - d * .085 + Vector((0, .040, -.004)), g + Vector((0, .072, -.010)), g + d * .055 + Vector((0, .062, -.012))], .0055, ALU(), bend=.03, seg=8)
        p.pipe([(s * .19, .60, .93), (s * .27, .60, 1.00), (s * .315, .57, 1.045)], .0075, DARK(), bend=.03, seg=8); q = Part('m'); q.lathe([(0, 0), (.040, .003), (.058, .012), (.062, .026), (.058, .030), (0, .030)], (0, 0, 0), PAINT(), seg=36); q.lathe([(0, .0302), (.055, .0306), (.055, .0300)], (0, 0, 0), plain(col=(.75, .77, .80), rough=.03, metal=1.), seg=36); p.extend(q, Matrix.Translation((s * .345, .585, 1.055)) @ Matrix.Diagonal((1.25, 1, .78, 1)) @ Vector((-s * .16, -1, .06)).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    p.box((.21, .012, .095), (0, .575, .985), plain(col=(.006, .007, .009), rough=.12, coat=1), .006, (math.radians(-52), 0, 0)); p.box((.26, .16, .05), (0, .56, .93), DARK(), .02, seg=4)
    if road:
        n, m = 14, 24; bm = bmesh.new(); rows = [[bm.verts.new((.19 * (1 - .20 * v) * math.sin(u), .60 + .22 * (1 - .75 * v) * math.cos(u) - .02 * v, .945 + .27 * v)) for u in [math.radians(-88 + j * 176 / m) for j in range(m + 1)]] for v in [i / n for i in range(n + 1)]]; [bm.faces.new([a[j], a[j + 1], b[j + 1], b[j]]) for a, b in zip(rows, rows[1:]) for j in range(m)]; me = bpy.data.meshes.new('w'); bm.to_mesh(me); bm.free(); p._add(me, glass(), Matrix())
        cl, bt = plain(col=(.030, .033, .040), rough=.9), rubber(col=(.013, .013, .014), rough=.5, grain=500)
        for s in (-1, 1): tube(p, [(s * .085, -.26, .86), (s * .205, .11, .795), (s * .205, -.13, .46)], [.098, .070, .058], cl, 24); tube(p, [(s * .205, -.14, .52), (s * .205, -.16, .38), (s * .205, .02, .362)], [.062, .050, .042], bt, 20); g = Vector((s * .345, .345, .985)); tube(p, [g + Vector((-s * .045, -.20, .020)), g + Vector((-s * .015, -.09, .020)), g + Vector((0, .012, .012))], [.042, .036, .040], bt, 20)
        loft(p, [(-.42, .10, .76, .88, 2.4, 2.4), (-.30, .165, .76, .98, 2.4, 2.4), (-.18, .150, .77, 1.02, 2.4, 2.4), (-.08, .10, .80, .96, 2.4, 2.4)], cl, 20, 36)
        c = Vector((0, .02, 1.60)); q = Part('h'); q.lathe([(.133 * math.sin(math.pi * i / 28) ** .92, -.150 * math.cos(math.pi * i / 28)) for i in range(29)], (0, 0, 0), plain(col=(.80, .81, .82), rough=.14, coat=1), seg=56); q.lathe([(.135 * math.sin(math.pi * i / 28) ** .92, -.150 * math.cos(math.pi * i / 28)) for i in range(12, 19)], (0, .004, 0), plain(col=(.012, .013, .016), rough=.06, coat=1), seg=56); p.extend(q, Matrix.Translation(c) @ Matrix.Diagonal((1, 1.14, 1, 1)) @ Matrix.Rotation(-.12, 4, 'X')); p.pipe([(0, -.08, 1.40), (0, -.01, 1.52)], .060, cl, seg=16)
    o = p.place(); o.modifiers.clear(); name = 'ex_bikeroad' if road else 'ex_bike'; o.name = o.data.name = name; o['front'] = 0.; print(name, 'triangles', sum(len(f.vertices) - 2 for f in o.data.polygons), [round(q, 2) for q in o.dimensions])


bike(False); bike(True); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
if os.environ.get('LOOK'):
    sc = kit.setup((.55, .57, .60), 0.); r = sc.render; r.resolution_x, r.resolution_y = 900, 640; sc.cycles.samples = 40; bpy.data.objects['ex_bikeroad'].location.x = 1.6; p = Part('g'); p.box((12, 12, .02), (0, 0, -.01), plain(col=(.30, .30, .31), rough=.5), 0); p.area((-3, 3, 5), (0, 0, .5), 3, 900); p.area((4, -3, 4), (0, 0, .5), 2, 500); p.place()
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
    for i, (e, t) in enumerate((((-2.6, 1.9, 1.2), (.0, 0, .6)), ((-2.6, -2.4, 1.6), (.3, 0, .7)))): kit.camera(e, t, 34, 900 / 640); r.filepath = os.environ['LOOK'] + str(i) + '.png'; bpy.ops.render.render(write_still=True)

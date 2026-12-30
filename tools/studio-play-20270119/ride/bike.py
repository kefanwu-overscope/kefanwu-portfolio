# The motorbike: a plain sport tourer, ours from the first number to the last (no brand's bike was measured or copied).
#   blender -b --factory-startup -P bike.py -- [--look]          (build() is used by pack.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z
X, Y, UP = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))

def both(o): return [o, mirror(o)]
def beam(name, stuff, path, w, h, n=14, r=.35, bone='body', up=(0, 0, 1), smooth=40, sides=3):       # a swept bar with round corners: w across, h along `up`
    P = spline(path, n); P, F = frames(P, up); m = len(P); W = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(w)), w) if hasattr(w, '__len__') else np.full(m, w); H = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(h)), h) if hasattr(h, '__len__') else np.full(m, h); rows = []
    for p, a, b, (t, u, v) in zip(P, W, H, F):
        c = rounded([(-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2)], min(a, b) * r, sides); rows.append([p + v * q[0] + u * q[1] for q in c])
    return grid(name, stuff, rows, True, True, bone, smooth)
def arc_shell(name, stuff, axle, r, half, a0, a1, bone, drop=.35, thick=.003, n=22, m=9, tip=.72, skirt=0):  # a mudguard: angles from straight ahead, upwards, in degrees
    rows = []
    for k, a in enumerate(np.linspace(math.radians(a0), math.radians(a1), n)):
        e = min(k, n - 1 - k) / (n - 1) * 2; f = tip + (1 - tip) * min(1, (e * 3.2)) ** .6; w = half * f; row = []
        for q in np.linspace(-1, 1, m): c = r - half * drop * abs(q) ** 2.6 * (1.0 + skirt); row.append(axle + V((q * w, math.cos(a) * c, math.sin(a) * c)))
        rows.append(row)
    o = grid(name, stuff, rows, bone=bone, smooth=45); modify(o, 'SOLIDIFY', thickness=thick, offset=-1, use_even_offset=True); recalc(o); return done(o, None, bone, 45)

def part_colours(o, a, b, below, line=None, w=.007):                          # the faces under the line a-b (y, z) get another stuff, with a fine line between
    d = V((0, b[0] - a[0], b[1] - a[1])).normalized(); n = V((0, -d.z, d.y)); p = V((0, *a)); bm = bmesh.new(); bm.from_mesh(o.data)
    for q in ((0,) if line is None else (0, w)): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p + n * q, plane_no=n)
    k = len(o.data.materials); o.data.materials.append(material(below)); line and o.data.materials.append(material(line))
    for f in bm.faces: h = (f.calc_center_median() - p).dot(n); f.material_index = k if h < 0 else k + 1 if line and h < w else f.material_index
    bm.to_mesh(o.data); bm.free(); o.data.set_sharp_from_angle(angle=math.radians(o['smooth'])); return o

def onto(name, stuff, rows, base, off, way=(0, -1, 0)):                     # points (x, z) laid on a part from ahead
    t = BVHTree.FromPolygons([v.co.copy() for v in base.data.vertices], [list(p.vertices) for p in base.data.polygons]); w = V(way); G = []
    for r in rows:
        g = []
        for x, z in r: c, n, i, d = t.ray_cast(V((x, 0, z)) - w * 3, w); c = c or V((x, .78, z)); g.append(c - w * off)
        G.append(g)
    o = grid(name, stuff, G, smooth=60)
    if o.data.polygons[0].normal.dot(w) > 0: o.data.flip_normals()
    return o

def wheel(front):
    A = Z.AXLE_F if front else Z.AXLE_R; r, w = (Z.R_FRONT, Z.W_FRONT) if front else (Z.R_REAR, Z.W_REAR); bone = 'wheelF' if front else 'wheelR'; out = []; hw = w / 2; n = 72
    mid, up = (.2545, r - .2545) if front else (.268, r - .268); prof = []
    for a in np.linspace(-90, 90, 19): prof.append((hw * math.sin(math.radians(a)), mid + up * math.cos(math.radians(a)) ** .92 if abs(a) < 89.9 else mid))
    bead = .052 if front else .068
    side_ = [(hw * .985, mid - .010), (hw * .93, mid - .022), (hw * .84, .228), (bead, .2195)]
    run = [0]
    for p, q in zip(prof, prof[1:]): run.append(run[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    half = run[-1] / 2; round_ = (17 if front else 18) * .11
    out.append(lathe(f'{bone} tread', 'tread', prof, n, A, X, bone, 60, uv=lambda i, k: (k / n * round_, 1 + run[min(i, len(run) - 1)] - half)))
    for s in (-1, 1):
        p = [(s * x, q) for x, q in [(hw, mid), *side_]]; o = lathe(f'{bone} sidewall', 'sidewall', p if s < 0 else p, n, A, X, bone, 60); recalc(o); out.append(o)
        for rr, x in ((mid - .012, hw * .985), (mid - .020, hw * .945)): out.append(lathe(f'{bone} ring', 'sidewall', [(s * (x - .001), rr + .0016), (s * (x + .0012), rr), (s * (x - .003), rr - .0016)], 48, A, X, bone, 80))
    # rim: barrel with lips, five pairs of spokes, hub
    b = bead - .001; rim = [(-b, .2195), (-b - .004, .2285), (-b - .008, .2280), (-b - .008, .2215), (-b + .004, .2110), (-b * .55, .2010), (b * .55, .2010), (b - .004, .2110), (b + .008, .2215), (b + .008, .2280), (b + .004, .2285), (b, .2195)]
    out.append(recalc(lathe(f'{bone} rim', 'cast', rim, 60, A, X, bone, 32)))
    hub = .040 if front else .052; out.append(lathe(f'{bone} hub', 'cast', [(-hub, 0), (-hub, .026), (-hub * .8, .034), (hub * .8, .034), (hub, .026), (hub, 0)], 28, A, X, bone, 30))
    for k in range(5):
        for s in (-1, 1):
            a0, a1 = 2 * math.pi * k / 5 + s * .10, 2 * math.pi * k / 5 + s * .27; f = lambda a, q, x=0: A + V((x, math.cos(a) * q, math.sin(a) * q)); am = a0 * .55 + a1 * .45
            out.append(beam(f'{bone} spoke', 'cast', [f(a0, .028), f(am, .110), f(a1, .206)], [.034, .024, .020], [.022, .015, .019], 7, .32, bone, up=tuple(f(a0 + math.pi / 2, 1) - A), sides=2))
    ring = lambda x, ri, ro, th, name, m=60: lathe(name, 'disc', [(x - th / 2, ri), (x - th / 2, ro), (x + th / 2, ro), (x + th / 2, ri), (x - th / 2, ri)], m, A, X, bone, 30, uv=lambda i, k: (k / m * 2 * math.pi, [ri, ro, ro, ri, ri][i]))
    if front:
        for s in (-1, 1):
            out.append(ring(s * .066, .118, .160, .005, 'front disc')); win = [rounded([(math.cos(b + e) * q, math.sin(b + e) * q) for e, q in ((-.20, .056), (.20, .056), (.40, .104), (.0, .109), (-.40, .104))], .010, 3) for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)]; out.append(plate('disc carrier', 'black', circle(.1205, 50), .005, A + V((s * .0655, 0, 0)), Y, UP, [circle(.030, 18), *win], .001, bone, steps=1))
            out.append(lathe('disc hub', 'black', [(s * .040, .046), (s * .064, .044), (s * .064, .030)], 28, A, X, bone, 30)); recalc(out[-1])
            for k in range(10): a = 2 * math.pi * k / 10; out.append(bolt('disc rivet', A + V((s * .0685, math.cos(a) * .119, math.sin(a) * .119)), X * s, .006, .002, 'machined', bone, 8))
    else:
        out.append(ring(.098, .070, .112, .005, 'rear disc', 48)); out.append(lathe('rear disc carrier', 'black', [(.060, .030), (.092, .045), (.098, .074), (.094, .074), (.086, .044), (.056, .030)], 36, A, X, bone, 30)); recalc(out[-1])
        teeth = []; m = 43
        for k in range(m * 4): a = 2 * math.pi * k / (m * 4); teeth.append((math.cos(a) * (.1065 if k % 4 in (0, 1) else .1000), math.sin(a) * (.1065 if k % 4 in (0, 1) else .1000)))
        holes = [circle(.013, 12, (math.cos(a) * .078, math.sin(a) * .078)) for a in np.linspace(0, 2 * math.pi, 5, endpoint=False) + .3]
        out.append(plate('sprocket', 'steel', teeth, .006, A + V((-.107, 0, 0)), Y, UP, [circle(.040, 20), *holes], .0006, bone, steps=1)); out.append(lathe('sprocket carrier', 'cast', [(-.050, .030), (-.080, .058), (-.103, .058), (-.103, .030)], 32, A, X, bone, 30))
        for k in range(5): a = 2 * math.pi * k / 5 + .3 + math.pi / 5; out.append(bolt('sprocket nut', A + V((-.110, math.cos(a) * .052, math.sin(a) * .052)), -X, .0075, .006, 'machined', bone, 6))
    a = 1.1; out.append(tube(f'{bone} valve', 'black', [A + V((0, math.cos(a) * .202, math.sin(a) * .202)), A + V((.012, math.cos(a) * .172, math.sin(a) * .172))], .003, 6, 3, bone))
    return out

def rear():
    out = []; A = Z.AXLE_R
    b = beam('swingarm', 'alloy', [(.112, -.120, .402), (.139, -.24, .398), (.142, -.45, .368), (.138, -.62, .334), (.134, -.775, .312)], [.034, .038, .034, .030, .028], [.070, .088, .074, .058, .050], 16, .28, 'swing'); out += both(b)
    out.append(beam('swingarm bridge', 'alloy', [(-.13, -.285, .405), (0, -.268, .425), (.13, -.285, .405)], [.10, .085, .10], [.060, .075, .060], 9, .3, 'swing')); out.append(tube('swingarm pivot', 'machined', [(-.150, -.155, .400), (.150, -.155, .400)], .014, 14, 2, 'swing'))
    for s in (-1, 1):
        out.append(box('axle block', 'machined', (.012, .046, .034), A + V((s * .156, .004, 0)), .003, bone='swing')); out.append(lathe('axle nut', 'steel', [(s * .160, .015), (s * .172, .015), (s * .174, .012), (s * .174, .008), (s * .168, .008), (s * .168, 0)], 6, A, X, 'swing', 20)); recalc(out[-1])
        out.append(tube('axle', 'machined', [A + V((s * .04, 0, 0)), A + V((s * .158, 0, 0))], .0125, 12, 2, 'swing')); out.append(bolt('adjuster', A + V((s * .137, -.052, 0)), -Y, .006, .012, 'machined', 'swing', 6))
    # chain: a band with the links drawn on it, round both sprockets; its guard
    c0, c1, r0, r1 = V((-.107, *Z.SPROCKET[1:])), A + V((-.107, 0, 0)), .0385, .1075; d = (c1 - c0); L = d.length; way = math.atan2(d.z, d.y); tilt = math.asin((r1 - r0) / L); pts = []
    for a in np.linspace(way + math.pi / 2 + tilt, way - math.pi / 2 - tilt + 0, 26): pts.append(c1 + V((0, math.cos(a), math.sin(a))) * r1)
    for a in np.linspace(way - math.pi / 2 - tilt, way - math.pi * 1.5 + tilt, 12): pts.append(c0 + V((0, math.cos(a), math.sin(a))) * r0)
    P = np.array([tuple(p) for p in pts]); sag = []
    P = np.vstack([P, P[:1]]); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; m = 110; at = np.linspace(0, s_[-1], m + 1); C = np.stack([np.interp(at, s_, P[:, k]) for k in range(3)], 1); rows, along = [], at
    for i in range(m + 1):
        t = C[(i + 1) % m] - C[(i - 1) % m]; t /= np.linalg.norm(t); u = np.array([0, -t[2], t[1]]); w = (.0085, .0068); rows.append([C[i] + X * 0 + np.array([x * w[0], 0, 0]) + u * z * w[1] for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))])
    o = grid('chain', 'chain', rows, bone='swing', smooth=30, uv=lambda i, k: (along[i], [1, 2, 3, 4, 5][k] * .0136 if k < 4 else .0680)); recalc(o); out.append(o)
    a = c0 + V((0, -.09, .066)); b = c1 + V((0, .05, r1 + .024)); out.append(beam('chain guard', 'plastic', [a, a.lerp(b, .5) + V((0, 0, .006)), b + V((0, -.02, 0)), b + V((0, -.12, -.026))], [.034, .036, .036, .030], [.020, .034, .034, .014], 14, .22, 'swing'))
    out.append(arc_shell('rear hugger', 'plastic', A, .336, .098, 14, 112, 'swing', .42, .003, 22, 11, .80)); out += both(beam('hugger arm', 'plastic', [(.092, -.432, .484), (.118, -.442, .440), (.139, -.455, .396)], .026, .009, 6, .3, 'swing'))
    out.append(beam('rear caliper', 'cast', [A + V((.100, .070, .098)), A + V((.100, .108, .055))], .048, .046, 5, .3, 'swing', up=(0, .7, .7))); out.append(beam('caliper hanger', 'cast', [A + V((.122, 0, .02)), A + V((.122, .05, .062)), A + V((.120, .10, .070))], .010, .034, 6, .3, 'swing'))
    out.append(tube('rear brake hose', 'rubber', [A + V((.110, .095, .100)), (.120, -.50, .425), (.125, -.32, .455), (.120, -.18, .470)], .0042, 6, 12, 'swing'))
    return out

def front():
    out = []; ax = Z.STEER; off = .0355
    foot, low, high, top = Z.AXLE_F, Z.on_steer(.545, off), Z.on_steer(.470, off), Z.on_steer(.965, off)
    for s in (-1, 1):
        x = X * s * .1035
        out.append(tube('fork tube', 'chrome', [foot + ax * .055 + x, Z.on_steer(.60, off) + x], .0215, 18, 2, 'fork', False)); out.append(tube('fork leg', 'black', [high + x, Z.on_steer(.70, off) + x, top + x], [.0275, .0275, .0265], 20, 4, 'steer')); out.append(lathe('fork seal', 'rubber', [(-.004, .024), (-.004, .029), (.010, .029), (.012, .0275)], 20, high + x, tuple(ax), 'steer', 40)); recalc(out[-1])
        out.append(box('fork foot', 'cast', (.040, .062, .120), foot + ax * .018 + x + V((0, -.004, 0)), .012, (-Z.RAKE * -1 * 1.0, 0, 0), 2, 'fork')); out.append(lathe('fork cap', 'gold', [(0, .0262), (.004, .0262), (.006, .022), (.006, .012), (.016, .010), (.017, 0)], 18, top + x, tuple(ax), 'steer', 30))
        back = V((0, -math.cos(Z.RAKE), -math.sin(Z.RAKE))); c = foot + ax * .128 + x * (.066 / .1035) + back * .062
        out.append(box('front caliper', 'cast', (.074, .058, .118), c + X * s * .010, .012, (Z.RAKE, 0, 0), 3, 'fork')); out.append(box('caliper bridge', 'black', (.050, .066, .070), c + X * s * .010, .010, (Z.RAKE, 0, 0), 2, 'fork'))
        for h in (-.04, .04): out.append(bolt('caliper bolt', c + ax * h + X * s * .047, X * s, .0065, .004, 'machined', 'fork', 8))
        out.append(tube('front brake hose', 'rubber', [c + ax * .06 + back * .01, c + ax * .20 + back * .035 + X * s * .02, Z.on_steer(.60, -.03) + X * s * .085, Z.on_steer(.80, -.035) + X * s * .03], .0042, 6, 12, 'steer')); out.append(lathe('axle end', 'machined', [(s * .122, .016), (s * .128, .016), (s * .130, .013), (s * .130, .008), (s * .124, .008), (s * .124, 0)], 14, foot, X, 'fork', 30)); recalc(out[-1])
    out.append(tube('front axle', 'machined', [foot - X * .125, foot + X * .125], .0115, 12, 2, 'fork'))
    out.append(arc_shell('front mudguard', 'paint', Z.AXLE_F, .3225, .069, 38, 152, 'fork', .52, .003, 22, 11, .74)); out += both(beam('mudguard arm', 'plastic', [Z.AXLE_F + V((.064, -.040, .285)), Z.AXLE_F + V((.088, -.075, .235)), Z.AXLE_F + V((.094, -.085, .185))], .016, .040, 6, .3, 'fork'))
    for z, t, y in ((.800, .034, 0), (.955, .024, 0)):                              # the two clamps
        c = Z.on_steer(z, .012); hx = [(-.135, -.004), (-.125, .055), (-.075, .062), (-.040, .030), (.040, .030), (.075, .062), (.125, .055), (.135, -.004), (.050, -.036), (-.050, -.036)]
        out.append(plate('fork clamp', 'cast', rounded(hx, .014, 3), t, c, X, tuple(V((0, math.cos(Z.RAKE), math.sin(Z.RAKE)))), (), .003, 'steer'))
    out.append(lathe('stem nut', 'machined', [(0, .019), (.012, .019), (.014, .016), (.014, .008), (.004, .008), (.004, 0)], 6, Z.on_steer(.968, .0), tuple(ax), 'steer', 20)); out.append(tube('head tube', 'alloy', [Z.on_steer(.815), Z.on_steer(.94)], .036, 20, 2, 'body'))
    # handlebar, grips, levers, switches, reservoirs, mirrors on the bar's fairing side
    for s in (-1, 1):
        f = lambda p: V((s * p[0], p[1], p[2])); g, w = Z.GRIP[s], Z.GRIP_WAY[s]; inner, outer = g - w * .066, g + w * .062
        out.append(tube('bar', 'black', [f((.060, .372, .985)), f((.088, .372, 1.022)), f((.140, .366, 1.052)), inner - w * .06, inner, outer], .0112, 14, 18, 'steer')); out.append(lathe('bar riser', 'cast', [(0, .021), (.030, .021), (.040, .017), (.052, .017), (.054, 0)], 16, f((.066, .372, .962)), (0, -.1, 1), 'steer', 30))
        n = 14; out.append(tube('grip', 'rubber', [inner + w * (.128 * k / n) for k in range(n + 1)], [.0158, .0168] + [.0160, .0166] * 5 + [.0168, .0172, .0150], 16, 0, 'steer')); out.append(lathe('bar end', 'machined', [(0, .010), (.004, .0165), (.030, .0165), (.036, .0135), (.037, 0)], 16, outer, tuple(w), 'steer', 30))
        k = inner - w * .022; out.append(beam('switches', 'plastic', [k - w * .020, k + w * .020], .034, .044, 4, .35, 'steer')); out.append(box('switch', 'rubber', (.014, .008, .010), k + V((0, -.021, .012)), .002, bone='steer'))
        out.append(box('switch red' if s > 0 else 'switch grey', 'reflector' if s > 0 else 'alloy', (.012, .007, .012), k + V((-s * .010, -.021, -.006)), .002, bone='steer'))
        q = k - w * .034 + V((0, .034, .004)); out.append(beam('lever clamp', 'black', [k - w * .030, q], .026, .024, 4, .35, 'steer')); out.append(beam('lever', 'machined', [q + w * .008, q + w * .055 + V((0, .010, 0)), q + w * .115 + V((0, .004, -.003)), q + w * .165 + V((0, -.004, -.006)), q + w * .182 + V((0, .000, -.006))], [.016, .012, .011, .011, .014], [.011, .010, .010, .010, .013], 14, .42, 'steer'))
        if s > 0: out.append(lathe('reservoir', 'plastic', [(0, .012), (.004, .019), (.030, .020), (.032, .021), (.038, .021), (.040, .017), (.040, 0)], 16, q + V((s * .000, .006, .014)), (0, 0, 1), 'steer', 30))
        out.append(tube('line', 'rubber', [q + V((-s * .012, .016, .002)), f((.13, .44, 1.03)), f((.06, .43, .95)), f((.03, .40, .86))], .0040, 6, 12, 'steer'))
        # mirrors
        root, mid_, head = f((.168, .520, 1.045)), f((.300, .490, 1.130)), f((.392, .462, 1.190)); out.append(tube('mirror arm', 'black', [root, f((.215, .515, 1.085)), mid_, f((.350, .474, 1.166))], [.013, .009, .0085, .010], 10, 12))
        t = Matrix.Rotation(-s * .20, 3, 'Z') @ Matrix.Rotation(.10, 3, 'X'); face = rounded([(-.074, -.030), (-.050, -.040), (.060, -.036), (.076, -.012), (.070, .034), (.030, .043), (-.056, .040), (-.076, .014)], .022, 4)
        rows = []
        for d_, k_ in ((-.0135, .955), (-.012, 1.0), (.006, 1.02), (.020, .93), (.032, .72), (.040, .40), (.0425, .08)): rows.append([head + t @ V((s * p[0] * k_, d_, p[1] * k_)) for p in face])
        o = grid('mirror shell', 'black', rows, True, True, smooth=50); recalc(o); out.append(o); o = grid('mirror glass', 'mirror', [[head + t @ V((s * p[0] * k_, -.0142 - .0008 * (1 - k_), p[1] * k_)) for p in face] for k_ in (.90, .45, .02)], True, False, smooth=60); recalc(o); out.append(o)
        if o.data.polygons[0].normal.y > 0: o.data.flip_normals()
    return out

def engine():
    out = []; b = lambda *a, **k: out.append(box(*a, **k))
    b('crankcase', 'cast', (.290, .400, .190), (0, .075, .365), .030, segments=3); b('gearbox', 'cast', (.235, .200, .120), (0, -.050, .480), .024); b('sump', 'black', (.190, .270, .110), (0, .110, .228), .022, taper=(1.12, 1.1)); b('sump rib', 'black', (.150, .012, .030), (0, .11, .176), .003)
    t = (-.30, 0, 0); b('cylinders', 'cast', (.330, .165, .160), (0, .205, .525), .012, t)
    for k in range(4): b('cylinder rib', 'cast', (.340, .178, .007), (0, .182 + k * .0105, .478 + k * .034), .002, t)
    b('head', 'cast', (.350, .180, .085), (0, .243, .640), .010, t); b('cam cover', 'black', (.335, .165, .062), (0, .264, .708), .020, t, 3)
    for s in (-1, 1):
        for y in (-.06, .06): out.append(bolt('cam bolt', V((s * .150, .271 + y, .738 + y * .30)), (0, .30, .95), .0075, .006, 'machined', sides=8))
    cover = lambda name, y, z, r, x0, x1, s, stuff='cast': out.append(recalc(lathe(name, stuff, [(s * x0, r), (s * (x1 - .016), r), (s * (x1 - .006), r * .95), (s * x1, r * .84), (s * (x1 - .002), r * .62), (s * (x1 + .004), r * .58), (s * (x1 + .004), 0)], 36, (0, y, z), X, smooth=26)))
    cover('clutch cover', .000, .372, .092, .12, .200, 1); cover('timing cover', .190, .350, .062, .12, .182, 1, 'black'); cover('dynamo cover', .185, .358, .080, .12, .192, -1); cover('starter cover', .030, .335, .050, .12, .172, -1, 'black')
    for y, z, r, x, s, m in ((0, .372, .086, .186, 1, 9), (.19, .35, .057, .168, 1, 6), (.185, .358, .074, .178, -1, 8)):
        for k in range(m): a = 2 * math.pi * k / m + .3; out.append(bolt('cover bolt', V((s * x, y + math.cos(a) * r, z + math.sin(a) * r)), X * s, .0055, .005, 'machined', sides=6))
    out.append(plate('sprocket cover', 'plastic', rounded([(-.075, -.055), (.055, -.062), (.080, .010), (.040, .070), (-.050, .066), (-.085, .010)], .022), .020, (-.136, -.075, .420), -Y, UP, [circle(.006, 8, (-.02 + .028 * k, .02 - .022 * k)) for k in range(3)], .004))
    # exhaust: four headers, collector, link pipe, silencer on the right
    for x in (-.123, -.041, .041, .123): out.append(tube('header', 'burnt', [(x, .318, .612), (x * .98, .385, .585), (x * .92, .432, .490), (x * .78, .418, .330), (x * .50, .330, .205), (x * .32, .200, .158), (x * .22, .080, .152)], .0185, 12, 20)); out.append(box('header flange', 'steel', (.062, .010, .042), (x, .326, .612), .003, (-.3, 0, 0)))
    out.append(tube('collector', 'burnt', [(.0, .110, .152), (.010, .02, .158), (.050, -.09, .180), (.112, -.200, .222), (.172, -.330, .292), (.205, -.420, .350)], [.044, .040, .027, .0255, .0255, .0265], 14, 24))
    P = [(.205, -.415, .347), (.209, -.450, .360), (.213, -.490, .375), (.2225, -.660, .438), (.2305, -.810, .494), (.2325, -.850, .509)]; R = [.030, .046, .051, .053, .052, .050]
    out.append(tube('silencer', 'steel', P[1:5], R[1:5], 28, 14, flat=1.24, caps=False)); out.append(tube('silencer front', 'black', [P[0], (.207, -.432, .3532), P[1], (.211, -.470, .3675)], [.029, .039, .0475, .0515], 28, 5, flat=1.24)); out.append(tube('silencer band', 'black', [(.2206, -.625, .4250), (.2215, -.642, .4313)], .0548, 28, 2, flat=1.235))
    e = V((.2304, -.808, .4932)); w = (V(P[5]) - V(P[4])).normalized(); u = UP - w * w.z; u.normalize(); v = w.cross(u); rows = []
    for d, r in ((0, .0530), (.020, .0535), (.040, .0505), (.052, .0420), (.054, .0290), (.050, .0270), (.012, .0262), (.010, .0)): rows.append([e + w * d + (u * math.cos(a) * (1.24 if r > .035 else 1.0) + v * math.sin(a)) * max(r, .0004) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)])
    o = grid('silencer cap', 'black', rows, True, False, smooth=30); recalc(o); o.data.materials.append(material('dark')); o.data.materials.append(material('machined'))
    for p in o.data.polygons: d = (p.center - e); q = d.dot(w); rr = (d - w * q).length; p.material_index = 1 if rr < .0262 and q < .049 else 2 if rr < .0300 and q > .045 else 0
    out.append(o); out.append(beam('silencer hanger', 'black', [(.175, -.555, .600), (.194, -.600, .535), (.208, -.632, .486)], .008, .030, 6, .3, up=(0, 1, .3)))
    # radiator
    t = (.22, 0, 0); b('radiator core', 'fins', (.300, .026, .235), (0, .482, .500), .002, t); b('radiator frame top', 'black', (.330, .034, .020), (0, .508, .616), .006, t); b('radiator frame foot', 'black', (.330, .034, .020), (0, .456, .384), .006, t)
    for s in (-1, 1): b('radiator tank', 'black', (.028, .036, .245), (s * .160, .482, .500), .008, t); out.append(tube('coolant hose', 'rubber', [(s * .150, .465, .59 if s > 0 else .41), (s * .165, .40, .60 if s > 0 else .40), (s * .160, .31, .60 if s > 0 else .40), (s * .13, .24, .58 if s > 0 else .40)], .015, 10, 10))
    out.append(lathe('oil filter', 'black', [(0, .034), (.060, .034), (.068, .030), (.070, .012), (.070, 0)], 20, (.02, .270, .262), (0, 1, .05), smooth=30))
    return out

def chassis():
    out = []
    out += both(beam('frame spar', 'alloy', [(.040, .392, .892), (.088, .330, .868), (.128, .190, .764), (.150, .050, .672), (.150, -.070, .565), (.140, -.140, .440), (.132, -.150, .305)], [.040, .038, .034, .032, .034, .038, .036], [.105, .100, .088, .086, .092, .100, .070], 26, .17)); out += both(beam('engine hanger', 'alloy', [(.142, .180, .770), (.158, .210, .700), (.166, .215, .640)], .020, .060, 7, .3, up=(0, 1, 0)))
    for s in (-1, 1): out.append(bolt('engine bolt', V((s * .176, .215, .650)), X * s, .011, .008, 'machined', sides=6)); out.append(lathe('pivot cap', 'machined', [(s * .158, .021), (s * .164, .021), (s * .167, .017), (s * .167, .009), (s * .162, .009), (s * .162, 0)], 18, Z.PIVOT, X, smooth=30)); recalc(out[-1])
    out.append(box('frame bridge', 'alloy', (.27, .05, .07), (0, -.150, .310), .012)); out += both(tube('subframe', 'black', [(.140, -.110, .640), (.128, -.30, .720), (.108, -.55, .800), (.080, -.82, .860)], .0125, 10, 14)); out += both(tube('subframe stay', 'black', [(.138, -.150, .480), (.132, -.30, .620), (.112, -.50, .775)], .011, 10, 10))
    out.append(tube('damper', 'black', [(0, -.120, .455), (0, -.075, .715)], .021, 14, 2)); n = 90; a = np.linspace(0, 2 * math.pi * 6.5, n); w = V((0, .045, .26)).normalized(); u = X; v = w.cross(u); out.append(tube('spring', 'machined', [V((0, -.112, .50)) + w * (.17 * k / (n - 1)) + (u * math.cos(q) + v * math.sin(q)) * .031 for k, q in enumerate(a)], .0052, 6, 0))
    # pegs, their plates, pedal and lever
    for s in (-1, 1):
        f = lambda p: V((s * p[0], p[1], p[2])); p = Z.PEG[s]; tri = rounded([(-.055, -.060), (.040, -.075), (.070, -.010), (.030, .125), (-.030, .150), (-.075, .060)], .018); out.append(plate('peg plate', 'cast', [(a, c) for a, c in tri], .010, f((.156, -.215, .385)), -Y, UP, [rounded([(-.030, .010), (.022, .000), (.008, .075), (-.030, .085)], .010)], .002))
        out.append(tube('peg', 'machined', [f((.160, p.y, p.z)), f((.176, p.y, p.z)), f((.262, p.y - .006, p.z + .002))], [.012, .0095, .0095], 10, 6)); out.append(beam('peg rubber', 'rubber', [f((.182, p.y, p.z + .006)), f((.262, p.y - .006, p.z + .008))], .026, .016, 6, .3)); out.append(plate('heel guard', 'black', rounded([(-.050, -.060), (.050, -.050), (.040, .050), (-.030, .062)], .018), .003, f((.163, -.292, .452)), -Y, UP, (), .001))
        out.append(beam('pedal' if s > 0 else 'shifter', 'machined', [f((.168, -.235, .335)), f((.185, -.17, .322)), f((.192, -.10, .328))], .010, .015, 8, .35)); out.append(tube('pedal pad', 'rubber' if s < 0 else 'machined', [f((.180, -.095, .330)), f((.222, -.095, .332))], .009, 10, 3))
        out.append(beam('rear peg hanger', 'cast', [f((.112, -.42, .720)), f((.150, -.47, .640)), f((.165, -.50, .560))], [.014, .012, .014], [.050, .036, .030], 9, .3, up=(0, 1, 0))); out.append(beam('rear peg', 'rubber', [f((.172, -.500, .562)), f((.182, -.545, .600)), f((.186, -.575, .626))], .020, .018, 5, .35))
    out.append(tube('side stand', 'black', [(-.150, -.060, .245), (-.175, -.20, .215), (-.180, -.335, .218)], .0105, 8, 6)); out.append(tube('shift rod', 'machined', [(-.182, -.170, .322), (-.168, -.05, .40)], .004, 6, 2))
    return out

def bodywork():
    out = []; full = lambda half: [(-x, y, z) for x, y, z in half] + [(x, y, z) for x, y, z in half[::-1][1:]]
    T = [(-.125, [(.082, .786), (.087, .803), (.076, .822), (.045, .834), (0, .838)]), (-.030, [(.098, .772), (.109, .832), (.112, .892), (.068, .930), (0, .940)]), (.070, [(.118, .765), (.124, .850), (.150, .950), (.092, .999), (0, 1.010)]), (.175, [(.145, .770), (.158, .860), (.180, .958), (.108, 1.018), (0, 1.031)]), (.270, [(.158, .800), (.172, .872), (.180, .948), (.108, 1.006), (0, 1.018)]), (.345, [(.140, .845), (.150, .885), (.150, .935), (.085, .982), (0, .992)])]
    out.append(panel('tank', 'paint', [full([(x, y, z) for x, z in c]) for y, c in T], 30, 33, .003, across=np.linspace(0, 8, 29), smooth=40)); recalc(out[-1])
    out.append(lathe('filler ring', 'black', [(-.004, .052), (.006, .050), (.008, .046), (.008, .040), (.003, .038)], 32, (0, .130, 1.018), (0, -.10, 1), smooth=30)); out.append(lathe('filler cap', 'machined', [(.003, .038), (.009, .037), (.011, .030), (.008, .012), (.0085, 0)], 32, (0, .130, 1.018), (0, -.10, 1), smooth=30))
    for k in range(7): a = 2 * math.pi * k / 7; out.append(bolt('cap screw', V((math.cos(a) * .045, .130 + math.sin(a) * .045, 1.026 + .10 * math.sin(a) * .045)), (0, -.1, 1), .003, .002, 'screw', sides=6))
    S = [(-.060, [(.070, .796), (.074, .818), (.050, .836), (0, .840)]), (-.130, [(.104, .784), (.110, .806), (.078, .826), (0, .830)]), (-.220, [(.138, .776), (.144, .796), (.108, .813), (0, .812)]), (-.330, [(.160, .778), (.165, .798), (.122, .815), (0, .812)]), (-.410, [(.156, .796), (.160, .820), (.120, .840), (0, .838)]), (-.452, [(.146, .822), (.150, .854), (.112, .879), (0, .880)]), (-.540, [(.140, .842), (.145, .872), (.108, .896), (0, .899)]), (-.680, [(.124, .862), (.129, .888), (.094, .910), (0, .914)]), (-.780, [(.096, .884), (.099, .902), (.070, .917), (0, .920)]), (-.822, [(.070, .897), (.072, .908), (.050, .917), (0, .919)])]
    out.append(panel('seat', 'seat', [full([(x, y, z) for x, z in c]) for y, c in S], 44, 25, .004, smooth=60, flip=True)); recalc(out[-1])
    for q in (1.05, 5 - .05 + 0):                                                            # the seams of its cover
        L = [[catmull([p[d] for p in full([(x, y, z) for x, z in c])], [q * 1.0 if q < 3 else 6 - 1.05])[0] for d in range(3)] for y, c in S]; out.append(tube('seat seam', 'webbing', [V(p) + V((0, 0, .0004)) for p in L], .0016, 5, 40))
    C = [(-.080, [(.092, .800), (.106, .768), (.104, .716)]), (-.180, [(.122, .786), (.138, .746), (.130, .690)]), (-.300, [(.166, .782), (.180, .742), (.160, .682)]), (-.440, [(.163, .816), (.178, .776), (.155, .716)]), (-.600, [(.149, .856), (.161, .820), (.134, .766)]), (-.740, [(.123, .884), (.132, .852), (.104, .808)]), (-.860, [(.086, .908), (.092, .882), (.070, .848)]), (-.930, [(.058, .920), (.062, .899), (.048, .874)])]
    o = panel('tail panel', 'paint', [[(x, y, z) for x, z in c] for y, c in C], 34, 15, .003, across=np.linspace(0, 2, 15), smooth=26); recalc(o); part_colours(o, (-.080, .742), (-.930, .893), 'gloss', 'alloy', .0045); out += both(o)
    out.append(panel('tail tray', 'plastic', [[(-w, y, z1), (-w * .8, y, z0), (0, y, z0 - .006), (w * .8, y, z0), (w, y, z1)] for y, w, z0, z1 in ((-.22, .120, .650, .700), (-.44, .135, .690, .726), (-.62, .118, .742, .772), (-.80, .086, .806, .826), (-.915, .050, .858, .870))], 20, 13, .003, smooth=50)); recalc(out[-1])
    out.append(panel('tail top', 'plastic', [[(-w, y, z - .006), (0, y, z), (w, y, z - .006)] for y, w, z in ((-.812, .074, .922), (-.87, .080, .925), (-.935, .056, .926), (-.955, .046, .920))], 12, 9, .004, smooth=50)); recalc(out[-1])
    # brake light: a lens that wraps the tail's end, a dark frame round it
    f = lambda k, x, z, d=0: V((x * k, -.938 - .020 * (1 - (x / .075) ** 2) - d, .895 + z * k + .10 * abs(x) * .5)); W = np.linspace(-.066, .066, 17); o = grid('brake light', 'tail', [[f(1, x, z, d) for x in W] for z, d in ((-.013, -.006), (-.011, .002), (0, .005), (.011, .002), (.013, -.006))], smooth=60); recalc(o); out.append(o)
    if o.data.polygons[20].normal.y > 0: o.data.flip_normals()
    o = grid('brake light frame', 'gloss', [[f(1.0, x * 1.06, z, d) for x in W] for z, d in ((-.030, -.020), (-.026, -.002), (-.0135, .000), (-.0135, -.012), (.0135, -.012), (.0135, .000), (.024, -.002), (.028, -.020))], smooth=30); recalc(o); out.append(o)
    # grab rails, plate hanger, plate, indicators
    out += both(tube('grab rail', 'cast', [(.128, -.455, .822), (.160, -.505, .868), (.176, -.610, .902), (.166, -.750, .925), (.126, -.850, .934), (.076, -.893, .926), (.050, -.890, .905)], [.0105, .0115, .0115, .0115, .0115, .011, .010], 12, 28))
    out.append(beam('plate arm', 'plastic', [(0, -.800, .815), (0, -.900, .770), (0, -.965, .700), (0, -.985, .640)], [.085, .062, .050, .046], [.020, .016, .013, .012], 14, .3)); up = V((0, .30, .954)); n = V((0, -.954, .30)); c = V((0, -1.004, .592))
    out.append(plate('plate holder', 'plastic', rounded([(-.096, -.060), (.096, -.060), (.096, .062), (-.096, .062)], .010), .005, c - n * .0045, X, up, (), .001)); out.append(plate('number plate', 'plate', rounded([(-.089, -.051), (.089, -.051), (.089, .051), (-.089, .051)], .009), .0022, c, X, up, (), .0005)); r = rounded([(-.0845, -.0465), (.0845, -.0465), (.0845, .0465), (-.0845, .0465)], .007); r2 = rounded([(-.0829, -.0449), (.0829, -.0449), (.0829, .0449), (-.0829, .0449)], .006); out.append(plate('plate rim', 'black', r, .0006, c + n * .0013, X, up, [r2], .0001, steps=1))
    for x in (-.062, .062): out.append(bolt('plate screw', c + X * x + up * .033 + n * .001, n, .0050, .0022, 'machined', sides=8))
    out.append(box('plate lamp', 'black', (.060, .022, .016), c + up * .072 + n * .012, .004, (-.3, 0, 0))); out.append(box('reflector', 'reflector', (.080, .008, .028), c - up * .082 + n * .002, .003, (-.30, 0, 0)))
    for s in (-1, 1):
        out.append(tube('indicator stalk', 'rubber', [(s * .020, -.930, .738), (s * .070, -.940, .744), (s * .108, -.944, .746)], [.0085, .0065, .007], 8, 6)); o = box('indicator', 'black', (.066, .030, .030), (s * .138, -.944, .747), .010, segments=3); out.append(o); out.append(box('indicator lens', 'amber', (.056, .010, .022), (s * .138, -.9585, .747), .0045, segments=2))
    q = panel('side cover', 'plastic', [[(x, y, z) for x, z in c] for y, c in ((.080, [(.124, .775), (.130, .720), (.120, .650)]), (-.020, [(.106, .785), (.127, .728), (.120, .640)]), (-.110, [(.092, .800), (.112, .760), (.108, .680)]))], 10, 8, .003, smooth=40); recalc(q); out += both(q)
    # front: sides, lower insert, nose, lamps, screen, dash
    F = [(.775, [(.078, 1.002), (.104, .966), (.109, .936), (.105, .905), (.080, .868)]), (.680, [(.128, 1.038), (.169, .988), (.163, .938), (.162, .880), (.136, .812)]), (.560, [(.160, 1.046), (.214, .988), (.203, .916), (.210, .826), (.188, .690)]), (.440, [(.178, 1.028), (.238, .967), (.222, .888), (.236, .768), (.206, .545)]), (.330, [(.184, .992), (.233, .928), (.218, .852), (.234, .742), (.208, .548)]), (.205, [(.184, .944), (.206, .882), (.199, .826), (.212, .764), (.206, .690)])]
    o = panel('fairing', 'paint', [[(x, y + (d if y < .25 else 0), z) for (x, z), d in zip(c, (.050, .012, .0, .030, .085))] for y, c in F], 34, 22, .003, creases=(1, 3), smooth=22); recalc(o)
    for k in range(3): c = beam('slot', 'dark', [(.12, .462 - k * .050, .700 + k * .010), (.34, .462 - k * .050, .700 + k * .010)], .015, .105 - k * .012, 2, .45, up=(0, -.45, .9)); recalc(c); cut(o, c)
    done(o, None, 'body', 22); part_colours(o, (.205, .800), (.700, .845), 'gloss', 'alloy', .006); out += both(o)
    o = panel('fairing inside', 'dark', [[(x - .022, y, z) for x, z in c] for y, c in [(yy, cc[1:]) for yy, cc in F[2:5]]], 8, 6, 0); recalc(o); out += both(o)
    N = [(.868, [(.084, .768), (.045, .792), (0, .800)]), (.905, [(.108, .778), (.060, .815), (0, .828)]), (.957, [(.112, .772), (.062, .812), (0, .826)]), (.992, [(.088, .766), (.048, .782), (0, .788)])]
    nose = panel('nose', 'gloss', [full([(x, y, z) for x, y in c]) for z, c in N], 20, 21, .003, smooth=50); recalc(nose); out.append(nose)
    o = panel('nose top', 'paint', [[(-w * 1.0, y, z - .012), (0, y, z), (w, y, z - .012)] for y, w, z in ((.792, .080, 1.003), (.740, .108, 1.037), (.665, .134, 1.056), (.600, .152, 1.062))], 12, 13, .003, smooth=50); recalc(o); out.append(o)
    for s in (-1, 1):
        G = [[(s * x, z0 + (z1 - z0) * v + (x - .03) * .30) for x in np.linspace(.024, .096, 10)] for z0, z1 in ((.900, .926),) for v in np.linspace(0, 1, 6)]; o = onto('headlight', 'lens', G, nose, .0030); out.append(o)
        out.append(onto('lamp frame', 'dark', [[(s * x, z0 + (z1 - z0) * v + (x - .03) * .30) for x in np.linspace(.018, .101, 10)] for z0, z1 in ((.893, .933),) for v in np.linspace(0, 1, 5)], nose, .0012)); out.append(onto('day light', 'lens', [[(s * x, .940 + v * .006 + (x - .03) * .34) for x in np.linspace(.020, .104, 10)] for v in (0, 1)], nose, .0022))
    sc = [(1.040, [(.140, .612), (.085, .672), (0, .692)]), (1.140, [(.152, .515), (.090, .580), (0, .602)]), (1.235, [(.140, .436), (.082, .492), (0, .512)]), (1.300, [(.100, .398), (.060, .430), (0, .442)])]
    out.append(panel('windscreen', 'screen', [full([(x, y, z) for x, y in c]) for z, c in sc], 16, 17, .0035, smooth=60)); recalc(out[-1])
    out.append(panel('dash', 'plastic', [[(-w, y, z - .02), (-w * .5, y, z), (0, y, z + .004), (w * .5, y, z), (w, y, z - .02)] for y, w, z in ((.420, .165, .985), (.500, .160, 1.020), (.600, .140, 1.036))], 10, 13, .003, smooth=50)); recalc(out[-1])
    t = (-.62, 0, 0); out.append(box('display housing', 'black', (.182, .024, .112), (0, .505, 1.062), .008, (.55, 0, 0), 2)); out.append(box('display', 'display', (.160, .004, .090), (0, .4945, 1.0555), .002, (.55, 0, 0), 1))
    for s in (-1, 1):
        for y, z, x in ((.60, .930, .2115), (.33, .640, .2360), (.24, .880, .2105)): out.append(bolt('fairing screw', V((s * x, y, z)), X * s, .006, .003, 'screw', sides=8))
    return out

def build():
    parts = [*wheel(True), *wheel(False), *rear(), *front(), *engine(), *chassis(), *bodywork()]
    for o in parts:
        if any(m.name == 'screen' for m in o.data.materials): o['bone'] = 'body'
    return parts

if __name__ == '__main__':
    fresh(); parts = build(); total = 0; by = {}
    for o in parts: n = tris(o); total += n; by[o.name.split('.')[0]] = by.get(o.name.split('.')[0], 0) + n
    print('triangles', total, sorted(by.items(), key=lambda q: -q[1])[:28]); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'bike.blend'))
    if '--look' in sys.argv:
        m = material('screen').node_tree.nodes['Principled BSDF']; m.inputs['Transmission Weight'].default_value = 1; m.inputs['Roughness'].default_value = .02; m.inputs['Base Color'].default_value = (.5, .55, .6, 1)
        look(os.path.join(WORK, '../see'), {'bike-back': ((-.45, -1, .32), (0, -.2, .62), 1.7), 'bike-right': ((1, -.15, .15), (0, 0, .62), 2.3), 'bike-left': ((-1, .25, .15), (0, 0, .62), 2.3), 'bike-front': ((.55, 1, .3), (0, .1, .65), 1.9)}, (1400, 1000))

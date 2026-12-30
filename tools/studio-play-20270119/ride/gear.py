# What the rider wears besides the cloth of cloth.py: helmet, gloves, boots, the published bag with its hoses, straps, trims.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z
from sizes import V, TILT, worn, side

# ---- the published parts (worn.mjs)
WORN = json.load(open(os.path.join(WORK, 'worn.json'))); RAW = open(os.path.join(WORK, 'worn.bin'), 'rb').read(); HOSES = json.load(open(os.path.join(WORK, 'hoses.json')))
def part(name, stuff, bone='chest', only=None, keep=None, smooth=50):       # `keep`: a test on a triangle's middle, in the jacket's axes
    n = next(p for p in WORN['list'] if p['name'] == name); P = np.frombuffer(RAW, np.float32, n['points'] * 3, n['position']).reshape(-1, 3); T = np.frombuffer(RAW, np.uint32, n['count'], n['index']).reshape(-1, 3)
    if keep is not None: T = T[keep(P[T].mean(1))]
    used, back = np.unique(T, return_inverse=True); P = P[used]; T = back.reshape(-1, 3)
    o = obj(name, stuff, P, T, bone, smooth); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.to_mesh(o.data); bm.free(); move(o, TILT); return done(o, None, bone, smooth)
def islands(o):                                                               # its separate pieces, as lists of polygon numbers
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen = set(); out = []
    for f in bm.faces:
        if f.index in seen: continue
        stack, own = [f], []; seen.add(f.index)
        while stack:
            g = stack.pop(); own.append(g.index)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); stack.append(h)
        out.append(own)
    bm.free(); return out

def hose(side_, bone='chest', per=3, sides=16):                               # drawn anew on the published line: one wire wound round, film sagging between its turns; the corners follow the wire
    h = HOSES['hose']; c = HOSES[side_]; F = c['frames']; L = c['length']; pitch = h['pitch'] / 1000; turns = L / pitch; n = int(math.ceil(turns)) * per; rows = []
    for i in range(-per, n + 1):
        row = []
        for a in range(sides):
            s = min(1, max(0, (i / per + a / sides) / turns)); k = s * (len(F) - 1); k0 = min(len(F) - 2, int(k)); o, t, u, v = [np.array(p) * (1 - k + k0) + np.array(q) * (k - k0) for p, q in zip(F[k0], F[k0 + 1])]; f = 2 * math.pi * a / sides; q = (s * turns - a / sides) % 1; bump = max(0, 1 - min(q, 1 - q) / .20) ** .8; end = min(1, min(s, 1 - s) * L / .025); r = (h['valley'] + (h['crest'] - h['valley']) * bump * end) / 1000; row.append(tuple(o + (u * math.cos(f) + v * math.sin(f)) * r))
        rows.append(row)
    m = len(rows); o = grid(f'hose {side_}', 'hose', rows, True, False, bone, 80, uv=lambda i, k: (k / sides * .33, i / (m - 1) * L)); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.dissolve_degenerate(bm, dist=2e-4, edges=bm.edges); bm.to_mesh(o.data); bm.free(); recalc(o); o = done(move(o, TILT), None, bone, 80); o['slack'] = 0; return o

# ---- helmet: rings from the crown down, rolled in at its lower edge
RINGS = [(.1370, .002, .002, .002), (.1335, .030, .036, .040), (.124, .058, .066, .073), (.106, .080, .091, .101), (.080, .0985, .112, .125), (.045, .1155, .131, .146), (.005, .1250, .144, .159), (-.035, .1275, .153, .164), (-.070, .1245, .161, .160), (-.100, .1180, .1625, .147), (-.124, .1090, .154, .130), (-.138, .1005, .142, .118), (-.1405, .0935, .131, .109), (-.134, .0880, .121, .101), (-.110, .0860, .112, .097)]
def helmet_at(z, a, out=0.0):                                                 # a: angle from straight ahead, clockwise from above; z: height over the middle
    zs = [r[0] for r in RINGS][::-1]; w, f, b = (np.interp(z, zs, [r[k] for r in RINGS][::-1]) for k in (1, 2, 3)); return z, w, f, b
def ring_point(w, f, b, a, z, extra=0.0):
    s, c = math.sin(a), math.cos(a); l = f if c > 0 else b; p = 2.25 if c > 0 else 2.15; k = (abs(s / w) ** p + abs(c / l) ** p) ** (-1 / p); k += extra; return V((s * k, c * k, z))
def helmet():
    H = Z.HEAD; R = np.array(RINGS); d = np.r_[0, np.cumsum(np.hypot(np.diff(R[:, 0]), np.diff(R[:, 1])))]; q = np.linspace(0, d[-1], 46); C = [catmull(R[:, k], np.interp(q, d, np.arange(len(R)))) for k in range(4)]; n = 72; rows = []
    def shape(z, a):                                                          # what the moulded shell adds to the plain egg
        back = max(0, -math.cos(a)); x = math.sin(a); e = 0
        lip = max(0, 1 - ((z - .040) / .030) ** 2) if z < .040 else max(0, 1 - ((z - .040) / .075) ** 2); e += .0125 * lip * max(0, back - .45) / .55                                             # the spoiler at the back
        e += .0035 * math.exp(-((abs(x) - .42) / .10) ** 2) * max(0, min(1, (z - .02) / .06)) ; e -= .0045 * math.exp(-((z + .062) / .016) ** 2) * max(0, back - .30)                              # two ribs over the top; a groove above the neck roll
        e -= .0035 * math.exp(-((z + .030 + .04 * back) / .010) ** 2) * max(0, min(1, (abs(x) - .35) * 4)) * max(0, min(1, (.35 - math.cos(a)) * 1.6))
        return e
    for z, w, f, b in zip(*C): rows.append([tuple(H + ring_point(max(w, .001), max(f, .001), max(b, .001), 2 * math.pi * k / n, z, shape(z, 2 * math.pi * k / n))) for k in range(n)])
    o = grid('helmet', 'helmet', rows, True, False, 'head', 45); recalc(o); o.data.materials.append(material('helmetdark'))
    for p in o.data.polygons:                                                 # rolled lower edge and lining are dark
        if p.index // n > 34 or (H.z + -.108 > p.center.z): p.material_index = 1
    out = [o]
    def patch(name, stuff, a0, a1, zs, m, off, thick=0.0, k=9):               # a piece that lies on the shell; it is not made thinner later (`slack` 0)
        rows = [[tuple(H + ring_point(*helmet_at(z0 + (z1 - z0) * t, 0)[1:], a, z0 + (z1 - z0) * t, off + shape(z0 + (z1 - z0) * t, a))) for a, z0, z1 in [(a0 + (a1 - a0) * i / m, *zs((i / m) * 2 - 1)) for i in range(m + 1)]] for t in np.linspace(0, 1, k)]
        o = grid(name, stuff, rows, False, False, 'head', 50); recalc(o); f = o.data.polygons[len(o.data.polygons) // 2]
        if V(f.normal).dot(V(f.center) - H) < 0: o.data.flip_normals()
        if thick: modify(o, 'SOLIDIFY', thickness=thick, offset=-1, use_rim=True); done(o, None, 'head', 50)
        o['slack'] = 0; return o
    out.append(patch('visor', 'visor', -1.42, 1.42, lambda q: (-.046 + .030 * abs(q) ** 2.2, .058 - .034 * abs(q) ** 2.4), 26, .0052, .0046, 6)); out.append(patch('visor seal', 'helmetdark', -1.47, 1.47, lambda q: (-.052 + .031 * abs(q) ** 2.2, .064 - .034 * abs(q) ** 2.4), 26, .0026, .0060, 6))
    for s in (-1, 1): out.append(lathe('visor pivot', 'helmetdark', [(0, .020), (.004, .020), (.0062, .017), (.0066, 0)], 20, H + V((s * .1255, .026, .004)), (s, .10, .05), 'head', 40)); recalc(out[-1])
    # one wide outlet under the lip at the back, one slider over the visor, one at the chin
    out.append(patch('rear outlet', 'panel', math.pi - .25, math.pi + .25, lambda q: (.0125 + .003 * q * q + .0070 * abs(q) ** 9, .0265 + .003 * q * q), 18, .0014, 0, 3)); out.append(patch('outlet lip', 'helmet', math.pi - .31, math.pi + .31, lambda q: (.0255 + .003 * q * q, .0325 + .003 * q * q - .004 * q ** 4), 18, .0040, .004, 3))
    out.append(patch('brow slider', 'helmetdark', -.13, .13, lambda q: (.088, .098 - .003 * q * q), 8, .0036, .004, 3)); out.append(patch('chin vent', 'dark', -.24, .24, lambda q: (-.090 + .003 * abs(q), -.078), 10, .0012, 0, 3))
    rows = []
    for i, t in enumerate(np.linspace(0, 1, 12)):                             # the neck, in a knitted tube with a few folds
        p = Z.NECK.lerp(H + V((0, -.012, -.105)), t); rows.append([tuple(p + V((math.cos(a) * (.071 - .006 * t + .0022 * math.sin(i * 2.4 + 1.3 * math.sin(a))), math.sin(a) * (.074 - .004 * t + .0022 * math.sin(i * 2.4 + 1.7 * math.cos(a))), 0))) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)])
    o = grid('gaiter', 'gaiter', rows, True, False, 'head', 70); recalc(o); out.append(o); return out

# ---- hands and feet: dense forms; pack.py makes them light
def glove(s=1):
    g, w, up = Z.GRIP[s], Z.GRIP_WAY[s], V((0, 0, 1)); f = V((0, 1, 0)); f = (f - w * f.dot(w)).normalized(); wrist = Z.WRIST[s]; at = lambda a, b, c: g + w * a + f * b + up * c; P = []
    for k, (a, r) in enumerate(((-.036, .0118), (-.0125, .0122), (.0115, .0120), (.0345, .0108))):
        l = (1, 1.04, 1.0, .88)[k]; knuckle = at(a, .010, .036); P.append(capsule([wrist + w * (a * .55) + up * -.002, wrist.lerp(knuckle, .55) + up * .004 + w * a * .25, knuckle], [.0175, .0165, .0142], sides=14)); P.append(capsule([knuckle, at(a * 1.03, .010 + .031 * l, .020), at(a * 1.03, .010 + .024 * l, -.012), at(a * 1.0, -.004, -.026)], [.0138, r, r, r * .92], sides=14))
    P.append(capsule([wrist + w * -.018 + up * -.008, at(-.050, -.030, -.004), at(-.056, -.004, -.024), at(-.046, .020, -.024)], [.0170, .0150, .0125, .0115], sides=14)); e = (Z.ELBOW[s] - wrist).normalized(); P.append(capsule([wrist + (at(0, -.02, .02) - wrist) * .3, wrist + e * .070], [.0275, .0325], sides=20))
    o = voxel('glove', 'glove', P, .0024, 3, 'hand' + ('R' if s > 0 else 'L')); rows = []
    for i, b in enumerate(np.linspace(-1, 1, 9)): rows.append([tuple(at(a * .046, .002 + b * .021 - abs(a) * .004, .0535 - .012 * b * b - .008 * a * a + .0025 * math.cos(a * 9.4))) for a in np.linspace(-1, 1, 15)])
    k = grid('knuckle guard', 'guard', rows, bone=o['bone'], smooth=50); recalc(k); modify(k, 'SOLIDIFY', thickness=.004, offset=-1); done(k, None, o['bone'], 50)
    t = wrist + e * .012; u = up; strap = tube('wrist strap', 'panel', [t - e * .010, t + e * .012], .0345, 20, 2, o['bone'], False, .95); return [o, k, strap]
def boot(s=1):
    A = Z.ANKLE[s]; bone = 'foot' + ('R' if s > 0 else 'L'); turn = Matrix.Translation(V((A.x, A.y, .3595))) @ Matrix.Rotation(-s * math.radians(7), 4, 'Z') @ Matrix.Rotation(math.radians(-2.5), 4, 'X'); base = .024
    rows = []                                                                 # y from the ankle: half width inside, outside, top, how round
    for y, wi, wo, top in ((-.0800, .008, .008, .050), (-.0770, .022, .022, .072), (-.066, .031, .031, .100), (-.040, .036, .036, .122), (.000, .037, .038, .125), (.035, .036, .040, .106), (.070, .037, .044, .086), (.105, .041, .049, .072), (.140, .041, .049, .063), (.170, .036, .042, .054), (.192, .025, .028, .044), (.203, .008, .009, .034)):
        c = []
        for a in np.linspace(0, 2 * math.pi, 28, endpoint=False):
            x, z = math.cos(a), math.sin(a); w = (wo if x * s > 0 else wi); h = (top - base) / 2; c.append(turn @ V((np.copysign(abs(x) ** .78, x) * w, y, base + h + np.copysign(abs(z) ** .85, z) * h)))
        rows.append(c)
    foot = grid('foot', 'boot', rows, True, True); recalc(foot); shin = (Z.KNEE[s] - A).normalized(); shaft = capsule([A + V((0, .004, -.045)), A + shin * .02, A + shin * .13], [.0465, .0465, .056]); o = voxel('boot', 'boot', [foot, shaft], .0032, 5, bone); out = [o]
    line = [(-.079, .010), (-.070, .026), (-.045, .036), (0, .038), (.04, .040), (.08, .046), (.12, .051), (.155, .047), (.185, .032), (.204, .008)]; outline = [(w * s, y) for y, w in line] + [(-w * s * .90, y) for y, w in line[::-1]]
    if s < 0: outline = outline[::-1]
    for name, a, b, grow, keep in (('sole', .004, .025, 1.0, None), ('heel', -.010, .006, .97, lambda y: y < -.004), ('tread', -.004, .006, .95, lambda y: y > .050), ('welt', .0225, .0262, 1.035, None)):
        pts = [(x * grow, y) for x, y in outline if keep is None or keep(y)]; q = plate(name, 'sole' if name != 'welt' else 'rubber', rounded(pts, .006, 2), b - a, (0, 0, (a + b) / 2), (1, 0, 0), (0, 1, 0), (), .0025 if name != 'welt' else .001, bone, steps=1); out.append(move(q, turn))
    # a stiff cap at the heel, a strap over the instep, a pad where the shifter rubs
    t = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])
    def on(points, off):
        r = []
        for p in points:
            c, n, i, d = t.find_nearest(turn @ V(p)); r.append((c + n * off, n))
        return r
    rows = [[tuple(p) for p, n in on([(math.sin(a) * .045 * s, -.020 - math.cos(a) * .070, z) for a in np.linspace(-1.15, 1.15, 13)], .0030)] for z in np.linspace(.030, .088, 6)]; q = grid('heel cap', 'panel', rows, bone=bone, smooth=60); recalc(q); modify(q, 'SOLIDIFY', thickness=.004, offset=0); out.append(done(q, None, bone, 60))
    rows = [[tuple(p) for p, n in on([(math.sin(a) * .048 * s, y + .012 * math.cos(a), .068 + math.cos(a) * .075) for a in np.linspace(-1.7, 1.7, 17)], .0026)] for y in (.030, .034, .052, .056)]; q = grid('boot strap', 'panel', rows, bone=bone, smooth=60); recalc(q); modify(q, 'SOLIDIFY', thickness=.004, offset=0); out.append(done(q, None, bone, 60))
    return out

# ---- bands along lines of (place, way out)
def strap(name, stuff, line, width, thick, bone='chest', pad=False, n=None, smooth=50, lift=0.0):
    L = np.asarray(line, float); L = L if n is None else np.stack([np.interp(np.linspace(0, len(L) - 1, n), np.arange(len(L)), L[:, k]) for k in range(6)], 1); P, N = L[:, :3], L[:, 3:]; T = np.gradient(P, axis=0); rows = []; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    prof = [(-.5, 0), (-.485, .7), (-.40, 1), (0, 1.12), (.40, 1), (.485, .7), (.5, 0)] if pad else [(-.5, 0), (-.5, 1), (.5, 1), (.5, 0)]
    for p, q, t in zip(P, N, T):
        t = t / np.linalg.norm(t); q = q - t * q.dot(t); q /= np.linalg.norm(q); w = np.cross(t, q); rows.append([tuple(p + w * a * width + q * (b * thick + lift)) for a, b in prof])
    o = grid(name, stuff, rows, True, False, bone, smooth, uv=lambda i, k: (s[i], [q[0] for q in prof + prof[:1]][k] * width + .5)); recalc(o); return o
def rim_ring(P, ids, n=40):                                                   # a rim's points in order round their middle, evenly
    Q = P[ids]; m = Q.mean(0); u, s, vt = np.linalg.svd(Q - m); a = np.arctan2((Q - m) @ vt[1], (Q - m) @ vt[0]); Q = Q[np.argsort(a)]; return m, vt[2], spline(Q, n, True, .0) if len(Q) < n else spline(Q[np.linspace(0, len(Q), n, endpoint=False).astype(int)], n, True)

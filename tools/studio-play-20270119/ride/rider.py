# The rider: cloth.py's clothes, gear.py's helmet, gloves and boots, the published bag, module and hoses. build() is used by pack.py.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z, gear as G
from sizes import V, TILT, worn, side
CY = .168; INV = TILT.inverted()
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ---- which bone a point of the clothes follows: two bones and how much of the second
def arm(P, s):                                                                # (how much it is arm, how much of that is the forearm)
    a, b, c = (np.array(q[s]) for q in (Z.SHOULDER, Z.ELBOW, Z.WRIST)); u = (b - a) / np.linalg.norm(b - a); w = (c - b) / np.linalg.norm(c - b); d = P - a; t = d @ u; h = (P - b) @ ((u + w) / np.linalg.norm(u + w))
    r = np.minimum(np.linalg.norm(d - np.clip(t, 0, Z.UPPER)[:, None] * u, axis=1), np.linalg.norm(P - b - np.clip((P - b) @ w, 0, Z.FORE + .05)[:, None] * w, axis=1)); Q = np.c_[P, np.ones(len(P))] @ np.array(INV).T; e = np.hypot(Q[:, 0] / .185, (Q[:, 1] - CY) / .150)
    return smooth(-.01, .13, t) * (1 - smooth(.115, .15, r)) * smooth(.98, 1.30, e) * (P[:, 0] * s > 0), smooth(-.05, .05, h)
def follow_jacket(P):
    P = np.asarray(P, float); Q = np.c_[P, np.ones(len(P))] @ np.array(INV).T; low = 1 - smooth(-.27, -.06, Q[:, 2]); n = len(P); W = {'chest': 1 - low, 'pelvis': low}
    for s, k in ((1, 'R'), (-1, 'L')):
        a, f = arm(P, s)
        for b in ('chest', 'pelvis'): W[b] = W[b] * (1 - a)
        W['arm' + k] = a * (1 - f); W['fore' + k] = a * f
    return W
def follow_trousers(P):
    P = np.asarray(P, float); W = {'pelvis': np.ones(len(P))}
    for s, k in ((1, 'R'), (-1, 'L')):
        a, b, c = (np.array(q[s]) for q in (Z.HIPS, Z.KNEE, Z.ANKLE)); u = (b - a) / np.linalg.norm(b - a); w = (c - b) / np.linalg.norm(c - b); t = smooth(.02, .20, (P - a) @ u) * (P[:, 0] * s > 0) * smooth(.0, .06, P[:, 0] * s); h = smooth(-.06, .06, (P - b) @ ((u + w) / np.linalg.norm(u + w)))
        W['pelvis'] = W['pelvis'] * (1 - t); W['thigh' + k] = t * (1 - h); W['shin' + k] = t * h
    return W
FOLLOW = dict(jacket=follow_jacket, trousers=follow_trousers)

def cloth(name, stuff, follow):
    f = np.load(os.path.join(WORK, f'cloth-{name}.npz')); o = obj(name, stuff, f['P'], f['T'], follow, 180); return o, f
def ring_band(name, stuff, P, ids, height, out, bulge, n=48, shift=0.0, follow='jacket', m=5, taper=1.0):   # a knitted edge on a rim of the cloth
    c, axis, R = G.rim_ring(P, ids, n); body = P.mean(0)
    if axis @ (c - body) < 0: axis = -axis
    rows = []
    for t in np.linspace(0, 1, m): k = 1 + (taper - 1) * t; rows.append(c + (R - c) * (k + (out + bulge * math.sin(math.pi * t)) / np.linalg.norm(R - c, axis=1).mean()) + axis * (shift + height * t))
    rows.append(c + (R - c) * (taper - .10) + axis * (shift + height - .003)); L = np.linalg.norm(R - np.roll(R, 1, 0), axis=1).sum(); o = grid(name, stuff, rows, True, False, follow, 60, uv=lambda i, k: (k / n * L, i * .008)); recalc(o); return o

def build(dense=False):
    out = []; J, f = cloth('jacket', 'shell', 'jacket'); T, g = cloth('trousers', 'trousers', 'trousers'); out += [J, T]; P = f['P']
    out.append(hood())
    # the trousers' waist goes in under the jacket: cut off a little above its hem, and drawn in where the two meet
    Q = local(g['P']); hem = -.342 + .046 + (Q[:, 1] - .011) * .34; c = np.array([0, CY]); d = Q[:, :2] - c; r = np.linalg.norm(d, axis=1); k = smooth(-.060, .004, Q[:, 2] - hem); Q[:, :2] = c + d * (1 - k * .026 / np.maximum(r, .05))[:, None]; Q[:, 3] = 1; W = (Q @ np.array(TILT).T)[:, :3]
    T.data.vertices.foreach_set('co', W.astype(np.float32).ravel()); bm = bmesh.new(); bm.from_mesh(T.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(Q[:, 2] > hem + .045)[0]], context='VERTS'); bm.to_mesh(T.data); bm.free(); done(T, None, 'trousers', 180)
    # trousers: pads at the knees, a seam down the outside, a yoke seam over the seat
    t = tree(T)
    def on(p, way, off): c, n, i, d = t.ray_cast(V(p) + V(way) * .22, -V(way), .4); return (V(p), V(way)) if c is None else (c + V(way) * off, V(way))
    for s in (-1, 1):
        H_, K, A = Z.HIPS[s], Z.KNEE[s], Z.ANKLE[s]; u, w = (K - H_).normalized(), (A - K).normalized(); fwd = (u - w).normalized(); along = (u + w).normalized(); across = fwd.cross(along); rows = []
        for b in np.linspace(-1, 1, 11):
            row = []
            for q in np.linspace(-1, 1, 9): p = K + along * (b * .082) + across * (q * .058 * (1 - .28 * b * b)) - along * .0; row.append(tuple(on(p, (fwd + across * q * .55 + along * b * .25).normalized(), .0035)[0]))
            rows.append(row)
        o = grid('knee pad', 'panel', rows, bone='trousers', smooth=60); recalc(o); m = o.data.polygons[len(o.data.polygons) // 2]
        if m.normal.dot(fwd) < 0: o.data.flip_normals()
        modify(o, 'SOLIDIFY', thickness=.006, offset=-1, use_rim=True); out.append(done(o, None, 'trousers', 60)); outer = across * (1 if across.x * s > 0 else -1); line = []
        for a, b, m in ((H_ + u * .05, K - u * .03, 14), (K + w * .03, A - w * .07, 12)):
            for q in np.linspace(0, 1, m): c, n = on(a.lerp(b, q), outer, .0008); line.append((*c, *n))
        out.append(G.strap('side seam', 'webbing', line, .007, .0012, 'trousers', False, 30))
    # knitted edges
    out.append(ring_band('hem', 'trim', P, f['rim_hem'], .042, .005, .006, 72, -.012))
    for s in (-1, 1): out.append(ring_band('cuff', 'trim', P, f[f'rim_cuff{s}'], .034, .000, .0025, 32, -.004, taper=.92)); out.append(ring_band('opening', 'trim', P, f[f'rim_hole{s}'], .012, .003, .002, 40, -.004, 'chest'))
    # straps of the bag on the cloth, the belt with its buckle
    for s in (-1, 1): q = G.strap('strap', 'bag', f[f'line_strap{s}'], .052, .009, 'jacket', True, 30); q['plainuv'] = 1; out.append(q); out.append(G.strap('strap web', 'webbing', f[f'line_strap{s}'][30:], .022, .0022, 'jacket', False, 16, lift=.0095))
    out.append(G.strap('belt', 'webbing', f['line_belt'], .032, .0026, 'jacket', False, 40)); mid = f['line_belt'][len(f['line_belt']) // 2]; B = tree(J)
    out.append(box('belt buckle', 'buckle', (.062, .012, .040), V(mid[:3]) + V(mid[3:]) * .006, .004, (-Z.LEAN, 0, 0), bone='chest'))
    # the zip and the two light strips (off) on the front
    front = V((0, 1, 0)); front.rotate(TILT.to_3x3())
    for x, stuff, w, z0, z1 in ((0, 'piping', .010, -.24, .30), (-.075, 'strip', .009, -.20, .14), (.075, 'strip', .009, -.20, .14)):
        line = []
        for z in np.linspace(z0, z1, 26):
            c, n, i, d = B.ray_cast(worn((x, CY + .6, z)), -front)
            if c is not None and c.y > worn((0, CY, z)).y: line.append((*c, *n))
        if len(line) > 6: out.append(G.strap('zip' if x == 0 else 'light strip', stuff, line, w, .0022, 'chest', False, 22))
    out += bag(); out += module(); helmet = G.helmet(); out += helmet
    for s in (-1, 1): out += G.glove(s); out += G.boot(s)
    for k in ('cold', 'hot'): out.append(G.hose(k))
    for o in out:
        if o.name.startswith(('glove', 'boot')) and tris(o) > 9000: lighter(o, 9000 / tris(o)); done(o, None, o['bone'], 60)
    return out
def tree(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])

def hood():                                                                   # the published hood as it lies on the back, given way where the helmet sits lower than a bare head
    o = G.part('Jacket hood', 'hood'); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=6e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); modify(o, 'SUBSURF', levels=1, render_levels=1); o.name = 'hood'; h = G.helmet(); t = tree(h[0]); [bpy.data.objects.remove(q) for q in h]; P = np.array([tuple(v.co) for v in o.data.vertices]); C = np.array(tuple(Z.HEAD)) + (0, .01, -.02); E = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); D = np.zeros_like(P)
    def need(P):
        out = np.zeros_like(P)
        for i, p in enumerate(P):
            w = p - C; l = np.linalg.norm(w); w /= l; hit = t.ray_cast(V(C + w * .40), V(-w), .40)[3]; far = .40 - hit if hit is not None else 0
            if l < far + .010: way = w + (0, -.25, -.75); way /= np.linalg.norm(way); out[i] = way * (far + .010 - l) / max(.35, way @ w)
        return out
    for step in range(8):
        D += need(P + D); hold = D.copy()
        for _ in range(12): s = D.copy(); n = np.ones(len(D)); np.add.at(s, E[:, 0], D[E[:, 1]]); np.add.at(s, E[:, 1], D[E[:, 0]]); np.add.at(n, E.ravel(), 1); D = s / n[:, None]
        D = D * .8 + hold * .2
    D += need(P + D); print('hood gives way', round(np.linalg.norm(D, axis=1).max(), 3)); o.data.vertices.foreach_set('co', (P + D).astype(np.float32).ravel()); o.data.update(); modify(o, 'SMOOTH', factor=.5, iterations=2); return done(o, None, 'chest', 180)
def keep_islands(o, test):
    P = np.array([tuple(p.center) for p in o.data.polygons]); drop = [i for isl in G.islands(o) if not test(P[isl]) for i in isl]; bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in drop], context='FACES'); bm.to_mesh(o.data); bm.free(); return o
def local(P): return np.c_[P, np.ones(len(P))] @ np.array(INV).T
def bag():
    out = [G.part('Backpack', 'sack'), G.part('Backpack: bag', 'bag')]
    # the netting's 45 strands become one sheet with the strands drawn on it (a cell is 8.4 mm in the picture's measure)
    rows = [[worn((.1612, y, z)) for y in np.linspace(-.1285, -.0165, 3)] for z in np.linspace(-.114, .150, 5)]; o = grid('net', 'net', rows, bone='chest', smooth=80, uv=lambda i, j: (j / 2 * 14 * .0084, i / 4 * 30 * .0084)); recalc(o)
    if o.data.polygons[3].normal.x < 0: o.data.flip_normals()
    out.append(o); q = G.part('Backpack trim', 'piping'); keep_islands(q, lambda P: len(P) != 12); out.append(q); w = G.part('Backpack trim: webbing', 'webbing'); keep_islands(w, lambda P: local(P)[:, 2].min() > -.21); out.append(w); return out
def module():                                                                 # what can be seen through the netting and at the hoses' ends; pack.py leaves out whatever no eye reaches
    out = []
    for name, stuff in (('Radiator frame', 'radiator'), ('Radiator fins', 'fins'), ('Radiator fins: tubes', 'fins'), ('Radiator bracket, lower', 'block'), ('Radiator bracket, upper', 'block'), ('Radiator clips', 'block'), ('Backboard', 'wood')): out.append(G.part(name, stuff))
    for name in ('upper', 'lower'): out.append(G.part(f'Radiator fan {name} frame', 'fan')); r = G.part(f'Radiator fan {name} rotor', 'fan', f'fan{name.capitalize()}'); out.append(r)
    for name in ('cool side, bag end', 'cool side, jacket end', 'warm side, bag end', 'warm side, jacket end'): out.append(G.part('Clamp, ' + name, 'band'))
    out.append(G.part('Round air outlet', 'print'))
    # the heater across the top of the bag: its fan stands in the opening on the left; and the cold side's fan and the battery, wherever an eye gets in
    for name, stuff in (('Heater funnels', 'print'), ('Heater fan frame', 'fanblack'), ('Heater fan rotor', 'fanblack'), ('Heater coil', 'copper'), ('Heater tube', 'screen'), ('Cold fan frame', 'fanblack'), ('Cold fan rotor', 'fanblack'), ('Battery', 'battery'), ('Battery: lid', 'lid')): out.append(G.part(name, stuff))
    return out

if __name__ == '__main__':
    fresh(); parts = build(); by = {}
    for o in parts: by[o.name] = tris(o)
    print('triangles', sum(by.values()), by); look(os.path.join(WORK, '../see'), {'rider-back': ((-.3, -1, .25), (0, -.15, 1.05), 1.35), 'rider-right': ((1, -.25, .1), (0, -.1, 1.05), 1.35), 'rider-front': ((-.6, 1, .25), (0, -.05, 1.05), 1.35), 'rider-neck': ((-.45, -1, .55), (0, -.2, 1.5), .75)}, (1100, 1100))

# From the parts to the game's files: thinner copies for every level, what no eye reaches left out, shade, warm light and rime worked out a
# corner, the folds of the cloth as one picture, and four small files.
#   blender -b --factory-startup -P pack.py -- [near middle far parked] [--bake] [--plain]
# --bake makes the picture of the folds anew (work/folds.npy, then folds.webp by folds.py). --plain writes files any viewer opens, into the work folder.
import sys, os, struct, gzip, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z, bike as BIKE, rider as RIDER
from sizes import V, worn
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; LEVELS = [a for a in ARGS if not a.startswith('-')] or ['far', 'middle', 'near', 'parked']; OUT = os.path.join(ROOT, 'assets/play/20270119/ride')
BONES = ['body', 'steer', 'fork', 'wheelF', 'swing', 'wheelR', 'pelvis', 'chest', 'head', 'armR', 'armL', 'foreR', 'foreL', 'handR', 'handL', 'thighR', 'thighL', 'shinR', 'shinL', 'footR', 'footL', 'fanUpper', 'fanLower']
# how far a thinner copy may stand off the full one (metres), the smallest part that is kept, the longest side of the atlas cloth's share
RULES = dict(near=dict(off=.00078, least=.0, cloth=1.0), middle=dict(off=.0022, least=.022, cloth=.32), far=dict(off=.0095, least=.095, cloth=.085), parked=dict(off=.0007, least=.0, cloth=1))
CLOTH = dict(jacket=8200, trousers=4200, hood=1500)          # triangles in `near`
FINE = {'paint', 'helmet', 'gloss', 'visor', 'screen', 'boot', 'glove', 'seat', 'steel', 'burnt', 'hose', 'helmetdark', 'guard', 'plastic', 'sidewall'}   # keep the full part's normals
WHEELS = ('wheelF', 'wheelR'); T0 = time.time(); say = lambda *a: print(f'[{time.time() - T0:6.1f}]', *a, flush=True)

def arrays(o):                                                                # corner by corner: place, normal, uv, stuff; triangles
    me = o.data; me.calc_loop_triangles(); n = len(me.loops); P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); LV = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', LV); N = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', N); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); M = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', M)
    uv = np.zeros((n, 2), np.float32)
    if me.uv_layers: u = np.empty(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); uv = u.reshape(-1, 2)
    kinds = np.array([NAMES.index(m.name.split('.')[0]) for m in me.materials]); return P, LV, N.reshape(-1, 3), uv, T.reshape(-1, 3), kinds[M]
def tree(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])
def thin(o, off, keep_normals):
    n0 = tris(o)
    if n0 < 24: return o
    full = copy(o); t0 = None; pts = np.array([tuple(v.co) for v in full.data.vertices]); pts = pts[np.linspace(0, len(pts) - 1, min(len(pts), 700)).astype(int)]; lo, hi, best = (.02 if off > .001 else .06), 1.0, None
    for _ in range(7):
        s = math.sqrt(lo * hi); c = copy(full); modify(c, 'DECIMATE', ratio=s, use_collapse_triangulate=True)
        if tris(c) < 8: lo = s; bpy.data.objects.remove(c); continue
        t = tree(c); d = np.sort([t.find_nearest(V(p))[3] or 0 for p in pts]); e = d[int(len(d) * .97)] if len(d) else 0
        if e <= off:
            hi = s
            if best: bpy.data.objects.remove(best)
            best = c
        else: lo = s; bpy.data.objects.remove(c)
        if hi / lo < 1.18: break
    if best:
        me = o.data; o.data = best.data; bpy.data.objects.remove(best); o.data.set_sharp_from_angle(angle=math.radians(o['smooth'])); 
        if keep_normals: normals_from(o, full)
    bpy.data.objects.remove(full); return o
def normals_from(o, full):                                                    # a thin copy that shades like the full part
    t = tree(full); fm = full.data; fm.calc_loop_triangles(); CN = np.empty(len(fm.loops) * 3, np.float32); fm.corner_normals.foreach_get('vector', CN); CN = CN.reshape(-1, 3); me = o.data; out = []
    for p in me.polygons:
        c = p.center
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co; own = me.corner_normals[li].vector; q, n, i, d = t.ray_cast(co.lerp(c, .06) + p.normal * .003, -p.normal, .008)
            if i is None: q, n, i, d = t.find_nearest(co.lerp(c, .06))
            if i is None or n.dot(p.normal) < .75: out.append(tuple(own)); continue
            f = fm.polygons[i]; w = np.array([1 / (1e-6 + (fm.vertices[v].co - co).length ** 2) for v in f.vertices]); m = V((w[:, None] * CN[list(f.loop_indices)]).sum(0)).normalized(); out.append(tuple(m if m.dot(p.normal) > .5 else own))
    me.normals_split_custom_set(out)

SLACK = {'tail panel': .35, 'bag lining': 5, 'Radiator fan': 3, 'Radiator': 2.5, 'Clamp': 2, 'cover bolt': 3, 'disc rivet': 4, 'sprocket': 2, 'spring': 1.6, 'disc carrier': 2, 'Backpack trim': 1.4, 'hose': .4, 'plate arm': .3, 'indicator': .5, 'glove': 1.4, 'boot': 1.4, 'Backboard': 4, 'Round air outlet': 3, 'Heater funnels': 2, 'Heater fan': 1.6, 'Heater coil': 3, 'Cold fan': 3, 'Battery': 3, 'peg plate': 2, 'filler': 1.5, 'cap screw': 3}
def parted(parts):                                                            # one stuff an object, so that thinning keeps the border between two colours
    out = []
    for o in parts:
        used = sorted(set(p.material_index for p in o.data.polygons))
        if len(o.data.materials) < 2 or 'low' in o: out.append(o); continue
        for k in used:
            c = copy(o, o.name); bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != k], context='FACES'); bm.to_mesh(c.data); bm.free(); m = o.data.materials[k]; c.data.materials.clear(); c.data.materials.append(m)
            for p in c.data.polygons: p.material_index = 0
            c.data.set_sharp_from_angle(angle=math.radians(c['smooth'])); out.append(c)
        bpy.data.objects.remove(o)
    return out
def face_out(parts):                                                          # a sheet that shows its back to the world is turned round (open rings and strips have no inside to tell by)
    Vs, Fs = [], []; D = sphere(48)
    for o in parts:
        if o.data.materials[0].name.split('.')[0] in ('screen', 'net'): continue
        k = len(Vs); Vs += [tuple(v.co) for v in o.data.vertices]; Fs += [tuple(k + i for i in p.vertices) for p in o.data.polygons]
    t = BVHTree.FromPolygons(Vs, Fs); turned = []
    for o in parts:
        if 'low' in o or o.name.startswith('bag lining') or o.data.materials[0].name.split('.')[0] in ('screen', 'net'): continue
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen = set(); flip = []
        for f in bm.faces:
            if f.index in seen: continue
            stack, own = [f], []; seen.add(f.index)
            while stack:
                g = stack.pop(); own.append(g)
                for e in g.edges:
                    for h in e.link_faces:
                        if h.index not in seen: seen.add(h.index); stack.append(h)
            if not any(len(e.link_faces) == 1 for g in own for e in g.edges): continue          # closed: recalc has done it
            own.sort(key=lambda g: -g.calc_area()); front = back = 0.0
            for g in own[::max(1, len(own) // 14)][:16]:
                n = np.array(g.normal); a = g.calc_area(); c = g.calc_center_median()
                for d, q in zip(D, D @ n):
                    if d[2] > -.25 and abs(q) > .12 and t.ray_cast(c + V(d) * .0012, V(d))[0] is None:
                        if q > 0: front += a * q
                        else: back -= a * q
            if back > front * 1.5: flip += own
        if flip: [g.normal_flip() for g in flip]; bm.to_mesh(o.data); o.data.set_sharp_from_angle(angle=math.radians(o['smooth'])); turned.append(o.name.split('.')[0])
        bm.free()
    say('turned round', sorted(set(turned))); return parts
def lining(low, name='bag lining', by=.006, above=-9):                                                              # the bag's cloth has one side: without a dark inner one an eye looks through its openings out at the far end
    me = low.data; P = np.array([tuple(v.co - v.normal * by) for v in me.vertices]); h = RIDER.local(P)[:, 2]; F = [tuple(reversed(p.vertices)) for p in me.polygons if min(h[list(p.vertices)]) > above]
    used = sorted({k for f in F for k in f}); at = {k: i for i, k in enumerate(used)}; return obj(name, 'dark', P[used], [tuple(at[k] for k in f) for f in F], 'chest', 180)      # no stray points: thin() measures at them
def shut():                                                                   # and it ends behind the heater, where the warm hose goes out
    c = np.array([.158, -.078, .231]); a = np.linspace(0, 2 * math.pi, 14, endpoint=False); P = np.array([tuple(worn(tuple(c + .062 * np.array([0, math.cos(k), math.sin(k)])))) for k in a]); o = obj('bag lining end', 'dark', P, [tuple(range(14))], 'chest', 180); left = np.array(tuple(worn((-1, 0, 0)))) - np.array(tuple(worn((0, 0, 0))))
    if np.dot(tuple(o.data.polygons[0].normal), left) < 0: o.data.flip_normals()
    return o
def collect(level, parts):                                                    # thin, then one set of arrays
    R = RULES[level]; A = []; count = {}
    for o in parts:
        stuff = o.data.materials[0].name.split('.')[0]; size = V(np.ptp([tuple(v.co) for v in o.data.vertices], axis=0)).length if len(o.data.vertices) else 0
        if size < R['least']: continue
        base = o.name.split('.')[0]
        if 'low' in o: 
            if R['cloth'] < 1: modify(o, 'DECIMATE', ratio=R['cloth'], use_collapse_triangulate=True); done(o, None, o['bone'], 180)
        elif o.get('slack', 1) or level in ('middle', 'far'): thin(o, R['off'] * (o.get('slack', 1) or .5) * next((v for k, v in SLACK.items() if base.startswith(k)), 1), stuff in FINE)
        P, LV, N, uv, T, K = arrays(o); count[base] = count.get(base, 0) + len(T); follow = RIDER.FOLLOW.get(o['bone'])
        if follow:
            W = follow(P); names = list(W); w = np.stack([W[k] for k in names], 1); order = np.argsort(-w, 1)[:, :2]; b = np.array([BONES.index(k) for k in names]); a = np.take_along_axis(w, order, 1); B = b[order]; B2 = a[:, 1] / np.maximum(1e-6, a.sum(1))
        else: B = np.full((len(P), 2), BONES.index(o['bone'])); B2 = np.zeros(len(P))
        A.append(dict(name=base, P=P[LV], N=N, uv=uv, T=T, K=K, B=B[LV], W=B2[LV], follow=o['bone'], atlas='low' in o))
    say(level, 'parts', len(A), 'triangles', sum(count.values()), sorted(count.items(), key=lambda q: -q[1])[:26]); return A
def merge(A):
    base = 0; T, K, P, N, U, B, W, G = [], [], [], [], [], [], [], []
    for a in A: T.append(a['T'] + base); K.append(a['K']); P.append(a['P']); N.append(a['N']); U.append(a['uv']); B.append(a['B']); W.append(a['W']); G.append(np.full(len(a['P']), 1 if a['follow'] in WHEELS else 0)); base += len(a['P'])
    return dict(P=np.vstack(P), N=np.vstack(N), U=np.vstack(U), B=np.vstack(B), W=np.hstack(W), G=np.hstack(G), T=np.vstack(T), K=np.hstack(K))
def sphere(n): i = np.arange(n) + .5; f = np.arccos(1 - 2 * i / n); g = math.pi * (1 + 5 ** .5) * i; return np.stack([np.cos(g) * np.sin(f), np.sin(g) * np.sin(f), np.cos(f)], 1)
GLASS = {NAMES.index('screen'), NAMES.index('net')}; SMOOTH = np.array([k in ('paint', 'gloss', 'alloy', 'helmet', 'helmetdark', 'hose') for k in NAMES])
def bvh(m, pick): keep = pick & ~np.isin(m['K'], list(GLASS)); return BVHTree.FromPolygons([tuple(p) for p in m['P']], [tuple(t) for t in m['T'][keep].tolist()])
def cull(m, level):                                                           # triangles nobody can see: from all round, a little from below as well
    # the dark lining stays: an eye finds it through a small opening that these few directions miss
    T, P = m['T'], m['P']; inner = m['K'] == NAMES.index('dark'); turns = m['G'][T[:, 0]] == 1; t_all, t_own = bvh(m, np.ones(len(T), bool)), bvh(m, turns); D = [V(d) for d in sphere(90) if d[2] > -.22]; DA = np.array([tuple(d) for d in D]); C = P[T]; n = np.cross(C[:, 1] - C[:, 0], C[:, 2] - C[:, 0]); L = np.linalg.norm(n, axis=1); n /= np.maximum(L, 1e-12)[:, None]; good = inner & (L > 1e-10); mid = C.mean(1); S = np.stack([mid, mid * .3 + C[:, 0] * .7, mid * .3 + C[:, 1] * .7, mid * .3 + C[:, 2] * .7], 1); facing = n @ DA.T
    for i in range(len(T)):
        if good[i] or L[i] < 1e-10: continue
        t = t_own if turns[i] else t_all                                        # what turns is hidden only by what turns with it
        for d in np.nonzero(facing[i] > .04)[0]:
            if any(t.ray_cast(V(S[i, k]) + D[d] * .0012, D[d])[0] is None for k in ((0,) if L[i] < 2e-5 else (0, 1, 2, 3))): good[i] = True; break
    key = np.unique(np.round(P * 5000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); near = np.zeros(key.max() + 1, bool); near[key[T[good]].ravel()] = True; more = good | (near[key[T]].sum(1) == 3) & (L > 1e-10); say(level, 'seen', good.sum(), 'kept', more.sum(), 'of', len(T)); m['T'], m['K'] = T[more], m['K'][more]; return m
def weld(m):                                                                  # one entry a corner that differs
    T = m['T'].ravel(); K = np.repeat(m['K'], 3); key = np.c_[np.round(m['P'][T] * 20000), np.round(m['N'][T] * 60), np.round(m['U'][T] * 4096), K[:, None], m['B'][T], np.round(m['W'][T] * 40)[:, None]].astype(np.int64); u, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True); at = T[first]
    r = {k: m[k][at] for k in ('P', 'N', 'U', 'B', 'W', 'G')}; r['K'] = K[first]; r['T'] = back.reshape(-1, 3); r['T'] = r['T'][(r['T'][:, 0] != r['T'][:, 1]) & (r['T'][:, 1] != r['T'][:, 2]) & (r['T'][:, 0] != r['T'][:, 2])]; return r
def light(m, cloth_shade=False):                                              # shade; light from the radiator; rime
    H = sphere(128); n = len(m['P']); S = np.ones(n); G = m['G'] > 0; triG = m['G'][m['T'][:, 0]] > 0; KT = m['K'][m['T'][:, 0]]; mm = dict(P=m['P'], T=m['T'], K=KT); trees = {False: bvh(mm, ~triG), True: bvh(mm, triG)}; HV = [V(h) for h in H]; NN = m['N'] / np.maximum(1e-9, np.linalg.norm(m['N'], axis=1))[:, None]; cos = NN @ H.T
    for i in range(n):
        t = trees[bool(G[i])]; o = V(m['P'][i]) + V(NN[i]) * (.0110 if SMOOTH[m['K'][i]] else .0025); got = tot = 0.0
        for h in np.nonzero(cos[i] > .08)[0][::2]:
            c = cos[i, h]; tot += c; hit = t.ray_cast(o, HV[h], .7)[3]; k = 1.0
            if hit is not None: k = max(0.0, min(1.0, (hit - .10) / .60)) ** .8 * .8
            elif not G[i] and HV[h].z < 0: g = -o.z / HV[h].z; k = .55 if g > .7 else .22 + .33 * g / .7
            got += c * k
        S[i] = got / tot if tot else .5
    key = np.unique(np.round(m['P'] * 5000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); T = m['T']; soft = SMOOTH[m['K']]          # smooth shells: the shade runs even over their few corners
    for _ in range(3):
        s = np.zeros(key.max() + 1); c = np.zeros(key.max() + 1); same = [(T[:, a], T[:, b]) for a in range(3) for b in range(3) if a != b]
        for a, b in same: ok = m['K'][a] == m['K'][b]; np.add.at(s, key[a[ok]], S[b[ok]]); np.add.at(c, key[a[ok]], 1)
        S = np.where(soft & (c[key] > 0), .5 * S + .5 * s[key] / np.maximum(1, c[key]), S)
    m['shade'] = np.clip(S * 1.04, .02, 1) ** .9; t = trees[False]
    src = [np.array(tuple(worn((.1185, y, z)))) for y in (-.105, -.072, -.040) for z in np.linspace(-.080, .120, 6)]; way = np.array(tuple(worn((1, 0, 0)) - worn((0, 0, 0)))); hot = np.zeros(n); fins = [NAMES.index('fins'), NAMES.index('radiator')]; near = np.linalg.norm(m['P'] - np.mean(src, 0), axis=1) < .55
    for i in np.nonzero(near & ~np.isin(m['K'], fins))[0]:
        p, q = m['P'][i], NN[i]; o = V(p) + V(q) * .003
        for s in src:
            d = s - p; r = np.linalg.norm(d); d /= r; a, b = d @ q, -(d @ way)
            if a > 0 and b > 0 and t.ray_cast(o, V(d), r - .008)[0] is None: hot[i] += a * b / (r * r)
    m['hot'] = np.clip(hot / len(src) / 22, 0, 1) ** .5; own = np.isin(m['K'], fins)
    if own.any(): q = RIDER.local(m['P'][own]); x, h = q[:, 0], q[:, 2]; m['hot'][own] = (.22 + .78 * np.clip((x.max() - x) / max(1e-6, x.max() - np.percentile(x, 5)), 0, 1)) * (1 - .45 * np.clip(np.abs(h - np.median(h)) / max(1e-6, np.abs(h - np.median(h)).max()), 0, 1) ** 2)   # hottest at the root of the fins and in the middle
    c = np.array(tuple(worn((-.170, -.072, .063)))); d = np.linalg.norm(m['P'] - c, axis=1); up = NN[:, 2] * .5 + .5; frames = np.array([tuple(worn(tuple(np.array((f[0][0], f[0][1], f[0][2]))))) for f in RIDER.G.HOSES['cold']['frames']][::12]); along = np.argmin(((m['P'][:, None] - frames[None]) ** 2).sum(2), 1) / len(frames); hose = (m['K'] == NAMES.index('hose')) & (m['P'][:, 0] < -.0) & (d < .75)
    m['rime'] = np.clip(np.where(hose, 1.05 - 1.35 * along, np.exp(-(d / .098) ** 2)) * (.55 + .6 * up), 0, 1); return m
def flutter(m, A):                                                            # how much a point of the clothes gives in the wind
    P = m['P']; F = np.zeros(len(P)); body = np.load(os.path.join(WORK, 'cloth-body.npz')); t = BVHTree.FromPolygons([tuple(p) for p in body['P']], [tuple(x) for x in body['T'].tolist()])
    for i in np.nonzero(np.isin(m['K'], [NAMES.index(k) for k in ('shell', 'trousers', 'hood')]))[0]: F[i] = min(1, max(0, (t.find_nearest(V(P[i]))[3] - .010) / .045))
    if len(P):
        for rim in ('hem', 'cuff-1', 'cuff1', 'hole-1', 'hole1'):
            f = np.load(os.path.join(WORK, 'cloth-jacket.npz')); R = f['P'][f['rim_' + rim]][::3]; k = np.array([np.sqrt(((R - p) ** 2).sum(1).min()) for p in P]) if len(R) else 1; F *= np.clip((k - .01) / .06, 0, 1)
    m['flutter'] = F; return m

def order(m):                                                                 # triangles in strips of near neighbours, corners in the order they are met
    T = m['T']; n = len(m['P']); uses = [[] for _ in range(n)]
    for i, t in enumerate(T.tolist()):
        for v in t: uses[v].append(i)
    done_ = np.zeros(len(T), bool); out = []; new = {}; cur = 0; TL = T.tolist(); stack = []
    for start in range(len(T)):
        if done_[start]: continue
        stack = [start]
        while stack:
            i = stack.pop()
            if done_[i]: continue
            done_[i] = True; t = TL[i]; k = min(range(3), key=lambda j: new.get(t[j], 1 << 30)); t = t[k:] + t[:k]; out.append(t)
            for v in t:
                if v not in new: new[v] = len(new)
            for v in (t[0], t[1], t[2]):
                nb = [j for j in uses[v] if not done_[j]]; stack.extend(nb[:3])
    at = np.array(sorted(new, key=new.get)); inv = np.empty(n, np.int64); inv[at] = np.arange(len(at)); T = inv[np.array(out)]; r = {k: v[at] for k, v in m.items() if k not in ('T',) and len(v) == n}; r['T'] = T; return r

# ---- the file: a glTF whose buffer views were turned into differences, byte by byte (ride-rider.js turns them back in place; the lengths stay)
def spread(a):                                                                # rows of numbers -> differences to the row before, all first bytes, then all second bytes
    a = np.asarray(a); d = np.diff(a.astype(np.int64), axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)); size = a.dtype.itemsize; h = 1 << (8 * size - 1); d = (d + h) % (2 * h) - h; z = np.where(d >= 0, 2 * d, -2 * d - 1).astype(np.uint32); return b''.join(((z[:, c] >> (8 * b)) & 255).astype(np.uint8).tobytes() for c in range(a.shape[1]) for b in range(size))
def back(raw, like): a = np.frombuffer(raw, np.uint8).reshape(like.shape[1], like.dtype.itemsize, -1).astype(np.int64); z = sum(a[:, b] << (8 * b) for b in range(like.dtype.itemsize)); return np.cumsum(np.where(z & 1, -((z + 1) >> 1), z >> 1), 1).T.astype(like.dtype)
def spread_index(T):
    out = []; top = 0
    for v in T.ravel().tolist(): out.append(top - v); top = max(top, v + 1)
    a = np.array(out, np.uint32); assert a.max() < 65536; return a, b''.join(((a >> (8 * b)) & 255).astype(np.uint8).tobytes() for b in (0, 1))
def pack(sets, extras, plain=False):
    views, access, prims, nodes, blob = [], [], [], [], b''; S = 1 / 16384
    def view(raw, coded, stride, target, kind, count):
        nonlocal blob
        b = raw if plain else coded; assert len(raw) == len(coded), (kind, len(raw), len(coded)); v = dict(buffer=0, byteOffset=len(blob), byteLength=len(raw), target=target)
        if stride: v['byteStride'] = stride
        if not plain: v['extras'] = dict(turn=kind, count=count)
        views.append(v); blob += b + b'\0' * (-len(b) % 4); return len(views) - 1
    for name, m in sets:
        if not len(m['T']): continue
        P = np.stack([-m['P'][:, 0], m['P'][:, 2], m['P'][:, 1]], 1); N = np.stack([-m['N'][:, 0], m['N'][:, 2], m['N'][:, 1]], 1); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; n = len(P); q = np.round(P / S).astype(np.int16); q4 = np.c_[q, np.zeros(n, np.int16)]
        o = N[:, :2] / np.abs(N).sum(1)[:, None]; w = (1 - np.abs(o[:, ::-1])) * np.where(o >= 0, 1, -1); o = np.where(N[:, 2:] < 0, w, o); o = np.round(o * 1023).astype(np.int16); n4 = np.c_[np.round(N * 32767).astype(np.int16), np.zeros(n, np.int16)]; o4 = np.c_[o, np.zeros((n, 2), np.int16)]
        uv = np.round(np.stack([m['U'][:, 0], m['U'][:, 1]], 1) * 8192).clip(-32768, 32767).astype(np.int16); kind = np.c_[m['K'], m['B'], np.round(m['W'] * 255)].astype(np.uint8); more = np.round(np.c_[m['shade'], m['flutter'], m['hot'], m['rime']].clip(0, 1) * 255).astype(np.uint8); more = (more // 4 * 4).astype(np.uint8); T = m['T']; i32 = T.max() > 65535; assert not i32; a, coded = spread_index(T); at = len(access)
        for arr, code, kindname, comp, typ, norm, stride in ((q4, q4, 'row', 5122, 'VEC3', False, 8), (n4, o4, 'normal', 5122, 'VEC3', True, 8), (uv, uv, 'row', 5122, 'VEC2', False, 4), (kind, kind, 'row', 5121, 'VEC4', False, 4), (more, more, 'row', 5121, 'VEC4', True, 4)):
            assert (back(spread(code), np.asarray(code)) == code).all(), kindname; v = view(arr.tobytes(), spread(code), stride, 34962, kindname + str(arr.dtype.itemsize), n); access.append(dict(bufferView=v, componentType=comp, count=n, type=typ, **(dict(normalized=True) if norm else {}), **(dict(min=q.min(0).tolist(), max=q.max(0).tolist()) if len(access) == at else {})))
        v = view(T.ravel().astype(np.uint16).tobytes(), coded, 0, 34963, 'index', T.size); access.append(dict(bufferView=v, componentType=5123, count=int(T.size), type='SCALAR'))
        prims.append(dict(name=name, primitives=[dict(attributes=dict(POSITION=at, NORMAL=at + 1, TEXCOORD_0=at + 2, _KIND=at + 3, _MORE=at + 4), indices=at + 5)])); nodes.append(dict(mesh=len(prims) - 1, name=name, scale=[S] * 3))
    doc = dict(asset=dict(version='2.0', generator='tools/studio-play-20270119/ride/pack.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], extras=extras, scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=prims, accessors=access, bufferViews=views, buffers=[dict(byteLength=len(blob))]); j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    return struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob
def joints():
    g = lambda p: [round(-p[0], 4), round(p[2], 4), round(p[1], 4)]; m = lambda p: worn(tuple(np.array(p) / 1000)); axis = tuple(Z.TILT.to_3x3() @ V((0, 0, 1)))
    return dict(bones=BONES, joints=dict(axleF=g(Z.AXLE_F), axleR=g(Z.AXLE_R), steerAt=g(Z.on_steer(.80)), steer=g(Z.STEER), pivot=g(Z.PIVOT), hip=g(Z.HIP), neck=g(Z.NECK), head=g(Z.HEAD), waist=g(worn((0, .150, -.16))), **{f'{n}{k}': g(q[s]) for n, q in (('shoulder', Z.SHOULDER), ('elbow', Z.ELBOW), ('wrist', Z.WRIST), ('hips', Z.HIPS), ('knee', Z.KNEE), ('ankle', Z.ANKLE)) for s, k in ((1, 'R'), (-1, 'L'))}, fanUpper=g(m((65, -72, 88))), fanLower=g(m((65, -72, -32))), fanAxis=g(axis), hot=g(m((120, -72, 20))), cold=g(m((-170, -72, 63))), lamp=g((0, .86, .915)), exhaust=g((.22, -.86, .50)), brake=g((0, -.96, .895))))

if __name__ == '__main__':
    import folds; fresh(); os.makedirs(OUT, exist_ok=True)
    lows = folds.lows(CLOTH, '--bake' in ARGS)                                # thin copies of the clothes and the bag with a place in the picture of the folds
    say('clothes ready'); total = 0
    for level in LEVELS:
        parts = [] if level == 'parked' else RIDER.build(); [bpy.data.objects.remove(o) for o in [p for p in parts if p.name.split('.')[0] in lows]]; parts = [o for o in bpy.data.objects if o.type == 'MESH' and 'low' not in o]
        if level != 'parked':
            for name, o in lows.items(): c = copy(o, name); c['low'] = 1; parts.append(c)
            parts += [lining(lows['Backpack']), lining(lows['Backpack: bag'], 'bag lining lid', .003, .17), shut()]
        parts += BIKE.build(); say(level, 'built', len(parts)); A = collect(level, face_out(parted(parts))); solid = []; glass = []
        for a in A: (glass if set(a['K'].tolist()) & GLASS else solid).append(a)
        m = cull(merge(solid), level); m = weld(m); say(level, 'corners', len(m['P'])); m = flutter(light(m), A); m = order(m); say(level, 'done', len(m['T']))
        g = weld(merge(glass)); 
        for k in ('shade', 'flutter', 'hot', 'rime'): g[k] = np.ones(len(g['P'])) if k == 'shade' else np.zeros(len(g['P']))
        g['shade'][(g['K'] == NAMES.index('screen')) & (g['P'][:, 1] < .2)] = .05     # the heater's clear tube stands inside the bag: no sky for it to mirror
        g = order(g); extras = joints(); extras['level'] = level; data = pack([('solid', m), ('glass', g)], extras); z = gzip.compress(data, 9, mtime=0); path = os.path.join(OUT, f'{level}.glb.gz'); open(path, 'wb').write(z); total += len(z); say(level, 'file', len(z), 'raw', len(data), 'triangles', len(m['T']) + len(g['T']), 'corners', len(m['P']))
        if '--plain' in ARGS: open(os.path.join(WORK, f'{level}.glb'), 'wb').write(pack([('solid', m), ('glass', g)], extras, True))
        for o in [o for o in bpy.data.objects if o.type == 'MESH' and o not in list(lows.values())]: bpy.data.objects.remove(o)
    say('together', total)

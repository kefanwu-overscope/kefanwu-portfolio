"""Checks a built package pair: whole meshes, and every moving group swept through its way without touching.

  <Python with numpy and scipy> tools/carbon-seat-20261223/check.py [folder]          (several minutes)

It reads the files a page reads (not the generator's own meshes). A part touches when a point just under its skin (DEEP mm) lies inside another."""
import glob, gzip, json, os, sys, time
import numpy as np
from scipy.spatial import cKDTree
import poses
from check_patches import patched
from solids import closest_point, way_out, within

HERE = os.path.dirname(os.path.abspath(__file__)); DEEP, LEAST = 0.12, 0.4


def load(path):
    m = json.load(open(path, encoding='utf8')); folder = os.path.dirname(path); unzip = lambda b: gzip.decompress(open(os.path.join(folder, b['url']), 'rb').read()); raw = np.frombuffer(unzip(m['buffers']['geometry']), 'u1'); unit = m.get('storedPoses', {}).get('unitsPerMillimetre', 0.00460888917225829)
    def view(v):
        n, k, at = v['count'], v['itemSize'], v['byteOffset']; b = raw[at:at + 2 * n * k].astype(np.int64); x = (np.cumsum((b[:n * k] | b[n * k:] << 8).reshape(n, k), 0) & 0xffff); d = v.get('decode'); return x * d['scale'] + d['offset'] if d else x
    parts = {n['name']: dict(node=n, p=view(n['geometry']['position']) / unit, n=view(n['geometry']['normal']), uv=view(n['geometry']['uv']) if 'uv' in n['geometry'] else None, f=view(n['geometry']['index']).reshape(-1, 3), at=np.array(n['transform']['position']) / unit) for n in m['nodes']}
    return m, parts, (np.frombuffer(unzip(m['storedPoses']), 'u1') if 'storedPoses' in m else None)


def solid(part):
    """The closed part of a mesh: loose threads (their own group) left out."""
    g = part['node']['geometry']['groups']; keep = [part['f'][x['start'] // 3:(x['start'] + x['count']) // 3] for x in g if x['materialIndex'] < 3]; return np.concatenate(keep)


def whole(p, f):
    """Open edges after welding, and the volume (positive: the faces look outward)."""
    _, i = np.unique(np.round(p / 0.03).astype(np.int64), axis=0, return_inverse=True); g = i.ravel()[f]; g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]; e = np.sort(g[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); _, c = np.unique(e, axis=0, return_counts=True); a, b, d = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
    return int((c % 2).sum()), float((a * np.cross(b, d)).sum() / 6)


def part_edge(part):
    """Points within 125 mm of the sheet's own edge (the overhang of an untrimmed one is nowhere wider)."""
    return part_rim(part) < (125 if part['node']['geometry'].get('attributeOpacity') else 0)


def part_rim(part):
    """Each point's way to the sheet's own edge, in mm of its flat outline."""
    e = np.sort(part['f'][:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); u, c = np.unique(e, axis=0, return_counts=True); return cKDTree(part['uv'][np.unique(u[c == 1])]).query(part['uv'])[0]


def beside(sheet, rest):
    """For a piece that ends up on a sheet: a measure of how far any of its points is on the sheet's wrong side at other times (`p`: the sheet moves too)."""
    f, rim = sheet['f'], part_rim(sheet); near = lambda p: (lambda t: (t, cKDTree(t.mean(1))))(p[f]); still = near(sheet['p'])
    def height(x, at):
        t, tree = at; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; j = tree.query(x, 8)[1]; q = np.repeat(x, 8, 0); v = q - closest_point(t[j.ravel()], q); l = np.linalg.norm(v, axis=1).reshape(-1, 8); h = (v * n[j.ravel()]).sum(1).reshape(-1, 8); i, r = l.argmin(1), np.arange(len(x)); return np.where((rim[f[j[r, i]]].min(1) > 10) & (l[r, i] < 20) & (np.abs(h[r, i]) > 0.8 * l[r, i]), h[r, i], 0)
    side = np.sign(np.median((lambda h: h[(h != 0) & (np.abs(h) < 4)])(height(rest, still)))); return lambda x, p=None: float(np.max(-side * height(x, still if p is None else near(p)), initial=0))


def under(part, most=1500, seed=1):
    f = solid(part); a, b, c = [part['p'][f[:, i]] for i in range(3)]; n = np.cross(b - a, c - a); l = np.linalg.norm(n, axis=1); k = l > 0.02; q, n = ((a + b + c) / 3)[k], (n / np.maximum(l, 1e-9)[:, None])[k]; r = np.random.RandomState(seed).permutation(len(q))[:most]; return q[r] - DEEP * n[r]


def sweep(name, moving, standing, way, steps):
    """The deepest that a point under the skin of either gets inside the other, over the way. Up to LEAST counts as touching: two faces that meet are two sets of flat triangles."""
    worst = (0.0, 0, ''); q, z = under(moving), [(s, under(s)) for s in standing]
    for d in steps:
        t = np.asarray(way) * d
        for s, zs in z:
            if ((moving['p'] + t).max(0) < s['p'].min(0)).any() or ((moving['p'] + t).min(0) > s['p'].max(0)).any(): continue
            for x, part in ((q + t, s), (zs - t, moving)): worst = max(worst, (float(np.linalg.norm(way_out(x, part['p'], solid(part)), axis=1).max()), d, s['node']['name']))
    bad = worst[0] > LEAST; print('%s %s%s' % ('FAIL' if bad else 'ok  ', name, '' if not worst[0] else ' (deepest %.2f mm, %g mm from its place, in %s)' % worst)); return int(bad)


def main(folder):
    seat, S, _ = load(glob.glob(os.path.join(folder, 'manifest.*.json'))[0]); making, M, stored = load(glob.glob(os.path.join(folder, 'making.*.json'))[0]); D = np.array([0, -np.cos(np.radians(20)), np.sin(np.radians(20))]); bad = 0; t0 = time.time(); units = making['storedPoses']['unitsPerMillimetre']
    lower, upper = S['Shell, lower part'], S['Shell, upper part']; both = dict(node=lower['node'], p=np.r_[lower['p'], upper['p']], f=np.r_[lower['f'], upper['f'] + len(lower['p'])]); both['node'] = dict(name='the shell', geometry=dict(groups=[dict(start=0, count=3 * len(both['f']), materialIndex=0)]))
    # 1. whole meshes
    for name, p in [(k, v) for k, v in {**S, **M}.items() if k.split(',')[0] in ('Shell', 'Block', 'Offcut', 'Laminate')]:
        o, v = whole(p['p'], solid(p)); wrong = o > 0 or v <= 0; bad += wrong
        if wrong: print('FAIL %s: %d open edges, volume %.0f mm3' % (name, o, v))
    print('whole meshes: %.0f s' % (time.time() - t0))
    # 2. the layers part along the release direction: a sheet nowhere doubles back along it, so a shifted copy never crosses it
    for name, P in (('one layer', S['Layer 01 of 20']), ('one laid layer', M['Laid layer 01 of 20'])):
        a = np.array([[1, 0, 0], np.cross(D, [1, 0, 0])]); q = P['p'] @ a.T; f = P['f']; s = (q[f[:, 1], 0] - q[f[:, 0], 0]) * (q[f[:, 2], 1] - q[f[:, 0], 1]) - (q[f[:, 1], 1] - q[f[:, 0], 1]) * (q[f[:, 2], 0] - q[f[:, 0], 0]); s = s * np.sign(np.median(s)); back_ = s < -0.02; flipped = int(back_.sum()); rim = part_edge(P); wrong = bool((back_ & ~rim[f].any(1)).any()) or flipped > 0.012 * len(f); bad += wrong
        print('%s %s: %d of %d triangles lean back along the release direction%s' % ('FAIL' if wrong else 'ok  ', name, flipped, len(f), ', all in the untrimmed overhang' if flipped and not wrong else ''))
    # 3. sliding, closing, falling
    far = [0, .5, 1, 2, 5, 10, 20, 40, 80, 160]
    bad += sweep('the upper part of the shell slides off', upper, [lower], upper['node']['apart'], far)
    order = sorted([v for v in M.values() if v['node']['group'] == 'mould blocks'], key=lambda v: v['node']['order'])
    for i, b in enumerate(order[1:], 1): bad += sweep(b['node']['name'] + ' closes on those before it', b, order[:i], b['node']['apart'], far[:-1])
    L = M['Laminate, untrimmed']
    for b in order: bad += sweep(b['node']['name'] + ' draws out of the laminate', b, [L], D, far + [320])
    cut = sorted([v for v in M.values() if v['node']['group'] == 'offcuts'], key=lambda v: v['node']['order'])
    for i, c in enumerate(cut): bad += sweep(c['node']['name'] + ' leaves the shell and the offcuts after it', c, [both] + cut[i + 1:], c['node']['apart'], far[:8])
    # 4. the trim lines lie on the laminate's skin, not in it
    for v in [v for v in M.values() if v['node']['group'] == 'trim line']: n = int(within(v['p'], L['p'], solid(L)).sum()); bad += n > 0; print('%s %s: %d of %d points inside the laminate' % ('FAIL' if n else 'ok  ', v['node']['name'], n, len(v['p'])))
    # 5. the local patches: between their plies, and the solids as much thicker
    bad += patched(seat, S, M, gzip.decompress(open(os.path.join(folder, seat['buffers']['motion']['url']), 'rb').read()))
    # 6. the cloth and the bag, between the keys too
    def nets_of(piece):
        k = (piece['size'][0] + 2) * (piece['size'][1] + 2); nets, last = [], 0
        for i, step in enumerate(piece['steps']): b = stored[piece['byteOffset'] + 6 * k * i:piece['byteOffset'] + 6 * k * (i + 1)].astype(np.int64); q = np.cumsum((b[:3 * k] | b[3 * k:] << 8).reshape(k, 3), 0) & 0xffff; q = np.where(q > 32767, q - 65536, q); last = last + q * step; nets.append(last)
        return nets
    pieces = making['storedPoses']['pieces']; form = {n: (poses.rows(M[p['node']]['uv'], p['low'], p['step'], *p['size']), nets_of(p), p['times']) for n, p in pieces.items()}; shape = lambda n, t: form[n][0] @ poses.shape(form[n][1], form[n][2], t)
    for name, piece in pieces.items():
        node, (A, nets, T) = M[piece['node']], form[name]; parts = dict(film=[L], under=[L] + order).get(name, order); deepest, when = 0, 0; tt = np.unique(np.concatenate([np.linspace(a, b, 5) for a, b in zip(T[:-1], T[1:])])); inside_ = 0
        on = dict(main=['right', 'left'], film=['under']).get(name, []); on = [(n, beside(M[pieces[n]['node']], A @ nets[-1])) for n in on]; under_ = []
        for t in tt:
            x = A @ poses.shape(nets, T, t); under_ += [(f(x, shape(n, min(t, form[n][2][-1])) if name == 'film' else None), t) for n, f in on]
            for s in parts:
                w = within(x, s['p'], solid(s))
                if w.any(): d = np.linalg.norm(way_out(x, s['p'], solid(s)), axis=1).max(); inside_ += int(w.sum()); deepest, when = max((deepest, when), (float(d), float(t)))
        off = np.linalg.norm(A @ nets[-1] - node['p'], axis=1).max(); wrong = deepest > 0.6 or inside_ > 40 or off > 0.2 or max(under_, default=(0, 0))[0] > 1.5; bad += wrong; print('%s %s: %d keys, %d times looked at; %d point-times inside, the deepest %.2f mm (at %.2f s); the last pose is the part as stored within %.2f mm%s' % ('ok  ' if not wrong else 'FAIL', name, len(T), len(tt), inside_, deepest, when, off, '; under %s by at most %.2f mm (at %.2f s)' % (dict(main='the side pieces', film='the lower skin')[name], *max(under_)) if on else ''))
    print('%d problems, %.0f s' % (bad, time.time() - t0)); return bad


sys.stdout.reconfigure(line_buffering=True)
if __name__ == '__main__': sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'assets', 'studio-motion', 'carbon-seat-20261223')) > 0)

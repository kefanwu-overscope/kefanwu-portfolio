"""Bakes the one file of BEAT THE CURE (assets/play/20270119/carbonSeat/) from what is published already:

- the seat's smooth surface, its trimmed outline and one window, from tools/carbon-seat-20261223/source/seat-surface.npz (surface.py there);
- the printed mold's blocks, their open seams and the putty, from the project page's package of the making
  (assets/studio-motion/carbon-seat-20261223/making.*.json). Joints between blocks that nobody can see and the driver's side, on which the
  mold lies here, are left out; places, normals and weave coordinates stay as published.

Python with numpy only:  python tools/studio-play-20270119/carbon-asset.py"""
import glob, gzip, json, os, sys
import numpy as np

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); TOOLS = os.path.join(ROOT, 'tools', 'carbon-seat-20261223'); sys.path.insert(0, TOOLS)
from package import Pack, squeeze
FOLDER = os.path.join(ROOT, 'assets', 'studio-motion', 'carbon-seat-20261223'); OUT = os.path.join(ROOT, 'assets', 'play', '20270119', 'carbonSeat')
MAKING = os.path.join(FOLDER, 'making.fe3c1e883f0c3091.json'); UNITS = 0.00460888917225829        # model units in a millimetre
STEP, U0, V0, NU, NV = 12.0, -600.0, -300.0, 103, 121                                            # surface.py's control net


# ---- the surface, as surface.py works it out (that file wants scipy, which this does not need) ----
def basis(t, d): return np.stack([(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6] if d == 0 else [-(1 - t) ** 2 / 2, (3 * t ** 2 - 4 * t) / 2, (-3 * t ** 2 + 2 * t + 1) / 2, t ** 2 / 2], -1) / STEP ** d
source = np.load(os.path.join(TOOLS, 'source', 'seat-surface.npz')); net = source['net'].astype(float).reshape(NV, NU, 3); outline, window = source['outline'].astype(float), source['window'].astype(float)


def at(uv, du=0, dv=0):
    a, b = np.clip((uv[:, 0] - U0) / STEP, 0, NU - 3 - 1e-9), np.clip((uv[:, 1] - V0) / STEP, 0, NV - 3 - 1e-9); i, j = a.astype(int), b.astype(int)
    return np.einsum('nj,ni,njik->nk', basis(b - j, dv), basis(a - i, du), net[j[:, None, None] + np.arange(4)[None, :, None], i[:, None, None] + np.arange(4)[None, None, :]])


def back(uv): n = np.cross(at(uv, 1, 0), at(uv, 0, 1)); return -n / np.linalg.norm(n, axis=1)[:, None]                                            # away from the driver: up, here


def within(p, poly, reach):
    """how far inside the closed line, millimetres (negative outside), no more than `reach` looked at"""
    a, b = poly, np.roll(poly, -1, 0); far = np.full(len(p), 1e9); hit = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        d = np.array([x1 - x0, y1 - y0]); t = np.clip(((p - (x0, y0)) @ d) / max(d @ d, 1e-9), 0, 1); far = np.minimum(far, np.hypot(*(p - (x0, y0) - t[:, None] * d).T))
        if y0 != y1: hit ^= ((y0 > p[:, 1]) != (y1 > p[:, 1])) & (p[:, 0] < (x1 - x0) * (p[:, 1] - y0) / (y1 - y0) + x0)
    return np.where(hit, 1, -1) * np.minimum(far, reach)


grid = np.stack(np.meshgrid(np.arange(-460, 461, 10.0), np.arange(-60, 961, 10.0)), -1).reshape(-1, 2); points = at(grid)
def nearest(p):
    """the place on the flat cloth next to a point in space"""
    out = np.concatenate([grid[((q[:, None] - points[None]) ** 2).sum(2).argmin(1)] for q in np.array_split(p, max(1, len(p) // 400))])
    for _ in range(4):
        a, b, r = at(out, 1, 0), at(out, 0, 1), p - at(out); E, H, G, x, y = (a * a).sum(1), (a * b).sum(1), (b * b).sum(1), (a * r).sum(1), (b * r).sum(1); k = E * G - H * H; out = out + np.c_[(G * x - H * y) / k, (E * y - H * x) / k]
    return out


# ---- the published making ----
manifest = json.load(open(MAKING, encoding='utf8')); raw = gzip.open(os.path.join(FOLDER, manifest['buffers']['geometry']['url'])).read()
def read(d):
    n = d['count'] * d['itemSize']; b = np.frombuffer(raw, 'u1', 2 * n, d['byteOffset']).astype(np.int64); a = ((b[:n] | b[n:] << 8).reshape(-1, d['itemSize']).cumsum(0) & 0xffff)
    return a * np.array(d['decode']['scale']) + np.array(d['decode']['offset']) if 'decode' in d else a


SLOTS = ['Printed block, black', 'Printed block, black with a blue band', 'Printed block, grey', 'Printed block, dark grey', 'Seam shadow', 'Putty']
parts, before = [], 0
for node in manifest['nodes']:
    if node['group'] not in ('mould blocks', 'mould seams', 'mould putty'): continue
    g = node['geometry']; p, n, f = read(g['position']) / UNITS, read(g['normal']), read(g['index']).reshape(-1, 3); uv = read(g['uv']) if 'uv' in g else np.zeros((len(p), 2))
    before += len(f); slot = SLOTS.index(manifest['materials'][node['materialIndices'][0]]['name'])
    if node['group'] == 'mould blocks':
        deep = within(uv, outline, 60); up = (n * back(uv)).sum(1); near = np.abs(((p - at(uv)) * back(uv)).sum(1)) < 1.4
        keep = (up > 0.3) & near | (deep < 9) & (up > -0.75)                        # the face the cloth lies on, and the rounded rim
        f = f[keep[f].sum(1) >= 2]
    else:                                                                           # the dark of the gaps and the filling: what is seen on the cloth's side
        g = nearest(p); face = ((p - at(g)) * back(g)).sum(1); up = (n * back(g)).sum(1); keep = (up > 0.25) & (np.abs(face) < 2.5); f = f[keep[f].all(1)]
    if len(f): parts.append((p, n, uv, f, np.full(len(p), slot, float)))
start = np.cumsum([0] + [len(q[0]) for q in parts]); P, N, UV, T = (np.concatenate([q[k] for q in parts]) for k in (0, 1, 2, 4)); F = np.concatenate([q[3] + s for q, s in zip(parts, start)])
print('mold: %d triangles published, %d kept' % (before, len(F)))
if '--dry' in sys.argv:
    for s, name in enumerate(SLOTS): print('  %-40s %6d' % (name, (T[F[:, 0]] == s).sum()))

pack = Pack(1.0); used = np.unique(F); print('corners', len(used))
def mesh(p, n, uv, f, tone=None):
    order = np.unique(f, return_index=True); u = order[0][np.argsort(order[1], kind='stable')]; inv = np.empty(len(p), int); inv[u] = np.arange(len(u)); f = inv[f]
    g = dict(position=pack.stream(p[u], 3), normal=pack.stream(n[u], 3, ([-1] * 3, [1] * 3), 1022), uv=pack.stream(uv[u], 2, levels=16383))
    if tone is not None: g['tone'] = pack.stream(tone[u], 1, ([0.0], [255.0]), 255)
    wide = len(u) > 65535; flat = f.ravel()
    if wide: raise ValueError('too many corners')
    g['index'] = dict(byteOffset=pack.ints(flat, 1), count=int(flat.size), itemSize=1, componentType='uint16', predictor='delta-component', byteOrder='planar'); return g


out = dict(net=dict(step=STEP, u0=U0, v0=V0, columns=NU, rows=NV, points=pack.stream(net.reshape(-1, 3), 3)), outline=pack.stream(outline, 2), window=pack.stream(window, 2),
           mold=mesh(P, N, UV, F, T), slots=SLOTS)
data = squeeze(b''.join(pack.chunks)); import hashlib
os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(os.path.join(OUT, 'seat.*'))]
name = 'seat.%s.bin.gz' % hashlib.sha256(data).hexdigest()[:16]; open(os.path.join(OUT, name), 'wb').write(data); out['file'] = name
open(os.path.join(OUT, 'seat.json'), 'w', encoding='utf8', newline='\n').write(json.dumps(out, separators=(',', ':')) + '\n'); print(name, len(data), 'bytes')

"""The parts, in millimetres in the seat's frame (x across, y towards the back, z up: the package's own axes)."""
from scipy.interpolate import CubicSpline
from trimesh.triangles import closest_point
from surface import *
from patches import ZONE, cut_face, ends, extra, in_rows, swell

_source = np.load(os.path.join(HERE, 'source', 'seat-surface.npz'))
S = Surface(_source['net'])
OUTLINE, WINDOW = _source['outline'].astype(float), _source['window'].astype(float)      # the trimmed edge, and the right-hand hip window
WINDOWS = [WINDOW, WINDOW[::-1] * [-1, 1]]
OUTLINE = resample(OUTLINE, 4.5, corner=9); HOLES = [resample(c, 3.5, corner=9) for c in WINDOWS]
TOW = 2.0
CUT_V = 120.0                     # where the shell parts in two to show its cut edge: across the pan, through nine of the ten patches


# ---- the finished shell ----
def split(outline, v, step=3.0, also=()):
    """The outline as a lower and an upper loop that share the points of the straight line at v (`also`: more places along it)."""
    p = outline; up = p[:, 1] > v; k = np.where(up != np.roll(up, -1))[0]
    if len(k) != 2: raise ValueError('the line meets the outline %d times' % len(k))
    q = np.roll(p, -1, 0); x = [p[i] + (q[i] - p[i]) * (v - p[i, 1]) / (q[i, 1] - p[i, 1]) for i in k]; r, l = sorted(range(2), key=lambda i: -x[i][0]); i, j = k[r], k[l]
    n = int(round((x[r][0] - x[l][0]) / step)); u = np.linspace(x[r][0], x[l][0], n + 1); also = np.asarray(also, float); u = u if not len(also) else np.sort(np.r_[u[np.abs(u[:, None] - also).min(1) > 0.3 * step], also])[::-1]; line = np.c_[u, np.full(len(u), v)]; m = len(p)
    upper, lower = p[np.arange(i + 1, i + 1 + (j - i) % m) % m], p[np.arange(j + 1, j + 1 + (i - j) % m) % m]; far = lambda c: c[np.linalg.norm(c[:, None] - line[[0, -1]][None], axis=2).min(1) > 0.4 * step]
    return np.r_[far(lower), line], np.r_[far(upper), line[::-1]]


def shell(h=12.0):
    """Two solids that meet in a plain cut (no rounding there), so together they are one body; thicker over the patches, on the outside."""
    out = []; loops = split(OUTLINE, CUT_V, also=ends(CUT_V))
    for loop, holes, line in zip(loops, ((), HOLES), (1, -1)):
        g = Region(loop, holes, h); cut = np.abs(g.uv[:, 1] - CUT_V) < 1e-6; r = np.where(cut, 0.0, 0.5); m = solid(S, g, 0, WALL + extra(g.uv), rounds=(r, r), open_ring=cut); q = loop[np.abs(loop[:, 1] - CUT_V) < 1e-6]
        out.append(in_rows(welded(swell(S, cut_face(S, m, q, (1, 2)).done())), h))
    return out


def ply(h=15.0):
    """One layer of the finished shell: the sheet that lies against the mould. The other nineteen are the same sheet, set back."""
    g = Region(OUTLINE, HOLES, h); more = np.zeros((0, 2))
    for _ in range(3):          # (where two edges come close a triangle could span them, and no corner would know how far in its middle lies)
        e = np.unique(np.sort(g.tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0); at = distance(g.uv, OUTLINE, *HOLES); mid = g.uv[e].mean(1); far = distance(mid, OUTLINE, *HOLES); k = (far > 1.5) & (at[e].mean(1) < 0.6 * far); more = np.r_[more, mid[k]]
        if k.any(): g = Region(OUTLINE, HOLES, h, also=more)
    p, n = S.off(g.uv, 0.5 * WALL / PLIES); m = Mesh(); m.add(p, n, g.uv, g.tri, 0, distance(g.uv, OUTLINE, *HOLES)); return in_rows(m.done(), h)


# ---- what lies on a part has to lie on its flat triangles, not on the smooth sheet they stand for ----
class Skin:
    """One face of finished meshes, asked by weave coordinates like a sheet: off(uv, w) is the place w mm behind it (nearest triangle in the seams)."""

    def __init__(self, meshes, back):
        a, c = [], []
        for m in meshes:
            q, p = m['uv'][m['f']], m['p'][m['f']]; e = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); l = np.linalg.norm(e, axis=1); d, b = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; flat = np.abs(d[:, 0] * b[:, 1] - d[:, 1] * b[:, 0]) > 0.3 * l
            t = [k for k in m['groups'] if k[0] == 0][0]; first = np.zeros(len(q), bool); first[t[1] // 3:(t[1] + t[2]) // 3] = True; k = np.flatnonzero(flat & first & (l > 1e-6)); side = (e[k] * S.normal(q[k].mean(1))).sum(1) < 0; k = k[side == back]; a.append(q[k]); c.append(p[k])
        self.q, self.p = np.concatenate(a), np.concatenate(c); self.tree = cKDTree(self.q.mean(1))

    def place(self, uv):
        uv = np.asarray(uv, float).reshape(-1, 2); k = self.tree.query(uv, 24)[1]; q = self.q[k]; a, b, v = q[:, :, 1] - q[:, :, 0], q[:, :, 2] - q[:, :, 0], uv[:, None] - q[:, :, 0]; d = a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
        y, z = (v[..., 0] * b[..., 1] - v[..., 1] * b[..., 0]) / d, (a[..., 0] * v[..., 1] - a[..., 1] * v[..., 0]) / d; w = np.stack([1 - y - z, y, z], 2); i = w.min(2).argmax(1); r = np.arange(len(uv)); return (self.p[k[r, i]] * w[r, i][:, :, None]).sum(1)

    def off(self, uv, w): n = S.normal(uv); return self.place(uv) - n * np.broadcast_to(np.asarray(w, float), (len(n),))[:, None], n


# ---- the mould ----
MOULD_GAP, MOULD_WALL, SEAM = 0.6, 30.0, 1.4      # clear of the laminate, thickness (after the CAD mould file), and the open seam between blocks


def mould_wall(uv):
    """30 mm, less where the seat is hollow (the inner face would fold there)."""
    k = S.bend(uv)[0]; return np.minimum(MOULD_WALL, 0.62 / np.maximum(k, 1e-4))


def _steps(x, base, size, at): return base + size * sum((-1) ** i * step_up(a - 1.6, a + 1.6, x) for i, a in enumerate(at))


SEAMS_ACROSS = {                  # v as a function of u, with a step or two in each block (schematic)
    'pan': lambda u: _steps(u, 128, 18, (-84, 62)), 'rear': lambda u: _steps(u, 268, -20, (-96, 70)), 'hip': lambda u: _steps(np.abs(u), 122, 10, (205,)), 'side': lambda u: 272 + 0 * u,
    'waist': lambda u: _steps(u, 396, 22, (-120, 96)), 'neck': lambda u: _steps(u, 540, -20, (-104, 58)), 'chest': lambda u: _steps(u, 690, 18, (-110, 84)), 'wing': lambda u: _steps(np.abs(u), 744, 18, (315,)),
    'armpit': lambda u: 638 + 0 * u,
}
SEAMS_ALONG = {                   # u as a function of v
    'centre': lambda v: _steps(v, -8, 18, (334, 468, 610, 800)), 'root': lambda v: _steps(v, 146, 8, (74, 205)), 'shoulder': lambda v: _steps(v, 206, 14, (772,)),
}


def _toward(f, along):
    """Signed distance (nearly) from a seam: positive on the side of growing v (across) or growing u (along)."""
    def d(uv):
        x, y = (uv[:, 1], uv[:, 0]) if along else (uv[:, 0], uv[:, 1]); return (y - f(x)) / np.sqrt(1 + ((f(x + 0.5) - f(x - 0.5)) ** 2))
    return d


ACROSS = {k: _toward(f, False) for k, f in SEAMS_ACROSS.items()}; ALONG = {k: _toward(f, True) for k, f in SEAMS_ALONG.items()}
_side = lambda uv: uv * [1, 1]
_mirror = lambda d: (lambda uv: d(uv * [-1, 1]))
_neg = lambda d: (lambda uv: -d(uv))
_root = {+1: ALONG['root'], -1: _mirror(ALONG['root'])}; _shoulder = {+1: ALONG['shoulder'], -1: _mirror(ALONG['shoulder'])}; _centre = {+1: ALONG['centre'], -1: _neg(ALONG['centre'])}
BLOCKS = [('front pan', 'black', [_neg(ACROSS['pan']), _neg(_root[1]), _neg(_root[-1])]), ('rear pan', 'blue', [ACROSS['pan'], _neg(ACROSS['rear']), _neg(_root[1]), _neg(_root[-1])])]
for _s, _n, _hip in ((1, 'right', 'grey'), (-1, 'left', 'dark')):
    BLOCKS += [(f'{_n} hip, front', _hip, [_root[_s], _neg(ACROSS['hip'])]), (f'{_n} hip, rear', _hip, [_root[_s], ACROSS['hip'], _neg(ACROSS['side'])]),
               (f'{_n} waist', 'grey', [_centre[_s], ('or', ACROSS['rear'], _root[_s]), ('or', ACROSS['side'], _neg(_root[_s])), _neg(ACROSS['waist'])]), (f'{_n} back, lower', 'grey', [_centre[_s], ACROSS['waist'], _neg(ACROSS['neck'])]),
               (f'{_n} back, middle', 'grey', [_centre[_s], ACROSS['neck'], _neg(ACROSS['chest']), ('or', _neg(_shoulder[_s]), _neg(ACROSS['armpit']))]), (f'{_n} back, upper', 'grey', [_centre[_s], ACROSS['chest'], _neg(_shoulder[_s])]),
               (f'{_n} shoulder, lower', 'grey', [_shoulder[_s], ACROSS['armpit'], _neg(ACROSS['wing'])]), (f'{_n} shoulder, upper', 'grey', [_shoulder[_s], ACROSS['wing']])]


def _within(rules, uv, gap):
    v = [np.maximum(*[g(uv) for g in r[1:]]) if isinstance(r, tuple) else r(uv) for r in rules]; return np.min(v, 0) - 0.5 * gap


def _signed(uv, loop): d = distance(uv, loop); return np.where(inside(uv, loop), d, -d)


def block_outlines(step=2.5):
    """name -> (colour, outline, holes) of every printed block, in the flat."""
    out, edge = {}, []
    def rim(uv):
        if not edge: edge.append(np.minimum.reduce([_signed(uv, OUTLINE), *[-_signed(uv, w) for w in HOLES]]))      # (the same points every time)
        return edge[0]
    for name, colour, rules in BLOCKS:
        value = lambda uv: np.minimum(_within(rules, uv, SEAM), rim(uv)); l = [c for c in contour(value, ((-460, -10), (460, 940)), step) if abs(signed_area(c)) > 60]
        body = [c for c in l if signed_area(c) > 0]
        if len(body) != 1: raise ValueError('%s comes out in %d pieces' % (name, len(body)))
        out[name] = (colour, body[0], [c for c in l if signed_area(c) < 0])
    return out


def thin_out(p, tolerance=0.06, longest=6.0):
    """Drops curve points that a straight line replaces within `tolerance`."""
    keep = [0]; n = len(p); i = 0
    while i < n - 1:
        j = i + 1
        while j < n - 1:
            a, b = p[i], p[(j + 1)]; d = b - a; l = np.linalg.norm(d)
            if l > longest: break
            q = p[i + 1:j + 1] - a
            if np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]).max() / max(l, 1e-9) > tolerance: break
            j += 1
        keep.append(j); i = j
    return p[keep] if np.linalg.norm(p[keep[-1]] - p[0]) > 0.3 else p[keep[:-1]]


def blocks(h=15.0):
    out = {}
    for name, (colour, body, holes) in block_outlines().items():
        g = Region(thin_out(body), [thin_out(c) for c in holes], h, split=5); rim = distance(g.uv, OUTLINE, *HOLES) < 0.6; t = mould_wall(g.uv); r = np.where(rim, np.minimum(5.0, 0.3 * t), 0.5)
        out[name] = (colour, welded(solid(S, g, -MOULD_GAP - t, -MOULD_GAP, rounds=(r, 0.5), steps=(4, 1), edge='flat', slots=(0, 0)).done()))
    return out


def seam_lines(step=0.25, even=2.0):
    """name -> the seam's points in the flat, `even` mm apart, cut off at the outline and the windows."""
    lines = {}; u, v = np.arange(-460, 460, step), np.arange(-10, 940, step)
    def put(name, p, rules):
        k = _signed(p, OUTLINE) > 0
        for w in HOLES: k &= _signed(p, w) < 0
        for r in rules: k &= r(p) > 0
        e = np.flatnonzero(np.diff(np.r_[0, k.astype(int), 0])); runs = [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a > 70]
        for i, (a, b) in enumerate(runs): q = p[a:b]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t = np.linspace(0, s[-1], int(round(s[-1] / even)) + 1); lines[name if len(runs) == 1 else '%s %d' % (name, i + 1)] = np.c_[np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])]
    row = lambda f: np.c_[u, SEAMS_ACROSS[f](u)]; col = lambda f, s=1: np.c_[s * SEAMS_ALONG[f](v), v]
    put('pan', row('pan'), [_neg(_root[1]), _neg(_root[-1])]); put('rear pan', row('rear'), [_neg(_root[1]), _neg(_root[-1])]); put('waist', row('waist'), []); put('neck', row('neck'), []); put('chest', row('chest'), [_neg(_shoulder[1]), _neg(_shoulder[-1])]); put('centre', col('centre'), [ACROSS['rear']])
    for s, n in ((1, 'right'), (-1, 'left')):
        put(f'{n} hip root', col('root', s), [_neg(ACROSS['side'])]); put(f'{n} hip', row('hip'), [_root[s]]); put(f'{n} hip, back', row('side'), [_root[s]]); put(f'{n} wing', row('wing'), [_shoulder[s]]); put(f'{n} shoulder', np.r_[np.c_[s * np.arange(300, 207, -step), np.full(len(np.arange(300, 207, -step)), 638.0)], col('shoulder', s)[v > 638]], [])
    return lines


def ribbon(L, line, depth, half, face, rise=0.0, mesh=None, slot=0, stretch=None, turn=0.0):
    """A narrow strip along a line in the flat: `half` its half width, `rise` how far its middle stands proud, face +1 towards the driver."""
    p = np.asarray(line, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; side = np.c_[-d[:, 1], d[:, 0]]; half = np.broadcast_to(np.asarray(half, float), (len(p), 2)) if np.ndim(half) != 1 else np.c_[half, half]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s = s / s[-1] if stretch is None else stretch[0] + (stretch[1] - stretch[0]) * s / s[-1]; cols = (-1.0, -0.45, 0.45, 1.0) if rise else (-1.0, 1.0); rows = []
    for c in cols:
        q = p + side * (np.where(c < 0, half[:, 0], half[:, 1]) * c)[:, None]; w = np.broadcast_to(np.asarray(depth(q) if callable(depth) else depth, float), (len(p),)); P, n = L.off(q, w - face * rise * (abs(c) < 1)); o = L.off(p + side, 0)[0] - L.off(p - side, 0)[0]; o /= np.linalg.norm(o, axis=1)[:, None]
        N = n * face + (o * (0.5 * c) if rise else 0); rows.append((P, N / np.linalg.norm(N, axis=1)[:, None], np.c_[s, np.full(len(p), c + turn)]))
    mesh = mesh or Mesh(); k = len(p); i = np.arange(k - 1); f = []
    for r in range(len(cols) - 1): a, b = r * k, (r + 1) * k; f.append(np.stack([np.c_[a + i, a + i + 1, b + i], np.c_[a + i + 1, b + i + 1, b + i]], 1))
    f = np.stack(f, 1).reshape(-1, 3)                       # (in the order of the run, so that a share of the triangles is a share of the length)
    mesh.add(np.concatenate([r[0] for r in rows]), np.concatenate([r[1] for r in rows]), np.concatenate([r[2] for r in rows]), f if face > 0 else f[:, ::-1], slot); return mesh


def _to_edge(line):
    """The line with its ends drawn out: to the edge it stops short of (the trimmed edge or a window), else into the seam it meets. And which edges those are."""
    line = np.asarray(line, float); ends = []; more = []
    for at, by in ((0, 3), (-1, -4)):
        p = line[at]; d = p - line[by]; d /= np.linalg.norm(d); q = p + d * np.linspace(0, 6, 121)[:, None]; out = _signed(q, OUTLINE) < 0
        for w in HOLES: out |= _signed(q, w) > 0
        ends.append(q[out.argmax()] if out.any() else None); more.append(q[out.argmax()] if out.any() else p + d * 2.2)
    return np.r_[more[:1], line, more[1:]], ends


class Blocks:
    """The printed blocks as they are drawn, for what lies on their rims: level(p, n) is how far each point has to go along its n to lie on them."""

    def __init__(self, meshes): self.t = np.concatenate([m['p'][m['f']] for m in meshes]); self.tree = cKDTree(self.t.mean(1))
    def level(self, p, n): k = 40; j = self.tree.query(p, k)[1]; q = np.repeat(p, k, 0); v = closest_point(self.t[j.ravel()], q) - q; i = np.linalg.norm(v, axis=1).reshape(-1, k).argmin(1); return (v.reshape(-1, k, 3)[np.arange(len(p)), i] * n).sum(1)


def _over_rim(mesh, place, into, half, proud, stretch=(0.0, 1.0), turn=0.0, on=None):
    """The filled seam across the mould's rim, following its rounding and its bend. into: the seam's own direction at that end (it need not be square
    to the rim); stretch: the seam's coordinate where the strip leaves the driver's face and at its other end; on: the blocks it has to lie on."""
    loop = min((OUTLINE, *HOLES), key=lambda c: distance(place[None], c)[0]); d = dense(loop, 0.5); k = np.linalg.norm(d - place, axis=1).argmin(); cols = np.linspace(-1, 1, 9); at = [(k + int(round(c * half / 0.5))) % len(d) for c in cols]; tangent = lambda j: (lambda a: a / np.linalg.norm(a))(d[(j + 6) % len(d)] - d[j - 6]); P, N, U = [], [], []
    here = tangent(k); same = np.sign(here @ [-into[1], into[0]]); square = np.array([here[1], -here[0]]); slant = float(np.clip((into @ here) / (into @ square), -0.7, 0.7))          # (how far the seam runs along the rim for a millimetre towards it)
    for c, j in zip(cols, at):
        q = d[j]; along = tangent(j); o = np.array([along[1], -along[0]]); lean = slant * along
        if (_signed(q[None] + 2 * o, loop)[0] > 0) == (loop is OUTLINE): o, lean = -o, -lean          # (off the seat)
        t = float(mould_wall(q[None])[0]); r = min(5.0, 0.3 * t); g = np.linspace(0, np.pi / 2, 9); rows = [*[(q - (o + lean) * r * (1 - np.sin(a)), -MOULD_GAP - t + r * (1 - np.cos(a)), a) for a in g], *[(q, -MOULD_GAP - 0.5 - (t - r - 0.5) * (1 - f), np.pi / 2) for f in (0.25, 0.5, 0.75, 1.0)], (q, -MOULD_GAP, 0.75 * np.pi)]
        for i, (f, w, a) in enumerate(rows):
            e = S.off(np.array([f + o * 0.4]), w)[0][0] - S.off(np.array([f - o * 0.4]), w)[0][0]; e /= np.linalg.norm(e); p, n = [x[0] for x in S.off(f[None], w)]; m = np.cos(a) * n + np.sin(a) * e; P.append(p); N.append(m); U.append((stretch[0] + (stretch[1] - stretch[0]) * i / (len(rows) - 1), c * same + turn, proud * (1 - 0.7 * abs(c))))
    P, N, U = np.array(P), np.array(N), np.array(U); P = P + N * (U[:, 2] + (np.clip(on.level(P, N), -0.6, 0.6) if on else 0))[:, None]
    k = len(rows); i = np.arange(k - 1); f = np.concatenate([np.stack([np.c_[a * k + i, a * k + i + 1, a * k + k + i], np.c_[a * k + i + 1, a * k + k + i + 1, a * k + k + i]], 1).reshape(-1, 3) for a in range(len(cols) - 1)]); c = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); f = np.where(((c * N[f[:, 0]]).sum(1) < 0)[:, None], f[:, ::-1], f); mesh.add(P, N, U[:, :2], f, 0)


SMEAR = 4.4                       # half the width of a strip of putty; the finish draws a filled line of 2 to 5 mm in it, and thin smears beside it
INNER, RIM = 3.0, 6.0             # added to the strip's cross coordinate on the driver's side, where the finish leaves the seam mostly open, and over the rim


def putty():
    """name -> (the filled seam, its length, whether it begins and ends at a rim): a strip on each face of the mould and over its rim, all filled
    together. And the open seams' dark, once for all."""
    fill, dark, made = {}, Mesh(), [m for _, m in blocks().values()]; faces = {1: Skin(made, False), -1: Skin(made, True)}; drawn = Blocks(made); inner = lambda q: -MOULD_GAP - mould_wall(q)
    for k, (name, line) in enumerate(seam_lines().items()):
        line, ends = _to_edge(line); m = Mesh(); length = float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum()); short = np.ones(len(line), bool)
        for e in ends:
            if e is not None: r = min(5.0, 0.3 * float(mould_wall(e[None])[0])); short &= np.linalg.norm(line - e, axis=1) > r - 1.0
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))] / length; part = (s[short][0], s[short][-1])
        ribbon(faces[-1], line, 0.05, SMEAR, -1, rise=0.12, mesh=m); ribbon(faces[1], line[short], -0.05, SMEAR, 1, rise=0.2, mesh=m, stretch=part, turn=INNER)
        for e, x, d in zip(ends, ((part[0], 0.0), (part[1], 1.0)), (line[1] - line[0], line[-1] - line[-2])):
            if e is not None: _over_rim(m, e, d, SMEAR, 0.34, x, RIM, drawn); _over_rim(dark, e, d, 1.1, -1.6)          # (it goes on where the strips of both faces end)
        fill[name] = (m.done(), length, [int(e is not None) for e in ends]); ribbon(S, line, -MOULD_GAP - 1.6, 1.1, -1, mesh=dark); ribbon(S, line[short], lambda q: inner(q) + 1.6, 1.1, 1, mesh=dark)
    return fill, dark.done()


# ---- the laid cloth: the sheet S, and what it does past the edge of the mould ----
class Laid:
    """S inside the trimmed edge; outside it the cloth droops and stands off in shallow waves, always away from the mould's way out.
    level: no waves, but this even height among them (-1 the troughs, 1 the crests): what a taut film lies on."""

    def __init__(self, level=None): self.wave = lambda uv, *a: np.full(len(uv), float(level)) if level is not None else np.clip(wander(uv, *a), -1, 1)

    def place(self, uv):
        uv = np.asarray(uv, float).reshape(-1, 2); e = np.where(inside(uv, OUTLINE), 0.0, distance(uv, OUTLINE)); n = S.normal(uv); flat = np.clip(n @ RELEASE, 0, 1) ** 2
        wave = 7.0 * step_up(6, 75, e) * (1 + 0.95 * self.wave(uv, 92, 5)) + 1.6 * step_up(20, 70, e) * (1 + self.wave(uv, 34, 9)); return S.at(uv) - n * wave[:, None] + RELEASE * (0.0052 * e * e * flat)[:, None]

    def off(self, uv, w):
        uv = np.asarray(uv, float).reshape(-1, 2); d = 0.6; n = np.cross(self.place(uv + [d, 0]) - self.place(uv - [d, 0]), self.place(uv + [0, d]) - self.place(uv - [0, d])); n /= np.linalg.norm(n, axis=1)[:, None]
        n = np.where((inside(uv, OUTLINE) & (distance(uv, OUTLINE) > 2))[:, None], S.normal(uv), n); return self.place(uv) - n * np.broadcast_to(np.asarray(w, float), (len(uv),))[:, None], n


LAID = Laid()
FRINGE = 12.0


CUTS = [(-250, -72), (256, -82), (374, -20), (389, 170), (306, 262), (306, 566), (494, 640), (519, 664), (511, 868), (296, 1000), (-290, 1008), (-500, 876), (-522, 656), (-474, 622), (-306, 574), (-306, 256), (-396, 164), (-368, -26)]


def raw_edge():
    """The outline of the laid cloth: straight cuts from corner to corner, 35 to 150 mm past the trimmed edge, a millimetre or two out of line. At the
    waist that is the main sheet's own straight side."""
    c = np.asarray(CUTS, float); p = resample(c, 6.0, corner=0.05); q = p + np.c_[wander(p, 60, 3), wander(p, 60, 8)] * 1.2; return resample(smooth(q, 2), 6.0, corner=9)


RAW = raw_edge()
BODY = inset(RAW, FRINGE - 1.0)        # where the solid laminate ends and the loose threads begin


def _depth_at(uv): return WALL + extra(uv) - 3.2 * (1 - step_up(0, 34, np.where(inside(uv, BODY), distance(uv, BODY), 0)))


def _threads(mesh, a, slot):
    """The frayed edge outside a run of points on BODY's side: one sheet at the middle of the laminate's rim (the finish cuts it into tows)."""
    d = np.gradient(a, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; o = np.c_[d[:, 1], -d[:, 0]]; k = len(a); i = np.arange(k - 1)
    for w in (0.45, 1.25):
        rows = [LAID.off(a + o * t, w) for t in (-1.5, 0.5 * FRINGE, FRINGE)]; mesh.add(np.concatenate([r[0] for r in rows]), np.concatenate([r[1] for r in rows]), np.concatenate([a + o * t for t in (-1.5, 0.5 * FRINGE, FRINGE)]),
            np.concatenate([np.r_[np.c_[r * k + i, (r + 1) * k + i, r * k + i + 1], np.c_[r * k + i + 1, (r + 1) * k + i, (r + 1) * k + i + 1]] for r in range(2)]), slot, np.repeat([FRINGE + 1.5, 0.5 * FRINGE, 0.0], k))
    return mesh


def strays(loop, seed=23, every=95.0, longest=36.0):
    """Long loose threads: (where on the cut edge, the way out, length, how far each drifts to a side), in the flat."""
    r = np.random.RandomState(seed); s = np.r_[0, np.cumsum(closed_length(loop))]; at = np.sort(r.uniform(0, s[-1], int(s[-1] / every))); d = np.roll(loop, -2, 0) - np.roll(loop, 2, 0); d /= np.linalg.norm(d, axis=1)[:, None]; out = []
    for x in at: k = max(0, min(int(np.searchsorted(s, x)) - 1, len(loop) - 1)); out.append((loop[k], np.array([d[k, 1], -d[k, 0]]), float(14 + (longest - 14) * r.uniform() ** 2.2), float(r.uniform(-1, 1) * 0.45)))
    return out


def stray(mesh, L, w, root, way, long, drift, slot, half=0.55):
    """One long loose thread, a narrow strip on both sides alike; `extra` of 9999 tells the finish so."""
    t = np.linspace(-0.45, 1, 9); side = np.array([-way[1], way[0]]); line = root + way * (t * long)[:, None] + side * (drift * long * np.maximum(t, 0) ** 2)[:, None]; half = half * np.minimum(1, 1.6 - 1.2 * np.maximum(t, 0)); rows = [L.off(line + side * (c * half)[:, None], w) for c in (-1, 1)]; i = np.arange(len(t) - 1); k = len(t)
    mesh.add(np.concatenate([r[0] for r in rows]), np.concatenate([r[1] for r in rows]), np.concatenate([line - side * half[:, None], line + side * half[:, None]]), np.r_[np.c_[i, i + 1, k + i], np.c_[i + 1, k + i + 1, k + i]], slot, 9999.0)


def _with_strays(mesh, run, slot):
    """The strays that hang from this run of BODY's edge."""
    d = cKDTree(run); [stray(mesh, LAID, 0.9, *t, slot) for t in strays(RAW) if d.query(t[0])[0] < FRINGE + 1.0]; return mesh


def laminate(h=15.0):
    """All the plies in one body, untrimmed: over the windows, over the notches, out to the frayed edge."""
    g = Region(BODY, (), h); m = solid(LAID, g, 0, _depth_at(g.uv), slots=(0, 2)); _threads(m, np.r_[BODY, BODY[:1]], 3); _with_strays(m, BODY, 3); return in_rows(welded(swell(S, m.done())), h)


def laid_ply(h=17.0):
    """One wet layer, untrimmed. Under the patches it has the trimmed layer's own points, so that a patch lies on either."""
    q = ply()['uv']; g = Region(RAW, (), h, also=q[inside(q, ZONE)], bare=ZONE); p, n = LAID.off(g.uv, 0.5 * WALL / PLIES); m = Mesh(); m.add(p, n, g.uv, g.tri, 0, distance(g.uv, RAW)); return in_rows(m.done(), h)


KERF = 1.0


def offcut_outlines():
    """name -> (loop in the flat, how many of its points at the end are the shell's own edge). Six long pieces round the edge, a cut's width between them."""
    t, b = OUTLINE, resample(BODY, 5.0, corner=9); at = [(224, 22), (232, 306), (330, 858)]; ends = [*at, *[(-u, v) for u, v in at[::-1]]]       # places on the trimmed edge, right side up and left side down
    i = [int(np.linalg.norm(t - e, axis=1).argmin()) for e in ends]; out = {}; names = ['right hip', 'right side', 'top', 'left side', 'left hip', 'front']
    def beyond(k):
        d = np.roll(t, -3, 0)[k] - np.roll(t, 3, 0)[k]; d = np.array([d[1], -d[0]]) / np.linalg.norm(d); r = b - t[k]; along = r @ d; off = np.abs(r @ [-d[1], d[0]]); return int(np.where((along > 0) & (along < 140), off, 1e9).argmin())
    j = [beyond(k) for k in i]
    for n, name in enumerate(names):
        a0, a1, b0, b1 = i[n], i[(n + 1) % 6], j[n], j[(n + 1) % 6]; inner = t[np.arange(a0, a0 + (a1 - a0) % len(t) + 1) % len(t)].copy(); outer = b[np.arange(b0, b0 + (b1 - b0) % len(b) + 1) % len(b)].copy()
        for edge, near in ((0, 1), (-1, -2)):
            d = outer[edge] - inner[edge]; d = np.array([-d[1], d[0]]) / np.linalg.norm(d); d *= np.sign(d @ (inner[near] - inner[edge])) * 0.5 * KERF; inner[edge] += d; outer[edge] += d
        def cut(p, q): m = max(2, int(np.linalg.norm(q - p) / 5)); return p + (q - p) * np.linspace(0, 1, m + 1)[1:-1, None]
        out[name] = (np.r_[outer, cut(outer[-1], inner[-1]), inner[::-1], cut(inner[0], outer[0])], outer, inner)
    return out


def offcuts(h=14.0):
    """What the trim takes away: the six long pieces, whose inner edges are the shell's own points, and the two window blanks."""
    out = {}
    for name, (loop, outer, inner) in offcut_outlines().items():
        g = Region(loop, (), h); raw = distance(g.uv, BODY) < 0.5; m = solid(LAID, g, 0, _depth_at(g.uv), rounds=(np.where(raw, 0.5, 0.0),) * 2, slots=(0, np.where(raw, 2, 1))); _threads(m, outer, 3); _with_strays(m, outer[1:-1], 3); out[name] = welded(m.done())
    for hole, name in zip(HOLES, ('right window', 'left window')): p = hole if signed_area(hole) > 0 else hole[::-1]; g = Region(inset(p, KERF), (), h); out[name] = welded(solid(LAID, g, 0, WALL, rounds=(0.0, 0.0)).done())
    return out


def trim_lines():
    """The final outline, drawn 0.6 mm above the back of the laminate's own triangles, in the order of the cut: round the edge, then the two windows."""
    out, skin = {}, Skin([laminate()], True)
    for name, loop in (('edge', np.roll(OUTLINE, -int(OUTLINE[:, 1].argmin()), 0)), ('right window', HOLES[0]), ('left window', HOLES[1])):
        p = resample(loop, 2.5, corner=9); p = np.r_[p, p[:2]]; out[name] = ribbon(skin, p, 0.6, 0.8, -1, stretch=(0, 1)).done()
    return out


# ---- a flat brush, at its own origin: the middle of the bristles' tip, handle towards +y, flat side towards +z ----
def brush():
    """Slots: 0 bristles, 1 metal band, 2 wood. 50 mm wide, 215 mm long (read from the photographs, no lettering)."""
    m = Mesh()
    def loft(rows, slot, around, corner, cap=(False, False)):
        """rows: (y, half width, half thickness); a rounded rectangle, `corner` its corner's share of the thickness."""
        a = np.linspace(0, 2 * np.pi, around, endpoint=False) + 1e-6; c, s = np.cos(a), np.sin(a); ring = []
        for y, w, t in rows:
            p = 2.0 / corner; k = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p); ex = w - t; x = np.sign(c) * (ex + t * np.abs(c) * k) if ex > 0 else w * c * k; x = np.where(np.abs(c) < 1e-3, 0, x); u = np.linspace(-1, 1, around // 2 + 1); ring.append(np.c_[x, np.full(around, y), t * s * k])
        P = np.array(ring); du = np.roll(P, -1, 1) - np.roll(P, 1, 1); dv = np.gradient(P, axis=0); n = np.cross(dv, du); n /= np.maximum(np.linalg.norm(n, axis=2)[:, :, None], 1e-9); r = len(rows); i, j = np.meshgrid(np.arange(r - 1), np.arange(around), indexing='ij'); i, j = i.ravel(), j.ravel(); q = (j + 1) % around
        W = np.stack([np.cumsum(np.linalg.norm(np.roll(P, 1, 1) - P, axis=2), 1), P[:, :, 1]], 2); m.add(P.reshape(-1, 3), n.reshape(-1, 3), W.reshape(-1, 2), np.r_[np.c_[i * around + j, (i + 1) * around + j, i * around + q], np.c_[i * around + q, (i + 1) * around + j, (i + 1) * around + q]], slot)
        for end, on in zip((0, -1), cap):
            if on: c0 = P[end].mean(0); N = np.tile([0, -1.0 if end == 0 else 1.0, 0], (around + 1, 1)); f = np.c_[np.arange(around), (np.arange(around) + 1) % around, np.full(around, around)]; m.add(np.r_[P[end], c0[None]], N, np.r_[P[end], c0[None]][:, [0, 2]], f if end == 0 else f[:, ::-1], slot)
    y = np.linspace(0, 56, 15); loft([(b, 25.6 - 0.9 * (b / 56), 1.6 + 5.6 * np.sqrt(min(1, b / 34)) if b > 0 else 1.0) for b in y], 0, 72, 0.6, (True, False))
    loft([(53, 25.2, 7.4), (53.4, 25.9, 8.0), (58, 26.0, 8.1), (59.4, 26.6, 8.7), (60.8, 26.0, 8.1), (66, 26.05, 8.35), (72, 26.1, 8.5), (78, 26.05, 8.35), (84, 26.0, 8.1), (85.4, 26.6, 8.7), (86.8, 26.0, 8.1), (91, 25.9, 8.0), (91.4, 25.2, 7.4)], 1, 72, 0.5, (True, True))
    t = np.r_[np.linspace(0, 0.9, 26), 0.9 + 0.1 * np.sin(np.linspace(0, 0.5 * np.pi, 11))[1:]]; knots = [0, .10, .22, .42, .62, .80, .90]; wide = CubicSpline(knots, [25, 24.4, 19, 12.4, 12.2, 14.2, 11.0])(np.minimum(t, 0.9)); thick = np.interp(t, [0, .2, .8, .9], [7.3, 7.0, 6.2, 5.2]); end = np.sqrt(np.maximum(1 - np.maximum(0, (t - 0.9) / 0.1) ** 2, 0)); end[-1] = 0.03; wide, thick = wide * np.where(t > 0.9, 0.35 * end + 0.65 * end * (1 - (t - 0.9) / 0.13), 1), thick * end; loft([(91 + 124 * a, w, h_) for a, w, h_ in zip(t, wide, thick)], 2, 48, 0.75, (False, True))
    return m.done()

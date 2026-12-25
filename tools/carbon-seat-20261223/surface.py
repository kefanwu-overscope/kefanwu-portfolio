"""The seat's one master surface, and how flat pieces on it become solids.

Everything in the package is made from one smooth sheet S(u, v): the face of the shell that lies against the mould (the driver's side),
in millimetres. u is the distance to the left or right of the centre line, v the distance along it from the front edge, both measured on
the cloth when it is laid out flat, so (u, v) are at the same time the weave's own coordinates. A thing at depth w lies w mm behind S
(the laminate is w = 0 to 5) and the mould in front of it (w below 0). Written by fit_surface.py; read here."""
import os
import numpy as np
from scipy.spatial import Delaunay, cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
STEP = 12.0                                    # the control net's pitch, mm
U0, V0 = -600.0, -300.0
NU, NV = 103, 121
UNITS = 0.00460888917225829                    # model units in a millimetre (the published package's own scale)
RELEASE = np.array([0.0, -np.cos(np.radians(20)), np.sin(np.radians(20))])   # the way the mould leaves the shell
WALL = 5.0                                     # the CAD shell's wall, mm
PLIES = 20


def _b(t, d):
    if d == 0: r = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6]
    elif d == 1: r = [-(1 - t) ** 2 / 2, (3 * t ** 2 - 4 * t) / 2, (-3 * t ** 2 + 2 * t + 1) / 2, t ** 2 / 2]
    else: r = [1 - t, 3 * t - 2, -3 * t + 1, t]
    return np.stack(r, -1) / STEP ** d


class Surface:
    def __init__(self, net): self.net = np.asarray(net, float).reshape(NV, NU, 3)

    def at(self, uv, du=0, dv=0):
        uv = np.asarray(uv, float).reshape(-1, 2)
        a = np.clip((uv[:, 0] - U0) / STEP, 0, NU - 3 - 1e-9); b = np.clip((uv[:, 1] - V0) / STEP, 0, NV - 3 - 1e-9)
        i, j = a.astype(int), b.astype(int); bu, bv = _b(a - i, du), _b(b - j, dv)
        P = self.net[j[:, None, None] + np.arange(4)[None, :, None], i[:, None, None] + np.arange(4)[None, None, :]]
        return np.einsum('nj,ni,njik->nk', bv, bu, P)

    def normal(self, uv):
        """Unit normal, towards the driver."""
        n = np.cross(self.at(uv, 1, 0), self.at(uv, 0, 1)); return n / np.linalg.norm(n, axis=1)[:, None]

    def off(self, uv, w):
        """The point at depth w behind S (w may be one number or one for each point), and the normal there."""
        n = self.normal(uv); return self.at(uv) - n * np.broadcast_to(np.asarray(w, float), (len(n),))[:, None], n

    def bend(self, uv):
        """The two principal curvatures, 1/mm; positive where the sheet is hollow towards the driver."""
        a, b = self.at(uv, 1, 0), self.at(uv, 0, 1); n = np.cross(a, b); n /= np.linalg.norm(n, axis=1)[:, None]
        E, F, G = (a * a).sum(1), (a * b).sum(1), (b * b).sum(1)
        L, M, N = ((self.at(uv, 2, 0) * n).sum(1)), ((self.at(uv, 1, 1) * n).sum(1)), ((self.at(uv, 0, 2) * n).sum(1))
        H = (E * N - 2 * F * M + G * L) / (2 * (E * G - F * F)); K = (L * N - M * M) / (E * G - F * F); r = np.sqrt(np.maximum(H * H - K, 0))
        return H + r, H - r


# ---- curves in the flat ----
def closed_length(p): return np.linalg.norm(np.roll(p, -1, 0) - p, axis=1)


def resample(p, step, corner=0.5):
    """A closed curve in even steps, corners kept (a turn of more than `corner` radians at one point)."""
    p = np.asarray(p, float); d = np.roll(p, -1, 0) - p; a = np.arctan2(d[:, 1], d[:, 0]); turn = np.abs((a - np.roll(a, 1) + np.pi) % (2 * np.pi) - np.pi)
    c = np.where(turn > corner)[0]
    if len(c) == 0: c = np.array([0])
    out = []
    for k, i in enumerate(c):
        j = c[(k + 1) % len(c)]; q = p[i:j + 1] if j > i else np.r_[p[i:], p[:j + 1]]
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(1, int(round(s[-1] / step))); t = np.linspace(0, s[-1], n + 1)[:-1]
        out.append(np.c_[np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])])
    return np.concatenate(out)


def inside(P, poly):
    P = np.asarray(P, float); x, y = P[:, 0], P[:, 1]; r = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, 0)):
        if y0 != y1: r ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return r


def signed_area(p): q = np.roll(p, -1, 0); return 0.5 * float((p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]).sum())


def dense(p, step=1.0):
    q = np.roll(p, -1, 0); return np.concatenate([a + (b - a) * np.linspace(0, 1, max(1, int(np.ceil(np.linalg.norm(b - a) / step))), endpoint=False)[:, None] for a, b in zip(p, q)])


def distance(P, *curves): return cKDTree(np.concatenate([dense(c) for c in curves])).query(P)[0]


def inset(p, by):
    """The curve moved to its left (into a counter-clockwise loop) by a small amount."""
    d = np.roll(p, -1, 0) - p; d /= np.linalg.norm(d, axis=1)[:, None]; e = np.roll(d, 1, 0); n = np.c_[-d[:, 1], d[:, 0]] + np.c_[-e[:, 1], e[:, 0]]
    n /= np.maximum(np.linalg.norm(n, axis=1)[:, None], 1e-9); c = np.maximum((n * np.c_[-d[:, 1], d[:, 0]]).sum(1), 0.5); return p + n * (by / c)[:, None]


class Region:
    """A flat piece: an outline (counter-clockwise), its holes (clockwise), and triangles that keep every outline point. split: how often an edge that
    the triangles cannot keep may be halved (its own line stays). also: more points inside; bare: an outline within which there are only those."""

    def __init__(self, outline, holes=(), h=12.0, split=0, also=None, bare=None):
        outline = np.asarray(outline, float); outline = outline if signed_area(outline) > 0 else outline[::-1]
        holes = [np.asarray(q, float) for q in holes]; holes = [q if signed_area(q) < 0 else q[::-1] for q in holes]
        rings = [outline, *holes]; lo, hi = outline.min(0) - h, outline.max(0) + h
        r = h * np.sqrt(3) / 2; i0, i1 = int(np.floor(lo[0] / h)) - 1, int(np.ceil(hi[0] / h)) + 1; j0, j1 = int(np.floor(lo[1] / r)), int(np.ceil(hi[1] / r))
        gi, gj = np.meshgrid(np.arange(i0, i1 + 1), np.arange(j0, j1 + 1)); points = np.c_[((gi + 0.5 * (gj % 2)) * h).ravel(), (gj * r).ravel()]
        k = inside(points, outline)
        for q in holes: k &= ~inside(points, q)
        points = points[k]; points = points[distance(points, *rings) > 0.55 * h]; points = points if bare is None else points[~inside(points, bare)]; points = points if also is None else np.r_[points, also]
        self.rings = []; n = 0
        for q in rings: self.rings.append(np.arange(n, n + len(q))); n += len(q)
        self.uv = np.concatenate([*rings, points]); t = Delaunay(self.uv).simplices
        a, b, c = self.uv[t[:, 0]], self.uv[t[:, 1]], self.uv[t[:, 2]]; s = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
        t = np.where((s < 0)[:, None], t[:, [0, 2, 1]], t); m = (a + b + c) / 3; k = inside(m, outline) & (np.abs(s) > 1e-7)
        for q in holes: k &= ~inside(m, q)
        self.tri = t[k]
        e = {(int(x), int(y)) for f in self.tri for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
        lost = [[(int(x), int(y)) not in e for x, y in zip(ring, np.roll(ring, -1))] for ring in self.rings]
        if any(map(any, lost)):
            if not split: raise ValueError('an outline edge is missing at %s' % self.uv[next(r[i] for r, l in zip(self.rings, lost) for i, x in enumerate(l) if x)])
            more = [np.concatenate([[q[i], 0.5 * (q[i] + q[(i + 1) % len(q)])] if x else [q[i]] for i, x in enumerate(l)]) for q, l in zip(rings, lost)]; self.__init__(more[0], more[1:], h, split=split - 1, also=also, bare=bare)


class Mesh:
    """Triangles with normals, weave coordinates and one more number for each corner."""

    def __init__(self): self.p, self.n, self.uv, self.e, self.f, self.count, self.groups = [], [], [], [], [], 0, []

    def add(self, p, n, uv, tri, slot=0, extra=0.0):
        p = np.asarray(p, float); k = len(p); self.p.append(p); self.n.append(np.asarray(n, float)); self.uv.append(np.asarray(uv, float) if uv is not None else np.zeros((k, 2)))
        self.e.append(np.broadcast_to(np.asarray(extra, float), (k,)).copy()); self.f.append(np.asarray(tri) + self.count); self.groups.append((slot, len(tri))); self.count += k; return self

    def done(self):
        slots = sorted({s for s, _ in self.groups}); f = []; groups = []; start = 0
        for s in slots:
            part = [t for t, (g, _) in zip(self.f, self.groups) if g == s]; part = np.concatenate(part); f.append(part); groups.append((s, start, 3 * len(part))); start += 3 * len(part)
        return dict(p=np.concatenate(self.p), n=np.concatenate(self.n), uv=np.concatenate(self.uv), e=np.concatenate(self.e), f=np.concatenate(f), groups=groups)


def strip(a, b, closed=True):
    """Triangles between two rows of the same number of points: row a then row b, seen with a below b and running to the right."""
    k = np.arange(len(a) if closed else len(a) - 1); m = len(a); q = (k + 1) % m
    return np.r_[np.c_[a[k], a[q], b[q]], np.c_[a[k], b[q], b[k]]]


def solid(S, region, front, back, mesh=None, slots=(0, 1), rounds=(0.5, 0.5), steps=(1, 1), edge='run', open_ring=None):
    """The piece as a solid between two depths (front < back; each one number or one for each point), its edges rounded.
    rounds: the radius at the front and the back edge, a number or one for each point; steps: straight pieces a rounding is made of.
    edge: what the corner coordinates of the rim mean: 'run' (mm along the rim, mm deep) or 'flat' (the weave's own, as on the faces).
    slots: for the faces and for the rim (the rim's: a number, or one for each point).
    open_ring: outline points (true or false for each point) between which no rim is made."""
    mesh = mesh or Mesh(); uv = region.uv; n0 = len(uv); full = lambda x: np.broadcast_to(np.asarray(x, float), (n0,)).copy(); front, back = full(front), full(back); rf, rb = full(rounds[0]), full(rounds[1])
    ring = np.zeros(n0, bool); ring[np.concatenate(region.rings)] = True; rf[~ring] = 0; rb[~ring] = 0; ff, fb = uv.copy(), uv.copy()
    for r in region.rings: ff[r] = inset(uv[r], rf[r]); fb[r] = inset(uv[r], rb[r])
    pf, nf = S.off(ff, front); pb, nb = S.off(fb, back); mesh.add(pf, nf, ff, region.tri, slots[0]); mesh.add(pb, -nb, fb, region.tri[:, ::-1], slots[0])
    for r in region.rings:
        m = len(r); q = uv[r]; d = np.roll(q, -1, 0) - q; a = np.arctan2(d[:, 1], d[:, 0]); sharp = np.abs((a - np.roll(a, 1) + np.pi) % (2 * np.pi) - np.pi) > 0.6; s = np.r_[0, np.cumsum(closed_length(q))]
        rows = []                                          # flat place, depth, and how far the normal has turned from the face to the rim
        for j in range(steps[0] + 1): g = 0.5 * np.pi * j / steps[0]; rows.append((inset(q, rf[r] * (1 - np.sin(g))), front[r] + rf[r] * (1 - np.cos(g)), g))
        for j in range(steps[1] + 1): g = 0.5 * np.pi * (1 - j / steps[1]); rows.append((inset(q, rb[r] * (1 - np.sin(g))), back[r] - rb[r] * (1 - np.cos(g)), np.pi - g))
        i, k = np.arange(m), (np.arange(m) + 1) % m
        if open_ring is not None: keep = ~(open_ring[r][i] & open_ring[r][k]); i, k = i[keep], k[keep]
        put = []
        for f, w, g in rows:
            p, n = S.off(f, w); o = lambda t: np.cross(t, n) / np.maximum(np.linalg.norm(np.cross(t, n), axis=1), 1e-9)[:, None]; mid = o(np.roll(p, -1, 0) - np.roll(p, 1, 0)); after, before = o(np.roll(p, -1, 0) - p), o(p - np.roll(p, 1, 0))
            on, off = np.where(sharp[:, None], after, mid), np.where(sharp[:, None], before, mid); lay = lambda x: np.cos(g) * n + np.sin(g) * x; put.append((p, lay(on), lay(off), w - front[r], f))
        for (p0, a0, b0, w0, f0), (p1, a1, b1, w1, f1) in zip(put[:-1], put[1:]):
            P = np.concatenate([p0[i], p0[k], p1[i], p1[k]]); N = np.concatenate([a0[i], b0[k], a1[i], b1[k]])
            W = np.concatenate([np.c_[s[i], w0[i]], np.c_[s[i + 1], w0[k]], np.c_[s[i], w1[i]], np.c_[s[i + 1], w1[k]]]) if edge == 'run' else np.concatenate([f0[i], f0[k], f1[i], f1[k]])
            c = np.arange(len(i)); m_ = len(i); which = np.broadcast_to(np.asarray(slots[1]), (n0,)); which = np.minimum(which[r[i]], which[r[k]])
            for q_ in np.unique(which): o_ = c[which == q_]; mesh.add(P, N, W, np.r_[np.c_[o_, o_ + 2 * m_, o_ + m_], np.c_[o_ + m_, o_ + 2 * m_, o_ + 3 * m_]], int(q_))
    return mesh


def welded(mesh):
    """The same mesh with corners that agree in everything written once."""
    k = np.c_[np.round(mesh['p'] * 1e4), np.round(mesh['n'] * 2e3), np.round(mesh['uv'] * 1e3), np.round(mesh['e'] * 1e2)].astype(np.int64); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); f = inv[mesh['f']]; good = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    if not good.all():
        groups, start = [], 0
        for s, a, c in mesh['groups']: n = int(good[a // 3:(a + c) // 3].sum()); groups.append((s, start, 3 * n)); start += 3 * n
        f = f[good]
    else: groups = mesh['groups']
    used, i = np.unique(f, return_inverse=True); first, f = first[used], i.reshape(-1, 3)
    return dict(p=mesh['p'][first], n=mesh['n'][first], uv=mesh['uv'][first], e=mesh['e'][first], f=f, groups=groups)


def contour(value, box, step):
    """The closed curves on which value(points) is 0 inside `box`, each with the positive side on its left."""
    (x0, y0), (x1, y1) = box; x = np.arange(x0, x1 + step, step); y = np.arange(y0, y1 + step, step); gx, gy = np.meshgrid(x, y); z = value(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape); z = np.where(z == 0, 1e-9, z); up = z > 0; link = {}; place = {}
    def cross(j, i, vertical):
        key = (j, i, vertical)
        if key not in place:
            a = z[j, i]; b = z[j + 1, i] if vertical else z[j, i + 1]; t = a / (a - b); place[key] = (x[i], y[j] + step * t) if vertical else (x[i] + step * t, y[j])
        return key
    odd = up[:-1, :-1].astype(int) + 2 * up[:-1, 1:] + 4 * up[1:, 1:] + 8 * up[1:, :-1]
    for j, i in zip(*np.where((odd > 0) & (odd < 15))):
        B, R, T, L = (j, i, False), (j, i + 1, True), (j + 1, i, False), (j, i, True); c = odd[j, i]
        # (start and end of the piece of curve in this square, the positive side on the left)
        table = {1: [(L, B)], 2: [(B, R)], 3: [(L, R)], 4: [(R, T)], 6: [(B, T)], 7: [(L, T)], 8: [(T, L)], 9: [(T, B)], 11: [(T, R)], 12: [(R, L)], 13: [(R, B)], 14: [(B, L)], 5: [(L, B), (R, T)], 10: [(B, R), (T, L)]}
        for a, b in table[c]: link[cross(*b)] = cross(*a)
    out = []
    while link:
        s, c = link.popitem(); l = [s]
        while c != s: l.append(c); c = link.pop(c)
        p = np.array([place[k] for k in l]); out.append(p)
    return sorted(out, key=lambda p: -abs(signed_area(p)))


def smooth(p, turns):
    for _ in range(turns): p = 0.25 * np.roll(p, 1, 0) + 0.5 * p + 0.25 * np.roll(p, -1, 0)
    return p


def step_up(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def wander(uv, size, seed):
    """An even, smooth, repeatable unevenness between about -1 and 1; `size` is the length of its waves."""
    r = np.random.RandomState(seed); uv = np.asarray(uv, float); out = np.zeros(len(uv))
    for k in range(7): a, f, h = r.uniform(0, 2 * np.pi), 2 * np.pi / size * r.uniform(0.6, 1.5), r.uniform(0, 2 * np.pi); out += np.sin(f * (np.cos(a) * uv[:, 0] + np.sin(a) * uv[:, 1]) + h)
    return out / 3.2

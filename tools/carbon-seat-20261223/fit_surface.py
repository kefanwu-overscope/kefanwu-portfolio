"""Makes source/seat-surface.npz, the smooth sheet everything else is built from, out of the published CAD shell.

  <Python with numpy and scipy> tools/carbon-seat-20261223/fit_surface.py            writes the file
  ... fit_surface.py --check                                                       compares with the file in the tree

1. The published package's `mat_carbon` mesh is the CAD shell (no point of it was ever moved). Its two halves have two skins each; the
   right half's skin that lies against the mould is taken.
2. It is laid flat with as little stretch as possible (as-rigid-as-possible, centre line kept straight): the weave's coordinates.
3. A smooth bicubic sheet goes through its points (both sides mirrored), past the window's rolled lip and 100 mm out over the edge.
4. The side walls that lean in over the mould (up to about 5 degrees) are opened just enough for a straight pull with 1 degree to spare.
Prints how far the result lies from the CAD."""
import gzip, json, sys
import scipy.sparse as sp
import scipy.sparse.linalg as sl
from scipy.sparse.csgraph import connected_components, dijkstra
from surface import *

ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); PUBLISHED = os.path.join(ROOT, 'assets', 'studio-motion', 'carbonSeat', 'manifest.0bf7f9454f6e0f98.json')
SMOOTH, LIP, DRAFT, FLARE = 30.0, 9.0, 1.0, 12.0


def published():
    m = json.load(open(PUBLISHED, encoding='utf8')); g = m['nodes'][0]['geometry']; raw = gzip.decompress(open(os.path.join(os.path.dirname(PUBLISHED), m['buffers']['geometry']['url']), 'rb').read())
    p = np.frombuffer(raw, '<f4', 3 * g['position']['count'], g['position']['byteOffset']).reshape(-1, 3).astype(float) / UNITS
    n, at = g['index']['count'], g['index']['byteOffset']; b = np.frombuffer(raw, 'u1', 2 * n, at).astype(np.int64); f = (np.cumsum(b[:n] | b[n:] << 8) & 0xffff).reshape(-1, 3)
    _, first, inv = np.unique(np.round(p * 200).astype(int), axis=0, return_index=True, return_inverse=True); f = inv.ravel()[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; return p[first], f


def face_normals(p, f): n = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); a = np.linalg.norm(n, axis=1); return n / np.maximum(a, 1e-12)[:, None], a / 2


def edges_of(f):
    e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); owner = np.repeat(np.arange(len(f)), 3); o = np.lexsort((e[:, 1], e[:, 0])); return e[o], owner[o]


def skins(p, f):
    """The mesh's pieces, parted where it turns by more than 50 degrees."""
    n, a = face_normals(p, f); e, w = edges_of(f); same = np.where((e[1:] == e[:-1]).all(1))[0]; i, j = w[same], w[same + 1]; k = (n[i] * n[j]).sum(1) > np.cos(np.radians(50))
    c, l = connected_components(sp.coo_matrix((np.ones(k.sum()), (i[k], j[k])), shape=(len(f),) * 2), directed=False); area = np.bincount(l, a); return [f[l == q] for q in np.argsort(-area)[:4]]


def compact(p, f): u, i = np.unique(f, return_inverse=True); return p[u], i.reshape(-1, 3)


def halve(p, f):
    e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); u, i = np.unique(e, axis=0, return_inverse=True); i = i.reshape(-1, 3) + len(p)
    return np.r_[p, 0.5 * (p[u[:, 0]] + p[u[:, 1]])], np.r_[np.c_[f[:, 0], i[:, 0], i[:, 2]], np.c_[i[:, 0], f[:, 1], i[:, 1]], np.c_[i[:, 2], i[:, 1], f[:, 2]], np.c_[i[:, 0], i[:, 1], i[:, 2]]]


def loops(f):
    e, w = edges_of(f); once = np.ones(len(e), bool); s = (e[1:] == e[:-1]).all(1); once[1:][s] = False; once[:-1][s] = False; rim = {tuple(x) for x in e[once]}; nxt = {}
    for t in f:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if (min(a, b), max(a, b)) in rim: nxt[int(a)] = int(b)
    out = []
    while nxt:
        s, c = nxt.popitem(); l = [s]
        while c != s: l.append(c); c = nxt.pop(c)
        out.append(l)
    return sorted(out, key=len, reverse=True)


def lay_flat(p, f):
    n = len(p); a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; l = np.linalg.norm(b - a, axis=1); x = (b - a) / l[:, None]; N = np.cross(b - a, c - a); A = np.linalg.norm(N, axis=1); y = np.cross(N / A[:, None], x)
    q = np.zeros((len(f), 3, 2)); q[:, 1, 0] = l; q[:, 2, 0] = ((c - a) * x).sum(1); q[:, 2, 1] = ((c - a) * y).sum(1); turn = [(i, (i + 1) % 3, (i + 2) % 3) for i in range(3)]
    cot = np.stack([((q[:, j] - q[:, i]) * (q[:, k] - q[:, i])).sum(1) / np.maximum(A, 1e-9) for i, j, k in turn], 1).clip(0.02, 20)
    I = np.concatenate([np.r_[f[:, j], f[:, k]] for i, j, k in turn]); J = np.concatenate([np.r_[f[:, k], f[:, j]] for i, j, k in turn]); W = np.concatenate([np.r_[cot[:, i], cot[:, i]] / 2 for i in range(3)])
    L = sp.coo_matrix((W, (I, J)), (n, n)).tocsr(); L = (sp.diags(np.asarray(L.sum(1)).ravel()) - L).tocsc()
    # the centre line, walked along its own edges from the front
    e, _ = edges_of(f); once = np.ones(len(e), bool); s = (e[1:] == e[:-1]).all(1); once[1:][s] = False; once[:-1][s] = False; e = e[once & (np.abs(p[e][:, :, 0]) < 0.02).all(1)]
    d = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1); ends = [i for i in np.unique(e) if (e == i).sum() == 1]; start = min(ends, key=lambda i: p[i, 1] + p[i, 2]); s = dijkstra(sp.coo_matrix((d, (e[:, 0], e[:, 1])), (n, n)).tocsr(), directed=False, indices=start)
    pin = np.unique(e); pin = pin[np.argsort(s[pin], kind='stable')]; along = s[pin]
    # first a conformal map with the centre line fixed, then as rigid as possible with only its straightness kept
    w = 1 / np.sqrt(2 * (A / 2)); r = np.tile(np.arange(len(f)), 3); M = [(q[:, k] - q[:, j]) * w[:, None] for i, j, k in turn]
    re = sp.coo_matrix((np.concatenate([m[:, 0] for m in M]), (r, f.T.ravel())), (len(f), n)); im = sp.coo_matrix((np.concatenate([m[:, 1] for m in M]), (r, f.T.ravel())), (len(f), n)); B = sp.bmat([[re, -im], [im, re]]).tocsr()
    fix = np.r_[pin, n + pin]; free = np.setdiff1d(np.arange(2 * n), fix); g = np.zeros(2 * n); g[n + pin] = along; Bf = B[:, free]; g[free] = sl.spsolve((Bf.T @ Bf).tocsc(), -Bf.T @ (B[:, fix] @ g[fix])); U = np.c_[g[:n], g[n:]]
    fu, fv = np.setdiff1d(np.arange(n), pin), np.setdiff1d(np.arange(n), pin[:1]); Lu, Lv = sl.splu(L[fu][:, fu]), sl.splu(L[fv][:, fv])
    for _ in range(300):
        P = U[f]; S_ = sum(cot[:, i, None, None] * np.einsum('ni,nj->nij', P[:, j] - P[:, k], q[:, j] - q[:, k]) for i, j, k in turn); a, _, b = np.linalg.svd(S_); R = a @ b; bad = np.linalg.det(R) < 0; a[bad, :, 1] *= -1; R = a @ b; h = np.zeros((n, 2))
        for i, j, k in turn: t = np.einsum('nij,nj->ni', R, q[:, j] - q[:, k]) * cot[:, i, None] / 2; np.add.at(h, f[:, j], t); np.add.at(h, f[:, k], -t)
        U = np.zeros_like(U); U[fu, 0] = Lu.solve(h[fu, 0]); U[fv, 1] = Lv.solve(h[fv, 1])
    P = U[f]; X = np.stack([P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]], 2) @ np.linalg.inv(np.stack([q[:, 1], q[:, 2]], 2)); print('stretch when laid flat, 5 to 95 %%: %.3f to %.3f' % tuple(np.percentile(np.linalg.svd(X)[1], [5, 95]))); return U


def basis(uv, du=0, dv=0):
    from surface import _b
    a = np.clip((uv[:, 0] - U0) / STEP, 0, NU - 3 - 1e-9); b = np.clip((uv[:, 1] - V0) / STEP, 0, NV - 3 - 1e-9); i, j = a.astype(int), b.astype(int); W = np.einsum('nj,ni->nji', _b(b - j, dv), _b(a - i, du)).reshape(-1, 16)
    C = ((j[:, None, None] + np.arange(4)[None, :, None]) * NU + i[:, None, None] + np.arange(4)[None, None, :]).reshape(-1, 16); return sp.csr_matrix((W.ravel(), C.ravel(), np.arange(0, 16 * len(uv) + 1, 16)), (len(uv), NU * NV))


def spline(p, f, U, first, window):
    """Through the CAD's own corners (each weighs as much as the area round it), as smooth as SMOOTH asks; the window's rolled lip left out."""
    _, a = face_normals(p, f); w = np.zeros(len(p)); np.add.at(w, f.ravel(), np.repeat(a / 3, 3)); w *= 0.02; p0, f0 = first; _, a0 = face_normals(p0, f0); w0 = np.zeros(len(p0)); np.add.at(w0, f0.ravel(), np.repeat(a0 / 3, 3)); w[:len(p0)] += w0
    w[distance(U, window) < LIP] = 0; A = basis(np.r_[U, U * [-1, 1]]); X = np.r_[p, p * [-1, 1, 1]]; w = np.r_[w, w]
    gu, gv = np.meshgrid(U0 + STEP * (np.arange((NU - 3) * 2) + .5) / 2, V0 + STEP * (np.arange((NV - 3) * 2) + .5) / 2); g = np.c_[gu.ravel(), gv.ravel()]; q = STEP * STEP / 4
    K = sum(c * (M.T @ M) for c, M in ((q, basis(g, 2, 0)), (2 * q, basis(g, 1, 1)), (q, basis(g, 0, 2)))); C = np.asarray(sl.spsolve((A.T @ sp.diags(w) @ A + 10 * SMOOTH ** 2 * K).tocsc(), A.T @ (w[:, None] * X))).reshape(NV, NU, 3)
    return 0.5 * (C + C[:, ::-1] * [-1, 1, 1])


def ease(C, outline):
    c0 = C.reshape(-1, 3); gu, gv = np.meshgrid(np.arange(3, 560, 6), np.arange(-297, 1110, 6)); q = np.c_[gu.ravel(), gv.ravel()]; ins = inside(q, outline); far = np.where(ins, 0, distance(q, outline))
    eps = np.sin(np.radians(DRAFT + np.clip(far / 80, 0, 1) * FLARE)); act = far < 130; mid = (NU - 1) // 2; j, i = np.meshgrid(np.arange(NV), np.arange(NU), indexing='ij'); k = np.abs(i - mid); o = k > 0
    T = sp.csr_matrix((np.where(i > mid, 1.0, -1.0)[o], ((j * NU + i)[o], (j * mid + k - 1)[o])), (NU * NV, NV * mid)); Bu, Bv, B0 = basis(q, 1, 0), basis(q, 0, 1), basis(q); Hu, Hv, H0 = (Bu @ T).tocsr(), (Bv @ T).tocsr(), (B0 @ T).tocsr()
    K = 36 * sum(s * (M.T @ M) for s, M in ((1, basis(q, 2, 0) @ T), (2, basis(q, 1, 1) @ T), (1, basis(q, 0, 2) @ T))); R = (H0.T @ sp.diags(np.where(ins, 1.0, np.exp(-far / 20)) * 0.004 + 1e-6) @ H0 + 40 * K + sp.identity(NV * mid) * 1e-7).tocsc(); y = np.zeros(NV * mid)
    for _ in range(60):
        c = c0.copy(); c[:, 0] += T @ y; a, b = Bu @ c, Bv @ c; n = np.cross(a, b); J = np.linalg.norm(n, axis=1); s = eps + 0.002 - (n @ RELEASE) / J; k = np.where(act & (s > 0))[0]
        if not len(k): break
        A = sp.diags(np.cross(b, RELEASE)[k, 0] / J[k]) @ Hu[k] + sp.diags(np.cross(RELEASE, a)[k, 0] / J[k]) @ Hv[k]; y = y + 0.7 * sl.splu((R + 2e3 * (A.T @ A)).tocsc(), permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True)).solve(-(R @ y) + 2e3 * (A.T @ s[k]))
    c = c0.copy(); c[:, 0] += T @ y; d = np.abs(H0 @ y)[ins]; print('side walls opened by at most %.2f mm (99 %% of the seat: under %.2f mm)' % (d.max(), np.percentile(d, 99))); return c.reshape(NV, NU, 3)


def make():
    p, f = published(); s = [(*compact(p, g),) for g in skins(p, f)]; right = [(q, g) for q, g in s if q[:, 0].mean() > 0]; facing = lambda q, g: (face_normals(q, g)[0] @ RELEASE * face_normals(q, g)[1]).sum(); right.sort(key=lambda t: -facing(*t)); (p0, f0), back = right[0], right[1]
    q, g = p0, f0
    for _ in range(2): q, g = halve(q, g)
    U = lay_flat(q, g); rim = loops(f0); half = U[rim[0]]; window = U[rim[1]]; window = window if signed_area(window) > 0 else window[::-1]
    # the outline: from the front's centre round the right side to the top's centre, and its mirror
    half = half if signed_area(half) > 0 else half[::-1]; on = np.abs(half[:, 0]) < 0.05; k = np.where(on)[0][half[on][:, 1].argmin()]; half = np.roll(half, -k, 0); on = np.abs(half[:, 0]) < 0.05; half = half[:np.where(on[1:])[0][0] + 2].copy(); half[0, 0] = half[-1, 0] = 0; outline = np.r_[half, half[1:-1][::-1] * [-1, 1]]
    C = ease(spline(q, g, U, (p0, f0), window), outline); hole = inset(resample(window, 3.0, corner=9), -2.0); surface = Surface(C)
    report(surface, outline, window, (p0, f0), back); return dict(net=C.astype('<f4'), outline=outline.astype('<f4'), window=hole.astype('<f4'))


def report(S, outline, window, front, back):
    gu, gv = np.meshgrid(np.arange(1, 460, 4), np.arange(-2, 930, 4)); q = np.c_[gu.ravel(), gv.ravel()]; q = q[inside(q, outline)]; q = q[~inside(q, window)]; q = q[distance(q, window) > LIP]; P, n = S.off(q, 0); B, _ = S.off(q, WALL)
    def gap(points, mesh):
        p, f = mesh; m, a = face_normals(p, f)
        for _ in range(3): p, f = halve(p, f)
        m, _ = face_normals(p, f); c = p[f].mean(1); k = cKDTree(c).query(points, 6)[1]; return np.abs(((points[:, None] - c[k]) * m[k]).sum(2)).min(1)
    for name, points, mesh in (('face against the mould', P, front), ('back face', B, back)): d = gap(points, mesh); print('%s: from the CAD, half the seat within %.2f mm, 95 %% within %.2f, 99 %% within %.2f, worst %.2f' % (name, *np.percentile(d, [50, 95, 99, 100])))
    print('least angle to the release direction: %.2f degrees; size %s mm' % (np.degrees(np.arcsin((n @ RELEASE).min())), np.round(2 * np.abs(P[:, 0]).max(), 1)))


if __name__ == '__main__':
    made = make(); path = os.path.join(HERE, 'source', 'seat-surface.npz')
    if '--check' in sys.argv:
        old = np.load(path); d = max(float(np.abs(made[k] - old[k]).max()) for k in made); print('largest difference from the file: %.5f mm' % d); sys.exit(d > 0.02)
    np.savez_compressed(path, **made); print('wrote', os.path.relpath(path, ROOT))

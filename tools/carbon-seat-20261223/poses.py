"""Stored poses: a movement kept as a few control nets of one smooth sheet, with their times. Written here, read back by stored-poses-20261223.js.

A net has (nu + 2) x (nv + 2) points over a square grid of `step` mm that begins at `low` in the piece's flat coordinates; the sheet is the uniform
cubic B-spline of it. Between two keys every point follows a cubic through its neighbours in time, so one time always gives one shape."""
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl

FINE, COARSE = 0.05, 0.4             # millimetres: the steps the resting pose and the moving poses are written in


def _w(t): return np.stack([(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6], -1)
def _d(t): return np.stack([-(1 - t) ** 2 / 2, (3 * t ** 2 - 4 * t) / 2, (-3 * t ** 2 + 2 * t + 1) / 2, t ** 2 / 2], -1)


def rows(uv, low, step, nu, nv, du=0, dv=0):
    """The 16 net points and shares of each place."""
    a, b = (np.asarray(uv, float) - low).T / step; i, j = np.clip(np.floor(a).astype(int), 0, nu - 2), np.clip(np.floor(b).astype(int), 0, nv - 2); A, B = (_d if du else _w)(a - i), (_d if dv else _w)(b - j)
    k = ((j[:, None, None] + np.arange(4)[None, :, None]) * (nu + 2) + i[:, None, None] + np.arange(4)[None, None, :]).reshape(-1, 16); w = np.einsum('ni,nj->nij', B, A).reshape(-1, 16) / step ** (du + dv)
    return sp.csr_matrix((w.ravel(), k.ravel(), np.arange(0, 16 * len(uv) + 1, 16)), (len(uv), (nu + 2) * (nv + 2)))


def fit(uv, values, low, step, nu, nv, weight=None, calm=0.02):
    """Net(s) through values (places x 3, or keys x places x 3)."""
    n = (nu + 2) * (nv + 2); at = np.arange(n).reshape(nv + 2, nu + 2); D = []
    for a, b, c in ((at[:, :-2], at[:, 1:-1], at[:, 2:]), (at[:-2], at[1:-1], at[2:])): m = a.size; D.append(sp.csr_matrix((np.tile([1.0, -2.0, 1.0], m), np.stack([a.ravel(), b.ravel(), c.ravel()], 1).ravel(), np.arange(0, 3 * m + 1, 3)), (m, n)))
    D = sp.vstack(D); A = rows(uv, low, step, nu, nv); W = sp.diags(np.ones(len(uv)) if weight is None else weight); lu = sl.splu((A.T @ W @ A + calm ** 2 * D.T @ D + 1e-9 * sp.identity(n)).tocsc()); v = np.asarray(values, float); one = v.ndim == 2; v = v[None] if one else v
    out = np.stack([lu.solve(A.T @ (W @ x)) for x in v]); return out[0] if one else out


def blend(times, t):
    """The keys that make the shape at time t and their shares: a cubic whose slope at each key is that of the parabola through its neighbours."""
    n = len(times); t = min(max(t, times[0]), times[-1]); k = min(max(int(np.searchsorted(times, t, side='right')) - 1, 0), n - 2); h = times[k + 1] - times[k]; s = (t - times[k]) / h; out = {k: 0.0, k + 1: 0.0}
    def add(i, w): out[i] = out.get(i, 0.0) + w
    add(k, (1 + 2 * s) * (1 - s) ** 2); add(k + 1, s * s * (3 - 2 * s))
    for i, w in ((k, s * (1 - s) ** 2 * h), (k + 1, s * s * (s - 1) * h)):
        if 0 < i < n - 1: a, b = times[i] - times[i - 1], times[i + 1] - times[i]; add(i - 1, -w * b / (a * (a + b))); add(i, w * (b - a) / (a * b)); add(i + 1, w * a / (b * (a + b)))
    return out


def shape(nets, times, t): return sum(w * nets[k] for k, w in blend(times, t).items())


def choose(x, times, most, close):
    """Which frames to keep: always the one the others miss by the most, until they miss by less than `close` mm or there are `most`."""
    keep = [0, len(x) - 1]
    while len(keep) < most:
        T = times[keep]; worst, at = 0, None
        for k in range(len(x)):
            if k in keep: continue
            e = np.linalg.norm(x[k] - shape(x[keep], T, times[k]), axis=1); e = np.percentile(e, 98)
            if e > worst: worst, at = e, k
        if worst < close: break
        keep = sorted(keep + [at])
    return keep, worst


def quiet(q, steps, times, row, start=1.4833, share=(12, 22)):
    """The main sheet as it is packed. In the simulation, with the rest already lying still, the end that hangs over the pan swung out sideways, one corner after the other, drawn out to
    eight times its length, and snapped back within a tenth of a second. From the key at `start` on, its net rows below share[0] go straight to where they come to rest, slower and
    slower; those above share[1] keep what was worked out. The keys up to there and the resting one stay to the last bit."""
    q, steps, T = np.asarray(q, float), np.asarray(steps, float), np.round(np.asarray(times, float), 4); nets = np.cumsum(q * steps[:, None, None], 0); a = int(np.argmin(np.abs(T - start)))
    j = np.arange(nets.shape[1]) // row; m = np.clip((share[1] - j) / (share[1] - share[0]), 0, 1); m = (m * m * (3 - 2 * m))[:, None]
    for k in range(a + 1, len(T) - 1): s = 1 - (1 - (T[k] - T[a]) / (T[-1] - T[a])) ** 3; nets[k] = m * (nets[a] + s * (nets[-1] - nets[a])) + (1 - m) * nets[k]
    return pack(nets)[:2]


def pack(nets, coarse=COARSE):
    """Whole numbers: each key as its difference from the one before as read back. -> (keys x points x 3 integers, step of each key, nets as read back)"""
    n = len(nets); steps = [coarse] * (n - 1) + [FINE]; before = np.zeros_like(nets[0]); q, back = [], []
    for net, s in zip(nets, steps): d = np.rint((net - before) / s).astype(np.int64); before = before + d * s; q.append(d); back.append(before)
    return np.array(q), steps, np.array(back)

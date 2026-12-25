"""Which points lie inside a closed mesh, and the shortest way out of it."""
import numpy as np
from scipy.spatial import cKDTree
from trimesh.triangles import closest_point

TREES = {}


def within(points, p, f, block=400):
    """Which points lie inside the closed mesh. The nearest triangle's own side settles most of those outside; for the rest, how often the mesh winds round them."""
    key = (id(p), len(f)); out = np.zeros(len(points), bool); lo, hi = p.min(0), p.max(0); k = np.where(((points > lo) & (points < hi)).all(1))[0]
    if key not in TREES: t = p[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); l = np.linalg.norm(n, axis=1); g = l > 0.01; t = t[g]; TREES[key] = (p, cKDTree(t.mean(1)), t, n[g] / l[g][:, None])
    _, tree, t, n = TREES[key]
    if not len(k): return out
    m = min(28, len(t)); d, j = tree.query(points[k], m); q = np.repeat(points[k], m, 0); c = closest_point(t[j.ravel()], q); v = q - c; l = np.linalg.norm(v, axis=1).reshape(-1, m); side = (v * n[j.ravel()]).sum(1).reshape(-1, m); least = l.min(1); tie = l < least[:, None] + 1e-3          # (every triangle that is as near must say the same)
    plain = (np.where(tie, np.abs(side) - 0.7 * l, 1.0) > 0).all(1) & (least > 1e-6); out_, in_ = np.where(tie, side > 0, True).all(1), np.where(tie, side < 0, True).all(1); clear = plain & (out_ | in_); far = (d[:, 0] > 45); k = k[(~clear | in_) & ~far]; t = t.astype(np.float32)
    for i in range(0, len(k), block):
        q = points[k[i:i + block], None].astype(np.float32); a, b, c = t[None, :, 0] - q, t[None, :, 1] - q, t[None, :, 2] - q; la, lb, lc = [np.sqrt((x * x).sum(2)) for x in (a, b, c)]
        out[k[i:i + block]] = 2 * np.arctan2((a * np.cross(b, c)).sum(2), la * lb * lc + (a * b).sum(2) * lc + (b * c).sum(2) * la + (c * a).sum(2) * lb).sum(1) / (4 * np.pi) > 0.5
    return out


def way_out(points, p, f):
    """For the points inside: the step to the nearest place of the skin (others: zero)."""
    k = np.where(within(points, p, f))[0]; out = np.zeros_like(points)
    if len(k): _, tree, t, n = TREES[(id(p), len(f))]; m = min(28, len(t)); j = tree.query(points[k], m)[1]; q = np.repeat(points[k], m, 0); c = (closest_point(t[j.ravel()], q) - q).reshape(-1, m, 3); out[k] = c[np.arange(len(k)), np.linalg.norm(c, axis=2).argmin(1)]
    return out

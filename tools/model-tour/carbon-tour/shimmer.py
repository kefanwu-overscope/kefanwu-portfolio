"""python shimmer.py <frames dir> [beats: id:start:end,...] [every]: does fine cloth shimmer or make moire in a film (30 pictures a second, f_NNNN.png)?
For neighbouring pictures: where the dark cloth is (darker than 130 in both, 6 px inside it), the first is laid on the second block by block (16 px, moved by up to
14 px, half pixels), so that a pattern that only travels with the part costs nothing. What is left, in grey levels:
  fine: the mean difference that no movement explains (a pattern that boils);   slow: the same after a 9 px blur of the first and second difference in time (bands that crawl).
TOP, STAGE_H: the first and the last row of the stage in the pictures. Something coming, going or falling counts too: read a high value beside its pictures.
What it hears (390x844x2, the 2 s in which the camera moves in on the dry cloth): 0.9 as the tour is; 3.4 with the weave's averaging over a pixel
taken out of the finish; 4.7 with a weave three times finer besides."""
import sys, glob, os
import numpy as np
from PIL import Image
sys.dont_write_bytecode = True
d = sys.argv[1]; fs = sorted(glob.glob(os.path.join(d, 'f_*.png'))); every = int(sys.argv[3]) if len(sys.argv) > 3 else 6
beats = [b.split(':') for b in sys.argv[2].split(',')] if len(sys.argv) > 2 and sys.argv[2] else [['all', '0', '1e9']]
FPS = 30; B = 16; H = float(os.environ.get('STAGE_H', 'inf'))
def load(k): 
    a = np.asarray(Image.open(fs[k]).convert('L'), dtype=np.float32)
    return a[int(os.environ.get('TOP', 0)):int(min(a.shape[0], H))]
def box(a, r):
    p = np.pad(a, ((r + 1, r), (r + 1, r)), 'edge').cumsum(0, dtype=np.float64).cumsum(1); n = 2 * r + 1
    return ((p[n:, n:] - p[:-n, n:] - p[n:, :-n] + p[:-n, :-n]) / (n * n)).astype(np.float32)
def shift(a, dy, dx):
    iy, ix = int(np.floor(dy)), int(np.floor(dx)); fy, fx = dy - iy, dx - ix
    r = lambda y, x: np.roll(a, (y, x), (0, 1))
    o = r(iy, ix) if not (fy or fx) else (1 - fy) * (1 - fx) * r(iy, ix) + fy * (1 - fx) * r(iy + 1, ix) + (1 - fy) * fx * r(iy, ix + 1) + fy * fx * r(iy + 1, ix + 1)
    return o
def blocks(a):
    h, w = a.shape[0] // B * B, a.shape[1] // B * B
    return a[:h, :w].reshape(h // B, B, w // B, B).mean((1, 3))
def pair(a, b, c):
    dark = (np.maximum(np.maximum(a, b), c) < 130).astype(np.float32); inside = box(dark, 6) > 0.999
    full = blocks(inside.astype(np.float32)) > 0.99
    if full.sum() < 12: return None
    # the search: a coarse one on half-size pictures, then round each block's best
    ys, xs = np.where(full); y0, y1, x0, x1 = max(0, ys.min() * B - 32), ys.max() * B + B + 32, max(0, xs.min() * B - 32), xs.max() * B + B + 32
    y0, x0 = y0 // B * B, x0 // B * B; A, C, F = a[y0:y1, x0:x1], b[y0:y1, x0:x1], full[y0 // B:, x0 // B:]
    half = lambda p: p[:p.shape[0] // 2 * 2, :p.shape[1] // 2 * 2].reshape(p.shape[0] // 2, 2, p.shape[1] // 2, 2).mean((1, 3))
    As, Cs = half(A), half(C); moves = [(y, x) for y in range(-7, 8) for x in range(-7, 8)]
    def blk(q): return q[:q.shape[0] // 8 * 8, :q.shape[1] // 8 * 8].reshape(q.shape[0] // 8, 8, q.shape[1] // 8, 8).mean((1, 3))
    cost = np.stack([blk(np.abs(np.roll(As, m, (0, 1)) - Cs)) for m in moves]); F = F[:cost.shape[1], :cost.shape[2]]
    first = 2 * np.array(moves)[cost.argmin(0)][F]; low = np.full(cost.shape[1:], 1e9, np.float32); raw = blocks(np.abs(A - C))[:F.shape[0], :F.shape[1]]
    keys, n = np.unique(first, axis=0, return_counts=True); keys = keys[np.argsort(-n)][:14]
    tried = {(y + dy, x + dx) for y, x in keys for dy in np.arange(-1.5, 2, 0.5) for dx in np.arange(-1.5, 2, 0.5)}
    for y, x in tried: low = np.minimum(low, blocks(np.abs(shift(A, y, x) - C))[:F.shape[0], :F.shape[1]])
    e = np.abs(box(a, 4) - 2 * box(b, 4) + box(c, 4)); slow = e[inside]
    return raw[F].mean(), low[F].mean(), np.percentile(low[F], 95), slow.mean(), np.percentile(slow, 99), int(F.sum())
for name, s, e in beats:
    s, e = float(s), float(e); rows = []
    for k in range(max(1, int(s * FPS) + 1), min(len(fs) - 1, int(e * FPS) - 1), every):
        r = pair(load(k - 1), load(k), load(k + 1))
        if r: rows.append((k / FPS - s,) + r)
    if not rows: print(name, 'no cloth'); continue
    q = np.array(rows); w = q[:, 2].argmax(); v = q[:, 5].argmax()
    print('%-8s %3d pairs  difference %.2f  fine: mean %.2f, worst %.2f at %.1f s (its worst twentieth %.1f)   slow: mean %.2f, worst %.2f at %.1f s (p99 %.1f)' % (name, len(q), q[:, 1].mean(), q[:, 2].mean(), q[w, 2], q[w, 0], q[w, 3], q[:, 4].mean(), q[:, 4].max(), q[q[:, 4].argmax(), 0], q[v, 5]), flush=True)

"""From the passes (pkg/apart.f32) to pen strokes: python lines.py [apart|whole]  ->  page/<name>.strokes.json and tmp/<name>-lines.png
A line stands where the part changes, where the depth jumps, or where a surface breaks by more than 28 degrees. The marks are thinned to one pixel, followed
from crossing to crossing, joined where they run straight on, and smoothed between their corners. Coordinates: px of the photograph (1600 x 1200)."""
import json, sys, time
import numpy as np
from PIL import Image, ImageDraw
name = sys.argv[1] if len(sys.argv) > 1 else 'apart'; J = json.load(open('pkg/exact.json')); K = J['k']; x0, y0, x1, y1 = J['box']; W, H = J['sizes'][name]
d = np.fromfile(f'pkg/{name}.f32', np.float32).reshape(H, W, 4); t0 = time.time(); ids = np.rint(d[..., 3]).astype(np.int16); z = np.where(ids > 0, d[..., 2], 60).astype(np.float32); n = d[..., :2]; nz = np.sqrt(np.maximum(0, 1 - (n ** 2).sum(-1)))
outline, inner = np.zeros((H, W), bool), np.zeros((H, W), bool)
# the small parts that would only be a knot of lines at this size: their inner breaks are left out, their outline stays
for dy, dx in ((0, 1), (1, 0)):
    a = (slice(0, H - dy), slice(0, W - dx)); b = (slice(dy, H), slice(dx, W)); near = z[a] <= z[b]; gap = np.abs(z[a] - z[b]); other = ids[a] != ids[b]
    # (how much the depth would change here anyway, from the pixels on either side)
    a2 = (slice(0, H - 3 * dy), slice(0, W - 3 * dx)); step = np.zeros_like(gap)
    if dx: step[:, 1:-1] = np.minimum(np.abs(z[:, 1:-2] - z[:, :-3]), np.abs(z[:, 3:] - z[:, 2:-1]))
    else: step[1:-1] = np.minimum(np.abs(z[1:-2] - z[:-3]), np.abs(z[3:] - z[2:-1]))
    jump = gap > 0.012 + 3 * step; far = gap > 0.05 + 3 * step; cos = (n[a] * n[b]).sum(-1) + nz[a] * nz[b]; breaks = ~other & (ids[a] > 0) & (cos < np.cos(np.radians(28)))
    both = other | jump
    for mask, where in ((outline, (other & ((ids[a] == 0) | (ids[b] == 0))) | far), (inner, both | breaks)):
        mask[a] |= where & near; mask[b] |= where & ~near
def grow(m):
    o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
s = grow(outline | inner); heavy = grow(grow(grow(outline)))
def thin(s):   # Zhang and Suen, only where there is something
    s = np.pad(s, 1)
    while True:
        gone = 0
        for turn in (0, 1):
            y, x = np.nonzero(s); N = [s[y + a, x + b] for a, b in ((-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1))]; B = sum(v.astype(np.int8) for v in N); A = sum((~N[i] & N[(i + 1) % 8]).astype(np.int8) for i in range(8)); p2, p4, p6, p8 = N[0], N[2], N[4], N[6]
            ok = (B >= 2) & (B <= 6) & (A == 1) & (~(p2 & p4 & p6) & ~(p4 & p6 & p8) if turn == 0 else ~(p2 & p4 & p8) & ~(p2 & p6 & p8)); s[y[ok], x[ok]] = False; gone += ok.sum()
        if not gone: return s[1:-1, 1:-1]
s = thin(s); print('thinned', s.sum(), f'{time.time() - t0:.1f} s')
# ---- follow the lines
pts = set(zip(*map(lambda v: v.tolist(), np.nonzero(s)))); ring = ((-1, 0), (0, 1), (1, 0), (0, -1), (-1, 1), (1, 1), (1, -1), (-1, -1))
def around(p):   # (a diagonal step that a straight one already makes is not counted)
    near = [(p[0] + a, p[1] + b) for a, b in ring[:4]]; near = [q for q in near if q in pts]; far = [(p[0] + a, p[1] + b) for a, b in ring[4:]]
    return near + [q for q in far if q in pts and not any(abs(q[0] - r[0]) + abs(q[1] - r[1]) == 1 for r in near)]
link = {p: around(p) for p in pts}; knots = {p for p in pts if len(link[p]) != 2}; paths, used = [], set()
def walk(a, b):
    path = [a, b]; used.add((a, b)); used.add((b, a))
    while path[-1] not in knots:
        nxt = [q for q in link[path[-1]] if q != path[-2]]
        if not nxt or (path[-1], nxt[0]) in used: break
        used.add((path[-1], nxt[0])); used.add((nxt[0], path[-1])); path.append(nxt[0])
    return path
for p in knots:
    for q in link[p]:
        if (p, q) not in used: paths.append(walk(p, q))
seen = {p for path in paths for p in path}
for p in pts:
    if p not in seen and len(link[p]) == 2: path = walk(p, link[p][0]); paths.append(path); seen.update(path)
length = lambda p: float(np.hypot(*np.diff(np.asarray(p, float), axis=0).T).sum()) / K
ends = {}
for i, p in enumerate(paths): ends.setdefault(p[0], []).append(i); ends.setdefault(p[-1], []).append(i)
paths = [p for p in paths if not (length(p) < 4 and (len(ends[p[0]]) == 1 or len(ends[p[-1]]) == 1)) and len(p) > 1]
strokes = [dict(p=np.array([(x, y) for y, x in p], float), w=float(np.mean([heavy[y, x] for y, x in p]) > 0.6)) for p in paths]
# ---- join what runs on across a crossing (knots lie within a pixel or two of each other)
def join(strokes, reach, turn):
    while True:
        E = [(i, e) for i, s in enumerate(strokes) for e in (0, 1)]; P = np.array([strokes[i]['p'][-1 if e else 0] for i, e in E]); best = []
        def way(i, e): q = strokes[i]['p']; q = q[::-1] if e else q; m = min(len(q) - 1, 5 * K); v = q[0] - q[m]; return v / max(np.hypot(*v), 1e-9)
        D = np.array([way(i, e) for i, e in E]); cell = {}
        for k, q in enumerate(P): cell.setdefault((int(q[0] // reach), int(q[1] // reach)), []).append(k)
        for k, q in enumerate(P):
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    for j in cell.get((int(q[0] // reach) + a, int(q[1] // reach) + b), ()):
                        if j <= k or E[j][0] == E[k][0]: continue
                        if np.hypot(*(P[j] - q)) > reach: continue
                        c = -float(D[j] @ D[k]); same = strokes[E[j][0]]['w'] == strokes[E[k][0]]['w']
                        if c > np.cos(np.radians(turn)) and same: best.append((-c, k, j))
        best.sort(); taken, done = set(), 0
        gone = set()
        for c, k, j in best:
            (i1, e1), (i2, e2) = E[k], E[j]
            if i1 in taken or i2 in taken: continue
            a, b = strokes[i1]['p'], strokes[i2]['p']; a = a if e1 else a[::-1]; b = b[::-1] if e2 else b; strokes[i1] = dict(p=np.vstack([a, b]), w=strokes[i1]['w']); gone.add(i2); taken |= {i1, i2}; done += 1
        strokes = [s for i, s in enumerate(strokes) if i not in gone]
        if not done: return strokes
strokes = join(strokes, 3.2, 32)
def smooth(p):
    p = p[np.r_[True, np.hypot(*np.diff(p, axis=0).T) > 0]]; closed = np.hypot(*(p[0] - p[-1])) < 3 and len(p) > 12 * K; m, far = len(p), int(3.2 * K)
    if m < 6: return p, closed
    idx = np.arange(m); A = p[(idx - far) % m if closed else np.maximum(idx - far, 0)]; B = p[(idx + far) % m if closed else np.minimum(idx + far, m - 1)]; u, v = p - A, B - p; c = (u * v).sum(1) / np.maximum(np.hypot(*u.T) * np.hypot(*v.T), 1e-9)
    if not closed: c[:far // 2] = 1; c[-(far // 2):] = 1
    bend = np.degrees(np.arccos(np.clip(c, -1, 1))); corners = []; order = np.argsort(-bend)
    for k in order:
        if bend[k] < 42: break
        if all(min(abs(k - q), m - abs(k - q) if closed else m) > far for q in corners): corners.append(int(k))
    corners.sort()
    if closed and corners: p = np.roll(p, -corners[0], axis=0); corners = [c - corners[0] for c in corners]; p = np.vstack([p, p[:1]]); corners.append(m)
    elif closed: q = np.vstack([p] * 3); p2 = blur(q)[m:2 * m]; return np.vstack([p2, p2[:1]]), True
    cuts = sorted({0, len(p) - 1, *corners}); out = [p[:1]]
    for a, b in zip(cuts, cuts[1:]): out.append(blur(p[a:b + 1])[1:])
    return np.vstack(out), closed
def blur(q, sigma=1.5):   # along the line, its two ends held where they are (the rest of it is mirrored through them)
    m = len(q)
    if m < 4: return q
    r = min(int(3 * sigma * K), m - 1); w = np.exp(-0.5 * (np.arange(-r, r + 1) / (sigma * K)) ** 2); w /= w.sum(); e = np.vstack([2 * q[0] - q[r:0:-1], q, 2 * q[-1] - q[-2:-r - 2:-1]]); return np.stack([np.convolve(e[:, k], w, 'valid') for k in (0, 1)], 1)
def few(p, eps):
    keep = np.zeros(len(p), bool); keep[[0, -1]] = True; todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        v = p[b] - p[a]; L = np.hypot(*v); q = p[a + 1:b] - p[a]; e = np.abs(q[:, 0] * v[1] - q[:, 1] * v[0]) / L if L > 1e-6 else np.hypot(*q.T); k = int(e.argmax())
        if e[k] > eps: keep[a + 1 + k] = True; todo += [(a, a + 1 + k), (a + 1 + k, b)]
    return p[keep]
out = []
for s in strokes:
    L = float(np.hypot(*np.diff(s['p'], axis=0).T).sum()) / K
    if L < (5 if s['w'] else 7): continue
    p, closed = smooth(s['p']); mid = s['p'][len(s['p']) // 2].astype(int); part = max((int(ids[min(H - 1, max(0, mid[1] + a)), min(W - 1, max(0, mid[0] + b))]) for a in (-2, 0, 2) for b in (-2, 0, 2)), default=0)
    # (the part a line belongs to is the nearest one there)
    box = [(z[min(H - 1, max(0, mid[1] + a)), min(W - 1, max(0, mid[0] + b))], ids[min(H - 1, max(0, mid[1] + a)), min(W - 1, max(0, mid[0] + b))]) for a in (-3, 0, 3) for b in (-3, 0, 3)]; part = int(min(box)[1])
    q = few((p + 0.5) / K + [x0, y0], 0.10); out.append(dict(w=int(s['w']), part=J['names'][part - 1] if part else '', l=round(L, 1), p=np.round(q, 2).tolist()))
json.dump(dict(box=J['box'], strokes=out), open(f'pkg/{name}.strokes.json', 'w')); print(len(out), 'strokes,', sum(len(s['p']) for s in out), 'points, heavy', sum(s['w'] for s in out), f"length {sum(s['l'] for s in out):.0f} px, {time.time() - t0:.1f} s")
k = 2; im = Image.new('L', ((x1 - x0) * k, (y1 - y0) * k), 255); g = ImageDraw.Draw(im)
for s in out: g.line([((x - x0) * k, (y - y0) * k) for x, y in s['p']], fill=17 if s['w'] else 90, width=4 if s['w'] else 2)
im.save(f'tmp/{name}-lines.png')

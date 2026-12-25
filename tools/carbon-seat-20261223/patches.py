"""The local patches: ten hand-cut pieces of leftover cloth, one after every other main ply, over the bottom of the pan and the bend up into the back
(README, "The local patches": what is known and what is schematic). Everything about them is here; the other builders ask this file.

A piece is cut out of the main ply it lies on: the same flat triangles, trimmed to its outline and moved half a ply's step along the release direction.
So it lies between that ply and the next without touching either, however the sheets are drawn, and needs no thickness of its own. The laminate and
the shell, which are solid, are thicker there by one ply for every piece at that place (`extra`), on the outside only: the driver's side is the mould's."""
import poses
from surface import *

STEP = WALL / PLIES                # one ply, mm
# (after main ply, middle in the flat, turn in degrees, outline about its middle before the turn, frayed sides by their first corner)
def _arc(a, b, bulge, n=9): a, b = np.array(a, float), np.array(b, float); d = b - a; m = np.array([d[1], -d[0]]) / np.hypot(*d); return [tuple(a + d * t + m * bulge * 4 * t * (1 - t)) for t in np.linspace(0, 1, n)[1:-1]]


PIECES = [(1, (0, 172), 4, [(-108, -72), (104, -78), (92, 74), (-98, 70)], (1,)), (3, (-22, 168), -11, [(-96, -60), (92, -66), (97, 34), (60, 66), (-90, 58)], (4,)), (5, (6, 196), 7, [(-118, -42), (112, -50), (96, 46), (-110, 40)], (1, 3)),
          (7, (30, 162), 16, [(-84, -70), (70, -76), (94, 60), (-72, 74)], (2,)), (9, (-32, 176), -6, [(-82, -68), (58, -70), (84, -44), (80, 66), (-86, 70)], (3,)), (11, (6, 152), 10, [(-100, -34), *_arc((-100, -34), (100, -30), 36), (100, -30), (94, 42), (-92, 46)], (9,)),
          (13, (38, 178), -14, [(-80, -78), (76, -70), (52, 80), (-64, 74)], (0, 2)), (15, (-8, 160), 3, [(-114, -54), (108, -62), (84, 60), (-92, 64)], (3,)), (17, (-30, 184), 22, [(-78, -70), (82, -62), (74, 70), (-84, 62)], (1,)), (19, (8, 170), -3, [(-104, -72), (94, -70), (106, 68), (-100, 74)], (2,))]
FRAY = 3.5                         # how far a frayed side is ragged, mm
ZONE = np.array([(-152.0, 58.0), (152.0, 58.0), (152.0, 298.0), (-152.0, 298.0)])          # all of them lie well inside


def _turn(a): a = np.radians(a); return np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])


def outline(k): _, c, a, l, _ = PIECES[k]; return np.asarray(l, float) @ _turn(a).T + c


def own(k, uv):
    """The piece's own coordinates (its weave is turned with it): mm from its middle."""
    _, c, a, *_ = PIECES[k]; return (np.asarray(uv, float) - c) @ _turn(a)


def _sides(k, uv):
    """How far a place is inside each side's line (all outlines are convex)."""
    p = outline(k); d = np.roll(p, -1, 0) - p; d /= np.linalg.norm(d, axis=1)[:, None]; r = np.asarray(uv, float)[:, None] - p[None]; return d[:, 0] * r[..., 1] - d[:, 1] * r[..., 0]


def cover(k, uv, soft=2.0):
    """1 where piece k is, 0 beside it; between, the ply above comes down over its edge."""
    uv = np.asarray(uv, float).reshape(-1, 2); return step_up(-soft, soft, _sides(k, uv).min(1))


def extra(uv, soft=2.0):
    """How much thicker the laminate is at a place, mm."""
    return STEP * sum(cover(k, uv, soft) for k in range(len(PIECES)))


def swell(S, m, wall=WALL, soft=9.0):
    """The back's normals of a solid that is thicker over the patches: the sheet above blends the edges into one another. Changes the mesh."""
    uv = m['uv']; k = np.flatnonzero(inside(uv, ZONE) & ((m['n'] * S.normal(uv)).sum(1) < -0.95)); q = uv[k]; k = k[extra(q, soft + 1) > 0]; q = uv[k]; at = lambda q: S.off(q, wall + extra(q, soft))[0]; e = 0.5
    n = np.cross(at(q + [e, 0]) - at(q - [e, 0]), at(q + [0, e]) - at(q - [0, e])); n /= np.linalg.norm(n, axis=1)[:, None]; m['n'][k] = n * np.sign((n * m['n'][k]).sum(1))[:, None]; return m


def _split(P, uv, f, number, closer=0.35):
    """Halves the edges along which `number` (a function of the place) is not nearly even, so that it can be written at the corners. The triangles stay in their planes."""
    for _ in range(6):
        e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); e, back = np.unique(e, axis=0, return_inverse=True); back = back.ravel().reshape(-1, 3); a = number(uv); mid = uv[e].mean(1); off = np.abs(number(mid) - a[e].mean(1)); near = np.minimum(a[e].min(1), number(mid)) < 8; cut = (off > closer) & near & (np.linalg.norm(uv[e[:, 0]] - uv[e[:, 1]], axis=1) > 2.5)
        if not cut.any(): break
        new = np.full(len(e), -1); new[cut] = len(uv) + np.arange(cut.sum()); P, uv = np.r_[P, P[e[cut]].mean(1)], np.r_[uv, mid[cut]]; out = []
        for t, s in zip(f, new[back]):
            ring = [x for i in range(3) for x in ((t[i], s[i]) if s[i] >= 0 else (t[i],))]; n = len(ring)
            if n == 3: out.append(t); continue
            i0 = [i for i, x in enumerate(ring) if x >= len(a)][0]; ring = ring[i0:] + ring[:i0]; out += [[ring[0], ring[i], ring[i + 1]] for i in range(1, n - 1)]
        f = np.array(out)
    return P, uv, f


def cut_out(sheet, loop):
    """A sheet's own triangles, trimmed to a convex outline (counter-clockwise): places, flat places, triangles."""
    q, t = sheet['uv'], sheet['f'][:sheet['groups'][0][2] // 3]; lo, hi = loop.min(0), loop.max(0); b = q[t]; t = t[(b.max(1) >= lo).all(1) & (b.min(1) <= hi).all(1)]; at, P, Q, F = {}, [], [], []
    def corner(tri, w):
        x = w @ q[tri]; key = tuple(np.round(x, 5))
        if key not in at: at[key] = len(P); P.append(w @ sheet['p'][tri]); Q.append(x)
        return at[key]
    for tri in t:
        ring = [np.eye(3)[i] for i in range(3)]
        for a, b in zip(loop, np.roll(loop, -1, 0)):
            n = np.array([-(b - a)[1], (b - a)[0]]); d = [n @ (w @ q[tri] - a) for w in ring]; out = []
            for i in range(len(ring)):
                j = (i + 1) % len(ring)
                if d[i] >= -1e-7: out.append(ring[i])
                if (d[i] > 1e-7 and d[j] < -1e-7) or (d[i] < -1e-7 and d[j] > 1e-7): s = d[i] / (d[i] - d[j]); out.append(ring[i] * (1 - s) + ring[j] * s)
            ring = out
            if len(ring) < 3: break
        if len(ring) < 3: continue
        c = [corner(tri, w) for w in ring]; c = [x for i, x in enumerate(c) if x != c[i - 1]]
        if len(c) < 3: continue
        area = lambda x, y, z: (Q[y][0] - Q[x][0]) * (Q[z][1] - Q[x][1]) - (Q[y][1] - Q[x][1]) * (Q[z][0] - Q[x][0]); best = max(range(len(c)), key=lambda s: (round(min(area(c[s], c[(s + i) % len(c)], c[(s + i + 1) % len(c)]) for i in range(1, len(c) - 1)), 2), *np.round(Q[c[s]], 3))); c = c[best:] + c[:best]; F += [[c[0], c[i], c[i + 1]] for i in range(1, len(c) - 1) if abs(area(c[0], c[i], c[i + 1])) > 1e-5]
    return np.array(P), np.array(Q), np.array(F)


def pieces(S, sheet):
    """Every piece on the sheet it lies on, in that sheet's own place: [(mesh with its distance to the edge, the same mesh with its distance to the frayed sides only)]."""
    out = []
    for k, (_, _, _, _, frayed) in enumerate(PIECES):
        loop = outline(k)
        if not (_sides(k, loop) > -1e-6).all(): raise ValueError('piece %d is not convex' % (k + 1))
        P, Q, F = cut_out(sheet, loop); P, Q, F = _split(P, Q, F, lambda x: _sides(k, x).min(1)); one = []
        for number in (np.maximum(_sides(k, Q).min(1), 0), np.maximum(_sides(k, Q)[:, list(frayed)].min(1), 0)): m = Mesh(); m.add(P - RELEASE * 0.5 * STEP, S.normal(Q), own(k, Q), F, 0, number); one.append(in_rows(m.done(), 15.0))
        out.append(tuple(one))
    return out


def faces(uv):
    """Down through the laminate at each place: the depth of every face between two layers (places x 31: twenty plies and ten pieces), and which layers are pieces."""
    n = len(uv); rows, piece, d = [np.zeros(n)], [], np.zeros(n)
    for ply in range(1, PLIES + 1):
        d = d + STEP; rows.append(d); piece.append(False)
        for j, p in enumerate(PIECES):
            if p[0] == ply: d = d + STEP * cover(j, uv); rows.append(d); piece.append(True)
    return np.stack(rows, 1), np.array(piece)


def ends(v, soft=2.0):
    """Where pieces begin and end along a straight cut at v: the places a cut's own points must include."""
    u = np.arange(ZONE[:, 0].min(), ZONE[:, 0].max(), 0.05); q = np.c_[u, np.full(len(u), v)]; out = []
    for k in range(len(PIECES)):
        d = _sides(k, q).min(1)
        for level in (-soft, 0.0, soft): i = np.flatnonzero((d[:-1] < level) != (d[1:] < level)); out += list(u[i] + 0.05 * (level - d[i]) / (d[i + 1] - d[i]))
    return np.array(sorted(out))


def cut_face(S, mesh, line, slots):
    """The cut edge of the laminate along `line` (flat places, the piece on its left): the plies in strips of their own even thickness, and between them
    the pieces (the second slot), which thin out over their ends. uv: mm along the cut, and 0.25 mm for each layer whatever its thickness here."""
    d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; e = 0.4 * np.c_[d[:, 1], -d[:, 0]]; way = S.off(line + e, 0)[0] - S.off(line - e, 0)[0]; way /= np.linalg.norm(way, axis=1)[:, None]
    w, piece = faces(line); at = [S.off(line, x)[0] for x in w.T]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; n = len(line); layer = np.r_[0, np.cumsum(~piece)]; i, first, used = np.arange(n - 1), 0, [0]
    while first < len(piece):
        last = first + 1
        while last < len(piece) and not piece[first] and not piece[last]: last += 1
        on = (w[:-1, last] - w[:-1, first] > 1e-6) | (w[1:, last] - w[1:, first] > 1e-6); k = i[on]; low, high = (layer[first], layer[last]) if not piece[first] else (layer[first], layer[first] + 1)
        if len(k): mesh.add(np.r_[at[first], at[last]], np.r_[way, way], np.r_[np.c_[s, np.full(n, low * STEP)], np.c_[s, np.full(n, high * STEP)]], np.r_[np.c_[k, n + k, k + 1], np.c_[k + 1, n + k, n + k + 1]], slots[int(piece[first])])
        first = last; used.append(last)
    # (at both ends the rim beside the cut goes down in one step: closed with triangles that have no area)
    for j in (0, n - 1): c = np.stack([at[r][j] for r in used]); x = np.arange(1, len(c) - 1); mesh.add(c, np.repeat(way[j:j + 1], len(c), 0), np.zeros((len(c), 2)), np.c_[0 * x, x, x + 1] if j else np.c_[0 * x, x + 1, x], slots[0])
    return mesh


def lift(S, keys, steps, near=40.0, wide=20.0):
    """The film's stored keys, raised over the patches where the film has come down on them (each net point the more, the closer it is to the plain back, for
    which the movement was worked out). -> (the keys as whole numbers again, the step of each)"""
    nets = np.cumsum(keys * np.asarray(steps)[:, None, None], 0); u, v = [np.arange(a, b, 4.0) for a, b in zip(ZONE.min(0) - 40, ZONE.max(0) + 40)]; g = np.stack(np.meshgrid(u, v), -1).reshape(-1, 2); back, n = S.off(g, WALL); on = cKDTree(back)
    a = np.linspace(0, 2 * np.pi, 16, endpoint=False); more = np.maximum.reduce([extra(g + r * np.array([np.cos(x), np.sin(x)])) for r in (0, 0.5 * wide, wide) for x in a])
    for net in nets: d, k = on.query(net, distance_upper_bound=near); i = np.flatnonzero(np.isfinite(d)); k = k[i]; net[i] -= n[k] * (more[k] * (1 - step_up(0, near, d[i])))[:, None]
    q, steps, _ = poses.pack(nets, steps[0]); return q, steps


def in_rows(m, h, slot=0):
    """The same mesh with the triangles of one slot written face by face and row by row of the flat lattice they stand on (h: its step): much smaller in the file, the same picture."""
    f = m['f'].copy(); uv, r = m['uv'], h * np.sqrt(3) / 2
    for s, a, n in m['groups']:
        if s != slot: continue
        t = f[a // 3:(a + n) // 3]; q = uv[t]; c = q.mean(1); side = (q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0]) > 0; row = np.floor(c[:, 1] / r + 1e-6)
        first = np.argmin(np.round(q[:, :, 0], 3) + 1e-3 * np.round(q[:, :, 1], 3), 1); t = np.stack([t[np.arange(len(t)), (first + i) % 3] for i in range(3)], 1); f[a // 3:(a + n) // 3] = t[np.lexsort((np.round(c[:, 0], 3), row, side))]
    return {**m, 'f': f}

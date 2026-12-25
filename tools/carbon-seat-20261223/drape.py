"""Works out how the cloth and the bag come over the mould, and stores it as poses in source/poses.npz.

  <Python with numpy and scipy> tools/carbon-seat-20261223/drape.py            all five pieces (about 25 minutes)
  ... drape.py right | left | main | film | under [--look <folder>]          one piece; --look keeps its fall there, --again stores that once more

The order is the real one read from a photograph: the side pieces first, the main sheet over them. Each piece is a square net of threads (its
own flat coordinates, so the weave stays the weave) that falls with the mould turned back up: threads keep their length, the net shears easily
and bends a little, and nothing passes the mould. Then hands press it on, from the middle outwards, until it lies exactly where the laid layer
lies. The bag's upper skin falls the same way, its rim is brought down to the lower skin's, then it is drawn on; the lower skin only rises. A
staged fall, not a measurement of real cloth. A pose is the control net of one smooth sheet (read back by stored-poses-20261223.js)."""
import pickle, sys, time
from scipy.interpolate import LinearNDInterpolator
import poses
from solids import within
import bag
from parts import *
from bag import TURN, to_turned
from parts import _signed

FRAME, SUB = 1 / 60, 14


class Body:
    """What the piece falls on: a cloud of surface points with their outward directions."""

    def __init__(self, sheet, depth, step=5.0):
        g = Region(OUTLINE if sheet is S else RAW, (), step); q = g.uv; p, n = sheet.off(q, depth(q) if callable(depth) else depth); p, n = [p], [-n]; r = g.rings[0]
        for w in np.arange(3, 31, 5.0): a, m = S.off(OUTLINE, -w); o = S.off(inset(OUTLINE, -1.0), -w)[0] - a; o /= np.linalg.norm(o, axis=1)[:, None]; p.append(a); n.append(o)
        self.p, self.n = to_turned(np.concatenate(p)), to_turned(np.concatenate(n)); self.tree = cKDTree(self.p); self.rim = np.zeros(len(self.p), bool); self.rim[r] = True; self.reach = 1.6 * step

    def depth(self, x):
        """Signed distance (positive outside) and direction; far away: plain distance."""
        d, k = self.tree.query(x, 3, workers=2); v = x[:, None] - self.p[k]; s = (v * self.n[k]).sum(2); side = np.sqrt(np.maximum(d ** 2 - s ** 2, 0)); w = np.exp(-(d / 5.0) ** 2) + 1e-12; w /= w.sum(1)[:, None]
        s_, n = (s * w).sum(1), (self.n[k] * w[:, :, None]).sum(1); n /= np.linalg.norm(n, axis=1)[:, None]; s_[(side[:, 0] > self.reach) | (s_ < -36)] = 1e3; return s_, n          # (past an edge, or under the mould's own thickness: clear)

    def out_of(self, x):
        """For points known to be inside: how deep, and the way out, by the nearest point of the outer face or the rim (never through the inner face)."""
        d, k = self.tree.query(x); s = ((x - self.p[k]) * self.n[k]).sum(1); return s, self.n[k]


class Over:
    """For the main sheet: the mould, and on it the side pieces where they lie (their loose edges too, which reach past the mould)."""

    def __init__(self, mould, outlines, lies, clear, gap):
        p, n = [np.concatenate(x) for x in zip(*[LAID.off(Region(o, (), 5.0).uv, lies) for o in outlines])]; self.mould = mould; self.sheet = Body.__new__(Body); self.sheet.p, self.sheet.n = to_turned(p), to_turned(-n); self.sheet.tree = cKDTree(self.sheet.p); self.sheet.reach = mould.reach; self.more = gap - clear

    def depth(self, x): (a, n), (b, m) = self.mould.depth(x), self.sheet.depth(x); b = b + self.more; k = b < a; return np.where(k, b, a), np.where(k[:, None], m, n)
    def out_of(self, x): return self.mould.out_of(x)


class Tray:
    """For the upper film: the mould, and the lower skin lying flat below it (which it may sink into by 2 mm, both being thin)."""

    def __init__(self, mould): self.mould, self.height = mould, bag.TrayHeight()
    def depth(self, x): a, n = self.mould.depth(x); b = x[:, 2] - self.height(x[:, 0], x[:, 1]) + 2.0; k = b < a; return np.where(k, b, a), np.where(k[:, None], [0.0, 0.0, 1.0], n)
    def out_of(self, x): return self.mould.out_of(x)


class Net:
    """The threads: a square grid over the piece and a little past its edge."""

    def __init__(self, inside_, low, high, step):
        self.step, self.low = step, np.asarray(low, float); self.nu, self.nv = [int(np.ceil((b - a) / step)) + 1 for a, b in zip(low, high)]
        j, i = np.meshgrid(np.arange(self.nv), np.arange(self.nu), indexing='ij'); self.uv = np.stack([i, j], 2).reshape(-1, 2) * step + self.low; a = inside_(self.uv).reshape(self.nv, self.nu)
        for _ in range(2): b = a.copy(); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; a = b
        self.active = a.ravel(); at = np.arange(self.nu * self.nv).reshape(self.nv, self.nu); self.sets = []
        def add(p, q, kind, colour):
            p, q, colour = p.ravel(), q.ravel(), colour.ravel(); k = self.active[p] & self.active[q]
            for c in np.unique(colour): m = k & (colour == c); self.sets.append((p[m], q[m], kind))
        add(at[:, :-1], at[:, 1:], 'thread', i[:, :-1] % 2); add(at[:-1], at[1:], 'thread', j[:-1] % 2)
        add(at[:-1, :-1], at[1:, 1:], 'shear', j[:-1, :-1] % 2); add(at[1:, :-1], at[:-1, 1:], 'shear', j[1:, :-1] % 2)
        add(at[:, :-2], at[:, 2:], 'bend', i[:, :-2] // 2 % 2); add(at[:-2], at[2:], 'bend', j[:-2] // 2 % 2)

    def lengths(self, x): return [np.linalg.norm(x[p] - x[q], axis=1) for p, q, _ in self.sets]


def fall(net, start, target, body, gap, hold, seconds, soft, slack=1.0, drag=7.0, rub=0.5, report=None, take=None):
    """start, target: the net's points (turned frame, mm). hold(t): how firmly each point is pressed to its place, 0 to 1. take(t): how far the threads
    there have taken the length they have in place (as far as they are held, if not given): a sheet gathered without being held folds."""
    x, v = start.copy(), np.zeros_like(start); flat = np.c_[net.uv, np.zeros(len(net.uv))]; l0, l1 = net.lengths(flat), net.lengths(target); dt = FRAME / SUB; frames = [x.copy()]; act = net.active; w = np.where(act, 1.0, 0.0)
    for n in range(int(round(seconds / FRAME))):
        for k in range(SUB):
            t = (n + (k + 1) / SUB) * FRAME; h = np.broadcast_to(hold(t), (len(x),)); g_ = h if take is None else np.maximum(h, take(t)); v[:, 2] -= 9810 * dt; v *= np.exp(-drag * dt); old = x.copy(); x = x + v * dt * w[:, None]; mean = h.mean(); s_ = slack + (1 - slack) * min(1, 2 * mean)
            for (p, q, kind), a, b in zip(net.sets, l0, l1):
                d = x[p] - x[q]; l = np.linalg.norm(d, axis=1); hh = np.minimum(h[p], h[q]); rest = (a + (b - a) * np.minimum(g_[p], g_[q])) * s_; c = l - rest; give = soft[kind] / (dt * dt)
                if kind == 'bend': give = np.where(hh > 0.02, 1e9, give)
                m = -(c / (2 + give) / np.maximum(l, 1e-9))[:, None] * d; x[p] += m; x[q] -= m
            # hands
            x += (target - x) * (0.20 * h)[:, None]
            s, m = body.depth(x); hit = act & (s < gap)
            if hit.any():
                out = m[hit] * (gap - s[hit])[:, None]; x[hit] += out; move = x[hit] - old[hit]; along = move - (move * m[hit]).sum(1)[:, None] * m[hit]; l = np.linalg.norm(along, axis=1); x[hit] -= along * np.minimum(1, rub * np.linalg.norm(out, axis=1) / np.maximum(l, 1e-9))[:, None]
            v = (x - old) / dt
        frames.append(x.copy())
        if report and n % 15 == 0: s = body.depth(x)[0][act]; print('  %.2f s  held %.2f  deepest %.2f mm  farthest from place %.1f mm  stretch %.3f' % (n * FRAME, mean, min(0, s.min()), np.linalg.norm((x - target)[act], axis=1).max(), max(np.abs(np.linalg.norm(x[p] - x[q], axis=1) / a - 1).max() for (p, q, kd), a in zip(net.sets, l0) if kd == 'thread')), flush=True)
    return np.array(frames)


# ---- the pieces, in the flat ----
MAIN, LAP = 308.0, 226.0             # half the width of the main sheet, straight along both sides, and where the side pieces begin under it
ARMPIT, WAIST = 576.0, 322.0         # a side is two pieces, one round the wing and one round the hip; the waist has the main sheet alone


def clip(p, n, c):
    """The part of a loop where n . p >= c (it must be one part)."""
    d = p @ np.asarray(n, float) - c; out = []
    for i in range(len(p)):
        j = (i + 1) % len(p)
        if d[i] >= 0: out.append(p[i])
        if (d[i] >= 0) != (d[j] >= 0): out.append(p[i] + (p[j] - p[i]) * d[i] / (d[i] - d[j]))
    return np.array(out)


def even(p):
    """The loop in 6 mm steps, its corners kept and hardly rounded."""
    p = p[np.linalg.norm(p - np.roll(p, 1, 0), axis=1) > 1.0]; return resample(p, 6.0, corner=0.6)


def piece_outlines():
    """The outlines of each piece in the flat, straight cuts all: the main sheet, and on each side the two smaller pieces that go on first."""
    out = dict(main=[even(clip(clip(RAW, (1, 0), -MAIN), (-1, 0), -MAIN))])
    for name, s in (('right', 1), ('left', -1)):          # (under the main sheet its ends are cut back, so that no corner of it looks out)
        side = clip(RAW, (s, 0), LAP); k = np.abs(side[:, 0] - s * LAP) < 1; hi, lo = side[k, 1].max(), side[k, 1].min(); side = clip(clip(side, (s * 0.4, -1), 0.4 * LAP - hi + 30), (s * 0.4, 1), 0.4 * LAP + lo + 30); out[name] = [even(clip(side, (0, 1), ARMPIT)), even(clip(side, (0, -1), -WAIST))]
    return out


def spread(loops, step, past):
    """Points in even rows over some outlines and `past` mm beyond them."""
    e = np.concatenate(loops); i, j = np.meshgrid(np.arange(e[:, 0].min() - past, e[:, 0].max() + past, step), np.arange(e[:, 1].min() - past, e[:, 1].max() + past, 0.866 * step)); q = np.c_[(i + 0.5 * step * (np.arange(len(j)) % 2)[:, None]).ravel(), j.ravel()]; return q[signed_any(q, loops) > -past]


def within_any(q, loops): return np.any([inside(q, o) for o in loops], 0)
def signed_any(q, loops): return np.max([(lambda d, i: np.where(i, d, -d))(distance(q, o), inside(q, o)) for o in loops], 0)
def ramp(t, a, b): return step_up(a, b, t)


SIDE = 1.1                           # how far off the mould the dry side pieces lie: just clear of the block meshes
LOOSE = 46.0                         # the net reaches this far past the cut edge, for the long loose threads


def lies_main(q):
    """The main sheet: as low where it lies on the mould, over the side pieces where it meets them, its cut edge standing up a little."""
    lines = piece_outlines(); over = step_up(-26, -3, signed_any(q, lines['right'] + lines['left'])); return SIDE + over * (1.15 + 1.1 * step_up(MAIN - 20, MAIN - 2, np.abs(q[:, 0])))


def place_of(name, skins={}):
    """Where a piece ends up: flat place -> turned frame."""
    if name in ('film', 'under'): skins.setdefault(name, bag.Skin2(bag.upper_on if name == 'film' else bag.lower_on)); return skins[name].place
    return lambda q: to_turned(LAID.off(q, lies_main(q) if name == 'main' else SIDE)[0])


def run(name, report=True):
    lines = piece_outlines(); spine = to_turned(S.at(np.c_[np.zeros(200), np.linspace(0, 920, 200)])); top = int(spine[:, 2].argmax()); vt = np.linspace(0, 920, 200)[top]; place = place_of(name)
    if name == 'film': loops = [bag.outline()]; film = loops[0]; net = Net(lambda q: inside(q, film), film.min(0) - 5, film.max(0) + 5, 20.0); body = Tray(Body(LAID, bag.film_depth)); gap = 0.7
    else:
        loops = lines[name]; every = np.concatenate(loops); net = Net(lambda q: signed_any(q, loops) > -LOOSE, every.min(0) - LOOSE, every.max(0) + LOOSE, 16.0); body = Body(S, 0.0); gap = 0.9
        if name == 'main': body = Over(body, lines['right'] + lines['left'], SIDE, 0.95, gap)
    q = net.uv; near = net.active; target = np.zeros((len(q), 3)); target[near] = place(q[near]); u, vv = q[:, 0], q[:, 1]; more = dict()
    if name == 'main':
        start = np.c_[u, spine[top, 1] - (vv - vt), spine[top, 2] + 150 + 5 * np.sin(u / 130 + 0.6) + 6 * np.sin(vv / 170) + 0.012 * (vv - vt)]; far = np.abs(u) + 0.55 * np.maximum(np.abs(vv - vt) - 60, 0)
        seconds, press = 4.4, lambda t: np.maximum(0.10 * ramp(t, 0.35, 0.6) * (np.abs(u) < 40) * (np.abs(vv - vt) < 160), ramp(t, 1.15 + far / 560, 2.0 + far / 420) ** 1.5); soft = dict(thread=0.0, shear=2.2e-6, bend=1.8e-5)
    elif name == 'film':               # (a loose arch over the mould; the rim is brought down to the lower skin's first, then the air goes)
        R1, R2 = 620.0, 1100.0; start = np.c_[R1 * np.sin(u / R1), spine[top, 1] - R2 * np.sin((vv - vt) / R2), spine[top, 2] + 175 - R1 * (1 - np.cos(u / R1)) - R2 * (1 - np.cos((vv - vt) / R2)) + 9 * np.sin(u / 118 + 0.6) * np.sin(vv / 210 + 0.4)]
        # (past the part nothing presses it: there it is gathered, falls into folds and is left as it lies)
        rim, seam = [1 - step_up(12, x, signed_any(q, loops)) for x in (110, 44)]; far = np.maximum(0, signed_any(q, [RAW]) * -1); on = 1 - free_film(q); seconds, press = 5.4, lambda t: np.maximum((rim + (seam - rim) * ramp(t, 2.2, 2.9)) * ramp(t, 0.30, BAG_SHUT) ** 2.2, on * ramp(t, 2.0 + far / 1100, 3.7 + far / 1100) ** 2.2)
        soft = dict(thread=0.0, shear=0.8e-6, bend=BEND); more = dict(slack=SLACK, drag=11.0, take=lambda t: GATHER * ramp(t, 2.0, 3.3))
    else:
        s = 1 if name == 'right' else -1; edge = s * u - LAP; k = net.active & (edge < 70); a, b = np.c_[q, np.zeros(len(q))][k], target[k]; a0, b0 = a.mean(0), b.mean(0); U, _, Vt = np.linalg.svd((a - a0).T @ (b - b0)); R = (U @ np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]) @ Vt)
        start = (np.c_[q, np.zeros(len(q))] - a0) @ R + b0; out = np.array([s * 0.45, 0, 1.0]); start = start + out * 130; tilt = np.radians(-20 * s); c, sn = np.cos(tilt), np.sin(tilt); m = start[k].mean(0); start = (start - m) @ np.array([[c, 0, sn], [0, 1, 0], [-sn, 0, c]]) + m
        start[:, 2] += 5 * np.sin(vv / 120) * np.clip(edge / 120, 0, 1); seconds, press = 4.2, lambda t: np.maximum(0.16 * ramp(t, 0.10, 0.7) * np.clip(1 - np.maximum(edge - 25, 0) / 45, 0, 1), ramp(t, 1.0 + np.maximum(edge, 0) / 300, 1.9 + np.maximum(edge, 0) / 260) ** 1.5); soft = dict(thread=0.0, shear=2.2e-6, bend=6e-6)
    if report: print(name, net.nu, 'x', net.nv, 'threads,', int(net.active.sum()), 'points')
    x = fall(net, start, target, body, gap, press, seconds, soft, report=report, **more); return net, x, body, gap * 0.8, loops


BAG_SHUT = 1.75                      # seconds: the two rims have met
GATHER, SLACK, BEND = 0.5, 1.03, 7e-5          # how much of the free film's spare width is taken up before the rest goes into folds; its spare length; how stiffly it bends


def free_film(uv): return step_up(bag.PAST + 4, bag.PAST + 60, -_signed(uv, RAW))          # 0 where the film lies on the part, 1 where it hangs free of it




def under(film, step=20.0):
    """The lower skin, as keys: a loose flat sheet that comes up under the mould, meets the upper one's rim and keeps to it, and then is drawn into
    the hollow. Beside the part it ends up smooth under the upper one, whose folds stand on it. It moves sideways only while it is still under everything; the mould and the laminate are open downwards, so the way up is free.
    film: the upper skin's keys, which it stays below."""
    loop = bag.outline(); g = np.r_[loop, Region(loop, (), 9.0).uv]; low = loop.min(0) - 5; nu, nv = [int(np.ceil((b - a) / step)) + 1 for a, b in zip(low, loop.max(0) + 5)]; end, flat = place_of('under')(g), bag.flat_place(g); d = distance(g, loop); rim = 1 - step_up(0, 160, d); wave = bag.tray(g)[:, 2] - flat[:, 2]
    F = poses.rows(g, film['low'], float(film['step']), *film['size']); N = np.cumsum(film['keys'].astype(float) * film['steps'][:, None, None], 0); over = lambda t: to_turned(F @ poses.shape(N, film['times'], t)); A = poses.rows(g, low, step, nu, nv)
    free = free_film(g)[:, None]; wide = 30 * free[:, 0] * step_up(8, 60, d); room = 0.4 + 7.0 * step_up(-10, bag.PAST - 4, -_signed(g, RAW)) * step_up(6, 60, d)          # (mm between the skins at rest: this one's triangles are flat, 28 mm wide)
    def below(u, x):          # the height it must stay under: the lowest that the upper skin comes down to anywhere near (its folds are finer than this skin's triangles)
        l, j = cKDTree(u[:, :2]).query(x[:, :2], 40); return np.where(l < wide[:, None], u[:, 2][j], np.inf).min(1)
    last = over(film['times'][-1]); low_ = last - [0, 0, 1.2]; low_[:, 2] = np.minimum(low_[:, 2], below(last, last) - 0.8 - room); end = end * (1 - free) + low_ * free
    def at(t):
        near, side, up = step_up(0.2, BAG_SHUT, t), step_up(1.85, 2.5, t), step_up(2.4, 3.75, t); p = flat + (end - flat) * [side, side, 0]
        lie = flat[:, 2] - (130 + 7 * (1 - rim)) * (1 - near) + wave * near; p[:, 2] = lie + (end[:, 2] - lie) * up; u = over(t); return p + (step_up(1.1, BAG_SHUT, t) * (1 - step_up(4, 100, d)))[:, None] * (u - p), u
    def key(t):          # (the net is coarse: ask for a little less until what it makes is under the upper skin)
        p, u = at(t); top = LinearNDInterpolator(u[:, :2], u[:, 2]); p = p.copy()
        for _ in range(12 if t > 0.9 else 1):
            net = poses.fit(g, p, low, step, nu, nv, weight=np.where(d < 1, 6.0, 1.0), calm=0.05); x = A @ net; more = np.nan_to_num(x[:, 2] - np.minimum(np.nan_to_num(top(x[:, :2]), nan=np.inf), below(u, x)) + np.maximum(3.0 if t < 3.8 else 0.0, room) * step_up(6, 40, d), nan=0.0); more[d < 6] = 0
            if more.max() < 0.3: break
            p[:, 2] -= np.maximum(0, more)
        return net
    T = np.array([0, 0.3, 0.65, 1.0, 1.2, 1.4, 1.55, 1.65, BAG_SHUT, 1.95, 2.15, 2.35, 2.55, 2.75, 2.95, 3.15, 3.35, 3.55, 3.75, 3.95, float(film['times'][-1])]); nets = np.stack([key(t) for t in T]); q_, steps, back = poses.pack(nets @ TURN, FILM_STEP); r = np.linalg.norm(A @ back[-1] @ TURN.T - end, axis=1); print('under: %d keys, rest within %.2f mm (99 %%: %.2f)' % (len(T), r.max(), np.percentile(r, 99)))
    return dict(outline=loop, parts=[len(loop)], low=low, step=step, size=[nu, nv], times=T, steps=steps, keys=narrow(q_))


def narrow(a):
    if np.abs(a).max() > 32767: raise ValueError('does not fit 16 bits')
    return a.astype(np.int16)


FILM_STEP = 0.6                      # millimetres: the steps the bag's moving poses are written in
KEYS = dict(right=24, left=24, main=32, film=25, under=0)
TURNS = 60                           # how often the keys are pushed clear of the part between them, at most


MESH = dict(right=15.0, left=15.0, main=16.0)          # how fine the pages' meshes of the cloth are, mm


def on_facets(region, uv):
    """Shares of a mesh's corners in places on its flat triangles, asked by flat coordinates (a little outside: the nearest triangle goes on)."""
    t = region.tri; k = cKDTree(region.uv[t].mean(1)).query(uv, 16)[1]; q = region.uv[t[k]]; a, b, v = q[:, :, 1] - q[:, :, 0], q[:, :, 2] - q[:, :, 0], uv[:, None] - q[:, :, 0]; d = a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
    y, z = (v[..., 0] * b[..., 1] - v[..., 1] * b[..., 0]) / d, (a[..., 0] * v[..., 1] - a[..., 1] * v[..., 0]) / d; w = np.stack([1 - y - z, y, z], 2); i = w.min(2).argmax(1); r = np.arange(len(uv)); return poses.sp.csr_matrix((w[r, i].ravel(), t[k[r, i]].ravel(), np.arange(0, 3 * len(uv) + 1, 3)), (len(uv), len(region.uv)))


def resting_sides(loops, g):
    """Where the side pieces run under the main sheet, both as the flat triangles a page draws: their places in the flat, where they lie in their
    own last pose, the way out of them, and the rows that give the main sheet's place over each."""
    P = np.load(os.path.join(HERE, 'source', 'poses.npz')); lines = piece_outlines(); uv, at = [], []; main = Region(loops[0], (), MESH['main'])
    for name in ('right', 'left'):
        net = (P[name + '_keys'].astype(float) * P[name + '_steps'][:, None, None]).sum(0)
        for o in lines[name]:
            r = Region(o, (), MESH[name]); t = r.tri; p = to_turned(poses.rows(r.uv, P[name + '_low'], float(P[name + '_step']), *P[name + '_size']) @ net); share = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3] * 3]
            q, x = [np.concatenate([sum(c * v[t[:, i]] for i, c in enumerate(w)) for w in share]) for v in (r.uv, p)]; k = signed_any(q, loops) > 1; uv.append(q[k]); at.append(x[k])
    uv = np.concatenate(uv); return uv, np.concatenate(at), to_turned(-LAID.off(uv, 0)[1]), on_facets(main, uv) @ poses.rows(main.uv, **g)


def store(name, net, x, body, gap, loops):
    """Frames -> keys: smooth nets, the last one exactly the laid layer, and no shape between two keys inside the mould."""
    act = net.active; place = place_of(name); g = dict(low=net.low, step=net.step, nu=net.nu, nv=net.nv); times = np.arange(len(x)) * FRAME; q = spread(loops, 9.0, LOOSE - 7) if name != 'film' else spread([RAW], 12.0, 130.0)
    still = np.abs(np.diff(x[:, act], axis=0)).max((1, 2)) > 0.35; last = min(len(x) - 1, int(np.flatnonzero(still).max()) + 2); x, times = x[:last + 1].copy(), times[:last + 1]
    keep, miss = poses.choose(x[:, act], times, KEYS[name], 1.5); T = times[keep]; nets = poses.fit(net.uv[act], x[keep][:, act], **g, calm=0.06)
    dense = spread(loops, 5.0, LOOSE - 7) if name != 'film' else np.r_[loops[0], spread(loops, 7.0, 0)]; sides = resting_sides(loops, g) if name == 'main' else None; goal = place(dense)
    if name == 'film':                          # (beside the part it stays as it fell)
        free = free_film(dense)[:, None]; goal = goal * (1 - free) + (poses.rows(dense, **g) @ poses.fit(net.uv[act], x[-1][act], **g, calm=0.05)) * free
    rest = goal.copy(); laid_down = lambda rest: poses.fit(np.r_[dense, net.uv[act]], np.r_[rest, x[-1][act]], **g, weight=np.r_[np.ones(len(dense)), np.full(act.sum(), 1e-3)], calm=0.02 if name != 'film' else 0.1); nets[-1] = laid_down(rest)
    if name == 'film':                          # (its net is too coarse for the edge of the cloth: lift the resting film there until it clears the laminate)
        on = signed_any(dense, [RAW]) > -4; under_, up = [to_turned(v) for v in LAID.off(dense[on], bag.film_depth(dense[on]))]; D_ = poses.rows(dense[on], **g)
        for _ in range(60):
            low = 0.8 + ((D_ @ nets[-1] - under_) * up).sum(1)
            if low.max() < 0.15: break
            rest[on] -= up * np.maximum(0, low)[:, None]; nets[-1] = laid_down(rest)
        print('film at rest: at least %.2f mm off the laminate, after %d turns' % (-((D_ @ nets[-1] - under_) * up).sum(1).max(), _))
    if sides:                                   # (nor may a corner of the side pieces come through the main sheet, where the net is too coarse for the step over them)
        uv, below, up, D_ = sides; reach, at = cKDTree(uv).query(dense)
        for _ in range(60):
            low = 0.5 - ((D_ @ nets[-1] - below) * up).sum(1)
            if low.max() < 0.1: break
            rest += up[at] * (np.maximum(0, low)[at] * np.exp(-(reach / 14.0) ** 2))[:, None]; nets[-1] = laid_down(rest)
        print('main at rest: at least %.2f mm above the side pieces, after %d turns' % (((D_ @ nets[-1] - below) * up).sum(1).min(), _))
    A = poses.rows(q, **g); norm = np.asarray(A.multiply(A).sum(1)).ravel(); tt = np.unique(np.concatenate([np.linspace(a, b, 6) for a, b in zip(T[:-1], T[1:])])); deep = []
    solids = [(to_turned(m['p']), m['f'][:sum(c for s_, a_, c in m['groups'] if s_ < 3) // 3]) for m in ([laminate()] if name == 'film' else [m for _, m in blocks().values()])]          # (the same meshes the page shows)
    for turn in range(TURNS):
        worst = 0.0; push = np.zeros_like(nets)
        for t in tt:
            w = poses.blend(T, t); p = A @ sum(c * nets[k] for k, c in w.items()); s, n = body.depth(p); miss_ = np.where(s < gap * 0.7, gap - s, 0)
            if turn % 3 == 2:
                raw, away = body.out_of(p); maybe = np.where(raw < -0.05)[0]          # (only these can be inside)
                if len(maybe): in_ = maybe[np.any([within(p[maybe], a_, f_) for a_, f_ in solids], 0)]; s[in_], n[in_], miss_[in_] = raw[in_], away[in_], gap - raw[in_]
            if miss_.max() <= 0: continue
            worst = max(worst, float((gap * 0.7 - s).max())); d = A.T @ (n * (miss_ / norm)[:, None]) / 2.2; free = {k: c for k, c in w.items() if k < len(T) - 1 and c > 0}; total = sum(c * c for c in free.values())
            for k, c in free.items(): z = c / total * d; big = np.abs(z) > np.abs(push[k]); push[k][big] = z[big]
        deep.append(worst)
        if worst < 0.1 and turn % 3 == 2: break
        nets += push
    used = np.asarray((A.sum(0) + poses.rows(dense, **g).sum(0))).ravel() > 0; nets[:, ~used] = 0          # (points no part of the piece asks for)
    q_, steps, back = poses.pack(nets @ TURN, FILM_STEP if name == 'film' else poses.COARSE); r = np.linalg.norm(A @ back[-1] @ TURN.T - place(q), axis=1)[free_film(q) == 0 if name == 'film' else slice(None)]
    print('%s: %d keys over %.2f s, frames missed by at most %.1f mm; into the mould between keys %.2f mm, then %.2f after %d turns; rest within %.2f mm (99 %%: %.2f)' % (name, len(T), T[-1], miss, deep[0], deep[-1], len(deep), r.max(), np.percentile(r, 99)))
    return dict(outline=np.concatenate(loops), parts=[len(o) for o in loops], low=net.low, step=net.step, size=[net.nu, net.nv], times=np.round(T, 4), steps=steps, keys=narrow(q_))


if __name__ == '__main__':
    sys.stdout.reconfigure(line_buffering=True)
    out = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None; names = [a for a in sys.argv[1:] if a in KEYS] or list(KEYS); path = os.path.join(HERE, 'source', 'poses.npz')
    for name in names:
        t = time.time(); kept = os.path.join(out, 'fall_%s.pkl' % name) if out else None
        if name == 'under': new = under({k[5:]: v for k, v in np.load(path).items() if k.startswith('film_')})
        else:
            packed = pickle.load(open(kept, 'rb')) if '--again' in sys.argv else run(name)
            if out and '--again' not in sys.argv: pickle.dump(packed, open(kept, 'wb'))
            new = store(name, *packed)
        if name == 'film': new.update(bag.relief())
        old = dict(np.load(path)) if os.path.exists(path) else {}; old = {k: v for k, v in old.items() if not k.startswith(name + '_')}; old.update({'%s_%s' % (name, k): v for k, v in new.items()}); np.savez_compressed(path, **old); print('%.0f s' % (time.time() - t))
    print('wrote', os.path.getsize(path), 'bytes')

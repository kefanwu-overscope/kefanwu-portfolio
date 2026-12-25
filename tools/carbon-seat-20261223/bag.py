"""The vacuum bag: two skins of clear film with one plain outline, the upper over the laminate's back, the lower under the mould, joined all
round at their rim. Nothing about the owner's bag is known but that there was one, so all of this is schematic (README, "Schematic").

A skin is asked by the seat's flat coordinates (u, v), like everything here; its outline is one rounded rectangle there. Up to a little past the
cloth it lies on the part; beyond, both skins lie together and run out to the rim, which bridges the gaps between the wings, the hips and the ends
(the fairest surface between the two lines, from Laplace's equation). Places are in the turned frame (rows of TURN: across, along the spine, up)."""
import scipy.sparse as sp
import scipy.sparse.linalg as sl
from scipy.interpolate import RectBivariateSpline
from parts import *
from parts import _depth_at, _signed

UP = -RELEASE
TURN = np.stack([[1, 0, 0], np.cross(UP, [1, 0, 0]), UP])          # the mould on its face
to_turned, to_seat = (lambda p: p @ TURN.T), (lambda p: p @ TURN)
WIDE, LOW, HIGH, ROUND = 680.0, -240.0, 1215.0, 190.0              # the film in the flat, mm
ACROSS, FRONT, LONG = 470.0, 250.0, 1190.0                         # its rim on the table: half its width, where the front lies, its length
PAST = 34.0                                                        # how far past the cloth's edge it still lies on it
CLEAR = 1.0                                                        # how far off the part it lies
CRESTS, TROUGHS = Laid(0.8), Laid(-0.9)                             # the overhang's waves: the upper skin spans the one side of them, the lower the other
GRID = 10.0
RELIEF = 0.03                                                      # the relief's unit, mm


def outline(step=9.0):
    a = np.linspace(0, 0.5 * np.pi, 24); c = np.c_[np.cos(a), np.sin(a)] * ROUND; mid = np.array([0, 0.5 * (LOW + HIGH)]); half = np.array([WIDE, 0.5 * (HIGH - LOW)]) - ROUND
    p = np.concatenate([half * s + (c if t == 0 else c[:, ::-1] * [-1, 1] if t == 1 else -c if t == 2 else c[:, ::-1] * [1, -1]) for t, s in enumerate(([1, 1], [-1, 1], [-1, -1], [1, -1]))])
    return resample(p + mid, step, corner=9)


def flat_place(uv):
    """The rim's plane: under the lowest edges of the cloth, tilted as they are. The film's whole outline maps onto it evenly."""
    uv = np.asarray(uv, float); x, y = uv[:, 0] * ACROSS / WIDE, FRONT - (uv[:, 1] - LOW) * LONG / (HIGH - LOW); return np.c_[x, y, -478.0 - 0.32 * y]


def tray(uv):
    """The lower skin while it still lies flat: its rim in soft waves, for the film is longer than the way round."""
    p = flat_place(uv); a = np.arctan2(p[:, 1] - FRONT + 0.5 * LONG, p[:, 0] * 1.37); rim = np.where(inside(uv, outline()), 1 - step_up(0, 160, distance(uv, outline())), 1); return p + np.c_[np.zeros((len(p), 2)), rim * (9 * np.sin(7 * a + 0.6) + 6 * np.sin(12 * a + 2.1) + 4 * np.sin(17 * a))]


rim_place = tray


class TrayHeight:
    """The same skin asked by its place on the table, (x, y) -> z."""

    def __init__(self): self.x, self.y = np.arange(-ACROSS - 60, ACROSS + 61, 10.0), np.arange(FRONT - LONG - 60, FRONT + 61, 10.0); a, b = np.meshgrid(self.x, self.y); p = np.c_[a.ravel() * WIDE / ACROSS, LOW + (FRONT - b.ravel()) * (HIGH - LOW) / LONG]; self.f = RectBivariateSpline(self.y, self.x, tray(p)[:, 2].reshape(a.shape), kx=1, ky=1)
    def __call__(self, x, y): return self.f.ev(np.clip(y, self.y[0], self.y[-1]), np.clip(x, self.x[0], self.x[-1]))


def film_depth(uv):
    """Of the laminate's back, as the film meets it (its thin loose edge too)."""
    return _depth_at(uv) - np.where(inside(uv, BODY), 0, 0.9 * step_up(0, 14, distance(uv, BODY)))


def upper_on(uv): return to_turned(CRESTS.off(uv, film_depth(uv) + CLEAR)[0])


def lower_on(uv):
    """The mould's hollow, over its thick rim in one soft bend, then the inner side of the overhang."""
    e = _signed(uv, OUTLINE); under = MOULD_GAP + mould_wall(np.where((e > 0)[:, None], uv, nearest(uv))) + 2.0; k = step_up(-46, -1, e); p = to_turned(TROUGHS.off(uv, -(1.6 + (under - 1.6) * k))[0]); past = -_signed(uv, RAW); k = past > 0
    if k.any(): q, n = CRESTS.off(uv[k], film_depth(uv[k]) + CLEAR - 1.2); w = step_up(0, 0.8 * PAST, past[k])[:, None]; p[k] = p[k] * (1 - w) + to_turned(q) * w          # (past the cloth the two skins come together)
    return p


def nearest(uv): d = dense(OUTLINE, 2.0); return d[cKDTree(d).query(uv)[1]]


class Skin2:
    """off(uv) of one skin where it lies when the air is out: `on` where it touches, the fair surface beyond."""

    def __init__(self, on):
        u, v = np.arange(-WIDE - 20, WIDE + 21, GRID), np.arange(LOW - 20, HIGH + 21, GRID); gu, gv = np.meshgrid(u, v); q = np.c_[gu.ravel(), gv.ravel()]; near = _signed(q, RAW) > -PAST; out = ~inside(q, outline()); P = np.zeros((len(q), 3)); P[near] = on(q[near]); P[out] = rim_place(q[out])
        free = ~(near | out); n, m = len(v), len(u); at = np.full(len(q), -1); at[free] = np.arange(free.sum()); k = np.flatnonzero(free); I, J, W, B = [], [], [], np.zeros((len(k), 3))
        for d in (1, -1, m, -m): o = k + d; f = free[o]; I.append(at[k[f]]); J.append(at[o[f]]); W.append(np.full(f.sum(), -1.0)); B[~f] += P[o[~f]]
        A = sp.csc_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), (len(k),) * 2) + 4 * sp.identity(len(k), format='csc'); lu = sl.splu(A); P[free] = np.stack([lu.solve(B[:, c]) for c in range(3)], 1)
        self.on, self.s = on, [RectBivariateSpline(v, u, P[:, c].reshape(n, m), kx=3, ky=3, s=0) for c in range(3)]

    def place(self, uv):
        uv = np.asarray(uv, float); p = np.stack([s.ev(uv[:, 1], uv[:, 0]) for s in self.s], 1); near = _signed(uv, RAW) > -PAST
        if near.any(): p[near] = self.on(uv[near])
        return p


# ---- the folds ----
def folds():
    """The large folds of the drawn film, as lines in the flat with a height (mm) and a half width: from the wings, the waist, the hips, the windows and the ends to the rim."""
    r = np.random.RandomState(4); out = []
    def fold(points, high, wide): p = np.asarray(points, float); p[:, 0] = np.where(np.abs(p[:, 0]) > 430, np.sign(p[:, 0]) * (430 + (np.abs(p[:, 0]) - 430) * (WIDE - 430) / 210), p[:, 0]); p[:, 1] = np.clip(p[:, 1], LOW + 5, HIGH - 5); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, s[-1], int(s[-1] / 6) + 2); l = np.c_[np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])]; [l.__setitem__(slice(1, -1), 0.25 * l[:-2] + 0.5 * l[1:-1] + 0.25 * l[2:]) for _ in range(60)]; out.append((l, high, wide))
    for s in (1, -1):
        j = lambda x, y, by=10: (s * (x + r.uniform(-by, by)), y + r.uniform(-by, by))
        fold([j(196, 575), j(300, 520), j(470, 480), j(632, 470, 6)], 4.6, 13); fold([j(230, 600), j(330, 560), j(480, 556), j(634, 566, 6)], 3.6, 11)          # out of the waist, under the wing
        fold([j(226, 470), j(330, 420), j(480, 392), j(634, 372, 6)], 3.8, 12); fold([j(208, 330), j(330, 300), j(470, 262), j(634, 236, 6)], 4.8, 13); fold([j(236, 300), j(345, 250), j(480, 190), j(632, 120, 6)], 3.4, 11)          # and over the hip
        fold([j(300, 60), j(372, -30), j(470, -120), j(566, -190, 6)], 5.0, 14); fold([j(330, 110), j(420, 30), j(520, -40), j(630, -90, 6)], 3.6, 11); fold([j(244, 40), j(290, -60), j(350, -150), j(400, -244, 6)], 3.8, 12)          # the hip's corner
        fold([j(400, 660), j(490, 640), j(560, 640), j(636, 650, 6)], 3.6, 11); fold([j(420, 850), j(500, 890), j(566, 960), j(618, 1050, 6)], 4.8, 13); fold([j(330, 890), j(400, 980), j(470, 1080), j(540, 1190, 6)], 4.6, 13); fold([j(210, 930), j(258, 1020), j(300, 1120), j(330, 1220, 6)], 3.8, 12)          # the wing
        fold([j(236, 150), j(206, 210), j(196, 290), j(212, 360)], 2.2, 9); fold([j(290, 176), j(330, 210), j(380, 226)], 2.4, 9)          # beside the hip window
    fold([(-60, -10), (-84, -90), (-96, -170), (-120, -246)], 3.8, 12); fold([(72, -6), (96, -90), (130, -170), (140, -246)], 3.4, 11); fold([(-40, 940), (-52, 1040), (-40, 1130), (-66, 1222)], 3.6, 12)
    return out


def wrinkles():
    """The fine ones, as lines like the large folds: where the film is gathered over the part. Short, close and uneven along the cut edge (most at the
    wings' and the hips' corners), fanned out of the notches at the waist, a few across the wings; the middle of the back stays smooth. And some
    more in the free film, between the large ones."""
    r = np.random.RandomState(11); out = []; edge = dense(RAW, 2.0); s = np.arange(len(edge)) * closed_length(RAW).sum() / len(edge); way = np.roll(edge, -9, 0) - np.roll(edge, 9, 0); way /= np.linalg.norm(way, axis=1)[:, None]; into = np.c_[-way[:, 1], way[:, 0]]
    corner = np.array([[374, -20], [389, 170], [494, 640], [511, 868], [296, 1000], [306, 262], [306, 566]], float); corner = np.r_[corner, corner * [-1, 1]]; near = np.exp(-(cKDTree(corner).query(edge)[0] / 70) ** 2)
    def line(p, d, long, bow, high, wide): t = np.linspace(0, 1, int(long / 5) + 3)[:, None]; out.append((p + d * t * long + np.array([-d[1], d[0]]) * (bow * long * 4 * t * (1 - t)), high, wide))
    turned = lambda d, a: np.array([d[0] * np.cos(a) - d[1] * np.sin(a), d[0] * np.sin(a) + d[1] * np.cos(a)])
    x = 0.0
    while x < s[-1]:                       # in from the cut edge, and on into the free film
        k = min(int(np.searchsorted(s, x)), len(edge) - 1); a = near[k]; back = r.uniform(6, 60); line(edge[k] - into[k] * back, turned(into[k], r.normal(0, 0.22)), back + (26 + 95 * r.uniform() ** 1.8) * (0.75 + 0.7 * a), r.normal(0, 0.06), (1.0 + 1.3 * r.uniform()) * (0.8 + 0.4 * a), r.uniform(7, 10)); x += r.uniform(15, 44) * (1 - 0.45 * a)
    for side in (1, -1):
        S_ = np.array([side, 1.0])
        for c, first, last, n in (((316, 582), 100, 208, 9), ((312, 250), 118, 236, 8)):          # out of the notches
            for a in np.linspace(first, last, n) + r.uniform(-5, 5, n): d = np.array([np.cos(np.radians(a)), np.sin(np.radians(a))]); line((np.array(c) + d * r.uniform(8, 34)) * S_, d * S_, r.uniform(60, 190), r.normal(0, 0.05), r.uniform(1.3, 2.6), r.uniform(8, 11))
        for x0 in (292, 268, 240, 206): y = r.uniform(-14, 14, 2); line(np.array([x0 + r.uniform(-5, 5), 318 + y[0]]) * S_, np.array([0.02, 1.0]) * S_ / np.hypot(0.02, 1), 190 + y[1], 0.07 * side, r.uniform(1.2, 2.2), r.uniform(8, 11))          # between them, along the waist
        for x0, y0, a, l in ((352, 640, 62, 170), (386, 656, 58, 150), (330, 690, 70, 190), (430, 676, 74, 120), (300, 760, 48, 150), (260, 700, 58, 130), (300, 660, 66, 210), (396, 720, 66, 130), (286, 60, 118, 150), (320, 70, 108, 130), (270, 130, 128, 110)): a = np.radians(a + r.uniform(-6, 6)); line(np.array([x0, y0]) * S_, np.array([np.cos(a), np.sin(a)]) * S_, l * r.uniform(0.8, 1.15), r.normal(0, 0.05), r.uniform(1.2, 2.2), r.uniform(8, 11))          # across the wing and the hip
    rim = outline(); m = cKDTree(rim); x = 0.0
    while x < s[-1]:                       # and in the free film
        k = min(int(np.searchsorted(s, x)), len(edge) - 1); p = edge[k] - into[k] * r.uniform(30, 90); d = rim[m.query(p)[1]] - p; l = np.linalg.norm(d); d = turned(0.5 * d / l - 0.5 * into[k], r.normal(0, 0.13)); line(p, d / np.linalg.norm(d), l * r.uniform(0.4, 0.95), r.normal(0, 0.07), r.uniform(0.9, 2.4), r.uniform(7, 11)); x += r.uniform(18, 52)
    return out


def relief(step=3.2):
    """Their height on a square grid: soft crests that rise from nothing, are highest off the part and thin out to the rim; the fine ones thin out both ways."""
    loop = outline(); low, high = loop.min(0) - 8, loop.max(0) + 8; nu, nv = [int(np.ceil(x / step)) + 1 for x in high - low]; j, i = np.meshgrid(np.arange(nv), np.arange(nu), indexing='ij'); q = np.stack([i, j], 2).reshape(-1, 2) * step + low; h = np.zeros(len(q)); every = cKDTree(q)
    for k_, lines in enumerate((folds(), wrinkles())):
        for line, high_, wide in lines:
            at = np.unique(np.concatenate(every.query_ball_point(line[::2], 5 * wide))).astype(int); t = np.linspace(0, 1, 8 * len(line)); t0 = np.linspace(0, 1, len(line)); line = np.c_[np.interp(t, t0, line[:, 0]), np.interp(t, t0, line[:, 1])]; d, k = cKDTree(line).query(q[at]); w = wide * (0.7 + 0.5 * t[k] if k_ == 0 else 1); long = step_up(0, 0.35, t) * (1 - 0.45 * step_up(0.7, 1, t)) if k_ == 0 else np.sin(np.pi * np.clip(t, 0, 1)) ** 0.7
            h[at] = np.maximum(h[at], high_ * long[k] / (1 + (d / (0.55 * w)) ** 2) ** 1.5 - 0.03)
    h *= step_up(2, 14, np.where(inside(q, loop), distance(q, loop), 0)); return dict(relief=np.clip(np.rint(h.reshape(nv, nu) / RELIEF), 0, 255).astype(np.uint8), relief_low=low, relief_step=step, relief_height=RELIEF)

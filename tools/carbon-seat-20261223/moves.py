"""Directions in which the parts come apart without touching, worked out from their own edges and stored with the parts (`apart`, millimetres)."""
from parts import *


def free_way(blockers, start):
    """The direction t (length 1) for which the least of blockers . t is largest: every blocker is a direction the part must not move against."""
    t = start / np.linalg.norm(start); best, value = t, float((blockers @ t).min())
    for k in range(6000):
        d = blockers @ t; w = np.exp(-np.clip(d - d.min(), 0, 1) * (30 + k / 10)); t = t + (0.12 / (1 + k / 300)) * (w[:, None] * blockers).sum(0) / w.sum(); t /= np.linalg.norm(t); v = float((blockers @ t).min())
        if v > value + 1e-6: best, value = t, v
    return best, value


def outward(sheet, uv, step=0.4):
    """At each point of a run in the flat: the direction in the sheet, square to the run, on its right (out of a counter-clockwise loop)."""
    d = np.gradient(uv, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; o = np.c_[d[:, 1], -d[:, 0]] * step; e = sheet.off(uv + o, 0)[0] - sheet.off(uv - o, 0)[0]; return e / np.linalg.norm(e, axis=1)[:, None]


def upper_half():
    """The way the shell's upper part slides off its cut edge."""
    x = OUTLINE[np.abs(OUTLINE[:, 1] - CUT_V) < 6, 0]; u = np.linspace(x.min(), x.max(), 60); uv = np.c_[u, np.full(60, CUT_V)]; e = -outward(S, uv); return free_way(e, e.mean(0))


OFFCUTS = ['right side', 'left side', 'right hip', 'left hip', 'top', 'front', 'right window', 'left window']
BESIDE = {'right side': (True, True), 'left side': (True, True), 'right hip': (True, False), 'left hip': (False, True)}          # which of its two end cuts still has a neighbour when it goes


def offcut_ways():
    """The way each offcut leaves, in this order: free of the shell and of the offcuts still there."""
    out = {}; loops = offcut_outlines()
    for name in OFFCUTS[:6]:
        loop, outer, inner = loops[name]; e = outward(LAID, inner); block = [e]
        for edge, near, beside in zip((0, -1), (1, -2), BESIDE.get(name, (False, False))):
            if not beside: continue
            line = inner[edge] + (outer[edge] - inner[edge]) * np.linspace(0, 1, 12)[:, None]; f = outward(LAID, line); d = outer[edge] - inner[edge]; away = np.sign(np.array([d[1], -d[0]]) @ (inner[edge] - inner[near])); block.append(-f * away)
        block = np.concatenate(block); out[name] = free_way(block, e.mean(0) + 0.3 * RELEASE)
    for name in ('right side', 'left side'): out[name] = (np.array([0.0, -0.775, 0.632]), 0.0)          # (their own free way runs into the hips' offcuts farther on; this one, found by trial, does not: check.py)
    for hole, name in zip(HOLES, OFFCUTS[6:]): n = -S.normal(hole).mean(0); out[name] = (n / np.linalg.norm(n), 0.0)
    return out


ORDER = ['front pan', 'rear pan', 'right hip, front', 'left hip, front', 'right hip, rear', 'left hip, rear', 'right waist', 'left waist', 'left back, lower', 'right back, lower', 'right back, middle', 'left back, middle',
         'right back, upper', 'left back, upper', 'right shoulder, lower', 'left shoulder, lower', 'right shoulder, upper', 'left shoulder, upper']


def block_ways():
    """In the order in which the blocks close up: the way each came from, free of those already there."""
    lines = {k: resample(v[1], 2.0, corner=9) for k, v in block_outlines().items()}; out = {}
    for n, name in enumerate(ORDER):
        q = lines[name]; e, m = [], []
        for w in (-MOULD_GAP, -0.5 * MOULD_WALL, -MOULD_WALL): d = np.roll(q, -1, 0) - np.roll(q, 1, 0); d /= np.linalg.norm(d, axis=1)[:, None]; o = np.c_[d[:, 1], -d[:, 0]] * 0.4; w = np.maximum(w, -MOULD_GAP - mould_wall(q)); a = S.off(q + o, w)[0] - S.off(q - o, w)[0]; e.append(a / np.linalg.norm(a, axis=1)[:, None])
        near = np.zeros(len(q), bool)
        for other in ORDER[:n]: near |= distance(q, lines[other]) < 1.8
        out[name] = free_way(np.concatenate([-x[near] for x in e]), -np.concatenate([x[near] for x in e]).mean(0)) if near.any() else (np.zeros(3), 1.0)
    return out


if __name__ == '__main__':
    for k, v in block_ways().items(): print(k, v[0].round(3), round(v[1], 3))
    print('upper half', upper_half())
    for k, v in offcut_ways().items(): print(k, v[0].round(3), round(v[1], 3))

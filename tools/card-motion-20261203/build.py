"""card-motion-20261203: build the homepage card plans (and the re-authored motion packages).

usage: python tools/card-motion-20261203/build.py [key ...]        (default: every key below)

A plan (plans/<key>.json) lists the progress of every card frame and the motion package it is read from;
render.js renders frame i at plan.progress[i] through the current studio inspector. Two kinds of plan:

- Re-timing (no new package): the frames are the published motion package seeked at new progress values,
  monotone in time, starting at 0 (frame 0 is the published sample 0, the cover). The poses are the published
  ones in the published order, interpolated exactly as the live runtime interpolates them, so every clearance
  the published checker proved still holds. The new timing comes from the on-screen motion measure M(p): the
  largest displacement of any visible sampled vertex through the card camera (smotion.py), accumulated over
  2,400 progress steps; a "move" segment makes M follow the minimum-jerk curve 10u^3 - 15u^4 + 6u^5 (zero
  speed and acceleration at both ends) between two published progress values.
- Re-authored package (motion/<key>/): see build_motion.py.

Every choice here is an agent design (2026-12-03), not an owner decision. Frames: 60 a second, 150 at most.
"""
import json, os, sys, hashlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import smotion

HERE = os.path.dirname(os.path.abspath(__file__))
TREE = smotion.TREE
REV = 'card-motion-20261203'
FPS = 60
N = 150     # frames = 149 intervals at 60 fps = 2.483 s; 640 x 427 x 4 x 150 bytes = 164.0 MB <= 160 MiB
HOME = smotion.load_json(f'{TREE}/assets/exploded/manifest-white-20261024.json')


def q5(u):
    u = np.clip(np.asarray(u, float), 0.0, 1.0)
    return u * u * u * (10 - 15 * u + 6 * u * u)


def measure(key, n=2401, max_vertices=150, mpath=None):
    """Cumulative on-screen motion M(p) on n progress steps, and the material track values (brakeSim)."""
    P = smotion.Project(key, HOME, max_vertices=max_vertices, mpath=mpath)
    ps = np.linspace(0, 1, n); d = np.zeros(n); mats = []; prev = None
    for i, p in enumerate(ps):
        pose, m = P.pose(p); mats.append(m)
        if prev is not None:
            d[i] = max([float(np.sqrt(((b - a) ** 2).sum(1)).max()) for (a, va), (b, vb) in zip(prev, pose) if va and vb and len(a)] or [0.0])
        prev = pose
    return ps, np.cumsum(d), mats


def inverse(ps, M, m, lo, hi):
    """The progress in [lo, hi] at which the measure reaches m (flat stretches are crossed linearly)."""
    sel = (ps >= lo - 1e-12) & (ps <= hi + 1e-12)
    x, y = ps[sel], M[sel] + 1e-9 * ps[sel]
    return float(np.interp(m, y, x))


def timeline(ps, M, segments):
    """Frame progress list: frame 0 at progress 0, then each segment's frames.
    ('move', pa, pb, frames): M goes from M(pa) to M(pb) on the minimum-jerk curve; the last frame is at pb.
    ('hold', p, frames): the pose at p, held."""
    out = [0.0]
    for seg in segments:
        if seg[0] == 'move':
            _, pa, pb, k = seg
            ma, mb = np.interp(pa, ps, M), np.interp(pb, ps, M)
            for j in range(1, k + 1):
                out.append(pb if j == k else inverse(ps, M, ma + (mb - ma) * float(q5(j / k)), pa, pb))
        else:
            _, p, k = seg
            out += [p] * k
    assert all(b >= a - 1e-12 for a, b in zip(out, out[1:])), 'progress must be monotone'
    return out


def timeline_moves(ps, M, moves, frames, overlap=0.25, min_frames=8):
    """Frame progress list for a sequence of moves (frame 0 at progress 0). A move is a list of consecutive
    published stages [(pa, pb), ...] of the same part(s); each stage follows its own minimum-jerk curve on the
    measure, with duration proportional to its on-screen length, and consecutive stages of one move overlap by
    `overlap` of a stage, so a corner of the path is taken at reduced speed instead of a full stop (the path,
    and so every pose, is unchanged). Moves of different parts follow each other from rest to rest. The frames
    of the moves are proportional to their on-screen length (equal peak speed), at least min_frames each."""
    D = [sum(np.interp(b, ps, M) - np.interp(a, ps, M) for a, b in mv) for mv in moves]
    D = np.array(D); fixed = np.zeros(len(D), bool)
    while True:                       # proportional to length, with a floor of min_frames
        F = np.where(fixed, min_frames, D / D[~fixed].sum() * (frames - min_frames * fixed.sum()))
        if not np.any(~fixed & (F < min_frames)): break
        fixed |= F < min_frames
    alloc = np.floor(F).astype(int); rest = frames - alloc.sum()
    for k in np.argsort(-(F - alloc))[:rest]: alloc[k] += 1
    out = [0.0]
    for mv, f in zip(moves, alloc):
        d = np.array([np.interp(b, ps, M) - np.interp(a, ps, M) for a, b in mv])
        w = np.maximum(d, 1e-6); span = w[:-1].sum() * (1 - overlap) + w[-1]
        T = w * f / span; t0 = np.concatenate([[0], np.cumsum(T[:-1] * (1 - overlap))])
        m0 = np.interp(mv[0][0], ps, M)
        for j in range(1, f + 1):
            if j == f: out.append(mv[-1][1]); continue
            target = m0 + float(sum(dk * q5((j - tk) / Tk) for dk, tk, Tk in zip(d, t0, T)))
            out.append(inverse(ps, M, target, mv[0][0], mv[-1][1]))
    assert all(b >= a - 1e-12 for a, b in zip(out, out[1:])), 'progress must be monotone'
    return out, alloc.tolist()


def write_plan(key, progress, design, **extra):
    assert len(progress) <= N and progress[0] == 0.0, (key, len(progress))
    plan = {'key': key, 'revision': REV, 'fps': FPS, 'frames': len(progress), **extra, 'design': design,
            'progress': [round(float(p), 9) for p in progress]}
    path = f'{HERE}/plans/{key}.json'
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = (json.dumps(plan, ensure_ascii=False, indent=1) + '\n').encode('utf-8')
    open(path, 'wb').write(data)
    print(key, len(progress), 'frames', hashlib.sha256(data).hexdigest()[:12])
    return plan


BY = 'agent design (card-motion-20261203), not owner-approved'
LINEAR = 'Cadence only: the published motion resampled at 60 frames a second (frame i at progress i/149), the same poses in the same order; the pass is 2.48 s instead of 3.0 s.'


def linear(key, note=''):
    write_plan(key, [i / (N - 1) for i in range(N)], {'by': BY, 'kind': 're-timing of the published package', 'policy': LINEAR + note})


def plan_seat():
    ps, M, _ = measure('seat')
    write_plan('seat', timeline(ps, M, [('move', 0.0, 1.0, N - 1)]), {'by': BY, 'kind': 're-timing of the published package',
        'policy': 'One minimum-jerk curve over the whole unfold, measured on screen: the published development (same poses, same order) at an even speed from rest to rest, without the published slowdowns between panels. Materials unchanged.'})


def plan_pool():
    ps, M, _ = measure('pool')
    # published phases (motionReport): slow retraction 0-0.64, charged hold 0.64-0.72, rapid forward release 0.72-0.84, rest 0.84-1
    assert np.interp(0.72, ps, M) - np.interp(0.64, ps, M) < 0.05 and M[-1] - np.interp(0.84, ps, M) < 0.05
    write_plan('pool', timeline(ps, M, [('move', 0.0, 0.64, 112), ('hold', 0.68, 9), ('move', 0.72, 1.0, 28)]),
        {'by': BY, 'kind': 're-timing of the published package',
         'policy': 'The published retract-hold-release cycle: the slow retraction on one minimum-jerk curve (112 frames, 1.87 s), the charged hold for 9 frames (150 ms), then the forward release on one minimum-jerk curve (28 frames, 0.47 s) that ends at rest on the published final pose (the source pose) in the last frame. The published 0.58 s of near-identical frames after the release are gone.'})


def plan_material():
    ps, M, _ = measure('materialTest')
    # fracture at progress 0.74 (motionReport): the speed minimum between the stretch and the separation
    near = (ps > 0.68) & (ps < 0.80)
    v = np.gradient(M, ps)
    pf = float(ps[near][np.argmin(v[near])])
    write_plan('materialTest', timeline(ps, M, [('move', 0.0, pf, 84), ('move', pf, 1.0, 65)]),
        {'by': BY, 'kind': 're-timing of the published package', 'fractureProgress': pf,
         'policy': 'Two minimum-jerk curves measured on screen: the stretch and necking up to the fracture (84 frames), then the separation of the two halves (65 frames). Same poses and order as published.'})


def plan_brake():
    ps, M, mats = measure('brakeSim')
    name = next(iter(mats[0]))
    W = np.array([m[name]['warming'] for m in mats]); I = np.array([m[name]['incandescence'] for m in mats])
    # Visible change: warming and glow, each normalised to its full range.
    C = np.concatenate([[0], np.cumsum(np.abs(np.diff(W)) / (W.max() - W.min()) + np.abs(np.diff(I)) / (I.max() - I.min()))])
    write_plan('brakeSim', timeline(ps, C, [('move', 0.0, 1.0, N - 1)]), {'by': BY, 'kind': 're-timing of the published package',
        'policy': 'Material tracks only (the rotor does not move). One minimum-jerk curve over the combined change of the two published tracks, warming and incandescence (each normalised to its range), so both start and end at zero rate: the glow no longer peaks on the last frame. Colours and track values unchanged.'})


PLANS = {
    'scanner': lambda: linear('scanner', ' It already eases in and out (a sine out-and-back) and ends on the cover pose.'),
    'formlabs': lambda: linear('formlabs', ' It already eases in and out (a sine out-and-back) and ends on the cover pose.'),
    'vineRobot': lambda: linear('vineRobot', ' The published 49 growth samples are interpolated as the live runtime does (peak about 0.9 px per frame).'),
    'ftc': lambda: linear('ftc', ' The five published extractions keep their order and their own smooth starts and stops.'),
    'ansysCfd': lambda: linear('ansysCfd', ' The pressure colours, legend and pathlines are unchanged; the tracers still wrap to the start of their pathlines as published. A frame that falls between the two published samples of a wrap shows the tracer at the runtime interpolated position at its wrap scale: at most 0.37 px across at 640 wide, at most 4 levels in a lossless render.'),
    'seat': plan_seat, 'pool': plan_pool, 'materialTest': plan_material, 'brakeSim': plan_brake,
}

if __name__ == '__main__':
    for key in sys.argv[1:] or list(PLANS):
        PLANS[key]()

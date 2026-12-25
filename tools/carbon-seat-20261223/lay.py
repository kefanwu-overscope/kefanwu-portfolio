"""How the dry cloth is laid on (2026-12-25): the side pieces, then the main sheet over them, stored as poses in source/poses.npz.

  <Python with numpy, scipy and trimesh> tools/carbon-seat-20261223/lay.py          right, left, main (about two minutes)

The simulated fall of drape.py dropped each piece as a flat board that sprang and fluttered. A dry 200 g twill is limp and heavy in its folds and is laid on by hand, so here
nothing is thrown: a piece comes down as a soft arch, touches along the top first, and from there its threads turn down on to the mould, the nearest first, each thread
once and slower towards the end. Every thread along the way out from the top keeps its length exactly; nothing turns back, so there is no rebound. Where the pieces come to rest is the
last pose of drape.py's fall, kept to the last bit. A staged movement, not a measurement. Then drape.py's own `store` keeps every pose out of the mould and writes it."""
import sys, time
from scipy.ndimage import gaussian_filter
from drape import *

FLAT = 0.52                          # so much of the way back to level the free cloth still has when the top touches (its slope, not its height)
RISE, TOUCH = 40.0, 0.4              # mm over its place when the stored movement starts, and when the top touches, seconds
CALM = dict(right=(620.0, 1.35), left=(620.0, 1.35), main=(430.0, 1.75))          # how fast the touching runs outwards (mm/s), how long a thread takes to turn down (s)
FOLD = 5.0                           # mm: soft folds in what still hangs free, gone where it lies


def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def about(axis, angle, x):
    """x turned about unit axes by angles (rows)."""
    c, s = np.cos(angle)[:, None], np.sin(angle)[:, None]; return x * c + np.cross(axis, x) * s + axis * ((axis * x).sum(-1, keepdims=True)) * (1 - c)


def even_out(x, target, net, l1, rounds=400):
    """The free cloth drawn together: how far each point stands off its place, evened over its neighbours, then the threads brought back to their own length (what lies already
    has it, so nothing that lies is moved)."""
    nu, nv = net.nu, net.nv; on = net.active.reshape(nv, nu).astype(float); d = (x - target).reshape(nv, nu, 3) * on[..., None]; w = gaussian_filter(on, 1.6, mode='constant'); d = np.stack([gaussian_filter(d[..., k], 1.6, mode='constant') / np.maximum(w, 1e-6) for k in range(3)], -1)
    x = target + d.reshape(-1, 3); m = np.minimum(1, np.linalg.norm(x - target, axis=1) / 12.0) + 1e-3
    for _ in range(rounds):
        for (p, q, kind), rest in zip(net.sets, l1):
            if kind == 'bend': continue
            e = x[p] - x[q]; l = np.linalg.norm(e, axis=1); give = (l - rest) / np.maximum(l, 1e-9) / (m[p] + m[q]) * (1.0 if kind == 'thread' else 0.12); x[p] -= (give * m[p])[:, None] * e; x[q] += (give * m[q])[:, None] * e
    return x


def lay(name, target, net, vt):
    """The whole movement, frame by frame: net points in the turned frame (mm, z up)."""
    nu, nv = net.nu, net.nv; T = target.reshape(nv, nu, 3); u = net.low[0] + net.step * np.arange(nu); v = net.low[1] + net.step * np.arange(nv); speed, turn = CALM[name]; main = name == 'main'
    i0 = int(np.abs(u - (0 if main else LAP if name == 'right' else -LAP)).argmin()); j0 = int(np.abs(v - vt).argmin()); down = (np.gradient(T, axis=0)); down = unit(down)
    far = np.abs(u - u[i0])[None, :] + (0.55 * np.maximum(np.abs(v - v[j0]) - 40, 0)[:, None] if main else 0); end = TOUCH + float(far.max()) / speed + turn; frames = []; l1 = net.lengths(target)
    level = lambda seg: np.maximum(0, -np.arctan2(seg[:, 2], np.linalg.norm(seg[:, :2], axis=1)))          # how steeply a thread leads down, radians
    left_ = lambda d, t: FLAT * (1 - step_up(0, 1, np.clip((t - TOUCH - d / speed) / turn, 0, 1)))
    upward = lambda axis, seg: np.where(np.cross(axis, seg)[:, 2] >= 0, 1.0, -1.0)
    for n in range(int(np.ceil(end / FRAME)) + 1):
        t = n * FRAME; P = np.zeros_like(T); back = np.zeros((nv, 2)); axes = np.zeros((nv, 3)); P[:, i0] = T[:, i0]; axes[:] = [1.0, 0, 0]
        if main:          # the line along the middle first: what is done to it is done to the threads across it as well
            for way in (1, -1):
                for j in range(j0, nv - 1 if way > 0 else 0, way):
                    seg = (T[j + way, i0] - T[j, i0])[None]; a = np.array([[1.0, 0, 0]]); angle = left_(0.55 * max(abs(v[j] - v[j0]) - 40, 0), t) * level(seg) * upward(a, seg); P[j + way, i0] = P[j, i0] + about(a, angle, seg)[0]; back[j + way, 0] = angle[0]
        for way in (1, -1):
            for i in range(i0, nu - 1 if way > 0 else 0, way):
                seg = T[:, i + way] - T[:, i]; a = down[:, i]; free = 1.0 if main or (way > 0) == (name == 'right') else 0.0; angle = free * left_(far[:, i], t) * level(seg) * upward(a, seg)
                P[:, i + way] = P[:, i] + about(axes, back[:, 0], about(a, angle, seg))
        out = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); out *= np.where((out * [0, 0, 1]).sum(-1).mean() < 0, -1, 1); share = np.ones((nv, 1)) * left_(far, t) / FLAT * step_up(40, 260, np.abs(u - u[i0]))[None, :]
        P = P + out * (FOLD * share * (np.sin(v / 31 + 0.7) + 0.5 * np.sin(v / 19 + u[i0] / 90))[:, None])[..., None]
        x = even_out(P.reshape(-1, 3), target, net, l1); x[:, 2] += RISE * max(0, 1 - t / TOUCH) ** 2; frames.append(x)
    return np.array(frames)


def move(name):
    lines = piece_outlines(); spine = to_turned(S.at(np.c_[np.zeros(200), np.linspace(0, 920, 200)])); vt = np.linspace(0, 920, 200)[int(spine[:, 2].argmax())]
    loops = lines[name]; every = np.concatenate(loops); net = Net(lambda q: signed_any(q, loops) > -LOOSE, every.min(0) - LOOSE, every.max(0) + LOOSE, 16.0); body = Body(S, 0.0); gap = 0.9
    if name == 'main': body = Over(body, lines['right'] + lines['left'], SIDE, 0.95, gap)
    target = place_of(name)(net.uv); x = lay(name, target, net, vt); act = net.active; l1 = net.lengths(target)
    for n in range(0, len(x), 20): r = [np.percentile(np.linalg.norm(x[n][p] - x[n][q], axis=1) / b - 1, [99, 100]) for (p, q, k), b in zip(net.sets, l1) if k == 'thread']; print('  %.2f s  threads drawn out by %.0f %% (one in a hundred), %.0f %% (most)' % (n * FRAME, *(100 * np.max(r, 0))))
    speed = np.linalg.norm(np.diff(x[:, act], axis=0), axis=2).max(1) / FRAME; print('%s: %.2f s, fastest point %.0f mm/s at %.2f s' % (name, (len(x) - 1) * FRAME, speed.max(), speed.argmax() * FRAME)); return net, x, body, gap * 0.8, loops


if __name__ == '__main__':
    sys.stdout.reconfigure(line_buffering=True); path = os.path.join(HERE, 'source', 'poses.npz')
    for name in [a for a in sys.argv[1:] if a in CALM] or list(CALM):
        t0 = time.time(); packed = move(name)
        if '--look' in sys.argv: continue
        old = dict(np.load(path)); rest = (old[name + '_keys'].astype(float) * old[name + '_steps'][:, None, None]).sum(0); new = store(name, *packed)
        nets = np.cumsum(new['keys'].astype(float) * np.asarray(new['steps'])[:, None, None], 0); nets[-1] = rest; q, steps, back = poses.pack(nets); assert np.abs(back[-1] - rest).max() < 1e-6, 'the resting place moved'
        new.update(keys=narrow(q), steps=steps); old = {k: v for k, v in old.items() if not k.startswith(name + '_')}; old.update({'%s_%s' % (name, k): v for k, v in new.items()}); np.savez_compressed(path, **old); print('%s stored, %.0f s' % (name, time.time() - t0))
    print(os.path.getsize(path), 'bytes')

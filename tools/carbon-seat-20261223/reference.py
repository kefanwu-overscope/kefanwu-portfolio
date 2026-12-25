"""Writes source/poses-check.json: where a few places of each piece are at a few times, worked out here, for the test of the page's reader."""
import json
import patches
import poses
from parts import *


def make():
    P = np.load(os.path.join(HERE, 'source', 'poses.npz')); out = {}
    for name in ('right', 'left', 'main', 'film', 'under'):
        low, step, (nu, nv), T = P[name + '_low'], float(P[name + '_step']), P[name + '_size'], np.round(P[name + '_times'], 4); keys, steps = P[name + '_keys'].astype(float), P[name + '_steps']; keys, steps = patches.lift(S, keys, steps) if name == 'film' else poses.quiet(keys, steps, T, int(nu) + 2) if name == 'main' else (keys, steps); nets = np.cumsum(keys * np.asarray(steps)[:, None, None], 0); r = np.concatenate([Region(o, (), 60.0).uv for o in np.split(P[name + '_outline'], np.cumsum(P[name + '_parts'])[:-1])]); q = np.round(r[np.linspace(0, len(r) - 1, 9).astype(int)], 3); A = poses.rows(q, np.round(low, 6), step, int(nu), int(nv)); times = [round(float(T[-1] * x), 3) for x in (0.03, 0.21, 0.47, 0.66, 0.9, 1)]
        out[name] = dict(uv=q.tolist(), times=times, places=[np.round(A @ poses.shape(nets, T, t), 3).tolist() for t in times])
    return out


if __name__ == '__main__':
    with open(os.path.join(HERE, 'source', 'poses-check.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(make(), f, separators=(',', ':')); f.write('\n')

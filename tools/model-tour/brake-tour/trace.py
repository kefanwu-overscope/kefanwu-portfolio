"""Thins the owner's own endurance-model run to the small file the brake rotor's tour draws from (2026-12-23).

    python -I -X utf8 tools/model-tour/brake-tour/trace.py <trace.csv> <lap.csv> <out folder>

trace.csv: time s, then the front rotor's, pads', hub's and caliper's temperature in deg C, every model step of 22 laps.
lap.csv:   one lap: the step's length s, speed m/s, braking power W, brake on (0/1), track segment.
Neither is in this repository (the run and its script are the owner's); what the numbers are: provenance.json beside the file this writes.

A line through few points stands for each column: every one of its own peaks and troughs is a point, and nowhere, at none of the run's
samples, is the line further from the column than LIMIT. The file is read back and measured before anything is said about it.
"""
import json, os, sys
import numpy as np

LIMIT = dict(rotor=0.3, speed=0.06)  # deg C; m/s
trace, lap = (np.loadtxt(name, delimiter=',') for name in sys.argv[1:3])
out = sys.argv[3]
LAPS = 22
t, lap_s = trace[:, 0], lap[:, 0].sum()
assert abs(t[-1] - LAPS * lap_s) < 1e-3 and len(trace) == LAPS * len(lap) + 1


def thin(x, y, limit):
    """The points kept: both ends, every turn of the column, and between two of them as many as the limit needs."""
    step = np.sign(np.diff(y)); moving = np.flatnonzero(step)
    turns = moving[1:][step[moving[1:]] != step[moving[:-1]]]
    keep = sorted({0, len(x) - 1, *turns.tolist()})
    stack, kept = list(zip(keep, keep[1:])), set(keep)
    while stack:
        a, b = stack.pop()
        if b - a < 2: continue
        line = y[a] + (y[b] - y[a]) * (x[a:b + 1] - x[a]) / (x[b] - x[a]); off = np.abs(y[a:b + 1] - line); k = int(off.argmax())
        if off[k] > limit: kept.add(a + k); stack += [(a, a + k), (a + k, b)]
    return np.array(sorted(kept))


def packed(x, y, limit, fine):
    """ms since the point before, and the value in tenths (speed: hundredths) since the point before."""
    k = thin(x, y, limit * 0.55); ms = np.rint(x[k] * 1000).astype(int); value = np.rint(y[k] * fine).astype(int)
    back = np.interp(x, ms / 1000, value / fine); worst = float(np.abs(back - y).max())
    assert worst <= limit + 1e-9, worst
    return np.column_stack([np.diff(ms, prepend=0), np.diff(value, prepend=0)]).ravel().tolist(), len(k), worst, back


columns, report, thinned = {}, {}, {}
for i, name in enumerate(('rotor',), 1):  # (the other columns are not drawn, so they are not written)
    columns[name], points, worst, thinned[name] = packed(t, trace[:, i], LIMIT[name], 10); report[name] = dict(points=points, furthestFromTheRun_C=round(worst, 2))
at = np.concatenate([[0], np.cumsum(lap[:, 0])]); speed = np.append(lap[:, 1], lap[0, 1])
columns['speed'], points, worst, _ = packed(at, speed, LIMIT['speed'], 100); report['speed'] = dict(points=points, furthestFromTheRun_m_s=round(worst, 3))
on = np.flatnonzero(np.diff(np.concatenate([[0], (lap[:, 3] > 0).astype(int), [0]]))).reshape(-1, 2)
brakes = [[round(float(at[a]), 3), round(float(at[b]), 3), round(float((lap[a:b, 2] * lap[a:b, 0]).sum() / 1000), 1)] for a, b in on]

# The page's own numbers, once from the run and once from the thinned line (at the run's own times).
def numbers(rotor):
    width, late = np.diff(t), t[1:] > 3 * lap_s; inside = (rotor[1:] >= 350) & (rotor[1:] <= 450); last = t >= (LAPS - 1) * lap_s - 1e-6
    return dict(shareInBandAfterLap3=round(float(100 * width[late & inside].sum() / width[late].sum()), 2), lastLap_C=[round(float(rotor[last].min()), 1), round(float(rotor[last].max()), 1)])
report['checked'] = dict(run=numbers(trace[:, 1]), file=numbers(thinned['rotor']))

row = lambda name: f"export const {name.upper()} = [{','.join(map(str, columns[name]))}];"
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, 'trace.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// The front rotor over 22 simulated laps, thinned from the owner\'s own endurance model run: provenance.json beside this file;\n'
            '// written by tools/model-tour/brake-tour/trace.py. Pairs: ms since the pair before, change since the pair before (temperatures in\n'
            '// 0.1 deg C, speed in 0.01 m/s, one lap). BRAKING: [from s, to s, kJ] in the lap.\n'
            f'export const LAP = {round(float(lap_s), 3)}, LAPS = {LAPS};\nexport const BRAKING = {json.dumps(brakes, separators=(",", ":"))};\n' + '\n'.join(row(name) for name in ('speed', 'rotor')) + '\n')
print(json.dumps(report, indent=1)); print(brakes); print(os.path.getsize(os.path.join(out, 'trace.js')), 'bytes')

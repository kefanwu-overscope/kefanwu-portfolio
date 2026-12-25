"""The local patches in a built package pair: each lies between its two plies (as laid, as the finished shell opens, on either of the two sheets), and
the shell and the laminate are thicker by what lies there.   check_patches.py [folder] [--control]     (a few seconds; check.py runs it too)

--control: the same with things put wrong on purpose; every one of them must be heard of."""
import glob, gzip, json, os, re, sys
import numpy as np
from scipy.spatial import cKDTree
import patches
from surface import PLIES, RELEASE, WALL

STEP = WALL / PLIES; OUT = -np.asarray(RELEASE); PLANE = np.stack([[1, 0, 0], np.cross(OUT, [1, 0, 0])])


def outside(sheet, points):
    """How far points lie outside a sheet along the way out of the mould (every ply is the same sheet moved that way); nan beside it."""
    q, t = sheet['p'] @ PLANE.T, sheet['f']; h = sheet['p'] @ OUT; tree = cKDTree(q[t].mean(1)); x, y = points @ PLANE.T, points @ OUT; k = tree.query(x, 24)[1]; a, b, c = [q[t[k, i]] for i in range(3)]; v = x[:, None] - a; b, c = b - a, c - a
    d = b[..., 0] * c[..., 1] - b[..., 1] * c[..., 0]; d = np.where(np.abs(d) < 1e-9, np.nan, d); r, s = (v[..., 0] * c[..., 1] - v[..., 1] * c[..., 0]) / d, (b[..., 0] * v[..., 1] - b[..., 1] * v[..., 0]) / d; on = np.nan_to_num(np.minimum(np.minimum(r, s), 1 - r - s), nan=-9); i = on.argmax(1); j = np.arange(len(x)); r, s, f = r[j, i], s[j, i], t[k[j, i]]
    return np.where(on[j, i] > -1e-3, y - (h[f[:, 0]] * (1 - r - s) + h[f[:, 1]] * r + h[f[:, 2]] * s), np.nan)


def spots(part): return np.r_[part['p'], part['p'][part['f']].mean(1), *[0.5 * (part['p'][part['f'][:, i]] + part['p'][part['f'][:, i - 1]]) for i in range(3)]] + part['at']


def patched(seat, S, M, motion, wrong=None):
    """-> the number of problems. seat: the manifest; S, M: the parts of both packages (check.load); motion: the seat's track file."""
    bad = 0; wrong = wrong or {}; along = lambda part: float(part['at'] @ OUT)
    def say(ok, text): nonlocal bad; bad += not ok; print(('ok   ' if ok else 'FAIL ') + text)
    unit = np.linalg.norm(S['Layer 02 of 20']['node']['transform']['position']) / STEP; track = lambda n: np.frombuffer(motion, '<f4', 121 * 3, n['tracks']['position']['byteOffset']).reshape(121, 3) / unit
    for label, parts, sheet, name in (('opened', S, 'Layer 01 of 20', 'Patch %02d of 10'), ('laid', M, 'Laid layer 01 of 20', 'Laid patch %02d of 10')):
        least, most, order, crossed = 9, 0, [], 0
        for j, (after, *_) in enumerate(patches.PIECES):
            piece = parts[name % (j + 1)]; under, over = parts[sheet.replace('01', '%02d' % after)], parts[sheet.replace('01', '%02d' % (after + 1))]; h = outside(parts[sheet], spots(piece) + OUT * wrong.get('out', 0)); order.append(piece['node'].get('after') == after); a, b = h - along(under), along(over) - h; least = min(least, float(np.nanmin(np.r_[a, b]))) if np.isfinite(h).all() else -9; most = max(most, float(np.nanmax(np.r_[a, b])))
            if label == 'opened':          # (every sample of the shell's own movement: the piece stays between, and all three on one line)
                x, u, o = track(piece['node']), track(under['node']), track(over['node']); o = o + OUT * wrong.get('track', 0); half = 0.5 * STEP; crossed += int((((x - u) @ OUT + half <= 0) | ((o - x) @ OUT - half <= 0) | (np.abs((x - u) @ PLANE.T).max(1) > 1e-3)).sum())
        say(all(order) and least > 0.06 and most < 0.19, 'the ten pieces, %s: each between its two plies, %.2f to %.2f mm from them along the way out (half of %.2f)' % (label, least, most, STEP))
        if label == 'opened': say(crossed == 0, 'opening and closing: %d of %d samples with a piece outside its two plies' % (crossed, 121 * len(order)))
    # thickness: the two skins have the same flat place at the same corner
    for name, parts in (('the shell', [S['Shell, lower part'], S['Shell, upper part']]), ('the laminate', [M['Laminate, untrimmed']])):
        worst, top, n = 0, 0, 0
        for p in parts:
            g = p['node']['geometry']['groups'][0]; f = p['f'][g['start'] // 3:(g['start'] + g['count']) // 3]; k = np.unique(f); q, x = p['uv'][k], p['p'][k]; z = (q > patches.ZONE.min(0)).all(1) & (q < patches.ZONE.max(0)).all(1); q, x, nrm = q[z], x[z], p['n'][k][z]; d, i = cKDTree(q).query(q, 6); far = np.where(d < 0.05, np.linalg.norm(x[:, None] - x[i], axis=2), 0).max(1); pair = far > 1; t = far[pair]; want = WALL + patches.extra(q[pair]) + wrong.get('thick', 0); worst = max(worst, float(np.abs(t - want).max())); top = max(top, float(t.max())); n += int(pair.sum())
        say(n > 500 and worst < 0.1, '%s: %.2f mm at its thickest over the patches, within %.2f mm of 5 mm and a ply for each piece (%d corners)' % (name, top, worst, n))
    return bad


def table():
    """The tour's table of the pieces (a page's module) against PIECES here. -> the number of problems."""
    text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'project-model-tour-carbon-patches-20261224.js'), encoding='utf8').read(); rows = re.findall(r'^  \{ after: .*? \},?$', text, re.M); from parts import S; ok = len(rows) == len(patches.PIECES)
    for k, row in enumerate(rows[:len(patches.PIECES)]):
        got = json.loads(re.sub(r'(\w+):', r'"\1":', row.strip().rstrip(','))); after, middle, turn, line, _ = patches.PIECES[k]; at = S.off(np.array([middle], float), STEP)[0][0]; T = patches._turn(turn); along = [np.subtract(*S.at(np.array([middle + T[:, i] * 3, middle - T[:, i] * 3]))) for i in (0, 1)]
        ok &= got['after'] == after and got['turn'] == turn and np.allclose(got['middle'], middle) and np.allclose(got['outline'], np.array(line, float), atol=0.06) and np.allclose(got['place'], at, atol=0.06) and all(np.allclose(got[n], v / np.linalg.norm(v), atol=0.002) for n, v in zip(('across', 'along'), along)) and abs(np.linalg.norm(got['out']) - 1) < 0.002 and np.dot(got['out'], -S.normal(np.array([middle], float))[0]) > 0.97
    print(('ok   ' if ok else 'FAIL ') + 'the tour\'s own table: %d pieces, as they are built here' % len(rows)); return int(not ok)


if __name__ == '__main__':
    import check
    folder = next((a for a in sys.argv[1:] if not a.startswith('--')), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'studio-motion', 'carbon-seat-20261223'))
    seat, S, _ = check.load(glob.glob(os.path.join(folder, 'manifest.*.json'))[0]); _, M, _ = check.load(glob.glob(os.path.join(folder, 'making.*.json'))[0]); motion = gzip.decompress(open(os.path.join(folder, seat['buffers']['motion']['url']), 'rb').read())
    if '--control' in sys.argv:
        deaf = 0
        for what, wrong in (('every piece 0.2 mm too far out', dict(out=0.2)), ('the next ply a millimetre too near while it opens', dict(track=-1.0)), ('a shell without the extra', dict(thick=0.5))): print('--', what); deaf += patched(seat, S, M, motion, wrong) == 0
        print('%d of 3 went unheard' % deaf); sys.exit(deaf)
    sys.exit(patched(seat, S, M, motion) + table() > 0)

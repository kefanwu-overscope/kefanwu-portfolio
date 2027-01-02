"""Do the two pictures show the same geometry? compare.py <key> <set> <label> <ids folder>: three's part picture against Cycles' one.
For every pixel of an outline (the whole model's, then between any two parts) the distance to the nearest outline pixel of the other."""
import sys, json, numpy as np
def near(mask, at, reach=12):   # distance from each pixel of `at` to the nearest one of `mask`, up to `reach`
    y, x = np.nonzero(at); big = np.pad(mask, reach); d = np.full(len(y), float(reach)); steps = sorted((i * i + j * j, i, j) for i in range(-reach, reach + 1) for j in range(-reach, reach + 1) if i * i + j * j <= reach * reach)
    left = np.arange(len(y))
    for q, i, j in steps:
        hit = big[y[left] + i + reach, x[left] + j + reach]; d[left[hit]] = q ** .5; left = left[~hit]
        if not len(left): break
    return d
key, set_, label, folder = sys.argv[1:5]; t = json.load(open(f'pkg/{key}/{set_}/model.json', encoding='utf8')); f = next(x for x in t['frames'] if x['label'] == label); w, h = f['size']['width'], f['size']['height']
p = np.fromfile(f'pkg/{key}/{set_}/{label}.parts.bin', np.uint8).reshape(h, w, 4)[::-1].astype(int); a = p[..., 0] + 256 * p[..., 1]; b = np.load(f'{folder}/{label}.ids.npy')
edge = lambda x: np.pad(x[1:] != x[:-1], ((0, 1), (0, 0))) | np.pad(x[:, 1:] != x[:, :-1], ((0, 0), (0, 1)))
for name, x, y in (('outline of the whole', a > 0, b > 0), ('outlines of all parts', a, b)):
    ex, ey = edge(x), edge(y); d = np.r_[near(ey, ex), near(ex, ey)]; print(f'{name}: {ex.sum()} and {ey.sum()} pixels, apart mean {d.mean():.3f}, 99 % {np.percentile(d, 99):.2f}, 99.9 % {np.percentile(d, 99.9):.2f}, most {d.max():.2f} px; pixels that differ {(x != y).sum()} of {(x > 0).sum()}; over 1.5 px: {(d > 1.5).sum()}')
odd = a != b; print('differing pixels more than 1.5 px from any outline:', int((near(edge(a), odd, 3) > 1.5).sum()))

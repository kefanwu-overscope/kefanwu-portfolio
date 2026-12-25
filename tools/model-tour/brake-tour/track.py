"""The Michigan 2024 endurance course as our own line, and where on it each segment of the simulated lap lies.

  python tools/model-tour/brake-tour/track.py <the course map, a picture> [a check picture]

The map is the one the owner's brake temperature report shows beside its segments (Figure 3, "2024 FSAE Michigan Electric Endurance track
layout"). The picture itself is not in this repository and is not published: the centre of its solid red line is followed between hand-set
places and smoothed, its 30 ft grid gives the scale. Writes assets/model-tour/brake-track-20261227/ (track.js, provenance.json).
"""
import hashlib, heapq, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[3] / 'assets/model-tour/brake-track-20261227'
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
if im.shape[:2] != (237, 2048): sys.exit('not the picture the places below were set on')
r, g, b = im[..., 0], im[..., 1], im[..., 2]
red = np.clip((r - np.maximum(g, b)) / 200, 0, 1) * (r > 150)

# Places on the solid line in the direction of the map's arrow, from the timing line (px). The dashed lines are the map's passing lanes: left out.
WAY = [(449, 118), (515, 178), (580, 145), (651, 170), (740, 145), (850, 145), (935, 148), (1028, 177), (1150, 113), (1270, 165), (1320, 159), (1355, 168), (1387, 160), (1425, 170), (1500, 128), (1600, 121), (1720, 121), (1768, 126),
       (1800, 172), (1870, 173), (1891, 157), (1859, 115), (1858, 82), (1728, 47), (1632, 79), (1570, 57), (1400, 71), (1290, 69), (1230, 68), (1205, 58), (1178, 65), (1150, 55), (1120, 61), (1020, 54), (985, 90), (930, 92), (885, 60),
       (780, 68), (757, 76), (727, 68), (698, 76), (660, 56), (600, 80), (550, 51), (508, 79), (466, 60), (449, 118)]
# The owner's segments (brake_pad_sim.m): kind, length in the model (m), name; and where each ends on the traced line (m from the timing line),
# set at the bends of the same order and the same hand as the names.
SEGMENTS = [('S', 50, 'Start to first kink', 28), ('C', 15, 'Kink L', 50), ('C', 15, 'Kink R', 76), ('S', 125, 'Long Bottom Straight 1', 211), ('C', 20, 'Sweeper R', 228), ('C', 50, 'Sweeper L', 263), ('S', 80, 'Bottom Straight 2', 351),
            ('C', 20, 'Chicane R', 371), ('C', 20, 'Chicane L', 386), ('S', 160, 'Long Bottom Straight 3', 540), ('C', 45, 'Right Hairpin', 613), ('S', 70, 'Top Straight 1', 672), ('C', 30, 'Top Sweeper L', 705), ('C', 30, 'Top Sweeper R', 731),
            ('S', 130, 'Long Top Straight 2', 880), ('C', 20, 'Tight Kink L', 893.5), ('C', 20, 'Tight Kink R', 905), ('S', 100, 'Top Straight 3', 957), ('C', 15, 'Chicago Box In', 984), ('C', 15, 'Chicago Box Out', 1018),
            ('S', 70, 'Top Straight 4', 1101), ('C', 20, 'Wiggle L', 1121), ('C', 20, 'Wiggle R', 1142), ('S', 50, 'Approach Final', 1183), ('C', 45, 'Left Hairpin', 1207), ('S', 25, 'To Timing Finish', None)]


def follow():
    k, soft = np.array([1, 4, 6, 4, 1]) / 16, red.copy()
    for axis in (0, 1): soft = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), axis, soft)
    cost = 0.02 + (1 - np.clip(soft, 0, 1)) ** 3 * 40
    def way(a, z):
        x0, x1, best, back, queue = min(a[0], z[0]) - 30, max(a[0], z[0]) + 30, {a: 0}, {}, [(0, a)]
        while queue:
            d, at = heapq.heappop(queue)
            if at == z: break
            if d > best[at]: continue
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (at[0] + dx, at[1] + dy)
                    if (dx or dy) and x0 <= n[0] < x1 and 0 <= n[1] < cost.shape[0]:
                        e = d + cost[n[1], n[0]] * (dx * dx + dy * dy) ** 0.5
                        if e < best.get(n, 1e9): best[n] = e; back[n] = at; heapq.heappush(queue, (e, n))
        out = [z]
        while out[-1] != a: out.append(back[out[-1]])
        return out[::-1]
    return np.array([p for a, z in zip(WAY, WAY[1:]) for p in way(a, z)[:-1]], float)


def smooth(p, wide):
    w = int(wide * 4); k = np.exp(-0.5 * (np.arange(-w, w + 1) / wide) ** 2); k /= k.sum()
    return np.stack([np.convolve(np.r_[p[-w:, i], p[:, i], p[:w, i]], k, 'valid') for i in (0, 1)], 1)


def even(p, step=1):
    q = np.r_[p, p[:1]]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, s[-1], int(round(s[-1] / step)), endpoint=False)
    return np.stack([np.interp(t, s, q[:, i]) for i in (0, 1)], 1)


def shade(x, y):
    i, j = x.astype(int), y.astype(int); u, v = x - i, y - j
    return red[j, i] * (1 - u) * (1 - v) + red[j, i + 1] * u * (1 - v) + red[j + 1, i] * (1 - u) * v + red[j + 1, i + 1] * u * v


line = even(smooth(follow(), 2.5))
for _ in range(3):  # to the middle of the red, across the line
    t = np.roll(line, -3, 0) - np.roll(line, 3, 0); t /= np.hypot(*t.T)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1); o = np.arange(-5, 5.01, 0.5)
    w = np.stack([shade(line[:, 0] + n[:, 0] * k, line[:, 1] + n[:, 1] * k) for k in o], 1); c = (w * o).sum(1) / np.maximum(w.sum(1), 1e-3)
    line = even(smooth(line + n * np.clip(c, -2, 2)[:, None], 3))
line = np.roll(line, -int(np.argmin(np.hypot(line[:, 0] - 449, line[:, 1] - 115))), 0)
off = 1 - shade(line[:, 0], line[:, 1])

row = im[205:212, 520:1980].mean((0, 2)); spectrum = np.abs(np.fft.rfft(row - row.mean(), 1 << 18)); f = np.arange(len(spectrum)) / (1 << 18); m = (f > 1 / 28) & (f < 1 / 20)
pitch = 1 / f[m][np.argmax(spectrum[m])]; scale = 9.144 / pitch  # m a pixel: the grid is 30 ft
metres = (line - line.min(0)) * scale


def thin(p, near):  # Ramer-Douglas-Peucker
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, z = todo.pop(); d = p[z] - p[a]; q = p[a:z + 1] - p[a]; long = np.hypot(*d)
        e = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / long if long > 1e-9 else np.hypot(*q.T); i = int(np.argmax(e))
        if e[i] > near: keep.add(a + i); todo += [(a, a + i), (a + i, z)]
    return p[sorted(keep)]


closed = np.round(thin(np.r_[metres, metres[:1]], 0.12), 1); steps = np.hypot(*np.diff(closed, axis=0).T); long = float(steps.sum())
ends = [e if e is not None else round(long, 1) for *_, e in SEGMENTS]
parts = [round(b - a, 1) for a, b in zip([0, *ends], ends)]
pairs = np.diff(np.round(closed * 10).astype(int), axis=0, prepend=np.zeros((1, 2), int)).ravel().tolist()
OUT.mkdir(parents=True, exist_ok=True)
(OUT / 'track.js').write_text(f"""// The Michigan 2024 endurance course, drawn anew along the published map's line, and the 26 segments of the simulated lap on it:
// provenance.json beside this file; written by tools/model-tour/brake-tour/track.py.
// LINE: a closed line from the timing line on, in 0.1 m, x and y (down) since the point before. SEGMENTS: [corner?, m in the model, m along LINE].
export const LINE = {json.dumps(pairs, separators=(',', ':'))};
export const SEGMENTS = {json.dumps([[int(k == 'C'), m, p] for (k, m, *_), p in zip(SEGMENTS, parts)], separators=(',', ':'))};
""", encoding='utf-8', newline='\n')

total, at, apart, table = sum(m for _, m, *_ in SEGMENTS), 0, [], []
for (kind, m, name, _), part, end in zip(SEGMENTS, parts, ends):
    at += m; apart.append(at / total * long - end); table.append({'segment': name, 'kind': 'corner' if kind == 'C' else 'straight', 'model_m': m, 'map_m': part, 'endsInModel_m': at, 'endsOnMap_m': end})
apart = np.abs(apart[:-1])
(OUT / 'provenance.json').write_text(json.dumps({
    'schema': 'model-tour-track-provenance-v1', 'date': '2026-12-25',
    'asset': {'file': 'track.js', 'bytes': (OUT / 'track.js').stat().st_size, 'sha256': hashlib.sha256((OUT / 'track.js').read_bytes()).hexdigest(), 'builder': 'tools/model-tour/brake-tour/track.py'},
    'line': {
        'source': "the competition's course map \"Endurance 2024\" (30 ft grid; its note: \"Course Features Subject to Change\"), as shown in the owner's own brake temperature report, Figure 3, \"2024 FSAE Michigan Electric Endurance track layout\"",
        'notPublished': 'the map picture and the report are not in this repository',
        'method': "our own line along the middle of the map's solid line, from its timing line in the direction of its arrow; the dashed passing lanes, cones, flags and the driver-change area are left out",
        'gridPitch_px': round(pitch, 2), 'metresPerPixel': round(scale, 4), 'length_m': round(long, 1), 'lineOffTheRed_shareOfPoints': round(float((off > 0.5).mean()), 4)},
    'segments': {
        'source': "the owner's endurance thermal model (MATLAB): 26 segments, 10 straights and 16 corners, which the report describes as its simplification of this same map",
        'match': "by order, by the hand of each bend (L and R in the names, all of them agree) and by length; the hairpins are named for the map's right and left ends. The map has more bends than the model: bends without a segment of their own lie inside the model's straights",
        'lengths_m': {'model': total, 'line': round(long, 1), 'difference_percent': round(100 * (long / total - 1), 1)},
        'segmentEndsApartAfterEvenScaling_m': {'median': round(float(np.median(apart)), 1), 'most': round(float(apart.max()), 1)},
        'table': table}}, indent=1, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
print('m', round(long, 1), 'points', len(closed), 'bytes', (OUT / 'track.js').stat().st_size, 'apart', np.median(apart).round(1), apart.max().round(1), 'off', (off > 0.5).sum())
for one in table: print(f"{one['segment']:24}{one['model_m']:5}{one['map_m']:7}")
if len(sys.argv) > 2:
    along = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))] * scale; big = Image.fromarray(im.astype('uint8')).crop((430, 30, 1910, 190)).resize((2960, 320)); pen = ImageDraw.Draw(big); to = lambda p: ((p[0] - 430) * 2, (p[1] - 30) * 2)
    a = 0
    for (kind, *_), e in zip(SEGMENTS, ends): pen.line([to(p) for p in line[(along >= a - 0.4) & (along <= e + 0.4)]], fill=(0, 0, 255) if kind == 'S' else (0, 140, 0), width=4); a = e
    sheet = Image.new('RGB', (1480, 650), 'white'); sheet.paste(big.crop((0, 0, 1480, 320)), (0, 0)); sheet.paste(big.crop((1480, 0, 2960, 320)), (0, 330)); sheet.save(sys.argv[2])

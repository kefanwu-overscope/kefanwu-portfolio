"""python -X utf8 scan-pack.py <folder of scan-bake.py's raw files> <checkout>      (needs numpy and Pillow)
Makes what the website loads for POINT CLOUD NINE out of what Blender made: assets/play/20270119/scanner/* (names carry the first 16 signs of their SHA-256)
and play/20270119/scan-hall.js, the list of it that the rules, the scene and the tests read.

The depth file: for the hall and then for each piece, rows from the top, one 12-bit number a point: 4095 * ln(metres / near) / ln(far / near).
Kept as the difference from what the three neighbours let one expect (the median predictor of lossless JPEG), low bytes first, then the high
halves, two of them in a byte; the whole gzipped."""
import sys, os, io, json, gzip, hashlib
import numpy as np
from PIL import Image, ImageFilter
RAW, SITE = sys.argv[1:3]; OUT = os.path.join(SITE, 'assets/play/20270119/scanner'); os.makedirs(OUT, exist_ok=True)
NEAR, FAR = 1.0, 24.0; CELL = .25; CARD = 200      # metres; degrees, the size of a cell of a thing's outline
Q = dict(hall=80, piece=84, round=70, card=88)
info = json.load(open(os.path.join(RAW, 'things.json'))); deep, px, yaw, pitch = info['deep'], info['px'], info['yaw'], info['pitch']; made = []


def write(name, ext, data):
    f = '%s.%s.%s' % (name, hashlib.sha256(data).hexdigest()[:16], ext); [os.remove(os.path.join(OUT, g)) for g in os.listdir(OUT) if g.startswith(name + '.') and g != f]
    open(os.path.join(OUT, f), 'wb').write(data); made.append((f, len(data))); return f
def webp(im, q, **k): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()


def code(far):
    v = np.clip(np.round(4095 * np.log(np.where(far > 0, far, FAR) / NEAR) / np.log(FAR / NEAR)), 0, 4095).astype(np.int32); p = np.pad(v, ((1, 0), (1, 0))); a, b, c = p[1:, :-1], p[:-1, 1:], p[:-1, :-1]; a[0, 0] = 0
    guess = np.where(c >= np.maximum(a, b), np.minimum(a, b), np.where(c <= np.minimum(a, b), np.maximum(a, b), a + b - c)); return ((v - guess) & 4095).ravel()


hall = np.load(os.path.join(RAW, 'hall.npy')); parts = [code(hall)]; at = hall.size; things = []; pieces = []
for t in info['things']:
    spots = []
    for s in t['spots']:
        z = np.load(os.path.join(RAW, s['name'] + '.npz')); a0, p0, a1, p1 = s['picture']; h, w = z['far'].shape; parts.append(code(z['far']))
        # its outline: cells of CELL degrees over its box, a bit each
        x0, y0, x1, y1 = s['box']; cw, ch = int(np.ceil((x1 - x0) / CELL)), int(np.ceil((y1 - y0) / CELL)); grid = np.zeros((ch, cw), int); full = np.zeros((ch, cw), int)
        jj, ii = np.mgrid[0:h, 0:w]; X = a0 + (ii + .5) / deep; Y = p1 - (jj + .5) / deep; i, j = ((X - x0) / CELL).astype(int), ((Y - y0) / CELL).astype(int); ok = (X >= x0) & (Y >= y0) & (i < cw) & (j < ch); np.add.at(full, (j[ok], i[ok]), 1); np.add.at(grid, (j[ok], i[ok]), z['what'][ok])
        bits = grid * 2 > np.maximum(full, 1); rows, cols = np.nonzero(bits.any(1))[0], np.nonzero(bits.any(0))[0]
        if not len(rows): print('NOT SEEN', s['name']); continue
        bits = bits[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]; ch, cw = bits.shape; x0, y0 = x0 + cols[0] * CELL, y0 + rows[0] * CELL
        spots.append(dict(box=[round(float(q), 2) for q in (x0, y0, x0 + cw * CELL, y0 + ch * CELL)], cells=[cw, ch], bits=np.packbits(bits.ravel(), bitorder='little').tobytes().hex(), count=int(bits.sum()), piece=[round((a0 - yaw[0]) * deep), round((pitch[1] - p1) * deep), w, h], at=at, distance=s['distance'],
                          file=write(s['name'], 'webp', webp(Image.open(os.path.join(RAW, s['name'] + '.png')).convert('RGB'), Q['piece'])))); at += h * w
    things.append(dict(id=t['id'], name=t['name'], spots=spots))
v = np.concatenate(parts); low = (v & 255).astype(np.uint8); high = (v >> 8).astype(np.uint8); high = np.pad(high, (0, len(high) % 2)); raw = low.tobytes() + (high[::2] | high[1::2] << 4).astype(np.uint8).tobytes()
files = dict(hall=write('hall', 'webp', webp(Image.open(os.path.join(RAW, 'hall.png')).convert('RGB'), Q['hall'])), depth=write('depth', 'bin.gz', gzip.compress(raw, 9, mtime=0)), round=write('round', 'webp', webp(Image.open(os.path.join(RAW, 'round.png')).convert('RGB'), Q['round'])))
cards = [os.path.join(RAW, 'card-%d.png' % i) for i in range(len(things))]
if all(map(os.path.exists, cards)):      # the nine pictures for the card, side by side
    c = Image.new('RGBA', (CARD * len(cards), CARD)); [c.paste(Image.open(f).resize((CARD, CARD), Image.LANCZOS), (CARD * i, 0)) for i, f in enumerate(cards)]; files['cards'] = write('cards', 'webp', webp(c, Q['card'], alpha_quality=90))
js = lambda q: json.dumps(q, separators=(', ', ': ')).replace('"', "'")
import re; js = lambda q: re.sub(r'"([a-z][a-zA-Z]*)": ', r'\1: ', json.dumps(q)).replace('"', "'")
open(os.path.join(SITE, 'play/20270119/scan-hall.js'), 'w', encoding='utf8', newline='\n').write('''// Made by tools/studio-play-20270119/scan-pack.py from the hall's Blender model (layout version %d). Do not edit: make it again.
// Angles in degrees as the eye in the scanner's booth sees them: yaw 0 looks down the hall to the doors, + to the right; pitch 0 is level, + up.
// The game's points are calculated from that model. The project's scanner has not measured this hall.
export const HALL = Object.freeze({ eye: %s, yaw: %s, pitch: %s, deep: %d, size: %s, near: %s, far: %s, folder: 'assets/play/20270119/scanner/', files: %s, home: %s });
// box: what a thing covers; cells, bits: its outline in cells of %s degrees, row by row from the lower left, eight to a byte, lowest bit first, count of them; piece: x, y, width, height of its
// piece of the depth picture, at: where that begins in the file; file: the piece of the lit picture; distance: metres. Spots go from easy to hard.
export const CELL = %s;
export const THINGS = Object.freeze([
%s
]);
''' % (info['layout'], js(info['eye']), js(yaw), js(pitch), deep, js([hall.shape[1], hall.shape[0]]), NEAR, FAR, js(files), js([[round(q, 2) for q in b] for b in info['home']]), CELL, CELL, ',\n'.join("  { id: '%s', name: '%s', spots: [\n%s ] }" % (t['id'], t['name'], ',\n'.join('    ' + js(s) for s in t['spots'])) for t in things)))
total = {k: sum(n for f, n in made if test(f)) for k, test in (('hall', lambda f: f.startswith('hall')), ('depth', lambda f: f.startswith('depth')), ('pieces', lambda f: f[0:4] != 'hall' and '-' in f.split('.')[0]), ('rest', lambda f: f.startswith(('round', 'cards'))))}; print(total, 'points in the depth', at); print('largest pieces', sorted(((n, f) for f, n in made if '-' in f.split('.')[0]), reverse=True)[:5])

"""Reads the two published figures of the scanner project back into numbers, for the tour's live scan and live calibration.

  python -I tools/model-tour/scanner-tour/figures.py [--check] [--beside <picture.png>]

In:  assets/scanner-live-6.webp  the smoothed reconstruction (right half): a surface seen from above, coloured by height
     assets/scanner-live-2.webp  percentage error against true distance, before and after calibration
Out: project-model-tour-scanner-scan-20261224.js

The surface. Its background is one flat colour, so the drawing has no shading and a colour stands for one height: every pixel
goes to the nearest place on the figure's own colour scale (viridis, 256 steps). The figure draws the 300 x 300 grid as 48 by 47
flat patches; each patch gives one number, the middle of the pixels in it that lie on the scale (edges between patches are
mixtures and do not). The figure's axes are square on the page although x runs over about 131 mm and y over about 158 mm: here
both are millimetres again. Its folded rim (the strip along the top edge, the curl at the lower right) is not part of the field;
the curl covers one corner patch, which takes the background's number. No height in millimetres is read: the figure prints none.

The marks. Each is the middle of a disc of its colour, on the axes' own scale. The figure draws an error before calibration at the
distance the sensor read, and an error after it at the true distance; x / (1 - error) puts each "before" mark at the true
distance of one "after" mark (the last one within 3 cm), which is where the tour draws the pair.

Numbers only: Pillow and numpy.
"""
import base64, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'project-model-tour-scanner-scan-20261224.js'
# viridis (matplotlib, CC0), every eighth of its 256 steps and the last; straight lines between them are within a level or two of it
SCALE = '440154470d6048186a482374472d7b4537814240863e49893b528b375b8d33638d2f6b8e2c728e297a8e26828e23898e21918c1f988b1fa08822a78528ae8032b67a3fbc734ec36b5ec96270cf5784d44b98d83eaddc30c2df23d8e219ece51bfde725'
STOPS = np.array([[int(SCALE[6 * i + 2 * c:6 * i + 2 * c + 2], 16) for c in range(3)] for i in range(33)], float)
VIRIDIS = np.stack([np.interp(np.arange(256), np.minimum(255, 8 * np.arange(33)), STOPS[:, c]) for c in range(3)], 1)
# where the patches lie (pixels: first edge, pitch, count) and what the axes' ticks give in millimetres
X, Y, WIDE, HIGH = (443.17, 7.28, 48), (96.72, 7.27, 47), 130.6, 157.8
GROUND = 228  # the background's step on the scale


def surface():
    image = np.asarray(Image.open(ROOT / 'assets/scanner-live-6.webp').convert('RGB')).astype(float)
    part = image[80:450, 430:800]
    away = ((part[:, :, None, :] - VIRIDIS) ** 2).sum(-1)
    step, miss = away.argmin(-1), np.sqrt(away.min(-1))
    grid = np.zeros((Y[2], X[2]), int)
    for r in range(Y[2]):
        for c in range(X[2]):
            x, y = int(X[0] + (c + .5) * X[1] - 430), int(Y[0] + (r + .5) * Y[1] - 80)
            k, e = step[y - 2:y + 3, x - 2:x + 3].ravel(), miss[y - 2:y + 3, x - 2:x + 3].ravel()
            clean = e < 14 if (e < 14).sum() >= 4 else e <= np.sort(e)[4]
            grid[r, c] = int(np.median(k[clean]))
    grid[-1, -1] = GROUND
    return image, grid


def marks():
    image = np.asarray(Image.open(ROOT / 'assets/scanner-live-2.webp').convert('RGB')).astype(int)
    r, g, b = image[..., 0], image[..., 1], image[..., 2]
    yy, xx = np.mgrid[-5:6, -5:6]
    disc = np.argwhere(yy ** 2 + xx ** 2 <= 26) - 5
    found = {}
    for name, mask in (('before', (b > 180) & (r < 110) & (g < 110)), ('after', (r > 180) & (b < 110) & (g < 110))):
        full = sum(np.roll(np.roll(mask, -dy, 0), -dx, 1).astype(float) for dy, dx in disc) / len(disc)
        full[:110, 420:] = 0  # the legend
        list_, left = [], full.copy()
        while left.max() > 0.6:
            y, x = np.unravel_index(left.argmax(), left.shape)
            w = full[y - 3:y + 4, x - 3:x + 4]; w = np.where(w > left.max() - .12, w, 0); dy, dx = np.mgrid[-3:4, -3:4]
            list_.append(((x + (dx * w).sum() / w.sum() - 73) / 570 * 180, (484 - y - (dy * w).sum() / w.sum()) / 450 * 50))
            left[max(0, y - 10):y + 11, max(0, x - 9):x + 10] = 0  # (a disc is 12 px across)
        found[name] = sorted(list_)
    if [len(v) for v in found.values()] != [14, 14]:
        raise SystemExit(f'not fourteen marks of each: { {k: [(round(x, 1), round(e, 1)) for x, e in v] for k, v in found.items()} }')
    pairs = []
    for (read, before), (true, after) in zip(found['before'], found['after']):
        true = 5 * round(true / 5)  # (the plot's true distances are whole fives; a mark half hidden by a stem reads up to 1 cm short)
        fits = read / (1 - before / 100)
        if abs(fits - true) > 3.4:
            raise SystemExit(f'a pair that does not share its distance: {read:.1f} cm at {before:.1f} % gives {fits:.1f}, not {true}')
        pairs.append((true, round(before, 1), max(0., round(after, 1))))
    return pairs


def write(grid, pairs):
    data = base64.b64encode(bytes(grid.astype(np.uint8).ravel())).decode()
    rows = ', '.join(f'[{d}, {b:g}, {a if a >= .15 else 0:g}]' for d, b, a in pairs)
    return f'''// Two published figures of the scanner project read back into numbers (seven-tours-20261223, the live scan and the live calibration of
// project-model-tour-scanner-live-20261224.js). Written by tools/model-tour/scanner-tour/figures.py; how they were read, and how well, is
// in tools/model-tour/scanner-tour/README.md. These are NOT the scanner's raw readings: they are what the page's pictures show.

// assets/scanner-live-6.webp, "Scan output": the smoothed reconstruction, as the figure draws it, patch by patch from its upper left corner.
// A number is a place on the figure's colour scale, 0 to 255 (dark: near; bright: far); the figure prints no height, so none is given.
// The field is as wide and as high as the figure's own axes say, in millimetres; x runs from the right edge to the left, as in the figure.
export const SURFACE = Object.freeze({{ columns: {X[2]}, rows: {Y[2]}, wide: {WIDE}, high: {HIGH}, ground: {GROUND}, levels:
  '{data}' }});
// The figure's colour scale (viridis), every eighth step and the last, as red, green, blue.
export const SCALE = '{SCALE}';

// assets/scanner-live-2.webp, "Calibration result": percentage error at each true distance (cm), before and after calibration.
export const ERRORS = Object.freeze([{rows}].map(Object.freeze));
'''


if __name__ == '__main__':
    image, grid = surface()
    text = write(grid, marks())
    if '--beside' in sys.argv:
        tall, w, h = 940, X[1] * X[2], Y[1] * Y[2]
        ours = Image.fromarray(VIRIDIS[grid].round().astype(np.uint8))
        published = Image.fromarray(image.astype(np.uint8)).crop((int(X[0]), int(Y[0]), int(X[0] + w), int(Y[0] + h)))
        square, true = (tall, tall), (round(tall * WIDE / HIGH), tall)
        sheet = Image.new('RGB', (2 * tall + true[0] + 80, tall), 'white')
        for left, picture in ((0, published.resize(square, Image.LANCZOS)), (tall + 40, ours.resize(square, Image.NEAREST)), (2 * tall + 80, ours.resize(true, Image.BILINEAR))):
            sheet.paste(picture, (left, 0))
        sheet.save(sys.argv[sys.argv.index('--beside') + 1])
    if '--check' in sys.argv:
        if OUT.read_text('utf8') != text:
            raise SystemExit('the module is not what the figures give')
        print('as read')
    else:
        OUT.write_text(text, 'utf8', newline='\n'); print(re.search(r'ERRORS.*', text).group(0))

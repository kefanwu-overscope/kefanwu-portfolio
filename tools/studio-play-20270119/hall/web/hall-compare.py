"""The web hall beside the approved picture, and the two in numbers.
  python hall-compare.py <web.png> <approved.jpg> <sheet.jpg>
Prints the mean colour of named places in both (0 to 255; for the pictures from the door, else of 4 x 3 fields), the mean difference, and the share of violet points (as hues.py counts them)."""
import sys, numpy as np
from PIL import Image
web, good = (Image.open(p).convert('RGB') for p in sys.argv[1:3]); wide = web.width > web.height; size = (1200, 750) if wide else (390, 844)
a, b = (np.asarray(im.resize(size, Image.LANCZOS)).astype(float) for im in (web, good))
PLACES = {'ceiling left': (.02, .02, .20, .10), 'ceiling middle': (.42, .01, .62, .09), 'ceiling right': (.80, .02, .98, .10), 'ceiling far': (.30, .27, .45, .33), 'sign panel': (.45, .235, .50, .25), 'wall green': (.25, .44, .37, .46), 'wall blue': (.94, .37, .99, .41), 'HOT LAP sign': (.35, .48, .385, .54), 'HOT LAP side': (.375, .70, .392, .78), 'HOT LAP deck': (.12, .85, .17, .92),
          'HOT LAP lip': (.12, .945, .34, .96), 'FULL THROTTLE base': (.58, .68, .63, .71), 'floor blue': (.42, .73, .44, .76), 'floor grey': (.42, .82, .44, .86), 'floor front': (.42, .93, .46, .98), 'floor right': (.62, .93, .66, .98), 'floor cyan': (.82, .84, .84, .88), 'bike cabinet': (.81, .70, .84, .77), 'screen lap': (.24, .60, .28, .64), 'jA/Cket stand': (.665, .855, .675, .875)} if wide else \
         {'ceiling': (.2, .02, .6, .08), 'beam': (.1, .11, .5, .13), 'sign panel': (.42, .32, .48, .335), 'wall blue': (.63, .46, .75, .47), 'HOT LAP sign': (.04, .475, .1, .5), 'FULL THROTTLE base': (.47, .59, .58, .605), 'floor middle': (.2, .67, .5, .68), 'floor blue': (.18, .655, .5, .662), 'floor front': (.1, .90, .3, .94), 'floor grey': (.25, .78, .6, .81), 'floor cyan': (.7, .73, .95, .77)}
if not ('B-wide' in sys.argv[2] or 'B-phone' in sys.argv[2]): PLACES = {f'row {i + 1} column {j + 1}': (j / 4, i / 3, (j + 1) / 4, (i + 1) / 3) for i in range(3) for j in range(4)}
def violet(x):
    r, g, b_ = x[..., 0], x[..., 1], x[..., 2]; high, low = x.max(-1), x.min(-1); d = np.maximum(high - low, 1e-6); h = np.where(high == b_, 240 + 60 * (r - g) / d, np.where(high == r, (60 * (g - b_) / d) % 360, 120 + 60 * (b_ - r) / d)); return float(((h > 250) & (h < 335) & (d / np.maximum(high, 1) > .25) & (high > 40)).mean() * 100)
for name, (x0, y0, x1, y1) in PLACES.items():
    cut = np.s_[int(y0 * size[1]):int(y1 * size[1]), int(x0 * size[0]):int(x1 * size[0])]; u, v = a[cut].mean((0, 1)), b[cut].mean((0, 1)); print(f'{name:20s} web {u.round().astype(int)}  approved {v.round().astype(int)}  {(u - v).round().astype(int)}')
print('mean difference %.1f   mean web %s approved %s   violet %% web %.2f approved %.2f' % (np.abs(a - b).mean(), a.mean((0, 1)).round(), b.mean((0, 1)).round(), violet(a), violet(b)))
sheet = Image.new('RGB', (size[0] * 2, size[1])) if not wide else Image.new('RGB', (size[0], size[1] * 2)); sheet.paste(Image.fromarray(a.astype('uint8')), (0, 0)); sheet.paste(Image.fromarray(b.astype('uint8')), (size[0], 0) if not wide else (0, size[1])); sheet.save(sys.argv[3], quality=90)

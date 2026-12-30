"""python hues.py <pictures ...>   how much of each picture is violet or magenta: hue 248 to 325 degrees, clearly coloured, not black"""
import sys, os, numpy as np; from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB').resize((600, 400), Image.LANCZOS).convert('HSV')).astype(float); h = a[..., 0] * 360 / 255; m = (h > 248) & (h < 325) & (a[..., 1] > 64) & (a[..., 2] > 60); r = (h >= 325) & (h < 350) & (a[..., 1] > 110) & (a[..., 2] > 60); print('%-28s violet %.2f %%  crimson %.2f %%' % (os.path.basename(f), 100 * m.mean(), 100 * r.mean()), 'rows', [int(v) for v in np.nonzero(m)[0][:1]], 'at', [tuple(int(k) for k in np.argwhere(m).mean(0)[::-1])] if m.any() else '')

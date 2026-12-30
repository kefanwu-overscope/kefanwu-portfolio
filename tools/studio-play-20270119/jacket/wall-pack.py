# wall.py's three pictures become one that runs on sideways without a seam:  python wall-pack.py <work folder> <out file.webp> [preview]
import sys, os
import numpy as np
from PIL import Image
work, out = sys.argv[1], sys.argv[2]; SPAN, LAP = 460.0, 60.0
got = [np.load(f'{work}/wall-{n}.npy')[::-1] for n in ('left', 'right', 'top')]; al = got[0][..., 3]; h, w = al.shape; lap = int(w * LAP / SPAN)
soft = lambda x, n: (lambda y: y)(x) if n == 0 else soft((x + np.roll(x, 1, 0) + np.roll(x, -1, 0) + np.roll(x, 1, 1) + np.roll(x, -1, 1)) / 5, n - 1); al2 = soft(al, 5 * w // 1200); al = np.where(al > 0.985, al, al2); got = [np.concatenate([np.where((g[..., 3:] > 0.985), g[..., :3], np.stack([soft(g[..., k], 5 * w // 1200) for k in range(3)], -1)), g[..., 3:]], -1) for g in got] # the thin parts come out of the sampling grainy
a = np.stack([g[..., :3].mean(-1) for g in got] + [al], -1) # light already times the cloud
t = np.linspace(0, 1, lap)[None, :, None]; t = t * t * (3 - 2 * t); body = a[:, lap:].copy(); body[:, -lap:] = a[:, -lap:] * (1 - t) + a[:, :lap] * t # the end runs into the beginning
al = np.clip(body[..., 3:], 0, 1); rgb = body[..., :3] / np.maximum(al, 1e-3); keep = al > 0.02; fill, wgt = rgb * keep, keep.astype(np.float32)
for _ in range(60): fill = fill + 0.25 * (np.roll(fill, 1, 0) + np.roll(fill, -1, 0) + np.roll(fill, 1, 1) + np.roll(fill, -1, 1)) * (wgt < 0.5); wgt = wgt + 0.25 * (np.roll(wgt, 1, 0) + np.roll(wgt, -1, 0) + np.roll(wgt, 1, 1) + np.roll(wgt, -1, 1)) * (wgt < 0.5)
rgb = np.where(keep, rgb, fill / np.maximum(wgt, 1e-3)); print('light', np.percentile(rgb[keep[..., 0]], [1, 50, 99], axis=0).round(2)); code = np.sqrt(np.clip(rgb / 1.6, 0, 1)); im = Image.fromarray((np.concatenate([code, al], -1) * 255 + 0.5).astype(np.uint8), 'RGBA'); W = 2048 if w > 1500 else im.width; im = im.resize((W, int(round(im.height * W / im.width))), Image.LANCZOS); im.save(out, quality=80, alpha_quality=80, method=6, exact=True); print(im.size, os.path.getsize(out))
if len(sys.argv) > 3: c = np.asarray(im).astype(np.float32) / 255; l = c[..., 0:1] ** 2 * 1.6 * np.array([1.0, 0.93, 0.82]) * 0.62 + c[..., 2:3] ** 2 * 1.6 * np.array([0.42, 0.55, 0.75]) * 0.5; v = l * c[..., 3:] + np.array([0.28, 0.45, 0.75]) * (1 - c[..., 3:]); Image.fromarray((np.clip(v, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(out.replace('.webp', '-look.png'))

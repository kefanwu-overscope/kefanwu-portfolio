"""python weld-hall-web.py <round.png> <picture.webp> [blur in degrees] [width]: the soft copy of weld-hall.py's picture for the web. It closes round its ends; toward the poles the blur is as wide as everywhere (it is drawn wider there)."""
import sys, numpy as np
from PIL import Image
a = sys.argv[1:]; blur = float(a[2]) if len(a) > 2 else .9; W = int(a[3]) if len(a) > 3 else 2048
im = np.asarray(Image.open(a[0]).convert('RGB'), np.float32) / 255; im = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4); h, w = im.shape[:2]; s = blur * w / 360
def line(n, s): k = np.arange(-n, n + 1); g = np.exp(-.5 * (k / s) ** 2); return g / g.sum()
g = line(int(3 * s) + 1, s); n = len(g) // 2; up = np.pad(im, ((n, n), (0, 0), (0, 0)), 'edge'); im = sum(g[i] * up[i:i + h] for i in range(len(g)))
F = np.fft.rfft(im, axis=1); f = np.arange(F.shape[1])      # along a row: a Gaussian whose width goes with the place's height
for y in range(h): c = max(.12, np.cos(np.pi * ((y + .5) / h - .5))); F[y] *= np.exp(-2 * (np.pi * f * (s / c) / w) ** 2)[:, None]
im = np.clip(np.fft.irfft(F, w, axis=1), 0, 1); im = np.where(im <= .0031308, im * 12.92, 1.055 * im ** (1 / 2.4) - .055); out = Image.fromarray((im * 255 + .5).astype(np.uint8)).resize((W, W // 2), Image.LANCZOS); out.save(a[1], quality=84, method=6)
import os; print(a[1], out.size, os.path.getsize(a[1]), 'bytes')

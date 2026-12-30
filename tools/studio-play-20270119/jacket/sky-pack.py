# Out of sky.py's pictures, the files the game loads: the haze of the distance is laid on, then <name>-front.webp and <name>-back.webp are written.
#   python sky-pack.py <work folder> <out folder> [preview]      stored: sqrt(light / PEAK), 8 bits. The game turns it back (jacket-sky.js).
import sys, os
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from clouds import SKIES
work, out = sys.argv[1], sys.argv[2]; preview = len(sys.argv) > 3; os.makedirs(out, exist_ok=True); PEAK = 4.0; LOW, HIGH = -4.0, 36.0
aces = lambda x: np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# The lava on the steep right side of the mountain lies over too few faces and comes out as a string of beads, which the rush at the edges of the game's picture pulls into slices: joined here.
def joined(rgb, el, az):
    where = ((az > 6.6) & (az < 25.5))[None, :] & ((el > 0.4) & (el < 13.2))[:, None]; hot = (rgb[..., 0] > 1.5) & (rgb[..., 0] > 2.6 * rgb[..., 1]) & where; im = Image.fromarray((hot * 255).astype(np.uint8))
    full = im.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(1.1)); m = np.asarray(full, np.float32)[..., None] / 255
    soft = lambda x: np.asarray(Image.fromarray((np.clip(x / 8, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(7)), np.float32) / 255 * 8; much = soft(hot * 8.0) / 8 + 1e-3; there = np.stack([soft(rgb[..., k] * hot) / much for k in range(3)], -1)
    return rgb * (1 - m) + (0.95 * there + 0.30 * rgb) * m
for name in ('desert', 'blizzard', 'volcano'):
    if not os.path.exists(f'{work}/{name}-haze.npy'): continue
    amount, near, far = np.load(f'{work}/{name}-haze.npy')
    for part in ('front', 'back'):
        if not os.path.exists(f'{work}/{name}-{part}.npy'): continue
        a = np.load(f'{work}/{name}-{part}.npy')[::-1]; rgb, z = a[..., :3].copy(), a[..., 3]; h, w = z.shape; el = HIGH - (np.arange(h) + 0.5) / h * (HIGH - LOW); sky = z > 5e4; az = ((np.arange(w) + 0.5) / w - 0.5) * (140.0 if part == 'front' else 220.0) + (0.0 if part == 'front' else 180.0)
        behind = SKIES[name](*np.meshgrid(az, np.maximum(el, -0.4))).astype(np.float32) if name in SKIES else None; over = a[..., 4:5] if behind is not None else None
        if name == 'volcano': soft = np.asarray(Image.fromarray((np.clip(over[..., 0], 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 640)), np.float32)[..., None] / 255; over = np.where(sky[..., None], soft, over) # (the edge of the smoke is not cleaned by Cycles)
        if name == 'volcano' and part == 'front': rgb = joined(rgb, el, az)
        if behind is not None: rgb = rgb + behind * (1 - over) # (the smoke is see-through, the land is not)
        row = int(np.argmin(np.abs(el - (9.0 if name != 'volcano' else 4.0)))); line = np.where(sky[row][:, None], rgb[row], np.nan); mean = np.nanmean(line, 0) if np.isfinite(line).any() else rgb[: h // 3].mean((0, 1)); line = np.where(np.isfinite(line), line, mean)
        k = w // 7 | 1; pad = np.concatenate([line[:1].repeat(k, 0), line, line[-1:].repeat(k, 0)]); cs = np.cumsum(np.concatenate([np.zeros((1, 3)), pad]), 0); air = (cs[k:] - cs[:-k])[k // 2 + 1:][:w] / k; air = air if len(air) == w else np.resize(air, (w, 3))
        t = np.where(sky, 0, amount * (1 - np.exp(-np.clip(z - 60, 0, None) / far * 2.0)))[..., None]; rgb = rgb * (1 - t) + air[None] * t
        low = smooth(1.0, -3.0, el)[:, None, None] # under the horizon the game's own ground stands before it
        code = np.sqrt(np.clip(rgb / PEAK, 0, 1)); rng = np.random.default_rng(1); code = code + (rng.random(code.shape) - 0.5) / 255
        Image.fromarray((np.clip(code, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{name}-{part}.webp', quality=90, method=6)
        if preview: v = aces(rgb * 1.05 / 0.6 * 0.6); Image.fromarray((np.where(v < 0.0031308, 12.92 * v, 1.055 * np.clip(v, 1e-6, None) ** (1 / 2.4) - 0.055) * 255).astype(np.uint8)).save(f'{out}/{name}-{part}-look.png')
        print(name, part, w, h, os.path.getsize(f'{out}/{name}-{part}.webp'), 'max', rgb.max().round(2))

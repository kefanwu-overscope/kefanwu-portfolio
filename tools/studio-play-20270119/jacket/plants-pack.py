# plants.py's eight pictures side by side:  python plants-pack.py <work folder> <out file.webp> [preview.png]      stored: sqrt(light / 2), alpha the plant
import sys, os
import numpy as np
from PIL import Image
work, out = sys.argv[1], sys.argv[2]; cells = []
for i in range(8):
    a = np.load(f'{work}/{i}.npy')[::-1]; a = a.reshape(512, 2, 256, 2, 4).mean((1, 3)); al = np.clip(a[..., 3:], 0, 1); rgb = a[..., :3] / np.maximum(al, 1e-3); keep = al > 0.05; fill, w = rgb * keep, keep.astype(np.float32)
    for _ in range(40): fill = fill + 0.25 * sum(np.roll(fill, s, x) for s, x in ((1, 0), (-1, 0), (1, 1), (-1, 1))) * (w < 0.5); w = w + 0.25 * sum(np.roll(w, s, x) for s, x in ((1, 0), (-1, 0), (1, 1), (-1, 1))) * (w < 0.5)
    rgb = np.where(keep, rgb, fill / np.maximum(w, 1e-3)); cells.append(np.concatenate([np.sqrt(np.clip(rgb / 2, 0, 1)), al], -1))
a = np.concatenate(cells, 1); a[:, ::256, 3] = 0; a[:, 255::256, 3] = 0; a[0, :, 3] = 0; Image.fromarray((a * 255 + 0.5).astype(np.uint8), 'RGBA').save(out, quality=84, alpha_quality=85, method=6, exact=True); print(a.shape, os.path.getsize(out))
if len(sys.argv) > 3: v = a[..., :3] ** 2 * 2; bg = np.array([0.35, 0.45, 0.6]); v = v * a[..., 3:] + bg * (1 - a[..., 3:]); Image.fromarray((np.clip(v / (1 + 0.25 * v), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(sys.argv[3])

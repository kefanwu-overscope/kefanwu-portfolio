# folds.npz -> folds.webp: four grey pictures in one (normal to the right and up; shade and nearness of the shirt). Plain python with numpy and Pillow.
#   python picture.py <work folder> <folds.webp> [quality]
import sys; import numpy as np; from PIL import Image
f = np.load(sys.argv[1] + '/folds.npz'); n, s = f['normal'], f['shade']; hole = n.sum(2) < .01; n = n.copy(); s = s.copy(); n[hole] = (.5, .5, 1); s[hole] = (.8, .2, 0)
A = np.vstack([np.hstack([n[..., 0], n[..., 1]]), np.hstack([s[..., 0], s[..., 1]])]); Image.fromarray(np.round(A.clip(0, 1) * 255).astype(np.uint8), 'L').convert('RGB').save(sys.argv[2], 'WEBP', quality=int(sys.argv[3]) if len(sys.argv) > 3 else 72, method=6); import os; print('folds.webp', os.path.getsize(sys.argv[2]), A.shape, 'empty', round(hole.mean(), 3))

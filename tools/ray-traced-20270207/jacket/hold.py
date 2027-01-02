"""hold.py <key>: frames/ on white -> tmp/held/. A pixel that differs from the one before by no more than 2 of 255 keeps the earlier value: what the eye cannot see, but what makes the WebP encoder
draw still parts anew in every frame (a faint shimmer). White page stays pure white. Nothing is ever more than 2 of 255 away from its own render."""
import sys, os, numpy as np
from PIL import Image
k = sys.argv[1]; os.makedirs(f'{k}/tmp/held', exist_ok=True); last = None
for i in range(150):
    a = np.asarray(Image.open(f'{k}/frames/f{i:04d}.png')).astype(np.float32); al = a[..., 3:] / 255; x = np.rint(a[..., :3] * al + 255 * (1 - al)).astype(np.int16)
    if last is not None: keep = (np.abs(x - last).max(-1) <= 2) & (x.min(-1) < 255); x[keep] = last[keep]
    last = x; Image.fromarray(x.astype(np.uint8)).save(f'{k}/tmp/held/f{i:04d}.png', compress_level=1)

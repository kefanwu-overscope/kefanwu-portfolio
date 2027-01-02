"""Does the steel lie on the drawing? The outline of the ray traced picture against the outline of the exact pass the lines were traced from, both poses, px of the photograph"""
import json, numpy as np
from PIL import Image
J = json.load(open('pkg/exact.json')); k = 1.2
for pose, f in (('apart', 'f000'), ('whole', 'f174')):
    W, H = J['sizes'][pose]; ids = np.fromfile(f'pkg/{pose}.f32', np.float32).reshape(H, W, 4)[..., 3] > 0.5; w, h = int(W / 3 * k), int(H / 3 * k)
    a = np.asarray(Image.fromarray((ids * 255).astype(np.uint8)).resize((w, h), 1)).astype(float) / 255; b = np.asarray(Image.open(f'tmp/f2/{f}.png').getchannel('A').resize((w, h), 1)).astype(float) / 255
    best = min((float(np.abs(np.roll(a, (dy, dx), (0, 1)) - b).sum()), dx, dy) for dx in range(-3, 4) for dy in range(-3, 4)); edge = (np.abs(np.diff(a, axis=0)) > 0.3).sum() + (np.abs(np.diff(a, axis=1)) > 0.3).sum()
    print(pose, 'best shift', np.array(best[1:]) / k, 'px; mean distance between the outlines', round(float(np.abs(a - b).sum()) / edge / k, 3), 'px of the photograph')

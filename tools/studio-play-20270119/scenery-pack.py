# Puts the pictures of scenery-clouds.cjs and scenery-plants.py into the few small files the racing games load.
# python scenery-pack.py <folder of the raw pictures> <clouds.f32> <asset folder> [clouds|leaves|tufts|turf|people]
import sys, json, os, numpy as np
from PIL import Image, ImageFilter
SRC, CLOUDS, OUT = sys.argv[1:4]; WHAT = sys.argv[4:] or ['clouds', 'leaves', 'tufts', 'turf', 'people']; os.makedirs(OUT, exist_ok=True)
to_s = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, .0031308, None) ** (1 / 2.4) - .055)
def raw(name): return np.asarray(Image.open(os.path.join(SRC, name)).convert('RGBA') if Image.open(os.path.join(SRC, name)).mode != 'RGBA' else Image.open(os.path.join(SRC, name)), np.float64) / 255
def raw16(name):
    im = Image.open(os.path.join(SRC, name)); a = np.asarray(im); return a.astype(np.float64) / (65535 if a.dtype == np.uint16 else 255)
def shrink(a, k): h, w = a.shape[:2]; return a.reshape(h // k, k, w // k, k, -1).mean((1, 3))
def spread(rgb, alpha, rounds=40): # colour runs on under the clear parts, so that no dark rim shows when the picture is drawn small
    c, w = rgb * alpha, alpha.copy()
    out, have = np.where(alpha > .02, rgb, 0), (alpha > .02).astype(float)
    acc, k = out * have, have
    for r in (1, 2, 4, 8, 16, 32):
        a = np.zeros_like(acc); b = np.zeros_like(k)
        for dx, dy in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r), (r, r), (-r, -r), (r, -r), (-r, r)): a += np.roll(acc, (dy, dx), (0, 1)); b += np.roll(k, (dy, dx), (0, 1))
        fill = a / np.maximum(b, 1e-6); acc = np.where(k > 0, acc, np.where(b > 0, fill, 0)); k = ((k > 0) | (b > 0)).astype(float)
    m = (rgb * alpha).sum((0, 1)) / alpha.sum(); return np.where(k > 0, acc, m)
def save(rgb, alpha, name, q, aq=80, srgb=True):
    x = to_s(np.clip(rgb, 0, 1)) if srgb else np.clip(rgb, 0, 1); x = np.rint(x * 255).astype(np.uint8); f = os.path.join(OUT, name)
    if alpha is None: Image.fromarray(x).save(f, quality=q, method=6)
    else: Image.fromarray(np.dstack([x, np.rint(np.clip(alpha, 0, 1) * 255).astype(np.uint8)])).save(f, quality=q, alpha_quality=aq, method=6, exact=True)
    print(name, x.shape, os.path.getsize(f))
if 'clouds' in WHAT:
    o = json.load(open(CLOUDS + '.json')); a = np.fromfile(CLOUDS, np.float32).reshape(o['h'], o['w'], 4)[::-1].astype(np.float64); al = np.clip(a[..., 3:], 0, 1); rgb = a[..., :3] / np.maximum(al, 1e-4); top = o.get('top', 2.4); save(spread(rgb / top, al), al[..., 0], 'clouds.webp', o.get('q', 74), 70)
if 'leaves' in WHAT: # four twigs, two by two: colour with the shade between the leaves; and the way every leaf faces
    c, n, goal = np.zeros((1024, 1024, 4)), np.zeros((1024, 1024, 3)) + (.5, .0, .5), None # (all four with the same mean colour, or a crown shows where one twig ends)
    for k, name in enumerate('abcd'):
        y, x = 512 * (k // 2), 512 * (k % 2); col, ao, nor = raw16(f'leaf-{name}-colour.png'), raw16(f'leaf-{name}-ao.png'), raw16(f'leaf-{name}-normal.png'); al = col[..., 3:]; f = lambda v: shrink(v * al, 2) / np.maximum(shrink(al, 2), 1e-4); A = shrink(al, 2); C = f(col[..., :3]) * (0.30 + 0.70 * f(ao[..., :3])); m = (C * A).sum((0, 1)) / A.sum(); goal = m if goal is None else goal; C = C * (.15 + .85 * goal / m); c[y:y + 512, x:x + 512] = np.dstack([spread(C, A) * 2.6, A]); n[y:y + 512, x:x + 512] = spread(f(nor[..., :3]), A)
    save(c[..., :3], c[..., 3], 'leaves.webp', 72, 60); save(n[..., [0, 2, 1]], None, 'leaves-facing.webp', 62, srgb=False)
if 'tufts' in WHAT:
    c = np.zeros((512, 1024, 4))
    for k, name in enumerate(('short', 'wild', 'daisy', 'poppy')):
        y, x = 256 * (k // 2), 512 * (k % 2); col, ao = raw16(f'tuft-{name}-colour.png'), raw16(f'tuft-{name}-ao.png'); al = col[..., 3:]; A = shrink(al, 2); f = lambda v: shrink(v * al, 2) / np.maximum(A, 1e-4); C = f(col[..., :3]) * (0.35 + 0.65 * f(ao[..., :3])); c[y:y + 256, x:x + 512] = np.dstack([spread(C, A), A])
    save(c[..., :3], c[..., 3], 'tufts.webp', 74, 60)
if 'turf' in WHAT: # only how it differs from its own mean (which becomes 0.2), so that the land can give it any green
    c, ao = raw16('turf-colour.png')[..., :3], raw16('turf-ao.png')[..., :3]; v = shrink(c * (0.25 + 0.75 * ao), 2); v = v / v.mean((0, 1)); v = 1 + (v - 1) * .8; save(np.clip(v * .2, 0, 1), None, 'turf.webp', 58)
if 'people' in WHAT and os.path.exists(os.path.join(SRC, 'people-colour.png')):
    col, ao = raw16('people-colour.png'), raw16('people-ao.png')[..., :3]; al = col[..., 3:]; A = shrink(al, 2); C = shrink(col[..., :3] * (.3 + .7 * ao) * al, 2) / np.maximum(A, 1e-4); save(spread(C, A), A[..., 0], 'people.webp', 80, 74); n = raw16('people-normal.png')[..., :3]; al4 = shrink(al, 4); N = shrink(n * al, 4) / np.maximum(al4, 1e-4); save(spread(N, al4)[..., [0, 2, 1]], None, 'people-facing.webp', 62, srgb=False)
print('together', sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)))

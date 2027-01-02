"""Everything the page loads, from the drawing, the frames and the photograph: python web.py <folder of frames> <out folder> [every n-th frame, desktop] [phone] [quality desktop] [phone]"""
import json, os, sys, random, gzip, glob, io
import numpy as np
from PIL import Image
src, dst = sys.argv[1:3]; ED, EM, QD, QM = [int(v) for v in (sys.argv[3:] + ['1', '2', '74', '64'][len(sys.argv) - 3:])]; FPS = 60; os.makedirs(dst, exist_ok=True)
E = json.load(open('pkg/exact.json')); box = E['box']; D = json.load(open('pkg/apart.strokes.json')); rng = random.Random(4); W, H = box[2] - box[0], box[3] - box[1]
files = sorted(glob.glob(f'{src}/f???.png')); size = {}
def page(f): im = Image.open(f).convert('RGBA'); w = Image.new('RGB', im.size, 'white'); w.paste(im, (0, 0), im); return w
def pack(im, q, **more): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **more); return b.getvalue()
# ---- the drawing: when each stroke is drawn. From the rack up to the wheel, several pens at a time; outlines first, the details after them
out = []
for s in D['strokes']:
    p = np.array(s['p']); mid = p.mean(0); up = np.clip((1180 - mid[1]) / 1180, 0, 1); L = s['l']
    if (p[0, 1] < p[-1, 1] and abs(p[0, 1] - p[-1, 1]) > abs(p[0, 0] - p[-1, 0])) or (p[0, 0] > p[-1, 0] and abs(p[0, 1] - p[-1, 1]) <= abs(p[0, 0] - p[-1, 0])): p = p[::-1]
    b = float(np.clip(0.16 + L / 900, 0.2, 0.62)) if s['w'] else float(np.clip(0.12 + L / 800, 0.14, 0.45)); a = (0.02 + 0.66 * up + rng.uniform(0, 0.16)) if s['w'] else (0.34 + 0.62 * up + rng.uniform(0, 0.24)); a = min(a, 1.5 - b)
    q = np.rint(p * 4).astype(int); d = np.vstack([q[:1], np.diff(q, axis=0)]); out.append([s['w'], round(a * 1000), round(b * 1000), *d.ravel().tolist()])
# ---- the centre lines: each shaft's own axis, from the photograph's camera
eye = json.load(open('../render/pkg/steering/photo.json')); V = np.linalg.inv(np.array(eye['matrix']).reshape(4, 4, order='F')); P = np.array(eye['projection']).reshape(4, 4, order='F')
def see(w): c = P @ V @ np.array([*w, 1.0]); return [round((c[0] / c[3] + 1) * 800, 1), round((1 - c[1] / c[3]) * 600, 1)]
axes = [see(a) + see(b) for a, b in json.load(open('tmp/axes.json'))]
# ---- the stress picture, cut out
S = Image.open('pkg/stress.png'); k = E['k']; x0, y0, x1, y1 = S.getbbox(); x0, y0, x1, y1 = [v // k * k for v in (x0 - k, y0 - k)] + [-(-v // k) * k for v in (x1 + k, y1 + k)]; cut = S.crop((x0, y0, x1, y1)); colours = pack(cut.resize((round(cut.width * 1.2 / k), round(cut.height * 1.2 / k)), 1), 86)
stress = dict(box=[box[0] + x0 // k, box[1] + y0 // k, box[0] + x1 // k, box[1] + y1 // k], fixed=[round(v, 1) for v in E['stress']['fixed']], loaded=[round(v, 1) for v in E['stress']['loaded']])
# ---- the steel: two stills of the whole stage, and only the part that moves for what lies between. The closed one keeps its clear ground, for the photograph comes up behind it
base = np.asarray(page(files[0])).astype(int); lo, hi, seen = [9e9, 9e9], [0, 0], 0
for f in files[::12] + files[-1:]:
    m = np.abs(np.asarray(page(f)).astype(int) - base).max(-1) > 22; m = m[:m.shape[0] // 8 * 8, :m.shape[1] // 8 * 8].reshape(m.shape[0] // 8, 8, -1, 8).sum((1, 3)) > 12; seen = seen + m
# (one or two blocks alone are the noise of a render, no movement)
q = np.pad(seen > 1, 1).astype(int); near = sum(q[1 + a:q.shape[0] - 1 + a, 1 + b:q.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)) - q[1:-1, 1:-1]; y, x = np.nonzero((seen > 1) & (near >= 2)); lo, hi = [x.min() * 8, y.min() * 8], [x.max() * 8 + 8, y.max() * 8 + 8]
fk = base.shape[1] / W; pad = 10; crop = [max(box[0], int(box[0] + lo[0] / fk - pad)), max(box[1], int(box[1] + lo[1] / fk - pad)), min(box[2], int(box[0] + hi[0] / fk + pad)), min(box[3], int(box[1] + hi[1] / fk + pad))]
sets = {}
for name, scale, still, every, q, qs in (('d', 1.0, 1.2, ED, QD, 84), ('m', 0.78, 0.86, EM, QM, 74)):
    use = files[::every]; w, h = round(W * still), round(H * still); fit = (round((crop[2] - crop[0]) * scale), round((crop[3] - crop[1]) * scale)); at = [(crop[0] - box[0]) * fk, (crop[1] - box[1]) * fk, (crop[2] - box[0]) * fk, (crop[3] - box[1]) * fk]
    all_ = [pack(page(files[0]).resize((w, h), 1), qs), pack(Image.open(files[-1]).convert('RGBa').resize((w, h), 1).convert('RGBA'), qs, alpha_quality=90), colours] + [pack(page(f).resize(fit, 1, box=at), q) for f in use]
    sets[name] = dict(count=len(use), fps=FPS / every, crop=crop, at=np.cumsum([0] + [len(b) for b in all_]).tolist()); open(f'{dst}/film-{name}.bin', 'wb').write(b''.join(all_)); size[f'film-{name}.bin'] = sum(map(len, all_)); size[f'  {name} stills'] = [len(b) for b in all_[:3]]
# ---- the photograph: only cut and scaled. A phone gets the part round the steering
full = Image.open('pkg/photo-full.png'); f = full.width / 1600
for name, im, q in (('photo', full.resize((1700, 1275), 1), 82), ('photo-m', full.resize((1044, 1080), 1, box=[box[0] * f, 0, box[2] * f, 1200 * f]), 80)): b = pack(im, q); open(f'{dst}/{name}.webp', 'wb').write(b); size[name] = len(b)
text = json.dumps(dict(box=box, stress=stress, axes=axes, sets=sets, strokes=out), separators=(',', ':')); open(f'{dst}/film.json', 'w', newline='\n').write(text); size['film.json (gzip)'] = len(gzip.compress(text.encode(), 9))
print('crop', crop, json.dumps(size, indent=1))

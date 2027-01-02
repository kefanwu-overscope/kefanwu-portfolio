"""calibrate.py <key> <name of picture> [metal finish ...]: writes <key>/gain.json so that each painted, printed or moulded finish (and the metals named) has today's median colour."""
import sys, json, os, numpy as np; sys.path.insert(0, '.'); from PIL import Image; import tone
k, name, *also = sys.argv[1:]; t = json.load(open(f'pkg/{k}/cover/model.json', encoding='utf8')); f = t['frames'][0]; a = np.load(f'{k}/ids/cover.ids.npy'); path = f'{k}/gain.json'; G = json.load(open(path)) if os.path.exists(path) else {}
X = np.geomspace(1e-5, 30, 6000); 
def light(rgb):
    w = np.array(rgb) / 255; w = np.where(w <= .04045, w / 12.92, ((w + .055) / 1.055) ** 2.4); x = np.maximum(w, 1e-3)
    for _ in range(3000): x = np.clip(x + .3 * (w - tone.aces(x[None])[0]), 1e-5, 20)
    return x
def rgb(p): i = Image.open(p).convert('RGBA'); w = Image.new('RGBA', i.size, 'white'); w.alpha_composite(i); return np.asarray(w.convert('RGB')).astype(float)
A, B = rgb(f'pkg/{k}/cover/cover.today.png'), rgb(f'{k}/{name}/cover.png'); inner = np.ones(a.shape, bool); L = {}
for d in ((0, 1), (1, 0), (0, -1), (-1, 0)): inner &= np.roll(a, d, (0, 1)) == a
for n, p in enumerate(f['parts']): L.setdefault(p['looks'][0], []).append(n + 1)
for i, v in L.items():
    m = t['materials'][i]; n = m['name']; mask = np.isin(a, v) & inner
    if mask.sum() < 150 or (m['metalness'] > .3 and n not in also) or 'acrylic' in n or 'film' in n.lower() or n == 'Laser window': continue
    g = np.clip((light(np.minimum(np.median(A[mask], 0), 242)) + .002) / (light(np.median(B[mask], 0)) + .002), .4, 2.5)
    lum = float(np.clip((light(np.minimum(np.median(A[mask], 0), 242)) @ [.3, .6, .1] + .002) / (light(np.median(B[mask], 0)) @ [.3, .6, .1] + .002), .4, 2.5)); g = lum * np.clip(g / lum, .93, 1.08)   # the shade is matched, the hue stays close to the site's own
    was = np.array(G.get(n, (1, 1, 1))); new = was * g; top = float((np.array(m['color']) * new).max()); g = g * min(1, .92 / top)
    if m.get('vertexColors'): g = np.full(3, np.exp(np.log(g).mean()))
    G[n] = [round(float(min(5, max(.3, x * y))), 3) for x, y in zip(G.get(n, (1, 1, 1)), g)]
json.dump(G, open(path, 'w'), indent=1); print(k, G)

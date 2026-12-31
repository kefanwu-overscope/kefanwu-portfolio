"""Finds the numbers of play/20270204/hall/hall-tone.js: what Blender's view transform AgX with the look "Medium High Contrast" did to
the approved pictures, in the steps in which AgX does it: a matrix, the logarithm, the look's change of colour, one curve, the hue drawn
part of the way back to where it was, a matrix. The reference is Blender's own colour configuration. It is fitted on the hall's own paints
(the palette of the manifest) in all the light they get, with the drawn pictures' step of 1.16 in colour before it, and on any colour at all.

  <blender>/4.5/python/bin/python.exe -X utf8 tone-fit.py <manifest.json> [out.json]
"""
import json, os, sys, numpy as np, PyOpenColorIO as O
from scipy.optimize import least_squares
CONFIG = os.path.join(os.environ.get('BLENDER_DATA', '.'), 'datafiles/colormanagement/config.ocio')  # BLENDER_DATA: Blender's folder 4.5
cfg = O.Config.CreateFromFile(CONFIG); g = O.GroupTransform()
g.appendTransform(O.LookTransform(src='Linear Rec.709', dst='Linear Rec.709', looks='AgX - Medium High Contrast'))
g.appendTransform(O.DisplayViewTransform(src='Linear Rec.709', display='sRGB', view='AgX')); cpu = cfg.getProcessor(g).getDefaultCPUProcessor()
def ref(x):
    y = np.ascontiguousarray(x, dtype=np.float32).copy(); cpu.applyRGB(y); return y.astype(float)
rng = np.random.default_rng(3); LO, HI, LUMA = -7., 6., np.array([.2126, .7152, .0722])
C = np.array([p['color'] for p in json.load(open(sys.argv[1]))['palette']]); high = C.max(1); strong = C[high - C.min(1) > .35 * high]; dull = C[high - C.min(1) <= .35 * high]
def hall(n, share=.7):   # paint in light of about one colour, with some grey shine on it
    k = int(n * share); base = np.concatenate([strong[rng.integers(len(strong), size=k)], dull[rng.integers(len(dull), size=n - k)]]); L = 2. ** rng.uniform(-3.5, 3., (n, 1)) * rng.uniform(.72, 1., (n, 3))
    x = L * (base + .075 * rng.random((n, 1)) ** 3); h = x.max(1, keepdims=True); return np.maximum(0, h - (h - x) * 1.16) * 2 ** .08
def any_(n):
    h = rng.random((n, 3)); s = rng.random((n, 1)) ** .6; V = .18 * 2. ** rng.uniform(-6.5, 5., (n, 1)); return V * (1 - s * (1 - h))
def mat(p): p = np.reshape(p, (3, 2)); return np.array([[1 - p[0, 0] - p[0, 1], p[0, 0], p[0, 1]], [p[1, 0], 1 - p[1, 0] - p[1, 1], p[1, 1]], [p[2, 0], p[2, 1], 1 - p[2, 0] - p[2, 1]]])
def within(v): a, b = v.min(1, keepdims=True), v.max(1, keepdims=True); return a, b - a, (v - a) / np.maximum(b - a, 1e-6)   # least, how far to the most, and where between them
def show(q, x):
    v = (np.log2(np.maximum(x @ mat(q[:6]).T, 1e-6) / .18) - LO) / (HI - LO); m = (v @ LUMA)[:, None]; v = np.clip(m + (v - m) * q[6], 0, 1); y = np.zeros_like(v)
    for k in q[7:15][::-1]: y = y * v + k
    a, d, at = within(np.maximum(y, 0) ** 2.2); was = within(2. ** ((HI - LO) * v))[2]; v = np.clip((a + d * (at + q[15] * (was - at))) @ mat(q[16:]).T, 0, 1)
    return np.where(v > .0031308, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055, 12.92 * v)
greys = .18 * 2. ** np.linspace(-8, 6, 120)[:, None] * np.ones(3); x = np.concatenate([hall(7000), any_(1500)] + [greys] * 12); r = ref(x)
start = [.306, .099, .093, .076, .086, .191, .9, .018, -2.341, 36.5, -199.93, 541.81, -745.89, 504.7, -133.88, .7, -.48, -.153, -.084, .044, -.071, -.374]
fit = least_squares(lambda q: (show(q, x) - r).ravel(), start, loss='soft_l1', f_scale=.03, max_nfev=400).x
def off(t): d = np.abs(show(fit, t) - ref(t)) * 255; return {'mean': round(d.mean(), 2), 'p95': round(float(np.quantile(d, .95)), 2), 'max': round(d.max(), 1)}
out = {'low': LO, 'high': HI, 'into': mat(fit[:6]).round(6).tolist(), 'look': round(fit[6], 5), 'curve': fit[7:15].round(5).tolist(), 'hue': round(fit[15], 5), 'out': mat(fit[16:]).round(6).tolist(), 'error of 255, the hall\'s paints': off(hall(20000)), 'any colour': off(any_(20000)), 'greys': off(greys)}
print(json.dumps(out)); (open(sys.argv[2], 'w').write(json.dumps(out)) if len(sys.argv) > 2 else None)

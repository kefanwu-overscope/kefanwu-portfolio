# The closed skies over the blizzard and the volcano of KEEP YOUR COOL, worked out in numbers: a deck of cloud seen from below, its bulges lit from where the light comes from.
# sky-pack.py lays them behind the land that sky.py renders. az: degrees to the right of the road's way, el: degrees over the horizon (arrays of one shape) -> light, linear, [..., 3]
import numpy as np

def perlin(x, y, seed):
    rng = np.random.default_rng(seed); perm = np.tile(rng.permutation(256).astype(np.int32), 2); ang = rng.random(256) * 2 * np.pi; gx, gy = np.cos(ang).astype(np.float32), np.sin(ang).astype(np.float32)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); xf, yf = (x - xi).astype(np.float32), (y - yi).astype(np.float32); xi &= 255; yi &= 255; u, v = xf ** 3 * (xf * (xf * 6 - 15) + 10), yf ** 3 * (yf * (yf * 6 - 15) + 10)
    def dot(i, j): h = perm[(perm[(xi + i) & 255] + yi + j) & 255]; return gx[h] * (xf - i) + gy[h] * (yf - j)
    a, b, c, d = dot(0, 0), dot(1, 0), dot(0, 1), dot(1, 1); top = a + u * (b - a); return (top + v * (c + u * (d - c) - top)) * 1.42
def fbm(x, y, seed, octaves=6, gain=0.5):
    out, amp, all_ = 0, 1.0, 0
    for k in range(octaves): out = out + amp * perlin(x + 17.3 * k, y - 9.1 * k, seed + k); all_ += amp; amp *= gain; x = x * 2.03; y = y * 2.03
    return out / all_
def bulges(x, y, seed, octaves=6, gain=0.52): # round below, with creases between them
    out, amp, all_ = 0, 1.0, 0
    for k in range(octaves): out = out + amp * np.minimum(1, 1.55 * np.abs(perlin(x + 7.3 * k, y + 3.1 * k, seed + k))); all_ += amp; amp *= gain; x, y = 1.98 * (0.86 * x - 0.51 * y), 1.98 * (0.51 * x + 0.86 * y)
    return out / all_
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
rgb = lambda *c: np.array(c, np.float32)
def look(az, el): a, e = np.radians(az), np.radians(el); return np.stack([np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)], -1)
def deck(az, el, size, low=0.085): d = look(az, el); t = size / (np.maximum(d[..., 2], 0) + low); return d, d[..., 0] * t, d[..., 1] * t
def lobe(d, az, el, power): return np.maximum(0, (d * look(np.float32(az), np.float32(el))).sum(-1)) ** power

def bank(x, y, seed, to, eps): # the deck here: how deep it hangs, and how much of a bulge turns towards the light at `to` (in the deck's own plane)
    w = 0.62 * np.stack([fbm(x * 0.50, y * 0.50, seed + 40, 2), fbm(x * 0.50 + 9, y * 0.50 + 4, seed + 50, 2)]); x, y = x + w[0], y + w[1]; h = bulges(x, y, seed); return h, np.clip((bulges(x + eps * to[0], y + eps * to[1], seed) - h) / eps * 0.62, -1, 1)

def ash(az, el): # low and dark, with a pale break along the horizon; what is warm in it is lit from the crater alone
    d, x, y = deck(az, el, 0.95); crater = (5.0, 14.0); broad = fbm(x * 0.36, y * 0.36, 11, 4); a = np.radians(-38); h, side = bank(x * 1.15, y * 0.85, 21, (np.sin(a), np.cos(a)), 0.10)
    thick = smooth(-0.34, 0.30, broad + 0.85 * (h - 0.36)); lit = 0.5 + 0.5 * side; c = mix(rgb(0.092, 0.112, 0.130), rgb(0.026, 0.032, 0.039), thick[..., None]) * (0.62 + 0.76 * lit[..., None]) * mix(1.40, 0.70, smooth(3, 34, el))[..., None]
    c = mix(c, rgb(0.112, 0.134, 0.152), (0.72 * np.exp(-(np.maximum(el, 0) / 8.0) ** 1.5))[..., None]) # (far off the bulges run into one another)
    streak = fbm(az * 0.050, el * 0.42, 61, 6) + 0.5 * fbm(az * 0.16, el * 1.1, 71, 4); open_ = np.exp(-(np.maximum(el, 0) / 5.2) ** 1.6) * smooth(0.30, -0.26, streak) * mix(0.16, 1.0, smooth(0.45, 0.98, lobe(d, -36, 0, 3.0))) # (widest to the left of the road)
    c = c + (rgb(0.40, 0.455, 0.475) - c) * np.clip(open_, 0, 1)[..., None]
    a = np.arctan2(np.sin(np.radians(crater[0])) / 0.33 * 0.95 - x, np.cos(np.radians(crater[0])) / 0.33 * 0.95 - y); _, from_ = bank(x * 1.15, y * 0.85, 21, (np.sin(np.radians(5)), np.cos(np.radians(5))), 0.10); warm = (0.24 * lobe(d, *crater, 170) + 0.070 * lobe(d, 6, 15, 36) + 0.016 * lobe(d, 6, 12, 8)) * (0.30 + 1.15 * thick) * (0.35 + 1.3 * (0.5 + 0.5 * from_) ** 1.6)
    return c + warm[..., None] * rgb(1.0, 0.285, 0.062)

def snow(az, el, sun=(-20.0, 17.0)): # a closed sky of torn cloud, thin enough in one place for the sun to come through as a pale disc
    d, x, y = deck(az, el, 0.80); broad = fbm(x * 0.34, y * 0.34, 14, 4); s = look(np.float32(sun[0]), np.float32(sun[1])); a = np.radians(sun[0]); h, side = bank(x * 1.0, y * 0.8, 31, (np.sin(a), np.cos(a)), 0.12)
    thick = smooth(-0.40, 0.42, broad + 0.75 * (h - 0.36)); lit = 0.5 + 0.5 * side; c = mix(rgb(0.60, 0.64, 0.675), rgb(0.315, 0.365, 0.42), thick[..., None]) * (0.80 + 0.38 * lit[..., None]); c = mix(c, rgb(0.67, 0.69, 0.70), (0.80 * np.exp(-(np.maximum(el, 0) / 9.0) ** 1.4))[..., None])
    thin = mix(1.0, 0.40, thick); glow = 0.13 * lobe(d, *sun, 10) + 0.50 * lobe(d, *sun, 90) + 0.75 * lobe(d, *sun, 900); disc = 1.0 * smooth(2.4, 0.0, np.degrees(np.arccos(np.clip((d * s).sum(-1), -1, 1)))); return c + (glow * thin + disc * (0.35 + 0.65 * thin))[..., None] * rgb(1.0, 0.925, 0.78)
SKIES = {'blizzard': snow, 'volcano': ash}

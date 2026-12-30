# Lays the audience of snooker-people.py into one sheet: a column for each of the sixteen people, a row for each view.
# python snooker-people-pack.py <folder of view0.png ...> <assets folder> [preview.png]     (needs numpy and Pillow)
# Colours are multiplied by how much of the person is there, so that a small or soft picture has no dark or bright rim; read them that way.
import sys, os, struct, zlib, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; VIEWS = 8; CW, CH = 128, 176; GAIN = 1.0
to_s = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, .0031308, None) ** (1 / 2.4) - .055)
def png16(path):  # Pillow makes 8 bits of a 16 bit RGBA picture, which is too coarse for the dark
    d = open(path, 'rb').read(); at, idat = 8, b''
    while at < len(d):
        n, kind = struct.unpack('>I4s', d[at:at + 8]); body = d[at + 8:at + 8 + n]; at += 12 + n
        if kind == b'IHDR': w, h, bits, color = struct.unpack('>IIBB', body[:10]); assert (bits, color) == (16, 6), (bits, color)
        elif kind == b'IDAT': idat += body
    raw = np.frombuffer(zlib.decompress(idat), np.uint8).reshape(h, 1 + w * 8); out = np.zeros((h, w * 8), np.uint8); last = np.zeros(w * 8, np.uint8)
    for y in range(h):
        f, line = raw[y, 0], raw[y, 1:]
        if f == 0: cur = line.copy()
        elif f == 2: cur = line + last
        elif f == 1: cur = np.cumsum(line.reshape(-1, 8), 0, dtype=np.uint8).reshape(-1)
        else:
            cur = line.astype(np.int32).copy(); up = last.astype(np.int32)
            if f == 3:
                for i in range(len(cur)): cur[i] = (cur[i] + (((cur[i - 8] if i > 7 else 0) + up[i]) >> 1)) & 255
            else:
                for i in range(len(cur)):
                    a, b, c = (cur[i - 8] if i > 7 else 0), up[i], (up[i - 8] if i > 7 else 0); p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c); cur[i] = (cur[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
            cur = cur.astype(np.uint8)
        out[y] = last = cur
    return out.reshape(h, w, 8)[:, :, 0::2].astype(np.float64) * 256 / 65535 + out.reshape(h, w, 8)[:, :, 1::2] / 65535
def shrink(a, k): h, w = a.shape[:2]; return a[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k, -1).mean((1, 3))
sheet = np.zeros((CH * VIEWS, CW * 16, 4))
for v in range(VIEWS):
    path = os.path.join(SRC, f'view{v}.png')
    if not os.path.exists(path): continue
    a = png16(path); a = shrink(a, a.shape[1] // (CW * 16)); a[..., :3] *= a[..., 3:] if '--straight' in sys.argv else 1  # (Blender writes PNG with straight colours)
    sheet[v * CH:v * CH + CH] = a[:CH]
# nothing reaches the edge of its cell, or the neighbour would show
edge = np.ones((CH, CW)); ramp = lambda n, k: np.clip(np.arange(n) / k, 0, 1); edge *= np.minimum(ramp(CW, 3), ramp(CW, 3)[::-1])[None] * np.minimum(ramp(CH, 3)[:, None], 1); sheet *= np.tile(edge, (VIEWS, 16))[..., None]
def save(a, name, q):
    rgb = to_s(np.clip(a[..., :3] * GAIN, 0, 1)); out = np.dstack([rgb, np.clip(a[..., 3], 0, 1)]); im = Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA'); path = os.path.join(OUT, name); im.save(path, 'WEBP', quality=q, alpha_quality=70, method=6, exact=True); print(name, im.size, os.path.getsize(path)); return out
os.makedirs(OUT, exist_ok=True); out = save(sheet, 'people-2048.webp', 74); save(shrink(sheet, 2), 'people-1024.webp', 74)
if len(sys.argv) > 3 and not sys.argv[3].startswith('--'): Image.fromarray((np.clip(out[..., :3] + (1 - out[..., 3:]) * .16, 0, 1) * 255).astype(np.uint8)).save(sys.argv[3])
print('brightest', sheet[..., :3].max(), 'mean of what is there', (sheet[..., :3].sum((0, 1)) / sheet[..., 3].sum()).round(4))

# The two pictures for the game from the renders of pool-hall-render.py: pool-hall-pack.py <hall-pano.png> <hall-plan.png> <out folder>
import sys
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
pano, plan, out = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'), sys.argv[3] + '/'
for name, w, q in (('hall-4096', 4096, 74), ('hall-2048', 2048, 78)): pano.resize((w, w // 2), Image.LANCZOS).save(out + name + '.webp', quality=q, method=6)
# the plan: left the floor's own light, right how much of the panorama to show there (round the feet of the machines and along the walls)
W, H = 720, 802; p = plan.resize((W, H), Image.LANCZOS); a = np.asarray(p).astype(int); black = (a.sum(2) < 14); black[:, :6] = True; black[:6, :] = True
yy, xx = np.mgrid[0:H, 0:W]; table = (xx > W * .27) & (xx < W * .53) & (yy > H * .3) & (yy < H * .52); feet = black & table; black &= ~table
m = Image.fromarray((black * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)); m = Image.fromarray(((np.asarray(m.filter(ImageFilter.GaussianBlur(1.5))) > 150) * 255).astype('uint8'))
for _ in range(9): m = m.filter(ImageFilter.MaxFilter(5))
soft = np.asarray(m.filter(ImageFilter.GaussianBlur(13))).astype(float) / 255
# under the black the nearest floor colour, so that no dark edge bleeds in
fill = np.asarray(p).astype(float); feet = np.asarray(Image.fromarray(((np.asarray(p).astype(int).sum(2) < 95) & table).astype('uint8') * 255).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(9))) > 0; small = np.zeros_like(feet)
for fx, fy in ((423, 531), (596, 531), (423, 635), (596, 635)): small |= (xx - fx * W / 1258) ** 2 + (yy - fy * H / 1400) ** 2 < 10 ** 2 # (the legs of the hall's table: the game's stands on its own)
w = (~(black | small)).astype(float)
acc, ws = fill * w[..., None], w.copy()
for r in (4, 10, 24, 60):
    def b(z):
        for axis in (0, 1): c = np.cumsum(np.pad(z, [(r + 1, r) if k == axis else (0, 0) for k in (0, 1)], mode='edge'), axis); z = (np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis) - np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis)) / (2 * r + 1)
        return z
    n = b(w); c = np.stack([b(fill[..., i] * w) for i in range(3)], 2) / np.maximum(n, 1e-6)[..., None]; hole = (ws < .5) & (n > 1e-3); acc[hole] = c[hole]; ws[hole] = 1
sheet = Image.new('RGB', (W * 2, H)); sheet.paste(Image.fromarray(acc.clip(0, 255).astype('uint8')), (0, 0)); sheet.paste(Image.fromarray((soft * 255).astype('uint8')).convert('RGB'), (W, 0)); sheet.save(out + 'floor.webp', quality=82, method=6)

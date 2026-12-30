"""python hall-round-pack.py <folder with the PNGs of hall-round.py> <asset folder> <name,name,...> [quality 80] [width 1536] [degrees up and down 60]
Lays the pictures one under the other, each cut to so many degrees above and below the eye, as hall.webp, and the first one's light as light.webp."""
import os, sys
from PIL import Image
d, out = sys.argv[1:3]; names = sys.argv[3].split(','); q, W, up = [int(v) for v in (sys.argv[4:] + ['80', '1536', '60'][len(sys.argv) - 4:])]; H = W // 2; a = round(H * (90 - up) / 180); h = H - 2 * a
s = Image.new('RGB', (W, h * len(names)))
for i, n in enumerate(names): s.paste(Image.open(f'{d}/{n}.png').convert('RGB').resize((W, H), Image.LANCZOS).crop((0, a, W, H - a)), (0, h * i))
s.save(f'{out}/hall.webp', quality=q, method=6); Image.open(f'{d}/{names[0]}-env.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{out}/light.webp', quality=90, method=6)
print(s.size, {f: os.path.getsize(f'{out}/{f}') for f in ('hall.webp', 'light.webp')})

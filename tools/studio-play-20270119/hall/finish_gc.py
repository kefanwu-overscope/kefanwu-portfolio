"""python finish_gc.py <folder with the PNGs> <pictures folder>   PNG to JPEG with the names agreed; the names are written on the plan"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import hall_layout as LY
src, out = sys.argv[1:3]; pick = lambda k: next((f for f in (os.path.join(src, 'b-%s.png' % k), os.path.join(src, k + '.png')) if os.path.exists(f)), None)
for k in ('wide', 'racing', 'robots', 'back', 'pool', 'music', 'phone', 'cone', 'hot', 'send', 'ride', 'jet', 'hold', 'vine', 'stretch', 'lay', 'cloud'):
    f = pick(k)
    if f: im = Image.open(f).convert('RGB'); im = im.resize((1170, 2532), Image.LANCZOS) if k == 'phone' and im.size != (1170, 2532) else im; im.save(os.path.join(out, 'v2-B-%s.jpg' % k), quality=93, subsampling=0); print(k, im.size)
f = pick('plan')
if f:
    im = Image.open(f).convert('RGB'); W, H = im.size; s = H / (LY.ROOM['y'][1] + 1.2); at = lambda x, y: (W / 2 + x * s, H / 2 - (y - LY.ROOM['y'][1] / 2) * s); d = ImageDraw.Draw(im, 'RGBA'); F = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', n)
    col = dict(game=(10, 30, 70), display=(150, 70, 0), resume=(140, 10, 25))
    def tag(x, y, t, c, n=25):
        f_ = F(n); w = d.textlength(t, font=f_); x = min(max(x, w / 2 + 16), W - w / 2 - 16); d.rounded_rectangle([x - w / 2 - 11, y - n * .72, x + w / 2 + 11, y + n * .72], 7, fill=(255, 255, 255, 238)); d.text((x, y - 1), t, font=f_, fill=c, anchor='mm')
    for i in LY.ITEMS:
        i = dict(i, kind='resume' if i['form'] == 'counter' else {True: 'game', False: 'display', None: 'furniture'}[i['play']])
        if i['id'] == 'javelin-air' or i['kind'] not in col: continue
        x, y = at(*i['at']); dy = {'hold-the-line': 128, 'jacket': 58, 'pool-sniper': 80, 'growth-spurt': 0, 'stretch-goal': 62, 'point-cloud-nine': 92, 'smelly': 62, 'cone-rush': 78, 'hot-lap': 34, 'full-throttle': 118, 'keep-your-cool': 40, 'string-theory': 0, 'straight-up': 0}.get(i['id'], 0); tag(x, y + dy, ' '.join(i['sign']), col[i['kind']], 25 if i['kind'] == 'game' else 22)
    x, y = at(0, .55); tag(x, y, 'ENTRANCE', (0, 90, 150), 25); d.line([at(-8.3, -.30), at(-3.3, -.30)], fill=(20, 20, 24, 255), width=5); d.text((at(-3.1, -.30)), '5 m', font=F(24), fill=(20, 20, 24), anchor='lm'); d.text(at(8.4, -.30), '17 x %.1f m, layout version %d' % (LY.ROOM['y'][1], LY.VERSION), font=F(22), fill=(20, 20, 24), anchor='rm'); im.save(os.path.join(out, 'v2-B-plan.jpg'), quality=93, subsampling=0); print('plan', im.size)

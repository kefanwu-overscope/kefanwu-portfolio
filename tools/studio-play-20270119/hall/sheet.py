"""python sheet.py <folder with the finals> <plan.png> <before.png> <out folder> <interface folder>: single pictures and the sheet hall-B.jpg"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
F, plan, before, O, U = sys.argv[1:6]; os.makedirs(O, exist_ok=True)
SINGLE = {'row-wide': ('1-first-view-wide', (2400, 1500)), 'row-phone': ('2-first-view-phone', (1170, 2532)), 'row-machine': ('3-race-machine', (2400, 1500)), 'row-pool': ('4-pool-corner', (2400, 1500)), 'row-booth': ('5-welding-booth', (1920, 1200)), 'row-case': ('5-display-case', (1920, 1200)), 'row-over': ('6-from-above', (2400, 1500)), 'family-family': ('8-machine-family', (2400, 640)), 'shoe-wide': ('9-horseshoe-wide', (1280, 800)), 'shoe-over': ('9-horseshoe-above', (1280, 800))}
pic = {}
for k, (n, size) in SINGLE.items():
    im = Image.open(os.path.join(F, k + '.png')).convert('RGB'); pic[k] = im = im if im.size == size else im.resize(size, Image.LANCZOS); im.save(os.path.join(O, n + '.jpg'), quality=90, optimize=True)
pic['plan'] = Image.open(plan).convert('RGB'); pic['plan'].save(os.path.join(O, '7-plan.png'), optimize=True); pic['before'] = Image.open(before).convert('RGB')
for n in ('wide', 'phone'): pic['ui-' + n] = im = Image.open(os.path.join(U, f'with-interface-{n}.jpg')).convert('RGB'); im.save(os.path.join(O, f'2-with-interface-{n}.jpg'), quality=88, optimize=True); Image.open(os.path.join(U, f'over-{n}.png')).convert('RGB').save(os.path.join(O, f'2-with-interface-{n}-unchanged-layer.jpg'), quality=88, optimize=True)
W, M, G = 2400, 60, 28; IN = W - 2 * M; BG, INK, SOFT = (18, 17, 16), (255, 241, 216), (176, 166, 150)
def font(px, bold=False): return ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if bold else 'segoeui.ttf'), px)
sheet = Image.new('RGB', (W, 9000), BG); d = ImageDraw.Draw(sheet); y = M
d.text((M, y), 'PROJECT ARCADE', font=font(64, True), fill=INK); d.text((M, y + 84), 'The hall, design B. Blender pictures, not the website yet. Machines at real size, small exhibits enlarged as listed on the plan. The car on the race screens is a placeholder.', font=font(28), fill=SOFT); y += 150
def row(items, h, y):
    """items = (picture, label); the row fills the width, all with one height"""
    s = [pic[k].width / pic[k].height for k, _ in items]; h = h or (IN - G * (len(items) - 1)) / sum(s); x = M
    for (k, label), a in zip(items, s):
        w = round(h * a); d.text((x, y), label, font=font(28, True), fill=INK); sheet.paste(pic[k].resize((w, round(h)), Image.LANCZOS), (x, y + 44)); x += w + G
    return y + 44 + round(h) + 40
y = row([('row-wide', 'First view, wide screen'), ('row-phone', 'First view, phone')], None, y)
y = row([('ui-wide', 'The same with the interface, SLALOM pointed at'), ('ui-phone', 'Phone')], None, y)
y = row([('row-machine', 'At a race machine'), ('row-pool', 'Pool table corner')], None, y)
y = row([('family-family', 'The machine family: one set of parts, eight types')], None, y)
y = row([('row-over', 'From above, without the ceiling'), ('row-booth', 'Welding booth'), ('row-case', 'A quiet case: no game, no lit sign')], None, y)
y = row([('plan', 'Plan')], None, y)
a = y; y = row([('shoe-wide', 'Open question. Horseshoe instead of rows: first view'), ('shoe-over', 'Horseshoe from above'), ('before', 'Before "more like an arcade"')], None, y)
d.text((M, y - 14), 'Recommended: the rows. All eleven names are in the first picture (SCAN and POOL small) and a phone can look down a row. In the horseshoe SLALOM and BRAKE leave the first picture.', font=font(28), fill=SOFT); y += 34
d.text((M, y - 6), 'What changed: sit-down race cabinets, welding booth with arc, guitar stage, glass cabinet, lower ceiling, darker polished floor, display cases, ticket counter.', font=font(28), fill=SOFT); y += 60
sheet = sheet.crop((0, 0, W, y)); q = 90
while True:
    p = os.path.join(O, 'hall-B.jpg'); sheet.save(p, quality=q, optimize=True, progressive=True)
    if os.path.getsize(p) < 1.5e6 or q < 50: break
    q -= 3
print('sheet', sheet.size, os.path.getsize(p), 'quality', q)

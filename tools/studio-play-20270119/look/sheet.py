# The contact sheets. python sheet.py <folder with the single screens>
import os, sys
from PIL import Image, ImageDraw, ImageFont
O = sys.argv[1] + '/'; W, M, G = 2400, 40, 24; font = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', n)
def sheet(out, title, rows):
    """rows: lists of (name, label); a list's desktop pictures share one row each, all phones stand in one row below"""
    cap = 52; names = [one for row in rows for one in row]; n = len(names); pw = min((W - 2 * M - G * (n - 1)) // n, 560); ph = round(pw * 844 / 390); wide = [(W - 2 * M - G * (len(r) - 1)) // len(r) for r in rows]
    im = Image.new('RGB', (W, 110 + sum(round(w * 0.625) + cap for w in wide) + ph + cap + M), (232, 230, 226)); d = ImageDraw.Draw(im); d.text((M, 30), title, font=font(46), fill=(20, 18, 16)); y = 110
    def put(name, label, x, y, w, h): im.paste(Image.open(f'{O}{name}.jpg').convert('RGB').resize((w, h), Image.LANCZOS), (x, y)); d.text((x, y + h + 6), label, font=font(28), fill=(60, 56, 52))
    for row, w in zip(rows, wide):
        for i, (name, label) in enumerate(row): put(f'{name}-desk', label, M + i * (w + G), y, w, round(w * 0.625))
        y += round(w * 0.625) + cap
    left = (W - n * pw - (n - 1) * G) // 2
    for i, (name, label) in enumerate(names): put(f'{name}-phone', label.split(':')[0], left + i * (pw + G), y, pw, ph)
    q = 92
    while True:
        im.save(O + out, quality=q, optimize=True, progressive=True, subsampling=0)
        if os.path.getsize(O + out) < 1_480_000: break
        q -= 2
    print(out, im.size, q, os.path.getsize(O + out))
sheet('look-B.jpg', 'Project Arcade   B, arcade hall', [[('hall', '1  Hall: names and the machine under the pointer (over the present room)'), ('start', '2  Start')], [('play', '3  Playing'), ('result', '4  Result')]])
sheet('look-B-more.jpg', 'Project Arcade   B, other states and plays', [[('countdown', 'Countdown'), ('paused', 'Paused')], [('loading', 'Waiting: the model loads'), ('waiting', 'Idle: the autopilot plays until someone comes')], [('pool', 'Pool'), ('weld', 'Weld'), ('guitar', 'Guitar')]])

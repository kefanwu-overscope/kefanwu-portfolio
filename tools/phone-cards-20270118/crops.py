# The phone cards' crops (home-20261120.css, up to 480 px): how large each card's 3:2 plate is drawn in its window (--zoom) and which
# point of the plate stands in the middle (--cx, --cy), so that the model fills the window and no pose of its pass is cut.
#   python tools/phone-cards-20270118/crops.py [<key> ...] [--write]
# Reads every frame of the manifest index.html names. Without --write it prints the rows; with it, it puts them into home-20261120.css and the
# matching first step of each cover's `sizes` into index.html. Run it again whenever a project's card frames are drawn again.
import json, re, sys, pathlib
import numpy as np
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
WINDOW, WIDE, HIGH = 1.8, .92, .95  # the window's shape; how much of its width and height the pass may fill
def text(name): return (ROOT / name).read_bytes().decode('utf8')
html, css = text('index.html'), text('home-20261120.css')
projects = json.loads(text(re.search(r'data-manifest="([^"]+)"', html)[1]))['projects']
def box(path):
    a = np.asarray(Image.open(ROOT / path.split('?')[0]).convert('RGB')).astype(int); h, w, _ = a.shape
    d = a.min(2) < 236; ys = np.where(d.sum(1) > 1)[0]; xs = np.where(d.sum(0) > 1)[0]
    return (xs[0] / w, xs[-1] / w, ys[0] / h, ys[-1] / h) if len(xs) and len(ys) else None
tall = 640 / 427 / WINDOW
def crop(key):
    boxes = [b for b in map(box, projects[key]['frames']) if b]; first = boxes[0]
    x0, x1, y0, y1 = min(b[0] for b in boxes), max(b[1] for b in boxes), min(b[2] for b in boxes), max(b[3] for b in boxes)
    zoom = int(min(WIDE / (x1 - x0), HIGH * tall / (y1 - y0)) * 100) / 100
    def middle(a, b, lo, hi, half): return min(max((a + b) / 2, hi - half), lo + half) if hi - half <= lo + half else (lo + hi) / 2
    return zoom, middle(first[0], first[1], x0, x1, .485 / zoom), middle(first[2], first[3], y0, y1, .485 * tall / zoom)
keys = [w for w in sys.argv[1:] if not w.startswith('--')] or [m for m in re.findall(r'<article class="project-card" id="project-(\w+)"', html)]
mark = 'one card a project'
head, tail = css[:css.index(mark)], css[css.index(mark):] if mark in css else ''
for key in keys:
    zoom, cx, cy = crop(key); row = f'  .white-home .project-card[data-project="{key}"] {{ --zoom: {zoom:.2f}; --cx: {cx:.3f}; --cy: {cy:.3f}; }}'
    print(row)
    tail, n = re.subn(rf'^  \.white-home \.project-card\[data-project="{key}"\] \{{[^\n]*\}}', lambda m: row, tail, count=1, flags=re.M); assert n == 1, key
    at = html.index(f'id="project-{key}"'); a = html.index(' sizes="', at) + 8; end = html.index('"', a)
    html = html[:a] + f'(max-width: 480px) {round(zoom * 100)}vw, ' + re.sub(r'^\(max-width: 480px\) \d+vw, ', '', html[a:end]) + html[end:]
if '--write' in sys.argv:
    (ROOT / 'home-20261120.css').write_bytes((head + tail).encode('utf8')); (ROOT / 'index.html').write_bytes(html.encode('utf8'))

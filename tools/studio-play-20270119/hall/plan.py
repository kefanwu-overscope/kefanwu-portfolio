"""python plan.py <row|shoe> <out.png> [font folder]: the floor plan, drawn from layout.py, the file the pictures are built from"""
import sys, os, math
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import layout
name, out = sys.argv[1:3]; L = layout.HALLS[name]; (x0, x1), (y0, y1) = L['x'], L['y']
Q = 2; W, Hh = 2400, 1430; PX = 82 if name == 'row' else 66; OX, OY = 170, 190
INK, SOFT, HAIR, PAPER = (28, 26, 24), (112, 106, 98), (196, 190, 180), (250, 248, 243); CREAM, AMBER, CALM, LANE = (255, 232, 190), (214, 120, 12), (222, 219, 212), (246, 214, 158)
im = Image.new('RGB', (W * Q, Hh * Q), PAPER); d = ImageDraw.Draw(im)
def F(size, bold=False):
    f = ImageFont.truetype('C:/Windows/Fonts/' + ('segoeuib.ttf' if bold else 'segoeui.ttf'), size * Q); return f
def P(x, y): return ((OX + (y - y0) * PX) * Q, (OY + (x - x0) * PX) * Q)
def line(pts, col=INK, w=2, dash=0):
    if not dash: d.line(pts, fill=col, width=round(w * Q), joint='curve'); return
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(math.dist(a, b) / (dash * Q))); [d.line([(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), (a[0] + (b[0] - a[0]) * (i + .55) / n, a[1] + (b[1] - a[1]) * (i + .55) / n)], fill=col, width=round(w * Q)) for i in range(n)]
def poly(pts, fill=None, col=INK, w=2, dash=0):
    if fill: d.polygon(pts, fill=fill)
    if col: line(pts + [pts[0]], col, w, dash)
def text(xy, s, size=22, col=INK, anchor='mm', bold=False, back=None):
    f = F(size, bold)
    if back: b = d.textbbox(xy, s, font=f, anchor=anchor); d.rectangle((b[0] - 5 * Q, b[1] - 3 * Q, b[2] + 5 * Q, b[3] + 3 * Q), fill=back)
    d.text(xy, s, font=f, fill=col, anchor=anchor)
def world(st, u, v): a = math.radians(st['turn']); return st['at'][0] + u * math.cos(a) - v * math.sin(a), st['at'][1] + u * math.sin(a) + v * math.cos(a)
def dim(a, b, label, off=0, axis='y'):
    """dimension line; axis y runs into the hall"""
    pa, pb = P(*a), P(*b); k = off * Q; q = [(pa[0], pa[1] + k), (pb[0], pb[1] + k)] if axis == 'y' else [(pa[0] + k, pa[1]), (pb[0] + k, pb[1])]
    line([pa, q[0]], HAIR, 1); line([pb, q[1]], HAIR, 1); line(q, SOFT, 1.5)
    for e in q: d.line([(e[0] - 6 * Q, e[1] + 6 * Q), (e[0] + 6 * Q, e[1] - 6 * Q)], fill=SOFT, width=2 * Q)
    text(((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2), label, 21, INK, back=PAPER)

DEPTH = dict(upright=(-.575, .55), wide=(-.575, .55), race=(-.575, .55), booth=(-.575, .55), tall=(-.46, .55), stage=(-.70, .55), glass=(-.48, .48)); PLAY = [s for s in L['stations'] if s['play']]
def foot(st):
    f = st['form']; h = st['w'] / 2
    if f in DEPTH: a, b = DEPTH[f]; return [(-h, a), (h, a), (h, b), (-h, b)]
    k = st['d'] / 2; return [(-h, -k), (h, -k), (h, k), (-h, k)]

text((OX * Q, 58 * Q), 'PROJECT ARCADE', 40, INK, 'lm', True); text((OX * Q, 104 * Q), 'Floor plan, %s.  %.1f x %.1f m, %.1f m high.  Metres.  Entrance on the left.' % (L['title'].lower(), y1 - y0, x1 - x0, L['height']), 25, SOFT, 'lm')
d.rectangle([*P(x0, y0), *P(x1, y1)], fill=(243, 240, 233))
for i in range(int(y0 // 2.5) * 1, int(y1 // 2.5) + 1):
    if y0 < i * 2.5 < y1: line([P(x0, i * 2.5), P(x1, i * 2.5)], (228, 224, 215), 1)
for i in range(int((x1 - x0) / 2.5) + 1):
    xx = i * 2.5 - 5.0
    if x0 < xx < x1: line([P(xx, y0), P(xx, y1)], (228, 224, 215), 1)
# spaces to stand and to play first, so that the machines lie on top
for st in PLAY:
    if st['form'] in DEPTH and st['form'] != 'race': a = DEPTH[st['form']][0]; h = st['w'] / 2 + .10; poly([P(*world(st, u, v)) for u, v in ((-h, a - 1.25), (h, a - 1.25), (h, a), (-h, a))], (250, 236, 208), None)
    if st['form'] == 'table': h, k = st['w'] / 2 + .80, st['d'] / 2 + .80; poly([P(*world(st, u, v)) for u, v in ((-h, -k), (h, -k), (h, k), (-h, k))], (250, 236, 208), None)
    if st['form'] == 'island': r = 1.5 * PX * Q; c = P(*st['at']); d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(250, 236, 208))
lx, a, b = L['line']; line([P(lx, a), P(lx, b)], INK, 4); [line([P(*[st['at'][0], st['at'][1]]), P(st['at'][0] + 1.3 * math.cos(t), st['at'][1] + 1.3 * math.sin(t))], (214, 190, 150), 1) for st in PLAY if st['form'] == 'island' for t in [i * math.pi / 24 for i in range(48)]]
for st in L['stations']:
    if st['form'] == 'race': poly([P(*world(st, u, v)) for u, v in ((-.72, -2.34), (.72, -2.34), (.72, -.5), (-.72, -.5))], CREAM, INK, 3); poly([P(*world(st, u, v)) for u, v in ((-.28, -1.98), (.28, -1.98), (.28, -1.26), (-.28, -1.26))], CALM, INK, 2); text(P(*world(st, 0, -1.62)), 'seat', 17, INK)
qx, qy, _, qw, _ = L['screen']; d.rectangle([*P(qx - qw / 2, qy - .10), *P(qx + qw / 2, qy + .03)], fill=(214, 150, 70), outline=INK, width=2 * Q)
for st in L['stations']:
    f, c = st['form'], P(*st['at'])
    if st.get('lane'): poly([P(*world(st, u, v)) for u, v in ((-.24, -.45 - st['lane'] - .17), (.24, -.45 - st['lane'] - .17), (.24, -.45), (-.24, -.45))], LANE, AMBER, 1.5)
    if f == 'island': r = .645 * PX * Q; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=CREAM, outline=INK, width=3 * Q)
    elif f == 'table':
        poly([P(*world(st, *p)) for p in foot(st)], CREAM, INK, 3); poly([P(*world(st, u, v)) for u, v in ((-.965, -.4825), (.965, -.4825), (.965, .4825), (-.965, .4825))], (150, 186, 162), INK, 1.5)
    elif f != 'seat': poly([P(*world(st, *p)) for p in foot(st)], CREAM if st['play'] else CALM, INK, 3 if st['play'] else 2)
    if f in DEPTH: h = st['w'] / 2; k = {'glass': -.50, 'stage': -.36}.get(f, -.41); line([P(*world(st, -h, k)), P(*world(st, h, k))], AMBER, 5)        # the lit marquee
    if f in ('tall', 'glass', 'stage'): e, g = {'tall': (st['w'] / 2 + .17, -.36), 'glass': (-st['w'] / 2 - .17, -.40), 'stage': (.64, -.93)}[f]; poly([P(*world(st, e + u, g + v)) for u, v in ((-.15, -.15), (.15, -.15), (.15, .15), (-.15, .15))], CREAM, INK, 2)
for st in L['stations']:
    c = P(*(world(st, 0, .10) if st['form'] in DEPTH else st['at'])); n = [layout.SIGN[st['key']]] + ([layout.SIGN[st['also']]] if st.get('also') else [])
    if st['form'] == 'seat': continue
    if st['form'] == 'case': text(P(*st['at']), n[0], 17, INK)
    else: [text((c[0], c[1] + (i - (len(n) - 1) / 2) * 23 * Q), w, 17 if len(w) > 5 and st['w'] < 1.4 else 19, INK, bold=True) for i, w in enumerate(n)]
# sign, lectern, standing points
sx, sy, _ = L['sign']; line([P(sx - 2.27, sy), P(sx + 2.27, sy)], AMBER, 7); text((P(sx - 1.35, sy)[0] - 12 * Q, P(sx - 1.35, sy)[1]), 'lit sign above', 18, AMBER, 'rm', back=(243, 240, 233))
rx, ry = L['resume']; poly([P(rx + u, ry + v) for u, v in ((-.43, -.25), (.43, -.25), (.43, .25), (-.43, .25))], (190, 146, 104), INK, 3); text((P(rx, ry)[0], P(rx + .68, ry)[1]), 'RESUME', 19, INK, bold=True, back=(243, 240, 233))
def eye(c, label, asp, col, up=1):
    x, y, _ = c['at']; a = math.atan2(c['look'][0] - x, c['look'][1] - y); h = math.atan(math.tan(math.radians(c['fov'] / 2)) * asp); r = 2.3
    line([P(x + r * math.sin(a - h), y + r * math.cos(a - h)), P(x, y), P(x + r * math.sin(a + h), y + r * math.cos(a + h))], col, 1.5, 9); q = P(x, y); d.ellipse((q[0] - 9 * Q, q[1] - 9 * Q, q[0] + 9 * Q, q[1] + 9 * Q), fill=col); text((q[0] - 4 * Q, q[1] + up * 30 * Q), label, 20, col, 'mm', True)
eye(L['cameras']['wide'], 'first view, wide', 1.6, (28, 92, 150), -1); eye(L['cameras']['phone'], 'first view, phone', 1170 / 2532, (28, 92, 150), 1)
# where one stops in front of each machine, and the walk between
stops = []
for st in PLAY:
    u, k = {'table': (0, 1.75), 'island': (-1.45, 1.15), 'glass': (.70, 2.5), 'race': (0, 3.25)}.get(st['form'], (0, 2.7)); q = world(st, u, -k); stops.append((st['key'], q)); c = P(*q); d.ellipse((c[0] - 6 * Q, c[1] - 6 * Q, c[0] + 6 * Q, c[1] + 6 * Q), outline=(28, 92, 150), width=3 * Q)
for q in (*L.get('case_stops', ()), (L['resume'][0], L['resume'][1] - 1.25)): c = P(*q); d.ellipse((c[0] - 6 * Q, c[1] - 6 * Q, c[0] + 6 * Q, c[1] + 6 * Q), outline=(128, 128, 126), width=3 * Q)
dim((x0, y0), (x0, y1), '%.2f' % (y1 - y0), -42); dim((x0, y1), (x1, y1), '%.2f' % (x1 - x0), 46, 'x')
if name == 'row':
    ys = [y0] + [s['at'][1] for s in PLAY if s['key'] in ('steering', 'telecaster', 'carbonSeat', 'vineRobot')] + [s['at'][1] for s in PLAY if s['key'] in ('pool', 'scanner')] + [y1]
    for a, b in zip(ys, ys[1:]): dim((x1, a), (x1, b), '%.2f' % (b - a), 44)
    def gap(l, r):
        A = [world(s, *p) for s in PLAY if s['key'] == l for p in foot(s)]; B = [world(s, *p) for s in PLAY if s['key'] == r for p in foot(s)]; a = max(A); b = min(B); return a, b
    for l, r in (('steering', 'brakeSim'), ('telecaster', 'weld'), ('carbonSeat', 'lineFollower'), ('vineRobot', 'materialTest')):
        a, b = gap(l, r); y = (a[1] + b[1]) / 2 - .05; pa, pb = P(a[0], y), P(b[0], y); line([pa, pb], SOFT, 1.5); [d.line([(e[0] - 6 * Q, e[1] + 6 * Q), (e[0] + 6 * Q, e[1] - 6 * Q)], fill=SOFT, width=2 * Q) for e in (pa, pb)]; text((pa[0], P(1.05 if l != 'vineRobot' else .15, y)[1]), '%.2f' % (b[0] - a[0]), 20, INK, back=(243, 240, 233)); print('aisle', l, r, round(b[0] - a[0], 2))
poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], None, INK, 7)
# key and the list of exhibits
Y = OY + (x1 - x0) * PX + 100; X = OX
for col, lab, w in ((CREAM, 'can be played (orange edge = lit marquee)', 455), (CALM, 'quiet exhibit, opens its page', 335), ((250, 236, 208), 'room to stand and play', 285), (LANE, 'the vine\'s lane', 185)):
    d.rectangle((X * Q, (Y - 11) * Q, (X + 30) * Q, (Y + 11) * Q), fill=col, outline=INK, width=2 * Q); text(((X + 42) * Q, Y * Q), lab, 21, INK, 'lm'); X += w
d.ellipse(((X + 2) * Q, (Y - 7) * Q, (X + 16) * Q, (Y + 7) * Q), outline=(28, 92, 150), width=3 * Q); text(((X + 28) * Q, Y * Q), 'stop (grey: case, resume)', 21, INK, 'lm'); X += 330; line([(X * Q, Y * Q), ((X + 34) * Q, Y * Q)], INK, 4); text(((X + 46) * Q, Y * Q), 'floor line: the way in, and the LineFollower\'s road', 21, INK, 'lm')
rows = [(layout.SIGN[k], 'on the bench' if False else '%d x %d x %d' % layout.REAL[k], s, f) for k, s, f in [(st['key'], st['scale'], st['form']) for st in L['stations'] if st['key'] != 'weld'] + [('education', next(st['scale'] for st in L['stations'] if st.get('also')), 'stage')]]
FORM = dict(upright='upright cabinet', race='sit-down racing', booth='welding booth', stage='guitar stage', tall='strength tester', glass='glass cabinet', table='pool table', island='turned pedestal', case='display case', seat='SLALOM platform'); Y += 52; colw = (W - 2 * OX) / 3; rows.append(('WELD', 'our bench, no exhibit', 0, 'booth')); n = math.ceil(len(rows) / 3)
for i in range(3):
    X = OX + i * colw; [text(((X + u) * Q, Y * Q), t, 19, SOFT, a) for u, t, a in ((0, 'exhibit', 'lm'), (318, 'real size, mm (w x d x h)', 'rm'), (420, 'shown at', 'rm'), (444, 'stands in', 'lm'))]; line([(X * Q, (Y + 18) * Q), ((X + colw - 50) * Q, (Y + 18) * Q)], HAIR, 1.5)
    for j, r in enumerate(rows[i * n:(i + 1) * n]):
        yy = (Y + 44 + j * 33) * Q; text((X * Q, yy), r[0], 21, INK, 'lm', True); text(((X + 318) * Q, yy), r[1], 20, INK, 'rm'); text(((X + 420) * Q, yy), '%g : 1' % r[2] if r[2] else '', 21, INK, 'rm'); text(((X + 444) * Q, yy), FORM[r[3]], 20, INK, 'lm')
im = im.resize((W, Hh), Image.LANCZOS); im.save(out); print(out, im.size, len(rows) - 1, 'exhibits')

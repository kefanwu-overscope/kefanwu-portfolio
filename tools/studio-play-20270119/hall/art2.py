"""python art2.py <out folder>: everything printed or shown on a screen in the second hall, drawn here: cabinet sides, carpet, walls, screens.
Simple shapes of our own: cones and track, disc, balls, torch, strings, vine, layers, points. Nothing downloaded."""
import sys, os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from layout2 import line_points
O = sys.argv[1]; os.makedirs(O, exist_ok=True); Q = 2
CAR = '../pictures/car/'; PIC = '../pictures/'
A = dict(k=(9, 9, 16), cy=(0, 214, 255), re=(255, 36, 52), ye=(255, 210, 0), or_=(255, 112, 0), gr=(24, 232, 120), wh=(245, 246, 250), bl=(18, 60, 255))
B = dict(k=(240, 242, 244), cy=(0, 178, 230), re=(228, 30, 14), ye=(255, 200, 0), or_=(255, 104, 0), gr=(104, 204, 20), wh=(28, 30, 36), bl=(0, 104, 226))
C = dict(k=(250, 228, 186), cy=(16, 138, 134), re=(204, 40, 24), ye=(246, 176, 30), or_=(232, 100, 22), gr=(110, 140, 40), wh=(250, 232, 196), bl=(22, 86, 110))
# machine -> three colours: main, second, third
SCHEME = dict(steering=('or_', 'cy', 'ye'), brakeSim=('re', 'ye', 'or_'), weld=('bl', 'cy', 'ye'), carbonSeat=('ye', 're', 'or_'), telecaster=('re', 'cy', 'ye'), education=('cy', 'ye', 're'), scanner=('gr', 'cy', 'ye'),
              lineFollower=('ye', 're', 'cy'), vineRobot=('gr', 'ye', 'or_'), materialTest=('re', 'ye', 'cy'), pool=('gr', 'ye', 're'), prize=('cy', 'ye', 're'),
              drive=('bl', 'or_', 'cy'), ride=('cy', 're', 'ye'), javelin=('or_', 'cy', 'ye'),
              aura=('cy', 'ye', 're'), seat=('or_', 'cy', 'ye'), ftc=('re', 'ye', 'cy'))


def icon(d, key, cx, cy, s, a, b, c, ink):
    """one flat sign of what the machine is about, s = half its size"""
    P = lambda *q: [(cx + u * s, cy + v * s) for u, v in q]; L = lambda q, col, w: d.line(P(*q), fill=col, width=max(1, int(w * s)), joint='curve'); E = lambda u, v, r, col, w=0: d.ellipse([cx + (u - r) * s, cy + (v - r) * s, cx + (u + r) * s, cy + (v + r) * s], **(dict(outline=col, width=int(w * s)) if w else dict(fill=col)))
    if key == 'steering':
        for u, k, col in ((-.62, .62, a), (.62, .62, a), (0, 1, a)):
            d.polygon(P((u - .42 * k, .8), (u - .07 * k, .8 - 1.45 * k), (u + .07 * k, .8 - 1.45 * k), (u + .42 * k, .8)), fill=col); d.polygon(P((u - .27 * k, .8 - .62 * k), (u - .185 * k, .8 - .97 * k), (u + .185 * k, .8 - .97 * k), (u + .27 * k, .8 - .62 * k)), fill=ink); d.rectangle([*P((u - .52 * k, .78))[0], *P((u + .52 * k, .92))[0]], fill=col)
    elif key == 'brakeSim':
        E(0, 0, 1, a); E(0, 0, .42, ink); E(0, 0, .30, b)
        for i in range(12): t = i * math.pi / 6; E(.72 * math.cos(t), .72 * math.sin(t), .085, ink); E(.55 * math.cos(t + .26), .55 * math.sin(t + .26), .06, ink)
        for i in range(3): L([(1.12 + i * .17, -.55 + i * .1), (1.12 + i * .17, .55 - i * .1)], b, .07)
    elif key == 'weld':
        for i in range(9): E(-.98 + i * .205, .55, .215, ink); E(-.98 + i * .205, .55, .178, a if i < 8 else b)      # a bead like scales, no rings
        d.polygon(P((.62, .30), (1.0, -.75), (1.22, -.66), (.76, .34)), fill=c)
        for i in range(9): t = math.pi * (1.05 + i * .11); L([(.67 + .30 * math.cos(t), .50 + .30 * math.sin(t)), (.67 + (.62 if i % 2 else .85) * math.cos(t), .50 + (.62 if i % 2 else .85) * math.sin(t))], b, .06)
    elif key == 'carbonSeat':
        for i in range(4): v = .55 - i * .38; d.polygon(P((-1, v), (0, v - .42), (1, v), (0, v + .42)), fill=(a, ink, b, ink)[i]); L([(-1, v), (0, v + .42), (1, v)], c, .05)
    elif key in ('telecaster', 'education'):
        n = 6
        for i in range(n): t = -.75 + i * 1.5 / (n - 1); L([(-1.1 + j * .055, t + (.10 * math.sin(j * .5 + i) * math.sin(math.pi * j / 40) if key == 'education' else 0)) for j in range(41)], (a, b, c)[i % 3], .05 + .012 * i)
        for u, v, col in ((-.4, -.45, a), (.15, .15, b), (.62, -.15, c)) if key == 'telecaster' else (): E(u, v, .2, col); E(u, v, .10, ink)
    elif key == 'scanner':
        for i in range(260): t = random.Random(i).random() * 6.283; r = random.Random(i + 999).random() ** .5; v = .5 * math.sin(3 * t) * r; E(1.05 * r * math.cos(t), .55 * r * math.sin(t) + v * .5, .025 + .02 * r, (a, b, c)[int((v + .5) * 2.99)])
    elif key == 'lineFollower':
        L([(-1.05 + i * .035, .55 * math.sin(i * .16) * math.cos(i * .05)) for i in range(61)], ink if ink != a and sum(ink) > 60 else b if ink == a else (245, 246, 250), .20); d.rounded_rectangle([*P((-.28, -.62))[0], *P((.34, -.18))[0]], int(.08 * s), fill=a); E(-.18, -.64, .12, c); E(.24, -.64, .12, c); E(-.18, -.16, .12, c); E(.24, -.16, .12, c)
    elif key == 'vineRobot':
        L([(-1.0, 0), (.92, 0)], a, .36); E(.92, 0, .18, b); [E(-.80 + i * .24, 0, .055, ink) for i in range(5)]      # the vine grows straight, never in a curve
        for u, t in ((-.45, -1), (.15, 1), (.62, -1)): d.polygon(P((u - .17, t * .72), (u + .17, t * .72), (u, t * .26)), fill=c)
    elif key == 'materialTest':
        d.polygon(P((-.45, -1), (.45, -1), (.45, -.62), (.13, -.28), (.13, .28), (.45, .62), (.45, 1), (-.45, 1), (-.45, .62), (-.13, .28), (-.13, -.28), (-.45, -.62)), fill=a)
        for t in (-1, 1): d.polygon(P((.78, t * .25), (1.12, t * .25), (.95, t * .85)), fill=b); d.polygon(P((-.78, t * .25), (-1.12, t * .25), (-.95, t * .85)), fill=b)
    elif key == 'pool':
        for u, v, col in ((0, -.55, b), (-.38, .1, a), (.38, .1, c), (-.76, .75, c), (0, .75, b), (.76, .75, a)): E(u, v, .36, col); E(u - .08, v - .08, .15, (255, 255, 255))

    elif key == 'drive':      # a road that runs to a low sun
        d.pieslice([*P((-.62, -.92))[0], *P((.62, .32))[0]], 180, 360, fill=b); d.polygon(P((-.10, -.24), (.10, -.24), (1.05, .95), (-1.05, .95)), fill=a); [d.polygon(P((-.020 - v * .05, -.20 + v), (.020 + v * .05, -.20 + v), (.03 + v * .09, -.06 + v * 1.16), (-.03 - v * .09, -.06 + v * 1.16)), fill=ink) for v in (0, .28, .66)]
    elif key == 'ride':       # half warm, half cold: a sun and a flake share one ring
        d.pieslice([*P((-1, -1))[0], *P((1, 1))[0]], 90, 270, fill=b); d.pieslice([*P((-1, -1))[0], *P((1, 1))[0]], -90, 90, fill=a)
        for i in range(-2, 3): t = math.pi + i * math.pi / 5; L([(.50 * math.cos(t) - .08, .50 * math.sin(t)), (.80 * math.cos(t) - .08, .80 * math.sin(t))], (255, 255, 255), .07)
        d.pieslice([*P((-.46, -.38))[0], *P((.30, .38))[0]], 90, 270, fill=(255, 255, 255))
        for i in range(-1, 2): t = i * math.pi / 3; L([(.10, 0), (.10 + .72 * math.cos(t), .72 * math.sin(t))], ink, .07); [L([(.10 + .48 * math.cos(t), .48 * math.sin(t)), (.10 + .48 * math.cos(t) + .20 * math.cos(t + q), .48 * math.sin(t) + .20 * math.sin(t + q))], ink, .06) for q in (-.8, .8)]
    elif key == 'javelin':    # the aircraft rises through a flat ring, its rows of thrust below; no star in a circle
        r = lambda x0, x1: [(.98 * math.cos(t * math.pi / 60), -.10 + .30 * math.sin(t * math.pi / 60)) for t in range(x0, x1 + 1)]; L(r(60, 120), a, .11)
        d.polygon(P((0, -1.12), (.13, -.78), (.13, .24), (.32, .58), (.10, .50), (0, .62), (-.10, .50), (-.32, .58), (-.13, .24), (-.13, -.78)), fill=a); [d.polygon(P((s * .10, -.44), (s * .56, -.24), (s * .56, -.10), (s * .10, -.10)), fill=a) for s in (-1, 1)]; [L([(s * .56 - .17, -.30), (s * .56 + .17, -.30)], b, .05) for s in (-1, 1)]
        L(r(-2, 62), ink, .19); L(r(0, 60), b, .11); [L([(-.34 + k * .06, .98 + k * .20), (0, .80 + k * .20), (.34 - k * .06, .98 + k * .20)], (b, c, a)[k], .08) for k in range(2)]
    elif key == 'aura':       # a load on a low robot, and it may drive off to either side
        d.polygon(P((-.52, -.92), (.52, -.92), (.52, .06), (-.52, .06)), fill=b); L([(-.52, -.43), (.52, -.43)], ink, .07); L([(0, -.92), (0, .06)], ink, .07); d.polygon(P((-.92, .16), (.92, .16), (.92, .44), (-.92, .44)), fill=a)
        for u in (-.58, .58): E(u, .60, .27, a); E(u, .60, .12, ink)
        for s in (-1, 1): d.polygon(P((s * 1.30, -.10), (s * .98, -.32), (s * .98, .12)), fill=c)
    elif key == 'seat':       # a sheet and the line it bends along
        d.polygon(P((-1.05, .62), (.10, .62), (.10, .82), (-1.05, .82)), fill=a); d.polygon(P((.02, .72), (.62, -.86), (.82, -.78), (.20, .84)), fill=a); [L([(.10 + i * .20, .72), (.20 + i * .20, .72)], a, .06) for i in range(1, 5)]
        L([(.10 + .78 * math.cos(-i * .11), .66 + .78 * math.sin(-i * .11)) for i in range(1, 10)], b, .10); t = -9.6 * .11; u, v = .10 + .78 * math.cos(t), .66 + .78 * math.sin(t); d.polygon(P((u + .20, v + .05), (u - .12, v + .13), (u - .04, v - .20)), fill=b); E(-.62, .72, .06, ink); E(-.24, .72, .06, ink)
    elif key == 'ftc':        # three poles, cones on them, the top one counts
        for u, h, n, col in ((-.72, .55, 1, b), (0, 1.55, 3, a), (.72, 1.05, 2, b)):
            L([(u, .86), (u, .86 - h)], c, .07)
            for i in range(n): z = .86 - i * .30; d.polygon(P((u - .31, z), (u + .31, z), (u + .07, z - .50), (u - .07, z - .50)), fill=col); L([(u - .31, z - .02), (u + .31, z - .02)], ink, .05)
        L([(-1.12, .93), (1.12, .93)], a, .10)


def side(theme, key, out, W=768, H=1536):
    """the cabinet side: 1.2 m x 2.4 m, front edge left"""
    p = dict(A=A, B=B, C=C)[theme]; a, b, c = [p[k] for k in SCHEME[key]]; W, H = W * Q, H * Q
    if theme == 'A':
        im = Image.new('RGB', (W, H), p['k']); d = ImageDraw.Draw(im)
        for i, col in enumerate((a, b, c)): t = i * .10; d.polygon([(0, H * (.60 + t)), (W * .55, H * (.36 + t)), (W * .55, H * (.44 + t * .8)), (W, H * (.16 + t)), (W, H * (.215 + t)), (W * .47, H * (.515 + t * .8)), (W * .47, H * (.435 + t)), (0, H * (.655 + t))], fill=col)      # three lightning bands
        for i in range(9): y = H * (.03 + i * .017); d.line([(0, y), (W, y)], fill=[a, b, c][i % 3], width=int(H * .0035))
        for i in range(11): x = W * i / 10; d.line([(W / 2 + (x - W / 2) * .55, H * .885), (W / 2 + (x - W / 2) * 1.7, H)], fill=b, width=4)      # a grid that runs away below
        for i in range(5): y = H * (.885 + .115 * (i / 4.4) ** 1.7); d.line([(0, y), (W, y)], fill=b, width=4)
        icon(d, key, W * .60, H * .765, W * .27, a, b, c, p['k'])
    elif theme == 'B':
        im = Image.new('RGB', (W, H), p['k']); d = ImageDraw.Draw(im); d.polygon([(0, H * .30), (W, H * .02), (W, H), (0, H)], fill=a); d.polygon([(0, H * .30), (W, H * .02), (W, H * .10), (0, H * .38)], fill=b); d.polygon([(0, H * .405), (W, H * .125), (W, H * .145), (0, H * .425)], fill=p['k'])
        icon(d, key, W * .55, H * .70, W * .32, (255, 255, 255), b if b != a else c, c, a)
    else:
        im = Image.new('RGB', (W, H), a); d = ImageDraw.Draw(im); cr = p['wh']; cx, cy = W * .02, H * .985
        for i, col in enumerate((cr, b, c, cr, p['re'] if a != p['re'] else p['cy'])): r = W * (1.02 - i * .155); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
        r = W * .245; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=a)
        for i, col in enumerate((cr, b, c)): w = W * .085; x0 = W * (.98 - i * .115); d.line([(x0, 0), (x0, H * (.36 - i * .035))], fill=col, width=int(w)); 
        icon(d, key, W * .58, H * .505, W * .22, cr, b, c, (74, 32, 18))
    im.resize((W // Q, H // Q), Image.LANCZOS).save(out, quality=94)


def front(theme, key, out, W=1024, H=640):
    """the lower front: 1.8 m x 1.1 m"""
    p = dict(A=A, B=B, C=C)[theme]; a, b, c = [p[k] for k in SCHEME[key]]; W, H = W * Q, H * Q; im = Image.new('RGB', (W, H), p['k'] if theme != 'C' else a); d = ImageDraw.Draw(im)
    if theme == 'A':
        for i, col in enumerate((a, b, c)): t = i * .075; d.line([(0, H * (.30 + t)), (W * .30, H * (.30 + t)), (W * .42, H * (.62 + t)), (W * .58, H * (.62 + t)), (W * .70, H * (.30 + t)), (W, H * (.30 + t))], fill=col, width=int(H * .040), joint='curve')
        icon(d, key, W * .5, H * .33, H * .22, a, b, c, p['k'])
    elif theme == 'B': d.rectangle([0, H * .42, W, H], fill=a); d.rectangle([0, H * .34, W, H * .42], fill=b); icon(d, key, W * .5, H * .68, H * .24, (255, 255, 255), b, c, a)
    else:
        cr = p['wh']
        for i, col in enumerate((cr, b, c, cr)): r = H * (.86 - i * .15); d.ellipse([W / 2 - r, H * .98 - r, W / 2 + r, H * .98 + r], fill=col)
        icon(d, key, W * .5, H * .74, H * .17, a if a != cr else b, b, c, (74, 32, 18))
    im.resize((W // Q, H // Q), Image.LANCZOS).save(out, quality=94)


def carpet(out, n=2048):
    """black light carpet: rings, triangles, bars, zigzags and dots thrown on near-black, tiles without a seam"""
    r = random.Random(11); N = n * Q; im = Image.new('RGB', (N, N), (7, 7, 20)); d = ImageDraw.Draw(im); cols = [A['cy'], A['re'], A['ye'], A['or_'], A['gr'], A['bl']]; done = []
    for size, count in ((.075, 26), (.045, 60), (.016, 260)):
        for _ in range(count * 30):
            if count <= 0: break
            x, y = r.random(), r.random()
            if any(min(abs(x - u), 1 - abs(x - u)) ** 2 + min(abs(y - v), 1 - abs(y - v)) ** 2 < (size + s) ** 2 * 1.05 for u, v, s in done): continue
            done.append((x, y, size)); count -= 1; k, col, t = r.randrange(5) if size > .02 else 5, r.choice(cols), r.random() * 6.28; w = max(3, int(size * N * .17))
            for ox in (-1, 0, 1):
                for oy in (-1, 0, 1):
                    X, Y, S = (x + ox) * N, (y + oy) * N, size * N
                    if not (-S < X < N + S and -S < Y < N + S): continue
                    R = lambda u, v: (X + S * (u * math.cos(t) - v * math.sin(t)), Y + S * (u * math.sin(t) + v * math.cos(t)))
                    if k == 0: d.ellipse([X - S * .8, Y - S * .8, X + S * .8, Y + S * .8], outline=col, width=w)
                    elif k == 1: q = [R(.9 * math.cos(i * 2.094), .9 * math.sin(i * 2.094)) for i in range(3)]; d.line(q + q[:2], fill=col, width=w, joint='curve')
                    elif k == 2: d.line([R(-1 + i * .33, .34 * (-1) ** i) for i in range(7)], fill=col, width=w, joint='curve')
                    elif k == 3: [d.line([R(-.8, v), R(.8, v)], fill=c2, width=int(w * .9)) for v, c2 in ((-.42, col), (0, r.choice(cols) if False else col), (.42, col))]
                    elif k == 4: d.arc([X - S * .85, Y - S * .85, X + S * .85, Y + S * .85], math.degrees(t), math.degrees(t) + 190, fill=col, width=w); d.ellipse([X - S * .3, Y - S * .3, X + S * .3, Y + S * .3], fill=col)
                    else: d.ellipse([X - S * .5, Y - S * .5, X + S * .5, Y + S * .5], fill=col)
    im.resize((n, n), Image.LANCZOS).save(out, quality=93)


def wall_c(out, flip=False, W=4096, H=900):
    """a painted wall of the seventies: five bands run along it, dip, and climb to the ceiling. 20 m x 4.4 m"""
    W2, H2 = W, H * Q; W2 *= Q; im = Image.new('RGB', (W2, H2), C['k']); d = ImageDraw.Draw(im); cols = [C['re'], C['or_'], C['ye'], C['cy'], C['bl']]; w = H2 * .085
    for i, col in enumerate(cols):
        o = i * w; pts = [(-50, H2 * .30 + o)]
        def bend(cx, cy, r, a0, a1): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / 40)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / 40))) for k in range(41)]
        r0 = H2 * .62 - o; pts += bend(W2 * .30, H2 * .30 + o + r0, r0, -90, -12)
        x1, y1 = pts[-1]; r1 = H2 * .20 + o; a = math.radians(-12); cx, cy = x1 + r1 * math.cos(a), y1 + r1 * math.sin(a); pts += [(cx - r1 * math.cos(math.radians(t)) , cy - r1 * math.sin(math.radians(t))) for t in [-12 - k * 4.0 for k in range(20)]]
        X, Y = pts[-1]; pts += [(X + W2 * .20, Y), (W2 + 50, Y)]; d.line(pts, fill=col, width=int(w * 1.02), joint='curve')
    for i, col in enumerate(cols): r = H2 * (.42 - i * .075); d.ellipse([W2 * .80 - r, H2 * .47 - r, W2 * .80 + r, H2 * .47 + r], fill=col)
    im = im.resize((W, H), Image.LANCZOS); (im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im).save(out, quality=93)


def cut_car(name):
    """the new car freed from its grey studio: dark or coloured is car, light grey is studio"""
    im = np.asarray(Image.open(CAR + name).convert('RGB')).astype(float) / 255; mx, mn = im.max(2), im.min(2); sat = (mx - mn) / np.maximum(mx, .01); m = np.clip((.50 - mx) * 9, 0, 1); m = np.maximum(m, np.clip((sat - .10) * 9, 0, 1)); m[:int(im.shape[0] * .15)] = 0
    a = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8)); r = Image.open(CAR + name).convert('RGB'); r.putalpha(a); return r.crop(a.point(lambda v: 255 if v > 60 else 0).getbbox())


def race(out, kind, W=1600, H=800):
    """a still of the race game: evening sky, asphalt, the new car; cones for CONE RUSH, kerbs for HOT LAP"""
    y0 = int(H * .40); yy, xx = np.mgrid[0:H, 0:W]; sky0, sky1 = (np.array(q, float) for q in (((24, 92, 190), (255, 170, 70)) if kind == 'cone' else ((40, 30, 80), (255, 92, 40)))); t = np.clip(yy / y0, 0, 1)[..., None] ** 1.5; im = sky0 * (1 - t) + sky1 * t
    g = np.random.default_rng(4).normal(0, 1, (H, W)); depth = np.clip((yy - y0) / (H - y0), 1e-3, 1); road = 58 + 34 * depth + g * (2 + 7 * depth); x = (xx - W / 2) / (depth * W * .95 + 14); bend = (0 if kind == 'cone' else .55) * (1 - depth) ** 2; x = x - bend; r3 = np.stack([road, road, road * 1.05], 2)
    grass = np.stack([34 + 20 * depth + g * 4, 92 + 40 * depth + g * 6, 40 + 10 * depth], 2); wide = 9 if kind == 'cone' else .62; ground = np.where((np.abs(x) < wide)[..., None], r3, grass); z = 1 / depth
    if kind != 'cone': k = (np.abs(np.abs(x) - .66) < .055); s = (np.floor(z * 2.2) % 2)[..., None]; ground = np.where(k[..., None], np.where(s > 0, np.array([228, 28, 34.]), np.array([238, 238, 238.])), ground); ln = (np.abs(x) < .008) & (np.floor(z * 1.4) % 2 > 0); ground[ln] = 235
    im = np.where((yy >= y0)[..., None], ground, im); im = Image.fromarray(np.clip(im, 0, 255).astype('uint8')); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(26): u = i * 67 + (i * 37 % 23); h = 10 + (i * 53 % 31); d.ellipse([u - 45, y0 - h, u + 45, y0 + 24], fill=(16, 46, 40, 255))
    d.rectangle([0, y0 - 2, W, y0 + 3], fill=(20, 50, 44, 255))
    if kind == 'cone':
        for u, dp in ((-2.3, .10), (1.9, .13), (-1.55, .17), (1.35, .23), (-1.05, .31), (1.02, .44), (-.86, .62), (.80, .86)):
            s = 175 * dp + 6; cx, cy = W / 2 + u * (dp * W * .62 + 10), y0 + dp * (H - y0); d.ellipse([cx - s * .8, cy - s * .10, cx + s * 1.3, cy + s * .16], fill=(0, 0, 0, 90)); d.polygon([(cx - s * .42, cy), (cx - s * .07, cy - s * 1.55), (cx + s * .07, cy - s * 1.55), (cx + s * .42, cy)], fill=(255, 92, 10)); d.polygon([(cx - s * .29, cy - s * .55), (cx - s * .19, cy - s), (cx + s * .19, cy - s), (cx + s * .29, cy - s * .55)], fill=(250, 250, 246)); d.rectangle([cx - s * .52, cy - s * .06, cx + s * .52, cy + s * .05], fill=(210, 70, 6))
    car = cut_car('stage1-chase.png' if kind != 'cone' else 'stage1-rear34.png'); s = H * (.62 if kind != 'cone' else .66) / car.height; car = car.resize((int(car.width * s), int(car.height * s)), Image.LANCZOS); cx, cy = W // 2, int(H * .955); sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).ellipse([cx - car.width * .54, cy - car.height * .20, cx + car.width * .54, cy + car.height * .06], fill=190); im.paste((8, 8, 10), (0, 0), sh.filter(ImageFilter.GaussianBlur(16))); im.paste(car, (cx - car.width // 2, cy - car.height), car)
    if kind != 'cone':
        d = ImageDraw.Draw(im); X = int(W * .93)      # the disc's temperature, the one thing to watch
        for i in range(20): v = i / 19; col = (40, 120 + int(100 * v), 255) if v < .35 else (30, 220, 90) if v < .7 else (255, int(150 * (1 - v) * 3), 20); d.rectangle([X, int(H * (.90 - v * .78)), X + 44, int(H * (.90 - v * .78)) + 22], fill=col if v < .62 else tuple(q // 4 for q in col))
        d.polygon([(X - 34, int(H * (.90 - .60 * .78)) - 14), (X - 6, int(H * (.90 - .60 * .78)) + 6), (X - 34, int(H * (.90 - .60 * .78)) + 26)], fill=(255, 255, 255))
    im.save(out, quality=94)



def hud(out, src, name):
    """a stand-in for the race interface: the picture fills the screen, a few large slanted figures in the corners, thin dark glass behind them"""
    import json; from PIL import ImageEnhance
    S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'strokes.json'))); im = Image.open(src).convert('RGB'); im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.42)).enhance(1.06); W, H = im.size; k = 2; L = Image.new('RGBA', (W * k, H * k), (0, 0, 0, 0)); d = ImageDraw.Draw(L); u = H * k / 100; wh, cy, re, ye, dk = (255, 255, 255, 255), (0, 214, 255, 255), (255, 44, 52, 255), (255, 214, 0, 255), (6, 10, 18, 150)
    slab = lambda x, y, w, h, c: d.polygon([(x + h * .22, y), (x + w + h * .22, y), (x + w, y + h), (x, y + h)], fill=c)
    def text(t, x, y, h, c=wh, pen=.15, right=False):
        s = h / 100; w = sum(S[q][0] + 26 for q in t) * s; x = x - w if right else x; r = pen * h / 2
        for q in t:
            for l in S[q][1]: p = [(x + a * s + (100 - b) * s * .22, y + b * s) for a, b in l]; d.line(p, fill=c, width=int(2 * r), joint='curve'); [d.ellipse([a - r, b - r, a + r, b + r], fill=c) for a, b in p]
            x += (S[q][0] + 26) * s
        return w
    m = 4 * u; X = W * k
    if name in ('cone', 'lap', 'send'):
        slab(m, m, 34 * u, 11 * u, dk); slab(m, m, 1.6 * u, 11 * u, cy); text('0:31.4' if name == 'cone' else '1:07.8' if name == 'lap' else '2:16.0', m + 5 * u, m + 2.6 * u, 5.8 * u)
        n = {'cone': '64', 'lap': '88', 'send': '71'}[name]; text(n, X - m - 2 * u, H * k - 23 * u, 13 * u, right=True); [slab(X - m - 39 * u + i * 1.95 * u, H * k - 7.4 * u, 1.35 * u, 3.4 * u, (cy if i < 11 else ye if i < 14 else re) if i < 13 else (255, 255, 255, 70)) for i in range(19)]
    if name == 'cone': [d.polygon([(X - m - (5 + i * 6) * u, m + 1.2 * u), (X - m - (3.2 + i * 6) * u, m + 9 * u), (X - m - (8.2 + i * 6) * u, m + 9 * u), (X - m - (6.4 + i * 6) * u, m + 1.2 * u)], fill=(255, 112, 0, 255) if i < 3 else (255, 255, 255, 80)) for i in range(5)]
    if name == 'lap':      # the one thing to watch: how hot the disc is
        cx, cy_, r = m + 13 * u, H * k - m - 12 * u, 11 * u; d.ellipse([cx - r - 2 * u, cy_ - r - 2 * u, cx + r + 2 * u, cy_ + r + 2 * u], fill=dk)
        for i in range(26): a = math.radians(140 + i * 10.4); c = cy if i < 9 else (40, 230, 110, 255) if i < 17 else re; c = c if i < 15 else (*c[:3], 70); d.line([(cx + (r - 2.4 * u) * math.cos(a), cy_ + (r - 2.4 * u) * math.sin(a)), (cx + (r + .3 * u) * math.cos(a), cy_ + (r + .3 * u) * math.sin(a))], fill=c, width=int(1.5 * u))
        d.ellipse([cx - 5.4 * u, cy_ - 5.4 * u, cx + 5.4 * u, cy_ + 5.4 * u], outline=wh, width=int(1.7 * u)); [d.ellipse([cx + 3.4 * u * math.cos(q) - .55 * u, cy_ + 3.4 * u * math.sin(q) - .55 * u, cx + 3.4 * u * math.cos(q) + .55 * u, cy_ + 3.4 * u * math.sin(q) + .55 * u], fill=wh) for q in [i * math.pi / 3 for i in range(6)]]
    if name in ('lap', 'send'):      # the course as a line, the car a dot on it
        p = [(X - m - 14 * u + 11 * u * math.cos(t) * (1 + .28 * math.sin(2 * t)), m + 11 * u + 8.5 * u * math.sin(t) * (1 + .35 * math.cos(3 * t))) for t in [i * math.pi / 60 for i in range(121)]]; d.line(p, fill=(0, 0, 0, 130), width=int(2.4 * u), joint='curve'); d.line(p, fill=wh, width=int(1.1 * u), joint='curve'); q = p[34]; d.ellipse([q[0] - 1.6 * u, q[1] - 1.6 * u, q[0] + 1.6 * u, q[1] + 1.6 * u], fill=re)
    if name == 'jet': slab(m, m, 24 * u, 11 * u, dk); slab(m, m, 1.6 * u, 11 * u, cy); text('4/9', m + 5 * u, m + 2.6 * u, 5.8 * u); text('0:42.7', X - m - 2 * u, m + 2.6 * u, 5.8 * u, right=True); [slab(X - m - 5 * u, H * k - m - (3 + i * 3.4) * u, 5 * u, 2.4 * u, ((255, 150, 0, 255) if i < 7 else (255, 255, 255, 80))) for i in range(11)]
    if name == 'ride':     # too cold on the left, too warm on the right, the rider's own heat between
        n = 27; x0 = X / 2 - n * 2.1 * u / 2; [slab(x0 + i * 2.1 * u, H * k - m - 3.2 * u, 1.5 * u, 3.4 * u, tuple(int(a + (b - a) * abs(2 * i / (n - 1) - 1) ** .8) for a, b in zip((255, 255, 255), (20, 130, 255) if i < n / 2 else (255, 40, 40))) + (255 if abs(i - 17) < 2 else 205,)) for i in range(n)]; x = x0 + 17.4 * 2.1 * u; d.polygon([(x - 2 * u, H * k - m - 8 * u), (x + 2.6 * u, H * k - m - 8 * u), (x, H * k - m - 4.4 * u)], fill=wh); slab(m, m, 34 * u, 11 * u, dk); slab(m, m, 1.6 * u, 11 * u, ye); text('1:24.0', m + 5 * u, m + 2.6 * u, 5.8 * u)
    im.paste(L.convert('RGB').resize((W, H), Image.LANCZOS), (0, 0), L.getchannel('A').resize((W, H), Image.LANCZOS)); im.save(out, quality=93)


def strings(out, W=900, H=1000):
    """STRING THEORY: six strings swing in six colours, one is being struck"""
    im = np.zeros((H, W, 3)); yy, xx = np.mgrid[0:H, 0:W]; im += np.array([6, 9, 22.]); cols = [(255, 40, 60), (255, 130, 0), (255, 220, 0), (30, 230, 110), (0, 200, 255), (60, 110, 255)]
    for i, c in enumerate(cols):
        amp = (8, 30, 12, 46, 16, 9)[i]; n = i % 3 + 1; x0 = W * (.14 + i * .144)
        for s in np.linspace(-1, 1, 15): x = x0 + amp * s * np.sin(math.pi * n * yy / H); k = np.exp(-((xx - x) / (2.2 + .25 * (5 - i))) ** 2)[..., None]; im += k * np.array(c) * (.20 + .5 * abs(s) ** 6)
        im += np.exp(-np.abs(xx - x0) / 34)[..., None] * np.array(c) * .10
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(out, quality=94)


def gems(out, W=1200, H=1500):
    """FRET NOT: a fretboard running towards you, notes to press in five colours"""
    im = Image.new('RGB', (W * Q, H * Q), (8, 8, 18)); d = ImageDraw.Draw(im); w, h = W * Q, H * Q; cols = [(20, 220, 100), (255, 40, 52), (255, 214, 0), (0, 150, 255), (255, 120, 0)]; X = lambda u, v: w / 2 + (u - .5) * w * (.30 + .62 * v); Y = lambda v: h * (.02 + .96 * v ** 1.6)
    d.polygon([(X(0, 0), Y(0)), (X(1, 0), Y(0)), (X(1, 1), Y(1)), (X(0, 1), Y(1))], fill=(30, 18, 14))
    for i in range(11): v = i / 10; d.line([(X(0, v), Y(v)), (X(1, v), Y(v))], fill=(190, 190, 200), width=int(4 + 10 * v))
    for i in range(6): d.line([(X(i / 5, 0), Y(0)), (X(i / 5, 1), Y(1))], fill=(235, 220, 170), width=5 + i)
    for u, v in ((0, .10), (2, .16), (4, .26), (1, .33), (3, .42), (0, .50), (4, .56), (2, .66), (1, .78), (3, .80), (0, .92), (2, .95)):
        r = w * (.028 + .040 * v); x, y = X((u + .5) / 5, v), Y(v); c = cols[u]; d.ellipse([x - r * 1.25, y - r * .72, x + r * 1.25, y + r * .72], fill=(255, 255, 255)); d.ellipse([x - r * 1.08, y - r * .60, x + r * 1.08, y + r * .60], fill=c); d.ellipse([x - r * .5, y - r * .30, x + r * .5, y + r * .20], fill=tuple(min(255, q + 90) for q in c))
    im.resize((W, H), Image.LANCZOS).save(out, quality=94)


def track(out, W=1000, H=1800):
    """the top of DRAW THE LINE: a winding black line on white, a red and a blue bay at the ends"""
    w, h = W * Q, H * Q; im = Image.new('RGB', (w, h), (244, 244, 240)); d = ImageDraw.Draw(im)
    for i in range(1, 10): d.line([(w * i / 10, 0), (w * i / 10, h)], fill=(222, 224, 226), width=3)
    for i in range(1, 18): d.line([(0, h * i / 18), (w, h * i / 18)], fill=(222, 224, 226), width=3)
    pts = line_points()
    q = [(x * w, y * h) for x, y in pts]; d.line(q + q[:3], fill=(12, 12, 14), width=int(w * .045), joint='curve'); [d.ellipse([x - w * .0222, y - w * .0222, x + w * .0222, y + w * .0222], fill=(12, 12, 14)) for x, y in q]
    im.resize((W, H), Image.LANCZOS).save(out, quality=94)


def road(out, k=700):
    """the print under HOLD THE LINE: a white road with the black line on a coloured field, 2.5 x 1.5 m"""
    from hall_layout import track_points, ROAD
    w, h = int(2.5 * k), int(1.5 * k); im = Image.new('RGB', (w * Q, h * Q), (0, 92, 200)); d = ImageDraw.Draw(im); K = k * Q; P = [((x + 1.25) * K, (.75 - y) * K) for x, y in track_points()]
    for i in range(-30, 60): d.line([(i * .09 * K, 0), (i * .09 * K + h * Q, h * Q)], fill=(0, 104, 218), width=int(.030 * K))
    def path(wd, col): d.line(P + P[:3], fill=col, width=int(wd * K), joint='curve'); [d.ellipse([x - wd * K / 2, y - wd * K / 2, x + wd * K / 2, y + wd * K / 2], fill=col) for x, y in P]
    path(ROAD + .02, (245, 246, 248)); path(ROAD - .03, (226, 228, 232)); path(.024, (10, 10, 12))
    x0, y0 = P[30]; [[d.rectangle([x0 + a * .034 * K, y0 + (b - 4) * .030 * K, x0 + (a + 1) * .034 * K, y0 + (b - 3) * .030 * K], fill=(12, 12, 14) if (a + b) % 2 else (250, 250, 250)) for a in range(3)] for b in range(8)]
    im.resize((w, h), Image.LANCZOS).save(out, quality=94)


if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[2] == 'hud': [hud(f'{O}/screen-{k}.jpg', f'{O}/raw-{k}.png', k) for k in ('cone', 'lap', 'send', 'jet', 'ride') if os.path.exists(f'{O}/raw-{k}.png')]
elif __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[2] != 'road': [(side('B', k, f'{O}/side-B-{k}.jpg'), front('B', k, f'{O}/front-B-{k}.jpg')) for k in sys.argv[2].split(',')]
elif __name__ == '__main__' and len(sys.argv) > 2: road(sys.argv[1] + '/road.jpg')
elif __name__ == '__main__':
    for t in 'ABC':
        for k in SCHEME: side(t, k, f'{O}/side-{t}-{k}.jpg'); front(t, k, f'{O}/front-{t}-{k}.jpg')
    carpet(f'{O}/carpet.jpg'); wall_c(f'{O}/wall-C-l.jpg'); wall_c(f'{O}/wall-C-r.jpg', True); race(f'{O}/screen-cone.jpg', 'cone'); race(f'{O}/screen-lap.jpg', 'lap'); strings(f'{O}/screen-strings.jpg'); gems(f'{O}/screen-gems.jpg'); track(f'{O}/track.jpg')
    ks = list(SCHEME); s = Image.new('RGB', (12 * 150, 3 * 310 + 420), (120, 120, 120))
    for r, t in enumerate('ABC'):
        for i, k in enumerate(ks): s.paste(Image.open(f'{O}/side-{t}-{k}.jpg').resize((146, 292)), (i * 150, r * 300))
    x = 0
    for n in ('carpet', 'screen-cone', 'screen-lap', 'screen-strings', 'screen-gems', 'track', 'wall-C-l'): im = Image.open(f'{O}/{n}.jpg'); w = int(im.width * 300 / im.height); s.paste(im.resize((w, 300)), (x, 930)); x += w + 6
    s.save(f'{O}/contact.png'); print('art done')

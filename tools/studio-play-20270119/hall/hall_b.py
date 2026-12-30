"""Project Arcade: an arcade built by a mechanical engineer. A machine has three parts: a lit marquee on top, the real part in the
middle where the screen would be, a control deck below. What is lit can be played or pressed; what is dark is furniture."""
import math, json, os
from mathutils import Matrix, Vector
from kit import *
import layout

CREAM, WARM, NEUTRAL, AMBER, RED = (1, .79, .52), (1, .74, .47), (1, .90, .78), (1, .45, .075), (1, .035, .012)
HERE = os.path.dirname(os.path.abspath(__file__))
blk = lambda: powder(col=(.0135, .0122, .0112), rough=.40)      # cabinet black, satin powder coat
drk = lambda: powder(col=(.024, .0222, .0205), rough=.44)       # folded sheet between the side panels
trim = lambda along='x': alu(col=(.56, .57, .58), rough=.30, along=along)
film_black = lambda: plain(col=(.0075, .006, .005), rough=.42)
oak = lambda along='x': timber(a=(.030, .0125, .0062), c=(.105, .046, .022), rough=.34, along=along)
H, D0, D1 = 2.36, -.56, .55
PLATES = {}      # key -> four corners of its name panel in the world


@material('marquee')
def marquee_face(n, b, out, hw=.6, hh=.13, power=1.):
    """opal acrylic lit from behind: even, brighter over the lamps, #F0D2A0 towards the edge. The eye sees the look sheet's cream (values found with
    test patches through the same tone curve), everything around is lit at about 2900 K"""
    q = n.new('ShaderNodeSeparateXYZ', Vector=obj(n)); u = n.math('ABSOLUTE', n.math('DIVIDE', q.outputs[0], hw)); v = n.math('ABSOLUTE', n.math('DIVIDE', q.outputs[2], hh))
    k = n.math('SUBTRACT', 1, n.math('MULTIPLY', n.math('SUBTRACT', 1, n.math('POWER', u, 5)), n.math('SUBTRACT', 1, n.math('POWER', v, 3)))); k = n.math('MAXIMUM', 0, n.math('MINIMUM', 1, k))
    spot = n.math('MULTIPLY', n.math('ADD', 1, n.math('COSINE', n.math('MULTIPLY', q.outputs[0], 2 * math.pi / .42))), .18)
    seen = n.math('MULTIPLY', n.math('ADD', n.math('SUBTRACT', 3.9, n.math('MULTIPLY', k, 2.35)), n.math('MULTIPLY', spot, 4)), power)
    e = n.new('ShaderNodeEmission'); n.set(e.inputs[0], n.mix(k, (1, .60, .205), (1, .52, .12))); n.set(e.inputs[1], seen)
    w = n.new('ShaderNodeEmission'); w.inputs[0].default_value = (1, .72, .44, 1); w.inputs[1].default_value = 2.6 * power
    lp = n.new('ShaderNodeLightPath'); m = n.new('ShaderNodeMixShader'); n.set(m.inputs[0], lp.outputs['Is Camera Ray']); n.set(m.inputs[1], w); n.set(m.inputs[2], e)
    g = n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .4; m2 = n.new('ShaderNodeMixShader'); m2.inputs[0].default_value = .02; n.set(m2.inputs[1], m); n.set(m2.inputs[2], g); n.t.links.new(m2.outputs[0], out.inputs[0])


def plate_at(M, keys, w, h):
    for i, k in enumerate(keys): c = w / len(keys); x = (i - (len(keys) - 1) / 2) * c; PLATES[k] = [M @ Vector((x + u * c / 2, -.006, v * h / 2)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def quad(a, c, b, n=16): return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]) for t in [i / n for i in range(n + 1)]]


def outline(form, w):
    """the side panel, cut in one simple curve: (y, z)"""
    if form == 'tall': return [(D1, .05, .03), (D1, H, .05), (-.36, H, .04)] + quad((-.46, 2.02), (.02, 1.96), (-.06, 1.30)) + quad((-.07, 1.20), (-.10, .62), (-.42, .50), 10)[1:] + [(-.44, .46, .02), (-.42, .05, .03)]
    if form == 'low': return [(.46, .05, .03), (.46, 1.50, .05), (-.34, 1.50, .04)] + quad((-.44, 1.20), (-.02, 1.16), (-.10, .62)) + quad((-.12, .50), (-.16, .16), (-.44, .10), 10)[1:] + [(-.45, .05, .01)]
    return [(D1, .05, .03), (D1, H, .05), (-.36, H, .04)] + quad((-.46, 2.02), (.04, 1.94), (-.07, 1.145)) + [(-.56, 1.025, .05), (-.575, .935, .045), (-.40, .05, .03)]


def lightbox(q, x, w, h, name, letter, power=1.):
    """one light box: opal face, black cut letters, a rounded brushed rim round it"""
    r = h * .11; o = [(x - w / 2, -h / 2), (x + w / 2, -h / 2), (x + w / 2, h / 2), (x - w / 2, h / 2)]; t = min(.020, h * .055)
    face = Part('f'); face.plate(rounded([(u - x, v) for u, v in o], r, 8), .008, (0, 0, 0), marquee_face(hw=w / 2, hh=h / 2, power=power), bevel=.001, plane='xz'); q.lit = getattr(q, 'lit', []) + [(x, face)]
    big = [(u + (t if u > x else -t) * .5, v + (t if v > 0 else -t) * .5) for u, v in o]; small = [(u - (t if u > x else -t) * .5, v - (t if v > 0 else -t) * .5) for u, v in o]
    q.plate(rounded(big, r + t * .5, 8), .030, (0, -.004, 0), trim(), holes=[rounded(small, r - t * .5, 8)], bevel=.0025, plane='xz')
    if name: sign(q, name, letter, (x, -.0065, 0), plain(col=(.0060, .0052, .0045), rough=.92), width=w - h * .45, thick=.0035)


def marquee(p, names, w, y, z, h=.262, tilt=.0, letter=.135, power=1.):
    """a light box for each name side by side"""
    n = len(names); cw = w / n; R = Matrix.Translation((0, y, z)) @ Matrix.Rotation(tilt, 4, 'X'); q = Part('m')
    for i, name in enumerate(names): lightbox(q, (i - (n - 1) / 2) * cw, cw - .022, h - .012, name, letter, power)
    for x, f in q.lit: LIT.append((f, p, R @ Matrix.Translation((x, 0, 0))))
    return p.extend(q, R)


LIT = []         # faces are objects of their own, so that each one's brightness follows its own middle
def place_lit(p, at=(0, 0, 0), turn=0.):
    M = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')
    for f, owner, m in [q for q in LIT if q[1] is p]:
        for me, mt, mm in f.bits:
            me = me.copy(); me.transform(mm); me.materials.clear(); me.materials.append(mt); o = bpy.data.objects.new('lit', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = M @ m
    LIT[:] = [q for q in LIT if q[1] is not p]


def art(key):
    """what is printed on the light panel behind the part: a drawing of the job, thin black lines; (u, v) around the panel's middle"""
    L = []
    if key == 'steering':
        L.append([(-.52 + i * .0104, .115 * math.sin(i * .0104 * math.pi / .13) - .10) for i in range(101)])
        for i in range(8): x = -.455 + i * .13; L.append([(x - .014, -.115), (x, -.075), (x + .014, -.115), (x - .014, -.115)])
    elif key == 'brakeSim':
        t = json.load(open(os.path.join(HERE, 'track.json'))); xs = [a for a, _ in t]; ys = [b for _, b in t]; s = min(1.02 / (max(xs) - min(xs)), .56 / (max(ys) - min(ys)))
        L.append([((a - (max(xs) + min(xs)) / 2) * s, (b - (max(ys) + min(ys)) / 2) * s) for a, b in t] + [((t[0][0] - (max(xs) + min(xs)) / 2) * s, (t[0][1] - (max(ys) + min(ys)) / 2) * s)])
    elif key == 'carbonSeat':
        for i in range(5): d = i * .045; L.append([(u, v) for u, v in rounded([(-.50 + d, -.28 + d), (.50 - d, -.28 + d), (.50 - d, .28 - d), (-.50 + d, .28 - d)], .08)] + [(-.42 + d * 0, -.28 + d)][:0])
    elif key == 'telecaster':
        for i in range(0, 23): x = .72 - 1.62 * (1 - 2 ** (-i / 12)); L.append([(x, -.31), (x, .31)])
    elif key == 'weld':
        L += [[(-.74, -.20), (.74, -.20)], [(-.74, -.27), (.74, -.27)], [(-.040, -.20), (-.040, .30)], [(.040, -.20), (.040, .30)], [(-.040, -.12), (-.09, -.16), (-.12, -.20)], [(.040, -.12), (.09, -.16), (.12, -.20)]]
    elif key == 'materialTest':
        g = [(-.10, .62), (.10, .62), (.10, .40), (.045, .26), (.045, -.26), (.10, -.40), (.10, -.62), (-.10, -.62), (-.10, -.40), (-.045, -.26), (-.045, .26), (-.10, .40), (-.10, .62)]; L += [[(u - .33, v) for u, v in g], [(-.33, .72), (-.33, -.72)]]
    return L


def machine(st, names):
    """the common base. returns (part, height the exhibit stands on)"""
    form, w = st['form'], st['w']; hw = w / 2; p = Part('machine_' + st['key']); side = outline(form, w); back, top = (.46, 1.50) if form == 'low' else (D1, H)
    z0 = {'tall': .50, 'low': .035}.get(form, 1.235)
    if form == 'tall': hole = [(.10, .62), (.44, .62), (.44, 1.93), (.07, 1.93), (.06, 1.75), (.08, 1.30)]
    elif form == 'low': hole = [(-.02, .20), (.36, .20), (.36, 1.08), (.02, 1.08), (.05, .7)]
    else: hole = [(.10, 1.31), (.46, 1.31), (.46, 1.94), (.06, 1.94), (.10, 1.72)]
    holes = [rounded(hole, .05)]
    for s in (-1, 1):
        x = s * hw; p.plate(side, .016, (x, 0, 0), blk(), holes=holes, bevel=.0025, plane='yz')
        ring = rounded(side, 0); m = Matrix.Scale(2.0, 4, (1, 0, 0))
        p.pipe([(0, y, z) for y, z in ring], .0052, trim('z'), at=(x, 0, 0), closed=True, seg=8, m=m)       # aluminium edge
        p.plate(rounded([(y + (.012 if y > .2 else -.012) * 0, z) for y, z in hole], .05), .004, (x - s * .012, 0, 0), glass(), bevel=0, plane='yz')
        pts = [(back - .05, .13), (back - .05, top * .38), (back - .05, top * .66), (back - .05, top - .06), (-.27, top - .06)] + ([] if form in ('low', 'tall') else [(-.32, .13), (-.38, .70), (-.47, .985), (-.10, 1.075), (.02, 1.255)])
        for y, z in pts: p.bolt((x + s * .008, y, z), 'x' if s > 0 else '-x', .013, trim('z'))
    iw = w - .020; led = st['w'] > 1.5
    p.box((iw, .012, top - .10), (0, back - .03, top / 2 + .02), drk(), .003)
    for sx in (-1, 1):
        for y in (-.30, back - .10): p.cyl(.028, .012, (sx * (hw - .10), y, 0), rubber(), bevel=.004); p.cyl(.009, .06, (sx * (hw - .10), y, .01), trim('z'), seg=16)
    p.box((iw, back + .36, .03), (0, (back - .40) / 2, .075 if form != 'low' else .020), drk(), .004)
    # head
    yb = -.36; p.box((iw, back - yb - .02, .016), (0, (back + yb) / 2, top - .014), blk(), .004)
    head = .335 if form != 'low' else .29; hz = top - head - .008; p.box((iw, back + .40, .018), (0, (back - .44) / 2, hz), blk(), .004)
    tilt = math.atan2(.10, .34); marquee(p, names, w - .030, -.418, top - head / 2 - .004, head - .055, tilt, .165 if form != 'low' else .140)
    p.box((iw - .20, .040, .010), (0, -.10, hz - .012), glow(col=NEUTRAL, power=5), .003)
    p.area((0, -.12, hz - .022), (0, .12, z0), iw - .22, {'tall': 15, 'low': 9}.get(form, 12) * (1.35 if led else 1), NEUTRAL, 150, .05)
    p.area((0, -.50, top - head / 2), (0, -1.6, 0), w - .1, 22 * w, WARM, 170, .2)                             # the pool of light the marquee throws
    # light panel with the drawing
    pz0, pz1 = z0 + .03, hz - .03; pc = (pz0 + pz1) / 2; py = back - .055
    p.box((iw - .07, .012, pz1 - pz0), (0, py, pc), steel(col=(.085, .083, .080), rough=.42) if form == 'booth' else opal(col=(1, .66, .29), low=.05, high=.95, z0=pz0, z1=pz1, foot=(1, .45, .10)), .002)
    for s in (-1, 1): p.box((.022, .032, pz1 - pz0 + .03), (s * (iw / 2 - .02), py, pc), trim('z'), .003)
    if form != 'low' and st['key'] not in ('steering', 'brakeSim', 'weld', 'materialTest'):
        for l in art(st['key']): p.pipe([(u, py - .0075, pc + v) for u, v in l], .0027, film_black(), seg=6)
    p.box((iw, back + .12, .022), (0, (back - .12) / 2 + (.02 if form != 'tall' else -.10), z0 - .012), blk(), .004)
    p.box((iw - .09, back + .02 - .06, .006), (0, (back - .06) / 2, z0 + .002), rubber(grain=520), .003)
    if form in ('upright', 'wide', 'race', 'booth'):
        # lower front: folded door with a shadow gap, louvres, two quarter-turn latches, a plain machined plate where coins once went
        a = math.atan2(.175, .885); R = Matrix.Translation((0, -.487 + .012, .49)) @ Matrix.Rotation(a * 0 + math.atan2(.17, .87), 4, 'X'); q = Part('door')
        q.box((iw, .014, .86), (0, .012, 0), drk(), .003); q.box((iw - .12, .012, .66), (0, -.001, .035), blk(), .005)
        for i in range(8): q.box((iw * .42, .010, .010), (0, -.007, -.215 + i * .026), drk(), .003, (math.radians(-32), 0, 0))
        for s in (-1, 1): q.cyl(.016, .010, (s * (iw / 2 - .115), -.007, .07), trim(), 'y', .003, 28, rot=(math.pi / 2, 0, 0)); q.box((.022, .003, .0035), (s * (iw / 2 - .115), -.018, .07), film_black(), .001)
        q.box((.092, .008, .150), (0, -.010, .195), trim('z'), .008); q.box((.0065, .003, .050), (0, -.0148, .205), film_black(), .003)
        for u in (-.034, .034):
            for v in (-.062, .062): q.bolt((u, -.014, .195 + v), '-y', .006, trim('z'))
        q.box((iw - .02, .006, .085), (0, -.002, -.375), steel(col=(.33, .33, .335), rough=.40), .002)
        p.extend(q, R)
        # deck: a grey plate on the slope, held by screws, a wooden rail for the hands, the score in the riser behind it
        s = math.atan2(1.125 - 1.018, .47); at, r3 = deck(0, -.318)
        p.box((iw - .004, .486, .010), Vector(at) - Vector((0, 0, .005)), powder(col=(.036, .034, .032), rough=.48), .003, r3)
        p.box((iw - .002, .014, .092), (0, -.566, .968), drk(), .004)
        p.box((iw + .002, .044, .036), (0, -.590, 1.000), oak(), .014, seg=4)
        for sx in (-1, 1):
            for y in (-.50, -.13): p.bolt(deck(sx * (iw / 2 - .035), y)[0], 'z', .009, trim())
        p.box((iw, .012, .125), (0, -.062, 1.168), drk(), .002, (math.radians(-12), 0, 0))
        n = round(iw / .046); on = glow(col=(1, .43, .06), power=1.9, body=.2)
        p.box((iw - .004, .034, .020), (0, -.052, 1.240), drk(), .003)
        for i in range(n): u = -iw / 2 + .035 + i * (iw - .07) / (n - 1); p.lathe([(0, 0), (.0105, 0), (.0105, .004), (.0088, .006)], (u, -.069, 1.240), trim(), rot=(math.pi / 2, 0, 0), seg=16); p.lathe([(.0078, .004), (.0074, .008), (.0045, .0115), (0, .0125)], (u, -.069, 1.240), on, rot=(math.pi / 2, 0, 0), seg=12)
        at, r3 = deck(-iw / 2 + .285, -.235); q = Part('show'); q.box((.47, .175, .026), (0, 0, .010), blk(), .008); dots(q, '00000', (0, 0, .0265), (0, 0, 0), .0125, 34, 9); p.extend(q, Matrix.Translation(at) @ Euler(r3).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(9), 4, 'X') @ Matrix.Translation((0, 0, .008)))
        at, r3 = deck(iw / 2 - .475 if st['key'] == 'steering' else .10 if iw < 1.4 else .06, -.26); push_button(p, at, RED, .050, .30, r3)
    else:
        sx = 1 if form == 'tall' else -1; console(p, sx * (hw + .17), -.36)
    if form in ('upright', 'wide', 'race', 'booth'): card(p, st['key'], iw)
    if form == 'tall':
        on, off = glow(col=(1, .43, .06), power=2.4, body=.2), plain(col=(.045, .026, .012), rough=.35)
        for sx in (-1, 1):
            p.box((.085, .030, pz1 - pz0 - .04), (sx * (iw / 2 - .085), py - .022, pc), drk(), .008)
            for i in range(22): zz = pz0 + .07 + i * (pz1 - pz0 - .14) / 21; p.lathe([(0, 0), (.026, 0), (.026, .006), (.022, .009)], (sx * (iw / 2 - .085), py - .037, zz), trim(), rot=(math.pi / 2, 0, 0), seg=20); p.lathe([(.0205, .006), (.019, .013), (.011, .018), (0, .0195)], (sx * (iw / 2 - .085), py - .037, zz), on if i < 14 else off, rot=(math.pi / 2, 0, 0), seg=16)
    if form == 'tall': p.box((iw, .014, .37), (0, -.405, .30), drk(), .004); p.box((iw - .10, .010, .27), (0, -.414, .29), blk(), .005)
    if form not in ('low', 'race'): mat(p, (0, D0 - .46), w + .06, .74)
    return p, z0 + .006


def card(p, key, iw):
    """how to play, in pictures: a lit cream card under acrylic with two or three black symbols"""
    at, r = deck(iw / 2 - .185, -.235); q = Part('card')
    q.box((.246, .146, .008), (0, 0, .002), trim(), .004); q.box((.232, .132, .004), (0, 0, .0052), glow(col=(1, .66, .29), power=.55, body=.25), .003); k = film_black()
    arrow = lambda x, y, s: q.pipe([(x - s * .018, y + .013, .0076), (x + s * .004, y, .0076), (x - s * .018, y - .013, .0076)], .0026, k, seg=8)
    if key == 'steering': arrow(-.075, 0, -1); arrow(.075, 0, 1); q.pipe([(.034 * math.cos(a), .034 * math.sin(a), .0076) for a in [i * math.pi / 16 for i in range(32)]], .0028, k, closed=True, seg=8); q.pipe([(-.034, 0, .0076), (.034, 0, .0076)], .0024, k, seg=8); q.pipe([(0, 0, .0076), (0, -.034, .0076)], .0024, k, seg=8)
    elif key == 'brakeSim': q.pipe([(-.066, .036, .0076), (-.030, -.034, .0076)], .0028, k, seg=8); q.box((.012, .044, .002), (-.075, .018, .0076), k, .003, (0, 0, .47)); q.pipe([(.060 + .036 * math.cos(a), .036 * math.sin(a), .0076) for a in [i * math.pi / 16 for i in range(32)]], .0028, k, closed=True, seg=8); [q.cyl(.0042, .002, (.060 + .022 * math.cos(i * 1.0472), .022 * math.sin(i * 1.0472), .0066), k, bevel=.0004, seg=16) for i in range(6)]
    else:
        for i in range(3): x = -.074 + i * .074; q.pipe([(x + u * .024, v * .024, .0076) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .0022, k, closed=True, seg=8); q.pipe([(x - .012, -.004 + .005 * i, .0076), (x + .012, .006 - .006 * i, .0076)], .0026, k, seg=8)
        q.pipe([(-.045, 0, .0076), (-.029, 0, .0076)], .0018, k, seg=6); q.pipe([(.029, 0, .0076), (.045, 0, .0076)], .0018, k, seg=6)
    p.extend(q, Matrix.Translation(at) @ Euler(r).to_matrix().to_4x4())


def console(p, cx, y):
    """the same deck on a post: score, one red button, one knob"""
    R = Matrix.Translation((cx, y, 1.02)) @ Matrix.Rotation(math.radians(20), 4, 'X'); q = Part('console')
    q.box((.30, .30, .050), (0, 0, 0), drk(), .010); q.box((.285, .285, .006), (0, 0, .027), powder(col=(.036, .034, .032), rough=.48), .003); q.box((.302, .040, .040), (0, -.165, .004), oak(), .014, seg=4)
    push_button(q, (.055, -.055, .030), RED, .040, .30); rotary(q, (-.075, -.055, .030), .024); dots(q, '000', (0, .075, .034), (0, 0, 0), .0105, 22, 9)
    p.extend(q, R); p.box((.07, .07, .99), (cx, y + .04, .50), blk(), .008); p.box((.34, .34, .014), (cx, y + .02, .007), blk(), .005)
    for u in (-1, 1):
        for v in (-1, 1): p.bolt((cx + u * .13, y + .02 + v * .13, .014), 'z', .012, trim())


def deck(x, y): a = math.atan2(1.125 - 1.018, .47); return (x, y, 1.018 + (y + .56) * math.tan(a) + .004), (a, 0, 0)


def mat(p, at, w, d):
    p.box((w, d, .012), (*at, .006), rubber(grain=90), .005)
    for i in range(int(d / .046)): p.box((w - .06, .013, .004), (at[0], at[1] - d / 2 + .03 + i * .046, .0128), rubber(rough=.62), .0018)


PICS = os.environ.get('HALL_PICS', '../pictures'); SHOTS = {'weld': PICS + '/arcade-look/behind/weld.jpg', 'scan': os.environ.get('HALL_SCAN', '../tmp/hall/work/scan.png')}


def picture(name):
    if name not in MATS:
        m = bpy.data.materials.new(name); n, b, out = principled(m); t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(SHOTS.get(name) or os.path.join(PICS, 'racelook', name + '.png')); t.extension = 'EXTEND'; uv = n.new('ShaderNodeUVMap'); n.set(t.inputs[0], uv)
        b.inputs['Base Color'].default_value = (.01, .01, .01, 1); b.inputs['Roughness'].default_value = .45; b.inputs['Specular IOR Level'].default_value = .18; hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 1.45; gm = n.new('ShaderNodeGamma'); gm.inputs[1].default_value = 1.35; n.set(gm.inputs[0], t.outputs[0]); n.set(hs.inputs['Color'], gm.outputs[0]); n.set(b.inputs['Emission Color'], hs.outputs[0]); b.inputs['Emission Strength'].default_value = 1.9 if name == 'scan' else 2.0; MATS[name] = m
    return MATS[name]


def screen(M, side, name, crop, z, W=.80, h=.50, x=.325):
    """the game's own picture running beside the real part, as an arcade machine does while nobody plays"""
    p = Part('screen'); T = Matrix.Translation((side * x, .235, z + .375)) @ Matrix.Rotation(math.radians(-side * 9), 4, 'Z') @ Matrix.Rotation(math.radians(-4), 4, 'X'); q = Part('s')
    q.box((W + .034, .040, h + .034), (0, .024, 0), blk(), .008); q.box((W + .038, .012, h + .038), (0, .008, 0), trim(), .005); q.box((W + .022, .014, h + .022), (0, .003, 0), film_black(), .004); q.box((.10, .05, .26), (0, .075, -.22), blk(), .006); q.box((.30, .16, .012), (0, .05, -h / 2 - .118), blk(), .004)
    p.extend(q, T); p.bits = [(me, m, M @ mm) for me, m, mm in p.bits]; p.place()
    me = bpy.data.meshes.new('pic'); me.from_pydata([(-W / 2, -.005, -h / 2), (W / 2, -.005, -h / 2), (W / 2, -.005, h / 2), (-W / 2, -.005, h / 2)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); u0, v0, u1, v1 = crop
    for i, c in enumerate(((u0, v0), (u1, v0), (u1, v1), (u0, v1))): uv.data[i].uv = c
    me.materials.append(picture(name)); o = bpy.data.objects.new('pic', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = M @ T


def controls(p, st):
    """what a hand finds on the deck: industrial parts and the tools of the trade"""
    k, iw = st['key'], st['w'] - .02; V = Vector
    if k == 'steering':
        # the wheel for the person in the seat: rubber rim, three milled spokes, on a short column out of the deck
        q = Part('wheel'); r0 = .148; q.pipe([(r0 * math.cos(i * math.pi / 32), r0 * math.sin(i * math.pi / 32), 0) for i in range(64)], .0145, rubber(rough=.62), closed=True, seg=16)
        for i in range(3): q.extend(_spoke(r0), Matrix.Rotation(math.pi * (1.5 + i * 2 / 3), 4, 'Z'))
        q.cyl(.040, .010, (0, 0, -.004), trim(), bevel=.002); q.cyl(.021, .20, (0, 0, -.20), blk(), seg=32); q.cyl(.030, .030, (0, 0, -.045), trim('z'), bevel=.003)
        for i in range(6): q.bolt((.030 * math.cos(i * math.pi / 3), .030 * math.sin(i * math.pi / 3), .006), 'z', .007, trim())
        p.extend(q, Matrix.Translation((0, -.565, 1.150)) @ Matrix.Rotation(math.radians(52), 4, 'X'))
    elif k == 'brakeSim':
        q = Part('pedal')
        q.box((.46, .42, .014), (0, -.86, .020), alu(col=(.30, .30, .31), rough=.42, along='y'), .005)
        for x, z, c in ((-.10, 0, 1),):
            q.box((.036, .020, .26), (0, -.80, .165), trim('z'), .006, (math.radians(-26), 0, 0)); q.box((.105, .014, .115), (0, -.863, .268), rubber(), .008, (math.radians(-26), 0, 0))
            for i in range(4): q.box((.090, .006, .007), (0, -.880 + i * .0118, .236 + i * .024), rubber(rough=.55), .002, (math.radians(-26), 0, 0))
        for s in (-1, 1): q.box((.010, .13, .085), (s * .035, -.755, .070), blk(), .003); q.bolt((s * .041, -.755, .085), 'x' if s > 0 else '-x', .010, trim())
        q.cyl(.013, .16, (0, -.64, .10), trim('z'), rot=(math.radians(68), 0, 0), seg=20)
        for sx in (-1, 1):
            for sy in (-1, 1): q.bolt((sx * .20, -.86 + sy * .18, .027), 'z', .010, trim())
        p.extend(q, Matrix.Translation((0, .06, .195)))
    elif k in ('telecaster', 'lineFollower'):
        for i in range(3): at, r = deck(-iw / 2 + .12 + i * .10, -.445); rotary(p, at, .021, r)
    elif k == 'carbonSeat':
        at, r = deck(-.50, -.44); p.lathe([(.040, 0), (.046, .002), (.050, .085), (.053, .088), (.047, .088), (.042, .012), (0, .012)], at, plain(col=(.70, .68, .62), rough=.45), rot=r); p.cyl(.0445, .046, at, plain(col=(.45, .20, .025), rough=.08, coat=1), rot=r)
        q = Part('brush'); q.box((.150, .024, .015), (.075, 0, 0), oak(), .007, seg=4); q.box((.030, .050, .017), (-.012, 0, 0), trim(), .003); q.box((.052, .046, .012), (-.050, 0, 0), plain(col=(.05, .035, .02), rough=.9), .005)
        p.extend(q, Matrix.Translation(V(deck(-.27, -.44)[0]) + V((0, 0, .012))) @ Matrix.Rotation(.55, 4, 'Z') @ Matrix.Rotation(.2, 4, 'X'))
        p.cyl(.030, .30, V(deck(.38, -.44)[0]) + V((0, 0, .030)), carbon_roll(), 'x', .001, 40); p.cyl(.019, .302, V(deck(.38, -.44)[0]) + V((-.001, 0, .030)), plain(col=(.35, .24, .14), rough=.8), 'x', .001, 32)
    elif k == 'weld':
        at, r = deck(iw / 2 - .43, -.25); rotary(p, at, .036, r)
        for i in range(2): at, r = deck(-iw / 2 + .12 + i * .10, -.445); rotary(p, at, .019, r)
        # foot pedal, as on a TIG set
        p.box((.13, .25, .030), (-.42, -.84, .030), blk(), .008); p.box((.115, .235, .012), (-.42, -.835, .078), rubber(), .005, (math.radians(9), 0, 0))


def _spoke(r0):
    q = Part('s'); q.plate([(.030, -.017), (r0 - .006, -.011), (r0 - .006, .011), (.030, .017)], .005, (0, 0, 0), trim(), holes=[circle(.068, 0, .0075), circle(.097, 0, .0060)], bevel=.001); return q


def carbon_roll():
    import finish
    if 'roll' not in MATS: m = bpy.data.materials.new('roll'); n, b, out = principled(m); finish.twill(n, b, .003); MATS['roll'] = m
    return MATS['roll']


@material('curtain')
def curtain(n, b, out):
    """amber arc-screen strips: PVC one looks through"""
    d = n.new('ShaderNodeBsdfGlossy'); d.inputs[0].default_value = (1, 1, 1, 1); d.inputs['Roughness'].default_value = .16; t = n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.94, .40, .045, 1); l = n.new('ShaderNodeBsdfTranslucent'); l.inputs[0].default_value = (.95, .38, .05, 1)
    f = n.new('ShaderNodeFresnel'); a = n.new('ShaderNodeMixShader'); a.inputs[0].default_value = .30; n.set(a.inputs[1], t); n.set(a.inputs[2], l); m = n.new('ShaderNodeMixShader'); n.set(m.inputs[0], f.outputs[0]); n.set(m.inputs[1], a); n.set(m.inputs[2], d); n.t.links.new(m.outputs[0], out.inputs[0])


def weld_bench(p, st, z):
    """two steel tubes becoming one: the bead is laid three quarters round, the arc burns at its end; arc screens left and right"""
    tube = steel(col=(.46, .46, .465), rough=.28); bead = steel(col=(.34, .31, .28), rough=.33); dark = steel(col=(.10, .10, .102), rough=.45); w = st['w']; ox = -.36; base = z
    p.box((.80, .42, .020), (ox, .23, z + .040), steel(col=(.19, .19, .195), rough=.42), .004)
    for i in range(6):
        for y in (.09, .23, .37): p.cyl(.008, .002, (ox - .34 + i * .136, y, z + .0495), film_black(), bevel=.0004, seg=20)
    z += .050
    for x in (-.22, .22): p.box((.060, .110, .030), (ox + x, .21, z + .015), dark, .004); p.plate([(-.050, 0), (.050, 0), (.050, .030), (.024, .030), (0, .006), (-.024, .030), (-.050, .030)], .060, (ox + x, .21, z + .030), dark, bevel=.002, plane='yz')
    cz = z + .030 + .006 + .040 * 1.36; r = .040
    p.lathe([(r - .0035, 0), (r, .0015), (r, .5985), (r - .0035, .60), (r - .0035, 0)], (ox - .30, .21, cz), tube, 'x', 72)
    p.lathe([(.0285, 0), (.032, 0), (.032, .268), (.0305, .270), (.0285, .268), (.0285, 0)], (ox, .21, cz + r - .004), tube, 'z', 64)
    foot = lambda a, q=.0350: Vector((ox + q * math.cos(a), .21 + q * math.sin(a), cz + math.sqrt(max(r * r - (q * math.sin(a)) ** 2, 0)) + .0030)); end = math.radians(-35)
    for i in range(58): a = end - math.radians(4.7) * (57 - i); p.lathe([(0, -.0034), (.0048, -.0020), (.0060, .0004), (.0040, .0030), (0, .0040)], foot(a), bead, seg=16, rot=(.6 * math.sin(a), -.6 * math.cos(a), a))
    hot = foot(end + .10, .0365); p.lathe([(0, -.004), (.0035, -.002), (.0042, .001), (.002, .0045), (0, .005)], hot, glow(col=(1, .93, .84), power=260, body=0), seg=16)
    q = Part('torch'); q.lathe([(0, 0), (.0065, 0), (.0125, .004), (.0140, .040), (.0115, .046), (.0115, .072), (.015, .078), (.015, .118), (.011, .124), (0, .125)], (0, 0, 0), plain(col=(.50, .13, .08), rough=.32), seg=32)
    q.cyl(.0013, .05, (0, 0, -.012), steel(rough=.2), seg=10); q.lathe([(0, 0), (.0115, 0), (.0135, .01), (.0125, .15), (.011, .17), (0, .172)], (0, 0, .100), rubber(rough=.6), rot=(0, math.radians(72), 0), seg=28)
    lean = Vector((.55, -.45, .80)).normalized(); p.extend(q, Matrix.Translation(hot + lean * .017) @ lean.to_track_quat('Z', 'X').to_matrix().to_4x4())
    p.pipe([hot + Vector((.004, -.002, .001)), hot + Vector((-.10, -.16, .085)), hot + Vector((-.16, -.27, .150))], .0012, steel(col=(.62, .50, .40), rough=.24), seg=8)      # filler rod
    p.lathe([(.0165, 0), (.019, 0), (.019, .20), (.0165, .20), (.0165, 0)], (ox + .33, .34, z), trim('z'), seg=36)
    for i in range(6): p.cyl(.0014, .40, (ox + .33 + .009 * math.cos(i), .34 + .009 * math.sin(i), z + .006), steel(col=(.62, .50, .40), rough=.24), seg=8, rot=(.030 * math.cos(i * 1.7), .030 * math.sin(i * 2.1), 0))
    p.area(hot + Vector((.05, -.05, .05)), hot + Vector((-.3, .4, .2)), .03, 9, (1, .95, .88), 180); p.area(hot + Vector((0, -.06, .04)), hot + Vector((0, -1, .5)), .03, 7, (1, .95, .88), 180)
    # screens on swing arms
    for s in (-1, 1):
        x = s * (w / 2 + .045); p.pipe([(x, .30, 2.02), (x, -.50, 2.02)], .012, trim('y')); p.box((.05, .05, .07), (x - s * .02, .30, 2.02), blk(), .006)
        for i in range(3): p.box((.0035, .235, 1.42), (x + (.003 if i % 2 else -.003), .06 - i * .205, 1.29), curtain(), .001, (0, 0, s * .03 * (-1) ** i))
        for i in range(4): p.cyl(.017, .010, (x - .005, .15 - i * .195, 2.02), trim(), 'x', .002, 20)


def seat_rig(M, twin=False):
    """the sit-down half of a racing cabinet: a raised platform joined to the machine by two low side panels, the project's own Mk.7 seat on rails"""
    p = Part('pod'); y0, y1, zt = -2.34, -.42, .20; bar = trim('y'); ym = (y0 + y1) / 2
    p.box((1.30, y1 - y0 - .08, .10), (0, ym, .05), film_black(), .004); p.box((1.42, y1 - y0, .10), (0, ym, zt - .05), blk(), .006); p.box((1.34, y1 - y0 - .06, .010), (0, ym, zt + .004), rubber(grain=90), .004)
    p.box((1.424, .010, .026), (0, y0, zt - .013), trim(), .003)
    side = [(-.40, .10, .01), (-.40, .74, .05)] + quad((-.52, .74), (-.86, .72), (-1.12, .46), 12) + quad((-1.20, .40), (-1.32, .335), (-1.52, .335), 8) + [(-2.36, .335, .07), (-2.36, .10, .02)]
    for s in (-1, 1): p.plate(side, .018, (s * .715, 0, 0), blk(), bevel=.0025, plane='yz'); p.pipe([(0, y, z) for y, z in rounded(side, 0)], .0056, trim('z'), at=(s * .715, 0, 0), closed=True, seg=8, m=Matrix.Scale(2.0, 4, (1, 0, 0))); [p.bolt((s * .725, y, .15), 'x' if s > 0 else '-x', .013, trim('z')) for y in (-.60, -1.2, -1.75, -2.24)]; extrusion(p, (s * .235, y0 + .12, zt + .032), (s * .235, -1.02, zt + .032), .045, bar)
    for i in range(3): p.box((1.28, .012, .004), (0, y0 + .05 + i * .024, zt + .011), rubber(rough=.55), .0015)
    n = 15; on = glow(col=(1, .43, .06), power=1.9, body=.2)
    for i in range(n): u = -.62 + i * 1.24 / (n - 1); p.lathe([(0, 0), (.0125, 0), (.0125, .004), (.0105, .006)], (u, y0 - .001, .155), trim(), rot=(math.pi / 2, 0, 0), seg=16); p.lathe([(.0095, .004), (.009, .009), (.0055, .013), (0, .014)], (u, y0 - .001, .155), on, rot=(math.pi / 2, 0, 0), seg=12)
    for y in (-1.96, -1.42):
        extrusion(p, (-.30, y, zt + .077), (.30, y, zt + .077), .045, trim('x'))
        for s in (-1, 1): p.box((.05, .05, .006), (s * .235, y, zt + .103), steel(), .002); p.bolt((s * .235, y, zt + .106), 'z', .010, trim())
    p.bits = [(me, m, M @ mm) for me, m, mm in p.bits]; p.lights = []; p.place()
    at = Vector((-.62, -2.35, 2.95)); lamp(M @ Matrix.Translation(at) @ (Vector((0, -1.5, .5)) - at).to_track_quat('-Z', 'Y').to_matrix().to_4x4(), .12, 34, NEUTRAL, 44)
    if twin: put('seat', (0, -1.62, .322), 1., math.radians(-90), station=M)


def spots(p, st, hgt):
    """two track heads above and in front: neutral light for the part, the deck and the player's hands"""
    a = Vector((0, -1.55, hgt - .60)); to = Vector((0, -.30, 1.0 if st['form'] != 'low' else .5)); q = (to - a).to_track_quat('Z', 'Y').to_euler()
    for x in (-.34, .34):
        b = a + Vector((x, 0, 0)); p.lathe([(0, -.13), (.042, -.13), (.046, -.125), (.046, .07), (.043, .075), (.038, .045), (0, .040)], b, blk(), rot=q, seg=36); p.lathe([(.036, .043), (0, .0435)], b, glow(col=NEUTRAL, power=14), rot=q, seg=32)
        p.cyl(.007, .28, b + Vector((0, .02, .05)), blk(), seg=14); p.area(b + (to - a).normalized() * .09, to + Vector((x * .9, 0, 0)), .08, 16, NEUTRAL, 70)


def drawing_board(M, z):
    """a white board with a line drawn by hand: what the car on the floor follows"""
    p = Part('board'); R = Matrix.Translation((0, .235, z + .345)) @ Matrix.Rotation(math.radians(64), 4, 'X'); q = Part('b')
    q.box((1.10, .70, .012), (0, 0, 0), plain(col=(.74, .73, .70), rough=.26), .004)
    for s in (-1, 1): q.box((1.13, .016, .024), (0, s * .355, 0), trim(), .004); q.box((.016, .72, .024), (s * .558, 0, 0), trim('y'), .004)
    pts = [(.42 * math.sin(t) + .05 * math.sin(3 * t + .6), .21 * math.sin(2 * t + .25) * (1 - .25 * math.cos(t)) + .03 * math.cos(3 * t), 0) for t in [2 * math.pi * i / 140 for i in range(140)]]
    q.pipe(pts, .0085, film_black(), at=(0, 0, .0062), closed=True, seg=8, m=Matrix.Scale(.08, 4, (0, 0, 1)))
    p.extend(q, R); p.bits = [(me, m, M @ mm) for me, m, mm in p.bits]; p.place()


# ---------------------------------------------------------------- pool, island, showcases, resume
def cushion(p, a, b, s, ax, z, mt):
    sec = [(0, .000), (.047, .000), (.047, .039), (.012, .039), (-.004, .035), (.004, .022)]; L = (b[0] - a[0]) if ax == 'x' else (b[1] - a[1])
    if ax == 'x': p.plate([(s * u, v) for u, v in sec], L, ((a[0] + b[0]) / 2, a[1], z), mt, bevel=.002, plane='yz')
    else: p.plate([(s * u, v) for u, v in sec], L, (a[0], (a[1] + b[1]) / 2, z), mt, bevel=.002, plane='xz')


def lobes(A, B, a, b, r, out):
    """a rectangle of half sizes A, B round a field of half sizes a, b, with the six pockets added (out) or cut away; also the six arcs"""
    pts, arcs = [], []
    def arc(cx, cy, p, m, q):
        t0, tm, t1 = math.atan2(p[1] - cy, p[0] - cx), math.atan2(m[1], m[0]), math.atan2(q[1] - cy, q[0] - cx); w = lambda t: (t + math.pi) % (2 * math.pi) - math.pi; d = w(tm - t0) + w(t1 - tm)
        k = [(cx + r * math.cos(t0 + d * i / 24), cy + r * math.sin(t0 + d * i / 24)) for i in range(25)]; pts.extend(k); arcs.append(k)
    def corner(sx, sy):
        cx, cy, f = sx * (a + .012), sy * (b + .012), 1 if out else -1; P = (sx * A, cy - sy * math.sqrt(r * r - (A - a - .012) ** 2)); Q = (cx - sx * math.sqrt(r * r - (B - b - .012) ** 2), sy * B)
        arc(cx, cy, *((P, (sx * f, sy * f), Q) if sx * sy > 0 else (Q, (sx * f, sy * f), P)))
    def side(sy): u = math.sqrt(r * r - (B - b - .030) ** 2); arc(0, sy * (b + .030), (sy * u, sy * B), (0, sy if out else -sy), (-sy * u, sy * B))
    corner(-1, -1); side(-1); corner(1, -1); corner(1, 1); side(1); corner(-1, 1); return pts, arcs


def pool_table(p):
    """7 ft table, playing field 1.93 x 0.965 m: steel body in cabinet black with aluminium edges, oak rails, dark green cloth"""
    L, W, z = 1.93, .965, .80; cl = cloth(col=(.0065, .070, .036)); rail = oak()
    a, b = L / 2, W / 2; R = .061; p.plate(lobes(a + .05, b + .05, a, b, R, False)[0], .028, (0, 0, z - .014), cl, bevel=.003)
    ps = [(-a - .012, -b - .012), (0, -b - .030), (a + .012, -b - .012), (a + .012, b + .012), (0, b + .030), (-a - .012, b + .012)]; o = .185
    p.plate(rounded([(-a - o, -b - o), (a + o, -b - o), (a + o, b + o), (-a - o, b + o)], .085, 10), .040, (0, 0, z + .021), rail, holes=[lobes(a + .047, b + .047, a, b, R, True)[0]], bevel=.007)
    for k in lobes(a + .047, b + .047, a, b, R + .001, True)[1]: [p.pipe([(u, v, z + h) for u, v in k], .0058, rubber(), seg=10) for h in (.006, .016, .026, .0375)]      # rubber liner
    c = .060
    for y, s in ((-b, -1), (b, 1)):
        for x0, x1 in ((-a + c, -c), (c, a - c)): cushion(p, (x0, y), (x1, y), s, 'x', z, cl)
    for x, s in ((-a, -1), (a, 1)): cushion(p, (x, -b + c), (x, b - c), s, 'y', z, cl)
    cup = plain(col=(.010, .009, .008), rough=.7)
    for x, y in ps: p.lathe([(0, -.125), (.046, -.125), (.054, -.10), (.0595, -.006), (.0640, -.006), (.060, -.105), (.050, -.132), (0, -.132)], (x, y, z), cup, seg=48)
    dot = plain(col=(.75, .74, .69), rough=.3)
    for i in (1, 2, 3, 5, 6, 7):
        for s in (-1, 1): p.cyl(.0062, .0015, (-a + i * L / 8, s * (b + .120), z + .0405), dot, bevel=.0003, seg=24)
    for i in (1, 2, 3):
        for s in (-1, 1): p.cyl(.0062, .0015, (s * (a + .120), -b + i * W / 4, z + .0405), dot, bevel=.0003, seg=24)
    body = [(-a - .165, -b - .165), (a + .165, -b - .165), (a + .165, b + .165), (-a - .165, b + .165)]
    p.plate(rounded(body, .075, 10), .17, (0, 0, z - .115), blk(), bevel=.004, holes=[[(x + .064 * math.cos(i * math.pi / 24), y + .064 * math.sin(i * math.pi / 24)) for i in range(48)] for x, y in ps])
    for zz in (z - .205, z - .002): p.plate(rounded([(u * 1.002, v * 1.004) for u, v in body], .077, 10), .010, (0, 0, zz), trim(), holes=[rect(-a - .13, -b - .13, a + .13, b + .13)], bevel=.002)
    for sx in (-1, 1):
        p.plate([(-.50, 0), (-.44, 0), (-.36, .50), (.36, .50), (.44, 0), (.50, 0), (.42, .60), (-.42, .60)], .012, (sx * .80, 0, .025), blk(), bevel=.002, plane='yz'); p.plate([(-.50, 0), (-.44, 0), (-.36, .50), (.36, .50), (.44, 0), (.50, 0), (.42, .60), (-.42, .60)], .012, (sx * .72, 0, .025), blk(), bevel=.002, plane='yz')
        for y in (-.47, .47): p.cyl(.042, .028, (sx * .76, y, 0), rubber(), bevel=.006); p.box((.13, .075, .012), (sx * .76, y, .032), trim(), .004)
        for y in (-.40, .40): p.pipe([(sx * .70, y, .28), (sx * .82, y, .28)], .012, trim())
    p.pipe([(-.72, 0, .56), (.72, 0, .56)], .022, blk())
    return z


BALLS = [(.72, .38, .015), (.010, .045, .26), (.52, .018, .014), (.012, .17, .07), (.78, .20, .02), (.24, .025, .02), (.012, .012, .012), (.012, .20, .22)]
def ball(p, x, y, z, c): r = .0286; p.lathe([(r * math.sin(math.pi * i / 24), r - r * math.cos(math.pi * i / 24)) for i in range(25)], (x, y, z), plain(col=c, rough=.05, coat=1.), seg=48)


def pool(st, M, hgt):
    t = Part('table'); z = pool_table(t); d = .0286 * 2 * 1.004; rows = [(0, 0), (1, -.5), (1, .5), (2, -1), (2, 0), (2, 1)]
    for i, (r, k) in enumerate(rows): ball(t, .46 + r * d * .866, k * d, z, BALLS[i])
    ball(t, -.33, 0, z, (.80, .78, .70)); t.place((*st['at'], 0), math.radians(st['turn']))
    put('pool', (-.655, 0, z), st['scale'], math.pi, station=M)
    # its marquee is the lamp over the table
    p = Part('tablelamp'); zz = 1.98; W, Dp = 1.90, .40
    p.box((W, Dp, .014), (0, 0, zz + .150), blk(), .004)
    for turn in (0, math.pi):
        m = Part('m'); marquee(m, ['POOL'], W, 0, 0, .30, 0, .205); T = Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation((0, -Dp / 2, zz)); p.extend(m, T)
        for i, (f, o, k) in enumerate(LIT):
            if o is m: LIT[i] = (f, p, T @ k)
    for s in (-1, 1): p.box((.012, Dp, .282), (s * W / 2, 0, zz), blk(), .003); p.cyl(.005, hgt - zz - .155, (s * W * .36, 0, zz + .155), trim('z'), seg=10)
    p.box((W - .05, Dp - .05, .008), (0, 0, zz - .120), glow(col=NEUTRAL, power=5.0), .003); [p.area((0, s * (Dp / 2 + .03), zz), (0, s * 1.9, 0), W - .1, 26, WARM, 170, .18) for s in (-1, 1)]; p.area((0, 0, zz - .129), (0, 0, 0), W - .1, 74, NEUTRAL, 140, Dp - .08); p.place((*st['at'], 0), math.radians(st['turn'])); place_lit(p, (*st['at'], 0), math.radians(st['turn'])); plate_at(M @ Matrix.Translation((0, -Dp / 2, zz)), ['pool'], W, .29)


def island(st, M, hgt):
    """the scanner on a turned drum in the open: nothing between it and the hall"""
    p = Part('island'); prof = [(0, .0), (.60, 0), (.62, .015), (.62, .055), (.58, .07), (.50, .08), (.44, .12), (.41, .20), (.41, .74), (.44, .81), (.60, .87), (.645, .88), (.645, .915), (.635, .925), (0, .925)]
    p.lathe(prof, (0, 0, 0), blk(), seg=112)
    for z, r in ((.898, .650), (.035, .625)): p.lathe([(r - .01, -.008), (r, -.008), (r + .003, 0), (r, .008), (r - .01, .008)], (0, 0, z), trim(), seg=112)
    p.lathe([(.56, .925), (.56, .930), (0, .930)], (0, 0, 0), rubber(grain=420), seg=96)
    for i in range(24): a = i * math.pi / 12; p.bolt((.54 * math.cos(a), .54 * math.sin(a), .077), 'z', .011, trim())
    p.box((.36, .12, .11), (0, -.60, .80), drk(), .010, (math.radians(-28), 0, 0)); R = Matrix.Translation((0, -.6535, .8285)) @ Matrix.Rotation(math.radians(62), 4, 'X'); q = Part('c'); dots(q, '000', (-.06, 0, .005), (0, 0, 0), .0075, 24, 7); push_button(q, (.115, 0, 0), RED, .030, .30); p.extend(q, R)
    # marquee hung over it, high enough for the beam to pass
    zz = 2.52
    for s in (0, math.pi):
        m = Part('m'); marquee(m, ['SCAN'], 1.26, 0, 0, .32, 0, .215); T = Matrix.Rotation(s, 4, 'Z') @ Matrix.Translation((0, -.07, zz)); p.extend(m, T)
        for i, (f, o, k) in enumerate(LIT):
            if o is m: LIT[i] = (f, p, T @ k)
    p.box((1.25, .12, .012), (0, 0, zz + .155), blk(), .003); p.box((1.25, .12, .012), (0, 0, zz - .155), blk(), .003)
    for s in (-1, 1): p.cyl(.005, hgt - zz - .12, (s * .45, 0, zz + .12), trim('z'), seg=10)
    p.area((0, -.55, 3.25), (0, 0, 1.0), .25, 34, NEUTRAL, 60); p.area((0, -.1, zz - .14), (0, -.05, 0), 1.0, 9, WARM, 150, .1)
    p.place((*st['at'], 0)); place_lit(p, (*st['at'], 0)); put('scanner', (0, .04, .930), st['scale'], 0, station=M); plate_at(M @ Matrix.Translation((0, -.07, 2.52)), ['scanner'], 1.26, .31)


def case(st, M):
    """an exhibit without a game: a quiet glass case, dark but for one small neutral spot"""
    w, d = st['w'], st['d']; p = Part('case'); zb, zt = .72, 1.98; felt = plain(col=(.085, .080, .074), rough=.95)
    p.box((w - .06, d - .06, .06), (0, 0, .03), film_black(), .004); p.box((w, d, zb - .06), (0, 0, (zb + .06) / 2), blk(), .008); p.box((w - .16, .010, zb - .24), (0, -d / 2 - .002, (zb + .06) / 2), drk(), .005); p.box((w - .05, d - .05, .010), (0, 0, zb + .004), felt, .002)
    p.box((w, d, .10), (0, 0, zt + .05), blk(), .008)
    for z in (zb, zt): p.box((w + .006, d + .006, .012), (0, 0, z), trim(), .003)
    for sx in (-1, 1):
        for sy in (-1, 1): p.box((.016, .016, zt - zb), (sx * (w / 2 - .010), sy * (d / 2 - .010), (zb + zt) / 2), trim('z'), .003)
        p.box((.005, d - .04, zt - zb - .01), (sx * (w / 2 - .008), 0, (zb + zt) / 2), glass(), 0)
    for sy in (-1, 1): p.box((w - .04, .005, zt - zb - .01), (0, sy * (d / 2 - .008), (zb + zt) / 2), glass(), 0)
    sign(p, layout.SIGN[st['key']], .062, (0, -d / 2 - .0085, zb - .14), powder(col=(.62, .60, .56), rough=.5), thick=.003); p.area((0, -d / 2 - .10, zb - .02), (0, -d / 2, zb - .16), .30, .35, (1, .93, .84), 120)
    for x in (-.28, .28): p.lathe([(0, 0), (.030, 0), (.030, .055), (0, .055)], (x, -.22, zt - .055), blk(), seg=24); p.lathe([(.022, -.001), (0, -.0012)], (x, -.22, zt - .055), glow(col=NEUTRAL, power=8), seg=24); p.area((x, -.22, zt - .065), (x * .4, .02, zb + .2), .05, 11, (1, .93, .84), 95)
    p.bits = [(me, m, M @ mm) for me, m, mm in p.bits]; p.lights = [(M @ m, *r) for m, *r in p.lights]; k = st['key']; up = {'ansysCfd': .36, 'javelin': .34}.get(k, 0)
    if up: p2 = Part('stand'); p2.cyl(.007, up + .08, (0, 0, zb + .01), trim('z'), seg=16); p2.cyl(.09, .010, (0, 0, zb + .01), blk(), seg=48); p.bits += [(me, m, M @ mm) for me, m, mm in p2.bits]
    p.place(); put(k, (0, 0, zb + .010 + up), st['scale'], {'aura': -.5, 'javelin': math.radians(16), 'ftc': math.radians(-14), 'ansysCfd': .10, 'formlabs': -.35}[k], station=M)


def counter(at):
    """the ticket counter by the entrance: the resume lies on it under its own lamp, with its own small lit plate"""
    p = Part('counter'); W, D, z = .86, .50, 1.0
    p.box((W - .08, D - .08, .09), (0, 0, .045), film_black(), .004); p.box((W, D, z - .09), (0, 0, (z + .09) / 2), blk(), .012); p.box((W + .05, D + .05, .040), (0, 0, z + .020), oak(), .012, seg=4); p.box((W + .012, D + .012, .012), (0, 0, z - .004), trim(), .003)
    for i in range(17): p.box((.030, .010, .60), (-W / 2 + .06 + i * (W - .12) / 16, -D / 2 - .006, .42), oak('z'), .006)      # slatted front
    m = Part('m'); marquee(m, ['RESUME'], .56, 0, 0, .150, 0, .080, .8); T = Matrix.Translation((0, -D / 2 - .012, .865)); p.extend(m, T); p.area((0, -D / 2 - .06, .80), (0, -D / 2 + .03, .2), .60, 2.2, WARM, 150, .04)
    for i, (f, o, k) in enumerate(LIT):
        if o is m: LIT[i] = (f, p, T @ k)
    zz = z + .040; tray = Matrix.Translation((-.10, -.03, zz)) @ Matrix.Rotation(math.radians(5), 4, 'Z'); q = Part('t'); q.box((.250, .315, .006), (0, 0, .003), trim(), .003)
    for i in range(5): q.box((.216, .279, .0011), (.0012 * (i % 3), -.001 * (i % 2), .0068 + i * .0012), plain(col=(.80, .78, .73), rough=.65), 0)
    for i in range(24): q.box((.165 if i % 6 else .070, .0024, .0003), (0 if i % 6 else -.047, .118 - i * .0100, .0125), plain(col=(.16, .15, .14), rough=.7), 0)
    p.extend(q, tray)
    # a roll of blank tickets on a steel dispenser
    p.box((.12, .10, .006), (.29, .05, zz + .003), trim(), .002); [p.box((.004, .08, .11), (.29 + sx * .045, .05, zz + .055), trim('z'), .002) for sx in (-1, 1)]; p.cyl(.044, .066, (.29 - .033, .05, zz + .070), plain(col=(.62, .16, .035), rough=.75), 'x', .001, 48); p.cyl(.012, .100, (.29 - .05, .05, zz + .070), steel(), 'x', .001, 24); p.box((.060, .150, .0008), (.29, -.075, zz + .0012), plain(col=(.62, .16, .035), rough=.75), 0)
    p.pipe([(-.36, .17, zz), (-.36, .17, zz + .40), (-.12, .03, zz + .43)], .007, trim('z'), bend=.09); p.cyl(.050, .014, (-.36, .17, zz), blk(), seg=40); p.lathe([(0, .055), (.018, .055), (.040, .010), (.040, 0), (.036, 0), (.032, .010), (0, .012)], (-.12, .03, zz + .375), blk(), seg=40); p.lathe([(.031, .008), (0, .0082)], (-.12, .03, zz + .375), glow(col=NEUTRAL, power=10), seg=24)
    p.area((-.12, .03, zz + .37), (-.10, -.03, zz), .05, 1.5, NEUTRAL, 110); t = math.radians(-8); p.place((*at, 0), t); place_lit(p, (*at, 0), t)


def wall_screen(L):
    """the far wall shows what the scanner sees: this hall as a cloud of measured points"""
    x, y, z, W, h = L['screen']; p = Part('wallscreen'); p.box((W + .10, .06, h + .10), (x, y + .01, z), blk(), .010); p.box((W + .05, .012, h + .05), (x, y - .022, z), trim(), .004); p.box((W + .03, .012, h + .03), (x, y - .024, z), film_black(), .003); p.place()
    me = bpy.data.meshes.new('pic'); me.from_pydata([(x - W / 2, y - .032, z - h / 2), (x + W / 2, y - .032, z - h / 2), (x + W / 2, y - .032, z + h / 2), (x - W / 2, y - .032, z + h / 2)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    me.materials.append(picture('scan')); o = bpy.data.objects.new('pic', me); bpy.context.scene.collection.objects.link(o); lamp(Matrix.Translation((x, y - .1, z)) @ Euler((math.radians(75), 0, 0)).to_matrix().to_4x4(), W, 16, (1, .62, .30), 170, h)


# ---------------------------------------------------------------- the stage and the glass cabinet
def upright_guitar(lean): return (Matrix.Rotation(math.radians(-lean), 3, 'X') @ Matrix(((0, -1, 0), (0, 0, -1), (1, 0, 0)))).to_euler()


def amp(p, x, y, z, turn, w=.44, h=.40, d=.23):
    """a small combo amplifier: black covering, woven grille, steel strip with four knobs, strap, corner caps"""
    q = Part('amp'); q.box((w, d, h), (0, 0, h / 2 + .012), rubber(col=(.020, .019, .018), rough=.62, grain=330), .014, seg=4); q.box((w - .050, .006, h - .115), (0, -d / 2 - .001, h / 2 - .014), cloth(col=(.095, .070, .045)), .002); q.box((w - .040, .010, .050), (0, -d / 2 - .002, h - .028), trim(), .003)
    for s in (-1, 1): q.box((w - .040, .012, .008), (0, -d / 2 - .003, h / 2 - .014 + s * (h - .115) / 2), film_black(), .002); q.box((.008, .012, h - .110), (s * (w - .045) / 2, -d / 2 - .003, h / 2 - .014), film_black(), .002)
    for i in range(4): rotary(q, (-w * .28 + i * .062, -d / 2 - .007, h - .028), .0125, (math.pi / 2, 0, 0))
    q.lathe([(0, 0), (.007, 0), (.007, .004), (.004, .009), (0, .010)], (w * .36, -d / 2 - .007, h - .028), glow(col=(1, .43, .06), power=3, body=.2), rot=(math.pi / 2, 0, 0), seg=20)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for zz in (.030, h - .006): q.box((.036, .036, .036), (sx * (w / 2 - .016), sy * (d / 2 - .016), zz), steel(col=(.10, .10, .10), rough=.35), .010, seg=3)
        q.cyl(.014, .012, (sx * (w / 2 - .06), .06, 0), rubber(), seg=20); q.cyl(.014, .012, (sx * (w / 2 - .06), -.06, 0), rubber(), seg=20)
    q.pipe([(-.10, 0, h + .012), (-.085, 0, h + .032), (.085, 0, h + .032), (.10, 0, h + .012)], .009, rubber(), bend=.03); p.extend(q, Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z'))


def stage(st, M, over):
    """GUITAR and KIT: a small stage with footlights, two guitars on stands, two small amplifiers, one lit backdrop"""
    w, zt, p = st['w'], .22, Part('stage'); y0, y1 = -.70, .55; hw = w / 2; deckplate = steel(col=(.13, .128, .124), rough=.36)
    p.plate(rounded([(-hw + .05, y0 + .05), (hw - .05, y0 + .05), (hw - .05, y1), (-hw + .05, y1)], .10, 8), .10, (0, 0, .05), film_black()); o = rounded([(-hw, y0), (hw, y0), (hw, y1), (-hw, y1)], .10, 10)
    p.plate(o, .13, (0, 0, zt - .065), blk(), bevel=.003); p.plate(rounded([(-hw + .03, y0 + .03), (hw - .03, y0 + .03), (hw - .03, y1 - .03), (-hw + .03, y1 - .03)], .08, 10), .006, (0, 0, zt + .003), deckplate, bevel=.001); p.pipe([(u, v, zt - .004) for u, v in o], .0085, trim(), closed=True, seg=10)
    n = 19; on = glow(col=(1, .43, .06), power=1.9, body=.2)
    for i in range(n): u = -hw + .14 + i * (w - .28) / (n - 1); p.lathe([(0, 0), (.0145, 0), (.0145, .005), (.012, .007)], (u, y0 - .001, .155), trim(), rot=(math.pi / 2, 0, 0), seg=16); p.lathe([(.011, .005), (.0105, .010), (.0065, .0155), (0, .017)], (u, y0 - .001, .155), on, rot=(math.pi / 2, 0, 0), seg=12)
    # frame: two folded posts, a lit backdrop with the fret spacing, the head with the names
    for s in (-1, 1): p.box((.075, .44, H - zt), (s * (hw - .040), y1 - .22, (H + zt) / 2), blk(), .006); p.box((.079, .010, H - zt), (s * (hw - .040), y1 - .442, (H + zt) / 2), trim('z'), .003); [p.bolt((s * (hw - .040), y1 - .449, z), '-y', .012, trim()) for z in (.45, 1.05, 1.65)]
    pz0, pz1 = zt + .06, H - .40; pc = (pz0 + pz1) / 2; p.box((w - .16, .012, pz1 - pz0), (0, y1 - .05, pc), opal(col=(1, .66, .29), low=.05, high=.95, z0=pz0, z1=pz1, foot=(1, .45, .10)), .002)
    g0, g1, yy = pz0 + .10, pz1 - .10, y1 - .060; ys = [g1 - i * (g1 - g0) / 5 for i in range(6)]; xs = [-.62 + i * 1.24 / 5 for i in range(6)]      # a chord chart the size of a wall
    for i, z in enumerate(ys): p.pipe([(xs[0], yy, z), (xs[-1], yy, z)], .0075 if i == 0 else .0026, film_black(), seg=8)
    for i, x in enumerate(xs): p.pipe([(x, yy, g0), (x, yy, g1)], .0050 - i * .0006, film_black(), seg=8)
    for x, i in ((1, 1), (2, 1), (3, 0)): p.lathe([(0, 0), (.044, 0), (.044, .008), (.036, .012), (0, .012)], (xs[x], yy, (ys[i] + ys[i + 1]) / 2), glow(col=(1, .43, .06), power=1.6, body=.3), rot=(math.pi / 2, 0, 0), seg=40)
    p.box((w, .90, .018), (0, y1 - .45, H - .009), blk(), .004); p.box((w - .01, .86, .016), (0, y1 - .45, H - .345), blk(), .004); [p.box((.014, .88, .33), (s * (hw - .007), y1 - .45, H - .175), blk(), .003) for s in (-1, 1)]; p.box((w - .02, .012, .33), (0, y1 - .02, H - .175), drk(), .002)
    tilt = math.atan2(.10, .34); marquee(p, ['GUITAR', 'KIT'], w - .030, -.360, H - .172, .280, tilt, .165); plate_at(M @ Matrix.Translation((0, -.360, H - .172)) @ Matrix.Rotation(tilt, 4, 'X'), ['telecaster', 'education'], w - .03, .28)
    p.box((w - .24, .040, .010), (0, -.14, H - .357), glow(col=NEUTRAL, power=5), .003); p.area((0, -.16, H - .37), (0, .12, .7), w - .3, 24, NEUTRAL, 150, .05); p.area((0, -.50, H - .17), (0, -1.6, 0), w - .1, 34, WARM, 170, .2)
    for x, t in ((-.60, 10), (.60, -10)): amp(p, x, .30, zt + .006, t)
    for x, wide in ((-.27, .10), (.27, .075)):      # stands: a foot, a post, a padded yoke
        p.pipe([(x - .15, -.02, zt + .016), (x, .20, zt + .030), (x + .15, -.02, zt + .016)], .010, blk(), bend=.05); p.pipe([(x, .20, zt + .030), (x, .33, zt + .86)], .010, blk()); p.pipe([(x - wide, .02, zt + .15), (x - wide, .06, zt + .115), (x - wide, .21, zt + .13), (x + wide, .21, zt + .13), (x + wide, .06, zt + .115), (x + wide, .02, zt + .15)], .009, rubber(), bend=.02)
    console(p, .64, -.93); mat(p, (0, -1.10), w - .2, .62); at, t = (*st['at'], 0), math.radians(st['turn']); p.place(at, t); place_lit(p, at, t)
    put('telecaster', (-.27, .135, zt + .125), st['scale'], station=M, rot=upright_guitar(9)); put('education', (.27, .135, zt + .125), st['scale'], station=M, rot=upright_guitar(9))


def glass_cabinet(st, M):
    """VINE: glass on all sides like a claw machine. The robot stands inside, its body leaves through a round port and runs along the floor"""
    w, d, p = st['w'], .96, Part('glasscabinet'); hw, hd = w / 2, d / 2; zb, zt, top = .20, 1.72, 2.12
    p.box((w - .06, d - .06, .05), (0, 0, .025), film_black(), .004); p.box((w, d, zb - .05), (0, 0, (zb + .05) / 2), blk(), .008); p.box((w - .05, d - .05, .008), (0, 0, zb + .004), rubber(grain=420), .002)
    for z in (zb, zt): p.box((w + .006, d + .006, .014), (0, 0, z), trim(), .003)
    for sx in (-1, 1):
        for sy in (-1, 1): p.box((.030, .030, zt - zb), (sx * (hw - .016), sy * (hd - .016), (zb + zt) / 2), trim('z'), .005)
        p.box((.006, d - .06, zt - zb - .01), (sx * (hw - .012), 0, (zb + zt) / 2), glass(), 0)
    p.box((w - .06, .010, zt - zb), (0, hd - .016, (zb + zt) / 2), opal(col=(1, .66, .29), low=.05, high=.95, z0=zb, z1=zt, foot=(1, .45, .10)), .002)
    fz = zt - zb - .02; p.plate(rect(-hw + .03, -fz / 2, hw - .03, fz / 2), .006, (0, -hd + .012, (zb + zt) / 2), glass(), holes=[circle(0, .33 - (zb + zt) / 2, .125, 48)], bevel=0, plane='xz')
    p.lathe([(.122, -.012), (.146, -.012), (.146, .012), (.122, .012), (.122, -.012)], (0, -hd + .010, .33), trim(), rot=(math.pi / 2, 0, 0), seg=64); [p.bolt((.134 * math.cos(i * math.pi / 4), -hd - .003, .33 + .134 * math.sin(i * math.pi / 4)), '-y', .009, trim()) for i in range(8)]
    p.box((w, d, top - zt), (0, .0, (top + zt) / 2), blk(), .008); marquee(p, ['VINE'], w - .020, -hd - .020, (top + zt) / 2, top - zt - .05, 0, .185); plate_at(M @ Matrix.Translation((0, -hd - .02, (top + zt) / 2)), ['vineRobot'], w - .02, top - zt - .05)
    p.box((w - .24, .05, .010), (0, -.25, zt - .008), glow(col=NEUTRAL, power=5), .003); p.area((0, -.25, zt - .02), (0, .08, zb), w - .3, 15, NEUTRAL, 150, .05); p.area((0, -hd - .10, 1.92), (0, -1.6, 0), w - .1, 22, WARM, 170, .2)
    console(p, -(hw + .17), -.40); at, t = (*st['at'], 0), math.radians(st['turn']); p.place(at, t); place_lit(p, at, t); put('vineRobot', (0, .06, zb + .008), st['scale'], math.radians(90), station=M)


def big_sign(L, tall=False):
    """PROJECT ARCADE over the way in: the same marquee, large, with a row of small lamps above and below. Two lines for a tall screen"""
    x, y, z = L['sign']; turn = 0; hgt = L['height']; p = Part('bigsign'); W, h = 4.55, .62; q = Part('m')
    if tall:
        x, y, z, turn = L['sign2']; W, h = 3.10, 1.10; marquee(q, [''], W, 0, 0, h)
        for t, v in (('PROJECT', .245), ('ARCADE', -.245)): sign(q, t, .395, (0, -.0065, v), film_black(), width=W - .3, thick=.0035)
    else: marquee(q, ['PROJECT ARCADE'], W, 0, 0, h, 0, .385)
    for i, (f, o, m) in enumerate(LIT):
        if o is q: LIT[i] = (f, p, Matrix.Translation((0, -.10, z)) @ m)
    p.extend(q, Matrix.Translation((0, -.10, z))); p.box((W - .01, .19, h + .02), (0, .008, z), blk(), .008)
    for v in (-1, 1): p.box((W + .02, .24, .060), (0, 0, z + v * (h / 2 + .042)), blk(), .010); p.box((W + .02, .010, .062), (0, -.121, z + v * (h / 2 + .042)), trim(), .003)
    n = round(W / .1138); lampy = glow(col=(1, .45, .09), power=3.2)
    for v in (-1, 1):
        for i in range(n): u = -W / 2 + .06 + i * (W - .12) / (n - 1); p.lathe([(0, 0), (.0165, 0), (.0165, .006), (.0135, .009)], (u, -.126, z + v * (h / 2 + .042)), trim(), rot=(math.pi / 2, 0, 0), seg=20); p.lathe([(.0120, .006), (.0118, .012), (.007, .018), (0, .0195)], (u, -.126, z + v * (h / 2 + .042)), lampy, rot=(math.pi / 2, 0, 0), seg=16)
    for s in (-1, 1): p.box((.05, .012, hgt - z - h / 2), (s * W * .385, 0, (hgt + z + h / 2) / 2), blk(), .003); p.box((.012, .19, .20), (s * W * .385, 0, z + h / 2 + .12), blk(), .003)
    p.area((0, -.16, z), (0, -2.6, 0), W, 30, WARM, 175, h); p.area((0, 0, z - h / 2 - .09), (0, 0, 0), W - .2, 10, WARM, 160, .12); p.place((x, y, 0), math.radians(turn)); place_lit(p, (x, y, 0), math.radians(turn))


def vine_body(p, x, y0, y1, zt, r):
    """the clear body out of the mouth, down to the floor and straight along its lane, the tip turned in"""
    L = y0 - y1; f = film(); prof = []; n = 120
    pts = [(x, y0 - t * L, r + .004 + (zt - r) * max(0, 1 - t * L / 1.1) ** 2) for t in [i / n for i in range(n + 1)]]; bm = bmesh.new(); rings = []
    for i, (a, b, c) in enumerate(pts):
        e = 1 + .010 * math.sin(i * 2.1) + .007 * math.sin(i * 5.3); dd = (n - i) * L / n
        if dd < r: e *= math.sqrt(max(1 - (1 - dd / r) ** 2, .02))
        rings.append([bm.verts.new((a + r * e * math.cos(k * math.pi / 24), b, c + r * e * math.sin(k * math.pi / 24))) for k in range(48)])
    for a, b in zip(rings, rings[1:]):
        for k in range(48): bm.faces.new([a[k], b[k], b[(k + 1) % 48], a[(k + 1) % 48]])
    me = bpy.data.meshes.new('v'); bm.to_mesh(me); bm.free(); p._add(me, f, Matrix()); p.pipe([(a, b, c) for a, b, c in pts[:-3]], .013, plain(col=(.012, .012, .013), rough=.8), seg=8)


def film():
    if 'film' not in MATS:
        m = bpy.data.materials.new('film'); n, b, out = principled(m); k = n.noise(n.scale(world(n), (14, 5, 14)), 1, 5, .6, .6); nm = n.bump(k, .8, .014)
        gl = n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .13; n.set(gl.inputs['Normal'], nm); tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.92, .945, .95, 1); tl = n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = (.85, .88, .9, 1)
        lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .42; n.set(lw.inputs['Normal'], nm); m1 = n.new('ShaderNodeMixShader'); m1.inputs[0].default_value = .16; n.set(m1.inputs[1], tr); n.set(m1.inputs[2], tl)
        m2 = n.new('ShaderNodeMixShader'); n.set(m2.inputs[0], n.math('ADD', n.math('MULTIPLY', lw.outputs[1], .62), .06, clamp=True)); n.set(m2.inputs[1], m1); n.set(m2.inputs[2], gl); n.t.links.new(m2.outputs[0], out.inputs[0]); MATS['film'] = m
    return MATS['film']


def shell(L, over):
    """one floor, one wall tile, one beam: dark, so that the machines carry the light"""
    (x0, x1), (y0, y1), hgt = L['x'], L['y'], L['height']; W, Y, ym = x1 - x0, y1 - y0, (y0 + y1) / 2; r = Part('room')
    r.box((W + .3, Y + .3, .1), (0, ym, -.05), concrete(dark=(.017, .0158, .0148), light=(.034, .032, .030), rough=.145, joint=(2.5, 2.5), at=(1.25, .5), stain=.5), 0)
    wall, cei, skirt = powder(col=(.026, .0245, .023), rough=.55), powder(col=(.011, .0105, .010), rough=.7), powder(col=(.010, .0095, .009), rough=.5)
    r.box((W, .1, hgt), (0, y1 + .05, hgt / 2), wall, 0); r.box((W, .1, hgt), (0, y0 - .05, hgt / 2), wall, 0)
    if not over: r.box((W, Y, .1), (0, ym, hgt + .05), cei, 0)
    pitch = .28; rib = Part('rib')
    for s in (-1, 1):
        xx = s * x1; r.box((.1, Y, hgt), (xx + s * .05, ym, hgt / 2), wall, 0); n = int(Y / pitch)
        for i in range(n): r.box((.040, .14, hgt - .34), (xx - s * .020, y0 + pitch / 2 + i * pitch, hgt / 2 + .14), wall, .012)
        r.box((.05, Y, .28), (xx - s * .025, ym, .14), skirt, .004); r.box((.054, Y, .010), (xx - s * .027, ym, .286), trim('y'), .002)
        r.box((.06, Y, .06), (xx - s * .10, ym, hgt - .30), skirt, .004); r.box((.010, Y - .2, .016), (xx - s * .133, ym, hgt - .318), glow(col=(1, .62, .32), power=1.6), .002)
        if not over: r.area((xx - s * .15, ym, hgt - .34), (xx, ym, 1.4), Y - .4, 140, WARM, 125, .05)
    for i in range(int(W / pitch)): r.box((.14, .040, hgt - .34), (x0 + pitch / 2 + i * pitch, y1 - .020, hgt / 2 + .14), wall, .012)
    r.box((W, .05, .28), (0, y1 - .025, .14), skirt, .004); 
    if not over:
        for i in range(int(Y / 2.5)):
            y = y0 + 1.25 + i * 2.5
            for z in (hgt - .015, hgt - .305): r.box((W, .15, .013), (0, y, z), cei, .002)
            r.box((W, .009, .28), (0, y, hgt - .16), cei, .002)
        for s in (-1, 1): r.lathe([(.16, 0), (.16, Y)], (s * 3.9, y0, hgt - .55), alu(col=(.085, .083, .08), rough=.45, along='y'), 'y', 40); [r.lathe([(.16, 0), (.168, .004), (.168, .028), (.16, .032)], (s * 3.9, y0 + 1 + i * 2, hgt - .55), alu(col=(.12, .118, .115), rough=.4), 'y', 40) for i in range(int(Y / 2))]
    r.place()


def build(view, plan='row'):
    L = layout.HALLS[plan]; over = view == 'over'; (x0, x1), (y0, y1), hgt = L['x'], L['y'], L['height']
    setup((.34, .325, .31) if over else (.0035, .0033, .0031), exposure=.85 if over else .40); compositor(.10, 1.6, haze=None if over else (.034, .029, .024, .45), near=8, far=30)
    shell(L, over); bare = L.get('bare')
    if not bare: big_sign(L, view == 'phone')
    lx, a, b = L['line'] if not bare else (0, 60, 61); ln = Part('line'); wp = paint(col=(.66, .63, .57), rough=.38, worn=.30); ln.box((.050, b - a, .002), (lx, (a + b) / 2, .0012), wp, 0); ln.place()
    if not bare: put('lineFollower', (lx, -1.38 if view == 'phone' else .95, .004), 2.6, math.pi)
    for st in L['stations']:
        k, f, s = st['key'], st['form'], st['scale']; at = (*st['at'], 0); t = math.radians(st['turn']); M = Matrix.Translation(at) @ Matrix.Rotation(t, 4, 'Z')
        if f in ('upright', 'wide', 'race', 'booth', 'tall', 'low'):
            p, z = machine(st, [layout.SIGN[k]] + ([layout.SIGN[st['also']]] if st.get('also') else [])); controls(p, st)
            if not over: spots(p, st, hgt)
            else: p.area((0, -1.5, 3.7), (0, -.2, .9), .5, 60, NEUTRAL, 60)
            if k == 'weld': weld_bench(p, st, z); screen(M, 1, 'weld', (.0, .05, .95, .98), z, .62, .39, .43)
            if k == 'brakeSim': p.cyl(.17, .016, (-.42, .20, z), trim(), seg=64); p.cyl(.030, .12, (-.42, .20, z + .01), blk())
            p.place(at, t); place_lit(p, at, t); top, hd = (1.50, .29) if f == 'low' else (H, .335); plate_at(M @ Matrix.Translation((0, -.413, top - hd / 2 - .004)) @ Matrix.Rotation(math.atan2(.10, .34), 4, 'X'), [k] + ([st['also']] if st.get('also') else []), st['w'] - .02, hd - .055)
            if k == 'steering': put(k, (.375, .15, z), s, math.radians(-8), station=M); seat_rig(M); screen(M, -1, '03-slalom-chase-wide', (.18, .0, .82, .64), z)
            elif k == 'brakeSim': put(k, (-.42, .20, z + .085), s, math.radians(-72), station=M); screen(M, 1, '02-brake-chase-wide', (.21, .0, .85, .64), z); seat_rig(M, twin=True)
            elif k == 'carbonSeat': put(k, (0, .20, z), s, math.radians(-24), station=M)
            elif k == 'materialTest': put(k, (.06, .16, z), s, 0, station=M)
            elif k == 'lineFollower': drawing_board(M, z)
            elif k == 'telecaster': put('telecaster', (0, .24, z + .345), s, station=M, rot=(math.radians(76), 0, 0)); put('education', (-.03, .13, z + .04), s, station=M, rot=(math.radians(64), 0, 0))
        elif f == 'stage': stage(st, M, over); over or spots(Part('x'), st, hgt)
        elif f == 'case': case(st, M)
        elif f == 'glass':
            glass_cabinet(st, M)
            a0, a1 = -.62, -.62 - st['lane']; vx = 0; v = Part('vine')
            vine_body(v, vx, a0 + .10, a0 - min(3.0, st['lane'] - .1), .33, .10)
            for u in (-.24, .24): v.box((.028, a0 - a1, .002), (vx + u, (a0 + a1) / 2, .0012), wp, 0)
            for i in range(int((a0 - a1) / .5) + 1): v.box((.09, .020, .002), (vx - .31, a0 - i * .5, .0012), wp, 0)
            v.place(at, t)
        elif f == 'island': island(st, M, hgt)
        elif f == 'table': pool(st, M, hgt)
        elif f == 'seat': put('seat', (0, 0, .322), s, math.radians(-90), station=M)
    if not bare: wall_screen(L); counter(L['resume'])

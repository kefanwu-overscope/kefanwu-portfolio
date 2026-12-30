"""Project Arcade, the walkable game center. Everything stands where hall_layout.py says; the machines come from hall_v2.py (look B) and hall_b.py.
Built from pieces that repeat: wall panel, light bar, ceiling field, table body, display case, sign."""
from hall_v2 import *
import kit
import hall_v2 as V, hall_layout as LY
from hall_layout import ITEMS, ROOM, LOOP
BY = {i['key'] or i['id']: i for i in ITEMS}
SCHEME.update(seat=(OR, CY, YE), resume=(CY, YE, RE)); SCHEME['lineFollower'] = (YE, RE, CY); SCHEME['ftc'] = (RE, YE, CY); SCHEME['aura'] = (CY, YE, RE); SCHEME['ansysCfd'] = (BL, CY, YE)
ZONE = dict(entrance=CY, racing=OR, center=CY, showpiece=BL, music=CY, workshop=YE, pool=GR, robots=BL)
WHITE = lambda: plain(col=(.72, .73, .75), rough=.18, coat=.8)
DARK = lambda: plain(col=(.035, .038, .046), rough=.28, coat=.4)


def rival(o, col):
    """the same car in another team's colour: its largest surfaces are repainted"""
    me = o.data.copy(); area = [0.] * len(me.materials)
    for f in me.polygons: area[f.material_index] += f.area
    for k in sorted(range(len(area)), key=lambda k: -area[k])[:2]: me.materials[k] = plain(col=col, rough=.3, coat=.4)
    o.data = me


def race(st, M):
    """HOLD THE LINE: a track table with walls, cars on it, three big faders P, I, D in front, the race on the screen behind"""
    key, w, d = 'lineFollower', 2.62, 1.62; p = Part(key); R = table(p, M, key, w, d, .84, .88, .14); hw, hd = w / 2, d / 2; q = Part('t'); iw, il = 2.5, 1.5; c = SCHEME[key]
    q.box((iw, il, .012), (0, 0, -.012), plain(col=(.02, .1, .4), rough=.4), .001); face([(-iw / 2, -il / 2, -.005), (iw / 2, -il / 2, -.005), (iw / 2, il / 2, -.005), (-iw / 2, il / 2, -.005)], [(0, 0), (1, 0), (1, 1), (0, 1)], printed(file='road.jpg', own=.05, rough=.25), M @ R)
    P = [Vector(v) for v in LY.track_points(12)]; n = len(P); red, white = plain(col=(.76, .014, .004), rough=.55), plain(col=(.75, .75, .74), rough=.3, coat=.3); next(k for k in red.node_tree.nodes if k.type == 'BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value = .10      # walls in red and white blocks; the red hardly mirrors, or the blue table turns it magenta
    for s in (-1, 1):
        side = []
        for i in range(n): t = (P[(i + 1) % n] - P[i - 1]).normalized(); side.append(P[i] + Vector((-t.y, t.x)) * s * (LY.ROAD / 2 + .012))
        for i in range(n):
            a_, b_ = side[i], side[(i + 1) % n]; L = (b_ - a_).length
            if L > .004: q.box((L + .004, .014, .042), ((a_.x + b_.x) / 2, (a_.y + b_.y) / 2, .016), red if (i // 2) % 2 else white, .002, (0, 0, math.atan2(b_.y - a_.y, b_.x - a_.x)))
    for s in (-1, 1): q.box((iw, .07, .012), (0, s * (il / 2 - .030), .016), WHITE(), .003, (s * math.radians(24), 0, 0)); q.box((.07, il, .012), (s * (iw / 2 - .030), 0, .016), WHITE(), .003, (0, -s * math.radians(24), 0))      # banked rim
    p.extend(q, R); T['P'] = P
    for k, off, col in ((37, .045, None), (57, -.045, (.02, .16, .62)), (21, -.04, (.55, .30, .01)), (98, .0, (.62, .02, .02)), (150, .03, (.03, .35, .08))):
        t = (P[(k + 2) % n] - P[(k - 1) % n]).normalized(); x, y = P[k % n] + Vector((-t.y, t.x)) * off; o = put(key, (0, 0, -.004), st['scale'], 0, station=M @ R @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.atan2(t.y, t.x) + math.pi / 2, 4, 'Z'))
        if col: rival(o, col)
        else: T['lead'] = (M @ R @ Vector((x, y, 0)), (M @ R).to_3x3() @ Vector((t.x, t.y, 0)))
    # the deck: three faders as long as a hand, a red button
    p.box((1.50, .44, .68), (0, -hd - .20, .42), body(key), .02); p.box((1.42, .38, .10), (0, -hd - .19, .05), ink(), .006); rectangle(M @ Matrix.Translation((0, -hd - .4215, .43)), 1.46, .56, printed(file='front-B-%s.jpg' % key, own=own()), (.06, .10, .94, .74)); D = Matrix.Translation((0, -hd - .20, .845)) @ Matrix.Rotation(math.radians(13), 4, 'X'); q = Part('deck'); q.box((1.52, .46, .07), (0, 0, 0), DARK(), .018, seg=4); q.pipe([(u, v, .012) for u, v in rounded([(-.765, -.235), (.765, -.235), (.765, .235), (-.765, .235)], .03)], .008, edge(key), closed=True, seg=8)
    for i, (ch, col, v) in enumerate((('P', RE, .05), ('I', YE, -.09), ('D', CY, .10))):
        x = -.52 + i * .30; q.box((.22, .40, .006), (x, 0, .037), plain(col=(.012, .013, .017), rough=.35), .002); q.box((.018, .30, .004), (x + .035, -.0, .0405), ink(), .001); q.box((.010, .15 + v, .003), (x + .035, -.15 + (.15 + v) / 2, .0425), neon(col=col, see=1.4, cast=4.), .001); [q.box((.020, .002, .001), (x + .075, -.15 + j * .03, .0405), plain(col=(.6, .6, .6), rough=.5), 0) for j in range(11)]
        q.box((.110, .060, .040), (x + .035, v, .064), plain(col=PB[col], rough=.25, coat=.6), .012, seg=4); q.box((.080, .006, .004), (x + .035, v, .0845), plain(col=(.8, .8, .8), rough=.4), .001); sign(q, ch, .085, (x - .062, .125, .042), neon(col=(1, .97, .92), see=2.4, cast=3.), rot=(0, 0, 0), pen=24, thick=.004)
    push_button(q, (.50, 0, .036), RE, .075, .6); p.extend(q, D)
    for s in (-1, 1): p.box((.07, .09, 1.90), (s * (hw - .30), hd + .035, 1.60), body(key), .012)
    f = os.path.join(ART, 'screen-hold.png'); screen(p, M, 1.92, .86, (0, hd + .0, 1.97), f if os.path.exists(f) else 'screen-lap.jpg', (0, 0, 1, 1), 0, 1.5, key); p.box((1.98, .03, .94), (0, hd + .075, 1.97), strong(key), .008); rectangle(M @ Matrix.Translation((0, hd + .0915, 1.97)) @ Matrix.Rotation(math.pi, 4, 'Z'), 1.94, .90, printed(file='front-B-%s.jpg' % key, own=own()), (.1, .24, .9, .84))
    twice(p, M, key, 2.30, .44, (0, hd + .03, 2.70), st['sign'], st['shape'], 0); [head(p, (x, -.4, 3.3), (x * .7, 0, .9), 46, spread=62, shade=False) for x in (-.8, .8)]; p.place(M.translation, M.to_euler().z)


def duct(st, M):
    """GROWTH SPURT: the vessel at the player's end, the vine shoots through a long glass duct past fan, press and gap to the thing that glows at the end"""
    key, w = 'vineRobot', st['w']; hw = w / 2; p = Part(key); c = SCHEME[key]; y0, y1 = -.40, .42; zt = .84; mat = printed(file='front-B-%s.jpg' % key, own=own()); dp = y1 - y0; ym = (y0 + y1) / 2; blk_ = plain(col=(.022, .024, .030), rough=.35, coat=.3)
    p.box((w - .16, dp - .12, .12), (0, ym, .06), ink(), .008); p.box((w, dp, zt - .12), (0, ym, (zt + .12) / 2), strong(key), .014); rectangle(M @ Matrix.Translation((.30, y0 - .0015, .47)), w - .72, .62, mat, (0, .12, 1, .72)); p.pipe([(-hw + .06, y0 + .05, .10), (hw - .06, y0 + .05, .10)], .010, neon(col=c[1], see=1.4, cast=8.), seg=8); p.box((w + .03, dp + .03, .04), (0, ym, zt), body(key), .010); p.pipe([(-hw, y0 - .016, zt), (hw, y0 - .016, zt)], .009, light(c[0], 1.5, 7.), seg=8)
    x0, x1 = -.88, 1.66; a, b_ = y0 + .10, y1 - .06; z0, z1 = zt + .03, zt + .62; g = glass(more=.02); p.box((x1 - x0, b_ - a, .012), ((x0 + x1) / 2, (a + b_) / 2, z0), blk_, .001); p.box((x1 - x0, .012, z1 - z0), ((x0 + x1) / 2, b_, (z0 + z1) / 2), lit(col=(.004, .05, .16), see=.5, cast=.5, hw=1.4, hh=.35), .001); p.box((x1 - x0, .008, z1 - z0), ((x0 + x1) / 2, a, (z0 + z1) / 2), g, 0); p.box((x1 - x0, b_ - a, .008), ((x0 + x1) / 2, (a + b_) / 2, z1), g, 0)
    n = 6      # ribs of the duct, each with a line of light
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; fr = rect(a - .012, z0 - .012, b_ + .012, z1 + .012, .04); p.plate(fr, .05, (x, 0, 0), WHITE(), holes=[rect(a + .022, z0 + .010, b_ - .022, z1 - .026, .03)], plane='yz', bevel=.004); p.pipe([(x, u, v) for u, v in rect(a - .016, z0 - .016, b_ + .016, z1 + .016, .04)], .007, neon(col=(CY, c[0], YE)[i % 3], see=1.6, cast=6.), closed=True, seg=8)
    cy, cz = (a + b_) / 2, zt + .29
    # fan
    x = -.24; p.plate(circle(cy, cz, .235, 48), .035, (x, 0, 0), plain(col=PB[OR], rough=.3, coat=.4), holes=[circle(cy, cz, .205, 48)], plane='yz', bevel=.004); p.cyl(.045, .05, (x - .025, cy, cz), blk_, 'x', .006, 32)
    for i in range(5): t = i * 2 * math.pi / 5 + .3; p.box((.008, .080, .165), (x, cy + .115 * math.sin(t), cz + .115 * math.cos(t)), plain(col=PB[OR], rough=.3, coat=.4), .004, (-t, 0, math.radians(24)))
    # press: two jaws with warning stripes
    x = .60; st_ = [plain(col=PB[YE], rough=.35), ink()]
    for s in (-1, 1): p.box((.22, .34, .17), (x, cy, cz + s * .195), HB.trim('z'), .008); [p.box((.0277, .345, .030), (x - .097 + i * .0277, cy, cz + s * .118), st_[i % 2], .001) for i in range(8)]; p.cyl(.030, .06, (x, cy, cz + s * .30 - (.06 if s > 0 else 0)), HB.trim('z'), seg=24)
    # a gap in the floor, orange light below
    p.box((.30, b_ - a - .05, .004), (1.02, cy, z0 + .008), neon(col=OR, see=1.0, cast=5.), .001); [p.box((.020, b_ - a - .04, .012), (1.02 + s * .16, cy, z0 + .010), st_[0], .002) for s in (-1, 1)]
    # what has to be rescued: a glowing core in a cradle
    x = 1.44; p.lathe([(0, 0), (.10, 0), (.11, .01), (.07, .05), (.05, .10), (.06, .115), (0, .115)], (x, cy, z0 + .006), HB.trim(), seg=40); p.lathe([(.075 * math.sin(math.pi * i / 16), .075 - .075 * math.cos(math.pi * i / 16)) for i in range(17)], (x, cy, z0 + .115), neon(col=(1, .42, .02), see=3.2, cast=26.), seg=40); p.pipe([(x + .10 * math.cos(t), cy + .10 * math.sin(t), z0 + .19) for t in [i * math.pi / 20 for i in range(40)]], .006, HB.trim(), closed=True, seg=8)
    # the player's end: deck, one big button
    p.box((.62, .26, .06), (-1.38, y0 - .03, zt + .035), DARK(), .014, (math.radians(16), 0, 0), seg=4); p.box((.60, .16, .40), (-1.38, y0 - .02, .62), body(key), .02); push_button(p, (-1.38, y0 - .04, zt + .068), GR, .090, .65, (math.radians(16), 0, 0))
    for x in (-hw + .06, hw - .06): p.box((.06, .07, 1.55), (x, y1 - .04, 1.60), body(key), .010); p.pipe([(x, y1 - .08, .90), (x, y1 - .08, 2.30)], .007, light(c[1], 1.4, 5.), seg=8)
    p.box((w - .06, .02, .84), (0, y1 - .01, 1.90), strong(key), .004); f = os.path.join(ART, 'screen-duct.png'); screen(p, M, 2.30, .66, (-.50, y1 - .10, 1.87), f if os.path.exists(f) else 'screen-strings.jpg', (0, 0, 1, 1) if os.path.exists(f) else (0, .3, 1, .55), 0, 1.4, key); rectangle(M @ Matrix.Translation((1.17, y1 - .022, 1.87)), .72, .66, mat, (.28, .1, .72, .68))
    board(p, M, key, 2.70, .42, (0, y1 - .06, 2.50), st['sign'], st['shape'], .04); [head(p, (x, -1.2, 3.2), (x, cy, 1.1), 34, spread=54, shade=False) for x in (-1.2, 0, 1.2)]; p.place(M.translation, M.to_euler().z)
    s = st['scale']; at = Vector((-1.24, cy, zt + .022)); put(key, at, s, math.pi, station=M); L = 1.62; o = Part('v'); r = .072 * s; zc = .215 * s; HB.vine_body(o, 0, 0, -L, zc, r); o.bits = [(m_, mt, mm) for m_, mt, mm in o.bits]
    for m_, mt, mm in o.bits:      # inside the duct the body runs level: the drop of the first metre is taken out
        for v in m_.vertices: t = max(0, 1 + v.co.y / 1.1) if False else max(0, 1 - (-v.co.y) / 1.1); v.co.z += (zc - r) * (1 - t * t) + .035
    o.place(M @ (at + Vector((.18, 0, 0))), math.pi / 2 + M.to_euler().z)


def striker(st, M):
    """STRETCH GOAL: the tensile tester in the middle, a crank in front, a tall scale of light beside it like a high striker"""
    key, w = 'materialTest', st['w']; hw = w / 2; p = Part(key); c = SCHEME[key]; y0, y1 = -.62, .60; o = rounded([(-hw, y0), (hw, y0), (hw, y1), (-hw, y1)], .10, 10); ins = lambda e: rounded([(-hw + e, y0 + e), (hw - e, y0 + e), (hw - e, y1 - e), (-hw + e, y1 - e)], .08, 8)
    p.plate(ins(.06), .08, (0, 0, .04), ink()); p.plate(o, .34, (0, 0, .25), body(key), bevel=.006); p.plate(ins(.03), .006, (0, 0, .423), rubber(grain=420)); p.pipe([(u, v, .10) for u, v in o], .010, light(c[0], 1.5, 8.), closed=True, seg=8); rectangle(M @ Matrix.Translation((0, y0 - .0015, .26)), w - .24, .28, printed(file='front-B-%s.jpg' % key, own=own()), (.0, .28, 1, .50))
    p.box((w, .05, 2.25), (0, y1 - .04, 1.54), strong(key), .008); p.box((1.16, .012, 1.95), (-.30, y1 - .072, 1.46), lit(col=PB[c[2]], see=.32, cast=1., hw=.6, hh=1.), .004); p.pipe([(u, y1 - .075, v) for u, v in rect(-hw + .02, .45, hw - .02, 2.64, .04)], .009, edge(key), closed=True, seg=8)
    # the scale: thirty bars from green over yellow to red, a bell of light on top
    x, z0, z1 = .66, .46, 3.72; p.box((.40, .16, z1 - z0), (x, y1 - .17, (z0 + z1) / 2), plain(col=(.012, .013, .017), rough=.28, coat=.5), .02); p.pipe([(x + u, y1 - .255, v) for u, v in rect(-.195, z0 + .01, .195, z1 - .01, .03)], .008, edge(key), closed=True, seg=8); n = 30
    for i in range(n):
        t = i / (n - 1); col = GR if t < .5 else YE if t < .78 else OR if t < .9 else RE; z = z0 + .12 + t * (z1 - z0 - .24); on = i < 21; p.box((.30, .012, .062), (x, y1 - .254, z), neon(col=col, see=.72, cast=5.) if on else plain(col=tuple(.045 * k + .008 for k in PB[col]), rough=.3), .004)
    p.lathe([(0, 0), (.11, 0), (.13, .02), (.12, .09), (.07, .15), (0, .17)], (x, y1 - .17, z1), neon(col=YE, see=1.6, cast=10.), seg=40)
    # the crank on its post
    p.box((.16, .16, .50), (.20, y0 + .14, .66), WHITE(), .02); q = Part('crank'); q.cyl(.045, .10, (0, 0, 0), HB.trim(), 'y', .006, 40); r0 = .19; q.pipe([(r0 * math.cos(i * math.pi / 32), -.04, r0 * math.sin(i * math.pi / 32)) for i in range(64)], .016, plain(col=PB[RE], rough=.25, coat=.6), closed=True, seg=14); [q.box((.30 if False else .36, .016, .030), (0, -.035, 0), HB.trim(), .004, (0, k * math.pi / 3 + .3, 0)) for k in range(3)]; q.cyl(.022, .13, (r0 * .87, -.17, r0 * .45), ink(), 'y', .008, 28); p.extend(q, Matrix.Translation((.20, y0 + .06, 1.03)) @ Matrix.Rotation(math.radians(-14), 4, 'X'))
    p.box((.10, .10, .52), (-.74, y0 + .14, .66), WHITE(), .02); push_button(p, (-.74, y0 + .14, .925), YE, .045, .6)
    board(p, M, key, 1.36, .84, (-.24, y1 - .10, 3.12), st['sign'], st['shape'], .04, lift=-.05); [head(p, (u, -1.5, 3.6), (-.30, .1, 1.3), 50, spread=44, shade=False) for u in (-.9, .3)]; p.place(M.translation, M.to_euler().z); put(key, (-.32, .18, .43), st['scale'], 0, station=M)


def turntable(st, M):
    """jA/Cket: the whole product on a plain form, on a lit disc that turns, its name on an arch above"""
    key, r = 'jacket', st['w'] / 2; p = Part(key); c = SCHEME[key]; ring = lambda q, n=72: circle(0, 0, q, n); p.plate(ring(r - .07), .08, (0, 0, .04), ink()); p.plate(ring(r), .22, (0, 0, .19), body(key), bevel=.008); p.plate(ring(r + .003), .05, (0, 0, .235), strong(key), bevel=.002); p.pipe([(u, v, .10) for u, v in ring(r + .002)], .010, light(c[0], 1.5, 9.), closed=True, seg=8)
    p.plate(ring(r - .10), .04, (0, 0, .32), body(key), bevel=.004); p.pipe([(u, v, .315) for u, v in ring(r - .095)], .008, neon(col=(.80, .92, 1), see=2.0, cast=7.), closed=True, seg=8); p.plate(ring(r - .16), .004, (0, 0, .342), rubber(grain=420))
    for s in (-1, 1): p.cyl(.020, 2.00, (s * (r - .045), 0, .30), WHITE(), seg=28); p.cyl(.034, .03, (s * (r - .045), 0, .30), HB.trim(), seg=28)
    twice(p, M, key, 1.70, .36, (0, 0, 2.42), st['sign'], st['shape'], 0); [head(p, at, (0, 0, 1.3), pw, spread=36, shade=False) for at, pw in (((-1.3, -2.2, 3.5), 13), ((1.5, -1.4, 3.5), 9), ((.2, 2.0, 3.4), 10))]
    k = st['scale']; t = math.radians(-72); z = .80; o = put(key, (0, 0, z), k, t, station=M); me = o.data; sh = {i for i, m_ in enumerate(me.materials) if 'shell' in m_.name}
    v = [me.vertices[i].co for f in list(me.polygons)[::7] if f.material_index in sh for i in list(f.vertices)[:1]]; b = [q for q in v if .10 < q.z < .26 and abs(q.x) < .20]; cx, cy = sum(q.x for q in b) / len(b), (min(q.y for q in b) + max(q.y for q in b)) / 2; hx, hy = .115, .36 * (max(q.y for q in b) - min(q.y for q in b)); form = plain(col=(.30, .32, .35), rough=.6); q = Part('form')
    prof = [(.02, .92), (.12, .90), (.26, .92), (.40, 1.0), (.47, .92), (.52, .62), (.545, .42), (.60, .38), (.605, .0)]; bm = bmesh.new(); rows = [[bm.verts.new((cx + hx * f * math.cos(a), cy + min(hy, .085) * (f if f > .5 else f * 1.2) * math.sin(a), h)) for a in [j * math.pi / 24 for j in range(48)]] for h, f in [(.02, .0001)] + prof]      # a plain torso, smaller than the jacket everywhere
    for a_, b_ in zip(rows, rows[1:]):
        for j in range(48): bm.faces.new([a_[j], a_[(j + 1) % 48], b_[(j + 1) % 48], b_[j]])
    fm = bpy.data.meshes.new('form'); bm.to_mesh(fm); bm.free(); q._add(fm, form, Matrix()); q.cyl(.014, (z - .34) / k + .04, (cx, cy, -(z - .34) / k), HB.trim(), seg=24); q.cyl(.10, .010, (cx, cy, -(z - .345) / k), HB.trim(), seg=48); p.place(M.translation, M.to_euler().z)
    q.place((0, 0, 0)).matrix_world = o.matrix_world


def scan(st, M):
    """an open booth at the end of the avenue: scanner on a pedestal, its beam in the air, this hall as points on the big screen"""
    key, w = 'scanner', st['w']; hw = w / 2; p = Part(key); c = SCHEME[key]; y0, y1 = st['y0'], st['y1']; o = rounded([(-hw, y0), (hw, y0), (hw, y1), (-hw, y1)], .14, 10); ins = lambda e: rounded([(-hw + e, y0 + e), (hw - e, y0 + e), (hw - e, y1 - e), (-hw + e, y1 - e)], .11, 8)
    p.plate(ins(.06), .06, (0, 0, .03), ink()); p.plate(o, .08, (0, 0, .10), body(key), bevel=.004); p.plate(ins(.03), .006, (0, 0, .143), rubber(grain=420)); p.pipe([(u, v, .10) for u, v in o], .010, light(c[0], 1.5, 8.), closed=True, seg=8)
    flank(p, M, key, [(y1, .14, .01), (y1, 2.75, .08), (.22, 2.75, .08), (.16, 1.3, .3), (.05, .14, .01)], hw, y0=-.2); p.box((w - .02, .03, 2.60), (0, y1 - .04, 1.45), body(key), .004); rectangle(M @ Matrix.Translation((0, y1 - .0565, .52)), w - .06, .62, printed(file='front-B-%s.jpg' % key, own=own()), (0, .30, 1, .62))
    f = os.path.join(ART, 'screen-scan2.png'); screen(p, M, 2.70, 1.70, (0, y1 - .12, 1.78), f if os.path.exists(f) else HB.SHOTS['scan'], (0, 0, 1, 1), 0, 1.7, key, 1.)
    x, y, zt = -.72, -.42, .86; p.lathe([(0, 0), (.28, 0), (.29, .01), (.29, .035), (.21, .06), (.13, .10), (.12, .18), (.12, .56), (.15, .64), (.36, .69), (.38, .70), (.38, .725), (0, .725)], (x, y, .145), strong(key, 0), seg=72); p.pipe([(x + .382 * math.cos(i * math.pi / 32), y + .382 * math.sin(i * math.pi / 32), .858) for i in range(64)], .007, edge(key), closed=True, seg=8)
    e = Vector((x, y - .10, zt + .335 * st['scale']))
    for i in range(26): a = math.radians(-128 + i * 4.2); fan(M, e, e + Vector((math.cos(a), math.sin(a), -.10)) * (2.1 if i < 25 else 2.6), c[0], .9 if i == 25 else .05 + .30 * (i / 25) ** 2, .0045 if i == 25 else .0028)
    q = Part('c'); q.box((.34, .16, .05), (0, 0, 0), ink(), .01); push_button(q, (.09, 0, .025), RE, .034, .5); dots(q, '000', (-.06, 0, .030), (0, 0, 0), .0085, 20, 7); p.extend(q, Matrix.Translation((.30, y0 + .20, .98)) @ Matrix.Rotation(math.radians(24), 4, 'X')); p.box((.07, .07, .82), (.30, y0 + .22, .55), body(key), .01)
    [head(p, (u, -.90, 2.90), (x, y, 1.2), 26, spread=50, shade=False) for u in (-1.1, -.2)]; board(p, M, key, 2.30, .92, (0, .42, 3.22), st['sign'], st['shape'], .04, lift=.02); p.place(M.translation, M.to_euler().z); put(key, (x, y, zt + .012), st['scale'], 0, station=M)


def display(st, M):
    """a project to look at: a large lit case, bright inside, its colour behind"""
    key, w, d = st['key'], 1.50, .92; hw = w / 2; y0, y1 = st['y0'], st['y1']; p = Part('case'); low = st.get('low', 0); zb, zt = .62 - low, 2.12 - low; c = SCHEME[key]; ym = (y0 + y1) / 2; hd = d / 2
    p.box((w - .10, d - .10, .08), (0, ym, .04), ink(), .006); p.box((w, d, zb - .08), (0, ym, (zb + .08) / 2), body(key), .012); rectangle(M @ Matrix.Translation((0, y0 - .0015, .36 - low * .5)), w - .04, .44 - low * .55, printed(file='front-B-prize.jpg', own=own()), (.02, .12, .98, .62)); p.box((w, d, .12), (0, ym, zt + .06), body(key), .012); p.box((w - .10, d - .10, .010), (0, ym, zb + .004), plain(col=(.5, .5, .5), rough=.4), .002)
    p.box((w, .03, zt - zb), (0, y1 - .015, (zb + zt) / 2), strong(key), .003); p.box((w - .04, .010, zt - zb - .01), (0, y1 - .036, (zb + zt) / 2), lit(col=PB[c[0]], see=.42, cast=1.4, hw=hw, hh=.8), .002); rectangle(M @ Matrix.Translation((0, y1 + .0015, 1.37 - low)) @ Matrix.Rotation(math.pi, 4, 'Z'), w - .06, 1.40, printed(file='side-B-prize.jpg', own=own()), (0, .1, 1, .57))
    for z in (zb, zt): p.pipe([(u, v, z) for u, v in rect(-hw - .004, y0 - .004, hw + .004, y1 + .004, .012)], .009, edge(key), closed=True, seg=8)
    for sx in (-1, 1): p.box((.018, .018, zt - zb), (sx * (hw - .010), y0 + .010, (zb + zt) / 2), HB.trim('z'), .003); p.box((.005, d - .05, zt - zb - .01), (sx * (hw - .008), ym, (zb + zt) / 2), glass(), 0)
    p.box((w - .04, .005, zt - zb - .01), (0, y0 + .008, (zb + zt) / 2), glass(), 0)
    for x in (-.45, .45): p.lathe([(.030, 0), (0, .0002)], (x, y0 + .16, zt - .012), glow(col=NEUTRAL, power=7), rot=(math.pi, 0, 0), seg=24); p.area((x, y0 + .16, zt - .02), (x * .3, ym, zb + .35), .09, 46 * T['spot'], NEUTRAL, 110)
    board(p, M, key, 1.20, .30, (0, y0 - .035, zt + .19), st['sign'], 'box', .06, thick=.05); up = {'ansysCfd': .52, 'javelin': .62, 'aura': .22, 'ftc': .16, 'formlabs': .28, 'seat': .22}[key]; p.cyl(.010, up, (0, ym, zb + .01), HB.trim('z'), seg=16); p.cyl(.15, .012, (0, ym, zb + .01), HB.trim(), seg=48); p.cyl(.09, .010, (0, ym, zb + up), HB.trim(), seg=40); p.place(M.translation, M.to_euler().z)
    put(key, (0, ym, zb + .014 + up), st['scale'], {'aura': -.5, 'javelin': math.radians(14), 'ftc': math.radians(-62), 'ansysCfd': .10, 'formlabs': -.35, 'seat': math.radians(-125)}[key], station=M)


def counter(st, M):
    """the service counter: the resume lies on it, a page of it stands lit behind"""
    key, w, d, z = 'resume', st['w'], st['y1'] - st['y0'], 1.04; hw, hd = w / 2, d / 2; p = Part('counter'); c = SCHEME[key]; p.box((w - .12, d - .12, .10), (0, 0, .05), ink(), .006); p.box((w, d, z - .10), (0, 0, (z + .10) / 2), body(key), .02); p.box((w + .06, d + .06, .045), (0, 0, z + .022), DARK(), .014, seg=4)
    p.box((w - .16, .012, .46), (0, -hd - .002, .56), lit(col=PB[CY], see=.42, cast=1.4, hw=hw, hh=.25), .004)
    for i in range(5): p.pipe([(-hw + .10, -hd - .012, .40 + i * .08), (hw - .10, -hd - .012, .40 + i * .08)], .005, neon(col=(.80, .90, 1), see=1.2, cast=2.), seg=6)
    p.pipe([(u, v, .075) for u, v in rounded([(-hw + .04, -hd + .04), (hw - .04, -hd + .04), (hw - .04, hd - .04), (-hw + .04, hd - .04)], .05)], .010, light(CY, 1.4, 8.), closed=True, seg=8)
    page = plain(col=(.80, .80, .78), rough=.6); word = plain(col=(.10, .11, .13), rough=.7); zz = z + .046
    for k, x in enumerate((-.30, .10)): q = Part('t'); q.box((.216, .279, .004), (0, 0, .002), page, 0); [q.box((.165 if i % 6 else .070, .0024, .0003), (0 if i % 6 else -.047, .118 - i * .0100, .0043), word, 0) for i in range(24)]; p.extend(q, Matrix.Translation((x, -.12, zz)) @ Matrix.Rotation(math.radians(6 - k * 14), 4, 'Z'))
    for s in (-1, 1): p.box((.06, .06, 1.50), (s * (hw - .10), hd - .06, 1.78), body(key), .01)
    p.box((.86, .05, 1.10), (.62, hd - .07, 1.66), DARK(), .01); r = Part('r'); r.box((.80, .008, 1.04), (0, 0, 0), lit(col=(.86, .88, .90), see=.75, cast=1.2, hw=.4, hh=.52), .002)
    r.box((.34, .004, .040), (-.16, -.007, .44), word, 0); [r.box(((.62 if i % 4 else .20) * (1 if i % 3 else .86), .004, .010), (-.33 + (.62 if i % 4 else .20) * (1 if i % 3 else .86) / 2, -.007, .34 - i * .037), word if i % 4 else plain(col=PB[CY], rough=.6), 0) for i in range(22)]; p.extend(r, Matrix.Translation((.62, hd - .102, 1.66)))
    board(p, M, key, 2.40, .44, (0, hd - .08, 2.60), ('RESUME',), 'pill', .04); p.area((0, -.35, 2.3), (0, -.1, 1.0), .8, 24 * T['spot'], NEUTRAL, 100, .1); p.place(M.translation, M.to_euler().z)


def platform(st, M):
    w, d = st['w'], st['y1'] - st['y0']; p = Part('stage'); o = rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], .05); p.plate(o, st['h'], (0, 0, st['h'] / 2), WHITE(), bevel=.004); p.plate([(u * .985, v * .965) for u, v in o], .004, (0, 0, st['h'] + .001), plain(col=(.05, .055, .065), rough=.35), bevel=.001); p.pipe([(-w / 2, -d / 2 - .004, .05), (w / 2, -d / 2 - .004, .05)], .010, light(CY, 1.5, 8.), seg=8); p.place(M.translation, M.to_euler().z)


def bench(st, M):
    w = st['w']; p = Part('bench'); p.box((w, .44, .10), (0, .02, .05), ink(), .01); p.box((w, .54, .22), (0, .02, .26), WHITE(), .02); n = 3
    for i in range(n): x = (i - 1) * w / n; p.box((w / n - .02, .54, .10), (x, .0, .42), rubber(col=(.012, .09, .028), rough=.5, grain=300), .03, seg=4); p.box((w / n - .02, .12, .36), (x, .22, .62), rubber(col=(.012, .09, .028), rough=.5, grain=300), .03, (math.radians(-8), 0, 0), seg=4)
    p.pipe([(-w / 2 + .02, -.25, .16), (w / 2 - .02, -.25, .16)], .009, light(GR, 1.4, 7.), seg=8); p.place(M.translation, M.to_euler().z)


def rack(st, M):
    """cues are not needed here: the triangle, the cue ball trays and chalk of the lounge"""
    p = Part('rack'); p.box((1.20, .06, 1.30), (0, .10, 1.30), WHITE(), .01); p.box((1.12, .02, 1.22), (0, .065, 1.30), lit(col=PB[GR], see=.30, cast=.8, hw=.6, hh=.6), .004)
    for z in (.95, 1.35): p.box((1.08, .16, .024), (0, .0, z), DARK(), .006)
    [HB.ball(p, -.42 + i * .12, .0, .963, c) for i, c in enumerate(((.86, .42, .01), (.008, .055, .42), (.62, .012, .012), (.90, .15, .008), (.008, .19, .06), (.24, .018, .012), (.010, .010, .010), (.8, .78, .7)))]; t = [(-.16, 0), (.16, 0), (0, .277)]; p.pipe([(u - .22, .0, 1.38 + v) for u, v in t], .014, plain(col=(.08, .03, .015), rough=.3, coat=.5), closed=True, bend=.05, seg=10); [p.box((.024, .024, .024), (.18 + i * .07, 0, 1.375), plain(col=(.01, .22, .42), rough=.9), .003) for i in range(4)]; p.place(M.translation, M.to_euler().z)


def air(st, M):
    """the aircraft, large, in flight over the avenue"""
    put('javelin', (0, 0, 2.90), st['scale'], math.radians(118), station=M); p = Part('air'); H = ROOM['height']
    for x, y in ((-.35, -.62), (.35, .62)): p.cyl(.004, H - 3.40, (x, y, 3.40), HB.trim('z'), seg=8)
    for a, b in (((-1.5, -2.4, 4.0), (0, 0, 3.3)), ((1.5, -2.4, 4.0), (0, 0, 3.3)), ((0, 2.4, 4.0), (0, 0, 3.3))): head(p, a, b, 60, .14, 60)
    p.place(M.translation, M.to_euler().z)


def lay(st, M): V.layup(st, M)
MAKE.update(air=air, turntable=turntable, race=race, duct=duct, striker=striker, scan=scan, display=display, counter=counter, platform=platform, bench=bench, rack=rack, layup=lay)


# ---------------------------------------------------------------- the room
@material('floor')
def floor(n, b, out, a=(.085, .090, .108), c=(.120, .127, .150), rough=.11):
    """poured resin, fine speckle, a soft mirror"""
    w = world(n); g = n.noise(w, .8, 5, .6); s = n.math('GREATER_THAN', n.noise(w, 420, 1), .66); n.set(b.inputs['Base Color'], n.mix(n.math('MULTIPLY', s, .16), n.mix(g, a, c), (.42, .46, .52))); n.set(b.inputs['Roughness'], n.lerp(n.noise(w, 3, 5, .7), rough - .04, rough + .08)); b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .07


def room(over):
    (x0, x1), (y0, y1), H = ROOM['x'], ROOM['y'], ROOM['height']; W, Y, xm, ym = x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2; r = Part('room'); wall, ceil = satin(col=(.070, .077, .098), rough=.45), satin(col=(.028, .031, .044), rough=.6, coat=0.); led = neon(col=(.80, .90, 1), see=2.2, cast=7.)
    r.box((W + .4, Y + .4, .1), (xm, ym, -.05), floor(), 0)
    # floor: the loop as an inlaid line, a branch to the counter, a field of colour under each zone
    loop = [tuple(q) for q in LOOP[:-1]]; path = rounded3([(x, y, 0) for x, y in loop], 1.3, True, 12)
    def ribbon(pts, w, mat, z=.0012, closed=True):
        n = len(pts); L = []
        for i in range(n):
            a = pts[i - 1] if closed or i else pts[0]; b = pts[(i + 1) % n] if closed or i < n - 1 else pts[-1]; t = (Vector(b) - Vector(a)).normalized(); s = Vector((-t.y, t.x, 0)) * w / 2; L.append((Vector(pts[i]) + s, Vector(pts[i]) - s))
        me = bpy.data.meshes.new('ribbon'); vs = [tuple(Vector((q.x, q.y, z))) for pr in L for q in pr]; me.from_pydata(vs, [], [(2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)) for i in range(n if closed else n - 1)]); me.materials.append(mat); o = bpy.data.objects.new('ribbon', me); bpy.context.scene.collection.objects.link(o)
    ribbon(path, .16, plain(col=PB[CY], rough=.16, coat=.5)); ribbon([(-2.2, 2.55, 0), (-3.4, 1.95, 0), (-4.9, 1.60, 0)], .16, plain(col=PB[YE], rough=.16, coat=.5), .0010, False)
    pads = [((-3.62, 6.45), (1.72, 3.5), 4, PB[OR]), ((-1.88, 6.57), (1.72, 3.5), 4, PB[RE]), ((.10, 11.05), (3.5, 5.0), 0, PB[BL]), ((2.62, 6.75), (3.5, 3.6), -6, PB[CY]), ((-4.0, 16.95), (4.9, 4.0), 0, (.05, .20, .09)), ((3.20, 16.10), (3.9, 3.6), -38, PB[YE]), ((0, 20.55), (4.2, 2.6), 0, PB[GR])]
    for (x, y), (w, d), t, c in pads:
        o = [(u * math.cos(math.radians(t)) - v * math.sin(math.radians(t)) + x, u * math.sin(math.radians(t)) + v * math.cos(math.radians(t)) + y) for u, v in rounded([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], .5, 10)]; r.plate(o, .0014, (0, 0, .0004), plain(col=tuple(.55 * k + .02 for k in c), rough=.18, coat=.5), bevel=0)
    for k in range(5):      # arrows on the avenue that lead in, colour by colour
        y = 2.9 + k * 1.02; c = PB[(OR, YE, CY)[k % 3]]; e = .80; r.plate([(.16 - e, y), (.16, y + .45), (.16 + e, y), (.16 + e, y + .26), (.16, y + .71), (.16 - e, y + .26)], .0018, (0, 0, .0004), plain(col=c, rough=.16, coat=.5), bevel=0)
    for (x, y), a, b, t, c in (((-6.0, 7.8), .50, 5.0, 0, CY), ((5.95, 7.8), .50, 4.6, 0, YE), ((5.0, 15.2), .0, 0, 0, CY)):
        if a: r.plate(rounded([(x - a / 2, y - b / 2), (x + a / 2, y - b / 2), (x + a / 2, y + b / 2), (x - a / 2, y + b / 2)], .2, 6), .0014, (0, 0, .0003), plain(col=tuple(.7 * k for k in PB[c]), rough=.18, coat=.5), bevel=0)
    # walls: panels with a light bar between them, a dark foot, a coloured band under the ceiling
    def zone(x, y): return next((z['id'] for z in LY.ZONES if z['box'][0] <= x <= z['box'][2] and z['box'][1] <= y <= z['box'][3]), 'racing')
    def side(p0, p1, n, skip=(), art=()):
        a, b = Vector((*p0, 0)), Vector((*p1, 0)); L = (b - a).length; t = (b - a) / L; w = L / n; turn = math.atan2(t.y, t.x); inward = Vector((-t.y, t.x, 0)) * -1; r.box((L + .2, .1, H), ((a + b) / 2) - inward * .05 + Vector((0, 0, H / 2)), wall, 0, (0, 0, turn))
        for i in range(n):
            m = a + t * w * (i + .5); c = ZONE[zone(*(m + inward * .8)[:2])]
            if i in skip: continue
            r.box((w - .16, .05, 2.75), m + inward * .025 + Vector((0, 0, 1.72)), satin(col=(.150, .162, .198), rough=.26, coat=.4), .016, (0, 0, turn)); r.box((w - .16, .02, .56), m + inward * .02 + Vector((0, 0, 3.52)), lit(col=PB[c], see=.42, cast=1.6, hw=w / 2, hh=.28), .004, (0, 0, turn))
            k = dict(art).get(i)
            if k: rectangle(Matrix.Translation(m + inward * .052 + Vector((0, 0, 1.95))) @ Matrix.Rotation(turn, 4, 'Z'), w - .22, (w - .22) * .60, printed(file='front-B-%s.jpg' % k, own=.05))
        for i in range(n + 1):
            m = a + t * w * i
            if 0 < i < n and not (i in skip and i - 1 in skip): r.pipe([m + inward * .03 + Vector((0, 0, .35)), m + inward * .03 + Vector((0, 0, 3.82))], .016, led, seg=8)
        r.box((L, .06, .22), (a + b) / 2 + inward * .03 + Vector((0, 0, .11)), DARK(), .004, (0, 0, turn)); return w
    side((x0, y0), (x0, y1), 8, art=((0, 'steering'), (5, 'pool'), (7, 'pool'))) if False else None
    side((x0, y1), (x1, y1), 7, art=((1, 'pool'), (5, 'vineRobot'))); side((x1, y1), (x1, y0), 8, art=((0, 'scanner'), (7, 'carbonSeat'), (6, 'steering'))); side((x1, y0), (x0, y0), 7, skip=(3,), art=((1, 'brakeSim'), (5, 'telecaster'), (0, 'pool'), (6, 'lineFollower'))); side((x0, y0), (x0, y1), 8, art=((7, 'pool'), (0, 'education'), (6, 'pool')))
    # the doors behind the visitor: two leaves of frosted, lit glass
    e = LY.ENTRANCE['door']; h = e['height']; r.box((e['x1'] - e['x0'] + .5, .10, h + .30), (0, .05, (h + .30) / 2), WHITE(), .01)
    for s in (-1, 1): r.box((1.52, .04, h - .06), (s * .80, .115, h / 2), lit(col=(.30, .66, .90), see=.75, cast=3., hw=.8, hh=1.4), .006); r.box((1.54, .05, .10), (s * .80, .12, .06), HB.trim(), .004); r.box((1.54, .05, .06), (s * .80, .12, h - .05), HB.trim(), .004); [r.box((.05, .05, h - .05), (s * .80 + t * .75, .12, h / 2), HB.trim('z'), .004) for t in (-1, 1)]; r.pipe([(s * .15, .20, .80), (s * .15, .20, 1.70)], .016, HB.trim('z'), seg=12); [r.cyl(.010, .07, (s * .15, .135, z), HB.trim(), 'y', seg=12) for z in (.85, 1.65)]
    r.pipe([(-1.86, .13, .0), (-1.86, .13, h + .32), (1.86, .13, h + .32), (1.86, .13, 0)], .016, neon(col=CY, see=1.8, cast=10.), seg=10, bend=.08)
    if over: parts(r); return
    # ceiling: dark, washed with the colour of each zone; the loop runs above as a line of light
    r.box((W, Y, .1), (xm, ym, H + .05), ceil, 0); beam = satin(col=(.045, .050, .066), rough=.5)
    for i in range(1, 8): r.box((W, .12, .22), (xm, y0 + i * Y / 8, H - .11), beam, .006)
    for i in range(1, 7): r.box((.12, Y, .16), (x0 + i * W / 7, ym, H - .08), beam, .006)
    top = [q + Vector((0, 0, 4.02)) for q in path]; r.pipe(top, .034, neon(col=(.80, .90, 1), see=2.6, cast=16.), closed=True, seg=10); r.pipe([Vector(((q.x) * .93, (q.y - 9.6) * .95 + 9.6, 4.10)) for q in top], .020, neon(col=CY, see=1.8, cast=12.), closed=True, seg=10)
    for i in range(0, len(top), 11): r.cyl(.006, H - 4.02, top[i], HB.trim('z'), seg=8)
    def ring(cx, cy, a, b, z, c, rr=.028): r.pipe([(x + cx, y + cy, z) for x, y in rounded([(-a, -b), (a, -b), (a, b), (-a, b)], min(a, b) * .9, 14)], rr, neon(col=c, see=1.9, cast=14.), closed=True, seg=10); [r.cyl(.006, H - z, (cx + s * a * .8, cy + t * b * .55, z), HB.trim('z'), seg=8) for s in (-1, 1) for t in (-1, 1)]
    ring(-4.0, 16.95, 1.9, 1.35, 3.35, GR); ring(-4.0, 16.95, 2.25, 1.70, 3.55, (.80, .90, 1), .020); [ring(5.6, 16.35 + k, 2.4 - abs(k) * .3, .55, 3.75, c, .022) for k, c in ((-1.4, CY), (0, (.80, .90, 1)), (1.4, GR))]
    for s in (-1, 1):       # arrows over the racers
        for k, c in enumerate((OR, RE, YE)): x, y = s * 2.95, 8.4 + k * .8; r.pipe([(x - 1.2, y - .45, 3.95), (x, y + .35, 3.95), (x + 1.2, y - .45, 3.95)], .024, neon(col=c, see=1.8, cast=14.), seg=10)
    wash = lambda x, y, a, b, c, pw: r.area((x, y, H - .75), (x, y, H), a, pw * T['wash'], c, 175, b)
    WO = (1, .24, 0)       # an orange with some yellow: where it meets the cyan the ceiling turns white, not violet
    wash(0, 2.2, 13, 3, CY, 130); wash(-3, 6.6, 4, 4, WO, 125); wash(3, 6.6, 4, 4, WO, 105); wash(-7, 8.0, 2.4, 7, CY, 120); wash(7, 8.0, 2.4, 6, YE, 105); wash(-5, 17.2, 6, 6, GR, 120); wash(5.4, 17.0, 5.5, 7, CY, 170); wash(0, 13.0, 4.5, 5, CY, 100); wash(0, 20.8, 5, 1.6, GR, 60)
    for x, y in ((0, 2.6), (-5.6, 2.6), (5.2, 2.4), (3.4, 11.4), (0, 15.4), (-5.6, 8.2), (5.6, 8.2), (5.6, 19.6), (5.5, 12.6), (-4.2, 12.0), (-4.6, 20.0)): r.area((x, y, H - .30), (x, y, 0), 1.8, 112, (1, .97, .94), 140, 1.8)       # plain light to walk by
    parts(r)


def sign_(view):
    """one line for a wide window; for a tall one two lines, hung where the first look goes"""
    tall = view == 'phone'; g = LY.PHONE['sign'] if tall else LY.SIGN; x, y, z = g['at']; W, h = g['size']; H = ROOM['height']; turn = g.get('turn', 0); lines = g['lines']
    p = Part('big'); f = (lambda a, b: arc(a / 2 - b / 2, 0, b / 2, -90, 90) + arc(-a / 2 + b / 2, 0, b / 2, 90, 270)) if not tall else (lambda a, b: rounded([(-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2)], .30, 14)); p.plate(f(W, h), .10, (0, 0, 0), DARK(), plane='xz', bevel=.006)
    for s in (-1, 1):
        q = Part('q'); q.pipe([(u, -.06, v) for u, v in f(W - .05, h - .05)], .022, neon(col=CY, see=1.7, cast=12.), closed=True, seg=10); n = len(lines); [sign(q, t, .53 if n == 1 else .47, (0, -.075, ((n - 1) / 2 - i) * .52), neon(col=(1, .95, .88), see=3.0, cast=10.), pen=24, width=W - (.62 if n == 1 else .36), thick=.014) for i, t in enumerate(lines)]; q.area((0, -.35, -h / 2), (0, -2.5, -3), W, 40 * T['wash'], (.7, .88, 1), 170, .15); p.extend(q, Matrix.Rotation(0 if s < 0 else math.pi, 4, 'Z'))
    p.pipe([(u, 0, v) for u, v in grow(f(W, h), .095)], .020, neon(col=OR, see=1.7, cast=12.), closed=True, seg=10); [p.cyl(.010, H - z - h / 2, (s * W * .36, 0, h / 2), HB.trim('z'), seg=10) for s in (-1, 1)]; p.place((x, y, z), math.radians(turn))


def grade(sat):
    """a little more colour before the picture is written"""
    t = bpy.context.scene.node_tree; o = next(q for q in t.nodes if q.type == 'COMPOSITE'); src = o.inputs[0].links[0].from_socket; h = t.nodes.new('CompositorNodeHueSat'); h.inputs['Saturation'].default_value = sat; t.links.new(src, h.inputs['Image']); t.links.new(h.outputs[0], o.inputs[0])


def film_white():
    """the vine's clear body, milkier than in the close views of the project so that it reads across the hall"""
    HB.film(); t = kit.MATS['film'].node_tree
    for q in t.nodes:
        if q.type == 'MIX_SHADER' and not q.inputs[0].links: q.inputs[0].default_value = .62


def deepen():
    """black parts and the dark green pack stay black and dark green under the strong lamps of a machine"""
    for m in bpy.data.materials:
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if not b: continue
        for name, col, sp in (('Caliper, black', (.006, .006, .007), .28), ('Hub, black', (.012, .012, .013), .30), ('jk_Dark green', (.0035, .0150, .0095), .10), ('jk_Black backpack', (.0045, .0050, .0055), .10), ('jk_Backpack straps', (.0045, .0050, .0055), .10)):
            if m.name.startswith(name): [m.node_tree.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = 0; b.inputs['Specular IOR Level'].default_value = sp


def parts(r):
    """the room in three pieces: floor, walls, ceiling (with its lines of light and lamps)"""
    out = {k: Part('room-' + k) for k in ('floor', 'walls', 'ceiling')}
    for me, mat, m in r.bits: z = [(m @ Vector(v.co)).z for v in me.vertices]; out['ceiling' if min(z) > 3.30 else 'floor' if max(z) < .03 else 'walls'].bits.append((me, mat, m))
    out['ceiling'].lights = r.lights; [q.place() for q in out.values() if q.bits]


def sort(zone, make, item=None):
    """whatever `make` builds goes into the collection zone > item; the room is sorted by floor, walls and ceiling"""
    old = set(bpy.data.objects); make(); root = bpy.context.scene.collection
    def coll(name, up): c = bpy.data.collections.get(name) or bpy.data.collections.new(name); (None if name in up.children else up.children.link(c)); return c
    z = coll(zone, root)
    for o in [o for o in bpy.data.objects if o not in old]:
        c = coll(item or ('room-floor' if o.name.startswith(('room-floor', 'ribbon')) else 'room-ceiling' if o.type == 'LIGHT' or o.name.startswith('room-ceiling') else 'room-walls'), z)
        for k in list(o.users_collection): k.objects.unlink(o)
        if not o.name.startswith('ex_') or o.name.split('.')[0].endswith('_i'): c.objects.link(o)


def build(view, only=None):
    T.clear(); T.update(k='B', hall=True, wash=1.0, spot=1.0, screens=1.1); over = view == 'plan'; HB.PLATES.clear()
    setup((.42, .42, .44) if over else (.010, .011, .014), exposure=.55 if over else .08); compositor(.10, 1.4, haze=None if over else (.10, .12, .16, .10), near=8, far=26); grade(1.16); film_white(); T['late'] = 1; theme('aura'); sort('room', lambda: room(over))
    if not over: sort('sign', lambda: sign_(view), 'sign-phone' if view == 'phone' else 'sign-wide')
    for st in ITEMS:
        if only and (st['key'] or st['id']) not in only: continue
        k = st['key'] if st['key'] in SCHEME else 'pool'; theme(k); M = Matrix.Translation((*st['at'], st['h'] * 0 + (.10 if st['id'] in ('fret-not', 'string-theory') else 0))) @ Matrix.Rotation(math.radians(st['turn']), 4, 'Z'); sort('zone-' + st['zone'], lambda: MAKE[st['form']](st, M), st['id'])
    deepen()


import hall_six      # the machines of version 6 take the place of the older ones of the same form

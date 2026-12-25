"""The sheet-cutting kit's machine (out/waterjet.glb.gz): a long low abrasive waterjet, its proportions settled on photographs
of the kind of machine the parts were cut on. No name, mark or lettering on it.

    blender.exe -b --factory-startup -P assets/waterjet.py -- [--quick | --noao] [--tally]

Axes: the cut's own (millimetres): X along the tank, Y across it to the back, Z up, Z 0 the sheet's top; X 0, Y 0 the middle of
what the nozzle reaches. The parts are drawn in the tank's own frame (x from its middle, y back from its front, z up from the
floor) and moved there.
Nodes: wj-tank (tank, feet, the cover's end plates and rings), wj-slats; wj-box (on the nozzle's x: it goes along the tank);
wj-cover-l, wj-cover-r (the long folded cover on either side of it, 900 mm of it in the file, drawn out or pushed together along
X); wj-arm (on the nozzle's x and y: the barrel that comes forward out of the box, its round cover, the hopper, the upright's
housing); wj-fold-u, wj-fold-d (the upright's folds above and below that housing, 200 mm in the file, along Z); wj-head and wj-mast (at the
nozzle's tip: the head up to its black valve, with its two lines; what stands over that and moves with it); wj-hopper (its clear vessel, with wj-arm); wj-link-a1, -a2, -b1, -b2 (the folding arms' links, each from its own pivot along X, Z on the outside of the bend).
"""
import sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
shopkit.CAP.setdefault(6, (10.0, 6.0, 5.0))
M = lambda name, colour, rough, metal: FINISHES.__setitem__('shop-w-' + name, (colour, rough, metal)) or 'shop-w-' + name
PAINT = M('paint', '#9b9480', 0.50, 0)          # the tank: a warm grey-beige coat
FRONT = M('front', '#958c78', 0.50, 0)          # the same coat on the front's upright band, and on its lower half, which leans away: both stand
APRON = M('apron', '#a8997c', 0.50, 0)          # out of the page's light, which comes from above, and are the lighter for it: on the page it is one paint
INNER = M('inner', '#76715f', 0.52, 0)          # the same, wet and stained, inside
LINE = M('line', '#551621', 0.5, 0)             # the thin maroon line along the band
EDGE = M('edge', '#232325', 0.7, 0)             # the rubber along the side walls
SLAT = M('slat', '#4d4b47', 0.62, 0)            # galvanised strip, dark with the water (their eaten tops, which the page draws lighter, are all that is bright)
END = M('end', '#35312c', 0.55, 0)              # the cover's end plates: dark grey
BODY = M('body', '#34302a', 0.44, 0)            # the box, the barrel, the housing: satin black, as warm as the folds beside them
FACE = M('face', '#38332b', 0.40, 0)            # the round cover
FOLD = M('fold', '#3d3733', 0.74, 0)            # folded cloth
BOOT = M('boot', '#211f1d', 0.70, 0)            # the same under the housing, wet: near black
VALVE = M('valve', '#23201d', 0.46, 0)          # the head's black valve
TUBE = M('tube', '#2f2c29', 0.36, 0)            # the arms: black tube
BORE = M('bore', '#070708', 0.8, 0)
STEEL = M('steel', '#d3d6d9', 0.27, 1)          # bright stainless
CHROME = M('chrome', '#d9dcde', 0.2, 1)
CARB = M('carb', '#a4a9ae', 0.32, 1)
ZINC = M('zinc', '#9b9c98', 0.45, 0)            # the feet
GARNET = M('garnet', '#351410', 0.75, 0)
CHUTE = M('chute', '#b9bcbb', 0.35, 0)
CLEAR = M('clear', '#8f999c', 0.12, 0)
RIM = M('rim', '#8d9597', 0.3, 0)
SLEEVE = M('sleeve', '#8c8f90', 0.4, 0)
FRONT_ = aim((0, -1, 0), (0, 0, 1))             # local Z -> the machine's front
BACK_ = aim((0, 1, 0), (0, 0, 1))
RIGHT_ = aim((1, 0, 0), (0, 0, 1))
LEFT_ = aim((-1, 0, 0), (0, 0, 1))
DOWN_ = aim((0, 0, -1), (0, 1, 0))
random.seed(7)
# The tank's frame to the file's: the nozzle reaches 660 to each side of x -240 and 330 to each side of y 420; the slats' top is at 875.
OX, OY, OZ = 240.0, -420.0, -881.35
AXIS = 1435.0                                   # the long cover's axis over the floor
TY = 1120.0                                     # and behind the tank's front
ZB = 1462.0                                     # the barrel's axis


def cast(o, width=2.0, segments=2, angle=30, near=0.4, where=None):
    return finish(o, width, segments, 'X', angle, near, where)


def plain(o, angle=30, mode='box'):
    return uv(shade(o, angle), mode)


def extrude_y(name, outline_xz, y0, y1, mat):
    o = prism(name, outline_xz, y0, y1, mat)
    o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    return outward(o)


def prism_x(name, outline_yz, x0, x1, mat):
    return outward(extrude_x(name, outline_yz, x0, x1, mat))


def screw(size, at, rot=None, mat=CHROME):
    return move(cap_screw(size, 0, 'screw', 18, False, mat), at, rot)


def button(r, h, at, rot, mat=CHROME):
    return move(turned('button', [(0, 0), (r, 0), (r, h * 0.45), (r * 0.7, h * 0.9), (0, h)], 18, mat), at, rot)


def hexa(af, z0, z1, mat):
    return uv(shade(prism('hex', rounded(hexagon(af), True), z0, z1, mat, closed_corners=False), 30), 'box')


# ---- the tank -----------------------------------------------------------------------------------------------------------
W, TOP, BAND, UNDER, LEAN, LEDGE = 1000.0, 975.0, 745.0, 135.0, 240.0, 930.0


def tank():
    m = []
    # the front: a band standing upright, and the apron under it leaning back to its foot
    m.append(cast(prism_x('band', [(0, BAND, 'r', 5, 3), (0, TOP, 'r', 9, 4), (28, TOP, 'r', 6, 3), (28, BAND)], -W, W, FRONT), 5, 3, 40))
    m.append(cast(prism_x('apron', [(7, BAND + 4), (LEAN, UNDER, 'r', 10, 3), (LEAN + 30, UNDER), (34, BAND + 4)], -W + 5, W - 5, APRON), 3, 2, 40))
    # (the maroon line, laid a hair proud of the band)
    m.append(plain(box('line', (-662, -0.6, 785), (905, 0.6, 793), LINE)))
    for s in (-1, 1):
        x0, x1 = sorted((s * W, s * (W - 24)))
        side = prism_x('side', [(10, BAND), (10, TOP - 1), (LEDGE + 30, TOP - 1), (LEDGE + 30, 1000), (1400, 1000), (1400, 300), (1180, UNDER), (LEAN + 6, UNDER), (14, BAND)], x0 + 1, x1 - 1, PAINT)
        m.append(cast(side, 3, 2, 40))
        m.append(cast(box('rubber', (min(s * 1002, s * 974), 30, TOP - 14), (max(s * 1002, s * 974), LEDGE + 8, TOP + 5), EDGE), 3, 2))
    # the back wall and the ledge over the works behind it
    m.append(cast(prism_x('ledge', [(LEDGE, 700), (LEDGE, 1000, 'r', 14, 4), (1400, 1000, 'r', 14, 4), (1400, 300), (1380, 300), (1380, 980), (LEDGE + 20, 980), (LEDGE + 20, 700)], -W + 22, W - 22, PAINT), 2, 2, 40))
    m.append(plain(box('back', (-W + 20, 1376, 300), (W - 20, 1386, 990), PAINT)))
    m.append(plain(prism_x('under', [(LEAN + 20, UNDER + 4), (LEAN + 20, UNDER + 16), (1390, 312), (1390, 300), (1180, UNDER + 4)], -W + 20, W - 20, INNER)))
    # inside: the walls the slats' ends stand against
    for s in (-1, 1):
        x0, x1 = sorted((s * (W - 23), s * (W - 62)))
        m.append(cast(box('shelf', (x0, 26, 700), (x1, LEDGE + 2, 868), INNER), 2, 1))
    m.append(plain(box('frontin', (-W + 24, 27, 700), (W - 24, 44, 872), INNER)))
    m.append(plain(box('backin', (-W + 24, LEDGE - 12, 700), (W - 24, LEDGE + 2, 872), INNER)))
    # feet: five steel beams from front to back, a pad under every other one
    for i, x in enumerate((-880, -440, 0, 440, 880)):
        y0, y1 = LEAN + 14, 1360
        m.append(plain(box('web', (x - 4, y0 + 2, 11), (x + 4, y1, UNDER + 6), ZINC)))
        m.append(cast(box('foot', (x - 50, y0, 0 if i % 2 else 12), (x + 50, y1, 11 if i % 2 else 22), ZINC), 1.5, 1))
        m.append(plain(box('head', (x - 50, y0, UNDER - 8), (x + 50, y1, UNDER + 1), ZINC)))
        if not i % 2:
            for y in (y0 + 40, y1 - 60): m.append(move(turned('pad', [(0, 0), (62, 0, 'c', 2), (62, 7, 'c', 2), (24, 13), (0, 13)], 32, BODY), (x, y, 0)))
    # what carries the long cover: a dark plate with a round top at each end, its bright ring, the block it is bolted to the tank by
    for s in (-1, 1):
        x = 1048 * s
        t = [(TY + 214 * math.cos(math.radians(a)), AXIS + 214 * math.sin(math.radians(a))) for a in range(0, 181, 6)]
        outline = t + [(TY - 214, 1180), (TY - 150, 1010), (TY - 150, 800), (TY + 214, 800)]
        x0, x1 = sorted((x + s * 22, x + s * 96))
        m.append(cast(prism_x('end', outline, x0, x1, END), 10, 3, 34))
        m.append(move(turned('hub', [(0, 0), (188, 0), (188, 12, 'c', 4), (150, 16), (0, 16)], 56, END), (x + s * 95, TY, AXIS), RIGHT_ if s > 0 else LEFT_))
        m.append(move(turned('ring', [(150, -4), (190, -4, 'c', 2), (190, 24), (150, 24)], 64, CHROME), (x, TY, AXIS), RIGHT_ if s > 0 else LEFT_))
        x0, x1 = sorted((s * 996, s * 1082))
        m.append(cast(box('block', (x0, TY - 120, 820), (x1, TY + 180, 985), END), 5, 2))
        m += [button(11, 9, (s * 1144, y, z), RIGHT_ if s > 0 else LEFT_) for y in (TY - 105, TY + 165) for z in (850, 960)]
    # the post the first arm stands on, clamped to the left end plate
    m.append(move(turned('post', [(0, 0), (25, 0, 'c', 2), (25, 300, 'c', 2), (0, 300)], 24, TUBE), (-1182, 1300, 925)))
    for z in (965, 1130): m.append(cast(box('clamp', (-1218, 1262, z), (-1130, 1338, z + 38), BODY), 4, 2))
    m.append(move(turned('swivel', [(0, 0), (21, 0, 'c', 2), (21, 26, 'c', 2), (15, 28), (15, 44, 'c', 1), (0, 44)], 24, STEEL), (-1182, 1334, 1234), FRONT_))
    m.append(cast(box('yoke', (-1208, 1330, 1196), (-1156, 1348, 1262), BODY), 4, 2))
    return [move(o, (OX, OY, OZ)) for o in m]


PITCH, STRIPS = 76.2, range(-9, 15)              # the slats: strips on edge from front to back, one between each two of its multiples


def slats():
    """Strips on edge, 102 x 3.2, their tops eaten by the jet; the sheet lies on what is left of them (its underside, Z -6.35)."""
    m = []
    for k in STRIPS:
        x, top, y = (k + 0.5) * PITCH, [], -376.0
        if not -W + 70 < x - OX < W - 70: continue
        while y < 496:
            worn = math.exp(-((x + 30) / 420.0) ** 2) * math.exp(-(y / 200.0) ** 2)
            step = random.uniform(9, 24)
            top.append((y, -6.4 - (random.uniform(0, 1) ** 2.2) * (0.7 + 3.2 * worn)))
            if random.random() < 0.22 * worn:                     # a cut right across it
                d = random.uniform(4, 9); top += [(y + 0.9, -6.4 - d * 0.85), (y + 1.7, -6.4 - d), (y + 2.6, -6.6 - d * 0.5)]
            y += step
        top.append((496.0, -7.0))
        m.append(plain(prism_x('slat', [(-376.0, -108.35), (496.0, -108.35)] + top[::-1], x - 1.6, x + 1.6, SLAT), 28))
    return m


# ---- the box that goes along the tank, and its folded cover ---------------------------------------------------------------
def carriage():
    m = []
    m.append(cast(box('box', (-165, 925, 1258), (165, 1330, 1680), BODY), 7, 3))
    m.append(cast(box('lid', (-158, 932, 1679), (158, 1322, 1686), BODY), 2, 1))
    for s in (-1, 1): m.append(move(turned('collar', [(150, 0), (189, 0, 'c', 2), (189, 19, 'c', 2), (150, 19)], 64, CHROME), (s * 164, TY, AXIS), RIGHT_ if s > 0 else LEFT_))
    m.append(move(turned('mouth', [(150, 0), (181, 0, 'c', 2), (181, 11, 'c', 3), (150, 11)], 72, BODY), (0, 926, ZB), FRONT_))
    # the steel fittings its two arms turn on
    m.append(cast(box('plinth', (-196, 1236, 1660), (24, 1330, 1690), BODY), 3, 2))
    m.append(cast(box('earA', (-184, 1240, 1688), (-150, 1262, 1716), BODY), 2, 1))
    m.append(move(turned('pinA', [(0, 0), (20, 0, 'c', 2), (20, 28, 'c', 2), (14, 30), (14, 74, 'c', 2), (0, 74)], 24, STEEL), (-167, 1310, 1693), FRONT_))
    m.append(move(turned('runA', [(0, 0), (12, 0), (12, 60), (16, 61), (16, 84, 'c', 1), (0, 84)], 20, STEEL), (-150, 1284, 1700), RIGHT_))
    m.append(cast(box('earB', (8, 1258, 1688), (30, 1292, 1722), BODY), 2, 1))
    m.append(move(turned('pinB', [(0, 0), (20, 0, 'c', 2), (20, 24, 'c', 2), (14, 26), (14, 62, 'c', 2), (0, 62)], 24, STEEL), (30, 1274, 1703), LEFT_))
    return [move(o, (240, OY, OZ)) for o in m]


def cover():
    """The long cover: round, folded, 900 mm of it from its node's origin along X."""
    n, r1, r0, seg = 44, 180.0, 156.0, 40
    pts = [(r0, 0.0)]
    for i in range(n): a = 900.0 * i / n; b = 900.0 / n; pts += [(r1 - 1.5, a + b * 0.44), (r1 - 1.5, a + b * 0.56), (r0, a + b)]
    o = plain(revolve('cover', pts, seg, FOLD), 60, 'lathe')
    return [move(o, (0, TY + OY, AXIS + OZ), RIGHT_)]


# ---- what comes forward out of the box -------------------------------------------------------------------------------------
def arm():
    """x and y from the nozzle: the round cover's face is 150 in front of it, its middle 240 to the right."""
    m = []
    at = lambda x, y, z=0.0: (240 + x, -150 + y, ZB + OZ + z)
    m.append(move(turned('barrel', [(0, 0), (168, 0), (168, 900, 'c', 6), (0, 900)], 72, BODY), at(0, 130), BACK_))
    m.append(move(turned('drum', [(0, 0), (184, 0), (191, 5), (191, 22), (189, 24), (189, 27), (191, 29), (191, 64), (189, 66), (189, 69), (191, 71), (191, 97), (0, 97)], 84, FACE), at(0, 0), BACK_))
    for a in (90, 215, 325): m.append(button(6.5, 4, at(118 * math.cos(math.radians(a)), 0, 118 * math.sin(math.radians(a))), FRONT_))
    # (the plate behind it: seen at its upper right, between it and the hopper; on its left and below the round cover hides it)
    m.append(cast(extrude_y('plate', [(-140 + 240, -160, 'r', 5, 2), (197 + 240, -160, 'r', 5, 2), (197 + 240, 192, 'r', 5, 2), (-140 + 240, 192, 'r', 5, 2)], -55, -15, BODY), 2, 2, 40)); move(m[-1], (0, 0, ZB + OZ))
    # the upright's housing on its left, down as far as the round cover, bright strips at both its ends
    m.append(cast(box('housing', (-61, 19, ZB + OZ - 205), (61, 142, ZB + OZ + 66), BODY), 4, 3))
    m.append(cast(box('web', (50, 40, ZB + OZ - 150), (120, 120, ZB + OZ + 60), BODY), 3, 2))
    for z in (-213, 60): m.append(cast(box('strip', (-64, 17, ZB + OZ + z), (64, 145, ZB + OZ + z + 10), CHROME), 2, 1))
    m += [button(7, 5, (x, 19, ZB + OZ + z), FRONT_) for x in (-44, 44) for z in (-178, 36)]
    # the hopper on its right: what is in the clear vessel (the vessel itself is the page's): garnet lying at a slope on its chute
    hx, hy, hz = 240 + 287, 0.0, ZB + OZ
    g = cylinder('garnet', 82.5, hz - 188, hz + 230, 56, GARNET, x=hx, y=hy)
    cut(g, prism_y('below', [(hx - 200, hz - 330), (hx - 90, hz - 172), (hx + 90, hz + 2), (hx + 200, hz + 60), (hx + 200, hz - 330)], -120, 120, GARNET))
    crown = [(hx - 95, hz - 14), (hx - 70, hz + 6), (hx - 36, hz + 34), (hx, hz + 56), (hx + 40, hz + 70), (hx + 95, hz + 74)]
    cut(g, prism_y('above', [(hx - 95, hz + 400)] + crown + [(hx + 95, hz + 400)], -120, 120, GARNET))
    m.append(plain(g, 34))
    slope = math.atan2(174, 180)
    ch = prism('chute', [(84 * math.cos(math.radians(a)) * 1.42, 84 * math.sin(math.radians(a))) for a in range(0, 360, 10)], -3, 0, CHUTE, closed_corners=False)
    m.append(move(plain(ch, 40), (hx, hy, hz - 86), Matrix.Rotation(-slope, 3, 'Y')))
    m.append(move(turned('knob', [(0, 0), (9, 0), (9, 12), (24, 14, 'c', 3), (24, 30, 'c', 4), (0, 30)], 8, BODY), (hx + 4, hy, hz + 262)))
    m.append(move(turned('rod', [(0, 0), (5, 0), (5, 90), (0, 90)], 14, STEEL), (hx + 4, hy, hz + 176)))
    for z in (-192, 246): m.append(move(turned('rim', [(83.5, 0), (87.8, 0, 'c', 1), (87.8, 8, 'c', 1), (83.5, 8)], 56, RIM), (hx, hy, hz + z)))
    m.append(cast(box('bridge', (hx - 16, -88, hz + 252), (hx + 24, 88, hz + 264), BODY), 3, 2))
    m.append(cast(box('strap', (hx - 96, -6, hz - 60), (hx - 84, 64, hz - 30), BODY), 2, 1)); m.append(cast(box('strap', (hx - 96, -6, hz + 150), (hx - 84, 64, hz + 180), BODY), 2, 1))
    # the feed's fitting under it: the hose to the head slides in this sleeve as the head goes up and down
    m.append(move(turned('foot', [(0, 0), (20, 0, 'c', 2), (20, 30, 'c', 2), (15, 33), (15, 120, 'c', 2), (0, 120)], 24, BODY), (hx - 62, hy, hz - 190 + 30), DOWN_))
    return m


def hopper():
    """The clear vessel, from the nozzle like wj-arm (it is drawn see-through by the page): a thick wall, a rim at each end."""
    hx, hz = 240 + 287, ZB + OZ
    return [move(turned('vessel', [(83, hz - 192), (87, hz - 192, 'c', 1), (87, hz - 178), (85.6, hz - 177), (85.6, hz + 238), (87.5, hz + 239), (87.5, hz + 254, 'c', 1), (83.5, hz + 254), (83.5, hz - 192)], 64, CLEAR), (hx, 0, 0))]


def prism_y(name, outline_xz, y0, y1, mat):
    return extrude_y(name, outline_xz, y0, y1, mat)


def fold(up):
    n, r1, r0 = 12, *((61.0, 47.0) if up else (56.0, 45.0))
    pts = [(r0, 0.0)]
    for i in range(n): a = 200.0 * i / n; b = 200.0 / n; pts += [(r1, a + b * 0.42), (r1, a + b * 0.58), (r0, a + b)]
    o = plain(revolve('fold', pts, 36, FOLD if up else BOOT), 60, 'lathe')
    return [move(o, (0, 80, 0), None if up else DOWN_)]


# ---- the head: from the nozzle's tip up ---------------------------------------------------------------------------------------
QY = 80.0                                       # the upright's axis behind the nozzle


def head():
    m = []
    # the long thin tube the jet leaves by, the nut that holds it, the stepped body over it
    m.append(turned('tip', [(1.1, 8), (0.9, 0), (2.4, 0), (4.5, 4), (4.5, 42), (0, 42)], 32, CARB))
    m.append(turned('collet', [(0, 30), (8, 30, 'c', 1), (10, 38), (10, 62, 'c', 1), (0, 62)], 36, STEEL))
    m.append(hexa(25, 60, 78, STEEL))
    m.append(turned('step', [(0, 77), (14, 77, 'c', 1), (14, 92, 'c', 1), (17.5, 95), (17.5, 124, 'c', 1.5), (12, 126), (12, 141), (0, 141)], 40, STEEL))
    m.append(turned('groove', [(17, 104), (18.6, 104, 'c', 0.6), (18.6, 110, 'c', 0.6), (17, 110)], 40, CHROME))
    # the front of the dark plate that carries it off the upright (its back, under the shaft, is the mast's)
    m.append(cast(prism('flange', [(-38, -34, 'r', 12, 3), (38, -34, 'r', 12, 3), (38, 26), (-38, 26)], 139, 155, BODY), 2.5, 2, 40))
    m += [button(5, 4, (x, y, 155), None) for x in (-26, 26) for y in (-22, 26)]
    # the valve body: bright, stepped, the high-pressure tube coming into its left side
    m.append(turned('neck', [(0, 154), (16, 154), (16, 172), (0, 172)], 36, STEEL))
    m.append(hexa(38, 160, 178, STEEL))
    m.append(turned('valve', [(0, 177), (21.5, 177, 'c', 2), (21.5, 200, 'c', 1), (19.5, 202), (19.5, 207), (22.5, 209, 'c', 1), (22.5, 247, 'c', 2), (16, 249), (16, 254), (0, 254)], 44, STEEL))
    m.append(move(hexa(22, 0, 17, STEEL), (-20, 0, IN), LEFT_)); m.append(move(turned('gland', [(0, 16), (8.4, 16, 'c', 1), (8.4, 30, 'c', 1), (0, 30)], 24, STEEL), (-20, 0, IN), LEFT_))
    # the black valve over it
    # (92 wide, 83 high, all of it in front of the housing, which it passes on its way up)
    m.append(cast(box('block', (-46, -52, 253), (46, 11, 336), VALVE), 5, 3))
    for z in (268, 276, 284): m.append(cast(box('fin', (-48.5, -42, z), (48.5, 6, z + 3.4), VALVE), 1, 1))
    m.append(turned('cap', [(0, 335), (9, 335), (9, 351, 'c', 2), (0, 351)], 24, STEEL))
    m += [button(4, 3, (x, -52, z), FRONT_) for x in (-35, 35) for z in (300, 325)]
    m.append(cast(box('plate', (-36, 9, 150), (36, 16.5, 326), BODY), 2, 2))
    # the garnet's hose from the hopper into the body under the plate
    m.append(move(turned('elbow', [(0, 0), (7, 0), (7, 16, 'c', 1), (9, 17), (9, 30, 'c', 1), (0, 30)], 20, BODY), (12, 0, 118), aim((1, 0, 0.45), (0, 1, 0))))
    fx = 240 + 287 - 62
    m.append(tube('feed', [(36, 0, 129), (60, -2, 136), (130, -10, 150), (240, -16, 190), (350, -14, 262), (430, -4, 356), (fx - 2, 0, 452), (fx, 0, 530), (fx, 0, 600), (fx, 0, 660)], 6.0, 14, 7, SLEEVE))
    # the high-pressure tube, from beside the upright in to the valve body (from its top down to here it is the mast's)
    m.append(uv(shade(tube('hp', [(OUT, 0, JOIN), (OUT, 0, 520), (OUT, 0, 420), (OUT, 0, 340), (OUT, 0, 296)] + bend(OUT + 34, IN + 34, 180, 270) + [(-70, 0, IN), (-48, 0, IN)], 5.2, 16, 3, STEEL), 60), 'box'))
    return m


OUT, IN, JOIN = -122.0, 232.0, 640.0            # the high-pressure tube: how far it stands to the left, where it goes in, where head and mast share it
bend = lambda cx, cz, a0, a1: [(cx + 34 * math.cos(math.radians(a)), 0, cz + 34 * math.sin(math.radians(a))) for a in [a0 + (a1 - a0) * k / 9 for k in range(10)]]


def mast():
    """What stands over the head and goes up and down with it: the upright's shaft in its folds, with its shoe and cap, and the lines from there."""
    m, top = [], 835.0
    way = [(-40, QY - 30, top), (-62, QY - 36, top)] + [(-70, 26, top), (-80, 8, top)] + bend(OUT + 34, top - 34, 90, 180) + [(OUT, 0, 720), (OUT, 0, JOIN)]
    m.append(uv(shade(tube('hp', way, 5.2, 16, 3, STEEL), 60), 'box'))
    m.append(tube('cable', [(-30, QY + 10, 868), (-44, QY + 4, 902), (-86, QY - 24, 912), (-128, QY - 46, 868), (-142, QY - 40, 780), (-138, QY - 26, 640), (-128, QY - 40, 520), (-108, QY - 70, 420), (-82, -14, 352), (-44, -22, 312)], 5.0, 12, 5, TUBE))
    m.append(cast(prism('flange', [(-38, 26), (38, 26), (38, QY + 52, 'r', 24, 5), (-38, QY + 52, 'r', 24, 5)], 139, 155, BODY), 2.5, 2, 40))
    m.append(move(turned('shoe', [(0, 153), (56, 153, 'c', 2), (56, 168, 'c', 2), (0, 168)], 64, CHROME), (0, QY, 0)))
    # a cap on top with the bright swivel lying across it
    m.append(turned('shaft', [(0, 158), (43, 158), (43, 792), (0, 792)], 32, BOOT)); move(m[-1], (0, QY, 0))
    m.append(cast(box('capb', (-50, QY - 52, 788), (50, QY + 52, 812), BODY), 4, 2)); m.append(cast(box('capt', (-42, QY - 44, 811), (34, QY + 40, 868), BODY), 5, 2))
    m.append(move(hexa(24, 0, 16, STEEL), (-41, QY - 30, top), LEFT_))
    m.append(move(turned('swivel', [(0, 0), (22, 0, 'c', 2), (22, 26, 'c', 1), (18, 28), (18, 34), (25, 36, 'c', 2), (25, 74, 'c', 2), (17, 77), (17, 96, 'c', 1), (21, 97, 'c', 1), (21, 118, 'c', 2), (0, 118)], 36, CHROME), (33, QY - 10, 842), RIGHT_))
    m.append(cast(prism_x('ear', [(-34, 884, 'r', 16, 4), (-34, 922, 'r', 16, 4), (16, 922, 'r', 16, 4), (QY + 18, 866, 'r', 12, 4), (QY + 18, 816, 'r', 12, 4), (QY - 34, 816, 'r', 12, 4)], 138, 150, BODY), 1.5, 1, 40))
    m.append(move(turned('pin', [(0, 0), (20, 0, 'c', 2), (20, 8), (14, 9), (14, 40, 'c', 2), (18, 41), (18, 50, 'c', 2), (0, 50)], 28, STEEL), (136, -9, 902), RIGHT_))
    return m


def link(length, side, open_end, wire=True):
    """A folding arm's link from its pivot at the origin to its next at X `length`: a black tube outside the pivots' line, the bright
    line that runs from swivel to swivel along it. `side`: the whole link stands this far along Y from its pivots' plane."""
    m = []
    m.append(move(turned('pipe', [(17, 0), (26, 0, 'c', 1.5), (26, length + 46, 'c', 1.5), (20, length + 46), (20, length + 20), (0, length + 20)] if open_end else [(0, 0), (26, 0, 'c', 2), (26, length + 46, 'c', 2), (0, length + 46)], 32, TUBE, mats=None), (-24, side, 46), RIGHT_))
    if open_end: m.append(move(turned('mouth', [(0, 0), (20.5, 0), (20.5, 1), (0, 1)], 28, BORE), (length + 6, side, 46), RIGHT_))
    for x in (0, length): m.append(cast(box('lug', (x - 19, side - 15, -20), (x + 19, side + 15, 44), BODY), 5, 2, 40))
    m.append(move(turned('wire', [(0, 0), (4.2, 0), (4.2, length - 60), (0, length - 60)], 12, STEEL), (30, side - math.copysign(24, side) if side else -24, 0), RIGHT_))
    return m


def elbow(y0, y1):
    lo, hi = sorted((y0, y1))
    return move(turned('elbow', [(0, 0), (21, 0, 'c', 2), (21, 22, 'c', 1), (16, 24), (16, 30), (23, 32, 'c', 2), (23, hi - lo - 22, 'c', 2), (17, hi - lo - 20), (17, hi - lo, 'c', 2), (0, hi - lo)], 30, STEEL), (0, lo, 0), BACK_)


A1, A2, B1, B2, APART = 930.0, 815.0, 701.0, 737.0, 56.0
root = group('waterjet')
made = {}
names = {n for n in FINISHES if n.startswith('shop-w-')}
at_end = lambda parts, x: [move(o, (x, 0, 0)) for o in parts]
BUILD = [('wj-tank', tank), ('wj-slats', slats), ('wj-box', carriage), ('wj-cover', cover), ('wj-arm', arm), ('wj-hopper', hopper), ('wj-fold-u', lambda: fold(True)), ('wj-fold-d', lambda: fold(False)), ('wj-head', head), ('wj-mast', mast),
         ('wj-link-a1', lambda: link(A1, 0, False) + at_end([elbow(-APART - 22, 24)], A1)), ('wj-link-a2', lambda: link(A2, -APART, False)),
         ('wj-link-b1', lambda: link(B1, 0, False) + at_end([elbow(-APART - 22, 24)], B1)), ('wj-link-b2', lambda: link(B2, -APART, True))]
only = [a[7:] for a in sys.argv if a.startswith('--only=')]
for name, build in BUILD:
    if only and not any(q in name for q in only): continue
    objs = [o for o in build() if o]
    tally(name, objs)
    o = join(name + '-body', *objs)
    keep = {}
    mixed(o, names - set(keep), keep)
    o.data['unit'] = {'wj-head': 32, 'wj-mast': 32, 'wj-cover': 32, 'wj-fold-u': 64, 'wj-fold-d': 64, 'wj-link-a1': 32, 'wj-link-a2': 32, 'wj-link-b1': 32, 'wj-link-b2': 32}.get(name, 16)
    o.data['reach'] = {'wj-tank': 1.0, 'wj-slats': 0.5, 'wj-head': 0.08, 'wj-mast': 0.12, 'wj-arm': 0.5, 'wj-box': 0.6, 'wj-cover': 0.12, 'wj-fold-u': 0.12, 'wj-fold-d': 0.12}.get(name, 0.25)
    if name == 'wj-head': o.data['edge'] = 0.7
    o.data['plain'] = 1
    o['up'] = (0.0, 0.0, 1.0)                       # (the map's shade under what looks down: Z is up here)
    # (the head's bright metal, on a page that is white all round, needs a side to turn away: the one to the reader's left and front)
    if name == 'wj-head': o['up'], o['under'] = (0.64, 0.62, 0.45), 0.72
    made[name] = o
    child(o, group(name, root))
    print(name, 'triangles', sum(len(p.vertices) - 2 for p in o.data.polygons), 'size', [round(v, 1) for v in o.dimensions])

size, samples = (1024, 32) if quick else (2048, 384)
shopkit.AO_STEPS[0] = 2047
shows = lambda *on: (lambda: [setattr(o, 'hide_render', n not in on) for n, o in made.items()])
if '--noao' in sys.argv: ao = None
else:
    # (each apart from what moves over it: a shade on the tank would stay behind when the box goes)
    alone = [n for n in made if n not in ('wj-tank', 'wj-slats')]
    ao = bake_ao([([made['wj-tank'], made['wj-slats']], shows('wj-tank', 'wj-slats'))] + [([made[n]], shows(n)) for n in alone], 'waterjet', size, samples, distances=((420.0, 0.8), (60.0, 0.5)), floor=0.16, edge=3.0, under=0.78, kept=832)
export(os.path.join(HERE_, 'out', 'waterjet.glb'), [root], ao, unit=32, ao_quality=52)
bpy.ops.wm.save_as_mainfile(filepath=f'{SCRATCH}/waterjet.blend')

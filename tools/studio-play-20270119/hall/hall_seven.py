"""blender -b --factory-startup -P hall_seven.py -- <hall.blend> <new hall.blend>      HALL_ART = folder of the prints and screens, HALL_ASSETS = assets.blend, HALL_ROBOT = the file robot_seven.mjs writes
2026-12-31: the glass cases of AURA, the FTC robot and the Mk.7 seat leave the drawn hall, and three machines take their projects: HEAVY DUTY, LAST CONE STANDING, HOT SEAT.
One body for all three (deck, back with the screen, sides, sign, a desk for the hands); what stands on the deck is the project's own model and what its game is about. The older file is only read."""
import bpy, os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv, ARGS = [sys.argv[0]], sys.argv[sys.argv.index('--') + 1:]
from hall_gc import *
import hall_v2 as V
from hall_layout import ITEMS
SCHEME.update(seat=(OR, CY, YE), ftc=(RE, YE, CY), aura=(CY, YE, RE))
GONE, NEW = ('aura', 'mk7-seat', 'ftc'), ('heavy-duty', 'hot-seat', 'last-cone-standing')
DECK = dict(aura=.52, seat=.70, ftc=.80); PANEL = dict(aura=CY, seat=OR, ftc=CY)
FILE = dict(aura='screen-duty.jpg', seat='screen-seat.jpg', ftc='screen-cones.jpg')
SIGN = dict(aura=('haul', 2.06, .48, 0), seat=('notch', 1.60, .48, 0), ftc=('peg', 1.64, .66, -.01))      # outline, width, height, how much higher the words stand
steel_ = lambda: steel(col=(.50, .505, .51), rough=.30)
first = V.shape


def shape(kind, w, h):
    a, b = w / 2, h / 2
    if kind == 'notch': return rounded([(-a, -b), (a, -b), (a, b * .30), (a - h * .34, b), (-a, b)], .035)            # a sheet with one corner cut off
    if kind == 'peg': return rounded([(-a, -b), (a, -b), (a - h * .20, b), (-a + h * .20, b)], .045)                  # as a cone: narrower above
    if kind == 'haul': return rounded([(-a, 0), (-a + h * .26, -b), (a - h * .26, -b), (a, 0), (a - h * .26, b), (-a + h * .26, b)], .035)      # points to both sides: the robot drives off either way
    return first(kind, w, h)


V.shape = shape


def stick(q, at, col):
    q.lathe([(.052, 0), (.050, .010), (.030, .022), (.018, .034), (0, .036)], at, rubber(), seg=32); q.cyl(.009, .115, (at[0], at[1], at[2] + .02), HB.trim('z'), seg=16)
    q.lathe([(.030 * math.sin(math.pi * i / 12), .030 - .030 * math.cos(math.pi * i / 12)) for i in range(13)], (at[0], at[1], at[2] + .125), plain(col=col, rough=.16, coat=.8), seg=28)


WOOD, SLAT = (.30, .165, .070), (.43, .255, .115)
def crate(p, at, size, slats=3):
    """a wooden box: boards on all sides, posts at the corners, a lid"""
    (x, y, z), (a, b, h) = at, size; wood, slat = plain(col=WOOD, rough=.7), plain(col=SLAT, rough=.62); p.box((a - .03, b - .03, h - .01), (x, y, z + h / 2 - .003), wood, 0); k = h / slats
    for i in range(slats): v = z + k * (i + .5); [p.box((a, .012, k - .010), (x, y + s * (b / 2 - .012), v), slat, 0) for s in (-1, 1)]; [p.box((.012, b - .030, k - .010), (x + s * (a / 2 - .012), y, v), slat, 0) for s in (-1, 1)]
    for s in (-1, 1):
        for t in (-1, 1): p.box((.040, .010, h), (x + s * (a / 2 - .020), y + t * (b / 2 - .002), z + h / 2), wood, 0); p.box((.010, .040, h), (x + s * (a / 2 - .002), y + t * (b / 2 - .020), z + h / 2), wood, 0)
    n = 4; [p.box((a / n - .008, b, .012), (x - a / 2 + a / n * (i + .5), y, z + h), slat, 0) for i in range(n)]


def motor(p, at, r=.088, L=.24):
    """an electric motor lying on its feet, its shaft along y"""
    x, y, z = at; blue, dark = plain(col=(.012, .110, .300), rough=.38, coat=.3), DARK(); c = z + r + .022; p.cyl(r, L, (x, y - L / 2, c), blue, 'y', .004, 40); [p.cyl(r + .011, .007, (x, y - L / 2 + .030 + i * .022, c), blue, 'y', .001, 40) for i in range(9)]
    p.cyl(r + .004, .030, (x, y + L / 2 - .004, c), dark, 'y', .010, 40); p.cyl(r + .002, .022, (x, y - L / 2 - .018, c), blue, 'y', .006, 40); p.cyl(.014, .070, (x, y - L / 2 - .080, c), steel_(), 'y', .002, 20)
    p.box((.075, .095, .060), (x + .012, y + .01, c + r + .022), blue, .008); [p.box((.050, .180, .022), (x + s * .072, y, z + .011), blue, .004) for s in (-1, 1)]


def cone(p, x, y, z, col, s=1.):
    p.lathe([(0, 0), (.066 * s, 0), (.066 * s, .010 * s), (.047 * s, .013 * s), (.017 * s, .125 * s), (.012 * s, .128 * s), (0, .128 * s)], (x, y, z), plain(col=col, rough=.32, coat=.3), seg=40)


def robot():
    """AURA's whole robot, cut from the project's published model for the game, at its true size: `ex_aurabot`. Finishes that nobody can tell apart are one."""
    d = json.load(open(os.environ['HALL_ROBOT'])); kept, to = [], []
    for f in d['finishes']:
        near = next((i for i, g in enumerate(kept) if max(abs(a ** .5 - b ** .5) for a, b in zip(f[:3], g[:3])) < .035 and abs(f[3] - g[3]) < .13 and abs(f[4] - g[4]) < .16), None)
        if near is None: near = len(kept); kept.append(f)
        to.append(near)
    me = bpy.data.meshes.new('ex_aurabot'); me.from_pydata(d['P'], [], d['T']); [me.materials.append(plain(col=tuple(f[:3]), rough=f[3], metal=f[4])) for f in kept]; me.polygons.foreach_set('material_index', [to[m] for m in d['M']]); me.validate(); kit._finish(me, 35)
    o = bpy.data.objects.new('ex_aurabot', me); o.use_fake_user = True; o['front'] = 'y'; print('ROBOT', len(me.polygons), 'triangles', len(kept), 'finishes')


def dock(p, z, c):
    """HEAVY DUTY: the robot on its pad with a crate and a motor on it, more of it waiting"""
    for s in (-1, 1):
        for t in (-1, 1): x, y = s * .56, .12 + t * .47; p.box((.20, .035, .004), (x - s * .10, y, z + .002), plain(col=PB[YE], rough=.4), .001); p.box((.035, .17, .004), (x, y - t * .085, z + .002), plain(col=PB[YE], rough=.4), .001)
    a = math.radians(158); q = Part('load'); crate(q, (0, .02, 0), (.46, .42, .24)); motor(q, (0, .02, .247)); p.extend(q, Matrix.Translation((0, .12, z + .004 + .2455)) @ Matrix.Rotation(a, 4, 'Z'))
    crate(p, (.84, .44, z), (.32, .36, .32), 4); crate(p, (.86, .04, z), (.26, .26, .20), 2)
    for y in (-.02, .50): p.box((.26, .05, .05), (-.87, y, z + .025), DARK(), .006)
    for x, h in ((-.945, 0), (-.87, 0), (-.795, 0), (-.9075, .065), (-.8325, .065)): p.cyl(.037, .92, (x, -.22, z + .088 + h), steel_(), 'y', .002, 28, .031)
    return (0, .12, z + .004), a


def press(p, z, c):
    """HOT SEAT: the finished seat, and beside it the press with a sheet in it"""
    x, y, w = .57, .24, .78; p.box((w, .30, .26), (x, y, z + .13), DARK(), .008); p.box((w - .06, .07, .055), (x, y, z + .285), steel_(), .004)
    for s in (-1, 1): p.box((.060, .24, .66), (x + s * (w / 2 - .03), y + .08, z + .33), body('seat'), .008)
    p.box((w - .01, .12, .20), (x, y + .02, z + .565), strong('seat'), .008); p.box((w - .10, .012, .125), (x, y, z + .405), steel_(), .002); p.pipe([(x - w / 2 + .05, y - .042, z + .48), (x + w / 2 - .05, y - .042, z + .48)], .006, light(c[1], 1.4, 5.), seg=8)
    a = math.radians(38); L = .25; q = [(-L * math.cos(a), L * math.sin(a)), (0, 0), (L * math.cos(a), L * math.sin(a))]; p.plate([(y + u, z + .330 + v) for u, v in q] + [(y + u, z + .336 + v) for u, v in reversed(q)], .46, (x - .04, 0, 0), alu(col=(.62, .63, .64), rough=.30), bevel=0, plane='yz')
    p.lathe([(.44, 0), (.45, .006), (.45, .022), (.44, .028), (0, .028)], (-.50, .12, z), body('seat'), seg=72); p.pipe([(-.50 + .452 * math.cos(i * math.pi / 32), .12 + .452 * math.sin(i * math.pi / 32), z + .014) for i in range(64)], .006, light(c[0], 1.5, 6.), closed=True, seg=8)
    return (-.50, .12, z + .029), math.radians(-159)


def field(p, z, c):
    """LAST CONE STANDING: the robot on a piece of the field, poles of four heights, cones in both colours"""
    w, d, y = 2.06, 1.02, .12; p.box((w, d, .012), (0, y, z + .006), plain(col=(.105, .110, .120), rough=.75), .002)
    for i in range(-2, 3): p.box((.006, d, .002), (i * .36, y, z + .0125), plain(col=(.030, .032, .036), rough=.8), 0)
    p.box((w, .006, .002), (0, y, z + .0125), plain(col=(.030, .032, .036), rough=.8), 0)
    for s, col in ((-1, RE), (1, BL)): p.box((.030, d - .06, .003), (s * (w / 2 - .035), y, z + .013), plain(col=PB[col], rough=.4), .001)
    for x, v, h, stack in ((-.86, .44, .50, (RE, RE)), (-.66, -.14, .20, (RE,)), (-.52, .46, .34, ()), (.52, .46, .34, (BL, RE)), (.86, .44, .50, (BL,)), (.68, -.14, .20, ())):
        p.cyl(.030, .012, (x, v, z + .012), DARK(), seg=28); p.cyl(.0075, h, (x, v, z + .012), HB.trim('z'), seg=14); p.lathe([(.012, 0), (.012, .016), (0, .020)], (x, v, z + .012 + h), plain(col=PB[YE], rough=.35, coat=.4), seg=18); [cone(p, x, v, z + .024 + k * .038, PB[col]) for k, col in enumerate(stack)]
    for x, v, col in ((-.91, -.26, RE), (.91, -.26, BL), (.42, -.28, BL)): cone(p, x, v, z + .013, PB[col])
    return (0, .14, z + .014), math.radians(-24)


ON = dict(aura=dock, seat=press, ftc=field)


def works(st, M):
    key, w = st['key'], st['w']; hw = w / 2; p = Part(key); c = SCHEME[key]; zd = DECK[key]; yf, yb = -.44, .74; ym, d = (yf + yb) / 2, yb - yf; (sx, sy, zs), sw, sh = st['screen']; top = zs + sh / 2 + .05
    p.box((w - .16, d - .14, .12), (0, ym, .06), ink(), .01); p.box((w - .03, d, zd - .14), (0, ym, (zd + .10) / 2), strong(key), .012); p.box((w, d + .03, .04), (0, ym - .01, zd - .02), body(key), .010)
    h = zd - .16; rectangle(M @ Matrix.Translation((0, yf - .0015, .115 + h / 2)), w - .05, h, printed(file='front-B-%s.jpg' % key, own=own()), (.5 - min(.5, w / h / 1.6 * .5 * .70), .0, .5 + min(.5, w / h / 1.6 * .5 * .70), .70) if h > .3 else (0, .04, 1, .30))
    p.pipe([(-hw, yf - .026, zd - .02), (hw, yf - .026, zd - .02)], .009, light(c[0], 1.5, 7.), seg=8); p.pipe([(-hw + .10, yf + .055, .10), (hw - .10, yf + .055, .10)], .010, neon(col=c[1], see=1.4, cast=8.), seg=8)
    # back, the lit field behind the model, the screen, the roof
    p.box((w - .04, .05, top - zd + .06), (0, .712, (top + zd + .06) / 2), body(key), .004); low = zs - sh / 2 - .06; p.box((w - .12, .012, low - zd - .04), (0, .680, (low + zd) / 2), lit(col=PB[PANEL[key]], see=.42, cast=.9, hw=hw, hh=(low - zd) / 2), .002)
    screen(p, M, sw, sh, (sx, sy + .06, zs), FILE[key], key=key); p.box((w - .05, .44, .09), (0, .50, top + .055), strong(key, 1), .012); p.box((w - .34, .045, .010), (0, .37, top + .008), glow(col=NEUTRAL, power=5), .003); p.area((0, .36, top), (0, .02, zd), w - .5, 9 * T['spot'], NEUTRAL, 150, .06)
    V.flank(p, M, key, [(yb, .10, .01), (yb, top + .10, .05), (.26, top + .10, .08), (.34, 1.52, .30), (.16, zd + .24, .22), (yf, zd + .03, .05), (yf, .10, .01)], hw, y0=-.45)
    kind, bw, bh, lift = SIGN[key]; V.board(p, M, key, bw, bh, (0, .30, top + .13 + bh / 2), st['sign'], kind, .04, lift=lift); [head(p, (x, -.85, 2.75), (x * .5, .12, zd + .28), 15, spread=46, shade=False) for x in (-.62, .62)]
    # the desk for the hands stands free before the deck, so that one sees the model over it (HEAVY DUTY's to the right, its robot is low)
    x, y = st['hands'][0], st['y0'] + .20; p.box((.40, .24, .03), (x, y + .02, .015), DARK(), .008); p.box((.18, .12, .82), (x, y + .02, .43), body(key), .02); q = Part('desk'); q.box((.62, .32, .050), (0, 0, 0), body(key), .018); q.box((.56, .26, .008), (0, 0, .026), DARK(), .004); q.pipe([(u, v, 0) for u, v in rounded([(-.313, -.163), (.313, -.163), (.313, .163), (-.313, .163)], .02, 5)], .0065, light(c[0], 1.4, 5.), closed=True, seg=8)
    stick(q, (-.15, .0, .029), PB[c[2] if key != 'ftc' else YE]); V.buttons(q, [(.06, .0, .030), (.19, .0, .030)], [RE, YE], .036); p.extend(q, Matrix.Translation((x, y, .885)) @ Matrix.Rotation(math.radians(16), 4, 'X'))
    at, turn = ON[key](p, zd, c); p.place(M.translation, M.to_euler().z); o = put('aurabot' if key == 'aura' else key, at, st['scale'], turn, station=M)
    if KEEP.get(key): o.data = KEEP[key]
    o['turned'] = turn
    m = o.matrix_world; used = {v for f in o.data.polygons for v in f.vertices}; z0 = min((m @ o.data.vertices[v].co).z for v in used); o.matrix_world.translation.z -= z0 - at[2]; bpy.context.view_layer.update(); print('MODEL', key, o.data.name, 'let down', round(z0 - at[2], 4))


KEEP = {}
if __name__ == '__main__':
    source, target = ARGS[:2]; bpy.ops.wm.open_mainfile(filepath=source)
    for name, key in zip(GONE, (None, 'seat', 'ftc')):
        group = bpy.data.collections[name]
        if key: KEEP[key] = next(o.data for o in group.all_objects if o.name.startswith('ex_')); KEEP[key].use_fake_user = True
        for o in list(group.all_objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(group)
    for o in bpy.data.collections['cue-rack'].all_objects: # it makes room for LAST CONE STANDING
        if not o.parent: o.matrix_world.translation.x += -7.2 + 5.6
    T.clear(); T.update(k='B', hall=True, wash=1.0, spot=1.0, screens=1.1); T['late'] = 1; robot()
    for st in ITEMS:
        if st['id'] in NEW: theme(st['key']); M = Matrix.Translation((*st['at'], 0)) @ Matrix.Rotation(math.radians(st['turn']), 4, 'Z'); sort('zone-' + st['zone'], lambda: works(st, M), st['id'])
    for item, key in (('cone-rush', 'steering'), ('hot-lap', 'brakeSim')):      # the cases stood before the backs of these two; the backs take the print their sides have
        st = next(i for i in ITEMS if i['id'] == item); M = Matrix.Translation((*st['at'], 0)) @ Matrix.Rotation(math.radians(st['turn']), 4, 'Z'); theme(key)
        o = rectangle(M @ Matrix.Translation((0, .4515, .82)) @ Matrix.Rotation(math.pi, 4, 'Z'), 1.60, 1.40, printed(file='side-B-%s.jpg' % key, own=own()), (0, .11, 1, .5475)); [c.objects.unlink(o) for c in list(o.users_collection)]; bpy.data.collections[item].objects.link(o)
    for i in list(bpy.data.images):      # a print the scene has already is not taken in twice
        first_, dot, n = i.name.rpartition('.')
        if n.isdigit() and first_ in bpy.data.images: i.user_remap(bpy.data.images[first_])
    deepen(); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=target, relative_remap=True, compress=True); bpy.ops.wm.open_mainfile(filepath=target)
    print('CHECK missing pictures', [i.filepath for i in bpy.data.images if i.source == 'FILE' and not i.packed_file and i.users and not os.path.exists(bpy.path.abspath(i.filepath))], 'objects', len(bpy.data.objects), [(n, len(bpy.data.collections[n].objects)) for n in NEW])

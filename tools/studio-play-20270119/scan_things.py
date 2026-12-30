"""The nine things hidden in the dark hall of POINT CLOUD NINE, and where each can stand. Read by scan-bake.py.
Four come from the projects' published models (the hall's own assets); the other five are drawn here. Sizes are display sizes, as everywhere in the hall.
A thing's own front looks to -y; the scanner looks down the hall from its booth at the far end, so a turn near 180 shows it the front. Metres, degrees."""
import math, bpy
from mathutils import Matrix, Vector, Euler
import kit
from kit import Part, plain, rubber, alu, powder, glass, circle, rect, exhibit
R = math.radians


def _place(part): return [part.place()]
def _own(key, scale, rot, lift=0., at=(0, 0)):
    """a published model, its foot at z = lift"""
    o = exhibit(key); m = Euler([R(q) for q in rot]).to_matrix().to_4x4(); vs = [m @ Vector(c) for c in o.bound_box]; lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
    o.matrix_world = Matrix.Translation((at[0], at[1], lift)) @ Matrix.Scale(scale, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])) @ m; return o


def cone():
    p = Part('t_cone'); orange = plain(col=(.90, .115, .012), rough=.42, coat=.15); white = plain(col=(.82, .83, .84), rough=.35, coat=.2); r = lambda z: .150 + (.030 - .150) * (z - .035) / .565
    p.box((.42, .42, .035), (0, 0, .0175), orange, .012); p.lathe([(.175, .034), (.172, .044), (r(.05), .056)], (0, 0, 0), orange, seg=64)
    for a, b, m in ((.05, .20, orange), (.20, .31, white), (.31, .40, orange), (.40, .49, white), (.49, .60, orange)): p.lathe([(r(a), a), (r(b), b)], (0, 0, 0), m, seg=64)
    p.lathe([(.030, .60), (.027, .606), (.018, .606), (.016, .55)], (0, 0, 0), orange, seg=48); return _place(p)


def eight():
    r = .23; p = Part('t_eight'); black = plain(col=(.006, .006, .007), rough=.05, coat=1.); white = plain(col=(.84, .83, .80), rough=.08, coat=1.); out = Euler((R(66), 0, 0)).to_matrix().to_4x4()      # the number looks forward and a little up
    p.lathe([(r * math.sin(math.pi * i / 48), r - r * math.cos(math.pi * i / 48)) for i in range(49)], (0, 0, 0), black, seg=96)
    cap = Part('c'); cap.lathe([(0, r * 1.002)] + [(1.002 * r * math.sin(R(a)), 1.002 * r * math.cos(R(a))) for a in range(3, 31, 3)][::1], (0, 0, 0), white, seg=72)
    for y, q in ((.043, .034), (-.036, .043)): cap.pipe([(q * math.cos(t), y + q * math.sin(t), math.sqrt(r * r - q * q * math.cos(t) ** 2 - (y + q * math.sin(t)) ** 2) + .001) for t in [2 * math.pi * i / 40 for i in range(40)]], .0125, black, closed=True, seg=8)
    p.extend(cap, Matrix.Translation((0, 0, r)) @ out); return _place(p)


def trophy():
    p = Part('t_trophy'); gold = plain(col=(.95, .56, .10), rough=.16, metal=1., coat=.3); dark = plain(col=(.015, .015, .018), rough=.22, coat=.6)
    p.box((.24, .24, .075), (0, 0, .0375), dark, .008); p.box((.19, .19, .04), (0, 0, .095), dark, .006); p.box((.12, .004, .040), (0, -.121, .040), gold, .001)
    p.lathe([(0, .112), (.075, .112), (.078, .122), (.045, .138), (.022, .165), (.018, .20), (.034, .225), (.034, .236), (.020, .250), (.030, .275), (.080, .315), (.118, .372), (.136, .440), (.146, .520), (.152, .524), (.150, .530), (.140, .528), (.128, .440), (.108, .378), (.070, .325), (0, .300)], (0, 0, 0), gold, seg=96)
    for s in (-1, 1): p.pipe([(s * .134, 0, .485), (s * .175, 0, .505), (s * .222, 0, .478), (s * .218, 0, .425), (s * .170, 0, .372), (s * .108, 0, .352)], .0105, gold, bend=.03, seg=12)
    return _place(p)


def headphones():
    p = Part('t_headphones'); red = plain(col=(.62, .012, .012), rough=.24, coat=.6); soft = rubber(col=(.020, .020, .022), rough=.55); metal = alu(col=(.62, .63, .64), rough=.25); w, h = .215, .20
    arc = [(w * math.cos(a), 0, h + .215 * math.sin(a)) for a in [math.pi * i / 40 for i in range(41)]]
    p.pipe(arc, .011, metal, seg=12); p.pipe([(x * .955, 0, h + (z - h) * .955) for x, _, z in arc[7:34]], .022, soft, seg=14); p.pipe([(x * 1.02, 0, h + (z - h) * 1.03) for x, _, z in arc[5:36]], .017, red, seg=14)
    for s in (-1, 1):
        t = (0, R(90 * s), 0); p.lathe([(0, .050), (.060, .050), (.092, .040), (.108, .018), (.110, 0), (0, 0)], (s * (w - .01), 0, h - .075), red, rot=t, seg=72); p.lathe([(.040, .0505), (.052, .054), (.054, .0505)], (s * (w - .01), 0, h - .075), metal, rot=t, seg=48)
        p.lathe([(.060, 0), (.112, 0), (.118, -.022), (.108, -.052), (.085, -.060), (.062, -.050), (.056, -.02)], (s * (w - .01), 0, h - .075), soft, rot=t, seg=72); p.box((.016, .036, .13), (s * (w + .004), 0, h + .025), metal, .005)
    return _place(p)


def duck():
    """a rubber duck as big as a prize: body and head one skin, beak and eyes on it"""
    import bmesh
    p = Part('t_duck'); yellow = plain(col=(.95, .54, .010), rough=.30, coat=.35); orange = plain(col=(.90, .16, .010), rough=.32, coat=.3); black = plain(col=(.006, .006, .007), rough=.06, coat=1.); white = plain(col=(.85, .85, .84), rough=.2)
    def egg(bm, at, size, bend=None):
        g = bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1); [setattr(v, 'co', Vector(at) + Vector([(bend(v.co) if bend else v.co)[i] * size[i] for i in range(3)])) for v in g['verts']]
    tail = lambda c: Vector((c.x * (1 - .55 * max(0, c.y) ** 2), c.y, c.z + .95 * max(0, c.y - .25) ** 1.7)); low = lambda c: Vector((c.x, c.y, max(c.z, -.80)))
    bm = bmesh.new(); egg(bm, (0, .02, .150), (.170, .225, .165), lambda c: low(tail(c))); egg(bm, (0, -.105, .365), (.112, .115, .112)); egg(bm, (0, -.090, .265), (.085, .090, .08)); [egg(bm, (s * .150, .045, .170), (.045, .125, .075), lambda c: Vector((c.x, c.y, c.z + .5 * max(0, c.y) ** 2))) for s in (-1, 1)]
    me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .009; q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 9
    skin = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); p._add(skin, yellow, Matrix())
    ball = lambda at, r_, m, sz=(1, 1, 1): p.lathe([(r_ * math.sin(math.pi * i / 20) * sz[0], -r_ * math.cos(math.pi * i / 20) * sz[2]) for i in range(21)], at, m, seg=40)
    bm = bmesh.new(); egg(bm, (0, -.222, .352), (.062, .062, .017)); egg(bm, (0, -.212, .330), (.050, .045, .013)); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); p._add(me, orange, Matrix())
    for s in (-1, 1): ball((s * .058, -.186, .402), .021, white); ball((s * .063, -.200, .404), .0125, black)
    return _place(p)


def tire():
    p = Part('t_tire'); rub = rubber(col=(.014, .014, .015), rough=.62, grain=180); rim = plain(col=(.70, .71, .73), rough=.24, metal=.9, coat=.4); r, w = .29, .22; q = Part('q')
    q.lathe([(.180, -.085), (.205, -.103), (.250, -.110), (.278, -.102), (r, -.080), (r, -.050), (r - .006, -.047), (r - .006, -.041), (r, -.038), (r, -.004), (r - .006, -.002), (r - .006, .002), (r, .004), (r, .038), (r - .006, .041), (r - .006, .047), (r, .050), (r, .080), (.278, .102), (.250, .110), (.205, .103), (.180, .085), (.176, 0), (.180, -.085)], (0, 0, 0), rub, seg=96)
    q.lathe([(.188, -.090), (.180, -.094), (.166, -.084), (.158, -.030), (.158, .060), (.166, .084), (.180, .094), (.186, .088), (.172, .02), (.172, -.05), (.188, -.090)], (0, 0, 0), rim, seg=96)
    for i in range(5): a = 2 * math.pi * i / 5; q.box((.136, .046, .022), (.094 * math.cos(a), .094 * math.sin(a), .045), rim, .007, rot=(0, R(-7), a))
    q.lathe([(0, .068), (.026, .068), (.040, .058), (.050, .030), (.050, -.02), (0, -.02)], (0, 0, 0), rim, seg=48); p.extend(q, Matrix.Translation((0, 0, r)) @ Matrix.Rotation(R(90), 4, 'X')); return _place(p)


def guitar():
    o = _own('telecaster', 1.24, (0, -90, 90), .02); p = Part('t_stand'); m = powder(col=(.02, .021, .023), rough=.4)      # upright, its head on top, on a small stand
    for s in (-1, 1): p.pipe([(s * .02, .20, .40), (s * .13, .17, .02), (s * .17, -.10, .010)], .009, m, bend=.05, seg=10); p.pipe([(s * .09, .10, .10), (s * .09, -.09, .055), (s * .09, -.10, .09)], .009, m, bend=.02, seg=10)
    p.pipe([(-.13, .165, .05), (.13, .165, .05)], .008, m, seg=8); return [o, p.place()]


def disc():
    o = _own('brakeSim', 3.1, (0, 0, -90), .10); p = Part('t_foot'); m = alu(col=(.6, .61, .62), rough=.3); p.cyl(.19, .016, (0, 0, 0), m, seg=64); p.cyl(.016, .16, (0, 0, .01), m, seg=20); return [o, p.place()]


def aircraft():
    o = _own('javelin', 3.0, (0, 0, 0), 0.); p = Part('t_wires'); m = alu(col=(.6, .61, .62), rough=.3); [p.cyl(.0035, 2., (x, y, .42), m, seg=8) for x, y in ((-.42, 0), (.42, 0))]; return [o, p.place()]      # it hangs on two wires


# name: what is asked for. spots: the first is the easiest, the last the hardest. at (x, y, z); z None: on whatever is there, looked for from `top` down.
# A thing looks at the scanner; `turn` is how far it is turned away from that. scale: larger where it stands far off.
THINGS = [
    dict(id='cone', name='Cone', make=cone, spots=[dict(at=(.75, 16.1, 0), turn=20), dict(at=(-3.95, 17.4, None), top=1.6, turn=12), dict(at=(2.95, 9.7, 0), turn=20)]),
    dict(id='eight', name='8-ball', make=eight, spots=[dict(at=(-1.35, 16.2, 0), turn=-12), dict(at=(-3.95, 16.95, None), top=3.2, turn=8), dict(at=(-2.55, 8.55, None), turn=10, scale=1.15)]),
    dict(id='tire', name='Tire', make=tire, spots=[dict(at=(-2.35, 14.8, 0), turn=-42), dict(at=(-3.55, 13.0, 0), turn=30), dict(at=(-5.2, 10.4, 0), turn=-25, scale=1.1)]),
    dict(id='guitar', name='Guitar', make=guitar, spots=[dict(at=(.35, 13.8, 0), turn=-14), dict(at=(-5.2, 12.8, 0), turn=12), dict(at=(6.3, 5.3, 0), turn=8, scale=1.1)]),
    dict(id='trophy', name='Trophy', make=trophy, spots=[dict(at=(3.4, 16.4, None), top=1.6, turn=-14), dict(at=(-2.75, 11.0, 0), turn=12), dict(at=(-3.7, 8.45, None), turn=-10, scale=1.1)]),
    dict(id='disc', name='Brake disc', make=disc, spots=[dict(at=(1.45, 14.5, 0), turn=22), dict(at=(2.6, 12.2, 0), turn=-24), dict(at=(6.7, 15.1, 0), turn=20)]),
    dict(id='headphones', name='Headphones', make=headphones, spots=[dict(at=(-3.75, 16.35, None), top=1.6, turn=24), dict(at=(-3.15, 16.95, None), top=3.2, turn=-20), dict(at=(5.9, 9.0, 0), turn=16, scale=1.45)]),
    dict(id='duck', name='Rubber duck', make=duck, spots=[dict(at=(-2.65, 16.3, 0), turn=38), dict(at=(4.3, 17.05, None), top=1.6, turn=-35), dict(at=(-6.15, 4.9, 0), turn=30, scale=2.)]),
    dict(id='aircraft', name='Aircraft', make=aircraft, spots=[dict(at=(-.2, 11.2, 3.55), turn=-62), dict(at=(4.4, 14.2, 3.45), turn=40), dict(at=(-5.6, 11.2, 2.75), turn=-40)]),
]

"""Version 6: the open cockpit pair CONE RUSH / HOT LAP, FULL THROTTLE, STRAIGHT UP, KEEP YOUR COOL and the small jA/Cket turntable. Loaded at the end of hall_gc.py.
Every machine is made in its own frame: the visitor comes from -Y, metres. Heights that matter for sitting: seat pan 0.30, the driver's eye 1.00 (reclined, as in the car), wheel middle 0.81."""
from hall_v2 import *
import hall_v2 as V, hall_layout as LY
SEAT, WHEEL, EYE_Y = Vector((0, -1.62, .295)), Vector((0, -1.28, .81)), -1.90      # the same in both cockpits
TUBE = lambda: plain(col=PB[T['theme'][1]], rough=.30, coat=.5)      # the frame belongs to the machine, so it carries the machine's second colour; the project's own parts keep theirs


def deck(p, key, y0, y1, hw, zt=.20):
    """a low deck with a lit edge, open at the sides"""
    ym, d = (y0 + y1) / 2, y1 - y0; c = SCHEME[key]; p.box((2 * hw - .16, d - .10, .08), (0, ym, .04), ink(), .006); p.box((2 * hw, d, zt - .08), (0, ym, (zt + .08) / 2), body(key), .012); p.box((2 * hw - .06, d - .06, .008), (0, ym, zt + .003), rubber(col=(.010, .011, .013), rough=.82, grain=420), .002)
    p.pipe([(-hw, y0, .085), (hw, y0, .085)], .010, light(c[0], 1.5, 9.), seg=8); [p.pipe([(s * hw, y0, .085), (s * hw, y1, .085)], .010, light(c[0], 1.5, 9.), seg=8) for s in (-1, 1)]; o = [(-hw - .001, y1), (-hw - .001, y0 - .001), (hw + .001, y0 - .001), (hw + .001, y1)]; p.pipe([(u, v, zt - .030) for u, v in o], .0065, edge(key), seg=8)
    for i in range(3): p.box((2 * hw - .20, .012, .004), (0, y0 + .05 + i * .024, zt + .009), rubber(rough=.55), .0015)


def frame(p):
    """the front of a race car's tube frame, cut free: two low rails, a hoop at the hands, a cross tube where the rack sits"""
    t, r = TUBE(), .0135; yh, yr = WHEEL.y + .093, WHEEL.y + .409
    for s in (-1, 1):
        x = s * .275; p.pipe([(x, yh, .222), (x, yr + .40, .222)], r, t, seg=14); p.pipe([(x, yh, .22), (s * .245, yh, .60), (s * .235, yh, .73)], r, t, seg=14); p.pipe([(x, yr, .22), (s * .262, yr, .415)], r, t, seg=14); p.pipe([(s * .270, yh, .4275), (s * .262, yr, .415)], r, t, seg=14); p.pipe([(s * .262, yr, .415), (x, yr + .38, .23)], r, t, seg=14); p.pipe([(x, yh, .235), (s * .264, yr, .40)], .0095, t, seg=12)
        for q in ((x, yh, .222), (x, yr, .222), (x, yr + .40, .222)): p.box((.075, .075, .006), (q[0], q[1], .2095), HB.trim(), .002); [p.bolt((q[0] + a * .027, q[1] + b * .027, .212), 'z', .008, HB.trim()) for a in (-1, 1) for b in (-1, 1)]
    p.pipe([(-.235, yh, .73), (-.20, yh, .755), (.20, yh, .755), (.235, yh, .73)], r, t, bend=.03, seg=14); p.pipe([(-.262, yr, .415), (.262, yr, .415)], r, t, seg=14); p.pipe([(-.264, WHEEL.y + .228, .4395), (.264, WHEEL.y + .228, .4395)], r, t, seg=14); p.pipe([(-.275, yr + .40, .222), (.275, yr + .40, .222)], r, t, seg=14); return yh, yr


def cockpit(st, M):
    """CONE RUSH and HOT LAP: seat, frame, screen and hands at the same places; in the one the project's whole steering system at true size, in the other the pedal before the seat and the project's brake where the front wheel would be"""
    key = st['key']; steer = key == 'steering'; hw = st['w'] / 2; p = Part(key); c = SCHEME[key]; y0, y1 = st['y0'], st['y1']; (sx, sy, sz), sw, sh = st['screen']; dark = plain(col=(.05, .055, .065), rough=.25, coat=.5)
    top = 1.58; pts = [(y1, .05, .02), (y1, top, .07), (-.30, top, .06)] + HB.quad((-.31, 1.44), (-.30, .74), (-.52, .52), 14) + HB.quad((-.56, .48), (-.72, .325), (-1.02, .325), 10) + [(y0, .325, .07), (y0, .05, .02)]
    V.flank(p, M, key, pts, hw, y0=y0 + .10); deck(p, key, y0 + .012, -.30, hw - .012)
    # the cabinet: a kick panel with the print, the screen low behind the hands, the sign right above it
    iw = 2 * hw - .02; p.box((iw, .02, .50), (0, -.29, .43), body(key), .004); rectangle(M @ Matrix.Translation((0, -.3012, .43)), iw - .06, .44, printed(file='front-B-%s.jpg' % key, own=own()), (0, .08, 1, .64)); w_ = rounded([(-.42, .225), (.42, .225), (.42, .635), (-.42, .635)], .05, 8); p.plate([(u, v) for u, v in w_], .004, (0, -.3045, 0), ink(), plane='xz'); p.pipe([(u, -.309, v) for u, v in w_], .006, edge(key), closed=True, seg=8); p.box((iw, .30, .02), (0, -.16, .672), dark, .004); p.box((iw, .02, top - .06), (0, y1 - .02, .84), body(key), .003); p.box((iw, y1 + .28, .02), (0, (y1 - .28) / 2, top - .012), body(key), .004); p.box((iw, .02, .96), (0, sy + .075, 1.12), dark, .004)
    screen(p, M, sw, sh, (sx, sy, sz), 'screen-cone.jpg' if steer else 'screen-lap.jpg', (0, 0, 1, 1), math.radians(-3), 1.45, key, 1.1); p.box((iw - .16, .026, .014), (0, -.20, top - .03), glow(col=NEUTRAL, power=3), .004)
    twice(p, M, key, 1.60, .40, (0, -.10, 1.86), st['sign'], st['shape'], .03, st.get('sub'))
    # seat on two rails, the same in both
    for s in (-1, 1): extrusion(p, (s * .235, y0 + .16, .2285), (s * .235, SEAT.y + .46, .2285), .045, HB.trim('y')); p.pipe([(s * .235, SEAT.y - .30, .25), (s * .235, SEAT.y - .30, .50), (s * .175, SEAT.y - .30, .665)], .011, HB.trim(), bend=.05, seg=14); p.box((.055, .07, .012), (s * .235, SEAT.y - .30, .257), HB.trim(), .003); [p.box((.055, .045, .012), (s * .235, SEAT.y + v, .257), HB.trim(), .003) for v in (.09, .27)]
    for v in (.09, .27): p.pipe([(-.262, SEAT.y + v, .276), (.262, SEAT.y + v, .276)], .0145, HB.trim('x'), seg=16)
    p.pipe([(-.18, SEAT.y - .30, .665), (.18, SEAT.y - .30, .665)], .011, HB.trim('x'), seg=14); yh, yr = frame(p); put('seat', SEAT, 1., math.radians(-90), station=M)
    # start and stop beside the hands
    q = Part('b'); q.box((.15, .10, .035), (0, 0, 0), dark, .010, seg=4); push_button(q, (-.034, 0, .017), GR if steer else YE, .020, .6); push_button(q, (.036, 0, .017), RE, .020, .6); R = Matrix.Translation((.405, yh - .055, .735)) @ Matrix.Rotation(math.radians(48), 4, 'X'); p.extend(q, R); p.pipe([(.236, yh, .66), (.33, yh, .68), (.40, yh - .02, .722)], .0095, TUBE(), bend=.04, seg=12)
    if steer:
        put(key, (0, WHEEL.y + .204, WHEEL.z - .355), 1., math.pi, station=M); t = TUBE()
        for s in (-1, 1): p.box((.055, .062, .006), (s * .156, yr, .4545), t, .002); p.pipe([(s * .156, yr, .415), (s * .156, yr, .452)], .012, t, seg=12); [p.bolt((s * .156 + a * .017, yr + b * .020, .4575), 'z', .007, HB.trim()) for a in (-1, 1) for b in (-1, 1)]
        p.box((.040, .006, .060), (0, yh + .006, .785), t, .002); p.box((.30, .24, .016), (0, -.62, .235), rubber(col=(.020, .021, .024), rough=.7), .005, (math.radians(24), 0, 0))      # a rest for the feet
    else:
        q = Part('pedal'); tl = Matrix.Rotation(math.radians(-26), 4, 'X'); q.box((.40, .34, .012), (0, 0, .006), alu(col=(.30, .30, .31), rough=.42, along='y'), .005); [q.cyl(.020, .034, (s * .036 - .017, .115, .034), HB.trim('x'), 'x', .003, 24) for s in (-1, 1)]; q.box((.042, .024, .29), (0, .0575, .167), alu(col=(.62, .63, .65), rough=.28, along='z'), .008, (math.radians(23.4), 0, 0))
        q.box((.150, .016, .150), (0, -.018, .285), HB.trim(), .012, (math.radians(-10), 0, 0), 4); [q.box((.126, .008, .013), (0, -.0278 + (i - 2) * .0045, .2867 + (i - 2) * .0256), plain(col=PB[RE], rough=.55), .003, (math.radians(-10), 0, 0)) for i in range(5)]; p.extend(q, Matrix.Translation((0, -.60, .208))); push = head(p, (0, -.42, 1.50), (0, -.62, .45), 5, .10, 40, shade=False); [p.pipe([(s * .055, yh - .006, .790), (s * .205, yh - .030, .800)], .0165, rubber(col=(.012, .012, .013), rough=.8, grain=900), seg=16) for s in (-1, 1)]; p.pipe([(-.225, yh - .031, .800), (-.055, yh - .006, .790), (.055, yh - .006, .790), (.225, yh - .031, .800)], .0115, TUBE(), bend=.03, seg=14); [p.pipe([(s * .05, yh, .755), (s * .05, yh - .006, .790)], .010, TUBE(), seg=12) for s in (-1, 1)]
        # the front corner of the car on the side the visitor passes: two arms, a plain upright, the real hub, disc and caliper on it, axle across
        x, z = .655, .475; al = plain(col=(.42, .43, .45), rough=.32, metal=1.); t = TUBE(); p.plate(rounded([(-.050, -.105), (.050, -.105), (.036, .0), (.030, .115), (-.030, .115), (-.036, 0)], .016), .016, (x - .062, yr, z), al, holes=[circle(0, 0, .021, 32), circle(0, .064, .010, 20), circle(0, -.062, .013, 20)], bevel=.002, plane='yz')
        for dz, zi in ((-.092, .300), (.100, .500)):
            ball = (x - .075, yr, z + dz); p.lathe([(.012 * math.sin(math.pi * i / 10), -.012 * math.cos(math.pi * i / 10)) for i in range(11)], ball, HB.trim(), seg=20)
            for v, w in ((-.13, .02), (.13, -.0)): a = (.275, yr + v, zi + w); p.pipe([ball, a], .0088, t, seg=12); p.pipe([(a[0], a[1], .222), a, (a[0], a[1], a[2] + .02)], .0095, t, seg=10); p.cyl(.014, .034, (a[0], a[1] - .017, a[2]), HB.trim(), 'y', .003, 20)
        put(key, (x, yr, z - .095), 1., math.pi, station=M); p.cyl(.012, .075, (x - .080, yr, z), HB.trim(), 'x', .002, 24)
        head(p, (1.05, yr - .45, 2.3), (x, yr, z), 22, .14, 26, shade=False); head(p, (1.45, yr - .55, 1.05), (x, yr, z), 6, .20, 44, shade=False)
    for s in (-1, 1): head(p, (s * .55, -.60, 2.02), (s * .06, yr - .10, .62), 13, spread=52, shade=False)
    head(p, (-.55, -2.35, 2.9), (0, -1.55, .5), 26, .22, 40, shade=False); head(p, (.55, -2.35, 2.9), (0, -1.45, .6), 17, .22, 40, shade=False); p.place(M.translation, M.to_euler().z)


def arcwall(R, yc, a, z0, z1, thick, mat, n=48, uv=None, M=Matrix(), inside=True):
    """a piece of a round wall about (0, yc); with uv a printed or lit skin on its inner or outer face"""
    bm = bmesh.new(); A = [-a + 2 * a * i / n for i in range(n + 1)]; P = lambda r, t, z: (r * math.sin(t), yc + r * math.cos(t), z)
    if uv is None:
        rows = [[bm.verts.new(P(r, t, z)) for r, z in ((R, z0), (R, z1), (R + thick, z1), (R + thick, z0))] for t in A]; [bm.faces.new([x[j], y[j], y[(j + 1) % 4], x[(j + 1) % 4]]) for x, y in zip(rows, rows[1:]) for j in range(4)]; bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('arc'); bm.to_mesh(me); bm.free(); return me
    bm.free(); V_ = [P(R, t, z) for t in A for z in (z0, z1)]; F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) if inside else (2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; me = bpy.data.meshes.new('arc'); me.from_pydata(V_, [], F); u = me.uv_layers.new(); u0, v0, u1, v1 = uv
    for l in me.loops: i, k = divmod(l.vertex_index, 2); s = i / n if inside else 1 - i / n; u.data[l.index].uv = (u0 + (u1 - u0) * s, v0 + (v1 - v0) * k)
    me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(mat); o = bpy.data.objects.new('face', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = M; return o


def drive(st, M):
    """FULL THROTTLE: the real car on a low motion platform, a round screen from one front wheel to the other before it"""
    key = 'drive'; p = Part(key); c = SCHEME[key]; hw = st['w'] / 2 - .06; y0, y1 = -1.96, 1.24; ym, d = (y0 + y1) / 2, y1 - y0; o = rounded([(-hw, y0), (hw, y0), (hw, y1), (-hw, y1)], .16, 10); ins = lambda e: rounded([(-hw + e, y0 + e), (hw - e, y0 + e), (hw - e, y1 - e), (-hw + e, y1 - e)], .12, 8); zt, yc_ = .27, -.82
    p.plate(ins(.10), .05, (0, 0, .025), ink()); p.plate(ins(.02), .035, (0, 0, .062), DARKISH(), bevel=.004); p.plate(o, .095, (0, 0, zt - .0475), body(key), bevel=.008); p.plate(ins(.035), .006, (0, 0, zt + .002), rubber(grain=420)); p.pipe([(u * 1.002, v * 1.002, zt - .048) for u, v in o], .012, light(c[0], 1.6, 10.), closed=True, seg=8); p.pipe([(u, v, .092) for u, v in ins(.03)], .008, light(CY, 1.3, 9.), closed=True, seg=8)
    for u in (-1, 1):
        for v in (y0 + .42, y1 - .42): p.cyl(.062, .10, (u * (hw - .22), v, .075), HB.trim('z'), seg=36); [p.lathe([(.062, 0), (.076, .008), (.062, .016)], (u * (hw - .22), v, .085 + k * .016), rubber(rough=.6), seg=36) for k in range(5)]      # what moves it, four short legs in bellows
    for u in (-1, 1):       # chocks: the car is a guest
        for v, s in ((yc_ + .77, 1), (yc_ - .77, -1)): p.box((.17, .10, .045), (u * .635, v + s * .235, zt + .026), plain(col=PB[YE], rough=.4), .012, (s * .30, 0, 0))
    o = exhibit('car'); o.matrix_world = M @ Matrix.Translation((0, yc_, zt + .004))
    # the start panel at the cockpit's side, on the platform's edge
    q = Part('b'); q.box((.20, .24, .045), (0, 0, 0), DARKISH(), .014, seg=4); push_button(q, (0, .02, .023), RE, .046, .7); R = Matrix.Translation((-hw - .035, yc_ + .16, 1.00)) @ Matrix.Rotation(math.radians(-90), 4, 'Z') @ Matrix.Rotation(math.radians(38), 4, 'X'); p.extend(q, R); p.pipe([(-hw + .05, yc_ + .16, zt), (-hw + .02, yc_ + .16, .62), (-hw - .02, yc_ + .16, .985)], .026, HB.trim('z'), bend=.12, seg=18)
    # the screen: one skin of 88 degrees, its wall reaches the floor
    Rr, yc, a = 2.37, -.65, math.radians(44.2); (sx, sy, sz), sw, sh = st['screen']; z0, z1 = sz - sh / 2, sz + sh / 2; bk = plain(col=(.010, .010, .012), rough=.25, coat=.5)
    p._add(arcwall(Rr + .012, yc, a + .012, z0 - .05, z1 + .05, .05, bk), bk, Matrix()); p._add(arcwall(Rr + .062, yc, a + .022, .06, z1 + .10, .13, body(key)), body(key), Matrix()); p._add(arcwall(Rr + .02, yc, a + .016, .06, z0 - .06, .06, strong(key)), strong(key), Matrix()); p._add(arcwall(Rr + .07, yc, a + .004, .0, .06, .10, ink()), ink(), Matrix()); p._add(arcwall(Rr - .02, yc, a + .022, z1 + .05, z1 + .10, .20, body(key)), body(key), Matrix())
    arcwall(Rr, yc, a, z0, z1, 0, show(file='screen-send.jpg', power=1.45 * T.get('screens', 1.), sat=1.1), 48, (0, 0, 1, 1), M); arcwall(Rr + .194, yc, a, .30, 1.95, 0, printed(file='front-B-%s.jpg' % key, own=own()), 48, (0, .02, 1, .86), M, False)
    A = [-a + 2 * a * i / 40 for i in range(41)]; line = lambda r, z: [(r * math.sin(t), yc + r * math.cos(t), z) for t in A]
    p.pipe(line(Rr - .004, z0 - .024), .0075, edge(key), seg=8); p.pipe(line(Rr - .004, z1 + .024), .0075, edge(key), seg=8); p.pipe(line(Rr + .01, .085), .011, light(c[0], 1.6, 10.), seg=8); p.pipe(line(Rr + .20, .085), .011, light(c[0], 1.6, 10.), seg=8)
    for s in (-1, 1): e = (s * Rr * math.sin(a + .016), yc + Rr * math.cos(a + .016)); p.pipe([(*e, z0 - .02), (*e, z1 + .02)], .0075, edge(key), seg=8); p.box((.05, .05, .42), (s * 1.10, 1.74, z1 + .26), body(key), .01)
    p.area((0, 1.35, 1.35), (0, -1.2, .55), 2.8, 46 * T['screens'], (1, .90, .74), 150, 1.0)      # the low sun of the picture falls on the car's nose
    twice(p, M, key, 3.36, .52, (0, 1.70, z1 + .46), st['sign'], st['shape'], .03)
    for x, y, pw in ((-1.5, -2.6, 90), (1.5, -2.4, 70), (0, -.6, 60)): head(p, (x, y, 3.9), (0, yc_, .55), pw, .9, 64, shade=False)
    p.place(M.translation, M.to_euler().z)


DARKISH = lambda: plain(col=(.035, .038, .046), rough=.28, coat=.4)


def ride(st, M):
    """KEEP YOUR COOL: a plain motorbike to sit on, a screen at the rider's eyes, one large lever from cold to warm at the left grip"""
    key = 'ride'; p = Part(key); c = SCHEME[key]; hw = .50; y0, y1 = -1.14, 1.62; zb = .10; by = -.08; dark = DARKISH(); (sx, sy, sz), sw, sh = st['screen']; W = st['w']
    o = rounded([(-hw, y0), (hw, y0), (hw, y1 - .10), (-hw, y1 - .10)], .12, 10); ins = lambda e: rounded([(-hw + e, y0 + e), (hw - e, y0 + e), (hw - e, y1 - .10 - e), (-hw + e, y1 - .10 - e)], .09, 8); p.plate(ins(.05), .03, (0, 0, .015), ink()); p.plate(o, zb - .03, (0, 0, (zb + .03) / 2), body(key), bevel=.006); p.plate(ins(.03), .005, (0, 0, zb + .002), rubber(grain=420)); p.pipe([(u, v, .045) for u, v in o], .009, light(c[0], 1.5, 9.), closed=True, seg=8)
    put_raw('bike', M @ Matrix.Translation((0, by, zb + .002))); [p.cyl(.030, .17, (s * .06, by + .20, zb), HB.trim('z'), seg=28) for s in (-1, 1)]; [p.box((.24, .05, .030), (0, by + v, zb + .016), dark, .008) for v in (.71 + .22, .71 - .22, -.71 + .22, -.71 - .22)]
    # the screen's column stands beyond the front wheel
    p.box((W - .10, .20, .06), (0, y1 - .12, .03), ink(), .004); p.box((W - .04, .22, sz + sh / 2 + .02), (0, y1 - .13, (sz + sh / 2 + .14) / 2), body(key), .02); rectangle(M @ Matrix.Translation((0, y1 - .2415, .56)), W - .10, .80, printed(file='front-B-ride.jpg', own=own()), (.05, 0, .95, .72)); rectangle(M @ Matrix.Translation((0, y1 - .0185, 1.0)) @ Matrix.Rotation(math.pi, 4, 'Z'), W - .10, 1.30, printed(file='front-B-ride.jpg', own=own()), (.10, 0, .90, .98))
    p.pipe([(-W / 2 + .05, y1 - .25, .10), (W / 2 - .05, y1 - .25, .10)], .009, light(c[1], 1.4, 7.), seg=8); screen(p, M, sw, sh, (sx, sy, sz), 'screen-ride.jpg', (0, 0, 1, 1), math.radians(-2), 1.12, key, 1.15)
    # cold to warm: nine lamps on a quarter ring, a lever as long as a hand, right beside the left grip
    q = Part('l'); q.lathe([(0, 0), (.112, 0), (.118, .006), (.118, .022), (.110, .028), (0, .028)], (0, 0, 0), ink(), seg=56); n = 9; heat = [(0, .22, 1), (0, .30, 1), (0, .45, 1), (.25, .75, 1), (.95, .95, .95), (1, .62, .10), (1, .30, .01), (1, .10, .01), (1, .02, .012)]
    for i in range(n): t = math.radians(200 - i * 220 / (n - 1)); q.box((.032, .017, .006), (.094 * math.cos(t), .094 * math.sin(t), .030), neon(col=heat[i], see=1.5, cast=5.), .002, (0, 0, t))
    t = math.radians(142); u = Vector((math.cos(t), math.sin(t), 0)); q.cyl(.030, .022, (0, 0, .026), HB.trim(), seg=36); q.pipe([Vector((0, 0, .042)), u * .06 + Vector((0, 0, .055)), u * .145 + Vector((0, 0, .070))], .0095, HB.trim(), bend=.02, seg=14); k = u * .165 + Vector((0, 0, .073)); q.lathe([(.027 * math.sin(math.pi * i / 16), .027 - .027 * math.cos(math.pi * i / 16)) for i in range(17)], k - Vector((0, 0, .027)), plain(col=PB[CY], rough=.2, coat=1), seg=32)
    sign(q, 'COLD', .018, (-.047, -.078, .029), neon(col=(.10, .60, 1), see=2., cast=2.), rot=(0, 0, 0), pen=20, thick=.002); sign(q, 'WARM', .018, (.047, -.078, .029), neon(col=(1, .20, .04), see=2., cast=2.), rot=(0, 0, 0), pen=20, thick=.002)
    p.extend(q, M_ := Matrix.Translation((-.300, by + .300, zb + 1.085)) @ Matrix.Rotation(math.radians(52), 4, 'X')); p.pipe([(-.225, by + .415, zb + .985), (-.262, by + .360, zb + 1.030), M_ @ Vector((0, 0, 0))], .011, dark, bend=.02, seg=12); push_button(p, (.225, by + .36, zb + 1.012), RE, .018, .6, (math.radians(35), 0, 0))
    T['sub'] = .105; twice(p, M, key, W + .12, .54, (0, y1 - .13, sz + sh / 2 + .37), st['sign'], st['shape'], .03, st.get('sub')); T.pop('sub')
    for a, pw in (((-1.2, -1.6, 3.4), 60), ((1.3, -1.0, 3.4), 50), ((0, .7, 3.3), 26)): head(p, a, (0, -.1, .6), pw, .30, 52, shade=False)
    p.place(M.translation, M.to_euler().z)


def put_raw(name, m): o = exhibit(name); o.matrix_world = m; return o


def turntable(st, M):
    """jA/Cket: the project's jacket with the cooling backpack on a plain form, its back to the way in, on a small lit disc that turns slowly"""
    key, r = 'jacket', st['radius']; p = Part(key); c = SCHEME[key]; ring = lambda q, n=72: circle(0, 0, q, n); zt = .34; p.plate(ring(r - .06), .06, (0, 0, .03), ink()); p.plate(ring(r - .01), zt - .10, (0, 0, (zt + .02) / 2), body(key), bevel=.008); p.plate(ring(r - .006), .05, (0, 0, zt - .09), strong(key), bevel=.002); p.pipe([(u, v, .075) for u, v in ring(r - .006)], .010, light(c[0], 1.5, 9.), closed=True, seg=8)
    p.plate(ring(r - .07), .036, (0, 0, zt), body(key), bevel=.004); p.pipe([(u, v, zt - .006) for u, v in ring(r - .062)], .008, neon(col=(.80, .92, 1), see=2.0, cast=7.), closed=True, seg=8); p.plate(ring(r - .12), .004, (0, 0, zt + .020), rubber(grain=420))
    way = math.atan2(0 - st['at'][0], 1.1 - st['at'][1]); R = Matrix.Rotation(-(way - math.pi), 4, 'Z') if way > 0 else Matrix.Rotation(-(way + math.pi), 4, 'Z'); q = Part('n'); T['sub'] = 0; board(q, M @ R, key, .78, .21, (0, -r - .012, .245), st['sign'], st['shape'], math.radians(-6), thick=.05); T.pop('sub'); p.extend(q, R)
    k = st['scale']; t = math.radians(st.get('face', 142)); z = .80; o = put(key, (0, 0, z), k, t, station=M); form_in(o, k, z, zt + .02, M)
    [head(p, at, (0, 0, 1.25), pw, .18, 40, shade=False) for at, pw in (((-1.9, -2.0, 3.3), 34), ((.5, -2.3, 3.3), 22), ((-1.0, 1.6, 3.4), 18))]; p.place(M.translation, M.to_euler().z)


def form_in(o, k, z, zt, M):
    """a plain torso, smaller than the jacket everywhere, on a post"""
    me = o.data; sh = {i for i, m_ in enumerate(me.materials) if 'shell' in m_.name}; v = [me.vertices[i].co for f in list(me.polygons)[::7] if f.material_index in sh for i in list(f.vertices)[:1]]; b = [q for q in v if .10 < q.z < .26 and abs(q.x) < .20]; cx, cy = sum(q.x for q in b) / len(b), (min(q.y for q in b) + max(q.y for q in b)) / 2; hx, hy = .115, .36 * (max(q.y for q in b) - min(q.y for q in b)); form = plain(col=(.30, .32, .35), rough=.6); q = Part('form')
    prof = [(.02, .92), (.12, .90), (.26, .92), (.40, 1.0), (.47, .92), (.52, .62), (.545, .42), (.60, .38), (.605, .0)]; bm = bmesh.new(); rows = [[bm.verts.new((cx + hx * f * math.cos(a), cy + min(hy, .085) * (f if f > .5 else f * 1.2) * math.sin(a), h)) for a in [j * math.pi / 24 for j in range(48)]] for h, f in [(.02, .0001)] + prof]
    [bm.faces.new([a_[j], a_[(j + 1) % 48], b_[(j + 1) % 48], b_[j]]) for a_, b_ in zip(rows, rows[1:]) for j in range(48)]; fm = bpy.data.meshes.new('form'); bm.to_mesh(fm); bm.free(); q._add(fm, form, Matrix()); q.cyl(.014, (z - zt) / k + .04, (cx, cy, -(z - zt) / k), HB.trim(), seg=24); q.cyl(.10, .010, (cx, cy, -(z - zt - .005) / k), HB.trim(), seg=48); q.place((0, 0, 0)).matrix_world = o.matrix_world


def jet(st, M):
    """STRAIGHT UP: a stand-up flight cabinet with an upright screen, one stick and one lever for the thrust; above it the project's aircraft rises through a ring of light"""
    key = 'javelin'; p = Part(key); c = SCHEME[key]; hw = st['w'] / 2; y0, y1 = st['y0'], st['y1']; (sx, sy, sz), sw, sh = st['screen']; dark = DARKISH(); iw = 2 * hw - .02
    pts = [(y1, .05, .02), (y1, 2.30, .08), (-.06, 2.30, .06)] + HB.quad((-.09, 2.14), (-.10, 1.34), (-.34, 1.17), 14) + HB.quad((-.42, 1.13), (-.80, 1.06), (y0, 1.01), 6)[1:] + [(y0, .92, .05), (-.52, .62, .06), (-.52, .05, .02)]; V.flank(p, M, key, pts, hw, y0=y0)
    p.box((iw, .44, .05), (0, -.60, 1.030), dark, .012, (math.radians(9), 0, 0), 4); p.box((iw, .05, .09), (0, y0 + .02, .965), strong(key), .018, seg=4); p.box((iw, .02, .92), (0, -.50, .48), body(key), .004); rectangle(M @ Matrix.Translation((0, -.5112, .50)), iw - .08, .78, printed(file='front-B-javelin.jpg', own=own()), (.05, 0, .95, .74)); p.box((iw, .02, 2.2), (0, y1 - .02, 1.16), body(key), .003); p.box((iw, y1 + .06, .02), (0, (y1 - .06) / 2, 2.288), body(key), .004); p.box((iw, .02, 1.16), (0, sy + .075, sz + .02), dark, .004); p.box((iw, .30, .02), (0, -.02, 1.14), dark, .004); p.box((iw - .10, y1 + .40, .05), (0, .05, .055), ink(), .004)
    screen(p, M, sw, sh, (sx, sy, sz), 'screen-jet.jpg', (0, 0, 1, 1), math.radians(-4), 1.45, key, 1.1); [p.box((.10, .012, sh + .10), (s * (hw - .115), sy + .02, sz), lit(col=PB[c[1]], see=.55, cast=2., hw=.05, hh=.5), .004) for s in (-1, 1)]; p.pipe([(-hw + .06, -.516, .09), (hw - .06, -.516, .09)], .010, light(c[0], 1.5, 8.), seg=8)
    # the stick in the middle, the thrust lever at the left hand
    D = Matrix.Translation((0, -.60, 1.056)) @ Matrix.Rotation(math.radians(9), 4, 'X'); q = Part('d'); g = rubber(col=(.012, .012, .013), rough=.75, grain=800); q.lathe([(.075, 0), (.075, .006), (.066, .012), (.058, .034), (.040, .050), (.022, .058), (0, .058)], (0, 0, 0), g, seg=48); q.pipe([(0, 0, .05), (.006, .006, .10), (.012, .010, .125)], .012, HB.trim(), seg=14)
    q.lathe([(0, 0), (.021, .002), (.027, .012), (.022, .030), (.020, .052), (.024, .080), (.025, .100), (.021, .122), (.012, .134), (0, .137)], (.012, .010, .118), g, rot=(math.radians(-8), math.radians(6), 0), seg=32); push_button(q, (.026, -.004, .246), RE, .010, .6, (math.radians(-8), math.radians(6), 0))
    q.box((.20, .32, .022), (-.46, .0, .010), dark, .010, seg=4); q.box((.020, .26, .004), (-.46, 0, .022), ink(), .001); [q.box((.026, .014, .003), (-.402, -.105 + i * .030, .0225), neon(col=c[0] if i < 6 else (.35, .36, .38), see=1.3 if i < 6 else .25, cast=3. if i < 6 else 0.), .001) for i in range(8)]; q.pipe([(-.46, .02, .010), (-.46, .055, .125)], .010, HB.trim(), seg=14); q.pipe([(-.535, .060, .138), (-.385, .060, .138)], .021, plain(col=PB[c[0]], rough=.25, coat=.6), seg=20); push_button(q, (.44, .0, 0.), c[0], .046, .65); p.extend(q, D)
    head(p, (-.35, -.9, 2.95), (0, -.60, 1.05), 9, spread=50, shade=False); twice(p, M, key, 1.74, .74, (0, -.02, 2.72), st['sign'], 'wing', .03)
    # the aircraft on show
    k = st['scale']; at = Vector((0, -.42, 3.16)); R = Matrix.Rotation(math.radians(24), 4, 'Z') @ Matrix.Rotation(math.radians(8), 4, 'X') @ Matrix.Rotation(math.radians(90), 4, 'Y'); o = exhibit('javelin'); o.matrix_world = M @ Matrix.Translation(at + Vector((0, 0, .44))) @ R @ Matrix.Scale(k, 4) @ Matrix.Translation((0, 0, -.126))
    n = 64; [p.pipe([(at.x + r * math.cos(i * 2 * math.pi / n), at.y + r * math.sin(i * 2 * math.pi / n), at.z + z) for i in range(n)], q_, m_, closed=True, seg=12) for r, z, q_, m_ in ((.60, .34, .030, WHITE()), (.566, .34, .012, neon(col=c[0], see=1.8, cast=10.)))]; [p.pipe([(s * .42, y1 - .08, 2.30), (s * .42, y1 - .08, at.z + .34), (s * .40, at.y + .44, at.z + .34)], .012, HB.trim(), bend=.10, seg=12) for s in (-1, 1)]; p.pipe([(0, y1 - .08, 2.30), (0, y1 - .08, at.z + .52), (0, at.y + .03, at.z + .52)], .009, HB.trim(), bend=.10, seg=10)
    [head(p, a, at + Vector((0, 0, .45)), pw, .16, 44, shade=False) for a, pw in (((-1.2, -1.9, 3.9), 22), ((1.2, -1.9, 3.9), 18), ((0, -1.6, 2.7), 9))]; p.place(M.translation, M.to_euler().z)


WHITE = lambda: plain(col=(.72, .73, .75), rough=.18, coat=.8)
SCHEME.update(drive=(BL, OR, CY), ride=(CY, RE, YE), javelin=(OR, CY, YE))
MAKE.update(racer=cockpit, drive=drive, ride=ride, turntable=turntable, jet=jet, part=lambda st, M: None)

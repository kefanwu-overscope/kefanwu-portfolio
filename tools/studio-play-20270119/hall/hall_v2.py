"""Project Arcade, second hall. One layout, three looks: A an arcade of the eighties, B a modern game center, C a cheerful hall of the seventies.
The machines say what one does there: the real part stands where the hands go, the game's own picture runs above it."""
import math, os, random
from mathutils import Matrix, Vector, Euler
from kit import *
import hall_b as HB, layout2 as L2

ART = os.environ.get('HALL_ART', '../tmp/hall/work/art'); NEUTRAL = (1, .95, .89); T = {}
CY, RE, YE, OR, GR, BL = (0, .52, 1), (1, .012, .02), (1, .50, 0), (1, .15, 0), (.02, .80, .12), (0, .28, 1)      # light, linear; this blue stays blue in the picture, a deeper one turns violet
SCHEME = dict(jacket=(CY, RE, YE), steering=(OR, CY, YE), brakeSim=(RE, YE, OR), weld=(BL, CY, YE), carbonSeat=(YE, RE, OR), telecaster=(RE, CY, YE), education=(CY, YE, RE), scanner=(GR, CY, YE), lineFollower=(YE, RE, CY),
              vineRobot=(GR, YE, OR), materialTest=(RE, YE, CY), pool=(GR, YE, RE), aura=(CY, YE, RE), javelin=(CY, RE, YE), ftc=(OR, CY, YE), ansysCfd=(BL, CY, YE), formlabs=(GR, YE, RE))
PB = dict([(CY, (0, .40, .74)), (RE, (.76, .014, .004)), (YE, (1, .53, .002)), (OR, (1, .13, .001)), (GR, (.12, .60, .008)), (BL, (0, .16, .72))])            # paint of B
PC = dict([(CY, (.006, .24, .225)), (RE, (.58, .022, .009)), (YE, (.90, .42, .012)), (OR, (.78, .115, .008)), (GR, (.14, .25, .022)), (BL, (.008, .088, .145))])   # paint of C
CREAM = (.90, .76, .52)


# ---------------------------------------------------------------- materials
@material('neon')
def neon(n, b, out, col=(1, 0, 0), see=1.6, cast=5.):
    """a gas tube: pale in the middle, full colour at its edge; the eye sees less than what it throws on its surroundings"""
    lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; k = n.math('POWER', n.math('SUBTRACT', 1, lw.outputs[1]), 1.6); pale = tuple(.55 * c + .45 for c in col)
    e = n.new('ShaderNodeEmission'); n.set(e.inputs[0], n.mix(n.math('MULTIPLY', k, .62), col, pale)); n.set(e.inputs[1], n.lerp(k, see * .55, see * 1.5)); w = n.new('ShaderNodeEmission'); w.inputs[0].default_value = (*col, 1); w.inputs[1].default_value = cast
    lp = n.new('ShaderNodeLightPath'); m = n.new('ShaderNodeMixShader'); n.set(m.inputs[0], lp.outputs['Is Camera Ray']); n.set(m.inputs[1], w); n.set(m.inputs[2], e); n.t.links.new(m.outputs[0], out.inputs[0])


@material('lit')
def lit(n, b, out, col=(1, 0, 0), see=.8, cast=2.5, hw=.6, hh=.2):
    """printed acrylic with tubes behind: a little brighter in the middle than at the rim"""
    q = n.new('ShaderNodeSeparateXYZ', Vector=obj(n)); u, v = n.math('DIVIDE', q.outputs[0], hw), n.math('DIVIDE', q.outputs[2], hh); k = n.math('MINIMUM', 1, n.math('ADD', n.math('POWER', n.math('ABSOLUTE', u), 4), n.math('POWER', n.math('ABSOLUTE', v), 4)))
    b.inputs['Base Color'].default_value = (*[.5 * c for c in col], 1); b.inputs['Roughness'].default_value = .25; n.set(b.inputs['Emission Color'], n.mix(k, tuple(min(1, c + .03) for c in col), col)); lp = n.new('ShaderNodeLightPath')
    n.set(b.inputs['Emission Strength'], n.math('ADD', n.math('MULTIPLY', lp.outputs['Is Camera Ray'], n.math('SUBTRACT', n.lerp(k, see * 1.25, see * .7), cast)), cast))


@material('printed')
def printed(n, b, out, file='', own=.1, rough=.45, uv=True, scale=1., sat=1.):
    """a picture as print, or as print lit from behind"""
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ART, file), check_existing=True); t.extension = 'REPEAT'
    if uv: n.set(t.inputs[0], n.new('ShaderNodeUVMap'))
    else: n.set(t.inputs[0], n.scale(world(n), (1 / scale,) * 3))
    c = t.outputs[0]; k = n.noise(obj(n), 9, 4); n.set(b.inputs['Base Color'], c); n.set(b.inputs['Roughness'], n.lerp(k, rough - .05, rough + .08)); n.set(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = own; b.inputs['Specular IOR Level'].default_value = .10      # a print shines less than paint: red stays red beside a blue machine


@material('screen')
def show(n, b, out, file='', power=1.5, gamma=1.25, sat=1.2):
    """a running screen"""
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(file if ':' in file else os.path.join(ART, file), check_existing=True); t.extension = 'EXTEND'; n.set(t.inputs[0], n.new('ShaderNodeUVMap')); g = n.new('ShaderNodeGamma'); g.inputs[1].default_value = gamma; n.set(g.inputs[0], t.outputs[0])
    h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; n.set(h.inputs['Color'], g.outputs[0]); b.inputs['Base Color'].default_value = (.008, .008, .01, 1); b.inputs['Roughness'].default_value = .30; b.inputs['Specular IOR Level'].default_value = .25
    n.set(b.inputs['Emission Color'], h.outputs[0]); b.inputs['Emission Strength'].default_value = power


@material('carpet')
def carpet(n, b, out, own=.05, size=3.4):
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ART, 'carpet.jpg'), check_existing=True); n.set(t.inputs[0], n.scale(world(n), (1 / size,) * 3)); w = world(n); f = n.noise(w, 260, 3); g = n.noise(w, 1.3, 5, .65); c = t.outputs[0]
    n.set(b.inputs['Base Color'], n.mix(n.lerp(g, .0, .35), n.mix(n.lerp(f, 0, .55), c, (.002, .002, .004)), (.012, .011, .013))); b.inputs['Roughness'].default_value = .95; b.inputs['Sheen Weight'].default_value = .3; n.set(b.inputs['Emission Color'], c); b.inputs['Emission Strength'].default_value = own; n.set(b.inputs['Normal'], n.bump(f, .6, .003))


@material('poured')
def poured(n, b, out, a=(.42, .43, .45), c=(.52, .53, .55), rough=.10):
    """a poured resin floor with a fine speckle"""
    w = world(n); g = n.noise(w, .8, 5, .6); s = n.math('GREATER_THAN', n.noise(w, 190, 1), .66); n.set(b.inputs['Base Color'], n.mix(n.math('MULTIPLY', s, .35), n.mix(g, a, c), (.10, .11, .13))); n.set(b.inputs['Roughness'], n.lerp(n.noise(w, 3, 5, .7), rough - .04, rough + .09)); b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .06


@material('chequer')
def chequer(n, b, out, a=(.78, .66, .45), c=(.42, .020, .010), size=.60, rough=.16):
    w = world(n); q = n.new('ShaderNodeSeparateXYZ', Vector=w); k = n.new('ShaderNodeTexChecker'); n.set(k.inputs[0], n.new('ShaderNodeVectorMath', operation='ADD').outputs[0]); v = k.inputs[0].links[0].from_node; n.set(v.inputs[0], w); v.inputs[1].default_value = (0, 0, .01); k.inputs['Scale'].default_value = 1 / size
    g = n.noise(w, 5, 6, .65, .8); fr = [n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('DIVIDE', q.outputs[i], size)), .5)) for i in (0, 1)]; j = n.math('GREATER_THAN', n.math('MAXIMUM', fr[0], fr[1]), .4965)
    base = n.mix(k.outputs[1], a, c); base = n.mix(n.lerp(g, 0, .22), base, (.20, .14, .09)); n.set(b.inputs['Base Color'], n.mix(j, base, (.05, .035, .025))); n.set(b.inputs['Roughness'], n.lerp(n.noise(w, 2.2, 5, .7), rough - .07, rough + .14)); b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .08


@material('weave')
def weave(n, b, out, pitch=.011):
    """dry carbon cloth, two by two twill, drawn a little coarser than life so that it reads across a table"""
    q = n.new('ShaderNodeSeparateXYZ', Vector=obj(n)); u, v = n.math('DIVIDE', q.outputs[0], pitch), n.math('DIVIDE', n.math('SUBTRACT', q.outputs[1], q.outputs[2]), pitch); k = n.math('GREATER_THAN', n.math('FRACT', n.math('DIVIDE', n.math('ADD', n.math('FLOOR', u), n.math('FLOOR', v)), 4)), .49)
    n.set(b.inputs['Base Color'], n.mix(k, (.006, .006, .007), (.040, .041, .045))); n.set(b.inputs['Roughness'], n.lerp(k, .62, .42)); b.inputs['Specular IOR Level'].default_value = .4


@material('baize')
def baize(n, b, out, col=(.1, .1, .1)):
    """the pool cloth without the pale bloom that wool shows at a flat angle: it has to keep its colour across the hall"""
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .08


@material('satin')
def satin(n, b, out, col=(.1, .1, .1), rough=.35, coat=.2):
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12


ink = lambda: plain(col=(.006, .005, .005), rough=.7)
def body(key):
    c = SCHEME[key][0]; return {'A': powder(col=(.0055, .0055, .009), rough=.33), 'B': plain(col=(.80, .81, .83), rough=.16, coat=.8), 'C': plain(col=PC[c], rough=.24, coat=.6)}[T['k']]
def strong(key, i=0): c = SCHEME[key][i]; return {'A': powder(col=(.0055, .0055, .009), rough=.33), 'B': plain(col=PB[c], rough=.16, coat=.8), 'C': plain(col=PC[c], rough=.24, coat=.6)}[T['k']]
def light(c, see=1.3, cast=5.): return neon(col=c if T['k'] != 'C' else (1, .56, .20), see=see, cast=cast)
def edge(key): return {'A': neon(col=SCHEME[key][1], see=1.1, cast=3.), 'B': neon(col=(.80, .90, 1), see=2.2, cast=3.), 'C': alu(col=(.72, .70, .66), rough=.18)}[T['k']]


def theme(key):
    """hand the first hall's builders this machine's colours"""
    c = SCHEME[key]; T['theme'] = c; HB.blk = lambda: strong(key) if T['k'] != 'B' else body(key); HB.WARM = c[0] if T['k'] != 'C' else (1, .70, .38); HB.marquee = lambda p, *a, **k: p; HB.oak = lambda along='x': rubber(col=(.012, .012, .013), rough=.55)
    HB.drk = lambda: {'A': powder(col=(.012, .012, .020), rough=.4), 'B': plain(col=(.085, .09, .10), rough=.3, coat=.4), 'C': plain(col=(.075, .036, .018), rough=.35, coat=.3)}[T['k']]


def face(pts, uvs, mat, M):
    """one flat printed or lit surface"""
    me = bpy.data.meshes.new('face'); me.from_pydata([tuple(p) for p in pts], [], [tuple(range(len(pts)))]); uv = me.uv_layers.new()
    for i, l in enumerate(me.polygons[0].loop_indices): uv.data[l].uv = uvs[me.loops[l].vertex_index]
    me.materials.append(mat); o = bpy.data.objects.new('face', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = M; return o


def rectangle(M, w, h, mat, crop=(0, 0, 1, 1)): u0, v0, u1, v1 = crop; return face([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], mat, M)


own = lambda: {'A': .16, 'B': .03, 'C': .02}[T['k']]
def flank(p, M, key, pts, hw, thick=.018, y0=None):
    """both side panels: a coated plate with the machine's own print outside, a coloured edge all round"""
    y0 = min(q[0] for q in pts) if y0 is None else y0; o = rounded(pts, 0)
    for s in (-1, 1):
        p.plate(pts, thick, (s * hw, 0, 0), strong(key), bevel=.002, plane='yz'); p.pipe([(0, y, z) for y, z in o], .0062 if T['k'] != 'C' else .008, edge(key), at=(s * hw, 0, 0), closed=True, seg=8, m=Matrix.Scale(1.7, 4, (1, 0, 0)))
        q = o if s < 0 else o[::-1]; face([(s * (hw + thick / 2 + .0012), y, z) for y, z in q], [((y - y0) / 1.2, z / 2.4) for y, z in q], printed(file='side-%s-%s.jpg' % (T['k'], key), own=own()), M)


def screen(p, M, w, h, at, file, crop=(0, 0, 1, 1), tilt=0., power=1.5, key=None, sat=1.2):
    """a screen in a black frame with a lit edge"""
    R = Matrix.Translation(at) @ Matrix.Rotation(tilt, 4, 'X'); q = Part('s'); q.box((w + .07, .06, h + .07), (0, .034, 0), plain(col=(.010, .010, .012), rough=.25, coat=.5), .012)
    if key: q.pipe([(u, -.002, v) for u, v in rect(-w / 2 - .020, -h / 2 - .020, w / 2 + .020, h / 2 + .020, .02)], .0065, edge(key), closed=True, seg=8)
    p.extend(q, R); rectangle(M @ R @ Matrix.Translation((0, -.002, 0)), w, h, show(file=file, power=power * T.get('screens', 1.), sat=sat), crop)


# ---------------------------------------------------------------- signs
def arc(cx, cy, r, a0, a1, n=24, ry=None): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + (ry or r) * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def shape(kind, w, h):
    a, b = w / 2, h / 2
    if kind == 'peak': return rounded([(-a, -b), (a, -b), (a, b * .55), (a * .20, b * .55), (0, b * 1.55), (-a * .20, b * .55), (-a, b * .55)], .035)
    if kind == 'disc': r = h * .72; t = math.degrees(math.asin(b * .80 / r)); x = a - r * .62; return [(-a, -b * .80), (x - r * math.cos(math.radians(t)), -b * .80)] + arc(x, 0, r, -180 + t, 180 - t, 40) + [(-a, b * .80)]
    if kind == 'flag': return rounded([(-a, -b), (a, -b), (a - h * .32, 0), (a, b), (-a, b)], .03)
    if kind == 'chevron': return rounded([(-a, -b * .55), (0, -b * 1.25), (a, -b * .55), (a, b * .95), (0, b * .95), (-a, b * .95)], .03)
    if kind == 'slant': return rounded([(-a - h * .12, -b), (a - h * .16, -b), (a + h * .12, b), (-a + h * .16, b)], .03)
    if kind == 'wing': return rounded([(-a, b), (-a * .90, b * .10), (-a * .34, -b), (a * .34, -b), (a * .90, b * .10), (a, b)], .045)
    if kind == 'pill': return arc(a - b, 0, b, -90, 90) + arc(-a + b, 0, b, 90, 270)
    if kind == 'coin': return rounded([(-a, -b), (a, -b), (a, b * .55), (a * .72, b), (-a * .72, b), (-a, b * .55)], .05)
    if kind == 'cloud':
        cs = [(-a * .62, -b * .30, b * .70), (-a * .30, b * .38, b * .72), (a * .20, b * .46, b * .82), (a * .64, -b * .18, b * .76)]; out = []
        def inside(p, skip): return any(i != skip and (p[0] - x) ** 2 + (p[1] - y) ** 2 < r * r * .9999 for i, (x, y, r) in enumerate(cs)) or (abs(p[0]) < a * .62 and -b < p[1] < 0)
        for i, (x, y, r) in reversed(list(enumerate(cs))): out += [q for q in arc(x, y, r, -90 if i == 3 else -60, 230 if i else 270, 90) if not inside(q, i)]
        return out
    if kind == 'arch': return [(-a, -b), (a, -b), (a, b * .30)] + arc(0, b * .30, a, 8, 172, 28, b * .70) + [(-a, b * .30)]
    return rounded([(-a, -b), (a, -b), (a, b), (-a, b)], .035)


def grow(o, d):
    n, out = len(o), []; area = sum(o[i - 1][0] * o[i][1] - o[i][0] * o[i - 1][1] for i in range(n)); s = 1 if area > 0 else -1
    for i in range(n):
        a, b = Vector(o[i - 1]), Vector(o[(i + 1) % n]); t = b - a
        if t.length < 1e-6: out.append(o[i]); continue
        t.normalize(); out.append((o[i][0] + s * t.y * d, o[i][1] - s * t.x * d))
    return out


def even(o, step):
    pts = [Vector(q) for q in o] + [Vector(o[0])]; L = sum((b - a).length for a, b in zip(pts, pts[1:])); n = max(8, round(L / step)); out, want, run = [], 0, 0
    for a, b in zip(pts, pts[1:]):
        d = (b - a).length
        while want < run + d - 1e-9 and len(out) < n: out.append(tuple(a.lerp(b, (want - run) / d))); want += L / n
        run += d
    return out


def bulbs(q, pts, y, r=.0165, col=(1, .56, .20)):
    base, on = alu(col=(.72, .70, .66), rough=.2), neon(col=col, see=3.4, cast=9.)
    for u, v in pts: q.lathe([(0, 0), (r * 1.25, 0), (r * 1.25, .005), (r, .008)], (u, y, v), base, rot=(math.pi / 2, 0, 0), seg=12); q.lathe([(r * .75, .006), (r, .018), (r * .95, .028), (r * .55, .038), (0, .041)], (u, y, v), on, rot=(math.pi / 2, 0, 0), seg=12)


def letters(q, lines, w, h, y, mat, pen=None, sub=None, fill=.80, dy=0., h0=None):
    h0 = h0 or h
    n = len(lines); lh = min(h * fill / n, .5); pen = pen or 23
    for i, t in enumerate(lines): sign(q, t, lh * (.86 if n > 1 else .74), (0, y, ((n - 1) / 2 - i) * lh + dy), mat, pen=pen, width=w * .88, thick=.006 if T['k'] != 'A' else .010)
    if sub: sign(q, sub, T.get('sub', .066), (0, y, -h0 / 2 + .056 + (T.get('sub', .066) - .066) * .62), mat, pen=20, width=w * .5, thick=.004)


def board(p, M, key, w, h, at, lines, kind='box', tilt=0., sub=None, c=None, plate=True, thick=.12, lift=0., feet=0.):
    """the sign on a machine, in its own outline and colour"""
    c = c or SCHEME[key]; R = Matrix.Translation(at) @ Matrix.Rotation(tilt, 4, 'X'); o = shape(kind, w, h); q = Part('sign'); f = -thick / 2; dy = lift + (.030 + (T.get('sub', .066) - .066) * .62 if sub else 0) - (.075 * h if kind == 'peak' else 0); lh = h * (.80 if kind == 'peak' else 1)
    if T['k'] == 'A':
        q.plate(o, thick, (0, 0, 0), powder(col=(.004, .004, .008), rough=.30), bevel=.004, plane='xz'); q.pipe([(u, f - .016, v) for u, v in grow(o, -.026)], .0085, neon(col=c[1], see=1.5, cast=7.), closed=True, seg=10)
        letters(q, lines, w - .10, h, f - .020, neon(col=c[0], see=2.1, cast=9.), 15, sub, dy=dy)
    elif T['k'] == 'B':
        pale = c[0] in (YE,); q.plate(grow(o, .012), thick, (0, .004, 0), plain(col=(.80, .81, .83), rough=.16, coat=.8), bevel=.008, plane='xz'); x = Part('f'); x.plate(o, .008, (0, f - .002, 0), lit(col=PB[c[0]], see=.80 if pale else .50, cast=2., hw=w / 2, hh=h / 2), bevel=.001, plane='xz'); q.extend(x)
        q.pipe([(u, f + .004, v) for u, v in grow(o, .022)], .009, neon(col=(.80, .90, 1), see=2.6, cast=6.), closed=True, seg=10); letters(q, lines, w * .88 if kind == 'cloud' else w - .06, lh, f - .009, ink() if pale else neon(col=(1, .97, .92), see=3.2, cast=6.), 24, sub, dy=dy, h0=h)
    else:
        q.plate(o, thick, (0, 0, 0), plain(col=PC[c[1]] if c[1] is not c[0] else CREAM, rough=.3, coat=.4), bevel=.006, plane='xz'); x = Part('f'); x.plate(grow(o, -.052), .010, (0, f - .003, 0), lit(col=PC[c[0]], see=.62, cast=1.8, hw=w / 2, hh=h / 2), bevel=.001, plane='xz'); q.extend(x)
        bulbs(q, even(grow(o, -.026), .085), f - .001); letters(q, lines, w - .20, h - .06, f - .012, neon(col=(1, .82, .54), see=2.6, cast=4.) if c[0] is not YE else ink(), 24, sub, dy=dy)
    if feet: [q.cyl(.011, feet, (s * w * .32, 0, -h / 2 - feet + .01), HB.trim('z'), seg=14) for s in (-1, 1)]
    p.extend(q, R); p.area(R @ Vector((0, -.16, -h / 2 - .05)), R @ Vector((0, -1.6, -h / 2 - 1.5)), w * .9, 13 * w * T['wash'], c[0] if T['k'] != 'C' else (1, .66, .34), 170, .10)
    if plate: HB.PLATES[key] = [M @ R @ Vector((s * w * .44, f - .02, t * h * .40)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def head(p, at, to, power=16, size=.10, spread=80, shade=True):
    """a neutral spot for the real part"""
    a, t = Vector(at), Vector(to); q = (t - a).to_track_quat('Z', 'Y').to_euler()
    if shade: p.lathe([(0, -.10), (.034, -.10), (.037, -.095), (.037, .05), (.034, .055), (.030, .03), (0, .028)], a, plain(col=(.012, .012, .013), rough=.4), rot=q, seg=28); p.lathe([(.029, .031), (0, .0315)], a, glow(col=NEUTRAL, power=9), rot=q, seg=24)
    p.area(a + (t - a).normalized() * .07, t, size, power * T['spot'], NEUTRAL, spread)


def buttons(p, pts, cols, r=.034, rot=(0, 0, 0)):
    for q, c in zip(pts, cols): push_button(p, q, c if T['k'] != 'C' else {CY: (0, .55, .45), BL: (0, .55, .45)}.get(c, c), r, .55, rot)


def underglow(p, key, w, d, y=0.):
    if T['k'] == 'C': return
    c = SCHEME[key][0]; p.box((w - .10, d - .10, .010), (0, y, .040), neon(col=c, see=.9, cast=5.), 0)


def twice(p, M, key, w, h, at, lines, *a, **k):
    """a sign one reads from both sides: the name again on its back, in the machine's colour"""
    board(p, M, key, w, h, at, lines, *a, **k); c = SCHEME[key][0]; q = Part('b'); letters(q, lines, w - .10, h, -.072, plain(col=PB[c] if c is not YE else (.02, .02, .025), rough=.3), 24); p.extend(q, Matrix.Translation(at) @ Matrix.Rotation(math.pi, 4, 'Z'))


# ---------------------------------------------------------------- the machines
def racer(st, M):
    """a sit-down racer: the project's own part on the shelf in front of the player, a big screen above it, the project's own seat behind"""
    key, w = st['key'], 1.70; hw = w / 2; p = Part(key); c = SCHEME[key]
    pts = [(.55, .05, .02), (.55, 2.20, .08), (-.30, 2.20, .05)] + HB.quad((-.34, 2.06), (-.06, 1.96), (-.04, 1.36)) + HB.quad((-.05, 1.20), (-.10, .92), (-.52, .86), 10)[1:] + [(-.70, .82, .05), (-.70, .72, .03), (-.46, .22, .03), (-.46, .05, .02)]; flank(p, M, key, pts, hw, y0=-.70)
    iw = w - .02; shelf = {'A': powder(col=(.014, .014, .020), rough=.4), 'B': plain(col=(.05, .055, .065), rough=.25, coat=.5), 'C': plain(col=(.055, .026, .012), rough=.3, coat=.4)}[T['k']]
    p.box((iw, 1.16, .030), (0, -.10, .735), shelf, .006); p.box((iw - .10, 1.0, .006), (0, -.12, .753), rubber(grain=420), .002); p.box((iw, .05, .055), (0, -.690, .745), strong(key, 1) if T['k'] != 'A' else shelf, .016, seg=4)
    a = math.atan2(.22, .52); p.box((iw, .014, .56), (0, -.575, .475), body(key), .003, (-a + 0, 0, 0)); rectangle(M @ Matrix.Translation((0, -.585, .478)) @ Matrix.Rotation(-a, 4, 'X'), iw - .06, .50, printed(file='front-%s-%s.jpg' % (T['k'], key), own=own()), (0, .1, 1, .65))
    p.box((iw, .012, .62), (0, .10, 1.06), shelf, .003); p.box((iw - .06, .010, .50), (0, .088, 1.055), lit(col=PB[c[1]] if T['k'] == 'B' else PC[c[2]] if T['k'] == 'C' else c[1], see=.40, cast=.9, hw=.8, hh=.26), .002); p.box((iw, .012, 2.1), (0, .52, 1.10), body(key), .003); p.box((iw, .84, .020), (0, .13, 2.188), body(key), .004); p.box((iw, .94, .06), (0, .06, .10), ink(), .004)
    screen(p, M, 1.54, .80, (0, .015, 1.765), 'screen-cone.jpg' if key == 'steering' else 'screen-lap.jpg', (.055, 0, .945, .925), math.radians(-7), 1.55, key)
    n = 13; tube = light(c[0], 1.6, 6.); p.box((iw - .16, .030, .016), (0, .06, 1.345), glow(col=NEUTRAL, power=3), .004)
    for s in (-1, 1): head(p, (s * .60, -.42, 2.10), (s * .12, -.28, .95), 15, spread=60, shade=False)
    p.area((0, -.02, 1.32), (0, -.42, .80), 1.2, 7 * T['spot'], NEUTRAL, 150, .06)
    buttons(p, [(.66, -.50, .757), (.52, -.50, .757)], [RE, YE], .034); at = (-.60, -.47, .775); q = Part('d'); q.box((.36, .16, .04), (0, 0, -.01), shelf, .008); dots(q, '042', (0, 0, .014), (0, 0, 0), .0125, 24, 9); p.extend(q, Matrix.Translation(at) @ Matrix.Rotation(math.radians(18), 4, 'X'))
    if key == 'brakeSim': HB.controls(p, dict(key='brakeSim', w=w)); p.cyl(.17, .020, (.0, -.22, .752), HB.trim(), seg=64); p.cyl(.030, .09, (.0, -.22, .765), HB.trim('z'))
    (twice if T.get('hall') else board)(p, M, key, 1.62, .42, (0, -.12, 2.47), st['sign'], st['shape'], .05, st.get('sub')); p.place(M.translation, M.to_euler().z); HB.seat_rig(M, twin=True)
    if key == 'steering': put(key, (0, -.27, .757), st['scale'], math.pi, station=M)
    else: put(key, (0, -.22, .855), st['scale'], math.radians(-62), station=M)
    # the seat's half in the machine's colours
    q = Part('trim'); y0 = -2.34; side = [(-.44, .10), (-.44, .73)] + HB.quad((-.52, .73), (-.86, .71), (-1.12, .45), 12) + HB.quad((-1.20, .39), (-1.32, .325), (-1.52, .325), 8) + [(-2.35, .325), (-2.35, .10)]
    for s in (-1, 1): o = side if s < 0 else side[::-1]; face([(s * .7255, y, z) for y, z in o], [((y - y0) / 1.95, .02 + (z - .10) / 2.4) for y, z in o], printed(file='side-%s-%s.jpg' % (T['k'], key), own=own()), M); q.pipe([(s * .715, y, z + .004) for y, z in side[1:-1]], .008, edge(key), seg=8)
    if T['k'] != 'C': q.pipe([(-.68, y0 - .004, .075), (.68, y0 - .004, .075)], .010, neon(col=c[0], see=1.5, cast=9.), seg=8); [q.pipe([(s * .735, -.50, .075), (s * .735, y0, .075)], .010, neon(col=c[0], see=1.5, cast=9.), seg=8) for s in (-1, 1)]
    q.place(M.translation, M.to_euler().z)


def guitar(st, M):
    """a guitar on a small stage beside the picture of what to play; three pads for the feet"""
    key, w, zt = st['key'], 1.50, .24; hw = w / 2; p = Part(key); c = SCHEME[key]; tele = key == 'telecaster'
    p.box((w - .12, 1.16, .20), (0, -.08, .12), ink(), .01); p.plate(rounded([(-hw, -.72), (hw, -.72), (hw, .55), (-hw, .55)], .09, 10), .08, (0, 0, zt - .04), body(key), bevel=.004); p.plate(rounded([(-hw + .03, -.69), (hw - .03, -.69), (hw - .03, .52), (-hw + .03, .52)], .07, 10), .006, (0, 0, zt + .003), rubber(grain=420), bevel=.001)
    o = rounded([(-hw, -.72), (hw, -.72), (hw, .55), (-hw, .55)], .09, 10); p.pipe([(u, v, zt - .03) for u, v in o], .009, edge(key), closed=True, seg=8); p.pipe([(u * .97, v * .97, .055) for u, v in o], .010, light(c[0], 1.4, 8.), closed=True, seg=8)
    flank(p, M, key, [(.55, zt, .01), (.55, 2.20, .06), (-.16, 2.20, .06)] + HB.quad((-.18, 2.0), (.10, 1.7), (.06, 1.2)) + [(.0, zt, .01)], hw, y0=-.2)
    p.box((w - .02, .03, 1.96), (0, .50, 1.22), body(key), .004); p.box((w - .02, .70, .020), (0, .19, 2.188), body(key), .004)
    screen(p, M, .66, 1.18, (-.355, .32, 1.42), 'screen-gems.jpg' if tele else 'screen-strings.jpg', (.02, .0, .98, 1.0) if tele else (0, 0, 1, 1), math.radians(-3), 1.45, key)
    p.box((.62, .010, 1.76), (.375, .462, 1.24), lit(col=c[1] if T['k'] == 'A' else PB[c[1]] if T['k'] == 'B' else PC[c[2]], see=.34 if T['k'] != 'A' else .22, cast=.9, hw=.31, hh=.9), .003)
    HB.amp(p, -.355, .24, zt + .006, 0, w=.56, h=.50, d=.25); x, wide = .375, .10 if tele else .075; k = plain(col=(.012, .012, .013), rough=.4)
    p.pipe([(x - .15, -.06, zt + .016), (x, .16, zt + .030), (x + .15, -.06, zt + .016)], .010, k, bend=.05); p.pipe([(x, .16, zt + .030), (x, .29, zt + .86)], .010, k); p.pipe([(x - wide, -.02, zt + .15), (x - wide, .02, zt + .115), (x - wide, .17, zt + .13), (x + wide, .17, zt + .13), (x + wide, .02, zt + .115), (x + wide, -.02, zt + .15)], .009, rubber(), bend=.02)
    buttons(p, [(-.50 + i * .15, -.50, zt + .006) for i in range(3)], [RE, YE, GR], .046); [head(p, (u, -.95, 2.9), (x, .1, 1.0), 30, spread=50, shade=False) for u in (.12, .62)]
    board(p, M, key, 1.46, .40 if tele else .50, (0, .0, 2.46 if tele else 2.50), st['sign'], st['shape'], .04); p.place(M.translation, M.to_euler().z)
    put(key, (x, .095, zt + .125), st['scale'], station=M, rot=HB.upright_guitar(9))


def table(p, M, key, w, d, zf, zb, inset=.10):
    """a table machine: printed sides on a dark foot, a lit rim round the top. returns the frame of the top (origin in its middle)"""
    hw, hd = w / 2, d / 2; zm, a = (zf + zb) / 2, math.atan2(zb - zf, d); p.box((w - 2 * inset, d - 2 * inset, .12), (0, 0, .06), ink(), .01)
    side = [(-hd, .12), (-hd, zf), (hd, zb), (hd, .12)]; mat = printed(file='front-%s-%s.jpg' % (T['k'], key), own=own())
    for s in (-1, 1): p.plate(side, .02, (s * (hw - .01), 0, 0), strong(key), plane='yz', bevel=.003); o = side if s < 0 else side[::-1]; face([(s * (hw + .0015), y, z) for y, z in o], [(.5 + y / 1.8, z / 1.1 * .92) for y, z in o], mat, M)
    p.box((w, .02, zf - .12), (0, -hd + .01, (zf + .12) / 2), strong(key), .003); rectangle(M @ Matrix.Translation((0, -hd - .0015, (zf + .12) / 2)), w - .01, zf - .13, mat, (.5 - w / 3.6, .10, .5 + w / 3.6, .92)); p.box((w, .02, zb - .12), (0, hd - .01, (zb + .12) / 2), strong(key), .003)
    R = Matrix.Translation((0, 0, zm)) @ Matrix.Rotation(a, 4, 'X'); q = Part('top'); q.plate(rounded([(-hw - .02, -hd - .02), (hw + .02, -hd - .02), (hw + .02, hd + .02), (-hw - .02, hd + .02)], .07, 10), .045, (0, 0, .0), body(key) if T['k'] != 'C' else plain(col=CREAM, rough=.3, coat=.4), bevel=.008, holes=[rounded([(-hw + .06, -hd + .06), (hw - .06, -hd + .06), (hw - .06, hd - .06), (-hw + .06, hd - .06)], .05, 8)])
    q.pipe([(u, v, .0) for u, v in rounded([(-hw - .026, -hd - .026), (hw + .026, -hd - .026), (hw + .026, hd + .026), (-hw - .026, hd + .026)], .075, 10)], .011, light(SCHEME[key][0], 1.5, 7.), closed=True, seg=10); p.extend(q, R)
    if T['k'] != 'C': p.pipe([(u, v, .10) for u, v in rounded([(-hw + .06, -hd + .06), (hw - .06, -hd + .06), (hw - .06, hd - .06), (-hw + .06, hd - .06)], .05, 6)], .010, neon(col=SCHEME[key][1], see=1.4, cast=8.), closed=True, seg=8)
    return R


def track(st, M):
    """a winding black line on a white table; the car runs on it under a clear guard"""
    key, w, d = 'lineFollower', 1.95, 1.20; p = Part(key); R = table(p, M, key, w, d, .80, .99); hw, hd = w / 2, d / 2; q = Part('t'); iw, il = w - .12, d - .12
    q.box((iw, il, .012), (0, 0, -.004), plain(col=(.7, .7, .7), rough=.4), .001); f = face([(-iw / 2, -il / 2, .003), (iw / 2, -il / 2, .003), (iw / 2, il / 2, .003), (-iw / 2, il / 2, .003)], [(0, 1), (0, 0), (1, 0), (1, 1)][:4], printed(file='track.jpg', own=.10, rough=.25), M @ R)
    g, tr = glass(more=.02), HB.trim('z')
    for s in (-1, 1): q.box((iw + .05, .006, .17), (0, s * (hd - .045), .105), g, 0); q.box((.006, il + .05, .17), (s * (hw - .045), 0, .105), g, 0); [q.box((.018, .018, .19), (s * (hw - .045), t * (hd - .045), .110), tr, .004) for t in (-1, 1)]
    q.pipe([(u, v, .20) for u, v in rounded([(-hw + .045, -hd + .045), (hw - .045, -hd + .045), (hw - .045, hd - .045), (-hw + .045, hd - .045)], .03, 5)], .007, tr, closed=True, seg=8); p.extend(q, R)
    # the car sits on the line: table x = v of the print, table y = u of the print
    P = L2.line_points(); i = 210; at = lambda k: ((P[k % len(P)][1] - .5) * iw * -1 * -1, (P[k % len(P)][0] - .5) * il * -1); (x, y), (x2, y2) = at(i), at(i + 6); th = math.atan2(y2 - y, x2 - x); T['car'] = (x, y)
    put(key, (0, 0, .004), st['scale'], 0, station=M @ R @ Matrix.Translation((x, y, 0)) @ Matrix.Rotation(th + math.pi / 2, 4, 'Z'))
    for s in (-1, 1): p.box((.05, .07, 1.20), (s * (hw - .03), hd + .02, 1.50), body(key), .008); p.pipe([(s * (hw - .03), hd - .018, .98), (s * (hw - .03), hd - .018, 2.06)], .007, light(SCHEME[key][1], 1.4, 5.), seg=8)
    board(p, M, key, 2.0, .36, (0, hd + .0, 2.20), st['sign'], st['shape'], .05); [head(p, (x, .46, 1.98), (x * .7, -.05, .9), 20, spread=88) for x in (-.55, .55)]
    buttons(p, [(-.12, -hd - .002, .60), (.12, -hd - .002, .60)], [RE, GR], .046, (math.pi / 2, 0, 0)); p.place(M.translation, M.to_euler().z)


def layup(st, M):
    """the seat mould lies open in the table, the cloth comes off a roll at the back, the clock runs"""
    key, w, d = 'carbonSeat', 1.75, 1.22; p = Part(key); R = table(p, M, key, w, d, .80, .88); hw, hd = w / 2, d / 2; q = Part('t'); top = steel(col=(.50, .505, .51), rough=.30); cx, cy = -.10, -.10
    q.plate([(-hw + .06, -hd + .06), (hw - .06, -hd + .06), (hw - .06, hd - .06), (-hw + .06, hd - .06)], .012, (0, 0, -.004), top, holes=[rounded([(cx - .37, cy - .40), (cx + .37, cy - .40), (cx + .37, cy + .40), (cx - .37, cy + .40)], .10, 10)], bevel=.001)
    q.pipe([(u, v, .004) for u, v in rounded([(cx - .37, cy - .40), (cx + .37, cy - .40), (cx + .37, cy + .40), (cx - .37, cy + .40)], .10, 10)], .009, rubber(), closed=True, seg=8)
    pot = Vector((hw - .26, -.30, .004)); q.lathe([(.070, 0), (.078, .003), (.084, .135), (.089, .140), (.080, .140), (.072, .014), (0, .014)], pot, plain(col=(.72, .72, .70), rough=.35), seg=56); q.cyl(.0745, .085, pot, plain(col=(.62, .28, .025), rough=.06, coat=1), seg=56)
    b = Part('brush'); b.box((.200, .034, .020), (.105, 0, 0), plain(col=(.62, .04, .02), rough=.3, coat=.6), .009, seg=4); b.box((.040, .075, .022), (-.015, 0, 0), HB.trim(), .004); b.box((.070, .070, .016), (-.066, 0, 0), plain(col=(.05, .035, .02), rough=.9), .006); q.extend(b, Matrix.Translation((hw - .46, -.455, .024)) @ Matrix.Rotation(.28, 4, 'Z')); p.extend(q, R)
    # roll of carbon cloth on two brackets, its end lies on the table
    rz, ry = 1.16, hd - .02; cl = weave(); p.cyl(.085, 1.10, (cx - .55, ry, rz), cl, 'x', .002, 56); p.cyl(.030, 1.24, (cx - .62, ry, rz), HB.trim(), 'x', .002, 32)
    for s in (-1, 1): p.box((.016, .10, .34), (cx + s * .60, ry + .01, rz - .11), HB.trim('z'), .004)
    sheet = [(-.084, .0), (-.086, -.10), (-.10, -.19), (-.16, -.232), (-.26, -.243), (-.36, -.250), (-.44, -.254)]; p.plate([(ry + u, rz + v) for u, v in sheet] + [(ry + u - .003, rz + v - .004) for u, v in reversed(sheet)], 1.06, (cx, 0, 0), cl, bevel=0, plane='yz')
    # clock and sign on a frame
    for s in (-1, 1): p.box((.06, .07, 1.36), (s * (hw - .035), hd + .06, 1.50), body(key), .008)
    p.box((1.02, .10, .37), (0, hd + .06, 1.555), plain(col=(.006, .006, .007), rough=.25, coat=.5), .012); sign(p, '0:42', .245, (0, hd + .002, 1.555), neon(col=RE, see=2.2, cast=6.), pen=17, thick=.004); p.pipe([(u, hd + .004, 1.555 + v) for u, v in rect(-.49, -.165, .49, .165, .02)], .006, edge(key), closed=True, seg=8)
    board(p, M, key, 1.86, .40, (0, hd + .04, 2.06), st['sign'], st['shape'], .05, lift=-.02); head(p, (.0, -1.2, 2.9), (cx, cy, .8), 34, spread=40, shade=False)
    buttons(p, [(.0, -hd - .002, .60)], [RE], .050, (math.pi / 2, 0, 0)); p.place(M.translation, M.to_euler().z)
    # the shell on its back in the table: the pale mould below, the black cloth laid as far as the work has come
    tray = plain(col=(.50, .53, .50), rough=.55); t = Part('tray'); u0, v0, zb_ = .385, .415, .36; [t.box((.016, 2 * v0, .82 - zb_), (cx + s * u0, cy, (.82 + zb_) / 2), tray, .002) for s in (-1, 1)]; [t.box((2 * u0, .016, .82 - zb_), (cx, cy + s * v0, (.82 + zb_) / 2), tray, .002) for s in (-1, 1)]; t.box((2 * u0, 2 * v0, .016), (cx, cy, zb_), tray, .002); t.place(M.translation, M.to_euler().z)
    s = st['scale']; o = put(key, (cx, cy, .43), s, station=M, rot=(math.radians(-62), 0, 0)); me = o.data.copy(); bm = bmesh.new(); bm.from_mesh(me); W_ = M.inverted() @ o.matrix_world; inv = W_.inverted(); co, no = Vector((cx + .06, cy - .02, .8)), Vector((1, .42, .10)).normalized(); lco = inv @ co; lno = (W_.to_3x3().transposed() @ no).normalized()
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=lco, plane_no=lno); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(weave(pitch=.012)); me.materials.append(plain(col=(.56, .62, .52), rough=.5))
    for f in me.polygons: f.material_index = 1 if (f.center - lco).dot(lno) > 0 else 0
    o.data = me


def booth(st, M):
    """TIG MASTER: the welding bench of the first hall, kept, in new colours"""
    key = 'weld'; HB.layout.SIGN[key] = key; b = dict(st, form='booth', scale=1.); p, z = HB.machine(b, ['']); HB.controls(p, b); HB.weld_bench(p, b, z); hw = st['w'] / 2; side = rounded(HB.outline('booth', st['w']), 0)
    for s in (-1, 1):
        for part in ([q for q in side if q[1] <= 1.30],): o = part + [(-.03, 1.30), (.55, 1.30)]; ys = sorted(o, key=lambda q: math.atan2(q[1] - .7, q[0] - .0)); ys = ys[::-1] if s < 0 else ys; face([(s * (hw + .0105), y, zz) for y, zz in ys], [((y + .6) / 1.2, zz / 2.4 + .08) for y, zz in ys], printed(file='side-%s-%s.jpg' % (T['k'], key), own=own()), M)
    R = Matrix.Translation((0, -.487 + .003, .52)) @ Matrix.Rotation(math.atan2(.17, .87), 4, 'X'); rectangle(M @ R @ Matrix.Translation((0, -.022, 0)), st['w'] - .06, .84, printed(file='front-%s-%s.jpg' % (T['k'], key), own=own()))
    q = Part('s'); screen(q, M, .62, .40, (.43, .24, z + .48), HB.SHOTS['weld'], (.0, .05, .95, .98), math.radians(-4), 1.5); q.place(M.translation, M.to_euler().z)
    p.box((st['w'] - .02, .012, .30), (0, -.40, 2.19), strong(key, 1), .003); board(p, M, key, 1.52, .62, (0, -.30, 2.62), st['sign'], st['shape'], .05); [head(p, (x, -1.5, 3.1), (x * .4, .1, 1.35), 24, spread=46, shade=False) for x in (-.4, .4)]; p.place(M.translation, M.to_euler().z)


def tower(st, M):
    """STRETCH GOAL: the tensile tester as a strength machine; lamps climb with the load"""
    key, w = 'materialTest', st['w']; HB.layout.SIGN[key] = key; b = dict(st, form='tall'); p, z = HB.machine(b, ['']); hw = w / 2; o = rounded(HB.outline('tall', w), 0); c = SCHEME[key]
    for s in (-1, 1): q = [(y, zz) for y, zz in o if y > .43 or zz < .6]; p.pipe([(s * (hw + .012), y, zz) for y, zz in o], .009, edge(key), closed=True, seg=8)
    rectangle(M @ Matrix.Translation((0, -.4225, .29)), w - .12, .34, printed(file='front-%s-%s.jpg' % (T['k'], key), own=own()), (.2, .28, .8, .82)); rectangle(M @ Matrix.Translation((0, -.40, 2.19)), w - .06, .28, lit(col=(c[1] if T['k'] == 'A' else PB[c[1]] if T['k'] == 'B' else PC[c[1]]), see=.6, cast=2., hw=.47, hh=.14))
    p.box((w * .72, .30, .16), (0, .02, 2.43), strong(key), .01); board(p, M, key, 1.12, .82, (0, .0, 2.92), st['sign'], st['shape'], .05, lift=-.05); [head(p, (x, -1.5, 3.0), (0, .1, 1.2), 34, spread=42, shade=False) for x in (-.4, .4)]
    p.place(M.translation, M.to_euler().z); put(key, (.06, .16, z), st['scale'], 0, station=M)


def scan(st, M):
    """an open booth: the scanner on a pedestal, its beam sweeps the hall, and the screen shows the hall as points"""
    key, w = 'scanner', 1.95; hw = w / 2; p = Part(key); c = SCHEME[key]; o = rounded([(-hw, -.80), (hw, -.80), (hw, .62), (-hw, .62)], .12, 10)
    p.plate(rounded([(-hw + .06, -.74), (hw - .06, -.74), (hw - .06, .60), (-hw + .06, .60)], .10, 8), .06, (0, 0, .03), ink()); p.plate(o, .08, (0, 0, .10), body(key), bevel=.004); p.plate(rounded([(-hw + .03, -.77), (hw - .03, -.77), (hw - .03, .59), (-hw + .03, .59)], .10, 8), .006, (0, 0, .143), rubber(grain=420)); p.pipe([(u, v, .10) for u, v in o], .010, light(c[0], 1.5, 8.), closed=True, seg=8)
    flank(p, M, key, [(.62, .14, .01), (.62, 2.30, .08), (.16, 2.30, .08), (.10, 1.3, .3), (.02, .14, .01)], hw, y0=-.2); p.box((w - .02, .03, 2.14), (0, .58, 1.22), body(key), .004); rectangle(M @ Matrix.Translation((0, .5635, .53)), w - .06, .70, printed(file='front-%s-%s.jpg' % (T['k'], key), own=own()), (0, .12, 1, .72))
    scr = os.environ.get('HALL_SCAN2', os.path.join(ART, 'screen-scan.png')); screen(p, M, 1.80, 1.02, (0, .50, 1.53), scr if os.path.exists(scr) else HB.SHOTS['scan'], (0, 0, 1, 1), 0, 1.7, key, 1.)
    x, y, zt = -.42, -.36, .86; p.lathe([(0, 0), (.26, 0), (.27, .01), (.27, .035), (.20, .06), (.13, .10), (.12, .18), (.12, .56), (.15, .64), (.34, .69), (.36, .70), (.36, .725), (0, .725)], (x, y, .145), strong(key, 0), seg=72); p.pipe([(x + .362 * math.cos(i * math.pi / 32), y + .362 * math.sin(i * math.pi / 32), .858) for i in range(64)], .007, edge(key), closed=True, seg=8)
    e = Vector((x, y - .10, zt + .335 * st['scale']))      # the beam: one bright line and the ones before it, fading, in a flat fan towards the hall
    for i in range(26):
        a = math.radians(-128 + i * 4.2); d = Vector((math.cos(a), math.sin(a), -.10)); fan(M, e, e + d * (2.1 if i < 25 else 2.6), c[0], .9 if i == 25 else .05 + .30 * (i / 25) ** 2, .0045 if i == 25 else .0028)
    q = Part('c'); q.box((.34, .16, .05), (0, 0, 0), ink(), .01); push_button(q, (.09, 0, .025), RE, .034, .5); dots(q, '000', (-.06, 0, .030), (0, 0, 0), .0085, 20, 7); p.extend(q, Matrix.Translation((.62, -.62, .98)) @ Matrix.Rotation(math.radians(24), 4, 'X')); p.box((.07, .07, .82), (.62, -.60, .55), body(key), .01)
    [head(p, (u, -.75, 2.45), (x, y, 1.2), 24, spread=58) for u in (-.75, .05)]; [p.pipe([(u, -.75, 2.45), (u, .30, 2.33)], .008, ink(), seg=8) for u in (-.75, .05)]
    board(p, M, key, 1.72, .72, (0, .30, 2.68), st['sign'], st['shape'], .04, lift=.02); p.place(M.translation, M.to_euler().z); put(key, (x, y, zt + .012), st['scale'], 0, station=M)


def fan(M, a, b, col, power, r):
    """light that thins out along its way"""
    k = 'fan%s%.3f' % (col, power)
    if k not in MATS:
        m = bpy.data.materials.new(k[:50]); n, bs, out = principled(m); u = n.new('ShaderNodeSeparateXYZ', Vector=n.new('ShaderNodeUVMap').outputs[0]).outputs[0]; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = max(power, .6) * 2.2; t = n.new('ShaderNodeBsdfTransparent'); x = n.new('ShaderNodeMixShader')
        n.set(x.inputs[0], n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1, u), 1.2), min(1, power * 1.1))); n.set(x.inputs[1], t); n.set(x.inputs[2], e); n.t.links.new(x.outputs[0], out.inputs[0]); MATS[k] = m
    d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1))).normalized() * r; z = Vector((0, 0, r))
    for v in (s, z): face([a - v, b - v, b + v, a + v], [(0, 0), (1, 0), (1, 1), (0, 1)], MATS[k], M).visible_shadow = False


def vine(st, M):
    """the robot at the left end of a long table, its body grows along a ruler to the finish"""
    key, w, d = 'vineRobot', 2.55, .78; p = Part(key); R = table(p, M, key, w, d, .74, .80); hw, hd = w / 2, d / 2; c = SCHEME[key]; q = Part('t'); q.box((w - .12, d - .12, .010), (0, 0, -.004), plain(col=(.80, .80, .78) if T['k'] != 'A' else (.012, .012, .018), rough=.35), .001)
    x0, x1 = -.50, 1.13; n = 16; dark = T['k'] == 'A'
    for i in range(n + 1): u = x0 + (x1 - x0) * i / n; big = i % 4 == 0; q.box((.012 if big else .006, .20 if big else .10, .003), (u, -.22 if not big else -.18, .004), neon(col=c[1], see=1.1, cast=2.) if dark else plain(col=(.02, .02, .02), rough=.6), .001)
    q.box((.10, d - .14, .004), (x1 - .03, 0, .003), light(c[2], 1., 3.) if T['k'] != 'C' else plain(col=PC[RE], rough=.4), .001); p.extend(q, R)
    zt = .775; p.box((w - .04, .02, .56), (0, hd - .02, zt + .30), body(key), .003); rectangle(M @ Matrix.Translation((.30, hd - .032, zt + .31)), w - .70, .44, lit(col=c[0] if T['k'] == 'A' else PB[c[0]] if T['k'] == 'B' else PC[c[1]], see=.30, cast=.8, hw=1., hh=.25))
    p.box((w - .05, .006, .24), (0, -hd + .045, zt + .15), glass(more=.02), 0); p.pipe([(-hw + .03, -hd + .045, zt + .275), (hw - .03, -hd + .045, zt + .275)], .007, HB.trim(), seg=8)
    for s in (-1, 1): p.box((.05, .05, 1.72), (s * (hw - .03), hd - .01, 1.62), body(key), .008); p.pipe([(s * (hw - .03), hd - .042, .85), (s * (hw - .03), hd - .042, 2.42)], .007, light(c[1], 1.4, 5.), seg=8)
    board(p, M, key, 2.44, .42, (0, hd - .05, 2.68), st['sign'], st['shape'], .04); [head(p, (x, -.95, 2.75), (x * .8, 0, .9), 24, spread=56, shade=False) for x in (-.9, 0, .9)]; buttons(p, [(0, -hd - .002, .56)], [GR], .046, (math.pi / 2, 0, 0)); p.place(M.translation, M.to_euler().z)
    s = st['scale']; put(key, (-hw + .36, 0, zt + .012), s, math.pi, station=M); v = Part('v'); HB.vine_body(v, 0, 0, -1.12, .215 * s, .072 * s); v.place(M @ Vector((-hw + .52, 0, zt + .012)), math.pi / 2 + M.to_euler().z)


def pool(st, M):
    """a real table under its own lamp; eight ball or nine ball is chosen on two lit fields"""
    key = 'pool'; c = SCHEME[key]; cl = HB.cloth; HB.cloth = lambda **k: (baize if T['k'] == 'B' else cl)(col={'A': (.004, .055, .20), 'B': (.002, .060, .330), 'C': (.010, .13, .045)}[T['k']]); keep = HB.blk; HB.blk = lambda: {'A': powder(col=(.006, .006, .010), rough=.3), 'B': plain(col=(.80, .81, .83), rough=.16, coat=.8), 'C': plain(col=PC[RE], rough=.24, coat=.6)}[T['k']]
    if T['k'] == 'C': HB.oak = lambda along='x': timber(a=(.10, .030, .010), c=(.26, .095, .030), rough=.28, along=along)
    t = Part('table'); z = HB.pool_table(t); HB.cloth = cl; dd = .0286 * 2 * 1.004; cols = [(.86, .42, .01), (.008, .055, .42), (.62, .012, .012), (.10, .012, .16), (.90, .15, .008), (.008, .19, .06), (.24, .018, .012), (.010, .010, .010)]; order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15]; k = 0
    for r in range(5):
        for j in range(r + 1):
            num = order[k]; k += 1; x, y = .46 + r * dd * .866, (j - r / 2) * dd; col = cols[(num - 1) % 8]; HB.ball(t, x, y, z, col if num < 9 else (.80, .78, .70))
            if num > 8: rr = .0288; t.lathe([(rr * math.cos(a), rr * math.sin(a)) for a in [math.radians(-32 + 64 * i / 10) for i in range(11)]], (x, y, z + .0286), plain(col=col, rough=.05, coat=1.), rot=(.4 + num, .3 * num, 0), seg=36)
    HB.ball(t, -.33, 0, z, (.80, .78, .70)); u = [(-1.145, -.66), (1.145, -.66), (1.145, .66), (-1.145, .66)]
    if T['k'] != 'C': t.pipe([(a, b, .615) for a, b in rounded(u, .078, 10)], .009, neon(col=c[0] if T['k'] == 'A' else (.1, .62, 1), see=1.5, cast=8.), closed=True, seg=10)
    t.place(M.translation, M.to_euler().z); put('pool', (-.655, 0, z), st['scale'], math.pi, station=M)
    p = Part('lamp'); zz, W, D = 2.10, 2.10, .46; p.box((W, D, .02), (0, 0, zz + .20), HB.blk(), .005); p.box((W - .06, D - .06, .008), (0, 0, zz - .17), glow(col=NEUTRAL, power=5.), .003); p.area((0, 0, zz - .19), (0, 0, 0), W - .1, 60 * T['spot'], NEUTRAL, 128, D - .08)
    for s in (-1, 1): p.box((.012, D, .38), (s * W / 2, 0, zz + .01), HB.blk(), .003); p.box((W, .012, .38), (0, s * D / 2, zz + .01), HB.blk(), .003); p.cyl(.006, L2.ROOM['height'] - zz - .2, (s * W * .40, 0, zz + .2), HB.trim('z'), seg=10)
    board(p, M, key, 1.16, .36, (0, -D / 2 - .05, zz + .01), ('POOL SNIPER',), 'box', 0, thick=.06); board(p, M, key, .46, .36, (-.82, -D / 2 - .05, zz + .01), ('8-BALL',), 'box', 0, c=(YE, RE, CY), plate=False, thick=.06); board(p, M, key, .46, .36, (.82, -D / 2 - .05, zz + .01), ('9-BALL',), 'box', 0, c=(RE, YE, CY), plate=False, thick=.06); p.place(M.translation, M.to_euler().z); HB.blk = keep


def case(st, M):
    """a project to look at: a bright glass case with a coloured back, its name on a lit plate"""
    key, w, d = st['key'], .98, .80; hw, hd = w / 2, d / 2; p = Part('case'); zb, zt = .80, 1.92; c = SCHEME[key]
    p.box((w - .08, d - .08, .08), (0, 0, .04), ink(), .006); p.box((w, d, zb - .08), (0, 0, (zb + .08) / 2), strong(key) if T['k'] != 'B' else body(key), .010); rectangle(M @ Matrix.Translation((0, -hd - .0015, .42)), w - .03, .60, printed(file='front-%s-prize.jpg' % T['k'], own=own()), (.18, .0, .82, .9)); p.box((w, d, .12), (0, 0, zt + .06), strong(key, 1), .010)
    back = c[0] if T['k'] == 'A' else PB[c[0]] if T['k'] == 'B' else PC[c[1]]; p.box((w - .04, .012, zt - zb - .01), (0, hd - .016, (zb + zt) / 2), lit(col=back, see=.42, cast=.9, hw=hw, hh=.55), .002); p.box((w - .04, d - .04, .010), (0, 0, zb + .004), plain(col=(.55, .55, .55), rough=.5), .002)
    for z in (zb, zt): p.pipe([(u, v, z) for u, v in rect(-hw - .004, -hd - .004, hw + .004, hd + .004, .012)], .008, edge(key), closed=True, seg=8)
    for sx in (-1, 1): [p.box((.016, .016, zt - zb), (sx * (hw - .010), sy * (hd - .010), (zb + zt) / 2), HB.trim('z'), .003) for sy in (-1, 1)]; p.box((.005, d - .04, zt - zb - .01), (sx * (hw - .008), 0, (zb + zt) / 2), glass(), 0)
    p.box((w - .04, .005, zt - zb - .01), (0, -hd + .008, (zb + zt) / 2), glass(), 0)
    for x in (-.30, .30): p.lathe([(.026, 0), (0, .0002)], (x, -.18, zt - .012), glow(col=NEUTRAL, power=8), rot=(math.pi, 0, 0), seg=24); p.area((x, -.18, zt - .02), (x * .3, .02, zb + .2), .07, 15 * T['spot'], NEUTRAL, 110)
    board(p, M, key, .90, .23, (0, -hd - .04, zt + .11), st['sign'], 'box', .06, thick=.05); up = {'ansysCfd': .32, 'javelin': .40, 'aura': .10, 'ftc': .06, 'formlabs': .16}[key]; p.cyl(.008, up, (0, .02, zb + .01), HB.trim('z'), seg=16); p.cyl(.11, .010, (0, .02, zb + .01), HB.trim(), seg=48); p.cyl(.05, .008, (0, .02, zb + up), HB.trim(), seg=32); p.place(M.translation, M.to_euler().z)
    put(key, (0, .02, zb + .010 + up), st['scale'], {'aura': -.5, 'javelin': math.radians(16), 'ftc': math.radians(-60), 'ansysCfd': .10, 'formlabs': -.35}[key], station=M)


MAKE = dict(racer=racer, guitar=guitar, track=track, layup=layup, booth=booth, tall=tower, scan=scan, vine=vine, pool=pool, case=case)


def resume(at):
    """the way to the resume: a small desk with the paper under a lamp"""
    M = Matrix.Translation((*at, 0)) @ Matrix.Rotation(math.radians(-10), 4, 'Z'); theme('aura'); p = Part('desk'); w, d, z = .62, .42, 1.0; p.box((w - .08, d - .08, .08), (0, 0, .04), ink(), .006); p.box((w, d, z - .08), (0, 0, (z + .08) / 2), strong('aura', 1) if T['k'] != 'A' else body('aura'), .012); p.box((w + .04, d + .04, .03), (0, 0, z + .015), HB.trim(), .008)
    zz = z + .030; tray = Matrix.Translation((0, 0, zz)) @ Matrix.Rotation(math.radians(5), 4, 'Z'); q = Part('t'); q.box((.250, .315, .006), (0, 0, .003), HB.drk(), .003); q.box((.216, .279, .0040), (0, 0, .0084), plain(col=(.80, .80, .78), rough=.65), 0)
    for i in range(24): q.box((.165 if i % 6 else .070, .0024, .0003), (0 if i % 6 else -.047, .118 - i * .0100, .0106), plain(col=(.14, .14, .14), rough=.7), 0)
    p.extend(q, tray); board(p, M, 'aura', .56, .17, (0, -d / 2 - .03, .80), ('RESUME',), 'box', 0, c=(YE, CY, RE), plate=False, thick=.05); HB.PLATES['resume'] = [M @ Vector((s * .25, -d / 2 - .06, .80 + t * .07)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; p.area((0, -.1, 1.9), (0, 0, 1), .10, 9 * T['spot'], NEUTRAL, 50); p.place(M.translation, M.to_euler().z)


# ---------------------------------------------------------------- the hall
def big_sign(view):
    x, y, z = L2.ROOM['sign']; p = Part('big'); H = L2.ROOM['height']; tall = view == 'phone'; k = T['k']
    if tall: x, y, z, turn = T['phone_sign']; W, h, lines = 2.75, 1.18, ('PROJECT', 'ARCADE')
    else: turn, W, h, lines = 0, 5.3, .74, ('PROJECT ARCADE',)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z'); n = len(lines); lh = h * (.88 if n > 1 else 1) / n; put_ = lambda mat, pen, yy, size=.78, wide=W - .42: [sign(p, t, lh * size, (0, yy, ((n - 1) / 2 - i) * lh), mat, pen=pen, width=wide, thick=.012) for i, t in enumerate(lines)]
    if k == 'A':
        o = rounded([(-W / 2, -h / 2), (W / 2, -h / 2), (W / 2 + h * .30, h / 2), (-W / 2 - h * .30, h / 2)] if not tall else [(-W / 2, -h / 2), (W / 2, -h / 2), (W / 2, h / 2), (-W / 2, h / 2)], .06, 8); p.plate(o, .05, (0, .04, 0), powder(col=(.004, .004, .008), rough=.30), plane='xz', bevel=.004)
        put_(neon(col=RE, see=2.6, cast=16.), 14, -.035); [p.pipe([(u, -.02, v) for u, v in grow(o, -d)], .013, neon(col=c, see=1.7, cast=14.), closed=True, seg=12) for d, c in ((.045, CY), (.095, YE))]
    elif k == 'B':
        p.pipe([(u, .05, v) for u, v in (arc(W / 2 - h / 2, 0, h / 2, -90, 90) + arc(-W / 2 + h / 2, 0, h / 2, 90, 270))], .030, neon(col=(0, .55, 1), see=1.8, cast=18.), closed=True, seg=12); p.pipe([(u * 1.03, .08, v * 1.22) for u, v in (arc(W / 2 - h / 2, 0, h / 2, -90, 90) + arc(-W / 2 + h / 2, 0, h / 2, 90, 270))], .018, neon(col=OR, see=1.8, cast=14.), closed=True, seg=12)
        put_(neon(col=(1, .96, .90), see=3.6, cast=16.), 25, -.02, .80); p.box((W * .96, .012, .05), (0, .055, 0), HB.trim(), .004)
    else:
        a = W / 2; o = rounded([(-a, -h / 2), (a, -h / 2), (a, h / 2), (a * .30, h / 2), (0, h * .78), (-a * .30, h / 2), (-a, h / 2)], .06, 8); p.plate(grow(o, .10), .10, (0, .06, 0), plain(col=PC[YE], rough=.3, coat=.4), plane='xz', bevel=.006); p.plate(o, .02, (0, .0, 0), lit(col=PC[RE], see=.62, cast=2., hw=a, hh=h / 2), plane='xz', bevel=.002)
        bulbs(p, even(grow(o, .050), .115), .008, .024); put_(neon(col=(1, .82, .54), see=3.0, cast=6.), 25, -.022, .72)
    [p.cyl(.008, H - z - h / 2, (s * W * .36, .05, h / 2), HB.trim('z'), seg=10) for s in (-1, 1)]; p.area((0, -.2, -h / 2 - .06), (0, -2.4, -3), W, 60 * T['wash'], {'A': RE, 'B': (.7, .88, 1), 'C': (1, .62, .30)}[k], 170, .15); p.place((x, y, z), math.radians(turn))


def hall_a(over):
    """the eighties: dark hall, patterned carpet, neon tubes under the ceiling and on the walls"""
    (x0, x1), (y0, y1), H = L2.ROOM['x'], L2.ROOM['y'], L2.ROOM['height']; W, Y, ym = x1 - x0, y1 - y0, (y0 + y1) / 2; r = Part('room'); wall = powder(col=(.010, .011, .030), rough=.55)
    r.box((W + .3, Y + .3, .1), (0, ym, -.05), carpet(), 0); r.box((W, .1, H), (0, y1 + .05, H / 2), wall, 0); r.box((W, .1, H), (0, y0 - .05, H / 2), wall, 0); [r.box((.1, Y, H), (s * (x1 + .05), ym, H / 2), wall, 0) for s in (-1, 1)]
    if over: r.place(); return
    r.box((W, Y, .1), (0, ym, H + .05), powder(col=(.006, .006, .010), rough=.35), 0); tube = lambda pts, c, see=1.5, cast=14., rr=.014: r.pipe(pts, rr, neon(col=c, see=see, cast=cast), bend=.05, seg=10)
    for i in range(7):      # big arrows of light on the ceiling, they lead into the hall
        y = -3.4 + i * 2.3; c = (CY, RE, YE)[i % 3]; tube([(-4.7, y - 1.1, H - .06), (-1.2, y + .55, H - .06), (0, y + 1.1, H - .06), (1.2, y + .55, H - .06), (4.7, y - 1.1, H - .06)], c)
        r.area((-2.4, y, H - .10), (-2.4, y, 0), 3.6, 34 * T['wash'], c, 175, .1); r.area((2.4, y, H - .10), (2.4, y, 0), 3.6, 34 * T['wash'], c, 175, .1)
    for s in (-1, 1):       # walls: three lines that jump like a heartbeat
        for j, c in enumerate((CY, RE, YE)):
            pts = []; y = y0 + .3
            while y < y1 - 2.2: pts += [(s * (x1 - .05), y, 3.05 + j * .13), (s * (x1 - .05), y + 1.3, 3.05 + j * .13), (s * (x1 - .05), y + 1.6, 2.45 + j * .13), (s * (x1 - .05), y + 1.9, 3.60 + j * .10), (s * (x1 - .05), y + 2.2, 3.05 + j * .13)]; y += 2.6
            tube(pts, c, 1.3, 9., .011)
        r.area((s * (x1 - .3), ym, 3.3), (s * x1, ym, 2.0), Y, 60 * T['wash'], CY if s < 0 else RE, 170, .1)
    for j, c in enumerate((RE, YE, CY)): tube([(x0 + .3, y1 - .05, 2.9 + j * .16), (-1.6, y1 - .05, 2.9 + j * .16), (0, y1 - .05, 3.55 + j * .16 - .1 * j), (1.6, y1 - .05, 2.9 + j * .16), (x1 - .3, y1 - .05, 2.9 + j * .16)], c, 1.4, 12.)
    r.area((0, y1 - .5, 3.4), (0, y1, 2), 8, 50 * T['wash'], BL, 170, .2); r.place()


def hall_b(over):
    """the game center of today: pale poured floor that mirrors, white and coloured machines, lines of light, a ceiling washed with colour"""
    (x0, x1), (y0, y1), H = L2.ROOM['x'], L2.ROOM['y'], L2.ROOM['height']; W, Y, ym = x1 - x0, y1 - y0, (y0 + y1) / 2; r = Part('room'); wall = plain(col=(.46, .48, .52), rough=.5)
    r.box((W + .3, Y + .3, .1), (0, ym, -.05), poured(), 0); r.box((W, .1, H), (0, y1 + .05, H / 2), wall, 0); r.box((W, .1, H), (0, y0 - .05, H / 2), wall, 0); [r.box((.1, Y, H), (s * (x1 + .05), ym, H / 2), wall, 0) for s in (-1, 1)]
    for c, x in ((BL, -.16), (CY, 0), (OR, .16)): r.pipe([(x * 1., y0, .0012), (x * 1., -1.6, .0012)], .001, ink(), seg=4); [r.box((.10, 5.4, .0016), (x, -5.4, .0010), plain(col=PB[c], rough=.14, coat=.6), 0)]
    if over: r.place(); return
    r.box((W, Y, .1), (0, ym, H + .05), plain(col=(.50, .52, .56), rough=.6), 0)
    for i in range(5):      # hexagons of light with a glow behind them
        for s in (-1, 1): cx, cy = s * 2.55, -3.6 + i * 3.3; c = (CY, OR, YE, RE, GR)[(i + (s > 0) * 2) % 5]; pts = [(cx + 1.55 * math.cos(math.radians(60 * k)), cy + 1.30 * math.sin(math.radians(60 * k)), H - .22) for k in range(6)]; r.pipe(pts, .026, neon(col=(.86, .93, 1), see=2.8, cast=16.), closed=True, bend=.05, seg=10); r.area((cx, cy, H - .30), (cx, cy, H), 2.0, 46 * T['wash'], c, 175, 1.7); r.area((cx, cy, H - .32), (cx, cy, 0), 1.6, 26, (1, .97, .94), 150, 1.4)
    for s in (-1, 1):
        for i in range(8): y = y0 + 1.2 + i * 2.6; c = (CY, OR, YE, GR)[i % 4]; r.box((.03, 1.9, 2.5), (s * (x1 - .02), y, 1.75), lit(col=PB[c], see=.55, cast=1.3, hw=5, hh=5), .01); r.pipe([(s * (x1 - .05), y + u, 1.75 + v) for u, v in rect(-.98, -1.28, .98, 1.28, .05)], .011, neon(col=(.86, .93, 1), see=2.2, cast=6.), closed=True, seg=8)
    r.box((W, .04, 1.1), (0, y1 - .03, 3.45), lit(col=PB[CY], see=.8, cast=2., hw=5, hh=.6), .01); r.pipe([(x0, y1 - .07, 2.88), (x1, y1 - .07, 2.88)], .014, neon(col=(.86, .93, 1), see=2.4, cast=8.), seg=8); r.place()


def hall_c(over):
    """the seventies: chequered floor, cream walls with five painted bands, rows of bulbs"""
    (x0, x1), (y0, y1), H = L2.ROOM['x'], L2.ROOM['y'], L2.ROOM['height']; W, Y, ym = x1 - x0, y1 - y0, (y0 + y1) / 2; r = Part('room'); wall = plain(col=(.80, .62, .36), rough=.6)
    r.box((W + .3, Y + .3, .1), (0, ym, -.05), chequer(), 0); r.box((W, .1, H), (0, y1 + .05, H / 2), wall, 0); r.box((W, .1, H), (0, y0 - .05, H / 2), wall, 0); I = Matrix()
    for s in (-1, 1): r.box((.1, Y, H), (s * (x1 + .05), ym, H / 2), wall, 0); m = printed(file='wall-C-%s.jpg' % ('l' if s < 0 else 'r'), own=.02, rough=.55); q = [(s * (x1 - .004), y0, 0), (s * (x1 - .004), y1, 0), (s * (x1 - .004), y1, H), (s * (x1 - .004), y0, H)]; uv = [(0, 0), (1, 0), (1, 1), (0, 1)] if s < 0 else [(1, 0), (0, 0), (0, 1), (1, 1)]; (q, uv) = (q, uv) if s > 0 else (q[::-1], uv[::-1]); face(q, uv, m, I)
    for i, c in enumerate((RE, OR, YE, CY, BL)): t = 1.9 - i * .30; pts = arc(0, 2.35, t, 0, 180, 40) + [(-t, 2.35)]; r.plate([(u, v) for u, v in arc(0, 2.30, t, 0, 180, 40)], .006 + i * .002, (0, y1 - .004 - i * .003, 0), plain(col=PC[c], rough=.5), plane='xz', bevel=0)      # a sun on the far wall
    r.box((W, .03, .20), (0, y1 - .02, .10), plain(col=PC[BL], rough=.4), .003); [r.box((.03, Y, .20), (s * (x1 - .02), ym, .10), plain(col=PC[BL], rough=.4), .003) for s in (-1, 1)]
    if over: r.place(); return
    r.box((W, Y, .1), (0, ym, H + .05), plain(col=(.62, .42, .20), rough=.6), 0); beam, on = plain(col=PC[RE], rough=.3, coat=.4), neon(col=(1, .58, .22), see=4.2, cast=20.); cap = alu(col=(.72, .70, .66), rough=.2)
    for i in range(8):      # beams with bulbs across the hall
        y = -5.0 + i * 2.3; r.box((W, .16, .20), (0, y, H - .10), beam if i % 2 == 0 else plain(col=PC[YE], rough=.3, coat=.4), .01); n = 19
        for k in range(n): x = x0 + .3 + k * (W - .6) / (n - 1); r.lathe([(0, 0), (.032, 0), (.032, .02), (.022, .03)], (x, y, H - .20), cap, rot=(math.pi, 0, 0), seg=14); r.lathe([(.018, .024), (.040, .060), (.044, .080), (.036, .108), (.018, .122), (0, .125)], (x, y, H - .20), on, rot=(math.pi, 0, 0), seg=16)
        r.area((0, y, H - .36), (0, y, 0), W - .6, 150 * T['wash'], (1, .74, .46), 175, .12)
    r.place()


THEME = dict(A=dict(world=(.0012, .0014, .0035), exposure=.55, glare=(.16, 1.1), haze=(.010, .012, .030, .35), wash=1.0, spot=1., screens=1., phone_sign=(-.62, -1.2, 3.10, 14)),
             B=dict(world=(.05, .055, .065), exposure=.05, glare=(.10, 1.6), haze=(.42, .46, .54, .12), wash=1.0, spot=1.15, screens=1.25, phone_sign=(-.62, -1.2, 3.10, 14)),
             C=dict(world=(.05, .036, .022), exposure=.10, glare=(.10, 1.8), haze=(.50, .34, .18, .12), wash=1.0, spot=1.1, screens=1.2, phone_sign=(-.62, -1.2, 3.10, 14)))


def build(view, plan='A', only=None):
    T.clear(); T.update(THEME[plan], k=plan); over = view == 'over'; HB.PLATES.clear()
    setup((.30, .30, .32) if over else T['world'], exposure=T['exposure'] + (.3 if over else 0)); compositor(*T['glare'], haze=None if over else T['haze'], near=8, far=26); theme('aura')
    dict(A=hall_a, B=hall_b, C=hall_c)[plan](over)
    if not over: big_sign(view)
    for st in L2.STATIONS:
        if only and st['key'] not in only: continue
        theme(st['key']); MAKE[st['form']](st, Matrix.Translation((*st['at'], 0)) @ Matrix.Rotation(math.radians(st['turn']), 4, 'Z'))
    resume(L2.ROOM['resume'])

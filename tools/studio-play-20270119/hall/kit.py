"""The construction kit of the three halls: real dimensions in metres, Z up, a station's front looks to -Y.
Everything is plate, tube, profile and glass with bevelled edges; nothing here is an exhibit."""
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from finish import N, principled

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
_fonts, MATS = {}, {}


def font(name='InterTight-800'):
    if name not in _fonts: _fonts[name] = bpy.data.fonts.load(os.path.join(ROOT, 'assets/fonts', name + '.woff2'))
    return _fonts[name]


# ---------------------------------------------------------------- materials
def material(name):
    def wrap(fn):
        def get(*a, **k):
            key = name + repr(a) + repr(sorted(k.items()))
            if key not in MATS:
                m = bpy.data.materials.new(key[:60]); n, b, out = principled(m)
                fn(n, b, out, *a, **k); MATS[key] = m
            return MATS[key]
        return get
    return wrap


def obj(n): return n.new('ShaderNodeTexCoord').outputs['Object']
def world(n): return n.new('ShaderNodeNewGeometry').outputs['Position']


@material('powder')
def powder(n, b, out, col=(.02, .021, .023), rough=.46, wear=.0):
    """powder coat: fine orange peel, a little dust that gathers on what looks up"""
    co = obj(n); big = n.noise(co, 1.7, 5, .6); fine = n.noise(co, 700, 2)
    geo = n.new('ShaderNodeNewGeometry'); up = n.new('ShaderNodeSeparateXYZ', Vector=geo.outputs['Normal']).outputs[2]
    dust = n.math('MULTIPLY', n.math('MAXIMUM', up, 0), n.lerp(n.noise(co, 9, 5, .7), .0, .10))
    n.set(b.inputs['Base Color'], n.mix(dust, col, (.32, .31, .29)))
    n.set(b.inputs['Roughness'], n.math('ADD', n.lerp(big, rough - .09, rough + .11), n.math('MULTIPLY', dust, 1.2)))
    n.set(b.inputs['Normal'], n.bump(fine, .10, .0004))


@material('alu')
def alu(n, b, out, col=(.56, .57, .58), rough=.36, along='z', metal=1.):
    """bare or clear anodised aluminium, drawn or brushed along one axis"""
    co = obj(n); s = {'x': (3, 260, 260), 'y': (260, 3, 260), 'z': (260, 260, 3)}[along]
    line = n.noise(n.scale(co, s), 1, 3, .6); big = n.noise(co, 2.3, 4)
    n.set(b.inputs['Base Color'], n.mix(line, tuple(c * .82 for c in col), col)); b.inputs['Metallic'].default_value = metal
    n.set(b.inputs['Roughness'], n.math('ADD', n.lerp(line, rough - .07, rough + .09), n.lerp(big, -.05, .07)))
    n.set(b.inputs['Normal'], n.bump(line, .05, .0002))


@material('steel')
def steel(n, b, out, col=(.42, .42, .42), rough=.33):
    co = obj(n); k = n.noise(co, 14, 5, .65); f = n.noise(co, 300, 2)
    n.set(b.inputs['Base Color'], n.mix(k, tuple(c * .75 for c in col), col)); b.inputs['Metallic'].default_value = 1
    n.set(b.inputs['Roughness'], n.math('ADD', n.lerp(k, rough - .08, rough + .14), n.lerp(f, -.03, .04)))


@material('rubber')
def rubber(n, b, out, col=(.016, .016, .017), rough=.72, grain=260):
    co = obj(n); k = n.noise(co, grain, 3); d = n.noise(co, 3, 5, .7)
    n.set(b.inputs['Base Color'], n.mix(n.lerp(d, 0, .22), col, (.10, .097, .09)))
    n.set(b.inputs['Roughness'], n.lerp(k, rough - .1, rough + .12)); n.set(b.inputs['Normal'], n.bump(k, .3, .0006))


@material('plain')
def plain(n, b, out, col=(.5, .5, .5), rough=.5, metal=0., coat=0.):
    co = obj(n); k = n.noise(co, 12, 4)
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal
    n.set(b.inputs['Roughness'], n.lerp(k, max(.02, rough - .05), min(1, rough + .07))); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .05


@material('glow')
def glow(n, b, out, col=(1, .8, .55), power=6., body=.35):
    """an opal diffuser with light behind it"""
    b.inputs['Base Color'].default_value = (*[body * c for c in col], 1); b.inputs['Roughness'].default_value = .30
    b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = power


@material('opal')
def opal(n, b, out, col=(1, .8, .55), low=.4, high=2.4, z0=0., z1=1., foot=None):
    """a light panel lit from its lower edge: brighter below, fading upwards (object z)"""
    z = n.new('ShaderNodeSeparateXYZ', Vector=obj(n)).outputs[2]
    k = n.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; n.set(k.inputs[0], z)
    k.inputs[1].default_value = z0; k.inputs[2].default_value = z1; k.inputs[3].default_value = high; k.inputs[4].default_value = low
    b.inputs['Base Color'].default_value = (.3, .3, .3, 1); b.inputs['Roughness'].default_value = .3
    b.inputs['Emission Color'].default_value = (*col, 1); n.set(b.inputs['Emission Strength'], k.outputs[0])
    if foot:
        q = n.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHERSTEP'; n.set(q.inputs[0], z); q.inputs[1].default_value = z0; q.inputs[2].default_value = z0 + .62 * (z1 - z0)
        n.set(b.inputs['Emission Color'], n.mix(q.outputs[0], foot, col))


@material('glass')
def glass(n, b, out, tint=(.94, .97, .965), more=.0):
    """sheet glass without refraction: clean at this scale, cheap, and closed or open meshes both work"""
    gl = n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .015; gl.inputs[0].default_value = (1, 1, 1, 1)
    tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*tint, 1)
    fr = n.new('ShaderNodeFresnel'); back = n.new('ShaderNodeNewGeometry').outputs['Backfacing']; n.set(fr.inputs[0], n.math('SUBTRACT', 1.5, n.math('MULTIPLY', back, 1.5 - 1 / 1.5)))      # no total reflection from the inside
    m = n.new('ShaderNodeMixShader'); n.set(m.inputs[0], n.math('ADD', fr.outputs[0], more, clamp=True)); n.set(m.inputs[1], tr); n.set(m.inputs[2], gl)
    n.t.links.new(m.outputs[0], out.inputs[0])


@material('timber')
def timber(n, b, out, a=(.10, .055, .028), c=(.24, .14, .075), rough=.42, along='x'):
    co = obj(n); s = {'x': (1, 12, 12), 'y': (12, 1, 12), 'z': (12, 12, 1)}[along]
    g = n.noise(n.scale(co, s), 3.2, 7, .62, .9); f = n.noise(n.scale(co, tuple(6 if q == 1 else 170 for q in s)), 1, 3)
    k = n.math('ADD', n.math('MULTIPLY', g, .8), n.math('MULTIPLY', f, .22))
    n.set(b.inputs['Base Color'], n.ramp(k, [(.3, a), (.72, c)])); n.set(b.inputs['Roughness'], n.lerp(k, rough - .1, rough + .1)); n.set(b.inputs['Normal'], n.bump(k, .15, .0008))
    b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .2


@material('concrete')
def concrete(n, b, out, dark=(.045, .046, .048), light=(.10, .101, .102), rough=.24, joint=(3., 3.), at=(0., 0.), sheen=.0, stain=.5):
    """ground and sealed concrete: cloudy, fine aggregate, saw-cut joints with a filler, a few old marks"""
    co = world(n); big = n.noise(co, .55, 6, .62, .6); mid = n.noise(co, 4.5, 6, .68); agg = n.noise(co, 170, 3, .7)
    sp = n.new('ShaderNodeTexVoronoi', Scale=230.); n.set(sp.inputs['Vector'], co)
    k = n.math('ADD', n.math('MULTIPLY', big, .62), n.math('MULTIPLY', mid, .38))
    col = n.ramp(k, [(.34, dark), (.66, light)])
    col = n.mix(n.math('MULTIPLY', n.math('LESS_THAN', sp.outputs[0], .16), .35), col, tuple(1.9 * q for q in light))
    s = n.new('ShaderNodeSeparateXYZ', Vector=co); d = None
    for i in (0, 1):
        q = n.math('PINGPONG', n.math('SUBTRACT', s.outputs[i], at[i]), joint[i] / 2)
        d = q if d is None else n.math('MINIMUM', d, q)
    cut = n.math('LESS_THAN', d, .0028)
    col = n.mix(cut, col, (.012, .012, .012)); n.set(b.inputs['Base Color'], col)
    spill = n.ramp(n.noise(co, .7, 3, .5), [(.42, 0), (.75, 1)])
    r = n.math('ADD', n.lerp(big, rough - .04, rough + .07), n.math('MULTIPLY', spill, .10 * stain)); r = n.math('ADD', r, n.math('MULTIPLY', cut, .5))
    n.set(b.inputs['Roughness'], r)
    n.set(b.inputs['Normal'], n.bump(n.math('SUBTRACT', n.math('MULTIPLY', agg, .04), n.math('MULTIPLY', cut, 6)), .10, .0010))
    b.inputs['Coat Weight'].default_value = sheen; b.inputs['Coat Roughness'].default_value = .12


@material('paint')
def paint(n, b, out, col=(.75, .75, .73), rough=.42, worn=.35):
    """floor paint: scuffed by tyres and shoes, thin at places"""
    co = world(n); w = n.ramp(n.noise(co, 7, 8, .72, .5), [(.60, 0), (.70, 1)]); f = n.noise(co, 60, 5, .7)
    n.set(b.inputs['Base Color'], n.mix(n.math('MULTIPLY', w, worn), n.mix(f, tuple(.82 * q for q in col), col), (.07, .07, .07)))
    n.set(b.inputs['Roughness'], n.lerp(f, rough - .08, rough + .14)); n.set(b.inputs['Normal'], n.bump(f, .1, .0006))


@material('cloth')
def cloth(n, b, out, col=(.004, .085, .095)):
    co = obj(n); k = n.noise(co, 1100, 2); big = n.noise(co, 5, 4)
    n.set(b.inputs['Base Color'], n.mix(big, tuple(.85 * q for q in col), tuple(1.12 * q for q in col)))
    b.inputs['Roughness'].default_value = .9; b.inputs['Sheen Weight'].default_value = .35; b.inputs['Sheen Roughness'].default_value = .4
    n.set(b.inputs['Normal'], n.bump(k, .25, .0004))


@material('perforated')
def perforated(n, b, out, col=(.03, .031, .034), pitch=.010, hole=.0032, plane='xz', behind=(.004, .004, .004)):
    """punched sheet, holes in 60 degree rows"""
    s = n.new('ShaderNodeSeparateXYZ', Vector=obj(n)); u, v = (s.outputs['XYZ'.index(q.upper())] for q in plane)
    row = pitch * .866; j = n.math('FLOOR', n.math('DIVIDE', v, row)); off = n.math('MULTIPLY', n.math('FLOORED_MODULO', j, 2), pitch / 2)
    du = n.math('SUBTRACT', n.math('FLOORED_MODULO', n.math('ADD', u, off), pitch), pitch / 2); dv = n.math('SUBTRACT', n.math('FLOORED_MODULO', v, row), row / 2)
    r = n.math('SQRT', n.math('ADD', n.math('MULTIPLY', du, du), n.math('MULTIPLY', dv, dv))); h = n.math('LESS_THAN', r, hole)
    n.set(b.inputs['Base Color'], n.mix(h, col, behind)); n.set(b.inputs['Roughness'], n.lerp(h, .45, 1)); n.set(b.inputs['Specular IOR Level'], n.lerp(h, .5, 0))


# ---------------------------------------------------------------- geometry
def _finish(me, angle=35):
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(angle)); me.update()


class Part:
    """collects bevelled solids, one mesh per material; .place() makes one object of them"""
    def __init__(self, name): self.name, self.bits, self.lights = name, [], []

    def _add(self, me, mat, m): self.bits.append((me, mat, m)); return self

    def box(self, size, at, mat, bevel=.004, rot=(0, 0, 0), seg=2):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg, profile=.5, affect='EDGES')
        me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
        return self._add(me, mat, Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4())

    def lathe(self, prof, at, mat, axis='z', seg=48, rot=None):
        """prof: (radius, height) from bottom to top; radius 0 closes"""
        bm = bmesh.new(); rings = []
        for r, h in prof:
            rings.append([bm.verts.new((0, 0, h))] if r < 1e-6 else [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), h)) for i in range(seg)])
        for a, c in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg; q = [a[i % len(a)], a[j % len(a)], c[j % len(c)], c[i % len(c)]]; q = list(dict.fromkeys(q))
                if len(q) > 2: bm.faces.new(q)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free()
        R = Euler(rot).to_matrix().to_4x4() if rot else {'z': Matrix(), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[axis]
        return self._add(me, mat, Matrix.Translation(at) @ R)

    def cyl(self, r, h, at, mat, axis='z', bevel=.003, seg=48, hole=0, rot=None):
        b = min(bevel, r * .4, h * .4)
        p = [(r - b, 0), (r, b), (r, h - b), (r - b, h)]
        p = ([(hole, 0)] + p + [(hole, h), (hole, 0)]) if hole else ([(0, 0)] + p + [(0, h)])
        return self.lathe(p, at, mat, axis, seg, rot)

    def plate(self, outline, thick, at, mat, holes=(), bevel=.0015, plane='xy', round_=0):
        """a flat plate cut to an outline (list of (u, v)), corners rounded, with cut-outs"""
        cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(thick / 2 - bevel, 0); cu.bevel_depth = bevel; cu.bevel_resolution = 1; cu.offset = -bevel
        for pts in [rounded(outline, round_) if round_ or len(outline[0]) > 2 else outline, *holes]:
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
            for q, (u, v) in zip(sp.points, pts): q.co = (u, v, 0, 1)
        o = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.curves.remove(cu); me.materials.clear()
        R = {'xy': Matrix(), 'xz': Matrix.Rotation(math.pi / 2, 4, 'X'), 'yz': Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))}[plane]
        return self._add(me, mat, Matrix.Translation(at) @ R)

    def pipe(self, pts, r, mat, at=(0, 0, 0), closed=False, bend=0, seg=12, m=None):
        """round bar or tube along points, bends of radius `bend`"""
        cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4); cu.use_fill_caps = True
        q = rounded3(pts, bend, closed) if bend else [Vector(p) for p in pts]
        sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = closed
        for s, p in zip(sp.points, q): s.co = (*p, 1)
        o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.curves.remove(cu); me.materials.clear()
        return self._add(me, mat, Matrix.Translation(at) @ (m or Matrix()))

    def text(self, body, height, at, mat, rot=(math.pi / 2, 0, 0), depth=.004, align='CENTER', face='InterTight-800', track=1.0, bevel=0):
        cu = bpy.data.curves.new('x', 'FONT'); cu.body = body; cu.font = font(face); cu.size = height / .727; cu.align_x = align; cu.align_y = 'CENTER'
        cu.extrude = depth / 2; cu.space_character = track; cu.bevel_depth = bevel; cu.resolution_u = 6
        o = bpy.data.objects.new('x', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.curves.remove(cu); me.materials.clear()
        return self._add(me, mat, Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4())

    def bolt(self, at, axis='x', d=.010, mat=None):
        """button head with a hex socket, on a washer; axis = the way it looks"""
        mat = mat or steel(col=(.30, .30, .31), rough=.3); s = {'x': ('x', 1), '-x': ('x', -1), 'y': ('y', 1), '-y': ('y', -1), 'z': ('z', 1), '-z': ('z', -1)}[axis]
        p = [(0, .18 * d), (.29 * d, .18 * d), (.31 * d, .52 * d), (.5 * d, .55 * d), (.85 * d, .30 * d), (.9 * d, .12 * d), (1.05 * d, .12 * d), (1.05 * d, 0)]
        rot = {('x', 1): (0, math.pi / 2, 0), ('x', -1): (0, -math.pi / 2, 0), ('y', 1): (-math.pi / 2, 0, 0), ('y', -1): (math.pi / 2, 0, 0), ('z', 1): (0, 0, 0), ('z', -1): (math.pi, 0, 0)}[s]
        return self.lathe(p, at, mat, seg=18, rot=rot)

    def extend(self, other, m=Matrix()):
        self.bits += [(me, mat, m @ mm) for me, mat, mm in other.bits]; self.lights += [(m @ mm, *r) for mm, *r in other.lights]; return self

    def area(self, at, look, size, power, col=(1, 1, 1), spread=180, size_y=None):
        m = Matrix.Translation(at) @ (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
        self.lights.append((m, size, size_y, power, col, spread)); return self

    def place(self, at=(0, 0, 0), turn=0., coll=None):
        """one object, materials as slots"""
        coll = coll or bpy.context.scene.collection; M = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')
        mats, V, F, S, base = [], [], [], [], 0
        bm = bmesh.new(); index = {}
        for me, mat, m in self.bits:
            i = index.setdefault(mat.name, len(index));
            if i == len(mats): mats.append(mat)
            me2 = me.copy(); me2.transform(m); me2.polygons.foreach_set('material_index', [i] * len(me2.polygons)); 
            if m.determinant() < 0: me2.flip_normals()
            bm.from_mesh(me2); bpy.data.meshes.remove(me2)
        me = bpy.data.meshes.new(self.name); bm.to_mesh(me); bm.free()
        for mt in mats: me.materials.append(mt)
        _finish(me); o = bpy.data.objects.new(self.name, me); coll.objects.link(o); o.matrix_world = M
        w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 50
        for m, size, sy, power, col, spread in self.lights: lamp(M @ m, size, power, col, spread, sy, coll)
        return o


def lamp(m, size, power, col, spread=180, size_y=None, coll=None):
    l = bpy.data.lights.new('L', 'AREA'); l.energy = power; l.color = col; l.size = size; l.spread = math.radians(spread)
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new('L', l); (coll or bpy.context.scene.collection).objects.link(o); o.matrix_world = m; o.visible_camera = False
    return o


def rounded(pts, r, n=6):
    """polygon with rounded corners; a point may carry its own radius as a third value"""
    out, m = [], len(pts)
    for i, p in enumerate(pts):
        rr = p[2] if len(p) > 2 else r; P = Vector(p[:2]); A = Vector(pts[i - 1][:2]); B = Vector(pts[(i + 1) % m][:2]); a, b = (A - P), (B - P)
        ang = a.angle(b, math.pi) if a.length and b.length else math.pi; t = rr / max(math.tan(ang / 2), 1e-4); t = min(t, a.length * .49, b.length * .49)
        if rr <= 0 or ang > math.radians(178): out.append(tuple(P)); continue
        p0, p1 = P + a.normalized() * t, P + b.normalized() * t
        for k in range(n + 1):
            s = k / n; out.append(tuple((1 - s) ** 2 * p0 + 2 * s * (1 - s) * P + s * s * p1))
    return out


def rounded3(pts, r, closed=False, n=8):
    pts = [Vector(p) for p in pts]; out = []; m = len(pts)
    for i, P in enumerate(pts):
        if not closed and i in (0, m - 1): out.append(P); continue
        a, b = pts[i - 1] - P, pts[(i + 1) % m] - P; t = min(r, a.length * .49, b.length * .49); p0, p1 = P + a.normalized() * t, P + b.normalized() * t
        for k in range(n + 1): s = k / n; out.append((1 - s) ** 2 * p0 + 2 * s * (1 - s) * P + s * s * p1)
    return out


def circle(u, v, r, n=28): return [(u + r * math.cos(2 * math.pi * i / n), v + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def rect(u0, v0, u1, v1, r=0, n=5): p = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; return rounded(p, r, n) if r else p


# ---------------------------------------------------------------- lamps, controls, small things all halls use
def strip(p, a, b, mat, w=.016):
    """an aluminium channel with a lit diffuser between two points (axis-aligned along the longest side)"""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; m = (a + b) / 2; q = d.to_track_quat('X', 'Z').to_euler()
    return p.box((L, w, w * .6), m, mat, .002, q)


def push_button(p, at, col, r=.030, power=3., rot=(0, 0, 0)):
    R = Euler(rot).to_matrix(); at = Vector(at)
    p.lathe([(0, 0), (r * 1.35, 0), (r * 1.35, .008), (r * 1.22, .013), (r * 1.05, .013), (r * 1.05, .006), (0, .006)], at, steel(col=(.55, .55, .56), rough=.22), rot=rot)
    p.lathe([(r, .006), (r, .018), (r * .9, .0215), (0, .0225)], at, glow(col=col, power=power, body=.45), rot=rot)


def rotary(p, at, r=.024, rot=(0, 0, 0)):
    p.lathe([(0, 0), (r * 1.3, 0), (r * 1.3, .004), (r, .006), (r, .030), (r * .85, .033), (0, .033)], at, alu(col=(.10, .10, .105), rough=.4), rot=rot, seg=36)


def castor(p, at, r=.05):
    x, y, z = at
    p.cyl(r, .032, (x - .016, y, r), rubber(), 'x', .006, 32); p.cyl(r * .55, .036, (x - .018, y, r), alu(rough=.4), 'x', .003, 24)
    for s in (-1, 1): p.box((.004, .05, r + .035), (x + s * .024, y + .008, r + .022), steel(), .001)
    p.box((.07, .07, .006), (x, y + .012, 2 * r + .012), steel(), .001)


def extrusion(p, a, b, s=.045, mat=None, slot=None):
    """T-slot profile along an axis: a square bar with one dark slot in each face"""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; i = max(range(3), key=lambda k: abs(d[k])); c = (a + b) / 2
    mat = mat or alu(along='xyz'[i]); slot = slot or plain(col=(.012, .012, .013), rough=.6)
    h = s / 2; g, dp = s * .18 / 2, s * .20
    prof = []
    for k in range(4):
        an = k * math.pi / 2; ca, sa = math.cos(an), math.sin(an)
        for u, v in [(h, -h + .002), (h, -g), (h - .0022, -g), (h - .0022, -g * 2.1), (h - dp, -g * 1.6), (h - dp, g * 1.6), (h - .0022, g * 2.1), (h - .0022, g), (h, g), (h, h - .002)]:
            prof.append((u * ca - v * sa, u * sa + v * ca))
    pl = ['yz', 'xz', 'xy'][i]
    p.plate(prof, L, c, mat, bevel=0, plane=pl)
    return p


def exhibit(name, coll=None):
    """an instance of an exhibit from assets.blend"""
    src = bpy.data.objects.get('ex_' + name)
    if not src:
        with bpy.data.libraries.load(os.path.join(os.path.dirname(ASSETS), EXTRA[name]) if name in EXTRA else ASSETS) as (a, b): b.objects = [o for o in a.objects if o == 'ex_' + name]
        src = b.objects[0]; src.use_fake_user = True
    o = bpy.data.objects.new('ex_' + name + '_i', src.data); (coll or bpy.context.scene.collection).objects.link(o); o['front'] = src['front']
    return o


ASSETS = os.environ.get('HALL_ASSETS', '../tmp/hall/work/assets.blend')


EXTRA = dict(jacket='jacket.blend', car='car.blend', cardriver='car.blend', carfar='car.blend', bike='bike.blend', bikeroad='bike.blend')      # files beside the first one
PLACED = {}


def put(name, at, scale=1., turn=0., rot=None, station=Matrix(), pre=None):
    """stand an exhibit at `at` (station space) with its own axes turned by `turn`; rot = a full euler instead"""
    o = exhibit(name); R = (Euler(rot).to_matrix() if rot else Matrix.Rotation(turn, 3, 'Z')).to_4x4()
    if pre: R = R @ pre
    vs = [R @ Vector(c) for c in o.bound_box]; lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)])
    off = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
    PLACED.setdefault(name, []).append(o)
    o.matrix_world = station @ Matrix.Translation(at) @ Matrix.Scale(scale, 4) @ Matrix.Translation(off) @ R
    return o


# ---------------------------------------------------------------- camera and render
def camera(at, look, fov_v, aspect):
    c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle_y = math.radians(fov_v); c.clip_start = .05; c.clip_end = 400
    o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    return o


def setup(world_col=(.004, .0045, .005), exposure=0., look='AgX - Medium High Contrast'):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = exposure
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (*world_col, 1)
    c = sc.cycles; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False
    c.use_light_tree = True; c.blur_glossy = .6
    return sc


def compositor(glare=.12, threshold=1.2, haze=None, near=6., far=40.):
    """what a lens and slightly dusty air do: a soft halo round lamps, distance a little lighter"""
    sc = bpy.context.scene; sc.use_nodes = True; t = sc.node_tree; t.nodes.clear()
    rl = t.nodes.new('CompositorNodeRLayers'); out = t.nodes.new('CompositorNodeComposite'); cur = rl.outputs['Image']
    if haze:
        sc.view_layers[0].use_pass_mist = True; sc.world.mist_settings.start = near; sc.world.mist_settings.depth = far; sc.world.mist_settings.falloff = 'LINEAR'
        m = t.nodes.new('CompositorNodeMixRGB'); mul = t.nodes.new('CompositorNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = haze[3]
        t.links.new(rl.outputs['Mist'], mul.inputs[0]); t.links.new(mul.outputs[0], m.inputs[0]); t.links.new(cur, m.inputs[1]); m.inputs[2].default_value = (*haze[:3], 1); cur = m.outputs[0]
    g = t.nodes.new('CompositorNodeGlare'); g.glare_type = 'BLOOM' if 'BLOOM' in g.bl_rna.properties['glare_type'].enum_items else 'FOG_GLOW'
    for k, v in dict(Threshold=threshold, Strength=glare, Size=.55).items():
        if k in g.inputs: g.inputs[k].default_value = v
    t.links.new(cur, g.inputs['Image']); t.links.new(g.outputs[0], out.inputs[0])


# ---------------------------------------------------------------- sign letters (the interface's own strokes) and the dot-matrix display
import json as _json
_ST = None
CLOSE = dict(LT=-16, LY=-14, LV=-12, AT=-12, TA=-14, AV=-14, VA=-14, AY=-14, YA=-14, PA=-12, RT=-4, AW=-8, TO=-6, OT=-6, TR=-4)


def sign(p, text, h, at, mat, rot=(math.pi / 2, 0, 0), pen=23, gap=30, space=58, thick=.004, width=None):
    """letters of one stroke width with round ends, `h` high, centred on `at`, standing `thick` proud of the face"""
    global _ST
    if _ST is None: _ST = _json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'strokes.json')))
    x, glyphs, before = 0, [], ''
    for ch in text:
        if ch == ' ': x += space; before = ''; continue
        if before: x += gap + CLOSE.get(before + ch, 0)
        glyphs.append((x, _ST[ch][1])); x += _ST[ch][0]; before = ch
    s = h / (100 + pen); s = min(s, width / (x + pen)) if width else s; r = pen / 2 * s; M = Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(thick / r, 4, (0, 0, 1)); q = Part('sign')
    for gx, lines in glyphs:
        for l in lines:
            pts = [((gx + u - x / 2) * s, (50 - v) * s, 0) for u, v in l]; clean = [pts[0]] + [b for a, b in zip(pts, pts[1:]) if (Vector(a) - Vector(b)).length > 1e-5]
            # corners: a round joint, so that the stroke keeps its width
            k = [0] + [i for i in range(1, len(clean) - 1) if (Vector(clean[i]) - Vector(clean[i - 1])).angle(Vector(clean[i + 1]) - Vector(clean[i])) > .35] + [len(clean) - 1]
            for a, b in zip(k, k[1:]): q.pipe(clean[a:b + 1], r, mat, seg=12)
            for i in k: q.lathe([(0, -r)] + [(r * math.cos(t), r * math.sin(t)) for t in [math.pi * (j / 8 - .5) for j in range(1, 8)]] + [(0, r)], clean[i], mat, seg=16)
    return p.extend(q, M)


FONT5 = {'0': '01110100011000110001100011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '4': '00010001100101010010111110001000010', '8': '01110100011000101110100011000101110', '7': '11111000010001000100010000100001000', '3': '11111000100010000010000011000101110', ' ': '0' * 35}


def dots(p, text, at, rot, pitch=.0085, cols=48, rows=7):
    """round lamps behind smoked glass: the lit ones amber, the unlit ones just visible"""
    on = glow(col=(1, .43, .06), power=2.2, body=.2); off = plain(col=(.028, .016, .008), rough=.4); lit = set(); x0 = (cols - (6 * len(text) - 1)) // 2
    for i, ch in enumerate(text):
        for j, b in enumerate(FONT5[ch]):
            if b == '1': lit.add((x0 + i * 6 + j % 5, j // 5))
    M = Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4(); W, Hh = cols * pitch, rows * pitch
    for mat, want in ((on, True), (off, False)):
        bm = bmesh.new()
        for c in range(cols):
            for r in range(rows):
                if ((c, r) in lit) != want: continue
                cx, cy = (c + .5) * pitch - W / 2, Hh / 2 - (r + .5) * pitch; bm.faces.new([bm.verts.new((cx + pitch * .40 * math.cos(k * math.pi / 5), cy + pitch * .40 * math.sin(k * math.pi / 5), .0006)) for k in range(10)])
        me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); p._add(me, mat, M)
    q = Part('d'); q.box((W + .030, Hh + .026, .004), (0, 0, -.0025), plain(col=(.006, .0055, .005), rough=.25), .001); q.box((W + .030, Hh + .026, .003), (0, 0, .006), glass(tint=(.80, .78, .76)), 0)
    fr = alu(col=(.52, .53, .54), rough=.32, along='x')
    for s in (-1, 1): q.box((W + .046, .009, .013), (0, s * (Hh / 2 + .017), .002), fr, .002); q.box((.009, Hh + .043, .013), (s * (W / 2 + .019), 0, .002), fr, .002)
    return p.extend(q, M)

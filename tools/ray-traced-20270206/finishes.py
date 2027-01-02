"""The finishes. Each is built from the site's own numbers (the slot's colour, roughness, weave) and adds only what a path tracer can show and a
live page cannot: broken edges that catch the light (bevel, in the shading alone: no outline moves), the direction of a turned or milled
surface, depth under a lacquer, light through acrylic. Lengths are millimetres; models.json says how long one is in the model's units.

models.json: {"<key>": {"mm": 0.006125, "finishes": {"<name of the slot on the site>": {"kind": "turned", ...}}, "parts": {"<part>": {...}}}}
A slot that is not named there gets its kind from the site's own values (see `guess`)."""
import bpy, functools, math
from mathutils import Vector

KINDS = {
    # colour None: the site's. rough: across the marks' own direction; lean: 0 no direction, 1 a mirror along the marks. marks: how plain the tool's marks are; pitch: mm
    'turned':     dict(metal=1, rough=0.30, lean=0.55, marks=1.0, pitch=0.35, cloud=0.05, edge=0.35, tone=0.06),
    'blasted':    dict(metal=1, rough=0.48, lean=0.0, marks=0.0, grit=0.5, cloud=0.05, edge=0.35),
    'sheet':      dict(metal=1, rough=0.38, lean=0.45, marks=0.6, pitch=0.5, cloud=0.10, edge=0.3, tone=0.05),
    'ground':     dict(metal=1, rough=0.40, lean=0.35, edge=0.25, cloud=0.04),                     # off a surface grinder; the lines are the site's own (finish.ground)
    'jet':        dict(metal=0.35, rough=0.75, edge=0.2, grit=1.2),                                 # a wall cut by water and grit: matt, streaked (finish.streaks)
    'chrome':     dict(metal=1, rough=0.07, edge=0.25),
    'zinc':       dict(metal=1, rough=0.30, cloud=0.10, edge=0.15, colour=(0.60, 0.61, 0.62)),
    'anodised':   dict(metal=0, rough=0.30, edge=0.5, grit=0.15, specular=0.8),                    # black dye in clear oxide: dark, satin, never a mirror
    'oxide':      dict(metal=0, rough=0.38, edge=0.2, specular=0.6, cloud=0.06),                     # black oxide on a screw
    'twill':      dict(metal=0, rough=0.42, lean=0.7, tow=2.0, tilt=0.15, coat=0.3, coat_rough=0.28, edge=0.15, colour=(0.0086, 0.0090, 0.0098)),
    'cut carbon': dict(metal=0, rough=0.6, edge=0.2, specular=0.4),
    'powder':     dict(metal=0, rough=0.42, edge=0.6, peel=0.5),
    'lacquer':    dict(metal=0, rough=0.45, coat=1.0, coat_rough=0.03, edge=0.6),
    'acrylic':    dict(metal=0, rough=0.0, clear=1.0, ior=1.49, edge=0.15),
    'pane':       dict(metal=0, rough=0.03, edge=0.15, colour=(0.90, 0.93, 0.93), veil=0.05),       # a sheet of clear acrylic that the model draws as faces, not as a closed body: reflects and lets through, does not bend
    'pane edge':  dict(metal=0, rough=0.35, edge=0.15, colour=(0.62, 0.72, 0.71), veil=0.55),       # its cut edge, which gathers light
    'rubber':     dict(metal=0, rough=0.62, edge=0.5, grit=0.35, specular=0.35),
    'suede':      dict(metal=0, rough=0.95, edge=0.8, pile=0.5, nap=0.16, specular=0.1, fuzz=0.5),               # short pile, brushed this way and that: fine specks, soft patches, light at the rim
    'printed':    dict(metal=0, rough=0.46, edge=0.3, layer=0.2, specular=0.45),
    'plastic':    dict(metal=0, rough=0.38, edge=0.3),
}

def guess(look):
    metal, rough, name = look.get('metalness') or 0, look.get('roughness') or 0.5, (look.get('name') or '').lower()
    if (look.get('transmission') or 0) > 0.2: return 'acrylic'
    if 'acrylic' in name: return 'pane' if 'face' in name else 'pane edge'
    own = look.get('source', {}).get('finish') or {}
    if own.get('ground'): return 'ground'
    if own.get('streaks'): return 'jet'
    if look.get('source', {}).get('finish', {}).get('twill'): return 'twill'
    if metal > 0.6: return 'chrome' if rough < 0.14 else 'blasted' if rough > 0.5 else 'sheet'
    if (look.get('clearcoat') or 0) > 0.3: return 'lacquer'
    if 'print' in name: return 'printed'
    if 'rubber' in name or 'tire' in name: return 'rubber'
    return 'plastic'

class Nodes:
    def __init__(self, name): self.material = bpy.data.materials.new(name); self.material.use_nodes = True; self.t = self.material.node_tree; self.t.nodes.clear()
    def new(self, kind, **set_):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in set_.items(): setattr(n, k, v)
        return n
    def put(self, value, socket): self.t.links.new(value, socket) if hasattr(value, 'links') else setattr(socket, 'default_value', value)
    def math(self, op, *v, clamp=False):
        n = self.new('Math', operation=op, use_clamp=clamp)
        for i, x in enumerate(v): self.put(x, n.inputs[i])
        return n.outputs[0]
    def vec(self, op, *v, out=0):
        n = self.new('VectorMath', operation=op)
        for i, x in enumerate(v): self.put(x, n.inputs['Scale'] if op == 'SCALE' and i == 1 else n.inputs[i])
        return n.outputs[out]
    def ramp(self, x, a, b, c=0.0, d=1.0, soft=True):
        n = self.new('MapRange', interpolation_type='SMOOTHSTEP' if soft else 'LINEAR')
        for i, v in enumerate((x, a, b, c, d)): self.put(v, n.inputs[i])
        return n.outputs[0]
    def mix(self, f, a, b, kind='MIX'):
        n = self.new('Mix', data_type='RGBA', blend_type=kind); self.put(f, n.inputs[0]); self.put(a if hasattr(a, 'links') else (*a, 1)[:4], n.inputs[6]); self.put(b if hasattr(b, 'links') else (*b, 1)[:4], n.inputs[7]); return n.outputs[2]
    def attribute(self, name, out='Fac'): return self.new('Attribute', attribute_name=name).outputs[out]
    def noise(self, at, scale, detail=2.0, rough=0.5, one=False):
        n = self.new('TexNoise', noise_dimensions='1D' if one else '3D'); self.put(at, n.inputs['W' if one else 'Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; return n.outputs[0]
    def signed(self, x, by): return self.math('MULTIPLY', self.math('SUBTRACT', x, 0.5), 2 * by)
    def world(self, v): n = self.new('VectorTransform', vector_type='VECTOR', convert_from='OBJECT', convert_to='WORLD'); self.put(v, n.inputs[0]); return n.outputs[0]

def make(name, look, spec, mm):
    n = Nodes(name); source = look.get('source', {}); colour = spec.get('colour') or look.get('color') or (0.5, 0.5, 0.5); gain = spec.get('light', 1.0); colour = tuple(c * gain for c in colour)[:3]
    place = n.new('TexCoord').outputs['Object']; bsdf = n.new('BsdfPrincipled'); out = n.new('OutputMaterial'); n.t.links.new(bsdf.outputs[0], out.inputs[0]); I = bsdf.inputs
    rough, base = spec['rough'], None; edge = n.new('Bevel', samples=8); edge.inputs[0].default_value = spec.get('edge', 0.3) * mm; normal = edge.outputs[0]
    if look.get('vertexColors'): base = n.mix(1.0, (*colour, 1), n.attribute('tint', 'Color'), 'MULTIPLY')
    else: base = n.new('RGB').outputs[0]; base.default_value = (*colour, 1)
    def shade(amount): nonlocal base; base = n.vec('SCALE', base, amount)
    def bump(height, far):   # far: how deep, in mm
        nonlocal normal; b = n.new('Bump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = far * mm; n.put(height, b.inputs['Height']); n.put(normal, b.inputs['Normal']); normal = b.outputs[0]
    if spec['kind'] == 'twill': rough, base, normal = twill(n, spec, colour, I)
    else:
        if spec.get('cloud'):   # slow uneven places, as handled metal has: in how dull it is, hardly in its tone
            c = n.noise(place, 1 / (14 * mm), 3, 0.55); rough = n.math('ADD', rough, n.signed(c, spec['cloud']))
        if spec.get('marks'):   # the tool's marks, across their own way: a few sizes, each only as plain as the picture can show
            at = n.attribute('across'); f = n.noise(at, 1 / (spec['pitch'] * mm), 2, 0.6, one=True); g = n.noise(at, 1 / (spec['pitch'] * 9 * mm), 2, 0.5, one=True)
            plain = n.ramp(n.attribute('turned'), 0, 1, spec.get('flats', 0.35), 1.0)   # (on a milled flat they are finer)
            bump(f, 0.0015 * spec['marks'] * spec['pitch'] / 0.35); rough = n.math('ADD', rough, n.math('MULTIPLY', plain, n.signed(g, 0.07 * spec['marks']))); shade(n.math('ADD', 1.0, n.math('MULTIPLY', plain, n.math('ADD', n.signed(g, spec.get('tone', 0)), n.signed(f, 0.5 * spec.get('tone', 0))))))
        if spec.get('grit'): g = n.noise(place, 1 / (0.55 * mm), 3, 0.6); bump(g, 0.05 * spec['grit']); rough = n.math('ADD', rough, n.signed(g, 0.06 * spec['grit']))
        if spec.get('nap'):   # a worn nap: lighter and darker strokes of some millimetres
            shade(n.math('ADD', 1.0, n.signed(n.noise(place, 1 / (7 * mm), 3, 0.6), 2 * spec['nap'])))
        if spec.get('pile'): g = n.noise(place, 1 / (1.1 * mm), 3, 0.7); shade(n.math('ADD', 1.0, n.signed(g, 1.6 * spec['pile']))); bump(g, 0.16 * spec['pile'])
        if spec.get('peel'): bump(n.noise(place, 1 / (1.6 * mm), 1, 0.5), 0.03 * spec['peel'])
        if spec.get('layer'):   # a printed part's layers, in the faces that do not lie flat on the bed
            way = spec.get('axis', 'Z'); s = n.new('SeparateXYZ'); n.put(place, s.inputs[0]); z = s.outputs['XYZ'.index(way)] if isinstance(way, str) else n.vec('DOT_PRODUCT', place, tuple(way), out=1); bump(n.math('ABSOLUTE', n.math('SINE', n.math('MULTIPLY', z, 3.14159 / (spec['layer'] * mm)))), 0.02 * spec.get('deep', 1))
        if spec['kind'] in ('ground', 'jet'): way, tone, height = plate(n, place, source.get('finish') or {}, spec['kind'], mm); shade(tone); bump(height, 0.003 if way else 0.03)
        if spec.get('lean') and spec['kind'] == 'ground': n.put(n.vec('NORMALIZE', n.vec('CROSS_PRODUCT', normal, n.world(way))), I['Tangent']); I['Anisotropic'].default_value = spec['lean']
        elif spec.get('lean'):
            # Cycles stretches the highlight along the tangent; a mark scatters across itself
            along = n.world(n.attribute('along', 'Vector')); n.put(n.vec('NORMALIZE', n.vec('CROSS_PRODUCT', normal, along)), I['Tangent']); I['Anisotropic'].default_value = spec['lean']
    n.put(base, I['Base Color']); n.put(n.math('MAXIMUM', rough, 0.02) if hasattr(rough, 'links') else rough, I['Roughness']); n.put(normal, I['Normal']); I['Metallic'].default_value = spec['metal']; I['IOR'].default_value = spec.get('ior', 1.5)
    if 'specular' in spec: I['Specular IOR Level'].default_value = spec['specular']
    if spec.get('coat'): I['Coat Weight'].default_value = spec['coat']; I['Coat Roughness'].default_value = spec['coat_rough']; n.put(edge.outputs[0], I['Coat Normal'])
    if spec.get('fuzz'): I['Sheen Weight'].default_value = spec['fuzz']; I['Sheen Roughness'].default_value = 0.5; I['Sheen Tint'].default_value = (*(min(1, 6 * c) for c in colour), 1)
    if spec.get('clear'): I['Transmission Weight'].default_value = spec['clear']
    if 'veil' in spec:
        clear = n.new('BsdfTransparent'); clear.inputs[0].default_value = (0.97, 0.985, 0.98, 1); bend = n.new('Fresnel'); bend.inputs[0].default_value = 1.49; mix = n.new('MixShader'); geo = n.new('NewGeometry')
        n.put(n.math('MAXIMUM', spec['veil'], n.math('MULTIPLY', bend.outputs[0], n.math('SUBTRACT', 1.0, geo.outputs['Backfacing']))), mix.inputs[0]); n.put(clear.outputs[0], mix.inputs[1]); n.put(bsdf.outputs[0], mix.inputs[2]); n.put(mix.outputs[0], out.inputs[0])
        if spec['veil'] < 0.3: I['Metallic'].default_value = 1; n.put((1, 1, 1, 1), I['Base Color'])   # (the mix has the angle already: what is mixed in is the mirror image alone)
    opacity = look.get('opacity') or 1
    if opacity < 0.999 and not spec.get('clear'): I['Alpha'].default_value = opacity
    return n.material

def plate(n, place, finish, kind, mm):
    """The site's ground face and water-cut wall (studio-finish-ground-20270118.js) with its own numbers: (way of the lines or None, tone, height)."""
    s = finish.get('ground' if kind == 'ground' else 'streaks') or {}; a = Vector(s.get('axis', (1, 0, 0))).normalized(); u = Vector((0, 0, 1) if abs(a.y) > 0.9 else (0, 1, 0)); u = (u - a * u.dot(a)).normalized(); v = a.cross(u); at = n.vec('SCALE', place, 1 / s.get('unit', mm))
    def spot(x, y): c = n.new('CombineXYZ'); n.put(x, c.inputs[0]); n.put(y, c.inputs[1]); t = n.new('TexNoise', noise_dimensions='2D'); n.put(c.outputs[0], t.inputs['Vector']); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = 1; return n.signed(t.outputs[0], 0.9)
    dot = lambda w: n.vec('DOT_PRODUCT', at, tuple(w), out=1); add = lambda *v: functools.reduce(lambda p, q: n.math('ADD', p, q), v)
    if kind == 'jet':
        low, high = s.get('faces', (0, 1)); deep = n.math('DIVIDE', n.math('SUBTRACT', n.vec('DOT_PRODUCT', place, tuple(a), out=1), low), high - low, clamp=True); lean = n.math('MULTIPLY', s.get('lean', 0.5), n.math('MULTIPLY', deep, deep)); x, y = (add(dot(w), lean) for w in (u, v))
        streak = add(n.math('MULTIPLY', 0.6, spot(n.math('MULTIPLY', x, 2.2), n.math('MULTIPLY', y, 2.2))), n.math('MULTIPLY', 0.55, spot(n.math('MULTIPLY', x, 0.9), n.math('MULTIPLY', y, 0.9))))
        return None, n.math('ADD', 1.0, n.math('MULTIPLY', 0.42 * s.get('tone', 1), n.math('MULTIPLY', streak, n.math('ADD', 0.35, n.math('MULTIPLY', 0.65, deep))))), streak
    face = n.ramp(n.math('ABSOLUTE', n.vec('DOT_PRODUCT', n.new('TexCoord').outputs['Normal'], tuple(a), out=1)), 0.8, 0.95); ways = []; sets = []
    for turn, seed in ((s.get('turn', 12), 11.0), (s.get('turn', 12) + s.get('cross', 68), 37.0)):
        r = math.radians(turn); w = u * math.cos(r) + v * math.sin(r); along, over = dot(w), add(dot(a.cross(w)), seed); ways.append(w)
        sets.append(add(*(n.math('MULTIPLY', g, spot(n.math('MULTIPLY', over, c), n.math('ADD', n.math('MULTIPLY', along, l), o))) for g, c, l, o in ((0.42, 3.3, 0.022, seed), (0.36, 1.25, 0.012, 7.0), (0.22, 0.38, 0.006, 19.0)))))
    mixed = n.math('MULTIPLY', face, add(sets[0], n.math('MULTIPLY', 0.6, sets[1]))); return tuple(ways[0]), n.math('ADD', 1.0, n.math('MULTIPLY', 0.40 * s.get('lines', 1), mixed)), mixed

def twill(n, spec, colour, I):
    """A 2/2 twill on the part's own weave coordinates (uv, millimetres), the site's own drawing (studio-finishes-carbon-20261223.js, `twillTow`): two over, two
    under, each tow a slightly crowned band of straight fibres under clear resin. Its two directions trade light and dark as the light turns."""
    s = n.new('SeparateXYZ'); n.put(n.attribute('weave', 'Vector'), s.inputs[0]); u, v = (n.math('DIVIDE', s.outputs[k], spec['tow']) for k in (0, 1)); cu, cv, fu, fv = (n.math(op, x) for op in ('FLOOR', 'FRACT') for x in (u, v))
    phase = n.math('FLOORED_MODULO', n.math('ADD', cu, cv), 4.0); up = n.math('LESS_THAN', phase, 1.5); pick = lambda a, b: n.math('ADD', n.math('MULTIPLY', up, a), n.math('MULTIPLY', n.math('SUBTRACT', 1.0, up), b))
    across = n.math('SUBTRACT', n.math('MULTIPLY', pick(fu, fv), 2.0), 1.0); along = n.math('SUBTRACT', pick(n.math('ADD', phase, fv), n.math('ADD', n.math('SUBTRACT', phase, 2.0), fu)), 1.0)
    gap = n.math('ADD', n.math('MULTIPLY', 0.75, n.ramp(n.math('ABSOLUTE', across), 0.62, 1.0)), n.math('MULTIPLY', 0.55, n.ramp(n.math('ABSOLUTE', along), 0.7, 1.0)))
    hue = n.new('TexWhiteNoise', noise_dimensions='2D'); c = n.new('CombineXYZ'); n.put(pick(cu, n.math('ADD', cv, 71.0)), c.inputs[0]); n.put(up, c.inputs[1]); n.put(c.outputs[0], hue.inputs[0])
    shade = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, n.math('MULTIPLY', 0.5, gap)), n.math('ADD', 1.0, n.signed(hue.outputs[0], 0.12)))
    # the fibre's way: the weave's own u and v on the surface (Cycles finds them from the uv)
    t = n.new('Tangent', direction_type='UV_MAP', uv_map='weave'); geo = n.new('NewGeometry'); tv = n.vec('CROSS_PRODUCT', geo.outputs['Normal'], t.outputs[0]); fibre = n.new('Mix', data_type='VECTOR'); n.put(up, fibre.inputs[0]); n.put(t.outputs[0], fibre.inputs[4]); n.put(tv, fibre.inputs[5])
    over = n.vec('CROSS_PRODUCT', geo.outputs['Normal'], fibre.outputs[1]); n.put(over, I['Tangent']); I['Anisotropic'].default_value = spec['lean']
    tilt = n.vec('ADD', n.vec('SCALE', over, n.math('MULTIPLY', across, spec['tilt'])), n.vec('SCALE', fibre.outputs[1], n.math('MULTIPLY', along, spec['tilt'] / 2)))
    normal = n.vec('NORMALIZE', n.vec('ADD', geo.outputs['Normal'], tilt))
    return n.math('ADD', spec['rough'], n.signed(hue.outputs[0], 0.03)), n.vec('SCALE', colour, shade), normal

def library(model, about, trial):
    """A function that gives the material for a part's finish; `trial` ({"finish or part": {...}}) tries values without editing models.json."""
    mm, made, said = about.get('mm', 0.001), {}, set()
    def material(k, part, mesh):
        look = model.looks[k]; name = (look.get('name') or look['type']).split(' (tour: ')[0];   # (the tour gives some parts a copy of their finish)
        own = {**about.get('finishes', {}).get(name, {}), **trial.get(name, {}), **about.get('parts', {}).get(part['name'], {}), **trial.get(part['name'], {})}
        kind = own.get('kind') or guess(look); spec = {**KINDS[kind], **own, 'kind': kind}; key = (k, str(sorted(spec.items(), key=str)))
        if name not in said: said.add(name); print(f'SAY {name}: {kind}' + ('' if own else ' (guessed)'))
        if key not in made: made[key] = make(name, look, spec, mm)
        return made[key]
    return material

"""Cycles versions of the finishes the site draws with shaders (studio-finishes-*.js).
The exhibit GLBs carry no images: carbon weave, wood grain, brushed and cast surfaces are
rebuilt here as nodes, keyed on the material names of the source packages."""
import bpy, json, re


class N:
    """Small helper to write node graphs as expressions."""
    def __init__(self, tree):
        self.t = tree

    def new(self, kind, **inputs):
        n = self.t.nodes.new(kind)
        for k, v in inputs.items():
            if hasattr(n, k) and k not in n.inputs:
                setattr(n, k, v)
            else:
                self.set(n.inputs[k.replace('_', ' ')] if k.replace('_', ' ') in n.inputs else n.inputs[k], v)
        return n

    def set(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], sock)
        else:
            if sock.type == 'RGBA' and isinstance(v, (tuple, list)) and len(v) == 3:
                v = (*v, 1)
            sock.default_value = v

    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        self.set(n.inputs[0], a)
        if b is not None: self.set(n.inputs[1], b)
        if c is not None: self.set(n.inputs[2], c)
        return n.outputs[0]

    def noise(self, vec, scale, detail=4, rough=.55, dist=0, dims='3D'):
        n = self.t.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = dims
        self.set(n.inputs['Vector'], vec)
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        return n.outputs['Fac' if 'Fac' in n.outputs else 0]

    def ramp(self, fac, stops, interp='LINEAR'):
        n = self.t.nodes.new('ShaderNodeValToRGB'); n.color_ramp.interpolation = interp
        self.set(n.inputs[0], fac)
        e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops):
            el.position = p; el.color = (c, c, c, 1) if isinstance(c, (int, float)) else (*c, 1)
        return n.outputs[0]

    def mix(self, fac, a, b, blend='MIX'):
        n = self.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend
        self.set(n.inputs[0], fac); self.set(n.inputs[6], a); self.set(n.inputs[7], b)
        return n.outputs[2]

    def lerp(self, fac, a, b):
        n = self.t.nodes.new('ShaderNodeMapRange'); self.set(n.inputs[0], fac)
        n.inputs[3].default_value = a; n.inputs[4].default_value = b
        return n.outputs[0]

    def scale(self, vec, s):
        n = self.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY'
        self.set(n.inputs[0], vec); n.inputs[1].default_value = s
        return n.outputs[0]

    def bump(self, height, strength=.2, dist=.001, normal=None):
        n = self.t.nodes.new('ShaderNodeBump')
        n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist
        self.set(n.inputs['Height'], height)
        if normal is not None: self.set(n.inputs['Normal'], normal)
        return n.outputs[0]


def principled(mat):
    mat.use_nodes = True
    t = mat.node_tree; t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfPrincipled')
    t.links.new(b.outputs[0], out.inputs[0])
    return N(t), b, out


def triplanar(n, unit):
    """(u, v) of the plane a face looks along, in object space, divided by `unit` metres."""
    co = n.new('ShaderNodeTexCoord').outputs['Object']
    ge = n.new('ShaderNodeNewGeometry')
    tr = n.new('ShaderNodeVectorTransform'); tr.vector_type = 'NORMAL'; tr.convert_from = 'WORLD'; tr.convert_to = 'OBJECT'
    n.set(tr.inputs[0], ge.outputs['Normal'])
    s = n.new('ShaderNodeSeparateXYZ', Vector=n.scale(co, (1 / unit,) * 3)); m = n.new('ShaderNodeSeparateXYZ', Vector=tr.outputs[0])
    ax, ay, az = (n.math('ABSOLUTE', m.outputs[i]) for i in range(3))
    isz = n.math('MULTIPLY', n.math('GREATER_THAN', az, ax), n.math('GREATER_THAN', az, ay))
    isx = n.math('MULTIPLY', n.math('SUBTRACT', 1, isz), n.math('GREATER_THAN', ax, ay))
    x, y, z = s.outputs
    u = n.math('ADD', n.math('MULTIPLY', isx, y), n.math('MULTIPLY', n.math('SUBTRACT', 1, isx), x))
    v = n.math('ADD', n.math('MULTIPLY', isz, y), n.math('MULTIPLY', n.math('SUBTRACT', 1, isz), z))
    return u, v


def twill(n, b, tow=.002, dark=.009, light=.024, rough=.34):
    u, v = triplanar(n, tow)
    a, c = u, v
    i, j = n.math('FLOOR', a), n.math('FLOOR', c)
    over = n.math('LESS_THAN', n.math('FLOORED_MODULO', n.math('SUBTRACT', i, j), 4), 2)
    ha = n.math('ABSOLUTE', n.math('SINE', n.math('MULTIPLY', a, 3.14159))); hc = n.math('ABSOLUTE', n.math('SINE', n.math('MULTIPLY', c, 3.14159)))
    h = n.math('ADD', n.math('MULTIPLY', over, ha), n.math('MULTIPLY', n.math('SUBTRACT', 1, over), hc))
    col = n.mix(over, (dark,) * 3, (light, light * 1.02, light * 1.06))
    n.set(b.inputs['Base Color'], n.mix(n.math('MULTIPLY', n.math('SUBTRACT', 1, h), .6), col, (.002, .002, .002)))
    n.set(b.inputs['Roughness'], n.lerp(over, rough - .06, rough + .12))
    n.set(b.inputs['Normal'], n.bump(h, .35, tow * .12))
    b.inputs['Coat Weight'].default_value = .55; b.inputs['Coat Roughness'].default_value = .16
    b.inputs['Specular IOR Level'].default_value = .5


def wood(n, b, a, c, rough=.5, ring=30, along=(1, 9, 9)):
    co = n.new('ShaderNodeTexCoord').outputs['Object']
    p = n.scale(co, along)
    g = n.noise(p, 9, 7, .62, 1.2); f = n.noise(n.scale(co, (6, 160, 160)), 3, 3)
    k = n.math('ADD', n.math('MULTIPLY', g, .8), n.math('MULTIPLY', f, .25))
    n.set(b.inputs['Base Color'], n.ramp(k, [(.32, a), (.72, c)]))
    n.set(b.inputs['Roughness'], n.lerp(k, rough - .08, rough + .12))
    n.set(b.inputs['Normal'], n.bump(k, .12, .0006))


CLEAR = re.compile(r'acrylic|clear film|film edge|folded seam|bag film', re.I)


def exhibit_material(mat, key, has_color):
    src = mat.get('roomSourceMaterial')
    s = src.to_dict() if hasattr(src, 'to_dict') else (json.loads(src) if isinstance(src, str) else {})
    base = list(s.get('baseColor', [.4, .4, .4, 1]))[:3]
    metal, rough = float(s.get('metalness', 0)), float(s.get('roughness', .5))
    name = s.get('name', mat.name)
    n, b, out = principled(mat)
    co = n.new('ShaderNodeTexCoord').outputs['Object']
    col = tuple(base)
    if has_color:
        vc = n.t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = has_color
        col = n.mix(1, (*base, 1), vc.outputs[0], 'MULTIPLY')
    if s.get('unlit'):
        e = n.new('ShaderNodeEmission'); n.set(e.inputs[0], col); e.inputs[1].default_value = 1.1
        n.t.links.new(e.outputs[0], out.inputs[0]); return
    if 'twill' in name.lower() or name.startswith('Dark carbon steering'):
        return twill(n, b)
    if name == 'Carbon tube': return twill(n, b, .0015)
    if 'Birch plywood' in name and 'edge' not in name:
        return wood(n, b, (.50, .37, .20), (.66, .53, .33), .55)
    if name == 'Dark fingerboard':
        return wood(n, b, (.022, .011, .008), (.055, .026, .017), .5)
    if name == 'Pale neck':
        wood(n, b, (.60, .40, .19), (.74, .53, .27), .34); b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .12; return
    if name == 'Red pearl pickguard':
        k = n.noise(co, 55, 4, .6, 2.5)
        n.set(b.inputs['Base Color'], n.ramp(k, [(.35, (.10, .001, .004)), (.55, (.36, .006, .018)), (.7, (.62, .05, .06))]))
        b.inputs['Roughness'].default_value = .2; b.inputs['Coat Weight'].default_value = .6; b.inputs['Coat Roughness'].default_value = .06; return
    if CLEAR.search(name):
        edge = 'edge' in name.lower() or 'corner' in name.lower()
        gl = n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .04; gl.inputs[0].default_value = (1, 1, 1, 1)
        tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.80, .87, .89, 1) if edge else (.965, .975, .98, 1)
        fr = n.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.49
        m = n.new('ShaderNodeMixShader'); n.set(m.inputs[0], n.math('ADD', fr.outputs[0], .16 if edge else .015, clamp=True)); n.set(m.inputs[1], tr); n.set(m.inputs[2], gl)
        n.t.links.new(m.outputs[0], out.inputs[0]); return
    if 'polypropylene pail' in name or 'HDPE vessel' in name:
        b.inputs['Base Color'].default_value = (.82, .85, .86, 1); b.inputs['Roughness'].default_value = .38
        tl = n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = (.86, .9, .92, 1)
        tr = n.new('ShaderNodeBsdfTransparent')
        m1 = n.new('ShaderNodeMixShader'); m1.inputs[0].default_value = .45; n.set(m1.inputs[1], b); n.set(m1.inputs[2], tl)
        m2 = n.new('ShaderNodeMixShader'); m2.inputs[0].default_value = .14; n.set(m2.inputs[1], m1); n.set(m2.inputs[2], tr)
        n.t.links.new(m2.outputs[0], out.inputs[0]); return
    n.set(b.inputs['Base Color'], col); b.inputs['Metallic'].default_value = metal
    low = name.lower()
    k = n.noise(co, 420, 3, .6)
    if 'ground cast iron' in low or name == 'Bearing steel':
        # turned / ground: concentric marks round the disc's axle (its local X)
        s3 = n.new('ShaderNodeSeparateXYZ', Vector=co)
        r = n.math('SQRT', n.math('ADD', n.math('POWER', s3.outputs[1], 2), n.math('POWER', n.math('SUBTRACT', s3.outputs[2], n.t.nodes.new('ShaderNodeValue').outputs[0]), 2)))
        g = n.noise(co, 60, 3)
        n.set(b.inputs['Roughness'], n.lerp(g, rough - .08, rough + .10)); b.inputs['Anisotropic'].default_value = .5
        return
    if metal > .5:
        g = n.noise(co, 24, 4, .6)
        n.set(b.inputs['Roughness'], n.math('ADD', n.lerp(g, rough - .05, rough + .09), n.lerp(k, -.03, .05)))
        n.set(b.inputs['Normal'], n.bump(k, .05, .0002))
    elif 'print' in low or 'PLA' in name:
        s3 = n.new('ShaderNodeSeparateXYZ', Vector=co)
        axis = 1 if 'front to back' in low else 2
        w = n.math('ABSOLUTE', n.math('SINE', n.math('MULTIPLY', s3.outputs[axis], 3.14159 / .0004)))
        n.set(b.inputs['Roughness'], n.lerp(k, rough - .06, rough + .08)); n.set(b.inputs['Normal'], n.bump(w, .10, .0001))
    elif re.search(r'rubber|tyre|elastomer|bellows|grip', low):
        n.set(b.inputs['Roughness'], n.lerp(k, max(.45, rough - .1), min(1, rough + .1))); n.set(b.inputs['Normal'], n.bump(k, .25, .0004))
    elif re.search(r'webbing|cloth|fabric|tape|strap', low):
        n.set(b.inputs['Normal'], n.bump(n.noise(co, 900, 2), .4, .0005)); b.inputs['Roughness'].default_value = rough
        b.inputs['Sheen Weight'].default_value = .25
    else:
        n.set(b.inputs['Roughness'], n.lerp(k, max(.05, rough - .05), min(1, rough + .06)))
    cc = float(s.get('clearcoat', 0) or 0)
    if name.startswith('Body, white'): cc = .8; b.inputs['Roughness'].default_value = .3
    if cc: b.inputs['Coat Weight'].default_value = cc; b.inputs['Coat Roughness'].default_value = .08
    op = float(s.get('opacity', 1) or 1)
    if op < .99: b.inputs['Alpha'].default_value = op

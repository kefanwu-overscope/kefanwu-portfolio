"""The LiDAR scanner. blender ... -P scanner/scanner.py -- --out <folder> [switches of render.py]. Where the values come from: README.md."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
import trial3 as T, numpy as np
MM = 0.00564567   # the guide rods are 8 mm: 7.98 in this scale

def detail(l, much, name='surfaceDetail'):
    """The site's own fine relief of a slot (scale, depth, stretch), as real relief"""
    s = l.look['source'].get(name) or {}; at = l.vec('MULTIPLY', l.place, tuple(s.get('mappingScale', (1, 1, 1)))); h = l.noise(at, s.get('scale', 100), s.get('detail', 2), s.get('roughness', 0.5)); l.bump(h, much * s.get('bumpDistance', 0.0005) / l.mm); return h
pale = lambda c: tuple(1.25 * (0.65 * x + 0.35 * y) for x, y in zip(c, (0.72, 0.66, 0.55)))   # (the sheet in the photograph is paler than the site's)
def plywood(l):   # the site's own grain: a noise drawn out along the sheet, between its two tones
    p = l.look['source']['procedural']; h = l.noise(l.vec('MULTIPLY', l.place, tuple(p['mappingScale'])), p['scale'], p['detail'], p['roughness']); a, b = p['ramp']
    l.put(l.mix(l.ramp(h, a['position'], b['position'], soft=False), pale(a['color']), pale(b['color'])), l.I['Base Color']); l.bump(h, 0.03)
    pore = l.noise(l.vec('MULTIPLY', l.place, (6, 260, 60)), 1.0, 2, 0.6); l.tint(l.math('SUBTRACT', 1.0, l.math('MULTIPLY', 0.12, l.ramp(pore, 0.58, 0.75))))
def foil(l):   # tape smoothed down by hand: the site's relief, and wide fields that each lean a little their own way
    detail(l, l.spec['relief']); wide = l.noise(l.place, 1 / (16 * l.mm), 2, 0.5); l.bump(wide, l.spec['lean_mm']); l.put(l.math('ADD', l.spec['rough'], l.signed(l.noise(l.vec('MULTIPLY', l.place, (1, 1, 4)), 1 / (9 * l.mm), 3, 0.6), 0.10)), l.I['Roughness'])
def clear(l):
    """A closed sheet of cast acrylic: bends, mirrors, and mirrors inside its cut edges. Light for the parts behind it goes straight through (no caustics are traced)."""
    path = l.new('LightPath'); through = l.new('BsdfTransparent'); through.inputs[0].default_value = (0.93, 0.95, 0.945, 1); mix = l.new('MixShader'); l.put(l.math('MAXIMUM', path.outputs['Is Shadow Ray'], path.outputs['Is Diffuse Ray']), mix.inputs[0]); l.put(l.bsdf.outputs[0], mix.inputs[1]); l.put(through.outputs[0], mix.inputs[2]); l.put(mix.outputs[0], l.out.inputs[0])
    l.put((0.985, 0.995, 0.992, 1), l.I['Base Color'])
    # clear through 6 mm of sheet, grey-green down the length of it: that is why a cut edge is seen on a white page at all. per_mm: what a millimetre takes away
    take = [v / l.mm for v in l.spec['per_mm']]; most = 1.6 * max(take); fog = l.new('VolumeAbsorption'); fog.inputs['Density'].default_value = most; fog.inputs['Color'].default_value = (*(1 - v / most for v in take), 1); l.put(fog.outputs[0], l.out.inputs['Volume'])
def braid(l):   # a woven sleeve: two sets of strands that wind round it against each other, one over, one under
    s = l.new('SeparateXYZ'); l.put(l.attribute('tube', 'Vector'), s.inputs[0]); round_ = l.math('MULTIPLY', l.math('ARCTAN2', s.outputs[1], s.outputs[0]), 16 / 6.283185); far = l.math('DIVIDE', s.outputs[2], 2.2); a, b = l.math('ADD', round_, far), l.math('SUBTRACT', round_, far)
    up = l.math('FLOORED_MODULO', l.math('ADD', l.math('FLOOR', a), l.math('FLOOR', b)), 2.0); arch = lambda x: l.math('SINE', l.math('MULTIPLY', l.math('FRACT', x), 3.14159)); h = l.math('ADD', l.math('MULTIPLY', up, arch(a)), l.math('MULTIPLY', l.math('SUBTRACT', 1.0, up), arch(b))); l.bump(h, 0.35); l.tint(l.math('ADD', 0.55, l.math('MULTIPLY', 0.75, h)))
def printed(l): detail(l, 0.5)
def tubes(model):   # where a dot of the sleeve's net lies: round it (cosine, sine) and along it (mm). The site builds it in rings of 16
    mesh = model.mesh
    def made(k):
        new = k not in model.meshes; me = mesh(k)
        if new and k in want:
            n = len(me.vertices); ring = np.arange(n) // 16; turn = np.arange(n) % 16 * np.pi / 8; p = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3); mid = np.stack([p[ring == r].mean(0) for r in range(ring.max() + 1)]); far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))] / MM
            a = me.attributes.new('tube', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.stack([np.cos(turn), np.sin(turn), far[ring]], 1).astype(np.float32).ravel())
        return me
    want = {p['mesh'] for p in model.frames[0]['parts'] if p['name'].startswith('sleeve_')}; model.mesh = made

KINDS = {'plywood': dict(like='plastic'), 'foil': dict(like='sheet', lean=0, marks=0, cloud=0, relief=0.25, lean_mm=0.10), 'clear sheet': dict(like='acrylic', per_mm=(0.0080, 0.0058, 0.0053)), 'braid': dict(like='rubber', grit=0), 'print': dict(like='printed')}
ABOUT = {'mm': MM, 'finishes': {
    'Birch plywood, face': {'kind': 'plywood', 'rough': 0.62, 'specular': 0.3}, 'Birch plywood, browned beside the laser cut': {'kind': 'plastic', 'rough': 0.62, 'specular': 0.3}, 'Birch plywood, laser-cut edge': {'kind': 'plastic', 'rough': 0.75, 'specular': 0.25},
    'Blue printed part, layers upward': {'kind': 'print', 'rough': 0.42, 'layer': 0.4, 'edge': 0.5, 'specular': 0.3, 'colour': (0.0115, 0.0235, 0.215)}, 'Blue printed back plate, layers front to back': {'kind': 'print', 'rough': 0.42, 'layer': 0.4, 'axis': 'Y', 'colour': (0.0125, 0.0255, 0.235)}, 'Black printed hood': {'kind': 'print', 'rough': 0.42, 'layer': 0.4, 'axis': 'Y', 'edge': 0.6},
    'Clear acrylic, face': {'kind': 'clear sheet'},
    'Copper foil': {'kind': 'foil', 'rough': 0.40}, 'Copper foil, faces that look up': {'kind': 'foil', 'rough': 0.36}, 'Copper foil, inner face': {'kind': 'foil', 'rough': 0.4, 'relief': 0},
    'Polished rod': {'kind': 'turned', 'rough': 0.13, 'marks': 0.15, 'lean': 0.3}, 'Polished rod, upright': {'kind': 'turned', 'rough': 0.13, 'marks': 0.15, 'lean': 0.3}, 'Threaded steel rod': {'kind': 'turned', 'rough': 0.24, 'marks': 0.2},
    'Nickel-plated flange': {'kind': 'turned', 'rough': 0.2, 'marks': 0.4}, 'Bright screws and nuts': {'kind': 'chrome', 'rough': 0.2}, 'Machined aluminium': {'kind': 'turned', 'rough': 0.28}, 'Machined aluminium, darkened in its slits': {'kind': 'turned', 'rough': 0.3}, 'Brass nut': {'kind': 'turned', 'rough': 0.27, 'marks': 0.5},
    'Galvanised steel case': {'kind': 'zinc', 'rough': 0.4, 'colour': (0.50, 0.51, 0.515)}, 'Black motor body': {'kind': 'powder', 'rough': 0.35}, 'Motor laminations': {'kind': 'sheet', 'rough': 0.45, 'marks': 0.5}, 'Black screws': {'kind': 'oxide'},
    'Black rubber': {'kind': 'rubber'}, 'Toothed belt': {'kind': 'rubber'}, 'Black braided sleeve': {'kind': 'braid', 'rough': 0.55}, 'Unlit inside of the box': {'kind': 'plastic', 'rough': 1, 'specular': 0}, 'Sensor lens': {'kind': 'lacquer', 'rough': 0.1},
    'Fan frame, warm grey': {'kind': 'plastic', 'rough': 0.5, 'light': 1.7}, 'Fan rotor, dark grey': {'kind': 'plastic', 'rough': 0.45, 'light': 1.7},
    'Red stop cap': {'kind': 'plastic', 'rough': 0.5}, 'Grey woven strap': {'kind': 'rubber', 'rough': 0.8},
}}
# Larger and nearer to all sides than the shared studio: this model is a cage with parts deep inside it
STUDIO = {'lights': {'over': dict(power=4.2), 'left': dict(power=5.5, wide=1.5), 'right': dict(power=5.5), 'front': dict(turn=-18, rise=28, far=3.2, wide=2.6, tall=1.8, power=3.0, soft=0.7)}, 'sky': dict(down=0.40, level=0.62, up=0.9, behind=0.7)}
SHEETS = ('truss', 'plate_left', 'plate_right')
def scene(s): s.render.film_transparent = True; s.cycles.film_transparent_glass = True; s.cycles.film_transparent_roughness = 0.1; s.cycles.transmission_bounces = 32; s.cycles.glossy_bounces = 32; s.cycles.max_bounces = 48   # (a ray runs down inside a sheet from face to face; with the usual 6 it dies there and the edge is one dead grey)
def page(world, front=0.55, back=1.9):
    """What is seen through the clear sheets, bent in their cut edges: the white page that is really round the object, not the dark part of the studio"""
    t = world.node_tree; out = next(n for n in t.nodes if n.type == 'OUTPUT_WORLD'); sky = out.inputs[0].links[0].from_socket; path, more, one, two, both, white, mix = (t.nodes.new('ShaderNode' + k) for k in ('LightPath', 'Math', 'Math', 'Math', 'Math', 'Background', 'MixShader')); co = t.nodes.new('ShaderNodeTexCoord'); dot = t.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; t.links.new(co.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = next(n for n in t.nodes if n.type == 'VECT_MATH' and n != dot).inputs[1].default_value; r = t.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; t.links.new(dot.outputs['Value'], r.inputs[0])
    for i, v in ((1, -0.35), (2, 0.35), (3, front), (4, back)): r.inputs[i].default_value = v
    t.links.new(r.outputs[0], white.inputs[1])   # (toward the camera's side it is darker: a cut edge shows both, in stripes, as a real one does)
    more.operation = 'GREATER_THAN'; t.links.new(path.outputs['Transmission Depth'], more.inputs[0]); more.inputs[1].default_value = 0.5; one.operation = 'SUBTRACT'; one.inputs[0].default_value = 1; t.links.new(path.outputs['Diffuse Depth'], one.inputs[1]); two.operation = 'MAXIMUM'; t.links.new(one.outputs[0], two.inputs[0]); two.inputs[1].default_value = 0; both.operation = 'MULTIPLY'; t.links.new(more.outputs[0], both.inputs[0]); t.links.new(two.outputs[0], both.inputs[1])
    t.links.new(both.outputs[0], mix.inputs[0]); t.links.new(sky, mix.inputs[1]); t.links.new(white.outputs[0], mix.inputs[2]); t.links.new(mix.outputs[0], out.inputs[0])
if __name__ == '__main__': T.run('scanner', ABOUT, KINDS, {'plywood': plywood, 'foil': foil, 'clear sheet': clear, 'braid': braid, 'print': printed}, STUDIO, scene=scene, model=tubes, sky=page,
    # the site draws a sheet's optics by hand, in strips that lie on it; here the sheet itself is traced. Its faces and its walls ("through") together are one closed body
    hide={f'{s}_{k}' for s in SHEETS for k in ('edge', 'blue', 'glint', 'line')}, closed=[(f'{s}_face', f'{s}_through') for s in SHEETS])

"""One studio for every model. Large soft boxes around the object, seen only as reflections; no floor, no shadow on the page, a clear picture.

A light: where it stands seen from the camera (turn: degrees to the right, 180 is behind the object; rise: degrees up), how far, how wide and
how tall (all three in the model's own radius, so the same studio fits a screw and a racing seat), and how bright. Its edges fade, as a real
soft box's do. `sky`: what the metal mirrors between the boxes, from straight down over the horizon to straight up; it is darker than the
boxes on purpose: bright metal is only seen by what it does not mirror, and its outline stays darker than the white page."""
import bpy, math
import numpy as np
from mathutils import Matrix, Vector

WHITE = {
    'lights': {
        # the large box over the object, a little in front: the broad quiet light on everything that looks up
        'over':  dict(turn=-25, rise=72, far=3.0, wide=4.0, tall=2.4, power=2.3, soft=0.6),
        # a tall one square to the left, reaching far below the object: the long bright streak down every upright shaft. Flat faces that
        # look at the camera mirror the sky in front instead and stay grey
        'left':  dict(turn=-84, rise=-8, far=3.0, wide=1.3, tall=6.0, power=5.0, soft=0.8),
        # its narrow twin to the right: the second streak
        'right': dict(turn=92, rise=-8, far=3.0, wide=0.7, tall=6.0, power=4.5, soft=0.8),
        # a pale card low on the right: lifts what looks down and away
        'card':  dict(turn=50, rise=-28, far=3.0, wide=2.4, tall=1.2, power=0.9, soft=0.5),
    },
    'sky': dict(down=0.30, level=0.48, up=0.80, behind=0.30), 'colour': (1, 1, 1),
}
# A plain picture of the room in the real photograph: bright panels in the ceiling, a pale blue wall, a dark carpet. Only to judge the finishes.
ROOM = {
    'lights': {
        'panel1': dict(turn=-35, rise=60, far=5.5, wide=3.4, tall=1.6, power=9, soft=0.1), 'panel2': dict(turn=60, rise=58, far=5.5, wide=3.4, tall=1.6, power=8, soft=0.1),
        'panel3': dict(turn=170, rise=50, far=6.0, wide=3.4, tall=1.6, power=8, soft=0.1), 'window': dict(turn=-100, rise=18, far=6, wide=3.0, tall=2.6, power=8, soft=0.2),
    },
    'sky': dict(down=0.14, below=0.25, level=0.80, up=0.75, behind=0.6), 'colour': (0.98, 1.0, 1.03),
}

def merge(base, more):
    out = dict(base)
    for k, v in (more or {}).items():
        if v is None: out.pop(k, None)
        else: out[k] = merge(out.get(k, {}), v) if isinstance(v, dict) else v
    return out

def box(name, spec, basis, centre, radius):
    a, e = math.radians(spec['turn']), math.radians(spec['rise']); toward = basis @ Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    at = centre + toward * spec['far'] * radius; z = -toward.normalized(); up = Vector((0, 0, 1)); x = up.cross(z)
    x = x.normalized() if x.length > 1e-3 else (basis @ Vector((1, 0, 0))); y = z.cross(x)
    if spec.get('roll'): x, y = (Matrix.Rotation(math.radians(spec['roll']), 3, z) @ x), (Matrix.Rotation(math.radians(spec['roll']), 3, z) @ y)
    w, h = spec['wide'] * radius / 2, spec['tall'] * radius / 2; me = bpy.data.meshes.new(name); me.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.matrix_world = Matrix.Translation(at) @ Matrix((x, y, z)).transposed().to_4x4(); ob.visible_camera = False; ob.visible_shadow = False
    ma = bpy.data.materials.new(name); ma.use_nodes = True; t = ma.node_tree; t.nodes.clear(); new, link = t.nodes.new, t.links.new
    def math_(op, *v):
        n = new('ShaderNodeMath'); n.operation = op
        for i, k in enumerate(v): (link(k, n.inputs[i]) if hasattr(k, 'links') else setattr(n.inputs[i], 'default_value', k))
        return n.outputs[0]
    uvn = new('ShaderNodeUVMap'); uvn.uv_map = 'uv'; s = new('ShaderNodeSeparateXYZ'); link(uvn.outputs[0], s.inputs[0]); level = None
    for k in (0, 1):   # from the edge inward: 0 to 1 over `soft` of half the box, and a little brighter in the middle as a lamp behind cloth is
        d = math_('SUBTRACT', 1.0, math_('ABSOLUTE', math_('SUBTRACT', math_('MULTIPLY', s.outputs[k], 2.0), 1.0))); r = new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; link(d, r.inputs[0]); r.inputs[2].default_value = max(spec.get('soft', 0.3), 0.01); level = r.outputs[0] if level is None else math_('MULTIPLY', level, r.outputs[0])
    # (toward its edge a box does not go black, it lets the sky behind it through: a black frame would be mirrored as a dark line)
    em = new('ShaderNodeEmission'); em.inputs[0].default_value = (*spec.get('colour', (1, 1, 1)), 1); em.inputs[1].default_value = spec['power']; clear = new('ShaderNodeBsdfTransparent'); cloth = new('ShaderNodeMixShader'); link(level, cloth.inputs[0]); link(clear.outputs[0], cloth.inputs[1]); link(em.outputs[0], cloth.inputs[2])
    # (it shines toward the object only)
    geo = new('ShaderNodeNewGeometry'); mix = new('ShaderNodeMixShader'); link(geo.outputs['Backfacing'], mix.inputs[0]); link(cloth.outputs[0], mix.inputs[1]); link(clear.outputs[0], mix.inputs[2]); link(mix.outputs[0], new('ShaderNodeOutputMaterial').inputs[0])
    me.materials.append(ma); ma.cycles.emission_sampling = 'FRONT'
    return ob

def build(kind, cam, centre, radius, own=None, trial=None):
    spec = merge(merge({'white': WHITE, 'room': ROOM}[kind], own if kind == 'white' else {}), trial); centre = Vector(centre)
    look = cam.matrix_world.to_3x3() @ Vector((0, 0, -1)); flat = Vector((look.x, look.y, 0)); flat = flat.normalized() if flat.length > 1e-3 else Vector((0, 1, 0))
    basis = Matrix((Vector((flat.y, -flat.x, 0)), flat, Vector((0, 0, 1)))).transposed()   # right, away from the camera, up
    for name, light in spec['lights'].items(): box('light ' + name, light, basis, centre, radius)
    world = bpy.data.worlds.new('sky'); bpy.context.scene.world = world; world.use_nodes = True; t = world.node_tree; t.nodes.clear(); new, link = t.nodes.new, t.links.new
    co = new('ShaderNodeTexCoord'); s = new('ShaderNodeSeparateXYZ'); link(co.outputs['Generated'], s.inputs[0]); m = new('ShaderNodeMapRange'); link(s.outputs[2], m.inputs[0]); m.inputs[1].default_value = -1
    ramp = new('ShaderNodeValToRGB'); link(m.outputs[0], ramp.inputs[0]); ramp.color_ramp.interpolation = 'EASE'; e = ramp.color_ramp.elements; c = np.array(spec['colour']); sky = spec['sky']
    e[0].position, e[1].position = 0.0, 1.0; mid = e.new(0.5); e[0].color, mid.color, e[2].color = [(*(c * sky[k]), 1) for k in ('down', 'level', 'up')]
    if 'below' in sky: low = e.new(0.44); low.color = (*(c * sky['below']), 1)
    # (behind the object it is darker: that is what a round part mirrors along its outline, and so the outline stands out from the white page)
    dot = new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; link(co.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = flat; far = new('ShaderNodeMapRange'); far.interpolation_type = 'SMOOTHSTEP'; link(dot.outputs['Value'], far.inputs[0])
    for i, v in ((1, sky.get('from', -0.2)), (2, 0.75), (3, 1.0), (4, sky.get('behind', 0.4))): far.inputs[i].default_value = v
    bg = new('ShaderNodeBackground'); link(ramp.outputs[0], bg.inputs[0]); link(far.outputs[0], bg.inputs[1]); link(bg.outputs[0], new('ShaderNodeOutputWorld').inputs[0]); world.cycles.sampling_method = 'AUTOMATIC'
    return spec

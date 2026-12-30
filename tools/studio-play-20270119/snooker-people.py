# The audience of the snooker theatre, in Blender: people sitting in its seats, seen from round about. Everything is built here by script; no scan, no photograph, nobody's likeness.
# blender -b --factory-startup -P snooker-people.py -- <out folder> [samples] [views, for example 0 1]
# One picture for each view, sixteen people in a row, 0.8 x 1.1 m each (from 0.35 m over the floor they sit on), lit as the theatre lights them: the lamps over the table from in front, the
# cloth's light from below, a little blue from behind. snooker-people-pack.py lays the pictures into one sheet.
import bpy, math, random, sys, os
from mathutils import Vector, noise
argv = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(argv[0]); SAMPLES = int(argv[1]) if len(argv) > 1 else 64; ONLY = [int(a) for a in argv[2:]]; os.makedirs(OUT, exist_ok=True)
VIEWS = [(0, -6), (40, -6), (80, -4), (0, 24), (42, 24), (85, 24), (132, 24), (180, 24)]  # how far they are turned from the viewer; how far one looks down on them (degrees)
WIDE, LOW, HIGH, MANY, PX = .80, .35, 1.45, 16, 320  # a cell, metres; pixels a metre (halved when packed)

bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    S.cycles.device = 'GPU'
except Exception as e: print('no OptiX', e)
S.render.film_transparent = True; S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.max_bounces = 4
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; S.sequencer_colorspace_settings.name = 'Non-Color'  # (linear light, 1.0 is the brightest it can hold)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.45, .62, 1, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .035
R = random.Random(147)

def stuff(name, rough, sheen=0.0, coat=0.0):  # the colour is kept at every corner
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'tint'; m.node_tree.links.new(a.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .45; b.inputs['Coat Weight'].default_value = coat; b.inputs['Specular IOR Level'].default_value = .4; return m
CLOTH, SKINNY, HAIRY, HARD, WOOD = stuff('cloth', .85, .35), stuff('skin', .5), stuff('hair', .5), stuff('hard', .35), stuff('wood', .9)

class Heap:
    def __init__(self): self.v, self.f = [], []
    def add(self, vs, fs): n = len(self.v); self.v += vs; self.f += [tuple(n + i for i in f) for f in fs]
def rod(h, a, b, ra, rb, flat=1.0, sides=16):  # a rounded rod, squeezed from front to back by flat
    a, b = Vector(a), Vector(b); d = (b - a); d = d.normalized() if d.length > 1e-6 else Vector((0, 0, 1)); u = d.orthogonal().normalized(); w = d.cross(u); vs, fs = [], []
    rows = [(a - d * ra * math.cos(q), ra * math.sin(q)) for q in (.05, .4, .8, 1.2, 1.57)] + [(b + d * rb * math.sin(q), rb * math.cos(q)) for q in (0, .4, .8, 1.2, 1.52)]
    for p, r in rows:
        for k in range(sides): t = 2 * math.pi * k / sides; o = u * r * math.cos(t) + w * r * math.sin(t); vs.append((p.x + o.x, p.y + o.y * flat, p.z + o.z))
    for i in range(len(rows) - 1):
        for k in range(sides): fs.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    h.add(vs, fs + [tuple(range(sides))[::-1], tuple(range((len(rows) - 1) * sides, len(rows) * sides))])
def grown(h, paint, material, root, voxel=.011, soft=5, folds=0.0, seed=0):  # the rods grow together into one skin, cloth folds, and every point gets its colour
    me = bpy.data.meshes.new('h'); me.from_pydata(h.v, [], h.f); o = bpy.data.objects.new('h', me); S.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; q = o.modifiers.new('q', 'SMOOTH'); q.factor = .5; q.iterations = soft
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); ns = [v.normal.copy() for v in me.vertices]; cs = []
    for v, n in zip(me.vertices, ns):
        c = v.co.copy(); k = 1
        if folds: f = noise.noise(Vector((c.x * 9 + seed, c.y * 6, c.z * 15 + c.x * 7))) + .55 * noise.noise(Vector((c.x * 20 - seed, c.y * 10, c.z * 34 - c.x * 16))); f = abs(f) * -1.2 + .3; v.co = c + n * folds * f; k = 1 + .3 * f
        t = paint(c); cs += [t[0] * k, t[1] * k, t[2] * k, 1]
    me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', cs); me.materials.clear(); me.materials.append(material); me.shade_smooth(); o = bpy.data.objects.new('part', me); S.collection.objects.link(o); o.parent = root; return o
def box(root, x, y, z, w, d, t, tint, material, r=.02, lean=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.active_object; o.scale = (w, d, t); o.rotation_euler = (lean, 0, 0); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 4
    me = o.data; me.color_attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', list(tint) * 0 + [c for _ in me.vertices for c in (*tint, 1)]); me.materials.append(material); me.shade_smooth(); o.parent = root; return o
def rodh(h, a, b, ra, rb, flat=1.0, sides=16): rod(h, a, b, ra * 1.12, rb * 1.12, flat, sides)  # (of the head)
dark = lambda c, f: tuple(v * f for v in c); mix = lambda a, b, u: tuple(p + (q - p) * u for p, q in zip(a, b))

NAVY, BLACK, CHAR, WHITE, GREY, WINE, OLIVE, BEIGE, SKY, RED, TEAL, BROWN, CREAM, FOREST = (.014, .020, .042), (.011, .011, .013), (.040, .041, .045), (.46, .46, .44), (.115, .118, .122), (.075, .012, .015), (.045, .046, .028), (.19, .155, .11), (.13, .185, .26), (.17, .022, .018), (.022, .065, .075), (.065, .037, .022), (.30, .27, .21), (.018, .045, .028)
SKIN = [(.50, .29, .19), (.40, .22, .13), (.56, .35, .24), (.16, .078, .042), (.28, .145, .08), (.52, .32, .22)]; HAIR = [(.020, .013, .009), (.060, .032, .017), (.24, .15, .07), (.010, .009, .008), (.30, .29, .28), (.11, .045, .018), (.45, .44, .42)]
SEAT = (.010, .016, .042)
# outer cloth, inner cloth, kind: 0 a jumper, 1 an open jacket, 2 a jacket and a tie, 3 an open collar; pose: 0 hands in the lap, 1 arms crossed, 2 a hand at the chin, 3 leaning forward, hands folded, 4 a programme in the hands; hair: 0 short, 1 long, 2 none, 3 a bob, 4 tied up
WHO = [(NAVY, WHITE, 2, 0, 0), (WINE, WINE, 0, 1, 1), (CHAR, WHITE, 1, 2, 2), (BEIGE, WHITE, 1, 3, 0), (BLACK, BLACK, 0, 0, 3), (SKY, SKY, 3, 1, 0), (OLIVE, GREY, 1, 4, 0), (CREAM, CREAM, 0, 0, 4),
       (BLACK, WHITE, 2, 1, 0), (TEAL, WHITE, 1, 2, 1), (GREY, GREY, 0, 3, 2), (RED, RED, 0, 0, 3), (NAVY, SKY, 1, 1, 0), (FOREST, CREAM, 1, 0, 1), (WHITE, WHITE, 3, 4, 0), (BROWN, BEIGE, 1, 2, 0)]
roots = []
for k, (outer, inner, kind, pose, style) in enumerate(WHO):
    root = bpy.data.objects.new(f'who{k}', None); S.collection.objects.link(root); roots.append(root); her = style in (1, 3, 4); big = R.uniform(.93, 1.0) * (.95 if her else 1.02); wide = .90 if her else R.uniform(.98, 1.13); skin, hair = SKIN[(k * 5 + 2) % 6], HAIR[(k * 4 + 1) % 7]; sway = R.uniform(-.03, .03); turn = R.uniform(-.22, .22); nod = R.uniform(-.02, .03); on = -.16 if pose == 3 else 0
    lean = lambda z: on * max(0, (z - .5)) / .7 - .02
    P = lambda a, b, c: ((a * wide + sway * max(0, c - .5)), b * big + lean(c), .47 + (c - .47) * big)
    own = lambda c: Vector(((c.x - sway * max(0, c.z - .5)) / wide, (c.y - lean(c.z)) / big, (c.z - .47) / big + .47))
    h = Heap(); trousers = R.choice([NAVY, BLACK, CHAR, CHAR, dark(BROWN, .7), (.035, .05, .09)])
    for q in (-1, 1): rod(h, P(q * .095, .04, .545), P(q * .125, -.40, .555), .092, .068, .95); rod(h, P(q * .125, -.40, .54), P(q * .13, -.36, .10), .062, .05)
    rod(h, P(-.06, .05, .56), P(.06, .05, .56), .12, .12); grown(h, lambda c: trousers, CLOTH, root, folds=.008, seed=k)
    h, arms = Heap(), Heap()
    rod(h, P(-.05, .05, .60), P(.05, .05, .60), .125, .125, .95); rod(h, P(0, .05, .66), P(0, .045, .80), .155, .150, .78); rod(h, P(-.03, .035, .92), P(.03, .035, .92), .152, .152, .74); rod(h, P(-.135, .035, 1.045), P(.135, .035, 1.045), .064, .064, .95); rod(h, P(-.06, .035, 1.075), P(.06, .035, 1.075), .068, .068, .9)
    if her: rod(h, P(-.07, -.055, .915), P(.07, -.055, .915), .062, .062, .9)
    for q in (-1, 1):
        sh = P(q * .182, .035, 1.035); el = {0: (.255, -.02, .775), 1: (.262, -.085, .80), 2: (.235, -.12, .74), 3: (.245, -.27, .66), 4: (.25, -.08, .77)}[pose]; el = P(q * el[0], el[1], el[2])
        hand = {0: (.06, -.20, .655), 1: (-.10 * q * q, -.19, .86 + .02 * q), 2: (.05, -.125, 1.085) if q == 1 else (-.06, -.17, .70), 3: (.025, -.42, .74), 4: (.09, -.27, .74)}[pose]; hand = P(q * hand[0], hand[1], hand[2])
        rod(h, sh, el, .058, .049); rod(h, el, tuple(Vector(el).lerp(Vector(hand), .84)), .048, .038); rod(arms, tuple(Vector(el).lerp(Vector(hand), .8)), hand, .027, .024); d = (Vector(hand) - Vector(el)).normalized(); rod(arms, hand, tuple(Vector(hand) + d * .06), .032, .034, .75); tip = Vector(hand) + d * .085
        for f in range(4): g = Vector(((f - 1.5) * .016 * q, 0, 0)); rod(arms, tuple(tip + g), tuple(tip + g * 1.2 + d * .04), .0095, .0080, sides=6)
    if kind in (1, 2, 3): rod(h, P(-.052, .035, 1.135), P(.052, .035, 1.135), .036, .036, 1.4)
    def cloth(c):
        q = own(c); front = q.y < .02; v = .012 + max(0, q.z - .80) * .20
        if kind == 2 and front and abs(q.x) < .016 + .010 * (1.1 - q.z) and .7 < q.z < 1.11: return (.16, .012, .02) if k else (.03, .05, .16)
        if kind in (1, 2) and front and abs(q.x) < v * 1.25 and .68 < q.z: return inner
        if kind in (1, 2) and front and abs(q.x) < v * 1.25 + .035 and .74 < q.z: return dark(outer, 1.7)
        if kind in (1, 2) and q.z > 1.13: return inner
        if kind == 3 and front and abs(q.x) < .003 + max(0, q.z - 1.02) * .5: return dark(outer, .5)
        if kind == 0 and q.z > 1.10: return dark(outer, .75)
        return outer
    grown(h, cloth, CLOTH, root, folds=.011, seed=30 + k); grown(arms, lambda c: skin, SKINNY, root, voxel=.0065, soft=3)
    if pose == 4: b = box(root, *P(0, -.33, .80), .20, .012, .15, (.55, .54, .50), HARD, .002, .9)
    ox, oy, oz = P(0, .0, 1.075); oy -= .016 + nod; HB = 1.11 if her else 1.13
    H = lambda a, b, c: (ox + (a * math.cos(turn) - b * math.sin(turn)) * HB, oy + (a * math.sin(turn) + b * math.cos(turn)) * HB, oz + (c - 1.44) * HB)
    # the head: a skull and a soft jaw and nothing more. No eyes, no nose, no mouth: small and out of focus they turn into something frightening, and nobody is to be recognised
    f = Heap(); rod(f, P(0, .04, 1.05), H(0, .012, 1.52), .062, .054); rodh(f, H(0, .012, 1.632), H(0, .010, 1.665), .079, .083, 1.12); rodh(f, H(0, -.016, 1.572), H(0, -.006, 1.64), .056 if her else .061, .074, 1.05)
    for q in (-1, 1): rodh(f, H(q * .080, .014, 1.610), H(q * .082, .016, 1.632), .010, .012, sides=8)
    grown(f, lambda c: skin, SKINNY, root, voxel=.0048, soft=9)
    if style != 2:
        g = Heap(); rodh(g, H(0, .030, 1.665), H(0, .022, 1.688), .091, .090, 1.10)
        for q in (-1, 1): rodh(g, H(q * .070, .035, 1.62), H(q * .066, .02, 1.70), .024, .038); rodh(g, H(q * .02, -.040, 1.725), H(q * .062, -.020, 1.700), .026, .028)
        if style in (1, 3):
            low = 1.42 if style == 1 else 1.55
            for q in (-1, 1): rodh(g, H(q * .082, .020, low), H(q * .080, .015, 1.66), .026, .030); rodh(g, H(q * .045, .070, low - .02), H(q * .04, .06, 1.62), .042, .055); rodh(g, H(q * .066, -.045, 1.69), H(q * .083, -.02, 1.62), .016, .014)
        if style == 4: rodh(g, H(0, .125, 1.70), H(0, .130, 1.715), .040, .038)
        grown(g, lambda c: dark(hair, .75 + .7 * abs(noise.noise(Vector((c.x * 90, c.y * 90, c.z * 12))))), HAIRY, root, voxel=.0055, soft=2, folds=.006, seed=60 + k)
    elif k % 2 == 0:
        g = Heap()
        for q in (-1, 1): rodh(g, H(q * .078, .03, 1.60), H(q * .074, .05, 1.645), .016, .020)
        rodh(g, H(-.05, .088, 1.60), H(.05, .088, 1.60), .026, .026); grown(g, lambda c: hair, HAIRY, root, voxel=.006, soft=2, folds=.004, seed=90 + k)
    # the seat: a padded back in a dark shell, the cushion, two arm rests
    box(root, 0, .205, .70, .50, .085, .50, SEAT, CLOTH, .038, -.13); box(root, 0, .262, .69, .47, .022, .50, dark(BLACK, .8), WOOD, .010, -.13); box(root, 0, -.03, .435, .48, .46, .11, SEAT, CLOTH, .04)
    for q in (-1, 1): box(root, q * .265, -.01, .655, .055, .34, .035, dark(BROWN, .4), WOOD, .014)

def sun(name, up, side, angle, strength, tint):
    l = bpy.data.lights.new(name, 'SUN'); l.energy = strength; l.angle = math.radians(angle); l.color = tint; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o['up'], o['side'] = up, side; return o
LIGHTS = [sun('lamps', 24, 6, 34, 2.4, (1, .90, .74)), sun('cloth', -10, -4, 40, 1.15, (.62, 1, .66)), sun('wash', 48, 190, 22, .95, (.42, .56, 1))]
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; C = bpy.data.objects.new('c', cam); S.collection.objects.link(C); S.camera = C; cam.clip_end = 400; cam.ortho_scale = WIDE * MANY
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = int(WIDE * MANY * PX), int((HIGH - LOW) * PX), 100
for v, (yaw, pitch) in enumerate(VIEWS):
    if ONLY and v not in ONLY: continue
    a, t = math.radians(yaw), math.radians(pitch)
    # everyone stands far behind the last, so that nobody's shadow meets another; the straight view does not show it, only its height has to be made up for
    for k, root in enumerate(roots): deep = 7.0 * (k % 8); root.rotation_euler = (0, 0, a); root.location = ((k - (MANY - 1) / 2) * WIDE, deep, -deep * math.tan(t))
    for o in LIGHTS: o.rotation_euler = (math.radians(90 - o['up']), 0, math.radians(o['side']) + a)
    mid = Vector((0, 0, (LOW + HIGH) / 2)); C.location = mid + Vector((0, -60 * math.cos(t), 60 * math.sin(t))); C.rotation_euler = (math.pi / 2 - t, 0, 0)
    S.render.filepath = os.path.join(OUT, f'view{v}.png'); bpy.ops.render.render(write_still=True); print('view', v)
print('done')

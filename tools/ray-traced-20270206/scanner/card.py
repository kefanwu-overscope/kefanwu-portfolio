"""The scanner's card, second round: cover and the 150 frames of its hover animation.
  blender ... -P scanner/card.py -- <cover|card> --out <folder> [--frames 0-149] [--samples 512] [other switches of render.py]
The model, finishes and studio of scanner.py (trial 3), with the repairs the cover needed and with what 150 frames need. README.md says why for each."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
import scanner as A, trial3 as T, model as M, studio as S, bpy, json
argv = sys.argv[sys.argv.index('--') + 1:]; SET = argv[0]; sys.argv = sys.argv[:sys.argv.index('--') + 1] + argv[1:]
opt = json.loads(os.environ.get('CARD_TRY', '{}')); get = lambda k, v: opt.get(k, v)

# ---- what a sequence needs
run_path = T.runpy.run_path
def same_set(path, **k): sys.argv[3] = SET; return run_path(path, **k)     # (trial3 always opens the set `cover`)
T.runpy = type('R', (), {'run_path': staticmethod(same_set)})
join, joined = T.join, {}
def once(m, keep, other):       # the sheets' meshes are shared by all frames: join each pair one single time
    k = (id(m), keep['mesh'], other['mesh'])
    if k not in joined: join(m, keep, other); joined[k] = True
T.join = once
bounds = M.Model.bounds; M.Model.bounds = lambda self, at: bounds(self, 0)   # the studio is the one of the first picture, whichever frame a run starts with
EYE = []
def tubes(model):               # the woven sleeves bend: every frame has its own mesh of each
    x = model.frames[0]['camera']['matrix']; EYE[:] = (x[12], -x[14], x[13]); A.tubes(model); want = next(c.cell_contents for c in model.mesh.__closure__ if isinstance(c.cell_contents, set)); want |= {p['mesh'] for f in model.frames for p in f['parts'] if p['name'].startswith('sleeve_')}
    rest, made = {}, model.mesh; who = {p['mesh']: p['name'] for f in model.frames for p in f['parts'] if p['name'].startswith('sleeve_')}
    def mesh(k):                # the strands stay where they are on the sleeve while it bends: the lengths along it are those of the first picture
        new = k not in model.meshes; me = made(k)
        if new and k in who:
            n = len(me.vertices); v = A.np.empty(n * 3, A.np.float32); d = me.attributes['tube'].data; d.foreach_get('vector', v); v = v.reshape(-1, 3); home = rest.setdefault(who[k], v[:, 2].copy())
            assert len(home) == n; v[:, 2] = home; d.foreach_set('vector', v.ravel())
        return me
    model.mesh = mesh; [model.mesh(p['mesh']) for p in model.frames[0]['parts'] if p['mesh'] in who]

# ---- repairs
def glow(l, much): l.put(l.now('Base Color'), l.I['Emission Color']); l.I['Emission Strength'].default_value = much   # light of its own colour: stands for the many bounces inside a closed bright case
def foil(l):
    """The stains the site bakes into the foil were made for its flat light. Traced light shades the foil once more, and they turned into burnt bands: here a quarter of them is left."""
    base = l.now('Base Color'); own = l.look['color']; l.put(l.mix(1.0, tuple(own), l.mix(l.spec['clean'], l.attribute('tint', 'Color'), l.spec['cast']), 'MULTIPLY'), l.I['Base Color']); A.foil(l); glow(l, l.spec['glow'])
def plywood(l): A.plywood(l); glow(l, l.spec['glow'])
def lit(l): glow(l, l.spec['glow'])
make = T.F.make
def quiet_in_edges(name, look, spec, mm):
    """Whatever is mirrored inside a clear sheet's cut edge (a ray that went in and came out another way) is mostly washed out to a pale grey, or the edges are full of loud blue
    and black dashes. Seen straight through the sheet, a part looks as it is."""
    material = make(name, look, spec, mm)
    if spec['kind'] == 'clear sheet': return material
    l = T.Look(material, look, spec, mm); p = l.new('LightPath'); geo = l.new('NewGeometry'); straight = l.vec('DOT_PRODUCT', geo.outputs['Incoming'], l.vec('NORMALIZE', l.vec('SUBTRACT', tuple(EYE), geo.outputs['Position'])), out=1)
    edge = l.math('MULTIPLY', l.math('GREATER_THAN', p.outputs['Transmission Depth'], 0.5), l.ramp(straight, 0.90, 0.985, 1.0, 0.0))
    pale = l.new('Emission'); pale.inputs[0].default_value = (0.95, 0.98, 1, 1); pale.inputs[1].default_value = get('pale', 0.75); mix = l.new('MixShader'); l.put(l.math('MULTIPLY', edge, get('mute', 0.75)), mix.inputs[0])
    # (the copper stands close behind the supply, whose back is painted black in the model; mirrored in satin foil that was a dark smear along the supply's top)
    if name in ('Galvanised steel case', 'Unlit inside of the box'): dim = l.new('Emission'); dim.inputs[0].default_value = (0.62, 0.48, 0.40, 1); dim.inputs[1].default_value = get('backlight', 0.6); first = l.new('MixShader'); l.put(l.math('MULTIPLY', p.outputs['Is Glossy Ray'], get('back', 0.7)), first.inputs[0]); l.put(l.out.inputs[0].links[0].from_socket, first.inputs[1]); l.put(dim.outputs[0], first.inputs[2]); l.put(first.outputs[0], l.out.inputs[0])
    shown = l.out.inputs[0].links[0].from_socket; l.put(shown, mix.inputs[1]); l.put(pale.outputs[0], mix.inputs[2]); l.put(mix.outputs[0], l.out.inputs[0]); return material
T.F.make = quiet_in_edges
KINDS = {**A.KINDS, 'lit': dict(like='plastic', glow=1.0), 'plywood': dict(like='plastic', glow=0), 'foil': {**A.KINDS['foil'], 'clean': get('clean', 0.88), 'cast': (0.95, 0.90, 0.86), 'glow': get('foilglow', 0.03), 'lean_mm': get('lean', 0.02), 'relief': get('relief', 0.15)}}
ABOUT = A.ABOUT; F = ABOUT['finishes']
F['Copper foil']['rough'] = get('foilrough', 0.48)
F['Birch plywood, laser-cut edge']['light'] = 1.8
F['Birch plywood, face']['glow'] = get('plyglow', 0.35)
F['Fan frame, warm grey']['light'] = get('fan', 3.0)
F['Fan rotor, dark grey']['light'] = get('rotor', 1.9)
F['Red stop cap']['light'] = get('red', 1.7)
F['Dark green circuit board'] = {'kind': 'lit', 'rough': 0.5, 'light': get('board', 2.2), 'glow': 1.0}
F['Copper winding'] = {'kind': 'lit', 'rough': 0.5, 'light': get('coil', 1.6), 'glow': 1.0}
F['Dark blue component'] = {'kind': 'lit', 'rough': 0.4, 'light': get('cap', 2.0), 'glow': 1.0}
KINDS['clear sheet'] = {**KINDS['clear sheet'], 'per_mm': tuple(v * get('tint', 0.7) for v in KINDS['clear sheet']['per_mm'])}
def scene(s): A.scene(s); c = s.cycles; c.transmission_bounces = c.glossy_bounces = get('bounces', 40); c.max_bounces = get('bounces', 40) + 8; c.adaptive_threshold = get('threshold', 0.005); c.adaptive_min_samples = 128
T.run('scanner', ABOUT, KINDS, {'plywood': plywood, 'foil': foil, 'clear sheet': A.clear, 'braid': A.braid, 'print': A.printed, 'lit': lit}, A.STUDIO, scene=scene, model=tubes, sky=A.page,
    hide={f'{s}_{k}' for s in A.SHEETS for k in ('edge', 'blue', 'glint', 'line')}, closed=[(f'{s}_face', f'{s}_through') for s in A.SHEETS])

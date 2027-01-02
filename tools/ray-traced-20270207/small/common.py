"""Shared by the cards pool, lineFollower and education. Runs the shared trial3.py / render.py for any set (cover or card), with the studio of the first picture for every frame.
blender ... -P <key>/card.py -- <cover|card> --out <folder> [switches of render.py]"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
argv = sys.argv[sys.argv.index('--') + 1:]; SET = argv[0]; sys.argv = sys.argv[:sys.argv.index('--') + 1] + argv[1:]
import trial3 as T, model as M, tone, numpy as np, bpy
run_path = T.runpy.run_path
def same_set(path, **k): sys.argv[3] = SET; return run_path(path, **k)
T.runpy = type('R', (), {'run_path': staticmethod(same_set)})
join, joined = T.join, {}
def once(m, keep, other):
    k = (id(m), keep['mesh'], other['mesh'])
    if k not in joined: join(m, keep, other); joined[k] = True
T.join = once
bounds = M.Model.bounds; M.Model.bounds = lambda self, at: bounds(self, 0)
opt = json.loads(os.environ.get('CARD_TRY', '{}')); get = lambda k, v: opt.get(k, v)

def light_for(rgb):
    """The light that the page's tone curve turns into this 8 bit colour."""
    want = np.array(rgb) / 255; want = np.where(want <= 0.04045, want / 12.92, ((want + 0.055) / 1.055) ** 2.4); x = np.maximum(want, 1e-3)
    for _ in range(4000): x = np.clip(x + 0.3 * (want - tone.aces(x[None])[0]), 1e-5, 20)
    return tuple(float(v) for v in x)
def ink(l):   # drawn, not built: the same flat colour as on the page, whatever the light
    e = l.new('Emission'); e.inputs[0].default_value = (*light_for(l.spec['page']), 1); clear = l.new('BsdfTransparent'); mix = l.new('MixShader'); mix.inputs[0].default_value = l.look.get('opacity') if l.look.get('opacity') is not None else 1
    l.put(clear.outputs[0], mix.inputs[1]); l.put(e.outputs[0], mix.inputs[2]); l.put(mix.outputs[0], l.out.inputs[0])
def glow(l):   # the many bounces between bright parts
    l.put(l.now('Base Color'), l.I['Emission Color']); l.I['Emission Strength'].default_value = l.spec['glow']
def clear(l):
    """A closed sheet of cast acrylic (as the scanner's): bends, mirrors, darker down its length; light for the parts behind goes straight through."""
    path = l.new('LightPath'); through = l.new('BsdfTransparent'); through.inputs[0].default_value = (0.95, 0.965, 0.96, 1); mix = l.new('MixShader'); l.put(l.math('MAXIMUM', path.outputs['Is Shadow Ray'], path.outputs['Is Diffuse Ray']), mix.inputs[0]); l.put(l.bsdf.outputs[0], mix.inputs[1]); l.put(through.outputs[0], mix.inputs[2]); l.put(mix.outputs[0], l.out.inputs[0])
    l.put((0.985, 0.995, 0.992, 1), l.I['Base Color']); take = [v / l.mm for v in l.spec['per_mm']]; most = 1.6 * max(take); fog = l.new('VolumeAbsorption'); fog.inputs['Density'].default_value = most; fog.inputs['Color'].default_value = (*(1 - v / most for v in take), 1); l.put(fog.outputs[0], l.out.inputs['Volume'])
def film(l):
    """Clear acrylic that the site draws as faces: what is behind it stays where it is and is seen through a little of the sheet's own tint (the site's numbers), and the face mirrors the lamps (Fresnel)."""
    f = l.look['source']['finish']['film']; line = lambda h: tuple(((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (1, 3, 5)); geo = l.new('NewGeometry'); face = l.spec['mirror'] > 0
    tint = l.new('Emission'); tint.inputs[0].default_value = (*light_for([int(f['tint'][i:i + 2], 16) for i in (1, 3, 5)]), 1); through = l.new('BsdfTransparent'); body = l.new('MixShader'); body.inputs[0].default_value = f['wall'] * l.spec['much']; l.put(through.outputs[0], body.inputs[1]); l.put(tint.outputs[0], body.inputs[2]); shown = body.outputs[0]
    if face:
        bend = l.new('Fresnel'); bend.inputs[0].default_value = 1.49; gloss = l.new('BsdfAnisotropic'); gloss.inputs['Roughness'].default_value = 0.06; mix = l.new('MixShader'); l.put(l.math('MULTIPLY', l.spec['mirror'], l.math('MULTIPLY', bend.outputs[0], l.math('SUBTRACT', 1.0, geo.outputs['Backfacing']))), mix.inputs[0]); l.put(shown, mix.inputs[1]); l.put(gloss.outputs[0], mix.inputs[2]); shown = mix.outputs[0]
    path = l.new('LightPath'); only = l.new('MixShader'); l.put(path.outputs['Is Camera Ray'], only.inputs[0]); l.put(l.new('BsdfTransparent').outputs[0], only.inputs[1]); l.put(shown, only.inputs[2]); l.put(only.outputs[0], l.out.inputs[0])   # (seen from elsewhere, and for the light, it is not there)
def creased(l):   # foil shrunk round a pack: wide soft folds with a few sharp ones
    wide = l.noise(l.vec('MULTIPLY', l.place, (1, 0.45, 1)), 1 / (9 * l.mm), 2, 0.5); l.bump(wide, l.spec['depth']); fold = l.math('ABSOLUTE', l.signed(l.noise(l.vec('MULTIPLY', l.place, (1, 0.4, 1)), 1 / (11 * l.mm), 1, 0.4), 1.0)); l.bump(l.ramp(fold, 0.0, 0.12), l.spec['depth'] * 0.16)
def rolled(l):   # sheet as it comes from the mill: fine lines one way, very shallow waves
    line = l.noise(l.vec('MULTIPLY', l.place, tuple(l.spec['way'])), 1 / l.mm, 3, 0.6); l.tint(l.math('ADD', 1.0, l.signed(line, l.spec['tone_']))); l.bump(line, 0.004); l.bump(l.noise(l.place, 1 / (60 * l.mm), 1, 0.5), l.spec['wave'])
def grain(l):  # wood along the neck
    line = l.noise(l.vec('MULTIPLY', l.place, (0.04, 1, 1)), 1 / (1.6 * l.mm), 4, 0.6); l.tint(l.math('ADD', 1.0, l.signed(line, l.spec['show']))); l.bump(line, l.spec.get('pore', 0))
def hammered(l):  # copper tape pressed down by hand
    l.bump(l.noise(l.place, 1 / (6 * l.mm), 3, 0.55), l.spec['depth']); l.put(l.math('ADD', l.spec['rough'], l.signed(l.noise(l.place, 1 / (10 * l.mm), 2, 0.5), 0.1)), l.I['Roughness'])
KINDS = {'film': dict(like='plastic', much=1.0, mirror=0.0), 'ink': dict(like='plastic', page=(90, 100, 110)), 'lit': dict(like='plastic', glow=0.3), 'clear sheet': dict(like='acrylic', per_mm=(0.0056, 0.0040, 0.0037)), 'creased': dict(like='sheet', lean=0, marks=0, cloud=0, depth=0.8),
    'rolled': dict(like='sheet', lean=0.35, marks=0, cloud=0.08, way=(0.02, 1, 1), tone_=0.10, wave=0.25), 'wood': dict(like='lacquer', show=0.16), 'copper': dict(like='sheet', lean=0, marks=0, cloud=0, depth=0.18)}
PATTERN = {'film': film, 'ink': ink, 'lit': glow, 'clear sheet': clear, 'creased': creased, 'rolled': rolled, 'wood': grain, 'copper': hammered}
def scene(s): c = s.cycles; c.transmission_bounces = c.glossy_bounces = 24; c.max_bounces = 32; c.transparent_max_bounces = 32
def run(key, about, studio, kinds=None, patterns=None, **more):
    path = os.path.join(os.path.dirname(HERE), key, 'gain.json')      # calibrate.py: what each finish's colour is multiplied by, so that its shade under this light is today's
    if os.path.exists(path):
        own = {m['name']: m['color'] for m in json.load(open(f'{os.path.dirname(HERE)}/pkg/{key}/cover/model.json', encoding='utf8'))['materials']}
        for name, g in json.load(open(path)).items(): f = about['finishes'].setdefault(name, {}); f['colour'] = tuple(float(min(0.92 if f.get('kind') != 'ink' else 1, c * k)) for c, k in zip(f.get('colour') or own[name], g)); f.pop('light', None)
    T.run(key, about, {k: dict(v) for k, v in {**KINDS, **(kinds or {})}.items()}, {**PATTERN, **(patterns or {})}, studio, scene=scene, **more)

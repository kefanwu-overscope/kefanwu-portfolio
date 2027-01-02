"""The jA/Cket card. blender -b -P jacket/jacket.py -- <cover|card> --out <folder> ... (common.py has the switches).
film: the half-transparent white walls. The site's numbers (finish.film: wall, most, tint, edge) say how much of the page a wall lets through at which angle; what it holds back is traced
as cloth that scatters light to both sides, under a soft gloss. As on the site, only the side toward the viewer is drawn; of the far side a little stays."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
lin = lambda h: tuple(((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))
def film(l):
    f = (l.look['source'].get('finish') or {}).get('film') or {}; k = l.spec; get = lambda n, d: k.get('film_' + n, f.get(n, d)); wall, most, gloss = get('wall', .3), get('most', .86), get('gloss', 1)
    crease = (l.look['source'].get('finish') or {}).get('creased')
    if crease:
        for size, deep in ((crease['size'], 1.0), (crease['size'] * .37, k['small'])):
            n = l.noise(l.place, 1 / (size * l.mm), 1, .5); ridge = l.math('SUBTRACT', 1.0, l.math('SQRT', l.math('ADD', l.math('POWER', l.math('SUBTRACT', l.math('MULTIPLY', n, 2.0), 1.0), 2.0), k['round']))); l.bump(l.math('ADD', l.math('MULTIPLY', ridge, k['fold']), n), crease['depth'] * deep * k['crease'])
    geo = l.new('NewGeometry'); facing = l.math('ABSOLUTE', l.vec('DOT_PRODUCT', geo.outputs['Normal'], geo.outputs['Incoming'], out=1)); steep = l.math('POWER', l.math('SUBTRACT', 1.0, facing), 1.6)
    body = l.math('MINIMUM', most, l.math('SUBTRACT', 1.0, l.math('POWER', 1.0 - wall, l.math('DIVIDE', 1.0, l.math('MAXIMUM', facing, .06)))))
    tint = l.mix(steep, lin(f.get('tint', '#d3dade')), lin(f.get('edge', '#8d9aa3'))); tint = l.vec('SCALE', tint, k['bright']); l.put(tint, l.I['Base Color'])
    back = l.new('BsdfTranslucent'); l.put(tint, back.inputs[0]); l.put(l.now('Normal'), back.inputs[1]); cloth = l.new('MixShader'); cloth.inputs[0].default_value = k['through']; l.put(l.bsdf.outputs[0], cloth.inputs[1]); l.put(back.outputs[0], cloth.inputs[2])
    clear = milky(l, geo, k); wallmix = l.new('MixShader'); far = l.math('SUBTRACT', 1.0, l.math('MULTIPLY', geo.outputs['Backfacing'], 1 - k['far'])); l.put(l.math('MULTIPLY', body, far), wallmix.inputs[0]); l.put(clear.outputs[0], wallmix.inputs[1]); l.put(cloth.outputs[0], wallmix.inputs[2])
    shine = l.new('BsdfAnisotropic'); shine.inputs['Color'].default_value = (1, 1, 1, 1); shine.inputs['Roughness'].default_value = k['shine_rough']; l.put(l.now('Normal'), shine.inputs['Normal']); fr = l.new('Fresnel'); fr.inputs[0].default_value = 1.45; l.put(l.now('Normal'), fr.inputs[1]); top = l.new('MixShader')
    l.put(l.math('MULTIPLY', l.math('MULTIPLY', fr.outputs[0], far), k['shine']), top.inputs[0]); l.put(wallmix.outputs[0], top.inputs[1]); l.put(shine.outputs[0], top.inputs[2]); l.put(top.outputs[0], l.out.inputs[0])
def milky(l, geo, k):
    """What shows through the wall, a little blurred as through limp film (the site's `soft`): for the eye's own rays and the near side only; light and the far side pass straight."""
    straight = l.new('BsdfTransparent')
    if not k['blur']: return straight
    bent = l.new('BsdfRefraction'); bent.inputs['Roughness'].default_value = k['blur']; bent.inputs['IOR'].default_value = 1.06; bent.inputs['Color'].default_value = (1, 1, 1, 1); path = l.new('LightPath'); mix = l.new('MixShader')
    l.put(l.math('MULTIPLY', path.outputs['Is Camera Ray'], l.math('SUBTRACT', 1.0, geo.outputs['Backfacing'])), mix.inputs[0]); l.put(straight.outputs[0], mix.inputs[1]); l.put(bent.outputs[0], mix.inputs[2]); return mix
def cloth(l): l.bump(l.noise(l.place, 1 / (2.2 * l.mm), 2, .6), .10); l.bump(l.noise(l.place, 1 / (38 * l.mm), 2, .5), .8)
def grain(l): l.bump(l.noise(l.vec('MULTIPLY', l.place, tuple(l.look['source']['surfaceDetail']['mappingScale'])), l.look['source']['surfaceDetail']['scale'], 2, .55), .02)
def lit(l): l.put(l.now('Base Color'), l.I['Emission Color']); l.I['Emission Strength'].default_value = .35   # the bounces inside the dark red funnel, so that it shows between the fan's blades as on the site
def ply(l): p = l.look['source']['procedural']; h = l.noise(l.vec('MULTIPLY', l.place, tuple(p['mappingScale'])), p['scale'], p['detail'], p['roughness']); a, b = p['ramp'][0], p['ramp'][-1]; l.put(l.mix(l.ramp(h, a['position'], b['position'], soft=False), a['color'], b['color']), l.I['Base Color'])
M, P = lambda r, **k: {'kind': 'sheet', 'rough': r, 'marks': .2, 'lean': .25, **k}, lambda r, **k: {'kind': 'plastic', 'rough': r, 'edge': .6, **k}
ABOUT = {'mm': 0.008, 'exposure': 1.0, 'finishes': {
    'Translucent white shell': {'kind': 'film', 'film_wall': .24, 'film_most': .80, 'blur': .25, 'crease': 2.1, 'shine': 1.5, 'shine_rough': .22, 'bright': 1.08, 'through': .6}, 'Translucent white hood': {'kind': 'film', 'film_wall': .72, 'crease': 2.0, 'shine': 1.4, 'shine_rough': .18, 'bright': 1.15}, 'Clear heater tube': {'kind': 'film', 'shine': 1, 'shine_rough': .08}, 'Clear hose': {'kind': 'film', 'film_wall': .12, 'film_most': .7, 'shine': 1, 'shine_rough': .08}, 'Water': {'kind': 'film', 'film_wall': .12, 'film_most': .5, 'shine': 0},
    'Dark green backpack fabric': {'kind': 'cloth', 'light': 1.5}, 'Black backpack fabric': {'kind': 'cloth', 'light': 1.3}, 'Backpack straps': {'kind': 'cloth', 'light': 1.5}, 'Backpack piping and zips': P(.5), 'White ribbed trim': {'kind': 'rubber', 'grit': 0, 'rough': .7}, 'Light strip, off': P(.35),
    'Gloss black hose film': {'kind': 'lacquer', 'rough': .4, 'specular': .12, 'coat': .7, 'coat_rough': .09, 'light': 1.6, 'edge': 1.0}, 'Hose clamp steel': M(.28), 'Clamp steel': M(.28), 'Birch plywood': {'kind': 'ply', 'rough': .6, 'specular': .3}, 'Plywood, laser-cut edge': P(.8, specular=.2), 'Plywood, laser-cut edge, lighter plies': P(.8, specular=.2),
    'Radiator, black paint': P(.4), 'Radiator fins': P(.5), 'Radiator, flat tubes': P(.5), 'Black heatsink': {'kind': 'anodised', 'grit': 0}, 'Black heatsink, fin ends': {'kind': 'anodised', 'grit': 0}, 'Milled aluminum': M(.32, colour=(.68, .69, .70)), 'Milled aluminum, floor of the channels': M(.36), 'Bare sheet steel': M(.32, colour=(.15, .155, .16)), 'Bare steel bracket': M(.38, colour=(.45, .46, .47)),
    'Dark red print': {'kind': 'lit', 'rough': .45, 'light': 1.25}, 'Black print': P(.45), 'Black plastic': P(.4), 'Black screws': {'kind': 'oxide'}, 'Plated fitting': M(.2), 'Brass screws': M(.3), 'Heating coil': M(.35), 'Battery case': P(.45, specular=.12), 'Battery lid': P(.38, specular=.3)},
  'studio': {'lights': {'over': dict(power=5.5), 'left': dict(power=9, wide=1.1), 'right': dict(power=8), 'front': dict(turn=-18, rise=28, far=3.2, wide=2.6, tall=1.8, power=1.7, soft=0.8)}, 'sky': dict(down=0.28, level=0.48, up=0.72, behind=0.38)}}
def scene(s): s.cycles.film_transparent_glass = True; s.cycles.film_transparent_roughness = 1.0; s.cycles.transmission_bounces = 24; s.cycles.max_bounces = 24
common.main('jacket', {'scene': scene, 'about': ABOUT, 'kinds': {'film': dict(like='plastic', edge=.3, rough=.55, specular=.2, blur=0, round=.06, fold=.35, small=.15, crease=1.0, through=.35, far=.12, shine=.8, shine_rough=.24, bright=1.12), 'cloth': dict(like='rubber', rough=.78, grit=0, edge=.8, fuzz=.35, specular=.3), 'ply': dict(like='plastic'), 'lit': dict(like='plastic', edge=.6)}, 'patterns': {'film': film, 'cloth': cloth, 'ply': ply, 'lit': lit}, 'plain': ('Hose, cool side', 'Hose, warm side')})

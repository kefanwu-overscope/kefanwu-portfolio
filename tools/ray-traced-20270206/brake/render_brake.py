"""The brake (key brakeSim) through the shared ray tracing pipeline: cover and card frames. Imports model, finishes, studio and tone unchanged.
  blender -b --factory-startup -P brake/render_brake.py -- <set: cover|card> --out <folder> [--frames 0-149] [--size 1280x854] [--samples 256] [--set path=value ...]
Three things of this card that the shared render.py does not know:
  fade   the near half of the caliper goes pale. Each such frame is rendered twice, with it and without it, and mixed in the page's own colours, as the site mixes
         it: only its front shows, never its inner walls, and its shadow on the disc goes with it instead of switching off.
  heat   the disc takes the card's colours (card.mjs: warmAt, RAMP). The site paints them over the finished picture; here the iron itself takes the colour, so that it
         keeps its light, its ground lines and its reflections in the hub.
  faded finishes  the exporter lists one finish per opacity: they are folded back into one, so that nothing is built anew while frames follow each other."""
import bpy, json, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT)
import model as M, finishes as F, studio as S, tone as T
args = sys.argv[sys.argv.index('--') + 1:]; set_ = args[0]
flag = lambda name, default=None: args[args.index('--' + name) + 1] if '--' + name in args else default
on = lambda name: '--' + name in args
clamp = lambda v: max(0.0, min(1.0, v))
def soft(t, a, b): u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u)

def setting():
    about = json.load(open(HERE + '/brake.json', encoding='utf8'))
    for k, a in enumerate(args):          # --set studio.lights.over.power=3
        if a == '--set':
            path, value = args[k + 1].split('=', 1); at = about; *way, last = path.split('/')
            for p in way: at = at.setdefault(p, {})
            at[last] = json.loads(value)
    return about

def fold(m):
    """One finish however pale; gives the opacity of the pale parts for each frame."""
    first, same, pale = {}, {}, []
    for k, look in enumerate(m.looks):
        name = look['name']; first.setdefault(name, k); same[k] = first[name]
    for f in m.frames:
        o = [m.looks[l].get('opacity', 1) for p in f['parts'] for l in p['looks']]; f['pale'] = {p['name'] for p in f['parts'] if m.looks[p['looks'][0]].get('opacity', 1) < 1}; f['fade'] = min(o)
        for p in f['parts']: p['looks'] = [same[l] for l in p['looks']]
    for k in first.values(): m.looks[k]['opacity'] = 1; m.looks[k]['transparent'] = False
    return {name for f in m.frames for name in f['pale']}

linear = lambda h: [((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in (int(h[i:i + 2], 16) for i in (1, 3, 5))]
def heat(t, spec):
    """card.mjs: how warm the disc is at t (0 to 1), its colour and how much of it lies on the iron."""
    warm = soft(t, .32, .60) * (1 - soft(t, .64, .97)); ramp = ['#cbd6d9', '#e6d7d2', '#e6b1a9', '#da7b7a', '#c54c60']; x = warm * (len(ramp) - 1); i = min(len(ramp) - 2, int(x))
    at = lambda h: np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)], float); c = at(ramp[i]) + (at(ramp[i + 1]) - at(ramp[i])) * (x - i)
    return min(1.0, 1.6 * warm), linear('#%02x%02x%02x' % tuple(int(round(v)) for v in c))

def dyed(material, spec, knobs):
    """The iron's colour and metal, each mixed toward the heat's by one knob for all of the disc."""
    t = material.node_tree; bsdf = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); own = bsdf.inputs['Base Color'].links[0].from_socket
    amount = t.nodes.new('ShaderNodeValue'); colour = t.nodes.new('ShaderNodeRGB'); amount.outputs[0].default_value = 0
    grey = t.nodes.new('ShaderNodeVectorMath'); grey.operation = 'DOT_PRODUCT'; t.links.new(own, grey.inputs[0]); grey.inputs[1].default_value = [v / spec['iron'] for v in (.2126, .7152, .0722)]   # the iron's own pattern, 1 on average
    worn = t.nodes.new('ShaderNodeVectorMath'); worn.operation = 'SCALE'; t.links.new(colour.outputs[0], worn.inputs[0]); t.links.new(grey.outputs['Value'], worn.inputs['Scale'])
    mix = t.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; t.links.new(amount.outputs[0], mix.inputs[0]); t.links.new(own, mix.inputs[6]); t.links.new(worn.outputs[0], mix.inputs[7]); t.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    metal = t.nodes.new('ShaderNodeMapRange'); t.links.new(amount.outputs[0], metal.inputs[0]); metal.inputs[3].default_value = bsdf.inputs['Metallic'].default_value; metal.inputs[4].default_value = spec['metal']; t.links.new(metal.outputs[0], bsdf.inputs['Metallic'])
    knobs.append((amount, colour, spec['light']))

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; scene.render.engine = 'CYCLES'; c = scene.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; started = time.time(); out = flag('out', HERE); os.makedirs(out, exist_ok=True); about = setting()
    m = M.Model(f'{ROOT}/pkg/brakeSim/{set_}'); pale = fold(m); frames = [n for r in flag('frames', '0').split(',') for n in range(int(r.split('-')[0]), int(r.split('-')[-1]) + 1)]
    for look in m.looks:              # (the site's ground lines and jet streaks, with this folder's strength)
        for k, v in about.get('patterns', {}).items():
            own = (look.get('source', {}).get('finish') or {}).get(k)
            if own: own.update(v)
    # as render.py sets Cycles up
    c.seed = 7; c.use_animated_seed = False; scene.render.film_transparent = True; scene.render.use_persistent_data = True; scene.render.dither_intensity = 0
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 12, 4, 6, 10, 16; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = 0.3
    c.samples = int(flag('samples', 1024)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.005; c.adaptive_min_samples = 64; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5
    c.use_denoising = not on('raw'); c.denoiser = 'OPTIX'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    library = F.library(m, about, {}); knobs, seen = [], set()
    def material(look, part, mesh):
        ma = library(look, part, mesh); name = m.looks[look]['name']
        if name in about['heat'] and ma.name not in seen: seen.add(ma.name); dyed(ma, about['heat'][name], knobs)
        return ma
    size = flag('size'); first = m.frames[frames[0]]; width, height = map(int, size.split('x')) if size else (first['size']['width'], first['size']['height']); low, high = m.bounds(0)
    def shoot(label):
        r = scene.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '32'; r.image_settings.exr_codec = 'ZIP'; r.filepath = f'{out}/{label}.exr'
        bpy.context.view_layer.update(); t0 = time.time(); bpy.ops.render.render(write_still=True); took = time.time() - t0
        image = bpy.data.images.load(r.filepath); image.colorspace_settings.name = 'Non-Color'; image.alpha_mode = 'CHANNEL_PACKED'; w, h = image.size; x = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(x); bpy.data.images.remove(image); os.remove(r.filepath)
        return T.page(x.reshape(h, w, 4)[::-1], 'site', about.get('exposure', 1)).astype(np.float32) / 255, took
    for turn, n in enumerate(frames):
        frame = m.pose(n, material); cam = M.camera(frame['camera'], width, height)
        if turn == 0: S.build('white', cam, (low + high) / 2, float(np.linalg.norm(high - low)) / 2, about.get('studio', {}), {})
        amount, colour = heat(n / 149, about) if set_ == 'card' else (0, [0, 0, 0])
        for a, rgb, light in knobs: a.outputs[0].default_value = amount; rgb.outputs[0].default_value = (*(min(1, light * v) for v in colour), 1)
        picture, took = shoot(frame['label']); o = frame['fade']
        if o < 0.9995:
            gone = [ob for key, ob in m.objects.items() if key[0] in pale and not ob.hide_render]
            for ob in gone: ob.hide_render = True
            other, more = shoot(frame['label'] + '-without'); took += more; a = o * picture[..., 3:] + (1 - o) * other[..., 3:]
            picture = np.concatenate([(o * picture[..., :3] * picture[..., 3:] + (1 - o) * other[..., :3] * other[..., 3:]) / np.maximum(a, 1e-4), a], -1)
        T.write(f"{out}/{frame['label']}.png", (np.clip(picture, 0, 1) * 255 + 0.5).astype(np.uint8))
        print(f"RENDERED {frame['label']} {width}x{height} {took:.2f} s, heat {amount:.2f}, caliper {o:.2f} ({turn + 1} of {len(frames)}; {time.time() - started:.1f} s since the start)", flush=True)
main()

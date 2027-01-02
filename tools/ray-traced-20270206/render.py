"""Renders a model the site's exporter wrote, with Cycles.
  blender -b --factory-startup -P render.py -- <key> <set> --out <folder> [--frames 0 | 0-149 | 0,5,9] [--size 1800x1200] [--samples 1024]
     [--camera <a camera.json in the form export.cjs writes>] [--crop x0,y0,x1,y1] [--studio white|room] [--tone site|agx|agx-high|standard] [--ids] [--raw] [--exr]
Writes <label>.png: 8 bit, clear where there is no model, colours as the page shows them. --ids writes <label>.ids.npy instead: which part
each pixel's middle falls on, for compare.py. --raw: no denoiser, to check that it smears nothing. Every frame uses the same seed."""
import bpy, json, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import model as M, finishes as F, studio as S, tone as T
args = sys.argv[sys.argv.index('--') + 1:]; key, set_ = args[:2]
def flag(name, default=None): return args[args.index('--' + name) + 1] if '--' + name in args else default
on = lambda name: '--' + name in args

def device(scene):
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    if not any(d.use for d in prefs.devices): raise SystemExit('No OPTIX card')
    scene.cycles.device = 'GPU'

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; scene.render.engine = 'CYCLES'; device(scene); c = scene.cycles
    started = time.time(); out = flag('out', f'{HERE}/out/{key}'); os.makedirs(out, exist_ok=True)
    folder = f'{HERE}/pkg/{key}/{set_}'; m = M.Model(folder); about = json.load(open(f'{HERE}/models.json', encoding='utf8')).get(key, {})
    frames = [n for r in flag('frames', '0').split(',') for n in range(int(r.split('-')[0]), int(r.split('-')[-1]) + 1)]
    c.seed = 7; c.use_animated_seed = False; scene.render.film_transparent = True; scene.render.use_persistent_data = True; scene.render.dither_intensity = 0
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 12, 4, 6, 10, 16; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = 0.3
    ids = on('ids')
    if ids:
        c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = False; c.pixel_filter_type = 'BOX'; c.filter_width = 0.01; numbers = {}
        def material(look, part, mesh):
            k = (part['name'], part['mesh']); n = numbers.setdefault(k, len(numbers)); ma = bpy.data.materials.new(f'id{n}'); ma.use_nodes = True; t = ma.node_tree; t.nodes.clear()
            e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (((n + 1) & 255) / 255, ((n + 1) >> 8) / 255, 0, 1); t.links.new(e.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0]); return ma
    else:
        c.samples = int(flag('samples', 1024)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.005; c.adaptive_min_samples = 64; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5
        c.use_denoising = not on('raw'); c.denoiser = 'OPTIX'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        material = F.library(m, about, json.loads(flag('finish', '{}')))
    size = flag('size'); first = m.frames[frames[0]]
    width, height = map(int, size.split('x')) if size else (first['size']['width'], first['size']['height'])
    eye = json.load(open(flag('camera'))) if flag('camera') else None; crop = tuple(map(int, flag('crop').split(','))) if flag('crop') else None
    low, high = m.bounds(frames[0]); names = bpy.data.images
    for turn, n in enumerate(frames):
        t0 = time.time(); frame = m.pose(n, material); view = eye or frame['camera']; cam = M.camera(view, width, height, crop)
        if turn == 0 and not ids: S.build(flag('studio', 'white'), cam, (low + high) / 2, float(np.linalg.norm(high - low)) / 2, about.get('studio', {}), json.loads(flag('light', '{}')))
        label = flag('label', frame['label']); r = scene.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '32'; r.image_settings.exr_codec = 'ZIP'; r.filepath = f'{out}/{label}.exr'
        bpy.context.view_layer.update(); bpy.ops.render.render(write_still=True); took = time.time() - t0
        image = names.load(r.filepath); image.colorspace_settings.name = 'Non-Color'; image.alpha_mode = 'CHANNEL_PACKED'; w, h = image.size; x = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(x); x = x.reshape(h, w, 4)[::-1]; names.remove(image)
        if ids: np.save(f'{out}/{label}.ids.npy', (np.rint(x[..., 0] * 255) + 256 * np.rint(x[..., 1] * 255)).astype(np.int32)); json.dump([list(k) for k in numbers], open(f'{out}/{label}.ids.json', 'w'))
        else:
            np.save(f'{out}/{label}.npy', x.astype(np.float16)) if on('linear') else None
            for name in flag('tone', about.get('tone', 'site')).split(','): T.write(f'{out}/{label}{"" if "," not in flag("tone", "") else "." + name}.png', T.page(x, name, float(flag('exposure', about.get('exposure', 1)))))
        if not on('exr'): os.remove(r.filepath)
        print(f'RENDERED {label} {w}x{h} {took:.1f} s (frame {turn + 1} of {len(frames)}; {time.time() - started:.1f} s since the start)', flush=True)
    if on('blend'): bpy.ops.wm.save_as_mainfile(filepath=f'{out}/scene.blend')
main()

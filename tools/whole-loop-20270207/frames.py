"""The closing, ray traced: blender -b --factory-startup -P frames.py -- <out folder> <frames: 0,87,174 | 0-174 | 0-174:2> [--scale 1.25] [--samples 256] [--studio white|room] [--light '{}'] [--exposure 1]
Model, finishes, studio and tone curve are the shared pipeline's (../render, only read). Lights stand as for the assembled model and never move."""
import bpy, json, os, sys, time, copy
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SHARED = os.path.join(HERE, '..', 'render'); sys.path.insert(0, SHARED); sys.dont_write_bytecode = True
import model as M, finishes as F, studio as S, tone as T
args = sys.argv[sys.argv.index('--') + 1:]; out, which = args[:2]
def flag(name, default=None): return args[args.index('--' + name) + 1] if '--' + name in args else default
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; scene.render.engine = 'CYCLES'; c = scene.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
for d in prefs.devices: d.use = d.type == 'OPTIX'
if not any(d.use for d in prefs.devices): raise SystemExit('No OPTIX card')
c.device = 'GPU'; started = time.time(); os.makedirs(out, exist_ok=True)
m = M.Model(HERE + '/pkg/steered'); about = json.load(open(SHARED + '/models.json', encoding='utf8'))['steering']; poses = json.load(open(HERE + '/pkg/poses.json')); rest = m.frames[0]
def moved(pose):
    frame = copy.deepcopy(rest); frame['label'] = pose['label']
    for p in frame['parts']:
        for i, v in enumerate(pose['offsets'].get(p['name'], (0, 0, 0))): p['matrix'][12 + i] += v
    return frame
m.frames = [rest] + [moved(p) for p in poses['frames']]
frames = []
for r in which.split(','):
    r, step = (r.split(':') + ['1'])[:2]; a, b = (r.split('-') * 2)[:2]; frames += list(range(int(a), int(b) + 1, int(step)))
# the same settings as the shared render.py
c.seed = 7; c.use_animated_seed = False; scene.render.film_transparent = True; scene.render.use_persistent_data = True; scene.render.dither_intensity = 0
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 12, 4, 6, 10, 16; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = 0.3
c.samples = int(flag('samples', 256)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.005; c.adaptive_min_samples = 64; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5; c.use_denoising = True; c.denoiser = 'OPTIX'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
material = F.library(m, about, json.loads(flag('finish', '{}'))); scale = float(flag('scale', 1.25)); x0, y0, x1, y1 = poses['box']; width, height = round((x1 - x0) * scale), round((y1 - y0) * scale); low, high = m.bounds(0)
for turn, n in enumerate(frames):
    t0 = time.time(); frame = m.pose(n + 1, material); cam = M.camera(poses['camera'], width, height)
    if turn == 0: S.build(flag('studio', 'white'), cam, (low + high) / 2, float(np.linalg.norm(high - low)) / 2, about.get('studio', {}), json.loads(flag('light', '{}')))
    label = flag('label', frame['label']); r = scene.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'NONE'; r.filepath = f'{out}/{label}.exr'
    bpy.context.view_layer.update(); bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(r.filepath); image.colorspace_settings.name = 'Non-Color'; image.alpha_mode = 'CHANNEL_PACKED'; w, h = image.size; x = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(x); x = x.reshape(h, w, 4)[::-1]; bpy.data.images.remove(image); os.remove(r.filepath)
    T.write(f'{out}/{label}.png', T.page(x, about.get('tone', 'site'), float(flag('exposure', 1))))
    print(f'RENDERED {label} {w}x{h} {time.time() - t0:.1f} s ({turn + 1} of {len(frames)}; {time.time() - started:.1f} s)', flush=True)

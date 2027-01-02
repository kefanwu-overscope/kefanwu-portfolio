"""Shared by the cards jacket and ftc (the pipeline of tools/ray-traced-20270206 is imported and not changed).
  blender -b --factory-startup -P <key>/<key>.py -- <cover|card> --out <folder> [--frames 0-149] [--size 1280x854] [--samples 512] [--ids]
What these cards need and render.py does not have:
  fades     parts that go pale: one picture for each step of opacity, mixed in the page's own colours, so that no inner wall shows through
  bending   parts whose mesh changes from frame to frame keep the first frame's grain and pattern coordinates
  light     the studio of frame 0 for every run
SPEC is a dict: about (mm, finishes, parts, studio, exposure), kinds, patterns, scene(optional), plain(names of parts that need no grain)."""
import bpy, json, os, sys, time
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT)
import model as M, finishes as F, studio as S, tone as T, trial3 as T3
Look = T3.Look

def main(key, spec):
    args = sys.argv[sys.argv.index('--') + 1:]; set_ = args[0]; flag = lambda n, d=None: args[args.index('--' + n) + 1] if '--' + n in args else d
    about = spec['about']; F.KINDS.update({k: {**F.KINDS[v['like']], **{a: b for a, b in v.items() if a != 'like'}} for k, v in spec.get('kinds', {}).items()}); make = F.make
    def made(name, look, sp, mm):
        ma = make(name, look, sp, mm); p = spec.get('patterns', {}).get(sp['kind'])
        if p: p(Look(ma, look, sp, mm))
        return ma
    F.make = made; bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; scene.render.engine = 'CYCLES'; c = scene.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; started = time.time(); out = flag('out'); os.makedirs(out, exist_ok=True); m = M.Model(f'{ROOT}/pkg/{key}/{set_}')
    # one finish however pale; each part's opacity by frame
    first, same, opacity = {}, {}, []
    for k, l in enumerate(m.looks): first.setdefault(l['name'], k); same[k] = first[l['name']]
    base = {n: m.looks[k].get('opacity', 1) for n, k in first.items()}
    for f in m.frames:
        o = {}
        for p in f['parts']:
            l = m.looks[p['looks'][0]]; o[p['name']] = min(1.0, l.get('opacity', 1) / max(base[l['name']], 1e-6)); p['looks'] = [same[x] for x in p['looks']]
        f['opacity'] = o
    # parts that bend: the grain of their first mesh
    where = {}; [where.setdefault(p['name'], []).append(p['mesh']) for f in m.frames for p in f['parts'] if p['mesh'] not in where.get(p['name'], [])]; lead = {k: v[0] for v in where.values() if len(v) > 1 for k in v[1:]}; grain, kept, now = M.grain, {}, [None]
    plain = {k for n, v in where.items() if n in spec.get('plain', ()) for k in v}
    def once(points, normals, faces):
        k = now[0]; l = lead.get(k, k)
        if k in plain: n = len(faces); return np.array([0, 0, 1.0]), points.mean(0), 0.0, np.tile([1.0, 0, 0], (n, 3, 1)), np.zeros((n, 3)), np.zeros((n, 3))
        if l in kept and len(kept[l][5]) == len(faces): return kept[l]
        g = grain(points, normals, faces); kept[k] = g; return g
    M.grain = once; mesh = m.mesh
    def named(k): now[0] = k; return mesh(k)
    m.mesh = named
    c.seed = 7; c.use_animated_seed = False; scene.render.film_transparent = True; scene.render.use_persistent_data = True; scene.render.dither_intensity = 0
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 12, 4, 6, 10, 32; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = 0.3
    ids = '--ids' in args; r = scene.render
    if ids:
        c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = False; c.pixel_filter_type = 'BOX'; c.filter_width = 0.01; numbers = {}
        def material(look, part, mesh_):
            n = numbers.setdefault((part['name'], part['mesh']), len(numbers)); ma = bpy.data.materials.new(f'id{n}'); ma.use_nodes = True; t = ma.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (((n + 1) & 255) / 255, ((n + 1) >> 8) / 255, 0, 1); t.links.new(e.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0]); return ma
    else:
        c.samples = int(flag('samples', 512)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.005; c.adaptive_min_samples = 64; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.5; c.use_denoising = '--raw' not in args; c.denoiser = 'OPTIX'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        trial = json.loads(os.environ.get('CARD_TRY', '{}')); about['studio'] = S.merge(about.get('studio', {}), trial.pop('studio', {})); about['exposure'] = trial.pop('exposure', about.get('exposure', 1)); material = F.library(m, about, trial)
    if spec.get('scene'): spec['scene'](scene)
    frames = [n for q in flag('frames', '0').split(',') for n in range(int(q.split('-')[0]), int(q.split('-')[-1]) + 1)]
    size = flag('size'); w0 = m.frames[0]['size']; width, height = map(int, size.split('x')) if size else (w0['width'], w0['height']); low, high = m.bounds(0)
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '32'; r.image_settings.exr_codec = 'ZIP'
    def shoot(label):
        r.filepath = f'{out}/{label}.exr'; bpy.context.view_layer.update(); bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(r.filepath); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; x = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(x); bpy.data.images.remove(im); os.remove(r.filepath); return x.reshape(h, w, 4)[::-1]
    for turn, n in enumerate(frames):
        t0 = time.time(); frame = m.pose(n, material); cam = M.camera(frame['camera'], width, height); label = frame['label']
        if turn == 0 and not ids: S.build('white', cam, (low + high) / 2, float(np.linalg.norm(high - low)) / 2, about.get('studio', {}), {})
        if ids: x = shoot(label); np.save(f'{out}/{label}.ids.npy', (np.rint(x[..., 0] * 255) + 256 * np.rint(x[..., 1] * 255)).astype(np.int32)); print('RENDERED ids', label); continue
        o = {k: (0 if v < .004 else 1 if v > .996 else round(v, 3)) for k, v in frame['opacity'].items()}; steps = sorted({v for v in o.values() if v > 0} | {1}, reverse=True); shown = [(k[0], ob) for k, ob in m.objects.items() if not ob.hide_render]; total = 0
        for i, s in enumerate(steps):
            for name, ob in shown: ob.hide_render = o[name] < s
            share = s - (steps[i + 1] if i + 1 < len(steps) else 0); q = T.page(shoot(f'{label}-{i}'), 'site', about.get('exposure', 1)).astype(np.float32) / 255; total = total + share * np.concatenate([q[..., :3] * q[..., 3:], q[..., 3:]], -1)
        total[..., :3] /= np.maximum(total[..., 3:], 1e-4); T.write(f'{out}/{label}.png', (np.clip(total, 0, 1) * 255 + .5).astype(np.uint8)); print(f'RENDERED {label} {width}x{height} {time.time() - t0:.1f} s, {len(steps)} layers ({turn + 1} of {len(frames)}; {time.time() - started:.0f} s)', flush=True)

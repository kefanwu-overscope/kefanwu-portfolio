"""The arcade hall all round, seen from the place of each machine, for the backgrounds and the mirrors of the games (play/20270119/light-hall.js; light.md tells how it is used). Two steps:
  blender -b --factory-startup -t 8 -P light-hall.py -- <hall.blend> <raw folder> [width 4096] [samples 64] [name,name]     the light itself, from the points in light-hall.json; the hall's file is only read
  python -X utf8 light-hall.py <raw folder> <assets folder> [name,name]                                                     out of focus, shown as the hall is shown, packed
The lens blur is made with the light, not with the finished picture: every point is the mean over a round lens, so a lamp becomes a clear disc and does not go grey, as in a photograph.
The middle of a picture looks along the hall's +y (away from the doors), its right half to +x. <name>.webp and <name>-half.webp show 60 degrees up and down; <name>-mirror.webp is all round, 512 x 256
twice: below the light as it is, above a sixteenth of it (both gamma 2.2), so that lamps keep their strength in metal."""
import json, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); POINTS = json.load(open(os.path.join(HERE, 'light-hall.json')))


def take(scene, out, W=4096, spp=64, names=None):
    import bpy; bpy.ops.wm.open_mainfile(filepath=scene); sc = bpy.context.scene; r, c = sc.render, sc.cycles
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); c.device = 'GPU'
    for d in pr.devices: d.use = d.type == 'OPTIX'
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.visible_camera = False
        if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False      # (as in render_scene.py)
    cam = bpy.data.objects.new('round', bpy.data.cameras.new('round')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.data.clip_start = .05; cam.data.clip_end = 100; cam.rotation_euler = (math.pi / 2, 0, 0)
    r.resolution_x, r.resolution_y, r.resolution_percentage = W, W // 2, 100; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; r.use_compositing = False; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGB'
    for name in names or POINTS:
        p = POINTS[name]; gone = [o for n in p['hide'] for o in bpy.data.collections[n].all_objects]; was = [o.hide_render for o in gone]; t = time.time()
        for o in gone: o.hide_render = True
        cam.location = p['at']; r.filepath = os.path.join(out, name + '.exr'); bpy.ops.render.render(write_still=True)
        for o, k in zip(gone, was): o.hide_render = k
        img = bpy.data.images.load(r.filepath); px = np.empty(W * (W // 2) * 4, 'f'); img.pixels.foreach_get(px); bpy.data.images.remove(img); np.save(os.path.join(out, name + '.npy'), np.minimum(px.reshape(W // 2, W, 4)[..., :3], 60).astype('f2')); os.remove(r.filepath); print('ROUND', name, '%.0f s' % (time.time() - t), flush=True)


def lens(src, blur, w, lats=90, n=112):
    """src (row 0 below) seen through a round lens that spreads a point over `blur` degrees; w wide, `lats` degrees up and down"""
    from concurrent.futures import ThreadPoolExecutor
    H, W, _ = src.shape; h = round(w * lats / 180); lon = ((np.arange(w, dtype='f') + .5) / w * 2 - 1) * np.pi; rad = math.tan(math.radians(blur / 2)); flat = src.reshape(-1, 3)
    def band(rows):
        la = (((np.asarray(rows, 'f') + .5) / h * 2 - 1) * math.radians(lats))[:, None]; lo = np.broadcast_to(lon, (len(rows), w)); cl, sl = np.cos(la), np.sin(la); out = np.zeros((len(rows), w, 3), 'f')
        for i in range(n):      # in the frame of the point: a to the right, b up
            q = math.sqrt((i + .5) / n) * rad; a, b = q * math.cos(i * 2.399963), q * math.sin(i * 2.399963); f, z = cl - b * sl, sl + b * cl; L = np.sqrt(f * f + a * a + z * z)
            x = (lo + np.arctan2(a, f)) / np.pi * W / 2 + W / 2 - .5; y = np.broadcast_to((np.arcsin(z / L) / np.pi + .5) * H - .5, x.shape)
            x0, y0 = np.floor(x).astype('i4'), np.floor(y).astype('i4'); fx, fy = (x - x0)[..., None], (y - y0)[..., None]; g = lambda X, Y: flat[np.clip(Y, 0, H - 1) * W + X % W]
            out += (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
        return out / n
    with ThreadPoolExecutor(12) as pool: return np.concatenate(list(pool.map(band, np.array_split(np.arange(h), 48))), 0)


def shown(c):
    """the light as the hall shows it: the numbers of play/20270119/hall/hall-tone.js"""
    into = np.array([[0.594436, 0.306253, 0.099312], [0.09251, 0.83174, 0.075749], [0.085518, 0.190807, 0.723676]]); curve = [0.01799, -2.34144, 36.50172, -199.92555, 541.8132, -745.88505, 504.70281, -133.87531]
    out = np.array([[0.990721, 0.033103, -0.023824], [-0.030583, 1.044415, -0.013832], [-0.070521, 0.114966, 0.955556]]); back = np.array([[1.632562, -0.479268, -0.153294], [-0.084073, 1.040268, 0.043805], [-0.070801, -0.374159, 1.44496]])
    c = c.astype('f8') + .006; high = c.max(-1, keepdims=True); v = np.maximum(0, high - (high - c) * 1.16) * 2 ** .08; v = np.clip((np.log2(np.maximum(v @ into.T, 1e-6) / .18) + 7) / 13, 0, 1); s = np.zeros_like(v)
    for k in reversed(curve): s = s * v + k
    v = np.clip(np.maximum(s @ out.T, 0) ** 2.2 @ back.T, 0, 1); least = np.minimum(v[..., 0], v[..., 2]) + .2 * np.maximum(0, v[..., 2] - v[..., 0]); v[..., 1] += .8 * np.maximum(0, least - v[..., 1]); return np.where(v <= .0031308, 12.92 * v, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)


def pack(raw, out, names=None):
    from PIL import Image; os.makedirs(out, exist_ok=True)
    def keep(px, name, quality): path = os.path.join(out, name + '.webp'); Image.fromarray((np.clip(px[::-1], 0, 1) * 255 + np.random.default_rng(1).random(px.shape)).clip(0, 255).astype('u1')).save(path, 'WEBP', quality=quality, method=6); return f'{name} {os.path.getsize(path) // 1024} KB'
    for name in names or POINTS:
        file = os.path.join(raw, name + '.npy')
        if not os.path.exists(file): continue
        t = time.time(); src = np.load(file).astype('f'); blur = POINTS[name]['blur']; full = shown(lens(src, blur, 4096, 60)); half = full.reshape(full.shape[0] // 2 if full.shape[0] % 2 == 0 else -1, 2, 2048, 2, 3).mean((1, 3)) if full.shape[0] % 2 == 0 else shown(lens(src, blur, 2048, 60))
        env = lens(src[::1], 1.6, 512, 90, 160); two = np.concatenate([np.clip(env, 0, 1) ** (1 / 2.2), np.clip(env / 16, 0, 1) ** (1 / 2.2)], 0); print(keep(full, name, 78), keep(half, name + '-half', 78), keep(two, name + '-mirror', 88), '%.0f s' % (time.time() - t), flush=True)


if __name__ == '__main__':
    if '--' in sys.argv: a = sys.argv[sys.argv.index('--') + 1:]; take(a[0], os.path.abspath(a[1]), *[int(x) for x in a[2:4]], names=a[4].split(',') if len(a) > 4 else None)
    else: pack(sys.argv[1], sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else None)

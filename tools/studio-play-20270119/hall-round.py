"""blender -b --factory-startup -t 8 -P hall-round.py -- <scene.blend> <points.json> <out folder> [width 1024] [samples 64] [name,name]
Pictures all round from a point of the saved hall, as a camera there would throw them out of focus: rendered in the light of the scene, blurred there with a round
lens (so that lamps become discs, as in a photograph), then shown with the scene's own film look. points.json: {name: {at: [x, y, z], hide: [collections], blur: degrees across the disc, env: true}}.
The middle of a picture looks to +y (into the hall), its right half to +x. Writes <name>.png, <name>-env.png (512 x 512: below the light as it is, above a sixteenth of it, both with gamma 2.2). Never writes the scene."""
import bpy, sys, json, math, time, os
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; points = json.load(open(a[1])); out = a[2]; W = int(a[3]) if len(a) > 3 else 1024; spp = int(a[4]) if len(a) > 4 else 64; names = a[5].split(',') if len(a) > 5 else list(points)
bpy.ops.wm.open_mainfile(filepath=a[0]); sc = bpy.context.scene; r, c = sc.render, sc.cycles
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); c.device = 'GPU'
for d in pr.devices: d.use = d.type == 'OPTIX'
for o in bpy.data.objects:
    if o.type == 'LIGHT': o.visible_camera = False
    if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False
cam = bpy.data.objects.new('round', bpy.data.cameras.new('round')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; cam.data.clip_start = .05; cam.data.clip_end = 100; cam.rotation_euler = (math.pi / 2, 0, 0)
r.resolution_x, r.resolution_y, r.resolution_percentage = W, W // 2, 100; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; r.use_compositing = False; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'


def look(src, blur, w):
    """the picture w wide, every point the mean over a round lens"""
    H, W, _ = src.shape; h = w // 2; lon = ((np.arange(w) + .5) / w * 2 - 1) * np.pi; lat = ((np.arange(h) + .5) / h - .5) * np.pi; lo, la = np.meshgrid(lon, lat); d = np.stack([np.cos(la) * np.sin(lo), np.cos(la) * np.cos(lo), np.sin(la)], -1)
    e1 = np.stack([np.cos(lo), -np.sin(lo), 0 * lo], -1); e2 = np.cross(e1, d); n = 220 if blur else 1; rad = math.tan(math.radians(blur / 2)); sum_ = np.zeros((h, w, 3))
    for i in range(n):
        q = math.sqrt((i + .5) / n) * rad if blur else 0; t = i * 2.399963; v = d + e1 * (q * math.cos(t)) + e2 * (q * math.sin(t)); L = np.linalg.norm(v, axis=-1); x = ((np.arctan2(v[..., 0], v[..., 1]) / np.pi + 1) / 2 * W - .5); y = (np.arcsin(np.clip(v[..., 2] / L, -1, 1)) / np.pi + .5) * H - .5
        x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]; g = lambda X, Y: src[np.clip(Y, 0, H - 1), X % W]; sum_ += (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
    return sum_ / n


def save(px, path, raw=False):
    h, w, _ = px.shape; img = bpy.data.images.new('made', w, h, float_buffer=not raw); img.colorspace_settings.name = 'Non-Color' if raw else 'Linear Rec.709'; img.pixels.foreach_set(np.concatenate([px, np.ones((h, w, 1))], -1).astype('f').ravel()); s = r.image_settings; s.file_format = 'PNG'; s.color_mode = 'RGB'; s.color_depth = '8'
    if raw: img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    else: img.save_render(path, scene=sc)
    bpy.data.images.remove(img)


for name in names:
    p = points[name]; gone = [o for n in p.get('hide', []) for o in bpy.data.collections[n].all_objects]; was = [o.hide_render for o in gone]
    for o in gone: o.hide_render = True
    cam.location = p['at']; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.filepath = os.path.join(out, name + '.exr'); t = time.time(); bpy.ops.render.render(write_still=True)
    for o, k in zip(gone, was): o.hide_render = k
    img = bpy.data.images.load(r.filepath); px = np.empty(W * (W // 2) * 4, 'f'); img.pixels.foreach_get(px); px = px.reshape(W // 2, W, 4)[..., :3]; bpy.data.images.remove(img); px = np.minimum(px, 60)
    save(look(px, p.get('blur', 1.2), p.get('width', W)), os.path.join(out, name + '.png'))
    if p.get('env'): e = look(px, 2.2, 512)[:, :, :]; save(np.concatenate([np.clip(e, 0, 1) ** (1 / 2.2), np.clip(e / 16, 0, 1) ** (1 / 2.2)], 0), os.path.join(out, name + '-env.png'), raw=True)
    print('ROUND', name, '%.0f s' % (time.time() - t), 'mean', px.mean((0, 1)).round(3), flush=True)

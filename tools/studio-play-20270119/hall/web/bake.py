"""blender -b <hall-vN.blend> -t 8 -P bake.py -- <bake/<zone>.json> [samples] [samples at points]
Step 3: the light. The zone's drawn machines are taken out and the thinned ones (shape.mjs) stand in their place; every other zone, all
lamps and the project's models stay as they are drawn. Written: <zone>.map.f32 (size x size x rgb, first row on top) and for each set of
points <zone>.<set>.f32 (rgb a point). Both are light as Blender's Diffuse bake gives it without colour: what the eye sees = paint x value."""
import bpy, sys, os, json, time
import numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; src = a[0]; spp = int(a[1]) if len(a) > 1 else 512; sppp = int(a[2]) if len(a) > 2 else 256
J = json.load(open(src)); B = open(src[:-5] + '.bin', 'rb').read(); base = src[:-5]; sc = bpy.context.scene; T0 = time.time()
def get(r): return np.frombuffer(B, dtype={'f4': '<f4', 'u2': '<u2', 'u4': '<u4'}[r[1]], count=r[2], offset=r[0])
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.use_nodes = False; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.sample_clamp_indirect = 8; sc.cycles.sample_clamp_direct = 0; sc.render.use_simplify = False

coll = bpy.data.collections[J['collection']]; drawn = [o for o in coll.all_objects if o.type == 'MESH' and not o.name.startswith('ex_')]; models = [o for o in bpy.data.objects if o.name.startswith('ex_') and o.type == 'MESH' and not o.hide_render]; mine = [o for o in coll.all_objects if o in models]
for name, m in J.get('moved', {}).items(): bpy.data.objects[name].matrix_world = [m[k::4] for k in range(4)]      # models set anew in their cases
for o in drawn:
    if o.name.startswith('face') and any(s.material and s.material.name.startswith('screen(') for s in o.material_slots): continue      # running screens stay: they are lamps with a picture
    o.hide_render = True
soft = {}
def mat(name):      # metal takes no diffuse light: for the bake it is paint of the same colour
    if name in soft: return soft[name]
    if name not in bpy.data.materials: m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*J['colors'][name], 1)      # a finish of the front end's own files
    m = bpy.data.materials[name]; b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b and (b.inputs['Metallic'].is_linked or b.inputs['Metallic'].default_value > 0):
        m = m.copy(); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); [m.node_tree.links.remove(l) for l in list(b.inputs['Metallic'].links)]; b.inputs['Metallic'].default_value = 0
    soft[name] = m; return m
def build(r):
    P = get(r['P']).reshape(-1, 3); n = len(P); me = bpy.data.meshes.new(r['name']); me.vertices.add(n); me.vertices.foreach_set('co', P.ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype='i4')); me.polygons.add(n // 3); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype='i4')); me.polygons.foreach_set('loop_total', np.full(n // 3, 3, 'i4'))
    if 'mat' in r: me.polygons.foreach_set('material_index', get(r['mat']).astype('i4')); [me.materials.append(mat(x)) for x in r['materials']]
    for k in ('uv', 'uv1'):
        if k in r: u = get(r[k]).copy().reshape(-1, 2); u[:, 1] = 1 - u[:, 1]; me.uv_layers.new(name={'uv': 'UVMap', 'uv1': 'light'}[k]).data.foreach_set('uv', u.ravel())
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(n // 3, bool)); me.normals_split_custom_set(get(r['N']).reshape(-1, 3).tolist()); o = bpy.data.objects.new(r['name'], me); sc.collection.objects.link(o); return o
objs = {r['name']: build(r) for r in J['meshes']}
for k, o in objs.items(): o.hide_render = k.startswith('model:')      # reduced models take part only where a set of points asks for them


def select(o): [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.context.view_layer.objects.active = o
def bake(o, n, **k): select(o); sc.cycles.samples = n; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, **k)


def picture(o, S):
    im = bpy.data.images.new('light-' + o.name, S, S, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0)
    for s in o.material_slots: m = s.material.copy(); s.material = m; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; [setattr(q, 'select', q == n) for q in m.node_tree.nodes]
    bake(o, spp, uv_layer='light', margin=16, margin_type='EXTEND'); px = np.empty(S * S * 4, 'f4'); im.pixels.foreach_get(px); return im, px.reshape(S, S, 4)


def covered(px, rects, S):
    """texels whose middle lies under something closer than themselves (a deck that runs on under its rim) are black and would bleed into
    what one sees: they take the mean of their lit neighbours in the same chart"""
    ids = np.zeros((S, S), 'i4'); shift = lambda a, j, i: np.roll(a, (j, i), (0, 1)); near = [(j, i) for j in (-1, 0, 1) for i in (-1, 0, 1) if i or j]
    for k, (x, y, w, h) in enumerate(rects): ids[S - y - h:S - y, x:x + w] = k + 1
    if J.get('floor'): x, y, w, h = J['floor']; ids[S - y - h:S - y, x:x + w] = len(rects) + 1
    L = px[..., :3].max(-1); top = L.copy()
    for j in range(-2, 3):
        for i in range(-2, 3): top = np.maximum(top, np.where(shift(ids, j, i) == ids, shift(L, j, i), 0))
    dark = (ids > 0) & ((L < .004) | (L < .05 * top)); first = int(dark.sum()); todo = dark.copy()
    for turn in range(12):
        ok = (ids > 0) & ~todo; total = np.zeros((S, S, 3), 'f4'); n = np.zeros((S, S), 'f4')
        for j, i in near: w = (shift(ok, j, i) & (shift(ids, j, i) == ids) & todo).astype('f4'); n += w; total += w[..., None] * shift(px[..., :3], j, i)
        hit = n > 0
        if not hit.any(): break
        px[hit, :3] = total[hit] / n[hit][:, None]; todo &= ~hit
    print('RAW covered texels', first, 'of', int((ids > 0).sum()), 'left', int(todo.sum()), flush=True)


if 'map' in objs and spp:
    t = time.time(); S = J['size']; im, px = picture(objs['map'], S)
    if 'floor' in objs:      # the bare floor by itself: its drawings lie a hair above it and would shade it
        objs['overlay'].hide_render = True; im2, p2 = picture(objs['floor'], S); objs['overlay'].hide_render = False; x, y, w, h = J['floor']; px[S - y - h:S - y, x:x + w] = p2[S - y - h:S - y, x:x + w]; im.pixels.foreach_set(px.ravel())
    covered(px, J['rects'], S); im.pixels.foreach_set(px.ravel())
    px[::-1, :, :3].tofile(base + '.raw.f32')
    # the denoiser, on the finished map with its rims already filled: no black seams for it to pull in
    im.update(); path = base + '.noisy.exr'; im.filepath_raw = path; im.file_format = 'OPEN_EXR'; im.save()
    s2 = bpy.data.scenes.new('denoise'); s2.use_nodes = True; nt = s2.node_tree; nt.nodes.clear(); i = nt.nodes.new('CompositorNodeImage'); i.image = bpy.data.images.load(path); i.image.colorspace_settings.name = 'Non-Color'; d = nt.nodes.new('CompositorNodeDenoise'); d.use_hdr = True; d.prefilter = 'NONE'; c = nt.nodes.new('CompositorNodeComposite'); nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], c.inputs[0])
    s2.render.resolution_x = s2.render.resolution_y = S; s2.render.resolution_percentage = 100; s2.render.image_settings.file_format = 'OPEN_EXR'; s2.render.image_settings.color_depth = '32'; s2.view_settings.view_transform = 'Raw'; s2.render.filepath = base + '.clean.exr'; s2.render.use_file_extension = False; bpy.ops.render.render(write_still=True, scene='denoise')
    im2 = bpy.data.images.load(base + '.clean.exr'); im2.colorspace_settings.name = 'Non-Color'; q = np.empty(S * S * 4, 'f4'); im2.pixels.foreach_get(q); q = np.maximum(q.reshape(S, S, 4)[::-1, :, :3], 0); q.astype('f4').tofile(base + '.map.f32')
    print('MAP', J['zone'], S, spp, 'samples %.0f s' % (time.time() - t), 'max %.1f' % q.max(), 'mean change by the denoiser %.4f of mean %.4f' % (np.abs(q - px[::-1, :, :3]).mean(), q.mean()), flush=True)

white = bpy.data.materials.new('white'); white.use_nodes = True; white.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
for s in J['sets']:
    t = time.time(); P = get(s['P']).reshape(-1, 3); N = get(s['N']).reshape(-1, 3); n = len(P)
    for o in models: o.hide_render = s['models'] != 'drawn' and o in mine
    for k, o in objs.items(): o.hide_render = k.startswith('model:') and k not in s.get('show', [])
    # each point is a tiny triangle turned as the surface is; nothing else sees it
    h = np.where(np.abs(N[:, :1]) < .8, np.array([[1., 0, 0]]), np.array([[0, 1., 0]])); U = np.cross(N, h); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; V = np.cross(N, U); r = .0004; Q = np.stack([P + U * r, P + (-.5 * U + .866 * V) * r, P + (-.5 * U - .866 * V) * r], 1).reshape(-1, 3).astype('f4')
    me = bpy.data.meshes.new('points'); me.vertices.add(3 * n); me.vertices.foreach_set('co', Q.ravel()); me.loops.add(3 * n); me.loops.foreach_set('vertex_index', np.arange(3 * n, dtype='i4')); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, 3 * n, 3, dtype='i4')); me.polygons.foreach_set('loop_total', np.full(n, 3, 'i4')); me.materials.append(white); me.update(calc_edges=True)
    c = me.color_attributes.new('light', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = c; me.color_attributes.render_color_index = 0; o = bpy.data.objects.new('points', me); sc.collection.objects.link(o)
    for k in ('diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(o, 'visible_' + k, False)
    if s.get('open'):      # how much of what it could mirror is free of its own machine: the share of the half ball over it with nothing within 60 cm
        sc.world.light_settings.distance = .6; select(o); sc.cycles.samples = 96; bpy.ops.object.bake(type='AO', use_clear=True, target='VERTEX_COLORS'); v = np.empty(3 * n * 4, 'f4'); me.color_attributes['light'].data.foreach_get('color', v); v = v.reshape(n, 3, 4)[:, :, 0].mean(1); v.astype('f4').tofile(base + '.' + s['name'] + '.open.f32'); print('POINTS', J['zone'], s['name'], n, 'open %.2f' % v.mean(), flush=True)
        if s['open'] == 'only': bpy.data.objects.remove(o); continue
    bake(o, sppp, target='VERTEX_COLORS'); v = np.empty(3 * n * 4, 'f4'); me.color_attributes['light'].data.foreach_get('color', v); v = v.reshape(n, 3, 4)[:, :, :3]; spread = np.abs(v - v.mean(1, keepdims=True)).mean(); v.mean(1).astype('f4').tofile(base + '.' + s['name'] + '.f32'); bpy.data.objects.remove(o)
    print('POINTS', J['zone'], s['name'], n, '%.0f s' % (time.time() - t), 'mean %.3f spread %.4f' % (v.mean(), spread), 'dark %.1f %%' % (100 * (v.mean((1, 2)) < 1e-4).mean()), flush=True)
print('BAKED', J['zone'], '%.0f s' % (time.time() - T0), flush=True)

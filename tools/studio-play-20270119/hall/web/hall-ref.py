"""blender -b hall-v8.blend -P ref.py -- <view> <out prefix> <height> <samples> [plain]   the drawn hall with the games' own screens, as the web shows them; plus its light in parts (EXR)"""
import bpy, sys, os, json, math, time
from mathutils import Vector
view, out, h, spp = sys.argv[sys.argv.index('--') + 1:][:4]; h = int(h); spp = int(spp); W = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')) + '/'
lay = json.load(open(W + 'tools/studio-play-20270119/hall/layout.json')); cams = lay['cameras']
sc = bpy.context.scene; r = sc.render
swapped = []
for im in bpy.data.images:
    n = os.path.splitext(im.name)[0]
    if n in ('screen-cone', 'screen-lap', 'screen-send'):
        p = os.environ['TMP'] + '/' + n + '.png'
        im.filepath = p; im.source = 'FILE'
        if im.packed_file: im.unpack(method='REMOVE')
        im.reload(); swapped.append((im.name, tuple(im.size)))
print('SWAPPED', swapped)
if view == 'phone':
    sys.path.insert(0, W + 'tools/studio-play-20270119/hall'); import hall_gc as G
    for o in list(bpy.data.collections['sign'].all_objects): bpy.data.objects.remove(o)
    G.T.clear(); G.T.update(k='B', hall=True, wash=1.0, spot=1.0, screens=1.1); G.theme('aura'); G.sort('sign-upright', lambda: G.sign_('phone'), 'sign-phone')
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False
c = cams[view]; cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.lens_unit = 'FOV'; cam.angle_y = math.radians(c['down']); cam.clip_start = .05; cam.clip_end = 400
o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); o.location = c['position']; o.rotation_euler = (Vector(c['target']) - Vector(c['position'])).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
r.resolution_y = h; r.resolution_x = round(h * c['size'][0] / c['size'][1]); r.resolution_percentage = 100
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
k = sc.cycles; k.device = 'GPU'; k.samples = spp; k.use_adaptive_sampling = True; k.adaptive_threshold = .02
print('EXPOSURE', sc.view_settings.exposure, sc.view_settings.look, 'nodes', [n.type for n in sc.node_tree.nodes])
vl = sc.view_layers[0]
for p in ('diffuse_direct', 'diffuse_indirect', 'diffuse_color', 'glossy_direct', 'glossy_indirect', 'glossy_color', 'emit', 'normal', 'object_index'): setattr(vl, 'use_pass_' + p, True)
rl = next(n for n in sc.node_tree.nodes if n.type == 'R_LAYERS'); f = sc.node_tree.nodes.new('CompositorNodeOutputFile'); f.base_path = out + '-parts'; f.format.file_format = 'OPEN_EXR_MULTILAYER'; f.format.color_depth = '16'; f.format.exr_codec = 'ZIP'; f.file_slots.clear() if hasattr(f, 'file_slots') else None
for name in ('Image', 'DiffDir', 'DiffInd', 'DiffCol', 'GlossDir', 'GlossInd', 'GlossCol', 'Emit'):
    f.layer_slots.new(name); sc.node_tree.links.new(rl.outputs[name], f.inputs[name])
r.image_settings.file_format = 'PNG'; r.filepath = out + '.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER %.0f s' % (time.time() - t))

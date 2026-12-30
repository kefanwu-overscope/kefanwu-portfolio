# The hall round the pool table, for the game: blender -b --factory-startup -P pool-hall-render.py -- <hall.blend> <out prefix> <what: pano|plan|both> <width> <samples>
# pano: all directions from 1.45 m over the floor in the middle of the table, without the table. plan: the floor from above with its light and the table's shade, without what it mirrors.
import bpy, sys, math, time
a = sys.argv[sys.argv.index('--') + 1:]; blend, out, what, W, spp = a[0], a[1], a[2], int(a[3]), int(a[4])
bpy.ops.wm.open_mainfile(filepath=blend); sc = bpy.context.scene; r, c = sc.render, sc.cycles
CX, CY, EYE = -4.0, 16.95, 1.45
print('VIEW', sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure, sc.view_settings.gamma)
for col in bpy.data.collections: print('COL', col.name, len(col.objects))
from mathutils import Vector
def box(o): 
    p = [o.matrix_world @ Vector(k) for k in o.bound_box]; return [min(q[i] for q in p) for i in range(3)], [max(q[i] for q in p) for i in range(3)]
hide = []
for o in sc.objects:
    if o.type == 'LIGHT':
        if o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False
        o.visible_camera = False; continue
    if o.type != 'MESH' and not o.instance_type == 'COLLECTION': continue
    lo, hi = box(o)
    if lo[0] > CX - 1.75 and hi[0] < CX + 1.75 and lo[1] > CY - 1.2 and hi[1] < CY + 1.2: hide.append(o); print('NEAR', o.name, o.type, [round(v, 2) for v in lo + hi], [u.name for u in o.users_collection])
    elif o.name in ('floor',) or 'floor' in o.name.lower(): print('FLOOR', o.name, [round(v, 2) for v in lo + hi])
if what == 'list': sys.exit()
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); c.device = 'GPU'
for d in pr.devices: d.use = d.type == 'OPTIX'
r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.resolution_percentage = 100; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.use_denoising = True
if what in ('pano', 'both'):
    for o in hide: o.visible_camera = o.visible_glossy = False
    cam = bpy.data.cameras.new('pano'); ob = bpy.data.objects.new('pano', cam); sc.collection.objects.link(ob); sc.camera = ob; cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; cam.clip_start = .02
    ob.location = (CX, CY, EYE); ob.rotation_euler = (math.pi / 2, 0, 0) # looks to +y (three: -z)
    r.resolution_x, r.resolution_y = W, W // 2; r.filepath = out + 'pano.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER pano %.0f s' % (time.time() - t), flush=True)
if what in ('plan', 'both'):
    for o in sc.objects:
        if o.type == 'LIGHT': o.visible_glossy = False
        elif o.type == 'MESH': keep = any('floor' in u.name for u in o.users_collection); o.visible_camera = keep; o.visible_glossy = False; print('FLOOR' if keep else '', o.name if keep else '')
    for o in hide: o.visible_diffuse = o.visible_shadow = True
    cam = bpy.data.cameras.new('plan'); ob = bpy.data.objects.new('plan', cam); sc.collection.objects.link(ob); sc.camera = ob; cam.type = 'ORTHO'; X0, X1, Y0, Y1 = -8.5, 2.6, 9.75, 22.1; cam.ortho_scale = max(X1 - X0, Y1 - Y0); ob.location = ((X0 + X1) / 2, (Y0 + Y1) / 2, 4.3); cam.clip_start = 4.0; cam.clip_end = 5
    r.resolution_y = 1400; r.resolution_x = round(1400 * (X1 - X0) / (Y1 - Y0)); sc.view_layers[0].use_pass_diffuse_color = True; r.filepath = out + 'plan.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER plan %.0f s' % (time.time() - t), flush=True)

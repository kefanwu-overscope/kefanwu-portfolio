"""blender -b <hall-vN.blend> -t 8 -P sheen.py -- <out.f32> [samples]
What the ceiling mirrors. It is dull (roughness .6) and hangs close over strong lamps, so two thirds of what one sees of it is their sheen, and
that changes with the place one looks from. So it is asked for from a few eyes along the hall: each a small plan of the ceiling. The first plan
is the light that falls on it. Written: <out.f32> (plans one after the other, each HIGH x WIDE x rgb, first row at the door)."""
import bpy, sys, time
import numpy as np
out = sys.argv[sys.argv.index('--') + 1]; spp = int(sys.argv[sys.argv.index('--') + 2]) if len(sys.argv) > sys.argv.index('--') + 2 else 1024
X0, X1, Y0, Y1, H, WIDE, HIGH, FINE = -8.5, 8.5, 0., 22.1, 4.4995, 48, 62, 4; EYES = [(0., -1.65 + 4.53 * i, 1.3) for i in range(6)]
sc = bpy.context.scene; t0 = time.time(); pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]
sc.render.engine = 'CYCLES'; k = sc.cycles; k.device = 'GPU'; k.use_adaptive_sampling = False; k.use_denoising = False; k.sample_clamp_indirect = 8; k.sample_clamp_direct = 0; k.samples = spp; sc.use_nodes = False
room = next(o for o in bpy.data.collections['room'].all_objects if o.type == 'MESH' and o.name.startswith('room-ceiling'))
paint = next(s.material for s in room.material_slots if s.material and s.material.name.startswith('satin'))      # the first of them: the ceiling's own
me = bpy.data.meshes.new('plan'); me.from_pydata([(X0, Y0, H), (X1, Y0, H), (X1, Y1, H), (X0, Y1, H)], [], [(3, 2, 1, 0)]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.array([0, 1, 1, 1, 1, 0, 0, 0], 'f4')); o = bpy.data.objects.new('plan', me); sc.collection.objects.link(o)
m = paint.copy(); me.materials.append(m); im = bpy.data.images.new('sheen', WIDE * FINE, HIGH * FINE, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
for a in ('diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(o, 'visible_' + a, False)
[x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.context.view_layer.objects.active = o
cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); sc.collection.objects.link(cam); sc.camera = cam
# the beams under the ceiling (hall_gc.py): where one covers it nothing is known, and the plan takes what is beside it
ys = Y0 + (np.arange(HIGH * FINE) + .5) / (HIGH * FINE) * (Y1 - Y0); xs = X0 + (np.arange(WIDE * FINE) + .5) / (WIDE * FINE) * (X1 - X0); free = np.ones((HIGH * FINE, WIDE * FINE), 'f4')
for i in range(1, 8): free[np.abs(ys - (Y0 + i * (Y1 - Y0) / 8)) < .12] = 0
for i in range(1, 7): free[:, np.abs(xs - (X0 + i * (X1 - X0) / 7)) < .12] = 0
def plan(kind):
    bpy.ops.object.bake(type=kind, pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=0); px = np.empty(WIDE * HIGH * FINE * FINE * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(HIGH * FINE, WIDE * FINE, 4)[..., :3] * free[..., None]
    f = lambda a: a.reshape(HIGH, FINE, WIDE, FINE, -1).sum((1, 3)); return f(px) / np.maximum(f(free[..., None]), 1)
sc.render.bake.view_from = 'ACTIVE_CAMERA'; plans = [plan('DIFFUSE')]
for e in EYES: cam.location = e; bpy.context.view_layer.update(); plans.append(plan('GLOSSY'))
plans = np.stack(plans).astype('f4'); plans.tofile(out); print('BAKED sheen', paint.name[:60], plans.shape, 'means', plans.mean((1, 2, 3)).round(2), 'most %.1f' % plans.max(), '%.0f s' % (time.time() - t0), flush=True)

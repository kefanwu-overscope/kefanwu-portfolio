# The wall that stands across the road where one climate of KEEP YOUR COOL ends and the next begins: a rolling front of cloud, made of density alone and rendered once, white, under three suns,
# so that the game can light the same picture as snow, as sand in the sun or as ash over fire.  red: sun from the left, green: from the right, blue: from above and in front, alpha: the cloud.
#   blender -b --factory-startup -P wall.py -- <work folder> [width] [samples]        then: python wall-pack.py <work folder> <out file>
import bpy, sys, math, os, time
import numpy as np
args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[0]; WIDE = int(args[1]) if len(args) > 1 else 1024; SAMPLES = int(args[2]) if len(args) > 2 else 48; os.makedirs(OUT, exist_ok=True); T0 = time.time()
SPAN, TALL, LAP = 460.0, 130.0, 60.0 # metres shown, metres high, metres in which the two ends run into each other
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 12; sc.cycles.volume_bounces = 3; sc.cycles.volume_max_steps = 512; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '32'
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, TALL / 2)); dom = bpy.context.object; dom.scale = (SPAN + 120, 130, TALL + 4)
m = bpy.data.materials.new('cloud'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; N.remove(N['Principled BSDF']); out = N['Material Output']; geo = N.new('ShaderNodeNewGeometry'); P = geo.outputs['Position']; sp = N.new('ShaderNodeSeparateXYZ'); L.new(P, sp.inputs[0]); X, Y, Z = sp.outputs
def calc(op, a, b=0.0): n = N.new('ShaderNodeMath'); n.operation = op; [(L.new(v, n.inputs[i]) if not isinstance(v, (int, float)) else setattr(n.inputs[i], 'default_value', v)) for i, v in enumerate((a, b))]; return n.outputs[0]
def span(v, a, b): n = N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; L.new(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
def noise(scale, detail, rough=0.55, vec=None, distort=0.0): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = distort; L.new(vec or P, n.inputs['Vector']); return n
warp = N.new('ShaderNodeVectorMath'); warp.operation = 'SCALE'; warp.inputs['Scale'].default_value = 16.0; L.new(noise(0.03, 4).outputs['Color'], warp.inputs[0]); add = N.new('ShaderNodeVectorMath'); L.new(P, add.inputs[0]); L.new(warp.outputs[0], add.inputs[1]); Q = add.outputs[0]
def lumps(scale): n = N.new('ShaderNodeTexVoronoi'); n.feature = 'SMOOTH_F1'; n.inputs['Scale'].default_value = scale; n.inputs['Smoothness'].default_value = 0.35; L.new(Q, n.inputs['Vector']); return calc('SUBTRACT', 0.62, n.outputs['Distance'])
# how far a point lies inside the front, in metres: it leans over the road at the top, bulges in lumps of three sizes and frays at the upper edge
face = calc('ADD', calc('MULTIPLY', lumps(0.026), 44.0), calc('ADD', calc('MULTIPLY', lumps(0.068), 22.0), calc('ADD', calc('MULTIPLY', lumps(0.17), 9.0), calc('ADD', calc('MULTIPLY', lumps(0.42), 3.4), calc('MULTIPLY', calc('SUBTRACT', noise(0.30, 7, 0.62).outputs['Fac'], 0.5), 5.0)))))
top = calc('ADD', 84.0, calc('MULTIPLY', calc('SUBTRACT', noise(0.011, 3).outputs['Fac'], 0.5), 62.0)); high = calc('SUBTRACT', top, Z); depth = calc('ADD', Y, calc('ADD', 12.0, calc('MULTIPLY', calc('MAXIMUM', high, -40.0), 0.0))); inside = calc('ADD', calc('MINIMUM', depth, calc('MULTIPLY', high, 0.72)), face)
dens = calc('MULTIPLY', span(inside, 0.0, 2.6), 0.75); vol = N.new('ShaderNodeVolumePrincipled'); vol.inputs['Color'].default_value = (0.90, 0.90, 0.90, 1); vol.inputs['Anisotropy'].default_value = 0.0; L.new(dens, vol.inputs['Density']); L.new(vol.outputs[0], out.inputs['Volume']); dom.data.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = SPAN; cam.clip_end = 2000; co = bpy.data.objects.new('c', cam); co.location = (0, -400, TALL / 2); co.rotation_euler = (math.radians(90), 0, 0); sc.collection.objects.link(co); sc.camera = co
su = bpy.data.lights.new('s', 'SUN'); so = bpy.data.objects.new('s', su); su.angle = 0.05; sc.collection.objects.link(so); sc.render.resolution_x, sc.render.resolution_y = WIDE, int(round(WIDE * TALL / SPAN))
from mathutils import Vector
for name, way, power, sky in [('left', (-1.0, -0.55, 0.42), 4.6, 0.05), ('right', (1.0, -0.55, 0.42), 4.6, 0.05), ('top', (0.10, -0.75, 1.0), 3.8, 0.16)]: # way: where the sun stands
    so.rotation_euler = Vector(way).to_track_quat('Z', 'Y').to_euler(); su.energy = power; bg.inputs[1].default_value = sky; sc.render.filepath = os.path.join(OUT, f'wall-{name}'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath + '.exr'); im.colorspace_settings.name = 'Non-Color'; a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); np.save(os.path.join(OUT, f'wall-{name}.npy'), a.reshape(im.size[1], im.size[0], 4)); print('done', name, round(time.time() - T0, 1))

"""The dark hall of POINT CLOUD NINE, made from the hall's own Blender model, so that it can be made again when the hall changes.

    blender -b --factory-startup -t 10 -P scan-bake.py -- <what> <out folder> [name=value ...]

what   look     small pictures of the hall from some eyes (eyes=x,y,z/x,y,z), to choose the place
       trial    all nine things at their first, second and third place, to look at
       bake     everything the game needs, raw: the lit hall from the eye (hall.png), its depth (hall.npy), and for every thing at every place a piece
                of both (cone-0.png, cone-0.npy) with what of it is seen (in things.json); round.png, the hall all round the scanner, for its reflections.
                scan-pack.py makes the files of the website from it. About four minutes.
       cards    the nine things alone, for the card that says what is wanted

scene=<hall.blend>  takes the hall as it was saved, instead of building it from its scripts: opened, never written. The number in the file's name (hall-v8) is noted as its version.
scan-again.cjs does all of it in one go.
"""
import bpy, sys, os, math, time, json, re
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.environ.get('HALL_SOURCE') or os.path.join(HERE, 'hall'), HERE] # (HALL_SOURCE: the hall's scripts from another branch)
import numpy as np
import kit, hall_layout as LY, hall_gc as HG
from mathutils import Vector, Matrix

a = sys.argv[sys.argv.index('--') + 1:]; WHAT, OUT = a[0], a[1]; OPT = dict(q.split('=', 1) for q in a[2:])
BOOTH = next(i['at'][1] for i in LY.ITEMS if i['id'] == 'point-cloud-nine'); EYE = tuple(float(q) for q in OPT.get('eye', '0,%.2f,2.25' % (BOOTH + .15)).split(',')); YAW = (-56., 56.); PITCH = (-46., 38.)      # degrees: yaw 0 looks down the hall to the doors, + to the right hand of who looks; pitch 0 is level
os.makedirs(OUT, exist_ok=True)


def build():
    t0 = time.time(); gone = {'point-cloud-nine', 'javelin-air'} # (the scanner itself and the aircraft over the aisle: one looks from the first, the second would be found instead of the one that is asked for)
    if 'scene' in OPT:
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(OPT['scene'])); [bpy.data.objects.remove(o) for id in gone if bpy.data.collections.get(id) for o in list(bpy.data.collections[id].objects)]
        n = re.search(r'v(\d+)', os.path.basename(OPT['scene'])); LY.VERSION = int(n[1]) if n else LY.VERSION
    else: LY.ITEMS[:] = [i for i in LY.ITEMS if i['id'] not in gone]; bpy.ops.wm.read_factory_settings(use_empty=True); HG.build('back')
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA' and o.location.z > 3.9: o.visible_glossy = False
    print('BUILT %.0f s' % (time.time() - t0), len(bpy.data.objects), 'objects', flush=True)


def eye_camera(px, yaw=YAW, pitch=PITCH):
    """an equal-angle picture: px points a degree both ways"""
    sc = bpy.context.scene; d = bpy.data.cameras.new('eye'); o = bpy.data.objects.new('eye', d); sc.collection.objects.link(o); sc.camera = o
    d.type = 'PANO'; q = d if hasattr(d, 'panorama_type') else d.cycles; q.panorama_type = 'EQUIRECTANGULAR'
    q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = [math.radians(v) for v in (*yaw, *pitch)]
    d.clip_start = .05; o.location = EYE; o.rotation_euler = (math.radians(90), 0, math.radians(180))
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = round((yaw[1] - yaw[0]) * px), round((pitch[1] - pitch[0]) * px), 100; return o


def device(spp):
    sc = bpy.context.scene; c = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02


def way(yaw, pitch): y, p = math.radians(yaw), math.radians(pitch); return Vector((-math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))



def things():
    """builds the nine; returns {id: (empty that carries it, its objects)}, all hidden"""
    import scan_things as ST; out = {}
    for t in ST.THINGS:
        HG.T['k'] = 'B'; objs = t['make'](); e = bpy.data.objects.new('at_' + t['id'], None); bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update()
        for o in objs: m = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = Matrix(); o.matrix_world = m; o['thing'] = t['id']; o.hide_render = o.hide_viewport = True
        out[t['id']] = (e, objs, t)
    return out


def stand(one, spot, on=True):
    e, objs, _ = one; x, y, z = spot['at']
    for o in objs: o.hide_render = o.hide_viewport = True
    if z is None:
        bpy.context.view_layer.update(); hit, p, *_ = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, spot.get('top', 4.0))), Vector((0, 0, -1))); z = p.z
    turn = math.degrees(math.atan2(EYE[1] - y, EYE[0] - x)) + 90 + spot.get('turn', 0); e.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(spot.get('scale', 1.), 4)
    for o in objs: o.hide_render = o.hide_viewport = not on
    bpy.context.view_layer.update(); return z


def angles(p): d = Vector(p) - Vector(EYE); return math.degrees(math.atan2(-d.x, -d.y)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))
def spread(one):
    """what a thing covers, in degrees: x0, y0, x1, y1"""
    q = [angles(o.matrix_world @ v.co) for o in one[1] for v in list(o.data.vertices)[::max(1, len(o.data.vertices) // 4000)]]; return [min(a for a, _ in q), min(b for _, b in q), max(a for a, _ in q), max(b for _, b in q)]


def render(path): sc = bpy.context.scene; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path; t0 = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', os.path.basename(path), '%.0f s' % (time.time() - t0), flush=True)


def clear(mat, seen={}):
    """light goes through it: panes, film"""
    if mat is None: return False
    if mat.name not in seen: seen[mat.name] = bool(mat.node_tree) and any(n.type in ('BSDF_TRANSPARENT', 'BSDF_GLASS', 'BSDF_REFRACTION') for n in mat.node_tree.nodes)
    return seen[mat.name]


def depths(px, rect):
    """how far the hall is, metres, one ray for each point of the picture's grid (rect: x, y, w, h in it), through glass; and which thing was met"""
    sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); eye = Vector(EYE); x0, y0, w, h = rect; far = np.zeros((h, w), np.float32); what = np.zeros((h, w), bool); names = {}
    ys = np.radians(YAW[0] + (x0 + np.arange(w) + .5) / px); ps = np.radians(PITCH[1] - (y0 + np.arange(h) + .5) / px); sy, cy = np.sin(ys), np.cos(ys)
    for j in range(h):
        cp, sp = math.cos(ps[j]), math.sin(ps[j])
        for i in range(w):
            d = Vector((-sy[i] * cp, -cy[i] * cp, sp)); at = eye; t = 0.
            for _ in range(8):
                ok, p, _n, k, o, _m = sc.ray_cast(dg, at, d)
                if not ok: break
                t = (p - eye).length; me = names.get(o.name)
                if me is None: q = o.evaluated_get(dg).data; me = names[o.name] = (q, [clear(m) for m in q.materials], bool(o.get('thing')))
                if not (me[1] and any(me[1]) and me[1][me[0].polygons[k].material_index % len(me[1])]): what[j, i] = me[2]; break
                at = p + d * .002
            far[j, i] = t
    return far, what


if WHAT == 'look':
    build(); device(int(OPT.get('spp', 48))); cam = eye_camera(float(OPT.get('px', 12))); sc = bpy.context.scene
    for n, e in enumerate(OPT['eyes'].split('/')):
        cam.location = [float(q) for q in e.split(',')]; render(os.path.join(OUT, 'look-%d.png' % n))

if WHAT == 'trial':      # all things at one of their places at once: set=0, 1 or 2; to look at, and to see where each lies
    build(); all_ = things(); device(int(OPT.get('spp', 48))); cam = eye_camera(float(OPT.get('px', 14)))
    for k in [int(q) for q in OPT.get('sets', '0,1,2').split(',')]:
        for id, one in all_.items(): z = stand(one, one[2]['spots'][k]); b = spread(one); print('THING %d %-11s yaw %6.1f..%6.1f pitch %6.1f..%6.1f  %.1f x %.1f deg, %.1f m, z %.2f' % (k, id, b[0], b[2], b[1], b[3], b[2] - b[0], b[3] - b[1], math.dist(one[2]['spots'][k]['at'][:2], EYE[:2]), z), flush=True)
        render(os.path.join(OUT, 'trial-%d.png' % k))

if WHAT == 'bake':
    px, deep = int(OPT.get('px', 24)), int(OPT.get('deep', 16)); build(); all_ = things(); device(int(OPT.get('spp', 220))); cam = eye_camera(px); sc = bpy.context.scene; r = sc.render; W, H = r.resolution_x, r.resolution_y
    home = [spread((None, [o])) for o in bpy.data.objects if o.name.startswith('ex_javelin') and not o.get('thing') and o.users_collection and not o.hide_render]; print('NOTE another aircraft in the hall at', home)
    if 'only' not in OPT:
        render(os.path.join(OUT, 'hall.png')); t0 = time.time(); far, _ = depths(deep, (0, 0, round((YAW[1] - YAW[0]) * deep), round((PITCH[1] - PITCH[0]) * deep))); np.save(os.path.join(OUT, 'hall.npy'), far); print('DEPTH hall %.0f s' % (time.time() - t0), far.min(), far.max(), flush=True)
        q = cam.data if hasattr(cam.data, 'panorama_type') else cam.data.cycles; keep = (q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max); q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = -math.pi, math.pi, -math.pi / 2, math.pi / 2
        r.resolution_x, r.resolution_y = 512, 256; cam.location = (0, EYE[1] - 1.45, 1.35); render(os.path.join(OUT, 'round.png')); q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = keep; r.resolution_x, r.resolution_y = W, H; cam.location = EYE
    out = []      # (a piece begins and ends on half degrees: whole points of both pictures)
    for id, one in all_.items():
        spots = []
        for k, spot in enumerate(one[2]['spots']):
            stand(one, spot); b = spread(one); b[3] = min(b[3], b[1] + 8.5) if id == 'aircraft' else b[3]      # (its wires are not part of what is looked for)
            low, high = lambda v: math.floor(v * 2) / 2, lambda v: math.ceil(v * 2) / 2; a0, a1 = max(YAW[0], low(b[0] - 1.1)), min(YAW[1], high(b[2] + 1.1)); p0, p1 = max(PITCH[0], low(b[1] - 2.6)), min(PITCH[1], high(b[3] + (.9 if id != 'aircraft' else 4)))
            name = '%s-%d' % (id, k); r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x = (a0 - YAW[0]) / (YAW[1] - YAW[0]), (a1 - YAW[0]) / (YAW[1] - YAW[0]); r.border_min_y, r.border_max_y = (p0 - PITCH[0]) / (PITCH[1] - PITCH[0]), (p1 - PITCH[0]) / (PITCH[1] - PITCH[0])
            render(os.path.join(OUT, name + '.png')); r.use_border = False; rect = [round((a0 - YAW[0]) * deep), round((PITCH[1] - p1) * deep), round((a1 - a0) * deep), round((p1 - p0) * deep)]; far, what = depths(deep, rect); np.savez(os.path.join(OUT, name + '.npz'), far=far, what=what)
            for o in one[1]: o.hide_render = o.hide_viewport = True
            spots.append(dict(name=name, box=[round(v, 3) for v in b], picture=[a0, p0, a1, p1], distance=round(math.dist(spot['at'][:2], EYE[:2]), 2), seen=int(what.sum()))); print('THING', name, 'covers %d points of the grid' % what.sum(), flush=True)
        out.append(dict(id=id, name=one[2]['name'], spots=spots))
    json.dump(dict(eye=EYE, yaw=YAW, pitch=PITCH, px=px, deep=deep, layout=LY.VERSION, home=home, things=out), open(os.path.join(OUT, 'things.json'), 'w'), indent=1); print('DONE')

if WHAT == 'cards':
    n = int(OPT.get('px', 240)); build(); all_ = things(); device(int(OPT.get('spp', 160))); sc = bpy.context.scene; r = sc.render; r.film_transparent = True; r.use_compositing = False; r.image_settings.color_mode = 'RGBA'; r.resolution_x = r.resolution_y = n; r.resolution_percentage = 100; r.use_border = False
    for o in bpy.data.objects:
        if not o.get('thing'): o.hide_render = True
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes.clear(); b = w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.55, .60, .68, 1); b.inputs[1].default_value = .9; q = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0], q.inputs[0])
    d = bpy.data.cameras.new('card'); cam = bpy.data.objects.new('card', d); sc.collection.objects.link(cam); sc.camera = cam; d.lens = 85; lights = []
    for at, size, power in (((-1.4, -1.6, 2.2), 1.6, 90), ((2.0, -.6, 1.2), 1.0, 45), ((.4, 2.0, 1.8), 1.4, 80)):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o['way'] = at; lights.append(o)
    for k, (id, one) in enumerate(all_.items()):
        e, objs, t = one; e.matrix_world = Matrix.Rotation(math.radians(t.get('card', 24)), 4, 'Z')
        for o in objs: o.hide_render = o.hide_viewport = o.name.startswith('t_wires')
        bpy.context.view_layer.update(); c = [o.matrix_world @ Vector(v) for o in objs if not o.hide_render for v in o.bound_box]; lo = Vector([min(v[i] for v in c) for i in range(3)]); hi = Vector([max(v[i] for v in c) for i in range(3)]); m = (lo + hi) / 2; s = (hi - lo).length
        cam.location = m + Vector((0, -math.cos(math.radians(14)), math.sin(math.radians(14)))) * s * 3; cam.rotation_euler = (m - cam.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get(); at, scale = cam.camera_fit_coords(deps, [v for o in objs if not o.hide_render for p in list(o.data.vertices)[::max(1, len(o.data.vertices) // 3000)] for v in o.matrix_world @ p.co]); cam.location = Vector(at) + (Vector(at) - m).normalized() * s * .10
        for o in lights: v = Vector(o['way']); o.location = m + v * s; o.data.size = 1.3 * s; o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); o.data.energy = {0: 90, 1: 45, 2: 80}[lights.index(o)] * s * s
        render(os.path.join(OUT, 'card-%d.png' % k))
        for o in objs: o.hide_render = o.hide_viewport = True

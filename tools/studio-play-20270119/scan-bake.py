"""The dark hall of POINT CLOUD NINE, made from the hall's own Blender model, so that it can be made again when the hall changes.

    blender -b --factory-startup -t 10 -P scan-bake.py -- <what> <out folder> [name=value ...]

what   look     small pictures of the hall from some eyes (eyes=x,y,z/x,y,z), to choose the place
       bake     the lit hall from the eye (hall.png), its depth (hall.npy) and round.png, the hall all round the scanner, for its reflections
things   the nine things alone in the hall's light, seen from three heights (cone-0.png, cone-0.npy), and points of the robot (robot.npy).
         scan-pack.py makes the files of the website from all this. About four minutes.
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
    t0 = time.time(); gone = {'point-cloud-nine', 'javelin-air', 'cfd', 'smelly'} # (the scanner itself, for one looks from it; the aircraft over the aisle, or it would be found instead of the one that is asked for; and two stands with their lamps that no longer belong to the hall)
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

if WHAT == 'bake':       # the lit hall from the eye and its depth
    px, deep = int(OPT.get('px', 24)), int(OPT.get('deep', 16)); build(); device(int(OPT.get('spp', 220))); cam = eye_camera(px); sc = bpy.context.scene; r = sc.render
    home = [spread((None, [o])) for o in bpy.data.objects if o.name.startswith('ex_javelin') and o.users_collection and not o.hide_render]; print('NOTE another aircraft in the hall at', home)
    render(os.path.join(OUT, 'hall.png')); t0 = time.time(); far, _ = depths(deep, (0, 0, round((YAW[1] - YAW[0]) * deep), round((PITCH[1] - PITCH[0]) * deep))); np.save(os.path.join(OUT, 'hall.npy'), far); print('DEPTH hall %.0f s' % (time.time() - t0), far.min(), far.max(), flush=True)
    q = cam.data if hasattr(cam.data, 'panorama_type') else cam.data.cycles; q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = -math.pi, math.pi, -math.pi / 2, math.pi / 2; r.resolution_x, r.resolution_y = 512, 256; cam.location = (0, EYE[1] - 1.45, 1.35); render(os.path.join(OUT, 'round.png'))
    json.dump(dict(eye=EYE, yaw=YAW, pitch=PITCH, px=px, deep=deep, layout=LY.VERSION, home=home), open(os.path.join(OUT, 'hall.json'), 'w'), indent=1); print('DONE')

if WHAT == 'things':     # the nine things by themselves, in the hall's light, each from three heights of the eye (as from 5, 8 and 15 m away): its picture and how far each point of it lies before or behind its middle. The game lays them
    # into the hall at any place and size. And the robot that drives about: points of its surface.
    AWAY, HIGH = 5., (2.25, 1.35, .75); n = int(OPT.get('px', 192)); m = n // 2; build(); others = list(bpy.data.objects); all_ = things(); device(int(OPT.get('spp', 160))); sc = bpy.context.scene; r = sc.render; r.film_transparent = True; r.use_compositing = False; r.image_settings.color_mode = 'RGBA'; r.resolution_percentage = 100; r.use_border = False
    for o in others: o.visible_camera = False; o.hide_viewport = True
    cam = eye_camera(4); q = cam.data if hasattr(cam.data, 'panorama_type') else cam.data.cycles; r.resolution_x = r.resolution_y = n; out = []
    for id, (e, objs, t) in all_.items():
        air = id == 'aircraft'; e.matrix_world = Matrix.Translation((0, EYE[1] - AWAY, 0)) @ Matrix.Rotation(math.radians(180 + t.get('turn', 20)), 4, 'Z')
        for o in objs: o.hide_render = o.hide_viewport = o.name.startswith('t_wires')
        bpy.context.view_layer.update(); c = [o.matrix_world @ v.co for o in objs if not o.hide_render for v in o.data.vertices]; lo = Vector([min(v[i] for v in c) for i in range(3)]); hi = Vector([max(v[i] for v in c) for i in range(3)]); mid = (lo + hi) / 2; tall = hi.z - lo.z; wide = max(hi.x - lo.x, tall); pad = 1.34 if id == 'cone' else 1.16; views = []      # (the cone's square foot reaches down)
        for k, h in enumerate((mid.z - AWAY * math.tan(math.radians(a)) for a in (11., 6.5, 4.)) if air else HIGH):
            cam.location = (0, EYE[1], h); d = mid - cam.location; away = d.length; p = math.degrees(math.asin(d.z / away)); half = math.degrees(pad * wide / 2 / away); q.longitude_min, q.longitude_max = -math.radians(half) / math.cos(math.radians(p)), math.radians(half) / math.cos(math.radians(p)); q.latitude_min, q.latitude_max = math.radians(p - half), math.radians(p + half)
            render(os.path.join(OUT, '%s-%d.png' % (id, k))); far = np.full((m, m), np.nan, np.float32); dg = bpy.context.evaluated_depsgraph_get(); eye = Vector(cam.location)
            for j in range(m):
                for i in range(m):
                    ya = math.radians(half / math.cos(math.radians(p)) * (2 * (i + .5) / m - 1)); pi = math.radians(p + half * (1 - 2 * (j + .5) / m)); ok, w, *_ = sc.ray_cast(dg, eye, Vector((-math.sin(ya) * math.cos(pi), -math.cos(ya) * math.cos(pi), math.sin(pi))))
                    if ok: far[j, i] = (w - eye).length - away
            np.save(os.path.join(OUT, '%s-%d.npy' % (id, k)), far); print('THING', id, k, 'covers %d of %d' % (np.isfinite(far).sum(), m * m), 'from %.2f to %.2f m' % (np.nanmin(far), np.nanmax(far)), flush=True)
        for o in objs: o.hide_render = o.hide_viewport = True
        out.append(dict(id=id, name=t['name'], wide=round(hi.x - lo.x, 3), tall=round(tall, 3), side=round(pad * wide, 3)))
    # the robot: points spread evenly over what of it can be seen from outside, with the way each looks and how light it is
    from mathutils.bvhtree import BVHTree
    import random
    o = bpy.data.objects['ex_ftc_i']; o.hide_viewport = False; bpy.context.view_layer.update(); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); tree = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(t.vertices) for t in me.loop_triangles]); rnd = random.Random(5); tone = []
    for s in o.material_slots:
        b = next((n for n in s.material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); c = b.inputs['Base Color'].default_value if b else (.5, .5, .5); tone.append((.25 * c[0] + .6 * c[1] + .15 * c[2]) ** .5)
    ways = [Vector(v).normalized() for v in [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (0, .5, 1) if (x, y, z) != (0, 0, 0)]]; tris = list(me.loop_triangles); areas = [t.area for t in tris]; pts = []; big = max(o.dimensions) * 3; back = o.matrix_world.to_scale()[0]
    while len(pts) < 4200:
        for t in rnd.choices(tris, areas, k=2000):
            u, v = rnd.random(), rnd.random(); u, v = (1 - u, 1 - v) if u + v > 1 else (u, v); a_, b_, c_ = [me.vertices[i].co for i in t.vertices]; p = a_ + (b_ - a_) * u + (c_ - a_) * v; no = t.normal
            seen = next((w for w in ways if abs(no.dot(w)) > .15 and tree.ray_cast(p + w * 1e-4 * big, w)[0] is None), None)
            if seen is None: continue
            no = no if no.dot(seen) > 0 else -no; pts.append((*p, *no, tone[t.material_index % len(tone)]))
            if len(pts) == 4200: break
    q = np.array((Matrix.Rotation(math.radians(-4), 3, 'Z') @ o.matrix_world.to_3x3().normalized())); pts = np.array(pts, np.float64); pts[:, :3] = pts[:, :3] @ q.T; pts[:, 3:6] = pts[:, 3:6] @ q.T; np.save(os.path.join(OUT, 'robot.npy'), pts.astype(np.float32)); # (upright, without the turn it has on its stand)
    json.dump(out, open(os.path.join(OUT, 'things.json'), 'w'), indent=1); print('ROBOT', len(pts), [round(v, 3) for v in o.dimensions], back); print('DONE')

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

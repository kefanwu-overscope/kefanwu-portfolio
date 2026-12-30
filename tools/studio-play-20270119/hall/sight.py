"""blender -b --factory-startup -t 8 -P sight.py -- <out folder> [ids,...|-] [render]
Can the player reach the control and see the screen? For every machine with a screen: rays from the player's eye and from a visitor's eye 2 m behind to a grid of points on the screen, what stops them counts (glass does not). With render: a small picture from each eye."""
import bpy, sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, hall_layout as LY, hall_gc as mod
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; IDS = a[1].split(',') if len(a) > 1 and a[1] != '-' else None; bpy.ops.wm.read_factory_settings(use_empty=True); mod.build('wide'); sc = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); D = {i['id']: i for i in LY.data()['items']}; rows = []


def see(eye, p):
    """what stands between: None or the name of the thing"""
    o, d = Vector(eye), Vector(p) - Vector(eye); L = d.length; d.normalize(); s = 0
    while s < L - .075:
        hit, at, n, i, ob, m = sc.ray_cast(dg, o + d * s, d, distance=L - .075 - s)
        if not hit: return None
        mt = ob.material_slots[ob.data.polygons[i].material_index].material if ob.material_slots else None
        if mt and mt.name.startswith('glass'): s = (at - o).length + .002; continue
        return ob.name
    return None


for st in LY.ITEMS:
    if not st.get('hands') or (IDS and st['id'] not in IDS): continue
    pl = D[st['id']]['play']; eye = Vector((*pl['stand'], pl['eye'])); hand = Vector(pl['hands']); sho = eye - Vector((0, 0, .22 if not pl.get('seated') else .20)); reach = (hand - sho).length; row = dict(id=st['id'], eye=[round(v, 2) for v in eye], reach=round(reach, 2))
    if st.get('screen'):
        (sx, sy, sz), sw, sh = st['screen']; c = Vector((*LY.world(st, sx, sy), sz)); u = Vector((*LY.world(st, 1, 0), 0)) - Vector((*LY.world(st, 0, 0), 0)); back = Vector((*LY.world(st, 0, -1), 0)) - Vector((*LY.world(st, 0, 0), 0)); q = Vector((eye.x, eye.y, 0)) + back * 2.0; vis = Vector((q.x, q.y, LY.EYE)); row['visitor'] = [round(v, 2) for v in vis]; v = c - eye; row['up'] = round(math.degrees(math.atan2(v.z, math.hypot(v.x, v.y)))); row['side'] = round(math.degrees(math.asin(max(-1, min(1, v.normalized().dot(u)))))); row['far'] = round(v.length, 2)
        for name, e in (('player', eye), ('behind', vis)):
            n, m, hid, who, top = 40, 24, 0, {}, 0.
            for i in range(n):
                for j in range(m):
                    x, z = ((i + .5) / n - .5) * sw, ((j + .5) / m - .5) * sh; dy = 0.
                    if st['id'] == 'full-throttle': t = math.asin(x / 2.37 if abs(x) < 2.37 else 1); dy = -2.37 * (1 - math.cos(t))
                    p = c + u * x + back * (-dy * 0 - dy) + Vector((0, 0, z)); w = see(e, p)
                    if w: hid += 1; who[w] = who.get(w, 0) + 1; top = max(top, (j + 1) / m)
            row[name] = round(100 * hid / n / m, 1); row[name + '_top'] = round(100 * top); row[name + '_what'] = {k: round(100 * v_ / n / m, 1) for k, v_ in sorted(who.items(), key=lambda kv: -kv[1])[:3]}
        if len(a) > 2:
            for name, e in (('player', eye), ('behind', vis)):
                cam = kit.camera(e, c - Vector((0, 0, .15)), 62, 1.5); r = sc.render; r.resolution_y, r.resolution_x, r.resolution_percentage = 340, 510, 100; r.image_settings.file_format = 'PNG'; sc.cycles.samples = 24; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
                for d in pr.devices: d.use = d.type == 'OPTIX'
                sc.cycles.device = 'GPU'; r.filepath = os.path.join(OUT, 'eye-%s-%s.png' % (st['id'], name)); bpy.ops.render.render(write_still=True)
    rows.append(row); print('SIGHT', json.dumps(row), flush=True)
json.dump(rows, open(os.path.join(OUT, 'sight.json'), 'w'), indent=1)

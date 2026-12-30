"""blender -b <hall-vN.blend> -t 8 -P export.py -- <raw folder> <zone,zone,...|all>
Step 1 of the way from the drawn hall to files: writes what stands in a zone as plain numbers (raw/<zone>.json + .bin), in the hall's
own axes (x across, y into the hall, z up, metres). Meshes as they are drawn (modifiers in), materials read from their nodes, the
project's models only as names with their places. The saved scene is only read."""
import bpy, sys, os, json, re
import numpy as np
out, want = sys.argv[sys.argv.index('--') + 1:][:2]
ZONES = {'room': 'room', 'sign': 'sign', 'sign-upright': 'sign-phone', **{'zone-' + k: k for k in ('entrance', 'racing', 'showpiece', 'center', 'music', 'workshop', 'pool', 'robots')}}
want = list(ZONES.values()) + ['exhibits'] if want == 'all' else want.split(',')


# ---------------------------------------------------------------- materials: what each node tree of the hall's kit says, noise at its middle
TINT = dict(now='')      # colour that is painted on the points of a model: its mean for each finish


def val(s):
    if not s.is_linked:
        v = s.default_value; return [float(q) for q in v][:3] if hasattr(v, '__len__') else float(v)
    n = s.links[0].from_node; I = n.inputs
    if n.type == 'MAP_RANGE': return (val(I[3]) + val(I[4])) / 2
    if n.type == 'MATH':
        a, b = val(I[0]), val(I[1]); a = a if isinstance(a, float) else a[0]; b = b if isinstance(b, float) else b[0]
        return dict(ADD=a + b, SUBTRACT=a - b, MULTIPLY=a * b, MINIMUM=min(a, b), MAXIMUM=max(a, b), GREATER_THAN=.3, LESS_THAN=.3).get(n.operation, a)
    if n.type == 'MIX':
        f, a, b = val(I[0]), val(I[6]), val(I[7]); f = f if isinstance(f, float) else f[0]
        if n.data_type == 'FLOAT': a, b = val(I[2]), val(I[3]); return a + (b - a) * f
        a, b = [v if isinstance(v, list) else [v] * 3 for v in (a, b)]; how = dict(MIX=lambda x, y: y, MULTIPLY=lambda x, y: x * y, ADD=lambda x, y: x + y, SUBTRACT=lambda x, y: x - y, SCREEN=lambda x, y: 1 - (1 - x) * (1 - y), DARKEN=min, LIGHTEN=max, OVERLAY=lambda x, y: 2 * x * y if x < .5 else 1 - 2 * (1 - x) * (1 - y)).get(n.blend_type)
        if not how: print('RAW unknown blend', n.blend_type, flush=True); how = lambda x, y: x
        return [x + (how(x, y) - x) * f for x, y in zip(a, b)]
    if n.type in ('VERTEX_COLOR', 'ATTRIBUTE'): return TINT.get((TINT['now'], n.layer_name if n.type == 'VERTEX_COLOR' else n.attribute_name), [1., 1., 1.])
    if n.type == 'VALTORGB': return [float(q) for q in n.color_ramp.evaluate(.5)][:3]
    return .5


def material(m):
    TINT['now'] = m.name; kind = m.name.split('(')[0]; t = m.node_tree; b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED' and n.outputs[0].is_linked), None); r = dict(name=m.name, kind=kind)
    if b:
        g = lambda k: b.inputs[k]; r.update(color=val(g('Base Color')), rough=val(g('Roughness')), metal=val(g('Metallic')), coat=val(g('Coat Weight')), coatRough=val(g('Coat Roughness')), spec=val(g('Specular IOR Level')))
    pic = next((n.image for n in t.nodes if n.type == 'TEX_IMAGE' and n.image), None)
    if pic: r['picture'] = pic.name; r['path'] = bpy.path.abspath(pic.filepath)
    if kind == 'neon':
        e = next(n for n in t.nodes if n.type == 'EMISSION' and not n.inputs[0].is_linked); k = next(n for n in t.nodes if n.type == 'MAP_RANGE'); r.update(color=val(e.inputs[0]), cast=val(e.inputs[1]), see=k.inputs[4].default_value / 1.5)
    elif kind == 'glow': r.update(body=r['color'], color=val(b.inputs['Emission Color']), see=val(b.inputs['Emission Strength']))
    elif kind == 'lit':
        d = [n.inputs[1].default_value for n in t.nodes if n.type == 'MATH' and n.operation == 'DIVIDE']; k = next(n for n in t.nodes if n.type == 'MAP_RANGE'); mx = next(n for n in t.nodes if n.type == 'MIX'); r.update(col=[float(q) for q in mx.inputs[7].default_value][:3], see=k.inputs[4].default_value / .7, half=d[:2], cast=next(n for n in t.nodes if n.type == 'MATH' and n.operation == 'ADD' and any(l.to_node == b for l in n.outputs[0].links)).inputs[1].default_value)
    elif kind == 'printed': r.update(own=b.inputs['Emission Strength'].default_value)
    elif kind == 'screen': r.update(power=b.inputs['Emission Strength'].default_value, gamma=next(n for n in t.nodes if n.type == 'GAMMA').inputs[1].default_value, sat=next(n for n in t.nodes if n.type == 'HUE_SAT').inputs['Saturation'].default_value)
    elif kind == 'glass': r.update(color=[float(q) for q in next(n for n in t.nodes if n.type == 'BSDF_TRANSPARENT').inputs[0].default_value][:3])
    return r


dg = bpy.context.evaluated_depsgraph_get()

FIRST = {}      # a model may stand in the hall in two states (the Mk.7 seat with the tubes it was tried on, and without them in the cockpits): the second one has a name of its own
def shape_of(o, key):
    if not FIRST:
        for q in sorted(bpy.data.objects, key=lambda q: q.name):
            if q.name.startswith('ex_') and q.type == 'MESH' and q.users_scene: FIRST.setdefault(re.sub(r'(_i)?(\.\d+)?$', '', q.name)[3:], []).append(len(q.data.polygons))
    n = list(dict.fromkeys(FIRST[key])).index(len(o.data.polygons)); return key + ('~%d' % n if n else '')


def dump(zone, coll):
    objs, models, mats, blob, at = [], [], [], [], 0; index = {}
    def put(a):
        nonlocal at
        a = np.ascontiguousarray(a); d = a.tobytes(); d += b'\0' * (-len(d) % 4); blob.append(d); o = at; at += len(d); return [o, a.dtype.str[1:], int(a.size)]
    def take(o, item):
        if o.hide_render or o.type != 'MESH': return
        W = np.array(o.matrix_world)
        if o.name.startswith('ex_mk8-'):      # the cockpits' front end comes from its own light files (front.mjs): here only where it stands, and whether it has its right wheel
            part = re.sub(r'(_i)?(\.\d+)?$', '', o.name)[7:]; key = {'frame': 'front-end', 'wheel-right': 'front-end-wheel'}.get(part)
            if key: models.append(dict(item=item, object=o.name, key=key, matrix=next(np.array(q.matrix_world) for q in coll.all_objects if re.match(r'ex_mk8-frame_i', q.name) and q.users_collection[0] == o.users_collection[0]).T.ravel().tolist(), data=o.data.name))
            return
        if o.name.startswith('ex_'): key = re.sub(r'(_i)?(\.\d+)?$', '', o.name)[3:]; models.append(dict(item=item, object=o.name, key=key, shape=shape_of(o, key), matrix=W.T.ravel().tolist(), data=o.data.name)); return
        ev = o.evaluated_get(dg); me = ev.to_mesh(preserve_all_data_layers=True, depsgraph=dg); me.calc_loop_triangles(); nv, nl, nt = len(me.vertices), len(me.loops), len(me.loop_triangles)
        co = np.empty(nv * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
        lt = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('loops', lt); vt = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('vertices', vt); mi = np.empty(nt, 'i4'); me.loop_triangles.foreach_get('material_index', mi)
        P = co @ W[:3, :3].T + W[:3, 3]; N = no @ np.linalg.inv(W[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        if np.linalg.det(W[:3, :3]) < 0: lt = lt.reshape(-1, 3)[:, ::-1].ravel(); vt = vt.reshape(-1, 3)[:, ::-1].ravel()
        slot = []
        for s in o.material_slots:
            m = s.material
            if m.name not in index: index[m.name] = len(mats); mats.append(material(m))
            slot.append(index[m.name])
        rec = dict(item=item, name=o.name, matrix=W.T.ravel().tolist(), position=put(P.astype('f4')), vertex=put(vt.astype('u4')), normal=put(N[lt].astype('f4')), material=put(np.array(slot, 'u2')[mi]))
        if me.uv_layers and me.uv_layers.active and (o.name.startswith('face') or any('picture' in mats[i] or mats[i]['kind'] == 'woven' for i in slot)): uv = np.empty(nl * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', uv); rec['uv'] = put(uv.reshape(-1, 2)[lt])
        objs.append(rec); ev.to_mesh_clear()
    if coll.children:
        for c in coll.children: [take(o, c.name) for o in c.objects]
    [take(o, zone) for o in coll.objects]
    json.dump(dict(zone=zone, scene=os.path.basename(bpy.data.filepath), objects=objs, models=models, materials=mats), open(os.path.join(out, zone + '.json'), 'w')); open(os.path.join(out, zone + '.bin'), 'wb').write(b''.join(blob)); print('RAW', zone, len(objs), 'objects', sum(r['vertex'][2] for r in objs) // 3, 'triangles', len(mats), 'materials', len(models), 'models', flush=True)


def exhibits():      # the project's models by themselves, once each, in their own axes: for the reduced copies and for bike and jacket
    objs, mats, blob, at = [], [], [], 0; index, done = {}, set()
    def put(a):
        nonlocal at
        a = np.ascontiguousarray(a); d = a.tobytes(); d += b'\0' * (-len(d) % 4); blob.append(d); o = at; at += len(d); return [o, a.dtype.str[1:], int(a.size)]
    for o in sorted(bpy.data.objects, key=lambda o: o.name):
        if not o.name.startswith('ex_') or o.name.startswith('ex_mk8-') or o.type != 'MESH' or not o.users_scene: continue
        key = shape_of(o, re.sub(r'(_i)?(\.\d+)?$', '', o.name)[3:])
        if key in done: continue
        done.add(key); ev = o.evaluated_get(dg); me = ev.to_mesh(preserve_all_data_layers=True, depsgraph=dg); me.calc_loop_triangles(); nv, nl, nt = len(me.vertices), len(me.loops), len(me.loop_triangles)
        co = np.empty(nv * 3, 'f4'); me.vertices.foreach_get('co', co); no = np.empty(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', no); lt = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('loops', lt); vt = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('vertices', vt); mi = np.empty(nt, 'i4'); me.loop_triangles.foreach_get('material_index', mi); slot = []
        for tint in [*me.color_attributes, *(o.data.color_attributes if len(o.data.loops) == nl and len(o.data.vertices) == nv else [])]:
            c = np.empty(4 * len(tint.data), 'f4'); tint.data.foreach_get('color', c); c = c.reshape(-1, 4)[:, :3]; c = c[vt if tint.domain == 'POINT' else lt].reshape(-1, 3, 3).mean(1)
            for i, s in enumerate(o.material_slots):
                at_ = (s.material.name, tint.name)      # two layers may have one name, one of them blank
                if (mi == i).any() and min(TINT.get(at_, [1.])) > .99: TINT[at_] = [float(q) for q in c[mi == i].mean(0)]
        for s in o.material_slots:
            m = s.material
            if m.name not in index: index[m.name] = len(mats); mats.append(dict(**{**dict(color=.5), **{k: v for k, v in material(m).items()}}))
            slot.append(index[m.name])
        objs.append(dict(key=key, name=o.name, position=put(co), vertex=put(vt.astype('u4')), normal=put(no.reshape(-1, 3)[lt].astype('f4')), material=put(np.array(slot, 'u2')[mi]))); print('RAW model', key, nt, 'triangles', len(slot), 'materials', flush=True); ev.to_mesh_clear()
    json.dump(dict(zone='exhibits', objects=objs, models=[], materials=mats), open(os.path.join(out, 'exhibits.json'), 'w')); open(os.path.join(out, 'exhibits.bin'), 'wb').write(b''.join(blob))


os.makedirs(out, exist_ok=True)
if 'exhibits' in want: exhibits()
for name, zone in ZONES.items():
    if zone in want and name in bpy.data.collections: dump(zone, bpy.data.collections[name])

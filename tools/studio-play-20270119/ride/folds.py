# The clothes' and the bag's thin copies, their places in one picture, and that picture: folds as normals, shade, and how near the dark shirt lies.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import sizes as Z, rider as RIDER, gear as G
from sizes import V, worn
SIZE = 1024
def label(name, C):                                                           # which piece of the pattern a triangle belongs to
    Q = RIDER.local(C)
    if name in ('jacket', 'hood'):
        L = np.where(Q[:, 1] > RIDER.CY, 1, 2)
        if name == 'hood': return np.where(C[:, 0] > 0, 1, 2)
        for s, b in ((1, 3), (-1, 5)): a, f = RIDER.arm(C, s); S, E, W = (np.array(q[s]) for q in (Z.SHOULDER, Z.ELBOW, Z.WRIST)); n = np.cross(E - S, W - E); n /= np.linalg.norm(n); on = a > .5; L[on] = b + (((C[on] - E) @ n) > 0)
        return L
    if name == 'trousers':
        L = np.zeros(len(C), int)
        for s, b in ((1, 1), (-1, 3)): H, K, A = (np.array(q[s]) for q in (Z.HIPS, Z.KNEE, Z.ANKLE)); n = np.cross(K - H, A - K); n /= np.linalg.norm(n); n *= np.sign(n[0]); on = C[:, 0] * s > 0; L[on] = b + (((C[on] - K) @ n) > 0)
        return L
    return None
def lows(count, bake):
    cache = os.path.join(WORK, 'lows.blend'); names = ['jacket', 'trousers', 'hood', 'Backpack', 'Backpack: bag']
    if not bake and os.path.exists(cache):
        with bpy.data.libraries.load(cache) as (a, b): b.objects = list(a.objects)
        out = {}
        for o in b.objects: link(o); out[o['base']] = o
        return out
    parts = {o.name.split('.')[0]: o for o in RIDER.build()}; high = {n: parts[n] for n in names}; low = {}
    for n in names:
        o = copy(high[n], n + ' low'); share = count.get(n, {'Backpack': 2200, 'Backpack: bag': 2200}.get(n)) / tris(o); modify(o, 'DECIMATE', ratio=share, use_collapse_triangulate=True); done(o, None, high[n]['bone'], 180); o['low'] = 1; o['base'] = n; low[n] = o
        L = label(n, np.array([tuple(p.center) for p in o.data.polygons])); layer = o.data.uv_layers.new(name='uv') if not o.data.uv_layers else o.data.uv_layers[0]; bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        if L is not None:
            for _ in range(3):                                                # smooth borders between the pieces
                M = L.copy()
                for f in bm.faces:
                    nb = [L[g.index] for e in f.edges for g in e.link_faces if g is not f]
                    if nb and max(nb, key=nb.count) != L[f.index] and nb.count(L[f.index]) <= 1: M[f.index] = max(nb, key=nb.count)
                L = M
            for e in bm.edges: e.seam = len(e.link_faces) == 2 and L[e.link_faces[0].index] != L[e.link_faces[1].index]
        bm.to_mesh(o.data); bm.free()
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            bpy.context.view_layer.objects.active = o; [q.select_set(q is o) for q in bpy.context.view_layer.objects]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
            if L is not None: bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004)
            else: bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004, area_weight=.5)
            bpy.ops.object.mode_set(mode='OBJECT')
    objs = list(low.values()); [q.select_set(q in objs) for q in bpy.context.view_layer.objects]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.006, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.concatenate([np.array([tuple(l.uv) for l in o.data.uv_layers[0].data]) for o in objs]); print('uv', u.min(0), u.max(0))
    # shade and nearness of the shirt, corner by corner on the full cloth
    everything = [o for o in parts.values()]; import bike; everything += bike.build(); body = np.load(os.path.join(WORK, 'cloth-body.npz')); shirt = BVHTree.FromPolygons([tuple(p) for p in body['P']], [tuple(x) for x in body['T'].tolist()]); V_, F_ = [], []
    for o in bpy.data.objects:
        if o.type != 'MESH' or 'low' in o or o.data.materials[0].name.split('.')[0] in ('screen', 'net'): continue
        k = len(V_); V_ += [tuple(v.co) for v in o.data.vertices]; F_ += [tuple(k + i for i in p.vertices) for p in o.data.polygons]
    whole = BVHTree.FromPolygons(V_, F_); i = np.arange(96) + .5; f = np.arccos(1 - 2 * i / 96); g = math.pi * (1 + 5 ** .5) * i; H = np.stack([np.cos(g) * np.sin(f), np.sin(g) * np.sin(f), np.cos(f)], 1); HV = [V(h) for h in H]
    for n, o in high.items():
        me = o.data; VN = np.empty(len(me.vertices) * 3, np.float32); me.vertex_normals.foreach_get('vector', VN); VN = VN.reshape(-1, 3); cos = VN @ H.T; col = me.color_attributes.new('folds', 'FLOAT_COLOR', 'POINT'); data = np.ones((len(me.vertices), 4), np.float32)
        for v in me.vertices:
            p = v.co + V(VN[v.index]) * .002; got = tot = 0.0
            for h in np.nonzero(cos[v.index] > .06)[0]:
                c = cos[v.index, h]; tot += c; d = whole.ray_cast(p, HV[h], .55)[3]; got += c * (1.0 if d is None and HV[h].z > -.15 else .6 if d is None else max(0.0, min(1.0, (d - .05) / .5)) * .85)
            data[v.index, 0] = got / max(1e-6, tot); data[v.index, 1] = min(1, max(0, 1 - ((shirt.find_nearest(v.co)[3] or 0) - .003) / .055)) if n in ('jacket', 'hood') else 0
        # softened a little over neighbours, so that single rays do not show
        E = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
        for _ in range(3): s = data[:, :2].copy(); w = np.ones(len(s)); np.add.at(s, E[:, 0], data[E[:, 1], :2]); np.add.at(s, E[:, 1], data[E[:, 0], :2]); np.add.at(w, E.ravel(), 1); data[:, :2] = s / w[:, None]
        col.data.foreach_set('color', data.ravel()); print('shade', n, data[:, 0].mean().round(3), 'near', data[:, 1].mean().round(3), flush=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; bpy.ops.preferences.addon_enable(module='cycles') if 'cycles' not in bpy.context.preferences.addons else None; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = 16
    images = {k: bpy.data.images.new(k, SIZE, SIZE, float_buffer=True, is_data=True) for k in ('normal', 'shade')}; em = bpy.data.materials.new('see folds'); em.use_nodes = True; t = em.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'folds'; e = t.nodes.new('ShaderNodeEmission'); mo = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(a.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], mo.inputs[0])
    first = True
    for n, lo in low.items():
        for o in bpy.data.objects: o.hide_render = o not in (lo, high[n])
        m = bpy.data.materials.new('target'); m.use_nodes = True; node = m.node_tree.nodes.new('ShaderNodeTexImage'); keep = [x.name for x in lo.data.materials]; lo.data.materials.clear(); lo.data.materials.append(m); old = [x for x in high[n].data.materials]; high[n].data.materials.clear(); high[n].data.materials.append(em); m.node_tree.nodes.active = node
        [q.select_set(q in (lo, high[n])) for q in bpy.context.view_layer.objects]; bpy.context.view_layer.objects.active = lo
        for kind, what in (('normal', 'NORMAL'), ('shade', 'EMIT')): node.image = images[kind]; bpy.ops.object.bake(type=what, use_selected_to_active=True, cage_extrusion=.010, max_ray_distance=.028, margin=10, use_clear=first, target='IMAGE_TEXTURES', **(dict(normal_space='TANGENT') if what == 'NORMAL' else {}))
        first = False; lo.data.materials.clear(); [lo.data.materials.append(material(k.split('.')[0])) for k in keep]
    A = {}
    for k, im in images.items(): p = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(p); A[k] = p.reshape(SIZE, SIZE, 4)
    np.savez(os.path.join(WORK, 'folds.npz'), normal=A['normal'][..., :3], shade=A['shade'][..., :3]); [setattr(o, 'hide_render', False) for o in bpy.data.objects]; bpy.data.libraries.write(cache, set(low.values()))
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and 'low' not in o]: bpy.data.objects.remove(o)
    return low

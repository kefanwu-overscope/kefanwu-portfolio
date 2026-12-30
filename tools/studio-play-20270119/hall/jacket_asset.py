"""blender -b --factory-startup -P jacket_asset.py -- <manifest.json> <out.blend> [ratio]
jA/Cket for the hall: the outer parts of the published package (jacket, light strips, pack, straps, hoses, clamps). What the closed pack hides is left out.
One object in true metres, z up, foot at 0; the wearer's front looks to -Y. ratio < 1 thins it, to see what a copy for the hall would look like."""
import bpy, sys, os, json, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit import principled; from mathutils import Matrix, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]; man, out = a[:2]; ratio = float(a[2]) if len(a) > 2 else 1; m = json.load(open(man)); raw = gzip.open(os.path.join(os.path.dirname(man), m['buffers']['geometry']['url'])).read(); MM = .008


def view(d):
    n, k = d['count'], d.get('itemSize', 1); L = n * k; off = d.get('byteOffset', 0); size = {'uint8': 1, 'uint16': 2, 'uint32': 4, 'float32': 4}[d.get('componentType', 'float32')]; b = np.frombuffer(raw, np.uint8, L * size, off)
    if d.get('componentType', 'float32') == 'float32': return b.view(np.float32).reshape(n, k).astype(float)
    v = sum(b[i * L:(i + 1) * L].astype(np.uint64) << (8 * i) for i in range(size)) if d.get('byteOrder') else b.view('<u%d' % size).astype(np.uint64); v = v.reshape(n, k)
    if d.get('predictor'): v = np.cumsum(v, axis=0, dtype=np.uint64) % (1 << (8 * size))
    v = v.astype(float); return v * np.array(d['decode']['scale']) + np.array(d['decode']['offset']) if d.get('decode') else v


bpy.ops.wm.read_factory_settings(use_empty=True); obs = []
def finish_(mat, s):
    n, b, o = principled(mat); c = s['baseColor'][:3]; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = s['metalness']; b.inputs['Roughness'].default_value = s['roughness']; name = s['name']
    if name.startswith('Translucent white'):      # a milky film: thin where one looks straight at it, dense at its folds
        lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .45; b.inputs['Base Color'].default_value = (.70, .74, .76, 1); b.inputs['Roughness'].default_value = .42; tl = n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = (.80, .84, .86, 1); m1 = n.new('ShaderNodeMixShader'); m1.inputs[0].default_value = .45; n.set(m1.inputs[1], b.outputs[0]); n.set(m1.inputs[2], tl)
        tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.95, .96, .97, 1); m2 = n.new('ShaderNodeMixShader'); n.set(m2.inputs[0], n.lerp(lw.outputs[1], .44, .92)); n.set(m2.inputs[1], tr); n.set(m2.inputs[2], m1); n.t.links.new(m2.outputs[0], o.inputs[0])
    elif 'fabric' in name or 'straps' in name: b.inputs['Sheen Weight'].default_value = .08; b.inputs['Sheen Roughness'].default_value = .5; b.inputs['Base Color'].default_value = (*[1.15 * q for q in c], 1)
    elif 'Light strip' in name: b.inputs['Emission Color'].default_value = (.80, .95, 1, 1); b.inputs['Emission Strength'].default_value = 0.
mats = {}
for x in m['nodes']:
    if x['group'] != 'whole' or x['name'].startswith(('Heater', 'Battery')): continue
    g = x['geometry']; P = view(g['position']); I = view(g['index']).astype(int).ravel(); N = view(g['normal']); t = x['transform']; qx, qy, qz, qw = t['quaternion']; Q = np.array(Quaternion((qw, qx, qy, qz)).to_matrix()); P = P * np.array(t['scale']) @ Q.T + np.array(t['position']); N = N @ Q.T
    P = P / MM / 1000 * np.array([-1, -1, 1]); N = N * np.array([-1, -1, 1])      # half a turn about z
    F = I.reshape(-1, 3); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); back = (fn * N[F].sum(1)).sum(1) < 0; F[back] = F[back][:, ::-1]      # one face where the film has two on the same points
    key = np.sort(np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel()[F], axis=1); F = F[np.unique(key, axis=0, return_index=True)[1]]
    me = bpy.data.meshes.new(x['name']); me.from_pydata(P.tolist(), [], F.tolist()); me.validate(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); L = np.linalg.norm(N, axis=1, keepdims=True); me.normals_split_custom_set_from_vertices((N / np.maximum(L, 1e-6)).tolist())
    s = m['materials'][x['materialIndices'][0]]
    if s['name'] not in mats: mats[s['name']] = bpy.data.materials.new('jk_' + s['name']); mats[s['name']].use_nodes = True; finish_(mats[s['name']], s)
    me.materials.append(mats[s['name']]); o = bpy.data.objects.new(x['name'], me); bpy.context.scene.collection.objects.link(o); obs.append(o)
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = 'ex_jacket'
if ratio < 1: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = ratio; bpy.ops.object.modifier_apply(modifier='d')
co = np.array([v.co for v in o.data.vertices]); lo, hi = co.min(0), co.max(0); o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); o['front'] = 0.; o.rotation_mode = 'XYZ'
print('JACKET size mm', [round(1000 * q) for q in hi - lo], 'triangles', len(o.data.polygons)); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)

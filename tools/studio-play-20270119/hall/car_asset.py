"""blender -b --factory-startup -P car_asset.py -- <checkout that holds the race car> <out.blend>
The race games' own car (assets/play/20270119/race/car-near.17998ab3f8dc4186.glb.gz, one half, middle, wheel and spokes) put together as race-car-real.js does it, at rest, in true metres:
ex_car without a driver (it stands on FULL THROTTLE), ex_cardriver with one (for the pictures on the screens), ex_carfar the light level without a driver. Forward is +Y, left is -X."""
import bpy, sys, os, re, json, gzip, struct, numpy as np
src, out = sys.argv[sys.argv.index('--') + 1:][:2]; js = open(os.path.join(src, 'play/20270203/race-car-real.js'), encoding='utf8').read(); bpy.ops.wm.read_factory_settings(use_empty=True)
env = dict(BLUE=[.008, .080, .345], CARBON=[.026, .027, .029], BLACK=[.0105, .0105, .0115], WHITE=[.60, .61, .62], RED=[.40, .012, .014], ALLOY=[.50, .505, .51]); body = re.search(r'const STUFF = \[(.*?)\n\]\.map', js, re.S).group(1)
STUFF = [(m[0], env.get(m[1]) or json.loads(re.sub(r'(?<![\d.])\.', '0.', m[1])), [float(q) for q in m[2].split(',')[:3]]) for m in re.findall(r"\['(\w+)', (\[[^\]]*\]|[A-Z]+), ([^\]]*)\]", body)]; print(len(STUFF), 'materials')
WHEEL = dict(front=(.635, .23, .77), rear=(.625, .23, -.77)); PEOPLE = {'helmet', 'visor', 'suit', 'suit2', 'suit3', 'glove', 'glovepalm', 'hans', 'neck', 'headtrim', 'belt', 'buckle'}


def read(name):
    d = gzip.open(os.path.join(src, 'assets/play/20270119/race/%s.glb.gz' % name)).read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; C = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
    def get(k):
        a = j['accessors'][k]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or t.itemsize * c
        q = np.frombuffer(b, 'u1', count=s * (a['count'] - 1) + t.itemsize * c, offset=o); q = np.lib.stride_tricks.as_strided(q, (a['count'], t.itemsize * c), (s, 1)).copy().view(t).reshape(a['count'], c).astype(float)
        return q / dict(i1=127, u1=255, i2=32767, u2=65535)[t.str[1:]] if a.get('normalized') else q
    out = []
    for q in j['nodes']: p = j['meshes'][q['mesh']]['primitives'][0]; out.append((get(p['attributes']['POSITION']) * np.array(q.get('scale', [1, 1, 1])) + np.array(q.get('translation', [0, 0, 0])), get(p['indices']).astype(int).reshape(-1, 3), get(p['attributes']['_KIND'])))
    return out


MAT = {}
def material(k):
    if k not in MAT:
        name, col, (rough, metal, coat) = STUFF[k]; m = bpy.data.materials.new('car_' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08; MAT[k] = m
        if name == 'lamp': b.inputs['Emission Color'].default_value = (1, .01, .01, 1); b.inputs['Emission Strength'].default_value = .5
    return MAT[k]


def car(name, file, people):
    left, middle, wheel, spoke = read(file)[:4]; V, F, K, n = [], [], [], 0
    def add(part, right, move=(0, 0, 0)):
        nonlocal n
        P, I, kind = part; h = -1 if right else 1; q = np.stack([h * (P[:, 0] + move[0]), P[:, 1] + move[1], P[:, 2] + move[2]], 1); V.append(np.stack([-q[:, 0], q[:, 2], q[:, 1]], 1)); k = kind[I[:, 0], 0].astype(int); keep = np.array([people or STUFF[x][0] not in PEOPLE for x in k]); f = I[:, ::-1] if right else I; F.append(f[keep] + n); K.append(k[keep]); n += len(P)
    add(left, False); add(left, True); add(middle, False)
    for p in (wheel, spoke):
        for end in WHEEL: [add(p, r, WHEEL[end]) for r in (False, True)]
    V, F, K = np.concatenate(V), np.concatenate(F), np.concatenate(K)
    if not people: c = V[F].mean(1); off = (abs(c[:, 0]) < .135) & (c[:, 1] > -.105) & (c[:, 1] < .125) & (c[:, 2] > .67) & (c[:, 2] < .89); F, K = F[~off], K[~off]      # rubber and screws of the helmet go with it
    used = np.unique(F); idx = np.zeros(len(V), int); idx[used] = np.arange(len(used)); me = bpy.data.meshes.new('ex_' + name); me.from_pydata(V[used].tolist(), [], idx[F].tolist()); ks = sorted(set(K.tolist()))
    for k in ks: me.materials.append(material(k))
    me.polygons.foreach_set('material_index', [ks.index(k) for k in K]); me.validate(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.6); o = bpy.data.objects.new('ex_' + name, me); bpy.context.scene.collection.objects.link(o); o['front'] = 0.; print(name, 'triangles', len(F), 'box', V[used].min(0).round(3), V[used].max(0).round(3), [STUFF[k][0] for k in ks])


car('car', 'car-near.17998ab3f8dc4186', False); car('cardriver', 'car-near.17998ab3f8dc4186', True); car('carfar', 'car-far', False); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)

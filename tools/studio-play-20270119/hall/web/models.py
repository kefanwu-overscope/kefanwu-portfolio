"""blender -b <hall-vN.blend> -t 8 -P models.py -- <repository> <scratch folder> <out models.json>
For every project model that stands in the hall: which published file of the site it is, and the matrix from that file's own axes
(three, y up) to the axes of the drawn object ex_* (z up, metres). The matrix is FITTED on the points of both and the largest
distance left over is written beside it: nothing is taken from a formula."""
import bpy, sys, os, json, gzip
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
root, tmp, out = sys.argv[sys.argv.index('--') + 1:][:3]
index = json.load(open(os.path.join(root, 'models/room-current/index.json')))['projects']; done = {}
keys = {}
for o in list(bpy.data.objects):
    if o.name.startswith('ex_') and o.type == 'MESH': k = o.name[3:].split('_i')[0].split('.')[0]; keys[k] = max(keys.get(k, o.data), o.data, key=lambda m: len(m.polygons))      # the whole model, not the one a machine shows without some part
for key, me in sorted(keys.items()):
    if key not in index: done[key] = dict(src=None); continue
    f = os.path.join(tmp, key + '.glb'); open(f, 'wb').write(gzip.open(os.path.join(root, index[key]['url'])).read()); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f, import_shading='NORMALS'); new = [o for o in bpy.data.objects if o not in before]; P, F, n = [], [], 0
    bpy.context.view_layer.update()
    for o in new:
        if o.type == 'MESH' and len(o.data.polygons): c = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', c); W = np.array(o.matrix_world); P.append(c.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]); F += [[n + v for v in p.vertices] for p in o.data.polygons]; n += len(P[-1])
    P = np.concatenate(P); Q = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', Q); Q = Q.reshape(-1, 3); s = np.ptp(Q, 0).sum() / np.ptp(P, 0).sum(); t = (Q.min(0) + Q.max(0)) / 2 - s * (P.min(0) + P.max(0)) / 2
    k = BVHTree.FromPolygons((s * P + t).tolist(), F); d = np.array([k.find_nearest(q)[3] for q in Q[::max(1, len(Q) // 4000)]])
    G = Matrix(((s, 0, 0, t[0]), (0, s, 0, t[1]), (0, 0, s, t[2]), (0, 0, 0, 1))) @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))      # three to z up, then size and place
    done[key] = dict(src=index[key]['url'], triangles=index[key]['triangles'], bytes=index[key]['bytes'], matrix=[list(r) for r in G], scale=s, left_over_mm=round(1000 * float(d.max()), 3)); print('MODEL', key, 'scale %.6f' % s, 'left over %.3f mm of %.0f' % (1000 * d.max(), 1000 * np.ptp(Q, 0).max()), len(P), len(Q), flush=True)
    for o in new: bpy.data.objects.remove(o)
json.dump(done, open(out, 'w'), indent=1)

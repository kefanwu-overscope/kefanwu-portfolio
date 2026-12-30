# Second step of the light Javelin of STRAIGHT UP (after jet-plane-read.mjs): the outside of the published model with fewer faces and the same shape.
# Each part is welded, thinned by collapsing edges, and takes its normals back from the published part, so that light falls on it as before.
# Three levels: 0 the visitor's own, 1 the others, 2 far away and for the shadow. What turns with a propeller is kept apart (once, for one corner).
#   blender -b --factory-startup -P jet-plane-pack.py -- <folder of step one> <out.bin>
import bpy, json, sys, os, struct, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
parts = json.load(open(os.path.join(src, 'outside.json'))); blob = open(os.path.join(src, 'outside.bin'), 'rb').read()
CORNERS = ['top_left', 'bottom_left', 'bottom_right', 'top_right']
SPINS = ('bell', 'shaft', 'propeller', 'washer', 'nut')
# faces a part may keep at each level; None: left out
KEEP = {
  'nose': (6200, 1900, 460), 'cover': (1500, 460, 110), 'tail': (6400, 2000, 560), 'tail_deep': (800, 200, None), 'vent_shades': (260, 80, None), 'wing': (2400, 760, 200),
  'camera': (300, 90, None), 'camera_bore': (260, 60, None), 'camera_glass': (180, None, None), 'pitot_tube': (180, 60, 24), 'pitot_tip': (160, 40, None), 'pitot_mount': (160, 40, None), 'antenna_stub': (120, 40, None), 'antenna_head': (500, 120, 40),
  'cover_screw': (110, None, None), 'tail_screw': (110, None, None), 'motor_base': (700, 200, 60), 'motor_foot': (420, 110, None), 'stator': (420, 110, None), 'windings': (900, 160, None),
  'bell': (760, 220, 60), 'bell_face': (900, 260, None), 'bell_cuts': (420, None, None), 'shaft': (420, 90, None), 'propeller': (2200, 700, 150), 'washer': (160, None, None), 'nut': (700, 160, 30),
}
def kind(name):
  for corner in CORNERS:
    if name.endswith('_' + corner): return name[:-len(corner) - 1], corner
  if name[-2:-1] == '_' and name[-1].isdigit(): return name[:-2], None
  return name, None
def read(p):
  P = np.frombuffer(blob, np.float32, p['points'] * 3, p['P']).reshape(-1, 3); N = np.frombuffer(blob, np.float32, p['points'] * 3, p['N']).reshape(-1, 3); I = np.frombuffer(blob, np.uint32, p['faces'] * 3, p['I']).reshape(-1, 3); return P, N, I
def thin(p, most):
  P, N, I = read(p); me = bpy.data.meshes.new(p['name']); me.from_pydata(P.tolist(), [], I.tolist()); me.update(); ob = bpy.data.objects.new(p['name'], me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
  w = ob.modifiers.new('w', 'WELD'); w.merge_threshold = 2e-5
  if p['faces'] > most: d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = most / p['faces']; d.use_collapse_triangulate = True
  t = ob.modifiers.new('t', 'TRIANGULATE'); deps = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(deps); m = ev.to_mesh(); n = len(m.vertices); V = np.empty(n * 3, np.float32); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3); f = len(m.polygons); L = np.empty(f * 3, np.int32); m.loops.foreach_get('vertex_index', L); F = L.reshape(-1, 3).copy(); ev.to_mesh_clear()
  # normals: from the nearest published face that looks the same way as the new one; corners that agree share a point
  tree = BVHTree.FromPolygons([Vector(v) for v in P], I.tolist(), all_triangles=True); worst = 0; made, points, normals, faces = {}, [], [], []
  a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; face = np.cross(b - a, c - a); size = np.linalg.norm(face, axis=1); keep = size > 1e-12; F = F[keep]; face = face[keep] / size[keep][:, None]
  flat = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); flat /= np.maximum(np.linalg.norm(flat, axis=1), 1e-12)[:, None]
  for tri, fn in zip(F, face):
    ids = []
    for v in tri:
      co = V[v]; best = None
      for (hit, _, k, dist) in tree.find_nearest_range(Vector(co), 0.012)[:400]:
        g = float(np.dot(flat[k], fn)); cost = dist + 0.03 * max(0.0, 0.75 - g)
        if best is None or cost < best[0]: best = (cost, k, hit, dist)
      if best is None: hit, _, k, dist = tree.find_nearest(Vector(co)); best = (0, k, hit, dist)
      _, k, hit, dist = best; worst = max(worst, tree.find_nearest(Vector(co))[3]); i0, i1, i2 = I[k]; A, B, C = P[i0], P[i1], P[i2]; h = np.array(hit); e0, e1, e2 = B - A, C - A, h - A; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; den = d00 * d11 - d01 * d01
      if abs(den) < 1e-18: q = N[i0]
      else: s = (d11 * d20 - d01 * d21) / den; r = (d00 * d21 - d01 * d20) / den; q = (1 - s - r) * N[i0] + s * N[i1] + r * N[i2]
      if q @ fn < 0.25: q = fn
      q = q / max(np.linalg.norm(q), 1e-9); key = (int(v), *np.round(q * 12).astype(int)); at = made.get(key)
      if at is None: at = made[key] = len(points); points.append(co); normals.append(q)
      ids.append(at)
    if len(set(ids)) == 3: faces.append(ids)
  bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
  return np.array(points, np.float32), np.array(normals, np.float32), np.array(faces, np.uint32), worst
SHELLS = {'Black print, body': 'body', 'Black print, tail': 'tail', 'Black print, wings': 'wings'}
slots = []; groups, report = {}, []
for p in parts:
  k, corner = kind(p['name']); spins = k in ('bell', 'bell_face', 'bell_cuts', 'shaft', 'propeller', 'washer', 'nut')
  if spins and corner not in ('top_left', 'bottom_left'): continue # (two hands of blades; the other two corners are the same)
  for level, most in enumerate(KEEP[k]):
    if most is None: continue
    if spins and k != 'propeller' and corner != 'top_left': continue
    P, N, I, worst = thin(p, most); pivot = p['pivot'] if spins else [0, 0, 0]; P = P - np.array(pivot, np.float32)
    # one picture for each group: the three printed shells keep their own finish near by, one finish for all of them farther off, none far away
    shell = SHELLS.get(p['material']); name = ('blades_' + ('a' if corner == 'top_left' else 'b')) if k == 'propeller' else 'spin' if spins else shell if shell and level == 0 else 'print' if shell and level == 1 else 'small'
    if spins and level == 2: continue # (far away a disc is all one sees of a propeller)
    if p['material'] not in slots: slots.append(p['material'])
    groups.setdefault((level, name), []).append((P, N, I, np.full(len(P), slots.index(p['material']), np.uint8))); report.append((p['name'], level, p['faces'], len(I), round(worst * 543.7 / 2.8, 3)))
for r in report: print('PART', *r)
head, body, at = [], [], 0
def put(a):
  global at
  b = a.tobytes(); b += b'\0' * (-len(b) % 4); body.append(b); start = at; at += len(b); return start
def planar(a): # byte planes of the differences: packs far better
  d = a.astype(np.int32); d = np.vstack([d[:1], np.diff(d, axis=0)]).astype(a.dtype); raw = d.view(np.uint8).reshape(len(a), a.shape[1], a.dtype.itemsize); return np.transpose(raw, (2, 1, 0)).copy()
SIZE = 1.45
for (level, name), many in sorted(groups.items()):
  P = np.vstack([m[0] for m in many]); N = np.vstack([m[1] for m in many]); shift = np.cumsum([0] + [len(m[0]) for m in many[:-1]]); I = np.vstack([m[2] + s for m, s in zip(many, shift)]); M = np.concatenate([m[3] for m in many])
  # points in the order the faces use them: small steps
  order, seen = [], {}
  for i in I.ravel():
    if i not in seen: seen[i] = len(order); order.append(i)
  P, N, M, I = P[order], N[order], M[order], np.array([seen[i] for i in I.ravel()], np.uint32).reshape(-1, 3)
  far = max(1e-6, float(np.abs(P).max())); p16 = np.round(P / far * 32767).astype(np.int16); n16 = np.round(N * 2047).astype(np.int16)
  head.append({'level': level, 'name': name, 'far': far, 'points': len(P), 'faces': len(I), 'P': put(planar(p16)), 'N': put(planar(n16)), 'I': put(planar(I.reshape(-1, 1).astype(np.int32))), 'M': put(M)})
pivots = {c: next(p['pivot'] for p in parts if p['name'] == 'propeller_' + c) for c in CORNERS}; sources = {m['name']: m for m in json.load(open(os.path.join(src, 'materials.json')))}
text = json.dumps({'corners': pivots, 'slots': [sources[one] for one in slots], 'groups': head}, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
import gzip
open(out, 'wb').write(gzip.compress(struct.pack('<I', len(text)) + text + b''.join(body), 9, mtime=0))
for level in (0, 1, 2): print('LEVEL', level, {h['name']: h['faces'] for h in head if h['level'] == level}, sum(h['faces'] * (4 if h['name'] == 'spin' else 2 if h['name'].startswith('blades') else 1) for h in head if h['level'] == level))

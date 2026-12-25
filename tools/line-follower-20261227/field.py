"""The chassis study's displacement as the tour's field: python field.py <field.npz> <out folder>
field.npz (private): the saved SolidWorks Simulation study's own mesh and nodal displacement, read from its result file. Every corner and mid-side
node of the study's surface is kept with its exact value; only the frame changes (the part's to the car's, model units)."""
import gzip, hashlib, json, os, struct, sys
import numpy as np
U = 2.100135326 / 144
d = np.load(sys.argv[1]); out = sys.argv[2]
p = d['nodes_mm']; u = d['ures_mm'].ravel(); t = d['surface_tri6'].astype(int)
car = np.stack([p[:, 0] - 78.87, -p[:, 2] - 175.25, p[:, 1] - 10], 1) * U
tri = np.concatenate([t[:, [0, 3, 5]], t[:, [3, 1, 4]], t[:, [5, 4, 2]], t[:, [3, 4, 5]]])
mids = np.abs(car[t[:, 3]] - (car[t[:, 0]] + car[t[:, 1]]) / 2).max(), np.abs(car[t[:, 4]] - (car[t[:, 1]] + car[t[:, 2]]) / 2).max(), np.abs(car[t[:, 5]] - (car[t[:, 0]] + car[t[:, 2]]) / 2).max()
print('mid nodes off their edges (mm)', [round(float(m / U), 3) for m in mids])
used, index = np.unique(tri, return_inverse=True); index = index.reshape(-1, 3); v = car[used]; f = u[used]
a, b, c = v[index[:, 0]], v[index[:, 1]], v[index[:, 2]]; n = np.cross(b - a, c - a)
if np.einsum('ij,ij->i', a, n).sum() < 0: index = index[:, [0, 2, 1]]; n = -n
N = np.zeros_like(v)
for k in range(3): np.add.at(N, index[:, k], n)
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
top = float(f.max()); at = used[int(f.argmax())]; lo = v.min(0); s = (v.max(0) - lo) / 65535; s[s == 0] = 1
head = {'schema': 'model-tour-fea-field', 'quantity': 'resultant displacement, mm', 'vertexCount': len(v), 'triangleCount': len(index), 'indexType': 'uint16', 'position': {'offset': lo.tolist(), 'scale': s.tolist()}, 'part': 'chassis',
        'fields': [{'name': 'displacement', 'unit': 'mm', 'legendMaxMm': round(top, 2), 'type': 'uint16', 'of': 'legendMaxMm'}], 'peak': {'mm': round(top, 2), 'point': [round(float(x), 4) for x in car[at]]}}
h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4)
def pad(x): return x + b'\0' * (-len(x) % 4)
raw = b'FEA1' + struct.pack('<I', len(h)) + h + pad(np.round((v - lo) / s).astype('<u2').tobytes()) + pad(np.round(N * 127).astype('i1').tobytes()) + pad(np.round(np.clip(f / round(top, 2), 0, 1) * 65535).astype('<u2').tobytes()) + index.astype('<u2').tobytes()
os.makedirs(out, exist_ok=True); z = gzip.compress(raw, 9, mtime=0); open(os.path.join(out, 'side-load-field.bin.gz'), 'wb').write(z)
prov = {'schema': 'model-tour-fea-provenance-v3', 'date': '2026-12-27', 'status': 'simulated, not measured', 'file': 'side-load-field.bin.gz', 'sha256': hashlib.sha256(z).hexdigest(),
 'what': 'The displacement of the printed chassis with 100 N on one side of its front.',
 'study': f"The team's saved SolidWorks Simulation study of the chassis: {len(p):,} nodes, ten-node tetrahedra, linear elastic (2,960 MPa, 0.37). The 100 N act square to the slanted front face on one side, backwards. Read from the study's own result file, not solved again.",
 'held': 'The two rear holes, all round.', 'leftOut': 'Every part the chassis carries. The wheels do not hold it in the study.',
 'result': {'largestDisplacementMm': round(top, 2), 'where': "the front bar's corner on the loaded side"}, 'checks': {'reaction': 'The nodal forces worked out from mesh and displacement add up to 100 N.'},
 'notClaimed': 'No strength, no crash, no test.', 'drawnOn': "The study's own surface; colours run from 0 to the largest value; the shape is not drawn deformed.",
 'format': 'gzip of FEA1 | uint32 header length | JSON header (space-padded to 4) | uint16 positions | int8 normals (padded to 4) | uint16 displacement fraction | uint16 indices', 'frame': "the chassis node's own numbers (assets/studio-motion/line-follower-20261227)", 'builder': 'tools/line-follower-20261227/field.py'}
json.dump(prov, open(os.path.join(out, 'provenance.json'), 'w', newline='\n'), indent=1)
print(len(v), len(index), len(z), top, head['peak'], v.min(0) / U, v.max(0) / U)

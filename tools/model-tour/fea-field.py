"""Steering FEA display fields for the model tour (2026-12-03; von Mises added 2026-12-04).

Builds assets/model-tour/steering-fea-20261204/lower-shaft-field.bin.gz from
  * a SolidWorks Simulation field dump of the lower steering shaft (8-CP01-P11), written by
    steering/fea/rerun/fresh_run.cs (nodes in m, nodal displacement in mm, element stress in N/mm^2,
    10-node tetrahedra), and
  * the shaft's STL triangulation in the assembly frame (the same triangles the tour's model
    carries as mat_steel_part_11).
The FE mesh lives in the part frame; it is registered to the STL rigidly (shaft axis, then the
roll that seats the cross holes and flats, then ICP). The display mesh is the FE surface itself (the
corner nodes of the boundary faces, wound outward) with exact nodal values, moved to the tour's source
frame (0.006125 units per mm, the pilot's STL match). It is drawn over mat_steel_part_11 while the field is
on; the build reports how far the tour's STL surface lies from it.

Two fields are written, each divided by its legend's maximum and clipped to 0..1, so the colours on the
shaft and the legend's ticks are one scale:
  * displacement: the dump's resultant displacement in mm / --legend-max-mm (0.0842 mm: the 2026-12-03
    rerun of the owner's saved study on the final lower-shaft geometry at 100 N-m, the numbers the owner
    chose for the page). Positions, normals, indices and this field are byte-identical to the
    2026-12-03 asset (assets/model-tour/steering-fea-20261203/).
  * vonMises: SolidWorks' element von Mises values (one per tetrahedron, N/mm^2 = MPa) averaged at each
    corner node, / --stress-legend-max-mpa (272 MPa: the surface maximum of that averaged field, to the
    nearest MPa). The builder refuses a legend maximum that is not the field's own surface maximum. The
    maximum sits at a fixed cross-hole edge, where the study holds the shaft (a fixture effect, not a
    property of the section). SolidWorks' own nodal plot of the same run peaks higher there (396.3 MPa; its
    element maximum is 303.3 MPa): this field is a different averaging of the same element results, and
    the legend states this field's own range.

Usage (Blender's Python has numpy and scipy):
  python -I fea-field.py --fields <dump.json> --stl <LOWER_SHAFT.STL> --out <dir> [--legend-max-mm 0.0842] [--stress-legend-max-mpa 272]
"""
import argparse, gzip, hashlib, json, math, struct, sys
import numpy as np
from scipy.spatial import cKDTree

MM_TO_UNITS = 0.006125
# STL assembly frame (mm) -> tour source frame (units, Z up), from the pilot's STL match
# (three sensor mounts and the lower shaft centres; checked against nodes.json to 1e-4 units).
def stl_to_source(p):
    p = np.asarray(p, float)
    return np.stack([MM_TO_UNITS * p[..., 0] - 1.46226, -MM_TO_UNITS * p[..., 2] + 2.85369, MM_TO_UNITS * p[..., 1] - 0.96025], axis=-1)

def read_stl(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[80:84])[0]
    a = np.frombuffer(b[84:84 + n * 50], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
    return a['v'].astype(float)

def weld(tris, tol=1e-4):
    pts = tris.reshape(-1, 3)
    keys = np.round(pts / tol).astype(np.int64)
    _, first, inverse = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    return pts[first], inverse.reshape(-1, 3)

def tet_surface(elements):
    # elements: [id, n1..n10, ...]; corner nodes n1..n4. Returns boundary faces and the tet corner opposite each.
    corners = elements[:, 1:5].astype(np.int64)
    faces = np.concatenate([corners[:, [0, 1, 2]], corners[:, [0, 1, 3]], corners[:, [0, 2, 3]], corners[:, [1, 2, 3]]])
    opposite = np.concatenate([corners[:, 3], corners[:, 2], corners[:, 1], corners[:, 0]])
    key = np.sort(faces, axis=1)
    _, inverse, counts = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    keep = counts[inverse] == 1
    return faces[keep], opposite[keep]

def closest_on_triangles(points, A, B, C, candidates):
    """Closest point on any candidate triangle; returns (triangle index, barycentrics, distance)."""
    best_d = np.full(len(points), np.inf); best_t = np.zeros(len(points), int); best_w = np.zeros((len(points), 3))
    for k in range(candidates.shape[1]):
        t = candidates[:, k]
        a, b, c, p = A[t], B[t], C[t], points
        ab, ac, ap = b - a, c - a, p - a
        d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1)
        bp = p - b; d3, d4 = (ab * bp).sum(1), (ac * bp).sum(1)
        cp = p - c; d5, d6 = (ab * cp).sum(1), (ac * cp).sum(1)
        va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
        denom = va + vb + vc
        denom = np.where(np.abs(denom) < 1e-30, 1e-30, denom)
        v = vb / denom; w = vc / denom
        u = 1 - v - w
        bary = np.stack([u, v, w], 1)
        # clamp to the triangle: project outside points onto edges/vertices by clipping and renormalising
        outside = (bary < 0).any(1)
        if outside.any():
            for i in np.where(outside)[0]:
                pa, pb, pc = a[i], b[i], c[i]
                bestl, bestb = np.inf, None
                for (s, e, idx) in ((pa, pb, (0, 1)), (pb, pc, (1, 2)), (pc, pa, (2, 0))):
                    se = e - s; L = se @ se
                    q = 0 if L < 1e-30 else min(1, max(0, (p[i] - s) @ se / L))
                    x = s + q * se; dd = np.sum((p[i] - x) ** 2)
                    if dd < bestl:
                        bestl = dd; bb = np.zeros(3); bb[idx[0]] = 1 - q; bb[idx[1]] = q; bestb = bb
                bary[i] = bestb
        proj = bary[:, :1] * a + bary[:, 1:2] * b + bary[:, 2:] * c
        dist = np.linalg.norm(p - proj, axis=1)
        better = dist < best_d
        best_d[better] = dist[better]; best_t[better] = t[better]; best_w[better] = bary[better]
    return best_t, best_w, best_d

def rotation_about(axis, angle):
    axis = axis / np.linalg.norm(axis); x, y, z = axis; c, s = math.cos(angle), math.sin(angle); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fields', required=True); ap.add_argument('--stl', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--legend-max-mm', type=float, default=0.0842)
    ap.add_argument('--stress-legend-max-mpa', type=float, default=272)
    args = ap.parse_args()
    dump = json.load(open(args.fields))
    nodes = np.array(dump['nodes']).reshape(-1, 4)
    disp = np.array(dump['disp_mm']).reshape(-1, 5)
    elements = np.array(dump['elements']).reshape(-1, 16)
    stress = np.array(dump['vonMises_Nmm2']).reshape(-1, 12)
    node_index = {int(k): i for i, k in enumerate(nodes[:, 0])}
    # nodal von Mises: the average of the element values (column 10, VON) at each corner node
    vm_sum = np.zeros(len(nodes)); vm_cnt = np.zeros(len(nodes))
    elem_vm = dict(zip(stress[:, 0].astype(int), stress[:, 10]))
    for row in elements:
        v = elem_vm[int(row[0])]
        for k in row[1:5].astype(int):
            i = node_index[k]; vm_sum[i] += v; vm_cnt[i] += 1
    vm = np.where(vm_cnt > 0, vm_sum / np.maximum(vm_cnt, 1), 0)
    X = nodes[:, 1:4] * 1000.0  # part frame, mm
    ures = np.zeros(len(nodes)); ures[[node_index[int(k)] for k in disp[:, 0]]] = disp[:, 4]
    surf, opp = tet_surface(elements)
    surf_idx = np.vectorize(lambda k: node_index[int(k)])(surf)
    opp_idx = np.array([node_index[int(k)] for k in opp])
    # outward winding: the face normal must point away from the tet's fourth corner
    n0 = np.cross(X[surf_idx[:, 1]] - X[surf_idx[:, 0]], X[surf_idx[:, 2]] - X[surf_idx[:, 0]])
    inward = (n0 * (X[opp_idx] - X[surf_idx[:, 0]])).sum(1) > 0
    surf_idx[inward] = surf_idx[inward][:, [0, 2, 1]]
    A, B, C = X[surf_idx[:, 0]], X[surf_idx[:, 1]], X[surf_idx[:, 2]]
    surf_nodes = np.unique(surf_idx)

    # ---- register: FE part frame (mm) -> STL assembly frame (mm) ----
    stl = read_stl(args.stl)
    sv, sf = weld(stl)
    def pca(P):
        c = P.mean(0); w, V = np.linalg.eigh(np.cov((P - c).T)); return c, V[:, np.argmax(w)]
    fe_pts = X[surf_nodes]
    # area-weighted samples on both surfaces for a fair centroid
    def area_samples(V, F, n=40000, seed=1):
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
        area = 0.5 * np.linalg.norm(np.cross(b - a, c - a), axis=1); rng = np.random.default_rng(seed)
        pick = rng.choice(len(F), n, p=area / area.sum()); r1, r2 = rng.random(n), rng.random(n); s = np.sqrt(r1)
        return (1 - s)[:, None] * a[pick] + (s * (1 - r2))[:, None] * b[pick] + (s * r2)[:, None] * c[pick]
    fe_s = area_samples(X, surf_idx); st_s = area_samples(sv, sf)
    cf, af = pca(fe_s); cs, as_ = pca(st_s)
    fe_tree = None
    stl_tree = cKDTree(st_s)
    best = None
    for flip in (1, -1):
        a_t = as_ * flip
        # rotation taking af to a_t
        v = np.cross(af, a_t); s = np.linalg.norm(v); c = af @ a_t
        R0 = np.eye(3) if s < 1e-12 else rotation_about(v, math.atan2(s, c))
        for k in range(72):
            R = rotation_about(a_t, 2 * math.pi * k / 72) @ R0
            P = (fe_s - cf) @ R.T + cs
            d, _ = stl_tree.query(P[::8])
            score = np.mean(d ** 2)
            if best is None or score < best[0]: best = (score, R, cs - cf @ R.T)
    R, t = best[1], best[2]
    # ICP (point to point, STL samples -> FE surface samples)
    fe_tree = cKDTree(fe_s)
    for it in range(40):
        P = (fe_s @ R.T) + t
        tree = cKDTree(P)
        d, j = tree.query(st_s)
        keep = d < np.percentile(d, 98)
        Q = fe_s[j[keep]]; S = st_s[keep]
        qc, sc = Q.mean(0), S.mean(0)
        H = (Q - qc).T @ (S - sc); U, _, Vt = np.linalg.svd(H); D = np.diag([1, 1, np.sign(np.linalg.det(Vt.T @ U.T))])
        R = Vt.T @ D @ U.T; t = sc - qc @ R.T
    P = (fe_s @ R.T) + t
    d_stl_to_fe, _ = cKDTree(P).query(st_s)
    d_fe_to_stl, _ = stl_tree.query(P)
    registration = {'stl_to_fe_mm': {'median': float(np.median(d_stl_to_fe)), 'p99': float(np.percentile(d_stl_to_fe, 99)), 'max': float(d_stl_to_fe.max())},
                    'fe_to_stl_mm': {'median': float(np.median(d_fe_to_stl)), 'p99': float(np.percentile(d_fe_to_stl, 99)), 'max': float(d_fe_to_stl.max())},
                    'rotation': R.tolist(), 'translation_mm': t.tolist()}
    Xa = X @ R.T + t  # FE nodes in the STL assembly frame
    A, B, C = Xa[surf_idx[:, 0]], Xa[surf_idx[:, 1]], Xa[surf_idx[:, 2]]

    # ---- display mesh: the FE surface itself (corner nodes of the boundary faces), exact nodal values ----
    used = np.unique(surf_idx); local = -np.ones(len(X), int); local[used] = np.arange(len(used))
    V = Xa[used]; F = local[surf_idx]
    U = ures[used]; S = vm[used]
    # how far the tour's STL surface sits from the FE surface (display offset): dense area samples of
    # the STL against the (small) FE surface triangles
    fe_c = (A + B + C) / 3
    _, cand = cKDTree(fe_c).query(st_s, k=12)
    _, _, dist = closest_on_triangles(st_s, A, B, C, cand)
    # orient faces outward (tet corner order is arbitrary): flip a face whose normal points to the axis side of its centroid
    # normals with a 30 degree crease: split vertices whose faces disagree
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); fa = np.linalg.norm(fn, axis=1, keepdims=True); fn = fn / np.maximum(fa, 1e-30)
    corners_of = [[] for _ in range(len(V))]
    for fi, f in enumerate(F):
        for k in f: corners_of[k].append(fi)
    newV, newU, newS, newN, remap = [], [], [], [], {}
    cos_crease = math.cos(math.radians(30))
    outF = np.zeros_like(F)
    for vi in range(len(V)):
        faces = corners_of[vi]; groups = []
        for fi in faces:
            for g in groups:
                if fn[fi] @ fn[g[0]] > cos_crease: g.append(fi); break
            else: groups.append([fi])
        for g in groups:
            n = (fn[g] * fa[g]).sum(0); n /= max(np.linalg.norm(n), 1e-30)
            idx = len(newV); newV.append(V[vi]); newU.append(U[vi]); newS.append(S[vi]); newN.append(n)
            for fi in g: remap[(fi, vi)] = idx
    for fi, f in enumerate(F): outF[fi] = [remap[(fi, k)] for k in f]
    newV = np.array(newV); newN = np.array(newN); newU = np.array(newU); newS = np.array(newS)
    # to the tour's source frame (normals rotate with the axis permutation; the scale is uniform)
    src = stl_to_source(newV)
    Nsrc = np.stack([newN[:, 0], -newN[:, 2], newN[:, 1]], 1)
    u_max = float(ures[surf_nodes].max()); legend_max = float(args.legend_max_mm)
    if abs(round(u_max, 4) - legend_max) > 1e-9:
        sys.exit(f'legend maximum {legend_max} mm is not this dump: its surface maximum is {u_max} mm')
    Un = np.clip(newU / legend_max, 0, 1)
    s_max = float(vm[surf_nodes].max()); s_legend = float(args.stress_legend_max_mpa)
    if abs(round(s_max) - s_legend) > 1e-9:
        sys.exit(f'stress legend maximum {s_legend} MPa is not this field: its surface maximum is {s_max} MPa')
    Sn = np.clip(newS / s_legend, 0, 1)

    # ---- anchors for the drafting (source frame) ----
    def part_to_source(p): return stl_to_source(np.asarray(p) @ R.T + t)
    y_end = float(X[:, 1].max()); y_rack = float(X[:, 1].min())
    i_max = int(np.argmax(np.where(np.isin(np.arange(len(X)), surf_nodes), ures, -1)))
    anchors = {
        'loadedEndCentre': part_to_source([0, y_end, 0]).tolist(),
        'loadedEndInner': part_to_source([0, y_end - 38.89, 0]).tolist(),
        'axisDirection': (part_to_source([0, 1, 0]) - part_to_source([0, 0, 0])).tolist(),
        'outerRadius': 9.525 * MM_TO_UNITS,
        'holeA': {'centre': part_to_source([0, 19.4579, 0]).tolist(), 'axis': (part_to_source([0, 0, 1]) - part_to_source([0, 0, 0])).tolist(), 'radius': 2.525 * MM_TO_UNITS, 'surfaceRadius': 11.0 * MM_TO_UNITS},
        'holeB': {'centre': part_to_source([0, 13.4329, 0]).tolist(), 'axis': (part_to_source([1, 0, 0]) - part_to_source([0, 0, 0])).tolist(), 'radius': 2.525 * MM_TO_UNITS, 'surfaceRadius': 11.0 * MM_TO_UNITS},
        'maxDisplacementNode': part_to_source(X[i_max]).tolist(),
        'maxStressNode': part_to_source(X[int(surf_nodes[np.argmax(vm[surf_nodes])])]).tolist(),
        'rackEndCentre': part_to_source([0, y_rack, 0]).tolist(),
    }
    for key in ('axisDirection',):
        v = np.array(anchors[key]); anchors[key] = (v / np.linalg.norm(v)).tolist()
    for h in ('holeA', 'holeB'):
        v = np.array(anchors[h]['axis']); anchors[h]['axis'] = (v / np.linalg.norm(v)).tolist()

    # ---- write ----
    lo = src.min(0); hi = src.max(0); span = np.maximum(hi - lo, 1e-9)
    q = np.round((src - lo) / span * 65535).astype('<u2')
    nq = np.round(np.clip(Nsrc, -1, 1) * 127).astype('<i1')
    uq = np.round(Un * 65535).astype('<u2'); sq = np.round(Sn * 65535).astype('<u2')
    index_type = '<u2' if len(newV) < 65536 else '<u4'
    idx = outF.astype(index_type)
    header = {'schema': 'model-tour-fea-field-v1', 'part': 'mat_steel_part_11', 'frame': 'tour source (Z up, scene units)',
              'vertexCount': int(len(newV)), 'triangleCount': int(len(outF)), 'indexType': 'uint16' if index_type == '<u2' else 'uint32',
              'position': {'componentType': 'uint16', 'offset': lo.tolist(), 'scale': (span / 65535).tolist()},
              'normal': {'componentType': 'int8', 'scale': 1 / 127},
              'fields': [{'name': 'displacement', 'componentType': 'uint16', 'units': 'mm', 'legendMaxMm': legend_max, 'surfaceMaxMm': u_max,
                          'torqueNm': dump.get('torque_Nm'), 'meaning': 'resultant displacement in mm / legendMaxMm, clipped to 0..1'},
                         {'name': 'vonMises', 'componentType': 'uint16', 'units': 'MPa', 'legendMaxMPa': s_legend, 'surfaceMaxMPa': s_max,
                          'torqueNm': dump.get('torque_Nm'), 'averaging': 'element von Mises averaged at each corner node',
                          'meaning': 'nodal-averaged von Mises in MPa / legendMaxMPa, clipped to 0..1'}],
              'anchors': anchors}
    hb = json.dumps(header, separators=(',', ':')).encode()
    hb += b' ' * ((4 - len(hb) % 4) % 4)
    body = q.tobytes() + nq.tobytes() + b'\0' * ((4 - (nq.nbytes % 4)) % 4) + uq.tobytes() + sq.tobytes() + idx.tobytes()
    blob = b'FEA1' + struct.pack('<I', len(hb)) + hb + body
    out_bin = gzip.compress(blob, compresslevel=9, mtime=0)
    import os
    os.makedirs(args.out, exist_ok=True)
    open(os.path.join(args.out, 'lower-shaft-field.bin.gz'), 'wb').write(out_bin)
    summary = {'vertices': int(len(newV)), 'triangles': int(len(outF)), 'raw_bytes': len(blob), 'gz_bytes': len(out_bin), 'sha256': hashlib.sha256(out_bin).hexdigest(),
               'registration': registration, 'rerun_surface_max': {'displacement_mm': u_max, 'vonMises_MPa': s_max, 'vonMises_p99_9_MPa': float(np.percentile(vm[surf_nodes], 99.9)), 'torque_Nm': dump.get('torque_Nm')},
               'legend_max_mm': legend_max, 'stress_legend_max_mpa': s_legend,
               'stl_to_fe_surface_mm': {'median': float(np.median(dist)), 'p99': float(np.percentile(dist, 99)), 'max': float(dist.max())},
               'fe_surface_triangles': int(len(surf_idx)), 'fe_nodes': int(len(nodes)), 'fe_elements': int(len(elements)), 'header': header}
    json.dump(summary, open(os.path.join(args.out, 'build-summary.json'), 'w'), indent=1)
    print(json.dumps({k: v for k, v in summary.items() if k != 'header'}, indent=1))

if __name__ == '__main__':
    main()

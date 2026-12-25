# The aircraft's own printed parts, from the owner's CAD exports to smooth meshes:
#
#   python shells.py <folder with the exported STL files> [shells.bin.gz]
#
# Needs numpy and trimesh. Neither the exports nor what this writes (shells.bin.gz, given to build.mjs with --shells) is in the repository.
# Every corner of an export lies on the CAD surface, but between corners the export is flat: 36 flats round the body, seen as
# corners in its outline close up. Here each edge is bent back on to the surface: its middle is put where a cubic through both
# ends with the surface's own normals there runs (on a sharp edge, with the edge's own direction), and split again where that
# is more than TOLERANCE off the straight line. No corner of the export moves, and no edge is split on one side only.
# Frame: millimetres, x along the body (nose at -x), z up through the cover, origin on the body axis at the aircraft's middle.
import gzip, json, struct, sys
import numpy as np
import trimesh

CREASE = np.cos(np.radians(27))
TOLERANCE, PASSES = 0.014, 4
PARTS = {  # name here: name of the export
    'nose': 'Nosecone-3', 'cover': 'Nosecone_Cover-1', 'tail': 'Tailcone-1', 'quarter': 'Wing_Assem-3 NACA0008_Wing-2',
    'battery_base': 'Battery_Base-1', 'battery_retainer': 'Battery_Retainer-1',
}
ORIGIN = np.array([284.96, 600.0, 1120.0])


def body_frame(v):
    v = v - ORIGIN
    return np.c_[v[:, 0], -v[:, 2], v[:, 1]]


def thin_ring(v, f):
    """One edge deep in the tail's bore (x 241.8, radius 8.7) comes out of CAD with 12,514 points on it: 72 are kept."""
    radius = np.hypot(v[:, 1], v[:, 2])
    ring = np.where((abs(v[:, 0] - 241.8) < 0.06) & (abs(radius - 8.7) < 0.06))[0]
    if len(ring) < 1000:
        return v, f
    v, slot = v.copy(), np.round(np.degrees(np.arctan2(v[ring, 1], v[ring, 2])) / 5).astype(int) % 72
    to = np.arange(len(v))
    for k in range(72):
        here = ring[slot == k]
        if len(here):
            to[here] = here[0]
            v[here[0]] = [v[ring, 0].mean(), radius[ring].mean() * np.sin(np.radians(5 * k)), radius[ring].mean() * np.cos(np.radians(5 * k))]
    f = to[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    twice = {}  # two triangles that now lie back to back are nothing
    for i, t in enumerate(np.sort(f, axis=1).tolist()):
        twice.setdefault(tuple(t), []).append(i)
    keep = np.ones(len(f), bool)
    for at in twice.values():
        keep[at[:len(at) // 2 * 2]] = False
    return v, f[keep]


def corner_normals(v, f, crease):
    """One normal a face corner: the faces met at that vertex without crossing a sharp edge, weighted by area and angle."""
    p = v[f]
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    area = np.linalg.norm(n, axis=1)
    unit = n / np.maximum(area, 1e-20)[:, None]
    angle = np.empty((len(f), 3))
    for k in range(3):
        a, b = p[:, (k + 1) % 3] - p[:, k], p[:, (k + 2) % 3] - p[:, k]
        angle[:, k] = np.arccos(np.clip((a * b).sum(1) / np.maximum(np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1), 1e-20), -1, 1))
    parent = np.arange(3 * len(f))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    seen = {}
    for face, corners in enumerate(f.tolist()):
        for k in range(3):
            a, b = corners[k], corners[(k + 1) % 3]
            key = (a, b) if a < b else (b, a)
            if key in crease:
                continue
            here = {a: 3 * face + k, b: 3 * face + (k + 1) % 3}
            if key in seen:
                for vertex, corner in seen.pop(key).items():
                    i, j = find(corner), find(here[vertex])
                    parent[i] = j
            else:
                seen[key] = here
    root = np.array([find(i) for i in range(len(parent))])
    total = np.zeros((len(parent), 3))
    np.add.at(total, root, (unit[:, None, :] * (area[:, None] * angle)[:, :, None]).reshape(-1, 3))
    out = total[root]
    return (out / np.maximum(np.linalg.norm(out, axis=1), 1e-20)[:, None]).reshape(-1, 3, 3)


def sharp_edges(v, f):
    p = v[f]
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-20)[:, None]
    faces = {}
    for face, c in enumerate(f.tolist()):
        for k in range(3):
            a, b = c[k], c[(k + 1) % 3]
            faces.setdefault((a, b) if a < b else (b, a), []).append(face)
    return {e for e, at in faces.items() if len(at) != 2 or n[at[0]] @ n[at[1]] < CREASE}


def tangents(v, crease):
    """The direction of a sharp edge's curve at each end, or None at a corner."""
    at = {}
    for a, b in crease:
        at.setdefault(a, []).append(b)
        at.setdefault(b, []).append(a)
    out = {}
    for a, others in at.items():
        if len(others) != 2:
            continue
        d, e = v[a] - v[others[0]], v[others[1]] - v[a]
        ld, le = np.linalg.norm(d), np.linalg.norm(e)
        if d @ e < 0.85 * ld * le:
            continue
        t = d * ld + e * le  # (the longer one leads: a straight run stays straight where an arc begins)
        out[a] = t / np.linalg.norm(t)
    return out


def refine(v, f):
    crease = sharp_edges(v, f)
    normal = corner_normals(v, f, crease)
    for _ in range(PASSES):
        along = tangents(v, crease)
        added, middle, children, new_crease = [], {}, [], set(crease)
        faces, normals = [], []

        def split(a, b, na, nb):
            key = (a, b) if a < b else (b, a)
            if key in middle:
                return middle[key]
            e = v[b] - v[a]
            if key in crease:
                size = np.linalg.norm(e)
                ta, tb = (along.get(k) for k in (a, b))
                ta = e / size if ta is None else ta * np.sign(ta @ e)
                tb = e / size if tb is None else tb * np.sign(tb @ e)
                off = (ta - tb) * size / 8
            else:
                off = -((e @ na) * na - (e @ nb) * nb) / 8
            size = np.linalg.norm(off)
            if size < TOLERANCE or size > 0.12 * np.linalg.norm(e):
                middle[key] = None
                return None
            middle[key] = len(v) + len(added)
            added.append((v[a] + v[b]) / 2 + off)
            if key in crease:
                new_crease.discard(key)
                new_crease.update({(min(a, middle[key]), max(a, middle[key])), (min(b, middle[key]), max(b, middle[key]))})
            return middle[key]

        def between(a, b, na, nb):
            e, s = v[b] - v[a], na + nb
            n = s - (e @ s) / (e @ e) * e
            return n / np.linalg.norm(n)
        for (a, b, c), (na, nb, nc) in zip(f.tolist(), normal):
            m = [split(a, b, na, nb), split(b, c, nb, nc), split(c, a, nc, na)]
            if m == [None, None, None]:
                faces.append((a, b, c)); normals.append((na, nb, nc))
                continue
            ring = []
            for k, (p, q, np_, nq) in enumerate(((a, b, na, nb), (b, c, nb, nc), (c, a, nc, na))):
                ring.append((p, np_))
                ring.append((m[k], between(p, q, np_, nq)) if m[k] is not None else None)
            if None not in ring:
                tris = ((0, 1, 5), (1, 2, 3), (5, 3, 4), (1, 3, 5))
            else:
                k = [i for i in (1, 3, 5) if ring[i]]
                if len(k) == 1:
                    i = k[0]
                    tris = ((i, (i + 1) % 6, (i + 3) % 6), (i, (i + 3) % 6, (i + 5) % 6))
                else:  # two: the corner between them, then the shorter diagonal of the rest
                    i, j = (k[0], k[1]) if (k[1] - k[0]) == 2 else (k[1], k[0])
                    top, p, q = (i + 1) % 6, (i + 5) % 6, (j + 1) % 6
                    at = lambda r: added[ring[r][0] - len(v)] if ring[r][0] >= len(v) else v[ring[r][0]]
                    tris = ((i, top, j), (i, j, p), (j, q, p)) if np.linalg.norm(at(j) - at(p)) < np.linalg.norm(at(i) - at(q)) else ((i, top, j), (i, j, q), (i, q, p))
            for t in tris:
                faces.append(tuple(ring[i][0] for i in t)); normals.append(tuple(ring[i][1] for i in t))
        if not added:
            break
        v, f, normal, crease = np.vstack([v, added]), np.array(faces), np.array(normals), new_crease
    return v, f, normal


def ordered(v, f, normal):
    """Corners with one place and one normal become one vertex; vertices in the order the triangles first use them."""
    key = np.c_[np.round(v[f].reshape(-1, 3) * 1000).astype(np.int64), np.round(normal.reshape(-1, 3) * 400).astype(np.int64)]
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inverse = inverse.reshape(-1)
    tri = inverse.reshape(-1, 3)
    tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 2] != tri[:, 0])]
    # neighbours one after another, which the difference coding packs best
    near = [[] for _ in range(len(first))]
    for i, t in enumerate(tri.tolist()):
        for c in t:
            near[c].append(i)
    done, order = np.zeros(len(tri), bool), []
    for seed in range(len(tri)):
        if done[seed]:
            continue
        done[seed] = True
        stack = [seed]
        while stack:
            i = stack.pop()
            order.append(i)
            for c in tri[i].tolist():
                for j in near[c]:
                    if not done[j]:
                        done[j] = True
                        stack.append(j)
    tri = tri[order]
    place, rows = np.full(len(first), -1), []
    out = np.empty_like(tri)
    for i, t in enumerate(tri.tolist()):
        for k, c in enumerate(t):
            if place[c] < 0:
                place[c] = len(rows)
                rows.append(first[c])
            out[i, k] = place[c]
    rows = np.array(rows)
    return v[f].reshape(-1, 3)[rows], normal.reshape(-1, 3)[rows], out


def main(folder, target):
    head, body = {}, b''
    for name, export in PARTS.items():
        mesh = trimesh.load(f'{folder}/Javelin_V1 - {export}.STL')
        mesh.merge_vertices()
        v0 = body_frame(mesh.vertices.view(np.ndarray))
        f0 = np.asarray(mesh.faces)
        f0 = f0[(f0[:, 0] != f0[:, 1]) & (f0[:, 1] != f0[:, 2]) & (f0[:, 2] != f0[:, 0])]
        v0, f0 = thin_ring(v0, f0)
        v, f, normal = refine(v0, f0)
        position, normals, index = ordered(v, f, normal)
        head[name] = {'exportTriangles': len(f0), 'vertices': len(position), 'triangles': len(index), 'at': len(body)}
        body += position.astype('<f4').tobytes() + normals.astype('<f4').tobytes() + index.astype('<u4').tobytes()
        print(name, head[name], 'closed export', mesh.is_watertight, 'volume mm3', round(mesh.volume, 1), '->', round(trimesh.Trimesh(v, f, process=False).volume, 1), 'closed', trimesh.Trimesh(v, f, process=False).is_watertight)
    text = json.dumps({'frame': 'mm; x aft, y, z up through the cover; origin on the body axis', 'parts': head}).encode()
    text += b' ' * (-len(text) % 4)
    raw = struct.pack('<4sI', b'JSH1', len(text)) + text + body
    with open(target, 'wb') as file:
        file.write(gzip.compress(raw, 9, mtime=0))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'shells.bin.gz')

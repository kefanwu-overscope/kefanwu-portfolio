"""The upper bearing cage's welding jig for the steering tour (2027-01-15 set; README.md, "The upper cage's jig").

    python tools/steering-assembly-20261223/jig.py <folder with the source meshes> [--check]

Reads the meshes of the jig, the two chassis tubes and the front hoop's top (binary STL, mm, the car's frame), kept out of
this repository, and writes assets/model-tour/steering-jig-20270115/: steering-jig.glb.gz (the jig's bar and its two clamps,
the chassis) and provenance.json; and the two ends' cuts of the support tubes into project-model-tour-steering-jig-20270115.js,
between its marks. The support tubes themselves are drawn by that module (their colour changes as they are welded).
The file's frame: mm, the tour's axes (x across the car, y toward the driver, z up), from the middle of the cage.
"""
import gzip, hashlib, json, os, re, struct, sys
import numpy as np

SRC, HERE = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'model-tour', 'steering-jig-20270115')
MODULE = os.path.join(ROOT, 'project-model-tour-steering-jig-20270115.js')

CAGE, AXIS = np.array([0, 463.730, 432.264]), np.array([0, .207912, -.978148])   # the cage's end and axis, the car's frame
LONG, OD = 28.9, 48.26
MIDDLE = CAGE + LONG / 2 * AXIS
START, WAY = np.array([0, 467.3289, 415.3342]), np.array([.5608258, .5791028, .5917047])   # a support tube's centre line
WAY /= np.linalg.norm(WAY)
RO, RI, GAP, N = 7.9375, 7.9375 - 1.2446, .1, 64


def stl(name):
    raw = open(os.path.join(SRC, name + '.stl'), 'rb').read()
    count = struct.unpack('<I', raw[80:84])[0]
    return np.frombuffer(raw[84:], dtype=[('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')], count=count)['v'].astype(float)


to_tour = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
to_file = lambda p: to_tour(p - MIDDLE)


def shaded(tris, crease=34):
    """Vertices joined by place, each corner's normal the mean of the faces round it within the crease angle."""
    face = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0]); area = np.linalg.norm(face, axis=1)
    tris, face, area = tris[area > 1e-9], face[area > 1e-9], area[area > 1e-9]
    unit = face / area[:, None]
    _, place = np.unique(np.round(tris.reshape(-1, 3), 3), axis=0, return_inverse=True); place = place.reshape(-1)
    order = np.argsort(place, kind='stable'); starts = np.r_[0, np.flatnonzero(np.diff(place[order])) + 1, len(order)]
    normal, limit = np.zeros((len(place), 3)), np.cos(np.radians(crease))
    for a, b in zip(starts[:-1], starts[1:]):
        corners = order[a:b]; f = corners // 3; near = unit[f] @ unit[f].T > limit
        s = near @ face[f]; normal[corners] = s / np.linalg.norm(s, axis=1)[:, None]
    key = np.c_[np.round(tris.reshape(-1, 3), 3), np.round(normal, 2)]
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return tris.reshape(-1, 3)[first], normal[first], index.reshape(-1)


def ray(p, d, tris):
    a, e1, e2 = tris[:, 0], tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0]
    h = np.cross(d, e2); det = np.einsum('ij,ij->i', e1, h); good = np.abs(det) > 1e-12
    a, e1, e2, h, f = a[good], e1[good], e2[good], h[good], 1 / det[good]
    s = p - a; u = f * np.einsum('ij,ij->i', s, h); q = np.cross(s, e1); v = f * (q @ d); k = f * np.einsum('ij,ij->i', e2, q)
    hit = np.flatnonzero((u >= -1e-9) & (v >= -1e-9) & (u + v <= 1 + 1e-9) & (k > 50)); best = hit[np.argmin(k[hit])]
    return k[best], np.flatnonzero(good)[best], u[best], v[best]


def cuts(hoop):
    """The support tube's two cut ends, a row for each of N lines along it: where its outside and its inside meet the cage and the hoop (mm along the
    tube), and the hoop's own normal there. The tube slides along the cage's axis until its whole mouth lies on the cage (`slid`)."""
    v = np.cross(WAY, [0, 1, 0]); v /= np.linalg.norm(v); w = np.cross(WAY, v)
    along = WAY - (WAY @ AXIS) * AXIS

    def cage_end(start, r, a):
        p = start + r * (np.cos(a) * v + np.sin(a) * w); q = p - CAGE; q = q - (q @ AXIS) * AXIS
        A, B, C = along @ along, 2 * q @ along, q @ q - (OD / 2 + GAP) ** 2
        k = (-B + np.sqrt(B * B - 4 * A * C)) / (2 * A); return k, (p + k * WAY - CAGE) @ AXIS
    turns = np.linspace(0, 2 * np.pi, N, endpoint=False)
    mouth = [cage_end(START, RO, a)[1] for a in turns]
    # (the mouth centred on what it can reach, but no farther than it needs: 0.6 mm in from the cage's face)
    slid = max(0, .6 - min(mouth)) - max(0, max(mouth) - (LONG - .6))
    start = START + slid * AXIS
    corner = hoop.reshape(-1, 3); _, place = np.unique(np.round(corner, 3), axis=0, return_inverse=True); place = place.reshape(-1)
    face = np.cross(hoop[:, 1] - hoop[:, 0], hoop[:, 2] - hoop[:, 0]); total = np.zeros((place.max() + 1, 3)); np.add.at(total, place, np.repeat(face, 3, axis=0))
    smooth = (total / np.linalg.norm(total, axis=1)[:, None])[place].reshape(-1, 3, 3)
    rows = []
    for a in turns:
        p = lambda r: start + r * (np.cos(a) * v + np.sin(a) * w)
        k, t, b1, b2 = ray(p(RO), WAY, hoop); ki = ray(p(RI), WAY, hoop)[0]
        n = (1 - b1 - b2) * smooth[t, 0] + b1 * smooth[t, 1] + b2 * smooth[t, 2]; n /= np.linalg.norm(n); n *= -np.sign(n @ WAY)
        rows.append([cage_end(start, RO, a)[0], k - GAP, cage_end(start, RI, a)[0], ki - GAP, *to_tour(n)])
    ends = [cage_end(start, RO, a)[1] for a in turns]
    print('slid %.2f mm; the mouth on the cage %.2f to %.2f of %.1f mm; tube %.1f to %.1f mm long' % (slid, min(ends), max(ends), LONG, min(r[1] - r[0] for r in rows), max(r[1] - r[0] for r in rows)))
    return slid, dict(start=to_file(start), way=to_tour(WAY), v=to_tour(v), w=to_tour(w), rows=np.array(rows))


def glb(nodes, materials):
    blob, views, accessors, meshes, out, tris = b'', [], [], [], [], 0
    def view(raw, target, stride=None):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), 'target': target, **({'byteStride': stride} if stride else {})}); blob += raw; return len(views) - 1
    for name, mesh, material in nodes:
        p, n, i = shaded(mesh); step = np.abs(p).max() / 32000; tris += len(i) // 3
        q = np.zeros((len(p), 4), '<i2'); q[:, :3] = np.round(p / step); m = np.zeros((len(p), 4), 'i1'); m[:, :3] = np.round(n * 127)
        a = len(accessors)
        accessors += [{'bufferView': view(q.tobytes(), 34962, 8), 'componentType': 5122, 'count': len(p), 'type': 'VEC3', 'min': q[:, :3].min(0).tolist(), 'max': q[:, :3].max(0).tolist()},
                      {'bufferView': view(m.tobytes(), 34962, 4), 'componentType': 5120, 'normalized': True, 'count': len(p), 'type': 'VEC3'},
                      {'bufferView': view(i.astype('<u2').tobytes(), 34963), 'componentType': 5123, 'count': len(i), 'type': 'SCALAR'}]
        meshes.append({'primitives': [{'attributes': {'POSITION': a, 'NORMAL': a + 1}, 'indices': a + 2, 'material': material}]})
        out += [{'name': name, 'children': [2 * len(meshes)]}, {'name': name + ':mesh', 'mesh': len(meshes) - 1, 'scale': [step] * 3}]
    head = {'asset': {'version': '2.0', 'generator': 'steering-jig-20270115', 'extras': {'unit': 'mm', 'axes': "the tour's: x across the car, y toward the driver, z up"}}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
            'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'jig', 'children': [1 + 2 * k for k in range(len(nodes))]}, *out], 'meshes': meshes, 'materials': materials, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob) + (-len(blob) % 4)}]}
    blob += b'\0' * (-len(blob) % 4); text = json.dumps(head, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    return struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(blob)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(blob), b'BIN\0') + blob, tris


hoop = stl('front_hoop_top')
slid, tube = cuts(hoop)
chassis = np.concatenate([stl('chassis_tube_xpos'), stl('chassis_tube_xneg'), hoop])
steel = {'name': 'jig-steel', 'pbrMetallicRoughness': {'baseColorFactor': [.2462, .26636, .29177, 1], 'metallicFactor': .85, 'roughnessFactor': .55}}
plain = {'name': 'jig-plain', 'pbrMetallicRoughness': {'baseColorFactor': [.17, .29, .44, 1], 'metallicFactor': 0, 'roughnessFactor': .7}}
raw, triangles = glb([(name, to_file(mesh), m) for name, mesh, m in [('bar', stl('jig_bar'), 1), ('clamp-right', stl('clamp_xpos'), 1), ('clamp-left', stl('clamp_xneg'), 1), ('chassis', chassis, 0)]], [steel, plain])
packed = gzip.compress(raw, 9, mtime=0)
note = {'date': '2026-12-28', 'used_by': "the steering tour's beat on the upper bearing cage's jig (made-weld-cage)",
        'source': "The car's own CAD: the jig, the chassis tubes it sits on and the front hoop's upper part, the display triangles of their faces; the jig's lettering is left out.",
        'units': 'mm; x across the car, y toward the driver, z up, from the middle of the upper bearing cage',
        'files': [{'file': 'steering-jig.glb.gz', 'bytes': len(packed), 'sha256': hashlib.sha256(packed).hexdigest(), 'triangles': triangles, 'nodes': ['bar', 'clamp-right', 'clamp-left (the other one mirrored)', 'chassis (two tube stubs and the front hoop\'s top)']}],
        'support_tubes': {'drawn_by': 'project-model-tour-steering-jig-20270115.js', 'size': '5/8 in outside, 0.049 in wall (the purchase list)', 'centre_lines': 'from the CAD, each slid %.2f mm along the cage\'s axis so that its whole mouth lies on the cage' % slid,
                          'end_cuts': "our reading, not from the CAD: cut to the cage's outside and to the hoop"},
        'simplified': ['the chassis tubes are plain stubs, their own end cuts left out', 'the colour of the jig is a drawing colour and names no material'],
        'not_known': ['what the jig was made of', 'the order of the four welds, how the torch and the rod were held']}
fmt = lambda a, d=4: '[' + ', '.join(('%.*f' % (d, x)).rstrip('0').rstrip('.').replace('-0', '-0') or '0' for x in a) + ']'
table = 'const TUBE = Object.freeze({ start: %s, way: %s, v: %s, w: %s,\n  rows: [%s] });' % (fmt(tube['start']), fmt(tube['way'], 7), fmt(tube['v'], 7), fmt(tube['w'], 7), ', '.join(fmt(r, 3) for r in tube['rows']))
module = open(MODULE, encoding='utf8', newline='').read()
made = re.sub(r'(// <cuts>\n).*?(\n?// </cuts>)', lambda m: m[1] + table + m[2], module, flags=re.S)
if '--check' in sys.argv:
    same = made == module and open(os.path.join(OUT, 'steering-jig.glb.gz'), 'rb').read() == packed
    print('the same' if same else 'DIFFERENT'); sys.exit(0 if same else 1)
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'steering-jig.glb.gz'), 'wb').write(packed); open(MODULE, 'w', encoding='utf8', newline='').write(made)
open(os.path.join(OUT, 'provenance.json'), 'w', encoding='utf8', newline='\n').write(json.dumps(note, indent=1, ensure_ascii=False) + '\n')
print(len(packed), 'bytes,', triangles, 'triangles')

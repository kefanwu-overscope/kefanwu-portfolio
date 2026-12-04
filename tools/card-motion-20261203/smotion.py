# Decode a studio-motion-v1 package (geometry + sampled motion) and project every node to the 640x427
# card frame with the camera recorded in the published frame provenance. Mirrors studio-motion-runtime.js
# (readBufferView, sampleSpan, sampleLinear, sampleQuaternion) and studio-inspector.js (WORLD_ROTATION,
# orthographic resize at 640x427). Read-only. (card-motion-20261203; first written for the 2026-12-03 audit.)
import gzip, json, math, os
import numpy as np

TREE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')).replace(os.sep, '/')
W, H = 640, 427

def load_json(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

DT = {'float32': np.float32, 'uint32': np.uint32, 'uint16': np.uint16, 'uint8': np.uint8}

def read_view(buf, d):
    if d is None:
        return None
    T = DT[d.get('componentType', 'float32')]
    size = np.dtype(T).itemsize
    off = d.get('byteOffset', 0)
    count = d['count']; item = d.get('itemSize', 1); n = count * item
    if d.get('byteOrder'):
        assert d['byteOrder'] == 'planar'
        b = np.frombuffer(buf, dtype=np.uint8, count=n * size, offset=off).reshape(size, n).astype(np.uint64)
        raw = np.zeros(n, dtype=np.uint64)
        for k in range(size):
            raw |= b[k] << np.uint64(8 * k)
        raw = raw.astype(T)
    else:
        raw = np.frombuffer(buf, dtype=T, count=n, offset=off).copy()
    if d.get('predictor'):
        assert d['predictor'] == 'delta-component'
        r = raw.reshape(-1, item).astype(np.uint64)
        r = np.cumsum(r, axis=0)
        mod = np.uint64(1) << np.uint64(8 * size)
        raw = (r % mod).astype(T).reshape(-1)
    arr = raw
    if d.get('decode'):
        base = np.array(d['decode']['offset'], dtype=np.float64)
        scale = np.array(d['decode']['scale'], dtype=np.float64)
        arr = (raw.reshape(-1, item).astype(np.float64) * scale + base).reshape(-1)
    return arr.astype(np.float64)

def bind(spec, buf):
    out = {}
    for name, d in (spec or {}).items():
        out[name] = {
            'array': read_view(buf, d),
            'frameMap': read_view(buf, d['frameMap']).astype(np.int64) if d.get('frameMap') else None,
            'elementMap': read_view(buf, d['elementMap']).astype(np.int64) if d.get('elementMap') else None,
            'itemSize': d.get('itemSize', 1),
            'valuesPerFrame': d.get('valuesPerFrame'),
        }
    return out

def span(p, count):
    s = min(1.0, max(0.0, p)) * max(0, count - 1)
    first = int(math.floor(s))
    return first, min(count - 1, first + 1), s - first

def lin(track, size, sp):
    a_i, b_i, alpha = sp
    stride = track['valuesPerFrame'] or size
    fm = track['frameMap']
    a = (fm[a_i] if fm is not None else a_i) * stride
    b = (fm[b_i] if fm is not None else b_i) * stride
    arr = track['array']
    if track['elementMap'] is not None:
        c = track['itemSize']
        em = track['elementMap']
        A = arr[a: a + stride].reshape(-1, c)[em]
        B = arr[b: b + stride].reshape(-1, c)[em]
        al = 0 if a == b else alpha
        return (A + (B - A) * al).reshape(-1)
    A = arr[a: a + size]; B = arr[b: b + size]
    if a == b or alpha == 0:
        return A.copy()
    return A + (B - A) * alpha

def slerp(track, sp):
    a_i, b_i, alpha = sp
    fm = track['frameMap']; arr = track['array']
    a = (fm[a_i] if fm is not None else a_i) * 4
    b = (fm[b_i] if fm is not None else b_i) * 4
    qa = arr[a:a + 4]; qb = arr[b:b + 4]
    dot = float(np.dot(qa, qb)); sign = -1 if dot < 0 else 1; dot = min(1, abs(dot))
    l, r = 1 - alpha, alpha
    if dot < 0.9995:
        th = math.acos(dot); dv = math.sin(th)
        l = math.sin((1 - alpha) * th) / dv; r = math.sin(alpha * th) / dv
    q = l * qa + r * sign * qb
    return q / (np.linalg.norm(q) or 1)

def qrot(q, v):  # q = x,y,z,w ; v (n,3)
    x, y, z, w = q
    u = np.array([x, y, z])
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)

# Root rotation: -90 deg about X (blender z-up -> three y-up): (x, y, z) -> (x, z, -y)
def to_world(v):
    return np.stack([v[:, 0], v[:, 2], -v[:, 1]], axis=1)

class Project:
    @classmethod
    def from_manifest(cls, key, mpath, home_manifest, max_vertices=400):
        return cls(key, home_manifest, max_vertices, mpath=mpath)

    def __init__(self, key, home_manifest, max_vertices=400, mpath=None):
        self.key = key
        if mpath is None:
            idx = load_json(f'{TREE}/assets/studio-motion/index.json')
            mpath = f"{TREE}/assets/studio-motion/{idx['projects'][key]['manifest']}"
        self.mdir = os.path.dirname(mpath)
        self.m = load_json(mpath)
        self.frames = home_manifest['projects'][key]['frames']
        prov = home_manifest['projects'][key]['provenance'].split('?')[0]
        provp = f'{TREE}/{prov}'
        self.prov = load_json(provp)
        cam = self.prov['camera']
        self.cam = cam
        b = self.m['buffers']
        def rd(d):
            return gzip.decompress(open(os.path.join(self.mdir, d['url']), 'rb').read())
        self.gbuf = rd(b['geometry'])
        self.mbuf = rd(b['motion'])
        self.count = self.m['sampleCount']
        self.nodes = []
        for i, n in enumerate(self.m['nodes']):
            pos = read_view(self.gbuf, n['geometry']['position']).reshape(-1, 3)
            if len(pos) > max_vertices:
                sel = np.linspace(0, len(pos) - 1, max_vertices).astype(int)
            else:
                sel = np.arange(len(pos))
            tr = n.get('transform') or {}
            hidden = key == 'ansysCfd' and (n['name'] in ('Pressure legend label', 'Actual pressure range color scale') or n['name'].startswith('Pressure tick '))
            self.nodes.append({
                'name': n['name'], 'group': n.get('group'), 'sel': sel, 'base': pos[sel],
                'pos': np.array(tr.get('position', [0, 0, 0]), float), 'quat': np.array(tr.get('quaternion', [0, 0, 0, 1]), float),
                'scale': np.array(tr.get('scale', [1, 1, 1]), float), 'visible': n.get('visible', True) is not False,
                'tracks': bind(n.get('tracks'), self.mbuf) if n.get('tracks') else {}, 'hidden': hidden,
            })
        self.mtracks = [(mm['name'], bind(mm['tracks'], self.mbuf)) for mm in self.m['materials'] if mm.get('tracks')]
        # camera basis (three.js coordinates, as recorded in provenance)
        P = np.array(cam['position']); T = np.array(cam['target']); U = np.array(cam['up'])
        f = T - P; f /= np.linalg.norm(f)
        r = np.cross(f, U); r /= np.linalg.norm(r)
        u = np.cross(r, f)
        self.basis = (T, r, u)
        vh = cam['frameWidth'] / min(W / H, cam['frameAspect'])
        self.vh = vh; self.vw = vh * W / H

    def pose(self, p):
        """Projected pixel coordinates of every node's sampled vertices at progress p, plus visibility."""
        sp = span(p, self.count)
        vis_frame = round(min(1, max(0, p)) * (self.count - 1))
        T, r, u = self.basis
        out = []
        for n in self.nodes:
            tr = n['tracks']
            pos, q, s, visible = n['pos'], n['quat'], n['scale'], n['visible']
            if 'position' in tr: pos = lin(tr['position'], 3, sp)
            if 'quaternion' in tr: q = slerp(tr['quaternion'], sp)
            if 'scale' in tr: s = lin(tr['scale'], 3, sp)
            if 'visible' in tr:
                t = tr['visible']; fm = t['frameMap']
                visible = t['array'][fm[vis_frame] if fm is not None else vis_frame] >= 0.5
            v = n['base']
            if 'deformationPosition' in tr:
                t = tr['deformationPosition']
                c = t['itemSize']; stride = t['valuesPerFrame']; fm = t['frameMap']
                a_i, b_i, alpha = sp
                a = (fm[a_i] if fm is not None else a_i) * stride
                b = (fm[b_i] if fm is not None else b_i) * stride
                em = t['elementMap'][n['sel']] if t['elementMap'] is not None else n['sel']
                A = t['array'][a:a + stride].reshape(-1, c)[em]
                B = t['array'][b:b + stride].reshape(-1, c)[em]
                v = A + (B - A) * (0 if a == b else alpha)
            w = qrot(q, v * s) + pos
            w = to_world(w)
            d = w - T
            x = d @ r; y = d @ u
            px = (x / self.vw + 0.5) * W
            py = (0.5 - y / self.vh) * H
            out.append((np.stack([px, py], 1), bool(visible) and not n['hidden']))
        mats = {}
        for name, tr in self.mtracks:
            mats[name] = {k: float(lin(t, 1, sp)[0]) for k, t in tr.items()}
        return out, mats

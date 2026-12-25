"""Writes a studio-motion-v1 package: a manifest and one gzipped geometry file, both named by their own SHA-256."""
import gzip, hashlib, json, os
import numpy as np


class Pack:
    def __init__(self, units): self.units, self.chunks, self.offset, self.nodes, self.seen = units, [], 0, [], {}

    def _bytes(self, b):
        key = hashlib.sha256(b).digest()
        if key in self.seen: return self.seen[key]
        pad = (-len(b)) % 4; self.chunks.append(b + b'\0' * pad); at = self.offset; self.offset += len(b) + pad; self.seen[key] = at; return at

    def ints(self, a, size):
        """uint16 numbers as differences from the item before, low bytes first and then high bytes (what the page's reader undoes)."""
        a = np.asarray(a, np.int64).reshape(-1, size); d = a.copy(); d[1:] -= a[:-1]; d = (d & 0xffff).ravel(); return self._bytes((d & 255).astype('u1').tobytes() + (d >> 8).astype('u1').tobytes())

    def stream(self, a, size, box=None, levels=65535):
        """Decimals between `box` in `levels` even steps."""
        a = np.asarray(a, float).reshape(-1, size); lo, hi = (a.min(0), a.max(0)) if box is None else (np.asarray(box[0], float), np.asarray(box[1], float))
        lo, hi = np.round(lo, 9), np.round(hi, 9); scale = np.where(hi > lo, (hi - lo) / levels, 1.0); q = np.clip(np.rint((a - lo) / scale), 0, levels)
        return dict(byteOffset=self.ints(q, size), count=len(a), itemSize=size, componentType='uint16', decode=dict(offset=lo.tolist(), scale=scale.tolist()), predictor='delta-component', byteOrder='planar')

    def geometry(self, mesh, box=None, uv=True, extra=False, turns=1022):
        """box: millimetres, shared by parts that must meet without a hairline. turns: how finely the normals are kept."""
        order = first_use(mesh['f'], len(mesh['p'])); inv = np.empty(len(order), int); inv[order] = np.arange(len(order)); f = inv[mesh['f']]; n = len(order)
        if n > 65535: raise ValueError('too many corners')
        g = dict(groups=[dict(start=int(a), count=int(c), materialIndex=int(s)) for s, a, c in mesh['groups']])
        g['position'] = self.stream(mesh['p'][order] * self.units, 3, None if box is None else np.asarray(box) * self.units)
        g['normal'] = self.stream(mesh['n'][order], 3, ([-1] * 3, [1] * 3), turns)
        if uv: g['uv'] = self.stream(mesh['uv'][order], 2, levels=16383 if np.ptp(mesh['uv'], axis=0).max() < 1500 else 65535)
        if extra: g['attributeOpacity'] = self.stream(np.where(mesh['e'][order] > 9000, 40.0, np.minimum(mesh['e'][order], 39.0)), 1, ([0.0], [40.0]), 400)          # (40: a loose thread)
        g['index'] = dict(byteOffset=self.ints(f.ravel(), 1), count=int(f.size), itemSize=1, componentType='uint16', predictor='delta-component', byteOrder='planar'); return g

    def node(self, name, group, geometry, materials, visible=True, position=(0, 0, 0), quaternion=(0, 0, 0, 1)):
        self.nodes.append(dict(name=name, group=group, geometry=geometry, materialIndices=list(materials), transform=dict(position=[round(float(x), 9) for x in position], quaternion=[round(float(x), 9) for x in quaternion], scale=[1, 1, 1]), visible=visible, tracks={}, initialTracks={}))

    def write(self, folder, manifest, motion=b'\0\0\0\0', name='manifest'):
        os.makedirs(folder, exist_ok=True); raw = b''.join(self.chunks); files = {}
        def put(name, data):
            z = squeeze(data); h = hashlib.sha256(z).hexdigest(); url = '%s.%s.bin.gz' % (name, h[:16]); files[url] = z; return dict(url=url, compression='gzip', byteLength=len(data), compressedBytes=len(z), sha256=h)
        manifest['buffers'] = dict(geometry=put('geometry', raw), motion=put('motion', motion), initialMotion=put('initial-motion', motion)); manifest['nodes'] = self.nodes
        if '_poses' in manifest: manifest['storedPoses'].update(put('poses', manifest.pop('_poses')))
        text = (json.dumps(manifest, separators=(',', ':'), ensure_ascii=False)).encode(); files[name + '.%s.json' % hashlib.sha256(text).hexdigest()[:16]] = text
        for f, data in files.items():
            with open(os.path.join(folder, f), 'wb') as h: h.write(data)
        return files


def squeeze(data): return gzip.compress(data, 9, mtime=0)


def first_use(f, n):
    """Corners in the order the triangles meet them (smaller differences, so a smaller file); unused corners are dropped."""
    u, at = np.unique(np.asarray(f).ravel(), return_index=True); return u[np.argsort(at, kind='stable')]

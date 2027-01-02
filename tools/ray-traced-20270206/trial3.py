"""Trial 3 (guitar and scanner): runs the shared render.py unchanged, with a model's own finishes, studio and patterns put in from outside.
guitar/guitar.py and scanner/scanner.py import this file and call run(). All switches of render.py work as before."""
import os, runpy, sys
import numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ROOT)
import bpy, model as M, finishes as F, studio as S

PATTERN = {}          # kind -> function(Look): what the finish gets on top of the shared one

class Look(F.Nodes):
    """A finish the shared library has made, opened again: its nodes, its main shader, and the millimetre."""
    def __init__(self, material, look, spec, mm):
        self.material, self.t, self.look, self.spec, self.mm = material, material.node_tree, look, spec, mm
        self.bsdf = next(n for n in self.t.nodes if n.type == 'BSDF_PRINCIPLED'); self.I = self.bsdf.inputs; self.out = next(n for n in self.t.nodes if n.type == 'OUTPUT_MATERIAL'); self.place = self.new('TexCoord').outputs['Object']
    def now(self, name): s = self.I[name]; return s.links[0].from_socket if s.is_linked else s.default_value
    def put(self, value, socket):
        if hasattr(value, 'links'):
            for l in list(socket.links): self.t.links.remove(l)
        super().put(value, socket)
    def tint(self, by): self.put(self.vec('SCALE', self.now('Base Color'), by), self.I['Base Color'])
    def times(self, colour): self.put(self.mix(1.0, self.now('Base Color'), colour, 'MULTIPLY'), self.I['Base Color'])
    def bump(self, height, far, coat=False):
        """far in mm"""
        b = self.new('Bump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = far * self.mm; self.put(height, b.inputs['Height']); self.put(self.now('Normal'), b.inputs['Normal']); self.put(b.outputs[0], self.I['Normal'])
        if coat: self.put(b.outputs[0], self.I['Coat Normal'])
    def picture(self, name, values, box):
        """A pattern worked out beforehand, laid over the part's own x and y (model units): box = x0, y0, x1, y1, the array's first row at y0."""
        im = bpy.data.images.get(name)
        if im is None:
            h, w = values.shape[:2]; v = values if values.ndim == 3 else np.repeat(values[..., None], 3, 2); im = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([v, np.ones((h, w, 1))], 2).astype(np.float32).ravel()); im.pack()
        x0, y0, x1, y1 = box; at = self.vec('MULTIPLY', self.vec('SUBTRACT', self.place, (x0, y0, 0)), (1 / (x1 - x0), 1 / (y1 - y0), 0)); n = self.new('TexImage', interpolation='Cubic', extension='EXTEND'); n.image = im; self.put(at, n.inputs[0]); return n.outputs[0]

def run(key, about, kinds, patterns, studio=None, hide=(), closed=(), scene=None, model=None, sky=None):
    """hide: parts that are not drawn. closed: parts that only ever were the outside of one clear body: (kept part, part that is joined to it)."""
    F.KINDS.update({k: {**F.KINDS[v.pop('like')], **v} for k, v in kinds.items()}); PATTERN.update(patterns); make = F.make
    def made(name, look, spec, mm):
        material = make(name, look, spec, mm)
        if spec['kind'] in PATTERN: PATTERN[spec['kind']](Look(material, look, spec, mm))
        return material
    F.make = made; library = F.library; F.library = lambda m, _, trial: (scene and scene(bpy.context.scene), library(m, about, trial))[1]
    build = S.build; S.build = lambda kind, cam, centre, radius, own=None, trial=None: (build(kind, cam, centre, radius, studio or {}, trial), sky and sky(bpy.context.scene.world))[0]
    init = M.Model.__init__
    def opened(self, folder):
        init(self, folder)
        for f in self.frames:
            f['parts'] = [p for p in f['parts'] if p['name'] not in hide]; by = {p['name']: p for p in f['parts']}
            for keep, other in closed: join(self, by[keep], by[other]); f['parts'].remove(by[other])
        if model: model(self)
    M.Model.__init__ = opened
    sys.argv = [sys.argv[0], '--', key, 'cover'] + sys.argv[sys.argv.index('--') + 1:]
    runpy.run_path(ROOT + '/render.py', run_name='render')

def join(m, keep, other):
    """Two meshes of one body, drawn apart by the site, as the one closed mesh they are (they share their place; no point moves)."""
    assert np.allclose(keep['matrix'], other['matrix']); a, b = (m.gltf['meshes'][p['mesh']]['primitives'] for p in (keep, other))
    if len(a) > 1: return
    pa, pb = (m.read(q[0]['attributes']['POSITION']) for q in (a, b)); na, nb = (m.read(q[0]['attributes']['NORMAL']) for q in (a, b)); ia, ib = (m.read(q[0]['indices']) for q in (a, b))
    agree = lambda p, n, i: (np.cross(p[i[1::3]] - p[i[::3]], p[i[2::3]] - p[i[::3]]) * n[i[::3]]).sum(1); out = lambda p, n, i: float((np.sign(agree(p, n, i)) * np.einsum('ij,ij->i', np.cross(p[i[::3]] - pa.mean(0), p[i[1::3]] - pa.mean(0)), p[i[2::3]] - pa.mean(0))).sum())
    if out(pb, nb, ib) < 0: nb = -nb   # (the site draws these walls as seen from inside the sheet; a closed body looks outward)
    parts = [np.vstack([pa, pb]).astype(np.float32), np.vstack([na, nb]).astype(np.float32), np.concatenate([ia, ib + len(pa)]).astype(np.uint32)]; store = bytearray(m.bin); new = []
    for k, x in enumerate(parts):
        while len(store) % 4: store.append(0)
        m.gltf['bufferViews'].append({'buffer': 0, 'byteOffset': len(store), 'byteLength': x.nbytes}); store += x.tobytes()
        m.gltf['accessors'].append({'bufferView': len(m.gltf['bufferViews']) - 1, 'componentType': 5126 if k < 2 else 5125, 'count': x.size if k == 2 else len(x), 'type': 'SCALAR' if k == 2 else 'VEC3', **({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if k == 0 else {})}); new.append(len(m.gltf['accessors']) - 1)
    m.bin = memoryview(bytes(store)); a[0]['attributes'] = {'POSITION': new[0], 'NORMAL': new[1]}; a[0]['indices'] = new[2]

"""The homepage's ray-traced steering card with the printed cage: python card.py <old masters> <new masters> <out> <exported package> [<out of --check>]
The same Blender scene drew both (tools/ray-traced-20270206: cover 1024 samples, frames 512). Two renders of one scene still differ in the last digits wherever light
was sampled anew, so the published pictures stay as they were except where the lower cage, its tube and its screws stand, before or after: `mask` is the outline of
those four parts in both models through the card's own camera, a few px wider, with a soft edge. Needs numpy and Pillow."""
import glob, json, os, struct, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
PARTS = ['mat_steel_part_14', 'mat_steel_part_19', 'mat_steel_part_30', 'mat_steel_part_35']

def outline(folder, size, k=4):
    about = json.load(open(folder + '/model.json', encoding='utf8')); raw = open(folder + '/model.glb', 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; G = json.loads(raw[20:20 + n]); data = raw[28 + n:]
    def read(a): a = G['accessors'][a]; v = G['bufferViews'][a['bufferView']]; w = {'SCALAR': 1, 'VEC3': 3}[a['type']]; return np.frombuffer(data, {5126: '<f4', 5125: '<u4'}[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    w, h = size; im = Image.new('L', (w * k, h * k), 0); draw = ImageDraw.Draw(im); still = {}
    for frame in about['frames']:
        cam = frame['camera']; M = np.array(cam['projection']).reshape(4, 4, order='F') @ np.linalg.inv(np.array(cam['matrix']).reshape(4, 4, order='F'))
        for p in frame['parts']:
            if p['name'] not in PARTS or still.get(p['name']) == p['matrix']: continue   # the cage stands still: one outline does for every frame
            still[p['name']] = p['matrix']; A = M @ np.array(p['matrix']).reshape(4, 4, order='F')
            for prim in G['meshes'][p['mesh']]['primitives']:
                P = read(prim['attributes']['POSITION']); c = (np.c_[P, np.ones(len(P))] @ A.T); q = np.c_[(c[:, 0] / c[:, 3] + 1) * w / 2, (1 - c[:, 1] / c[:, 3]) * h / 2] * k
                for t in read(prim['indices']).reshape(-1, 3): draw.polygon([tuple(q[i]) for i in t], fill=255)
    assert sorted(still) == sorted(PARTS), 'all four parts are in the picture'
    return im.resize((w, h), Image.BOX)

def mask(old, new, size, wide):
    both = ImageChops.lighter(outline(old, size), outline(new, size)).point(lambda v: 255 if v else 0)
    return both.filter(ImageFilter.MaxFilter(2 * wide + 1)).filter(ImageFilter.GaussianBlur(wide / 4))

if __name__ == '__main__':
    before, after, out, packages = sys.argv[1:5]; os.makedirs(out + '/frames', exist_ok=True); beyond = []
    for name, which, wide in [('cover.png', 'cover', 9)] + [(f'frames/{os.path.basename(f)}', 'homecard', 6) for f in sorted(glob.glob(after + '/frames/f????.png'))]:
        a, b = [Image.open(f'{d}/{name}').convert('RGBA') for d in (before, after)]; assert a.size == b.size
        key = (which, a.size)
        if key not in (kept := globals().setdefault('kept', {})): kept[key] = mask(f'{packages.split(",")[0]}/{which}', f'{packages.split(",")[1]}/{which}', a.size, wide)
        m = np.asarray(kept[key], np.float32)[..., None] / 255; A, B = [np.asarray(i, np.float32) for i in (a, b)]; al = A[..., 3:] * (1 - m) + B[..., 3:] * m
        rgb = (A[..., :3] * A[..., 3:] * (1 - m) + B[..., :3] * B[..., 3:] * m) / np.maximum(al, 1e-6); rgb = np.where(al > 0, rgb, B[..., :3]); mixed = np.where(m == 0, A, np.concatenate([rgb, al], 2))
        Image.fromarray(np.rint(mixed).clip(0, 255).astype(np.uint8), 'RGBA').save(f'{out}/{name}')
        white = [i[..., :3] * i[..., 3:] / 255 + 255 - i[..., 3:] for i in (A, B)]; d = np.abs(white[0] - white[1]).max(-1)[m[..., 0] == 0]; beyond.append((float(np.percentile(d, 99.9)), float(d.max()), name))
    print('pictures', len(beyond), '; the two renders beyond the mask, levels of 255: 99.9 percent within', max(b[0] for b in beyond), ', largest', max(b[1:] for b in beyond))

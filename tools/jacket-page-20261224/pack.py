"""Turns the work folder of frames.mjs into the jA/Cket project's animation assets, all at new dated paths.

usage: python tools/jacket-page-20261224/pack.py <work folder>          (Python with numpy and Pillow)

writes, and never overwrites (a file that is already there must hold exactly these bytes):
  assets/exploded/jacket-20261224/{sd,hd}/jacket/NNN.webp, provenance.json    card frames (sd) and story frames (hd)
  assets/exploded/jacket-20261224/{sd,hd}/chunks/jacket/NNN.bin               the same frames in chunks: 4 frames first, then at
                                                                             most 16 and 256 KiB (as tools/white-studio/pack.py)
  assets/exploded/manifest-white-20261224.json          the homepage's list: the published one with this card added
  assets/exploded/manifest-detail-white-20261224.json   the project pages' list, likewise
  assets/editorial/jacket-20261224/animation-covers.json   the cover list, likewise
  assets/detail-callouts-20261028/jacket.<hash>.json    where the model is in the picture during each step, 80 x 54 cells
  assets/detail-callouts-20261028/anchors.<hash>.json   the published list of part positions with this project added
Every entry of another project is copied unchanged.
"""
import hashlib, json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WORK = Path(sys.argv[1])
FRAMES = 'assets/exploded/jacket-20261224'
COVERS = 'assets/editorial/jacket-20261223'
CALLOUTS = 'assets/detail-callouts-20261028'
OLD_ANCHORS = f'{CALLOUTS}/anchors.a2c7e617d0.json'
ALT = 'The cooling module: a waterblock on top, clear water hoses, a small pump, a metal divider and a black radiator with two white fans, all on a wood board.'

sha = lambda data: hashlib.sha256(data).hexdigest()
read = lambda rel: json.loads((ROOT / rel).read_text(encoding='utf-8'))
text = lambda data: (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def put(rel, data):
    path = ROOT / rel
    if path.exists():
        assert path.read_bytes() == data, f'refusing to overwrite {rel}'
    else:
        path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)
    return f'{rel}?v={sha(data)[:12]}'


def after(projects, key, value, previous):
    """The same dictionary with one entry added behind another."""
    assert key not in projects and previous in projects
    out = {}
    for name, entry in projects.items():
        out[name] = entry
        if name == previous: out[key] = value
    return out


report = json.loads((WORK / 'report.json').read_text(encoding='utf-8'))
assert not report['errors'], report['errors']
source = 'assets/studio-motion/' + read('assets/studio-motion/index.json')['projects']['jacket']['manifest']


def pack(kind, folder, label):
    info = report[kind]; count, size = info['count'], (info['width'], info['height'])
    assert count <= 153 if kind == 'card' else count == 121
    urls, chunks, records, payload, total = [], [], [], bytearray(), 0

    def flush():
        data = bytes(payload)
        chunks.append({'url': put(f'{FRAMES}/{folder}/chunks/jacket/{len(chunks):03d}.bin', data), 'bytes': len(data), 'frames': records.copy()})
        payload.clear(); records.clear()

    for i in range(count):
        file = WORK / kind / f'{i:03d}.webp'
        with Image.open(file) as image: assert image.size == size, (file, image.size)
        data = file.read_bytes(); total += len(data)
        urls.append(put(f'{FRAMES}/{folder}/jacket/{i:03d}.webp', data))
        if records and (len(records) >= (4 if not chunks else 16) or len(payload) + len(data) > 256 * 1024): flush()
        records.append({'index': i, 'offset': len(payload), 'length': len(data)}); payload.extend(data)
    flush()
    provenance = put(f'{FRAMES}/{folder}/jacket/provenance.json', text({
        'project': 'jacket', 'date': '2026-12-24', 'generator': 'tools/jacket-page-20261224/frames.mjs and pack.py',
        'shows': label, 'renderer': 'Three.js r185 WebGL, the page\'s own inspector (studio-inspector.js); drawn at twice the size and halved',
        'model': {'manifest': source, 'sha256': sha((ROOT / source).read_bytes()), 'note': 'Redrawn from the numbers of the module\'s CAD, not a photograph; what is from the CAD, simplified or schematic: tools/jacket-model-20261223/README.md. The fans turn slowly, not at their real speed.'},
        'motion': f'The published motion, frame i at progress i / {count - 1}: the module opens, rests and closes again; the last pose is the first. The camera stands still.',
        'camera': report['camera'], 'background': '#ffffff', 'frameCount': count, **({'fps': 60} if kind == 'card' else {}),
        'width': size[0], 'height': size[1], 'bytes': total, 'chrome': report['chrome'], 'gpu': report['gpu']})).split('?')[0]
    return {'mode': 'assembly', 'label': 'Module assembly', 'width': size[0], 'height': size[1], 'poster': urls[0], 'frames': urls, 'provenance': provenance,
            'bytes': total, **({'streaming': True} if kind == 'detail' else {}), 'chunks': chunks, 'chunkBytes': total, 'chunkVersion': 1, **({'fps': 60} if kind == 'card' else {})}


def register(kind, folder, label, old, new):
    entry, manifest = pack(kind, folder, label), read(old)
    manifest['revision'] = 'jacket-20261224'; manifest['projects'] = projects = after(manifest['projects'], 'jacket', entry, 'brakeSim')
    transport = manifest['chunkTransport']; transport['projectCount'] = len(projects)
    transport['frameCount'] = sum(len(p['frames']) for p in projects.values()); transport['chunkCount'] = sum(len(p['chunks']) for p in projects.values())
    transport['bytes'] = sum(p['chunkBytes'] for p in projects.values())
    put(new, text(manifest)); print(new, transport); return entry


card = register('card', 'sd', 'the homepage card\'s animation, 60 frames a second', 'assets/exploded/manifest-white-20261223.json', 'assets/exploded/manifest-white-20261224.json')
register('detail', 'hd', 'the project page\'s story', 'assets/exploded/manifest-detail-white-20261223.json', 'assets/exploded/manifest-detail-white-20261224.json')

covers = read('assets/editorial/steering-assembly-20261223/animation-covers.json')
variants = []
for width in (480, 960, 1200, 1800):
    rel = f'{COVERS}/jacket-wide-{width}.webp'; data = (ROOT / rel).read_bytes()
    variants.append({'src': rel, 'width': width, 'height': width * 2 // 3, 'sha256': sha(data), 'bytes': len(data)})
at = lambda v: f"{v['src']}?v={v['sha256'][:12]}"
covers['revision'] = 'jacket-20261224'
covers['projects'] = after(covers['projects'], 'jacket', {
    'src': at(variants[-1]), 'srcset': ', '.join(f"{at(v)} {v['width']}w" for v in variants), 'alt': ALT, 'width': 1800, 'height': 1200, 'variants': variants,
    'coverProgress': 0.0, 'sourceFrame': card['frames'][0], 'sourceFrameSha256': sha((ROOT / card['frames'][0].split('?')[0]).read_bytes()), 'provenance': card['provenance']}, 'brakeSim')
put('assets/editorial/jacket-20261224/animation-covers.json', text(covers))

# ---- the drawn callouts' positions ----
found = json.loads((WORK / 'anchors.json').read_text(encoding='utf-8'))
notes = (ROOT / 'project-motion-notes.js').read_text(encoding='utf-8'); block = notes[notes.index('\n  jacket: {'):]; block = block[:block.index('\n  },')]
steps = [float(v) for v in re.findall(r'\{ at: ([\d.]+)', block)]; assert steps == found['steps'], 'frames.mjs --only anchors must run again after the steps change'
labels = (ROOT / 'project-motion-labels.js').read_text(encoding='utf-8')
for s in found['seen']:
    assert s['hit'] == s['wanted']['name'] and not s.get('through'), f"frame {s['i']}: {s['wanted']['name']} is behind {s['hit']}"
    assert json.dumps(s['wanted']['name'])[1:-1] in labels
grids = [np.zeros((54, 80), bool) for _ in steps]
for i in range(121):
    ink = np.asarray(Image.open(WORK / 'detail' / f'{i:03d}.webp').convert('RGB')).min(axis=2) < 245; h, w = ink.shape
    ys, xs = (np.arange(55) * h / 54).round().astype(int), (np.arange(81) * w / 80).round().astype(int)
    grids[max(j for j in range(len(steps)) if j == 0 or i / 120 + 1e-5 >= steps[j])] |= np.logical_or.reduceat(np.logical_or.reduceat(ink, ys[:-1], axis=0), xs[:-1], axis=1)
form = read(f'{CALLOUTS}/scanner.fa6aace024.json')
hexrow = lambda r: ''.join('%x' % int(''.join('1' if v else '0' for v in r[k:k + 4]), 2) for k in range(0, 80, 4))
compact = lambda data: json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
grid = compact({**{k: v for k, v in form.items() if k != 'phases'}, 'phases': [[hexrow(r) for r in g] for g in grids]})
put(f'{CALLOUTS}/jacket.{sha(grid)[:10]}.json', grid)
anchors = read(OLD_ANCHORS); assert compact(anchors) == (ROOT / OLD_ANCHORS).read_bytes(), 'same writer'
data = compact(after(anchors, 'jacket', {k: found[k] for k in ('aspect', 'points', 'masks')}, 'brakeSim')); put(f'{CALLOUTS}/anchors.{sha(data)[:10]}.json', data)
print('occupancy', sha(grid)[:10], [round(float(g.mean()), 4) for g in grids], 'anchors', sha(data)[:10])

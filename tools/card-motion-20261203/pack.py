"""Pack card-motion-20261203 homepage frames (SD only) into new dated assets and a new home manifest.

usage: python tools/card-motion-20261203/pack.py <render dir> <key> [<key> ...]

<render dir>/<key>/sd/NNN.webp and render-report.json come from render.cjs. For each key this writes
  assets/exploded/card-motion-20261203/sd/<key>/NNN.webp           (frames, never overwritten)
  assets/exploded/card-motion-20261203/sd/chunks/<key>/NNN.bin     (chunk transport as tools/white-studio/pack.py:
                                                                     first chunk 4 frames, then at most 16 frames
                                                                     and 256 KiB, headerless concatenated WebP)
  assets/exploded/card-motion-20261203/sd/<key>/provenance.json
and (re)writes assets/exploded/manifest-white-20261203.json: a copy of manifest-white-20261024.json in which
only the packed keys point at the new frames and declare "fps". Every other entry keeps the published values.
The detail-page manifest is not read or written. Existing files are never overwritten; --replace (used while a candidate
is built) first deletes this revision's own folders for the named keys.
"""
import hashlib, json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
REV = 'card-motion-20261203'
BASE = f'assets/exploded/{REV}/sd'
SOURCE_MANIFEST = 'assets/exploded/manifest-white-20261024.json'
OUT_MANIFEST = 'assets/exploded/manifest-white-20261203.json'
PLANS = ROOT / 'tools' / REV / 'plans'


def sha(data): return hashlib.sha256(data).hexdigest()
def read(path): return json.loads(Path(path).read_text(encoding='utf-8'))
def write_json(path, data):
    path = Path(path); path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes((json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))


def put(rel, data):
    """Write a new immutable asset; an existing file must already hold exactly these bytes."""
    path = ROOT / rel
    if path.exists():
        assert path.read_bytes() == data, f'refusing to overwrite {rel}'
    else:
        path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)
    return f'{rel}?v={sha(data)[:12]}'


def pack(render_dir, key, manifest):
    plan_path = PLANS / f'{key}.json'
    plan = read(plan_path)
    report = read(Path(render_dir) / key / 'render-report.json')
    count = len(plan['progress'])
    assert report['key'] == key and report['frames'] == count and report['from'] == 0 and report['to'] == count - 1, report
    assert not report['errors'], report['errors']
    assert 2 <= count <= 153, count   # 640 x 427 x 4 x 153 bytes is the decoded-memory ceiling (160 MiB)
    frames, chunks, records, payload, total = [], [], [], bytearray(), 0

    def flush():
        if not records: return
        data = bytes(payload)
        url = put(f'{BASE}/chunks/{key}/{len(chunks):03d}.bin', data)
        chunks.append({'url': url, 'bytes': len(data), 'frames': records.copy()}); payload.clear(); records.clear()

    for i in range(count):
        src = Path(render_dir) / key / 'sd' / f'{i:03d}.webp'
        with Image.open(src) as image: assert image.size == (640, 427), (src, image.size)
        data = src.read_bytes()
        frames.append(put(f'{BASE}/{key}/{i:03d}.webp', data)); total += len(data)
        limit = 4 if not chunks else 16
        if records and (len(records) >= limit or len(payload) + len(data) > 256 * 1024): flush()
        records.append({'index': i, 'offset': len(payload), 'length': len(data)}); payload.extend(data)
    flush()
    source = plan.get('source') or ''
    if source:
        source_rel = source.lstrip('/')
    else:
        index = read(ROOT / 'assets/studio-motion/index.json')
        source_rel = 'assets/studio-motion/' + index['projects'][key]['manifest']
    provenance = {
        'project': key, 'revision': REV,
        'status': 'Agent design (card-motion-20261203, 2026-12-03) for the homepage card only; the owner had not reviewed it on that date. Detail pages, the live model and the room keep the published motion.',
        'renderer': 'Three.js r185 WebGL via the current studio inspector (tools/card-motion-20261203/render.js, a parametrised copy of tools/white-studio/export.js)',
        'background': '#ffffff',
        'backgroundComposition': 'Opaque white scene background participates in physical transmission; native WebGL antialiasing; no pixel filtering.',
        'plan': f'tools/{REV}/plans/{key}.json', 'planSha256': sha(plan_path.read_bytes()),
        'sourceManifest': source_rel, 'sourceManifestSha256': sha((ROOT / source_rel).read_bytes()),
        'design': plan.get('design'), 'camera': report['camera'], 'coverProgress': plan['progress'][0],
        'frameCount': count, 'fps': plan['fps'], 'width': 640, 'height': 427, 'bytes': total,
        'chrome': report.get('chrome'), 'gpu': report.get('renderer'),
    }
    prov_rel = f'{BASE}/{key}/provenance.json'
    prov_bytes = (json.dumps(provenance, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    put(prov_rel, prov_bytes)
    entry = dict(manifest['projects'][key])
    entry.update({'mode': plan.get('mode', entry['mode']), 'label': plan.get('label', entry['label']), 'fps': plan['fps'],
                  'poster': frames[0], 'frames': frames, 'provenance': prov_rel, 'bytes': total,
                  'chunks': chunks, 'chunkBytes': total, 'chunkVersion': 1})
    manifest['projects'][key] = entry
    return {'key': key, 'frames': count, 'bytes': total, 'chunks': len(chunks)}


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    render_dir, keys = args[0], args[1:]
    if '--replace' in sys.argv:   # while the candidate is built: drop this revision's own files for the keys
        import shutil
        for key in keys:
            for d in (ROOT / BASE / key, ROOT / BASE / 'chunks' / key):
                if d.exists(): shutil.rmtree(d)
    out = ROOT / OUT_MANIFEST
    manifest = read(out) if out.exists() else read(ROOT / SOURCE_MANIFEST)
    for key in keys: print(json.dumps(pack(render_dir, key, manifest)))
    manifest['revision'] = REV
    ct = manifest['chunkTransport']
    ct['frameCount'] = sum(len(p['frames']) for p in manifest['projects'].values())
    ct['chunkCount'] = sum(len(p['chunks']) for p in manifest['projects'].values())
    ct['bytes'] = sum(p['chunkBytes'] for p in manifest['projects'].values())
    write_json(out, manifest)
    print(OUT_MANIFEST, ct)

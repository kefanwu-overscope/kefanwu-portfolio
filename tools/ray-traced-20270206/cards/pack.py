"""pack.py [key ...]: after encode.cjs. Writes the chunks (the same frames in each as on the card of 2027-01-20), provenance.json and
<key>/entry.json: the srcset for index.html and the card's entry for the homepage's manifest. RAY_SITE is the repository. LABEL and BEFORE (environment):
the new folders' name and the manifest before it, for a later round (steering: LABEL=home-traced-20270207 BEFORE=manifest-white-20270206.json)."""
import hashlib, json, os, pathlib, sys
LABEL, HERE = os.environ.get('LABEL', 'home-traced-20270206'), pathlib.Path(__file__).resolve().parent
SITE = pathlib.Path(os.environ.get('RAY_SITE', HERE.parent / 'site')); SAMPLES = {'steering': (1024, 512), 'brakeSim': (1024, 512), 'scanner': (2048, 768)}
# home-traced-20270207 (tools/ray-traced-20270207): LABEL=home-traced-20270207 BEFORE=manifest-white-20270206.json
LATER = {'jacket': ('up to 3072', 640), 'ftc': ('up to 2048', 512), 'pool': (1024, 512), 'lineFollower': (1024, 512), 'education': (1024, 512)}
sha = lambda b: hashlib.sha256(b).hexdigest(); M = json.loads((SITE / 'assets/exploded' / os.environ.get('BEFORE', 'manifest-white-20270120.json')).read_bytes())
for key in sys.argv[1:] or SAMPLES:
    old = M['projects'][key]; root = HERE / key; sd = f'assets/exploded/{LABEL}/sd'; n = len(old['frames']); data = [(root / f'{sd}/{key}/{i:03d}.webp').read_bytes() for i in range(n)]
    frames = [f'{sd}/{key}/{i:03d}.webp?v={sha(d)[:12]}' for i, d in enumerate(data)]; chunks, cover = [], []; (root / f'{sd}/chunks/{key}').mkdir(parents=True, exist_ok=True)
    lists = [[f['index'] for f in c['frames']] for c in old['chunks']]
    for c, one in enumerate(lists[:-1]):   # no file over 256 KB: its last frames go to the next one
        while sum(len(data[i]) for i in one) > 256 * 1024: lists[c + 1].insert(0, one.pop())
    for c, one in enumerate(lists):
        blob, rec = b'', []
        for i in one: rec.append({'index': i, 'offset': len(blob), 'length': len(data[i])}); blob += data[i]
        u = f'{sd}/chunks/{key}/{c:03d}.bin'; (root / u).write_bytes(blob); chunks.append({'url': f'{u}?v={sha(blob)[:12]}', 'bytes': len(blob), 'frames': rec})
    assert [f['index'] for c in chunks for f in c['frames']] == list(range(n))
    for w in (480, 960, 1200, 1800): p = f'assets/editorial/{LABEL}/{key}-wide-{w}.webp'; d = (root / p).read_bytes(); cover.append({'width': w, 'url': f'{p}?v={sha(d)[:12]}', 'bytes': len(d)})
    prov = json.loads((SITE / old['provenance']).read_bytes()); prov.pop('gpu', 0); prov.pop('chrome', 0); total = sum(map(len, data)); a, b = (SAMPLES | LATER)[key]
    prov.update(revision=LABEL, supersedes=old['provenance'], renderer=f'Blender 4.5.9 Cycles (path traced, {a} samples the cover, {b} a frame) of the same model, pose and camera; tools/ray-traced-{20270207 if key in LATER else 20270206}',
                encoder="Chrome's WebP encoder, quality .87, .94 for the 1800 px cover", cover=cover[-1]['url'], bytes=total)
    (root / f'{sd}/{key}/provenance.json').write_bytes((json.dumps(prov, indent=2) + '\n').encode())
    entry = {**old, 'poster': frames[0], 'frames': frames, 'provenance': f'{sd}/{key}/provenance.json', 'bytes': total, 'chunks': chunks, 'chunkBytes': sum(c['bytes'] for c in chunks)}
    (root / 'entry.json').write_bytes((json.dumps({'key': key, 'cover': cover, 'srcset': ', '.join(f'{c["url"]} {c["width"]}w' for c in cover), 'manifest': entry}, indent=1) + '\n').encode())
    print(key, n, 'frames', total, 'bytes; before', old['bytes'])

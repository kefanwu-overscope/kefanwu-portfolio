"""pack.py [key ...]: after encode.cjs. Writes the chunks (the same frames in each as on the card of 2027-01-20), provenance.json and
<key>/entry.json: the srcset for index.html and the card's entry for assets/exploded/manifest-white-20270206.json. RAY_SITE is the repository."""
import hashlib, json, os, pathlib, sys
LABEL, HERE = 'home-traced-20270206', pathlib.Path(__file__).resolve().parent
SITE = pathlib.Path(os.environ.get('RAY_SITE', HERE.parent / 'site')); SAMPLES = {'steering': (1024, 512), 'brakeSim': (1024, 512), 'scanner': (2048, 768)}
sha = lambda b: hashlib.sha256(b).hexdigest(); M = json.loads((SITE / 'assets/exploded/manifest-white-20270120.json').read_bytes())
for key in sys.argv[1:] or SAMPLES:
    old = M['projects'][key]; root = HERE / key; sd = f'assets/exploded/{LABEL}/sd'; n = len(old['frames']); data = [(root / f'{sd}/{key}/{i:03d}.webp').read_bytes() for i in range(n)]
    frames = [f'{sd}/{key}/{i:03d}.webp?v={sha(d)[:12]}' for i, d in enumerate(data)]; chunks, cover = [], []; (root / f'{sd}/chunks/{key}').mkdir(parents=True, exist_ok=True)
    for c, chunk in enumerate(old['chunks']):
        blob, rec = b'', []
        for f in chunk['frames']: rec.append({'index': f['index'], 'offset': len(blob), 'length': len(data[f['index']])}); blob += data[f['index']]
        u = f'{sd}/chunks/{key}/{c:03d}.bin'; (root / u).write_bytes(blob); chunks.append({'url': f'{u}?v={sha(blob)[:12]}', 'bytes': len(blob), 'frames': rec})
    assert [f['index'] for c in chunks for f in c['frames']] == list(range(n))
    for w in (480, 960, 1200, 1800): p = f'assets/editorial/{LABEL}/{key}-wide-{w}.webp'; d = (root / p).read_bytes(); cover.append({'width': w, 'url': f'{p}?v={sha(d)[:12]}', 'bytes': len(d)})
    prov = json.loads((SITE / old['provenance']).read_bytes()); prov.pop('gpu', 0); prov.pop('chrome', 0); total = sum(map(len, data)); a, b = SAMPLES[key]
    prov.update(revision=LABEL, supersedes=old['provenance'], renderer=f'Blender 4.5.9 Cycles (path traced, {a} samples the cover, {b} a frame) of the same model, pose and camera; tools/ray-traced-20270206',
                encoder="Chrome's WebP encoder, quality .87, .94 for the 1800 px cover", cover=cover[-1]['url'], bytes=total)
    (root / f'{sd}/{key}/provenance.json').write_bytes((json.dumps(prov, indent=2) + '\n').encode())
    entry = {**old, 'poster': frames[0], 'frames': frames, 'provenance': f'{sd}/{key}/provenance.json', 'bytes': total, 'chunks': chunks, 'chunkBytes': sum(c['bytes'] for c in chunks)}
    (root / 'entry.json').write_bytes((json.dumps({'key': key, 'cover': cover, 'srcset': ', '.join(f'{c["url"]} {c["width"]}w' for c in cover), 'manifest': entry}, indent=1) + '\n').encode())
    print(key, n, 'frames', total, 'bytes; card of 2027-01-20', old['bytes'])

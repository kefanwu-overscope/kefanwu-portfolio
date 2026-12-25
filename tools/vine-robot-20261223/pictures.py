"""The two steps of pictures.cjs that work on pixels; numpy, scipy, Pillow.

  pictures.py lines <out>    tools/card-lines/lines.py on <out>/lines, for the vine robot alone, over <out>/detail's new cover
  pictures.py layers <out>   <out>/layers/raw (GL row order, premultiplied) to lossless WebP, 1800 and 900 wide, box-filtered premultiplied
"""
import hashlib, io, json, runpy, sys
from pathlib import Path
import numpy as np
from PIL import Image

KEY, ROOT = 'vineRobot', Path(__file__).resolve().parents[2]


def lines(out):
    covers = [p for p in (out / 'detail').rglob('cover-*.webp')]
    assert covers, 'render `detail` first: the drawing is checked against its cover'
    by = {int(p.stem.split('-')[1]): p for p in covers}
    full = {}
    for width in (1200, 1800):  # (a draft has only the 960 one: scaled, for the check and the picture over it, never for the lines)
        if width in by: full[width] = by[width]; continue
        full[width] = out / 'lines/work' / f'cover-{width}.png'
        Image.open(by[max(by)]).convert('RGB').resize((width, width * 2 // 3), Image.LANCZOS).save(full[width])
    sys.path.insert(0, str(ROOT / 'tools/card-lines'))
    import common
    # (lines.py takes its paths from common.py; ROOT / an absolute path is that path)
    common.EVIDENCE, common.OUT_DIR, common.KEYS = out / 'lines', out / 'lines/out', [KEY]
    common.COVER_1200[KEY], common.COVER_1800[KEY] = str(full[1200]), str(full[1800])
    sys.argv = ['lines.py', KEY]
    (out / 'lines/out').mkdir(parents=True, exist_ok=True)
    runpy.run_path(str(ROOT / 'tools/card-lines/lines.py'), run_name='__main__')
    over(out / 'lines/work/render' / KEY / 'lines-1200.png', full[1200], out / 'lines/preview.png')


def over(drawing, cover, name):
    line = Image.open(drawing).convert('RGBA'); under = Image.open(cover).convert('RGB').resize(line.size, Image.LANCZOS)
    pale = Image.fromarray((255 - (255 - np.asarray(under).astype(np.float32)) * .45).astype(np.uint8)).convert('RGBA')
    sheet = Image.new('RGB', (line.width * 2, line.height), 'white')
    sheet.paste(Image.alpha_composite(Image.new('RGBA', line.size, 'white'), line).convert('RGB'), (0, 0))
    sheet.paste(Image.alpha_composite(pale, line).convert('RGB'), (line.width, 0)); sheet.save(name)


def layers(out):
    raw, meta = out / 'layers/raw', json.loads((out / 'layers/raw/meta.json').read_text(encoding='utf-8'))
    wide, high, fine = meta['W'], meta['H'], meta['SS']
    shrink = lambda a, k: a.reshape(a.shape[0] // k, k, a.shape[1] // k, k, 4).mean(axis=(1, 3))
    def picture(a):
        alpha = a[..., 3:4]; rgb = np.where(alpha > 0, a[..., :3] / np.maximum(alpha, 1e-6), 0)
        return Image.fromarray((np.concatenate([np.clip(rgb, 0, 1), alpha], axis=-1) * 255 + .5).astype(np.uint8), 'RGBA')
    read = lambda i: shrink(np.frombuffer((raw / f'layer-{i}.rgba').read_bytes(), np.uint8).reshape(high, wide, 4)[::-1].astype(np.float32) / 255, fine)
    digest, files = hashlib.sha256(), {}
    for i in range(meta['steps']):
        full = read(i)
        for width in (1800, 900):
            data = io.BytesIO(); picture(full if width == 1800 else shrink(full, 2)).save(data, 'WEBP', lossless=True, quality=100, method=6)
            files[f'{i}-{width}.webp'] = data.getvalue(); digest.update(data.getvalue())
    folder = out / 'layers' / f'{KEY}.{digest.hexdigest()[:10]}'; folder.mkdir(parents=True, exist_ok=True)
    for name, data in files.items(): (folder / name).write_bytes(data)
    picture(read('all')).save(out / 'layers/all.png'); over(out / 'layers/all.png', raw / 'cover-1800.png', out / 'layers/preview.png')
    print(folder.name, 'steps', meta['steps'], 'bytes', {w: sum(len(d) for n, d in files.items() if n.endswith(f'-{w}.webp')) for w in (1800, 900)})


if __name__ == '__main__':
    {'lines': lines, 'layers': layers}[sys.argv[1]](Path(sys.argv[2]).resolve())

"""The picture work of make.cjs that a browser does not do: chunks, line drawings, packing, and looking at the result with numbers.

usage: python images.py <step> <job.json>      (called by make.cjs; the answer goes to <scratch>/<step>.json)

Needs numpy, scipy and Pillow. Nothing here touches the repository: every file goes to <scratch>/out/<step>/ under the name it will have, and
make.cjs puts it in its place.
"""
import hashlib, io, json, shutil, sys, types
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W, H = 640, 427          # a card's picture
SAME = 2.5               # levels: two drawings of one picture differ by less in every block of 16 x 16 pixels (difference)
INK = 250                # darker than this is the model or its shadow; the page is 255 and the encoder's noise stays above 252


def sha(data): return hashlib.sha256(data).hexdigest()
def rgb(path): return np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
def light(picture): return picture.min(axis=2)


def difference(a, b):
    """block: the largest difference between the averages of the same 16 x 16 pixels. One drawing of a see-through model is never quite the next one: a few
    edge pixels are up to 20 levels off, and the lossy file spreads that thinly over a tenth of the picture. For the scanner that moves a block by at
    most 1.8 levels; a spot of 12 pixels painted over moves it by 3.4, a small part 8 levels darker by 8, the model one pixel further on by 16."""
    signed = rgb(a) - rgb(b); delta = np.abs(signed); h, w = (n // 16 * 16 for n in signed.shape[:2])
    block = float(np.abs(signed[:h, :w].reshape(h // 16, 16, w // 16, 16, 3).mean(axis=(1, 3))).max())
    return {'max': int(delta.max()), 'mean': round(float(delta.mean()), 5), 'pixelsOver2': int((delta.max(axis=2) > 2).sum()), 'block': round(block, 3), 'same': block < SAME}


def ink_box(mask):
    """left, top, right, bottom as shares of the picture; None for an empty one."""
    rows, columns = np.nonzero(mask.any(axis=1))[0], np.nonzero(mask.any(axis=0))[0]
    if not len(rows): return None
    h, w = mask.shape
    return [round(float(v), 4) for v in (columns[0] / w, rows[0] / h, (columns[-1] + 1) / w, (rows[-1] + 1) / h)]


# ---- what a card shows of the plate (home-20261120.css) ----------------------------------------------------------------------------------
# From 601 px up the window has the plate's own shape, on a phone it is square. zoom is the plate's width in window widths, cx and cy the point
# of the plate at the window's middle; the plate's height is 427/640 of its width.
def window(zoom, cx, cy, phone):
    half_w, half_h = .5 / zoom, (.5 * W / H if phone else .5) / zoom
    return [cx - half_w, cy - half_h, cx + half_w, cy + half_h]


def room(box, zoom, cx, cy, phone):
    """The smallest gap between the ink and the window's edge, in window widths (below 0: cut off)."""
    left, top, right, bottom = window(zoom, cx, cy, phone)
    tall = 1 if phone else H / W
    return round(min((box[0] - left) * zoom, (right - box[2]) * zoom, (box[1] - top) / (bottom - top) * tall, (bottom - box[3]) / (bottom - top) * tall), 4)


def suggestion(box, phone, gap=.045):
    """The largest crop that leaves `gap` of a window width free all round: on a phone about the ink's own middle, on a wide window about the plate's."""
    cx, cy = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2) if phone else (.5, .5)
    reach_x, reach_y, tall = max(cx - box[0], box[2] - cx), max(cy - box[1], box[3] - cy) * H / W, 1 if phone else H / W
    zoom = max(1.0, float(np.floor(min((.5 - gap) / reach_x, (tall / 2 - gap) / reach_y) * 100) / 100))
    if phone: cx = min(max(cx, .5 / zoom), 1 - .5 / zoom)   # the plate still covers the window from side to side
    return {'zoom': zoom, 'cx': round(float(cx), 3), 'cy': round(float(cy), 3)}


def step_cover(job, scratch, out):
    sizes = {}
    for width in job['widths']:
        source = scratch / f'cover/{width}.webp'
        with Image.open(source) as image:
            assert image.size == (width, width * 2 // 3), source
        shutil.copyfile(source, out / f'{width}.webp'); sizes[width] = source.stat().st_size
    picture = light(rgb(scratch / 'cover/640.png'))
    return {'ink': ink_box(picture < INK), 'paper': [int(picture[y, x]) for y, x in ((2, 2), (2, W - 3), (H - 3, 2), (H - 3, W - 3))]}


def step_frames(job, scratch, out):
    """Chunks as in tools/card-motion-20261203/pack.py: 4 frames, then at most 16 frames and 256 KiB, the files one after another."""
    count, only = job['frames'], job.get('only') or None
    numbers = only or list(range(count))
    # Frame 0 is the cover: where the two drawings differ by the graphics card's noise alone, the cover's own file is the frame.
    zero = zero_same = None
    if 0 in numbers:
        first, cover = scratch / 'frames/000.webp', scratch / 'cover/640.webp'
        zero, zero_same = difference(first, cover), first.read_bytes() == cover.read_bytes()
        if not zero_same and zero['same']: shutil.copyfile(cover, first)
    before, union, boxes, moves, edge, pictures = None, np.zeros((H, W), bool), [], [], [], {}
    chunks, records, payload, total = [], [], bytearray(), 0

    def flush():
        if not records: return
        (out / f'chunk-{len(chunks):03d}.bin').write_bytes(bytes(payload))
        chunks.append({'bytes': len(payload), 'frames': records.copy()}); records.clear(); payload.clear()

    keep = {numbers[round(i * (len(numbers) - 1) / 11)] for i in range(12)} if len(numbers) >= 12 else set(numbers)
    for i in numbers:
        source = scratch / f'frames/{i:03d}.webp'
        data = source.read_bytes(); picture = rgb(source)
        assert picture.shape == (H, W, 3), source
        mask = light(picture) < INK
        union |= mask; boxes.append(ink_box(mask))
        rim = np.concatenate([mask[:3].ravel(), mask[-3:].ravel(), mask[:, :3].ravel(), mask[:, -3:].ravel()])
        if rim.any(): edge.append(i)
        if before is not None: moves.append(float(np.abs(picture - before).mean()))
        before = picture
        if i in keep: pictures[i] = Image.fromarray(picture.astype(np.uint8))
        if only: shutil.copyfile(source, out / f'{i:03d}.webp'); continue
        limit = 4 if not chunks else 16
        if records and (len(records) >= limit or len(payload) + len(data) > 256 * 1024): flush()
        records.append({'index': i, 'offset': len(payload), 'length': len(data)}); payload.extend(data); total += len(data)
        shutil.copyfile(source, out / f'{i:03d}.webp')
    flush()
    sheet = Image.new('RGB', (4 * 480, 3 * 340), 'white'); pen = ImageDraw.Draw(sheet)
    for n, (i, picture) in enumerate(sorted(pictures.items())):
        x, y = n % 4 * 480, n // 4 * 340
        sheet.paste(picture.resize((480, 320), Image.LANCZOS), (x, y)); pen.text((x + 8, y + 322), f'frame {i}', fill='#505b66')
    sheet.save(scratch / 'look-frames.png')
    result = {'chunks': chunks, 'bytes': total, 'union': ink_box(union), 'touchesEdge': edge, 'zero': zero, 'zeroSameBytes': bool(zero_same)}
    if not only:
        moves = np.array(moves)
        # A frame that changes far more than its neighbours on both sides is a flash or a jump. The slow start and end are judged by a floor.
        padded = np.pad(moves, 3, mode='edge')
        near = np.array([np.median(np.delete(padded[i:i + 7], 3)) for i in range(len(moves))])
        jumps = [int(i + 1) for i in np.nonzero((moves > 2.2 * near) & (moves > near + .35))[0]]
        result['motion'] = {'largestChange': round(float(moves.max()), 3), 'atFrame': int(moves.argmax() + 1), 'first': round(float(moves[0]), 4), 'last': round(float(moves[-1]), 4), 'jumps': jumps}
        frames = [Image.open(scratch / f'frames/{i:03d}.webp').convert('RGB') for i in range(0, count, 2)]
        frames[0].save(scratch / 'look-card.webp', save_all=True, append_images=frames[1:] + [frames[-1]] * 20, duration=33, loop=0, quality=80)
    return result


def step_windows(job, scratch, out):
    """The card as it is cut out on a wide window and on a phone, the model at frame 0 and over the whole pass, beside the published cover."""
    union, cover, old = job['union'], job['ink'], ink_box(light(rgb(job['oldCover'])) < INK)
    views, rows = [('wide', False), ('phone', True)], {}
    sheet = Image.new('RGB', (1500, 860), 'white'); pen = ImageDraw.Draw(sheet)
    for n, (name, phone) in enumerate(views):
        now, chosen = job['published'][name], job['chosen'].get(name)
        advice = suggestion(union, phone)
        use = chosen or now
        # how large the model stands in its window: the side of a square as big as its box, in window widths
        size = lambda box, crop: round(float(np.sqrt((box[2] - box[0]) * (box[3] - box[1]) * H / W) * crop['zoom']), 3)
        rows[name] = {'published': now, 'chosen': chosen, 'largestThatFits': advice, 'gapWithPublished': room(union, now['zoom'], now['cx'], now['cy'], phone), 'gap': room(union, use['zoom'], use['cx'], use['cy'], phone),
                      'size': {'publishedCover': size(old, now), 'newCover': size(cover, use), 'newWholePass': size(union, use)}}
        side = (400, 400) if phone else (400, 267)
        for m, (label, picture, crop) in enumerate([('published cover', job['oldCover'], now), ('new cover', scratch / 'cover/640.png', use), ('new, last frame', scratch / f"frames/{job['frames'] - 1:03d}.webp", use)]):
            image = Image.open(picture).convert('RGB'); w, h = image.size
            left, top, right, bottom = window(crop['zoom'], crop['cx'], crop['cy'], phone)
            page = Image.new('RGB', side, 'white')
            whole = image.resize((round(side[0] * crop['zoom']), round(side[0] * crop['zoom'] * H / W)), Image.LANCZOS)
            page.paste(whole, (round(-left * whole.width), round(-top * whole.height)))
            x, y = 40 + m * 480, 30 + n * 320
            sheet.paste(page, (x, y)); pen.rectangle([x - 1, y - 1, x + side[0], y + side[1]], outline='#d8dce0'); pen.text((x, y + side[1] + 6), f"{name}: {label}, zoom {crop['zoom']}", fill='#505b66')
    sheet.save(scratch / 'look-windows.png')
    return rows


def step_lines(job, scratch, out):
    """The card's line sheet: tools/card-lines/lines.py and wipe_ink.py as they are, on this project's own passes."""
    common = types.ModuleType('common')
    common.REPO = scratch; common.EVIDENCE = scratch / 'lines-evidence'; common.OUT_DIR = out; common.OUT_DIR_REL = 'out'; common.KEYS = ['lines']; common.SKIP = {}
    common.COVER_1200 = {'lines': 'cover/1200.webp'}; common.COVER_1800 = {'lines': 'cover/1800.webp'}
    common.INK_OUTLINE, common.INK_CREASE, common.INK_GUIDE = (0x11, 0x13, 0x16), (0x50, 0x5b, 0x66), (0xc3, 0xc8, 0xce)
    sys.modules['common'] = common; sys.path.insert(0, str(Path(job['root']) / 'tools/card-lines'))
    import lines, wipe_ink
    lines.SETTINGS = {'defaults': {}, 'projects': {'lines': job['settings']}}; lines.RENDER = scratch
    _, _, outputs, mask, stats, debug = lines.draw('lines')
    for width, picture in outputs.items(): lines.encode(picture, out / ('lines.webp' if width == 1200 else f'lines-{width}.webp'))
    Image.fromarray(np.clip(np.round(debug), 0, 255).astype(np.uint8)).save(scratch / 'look-line-classes.png')
    white = Image.new('RGBA', (1200, 800), 'white'); Image.alpha_composite(white, Image.fromarray(outputs[1200], 'RGBA')).convert('RGB').save(scratch / 'look-lines.png')
    fit, _ = lines.registration('lines', outputs[1200], mask)
    left, right = wipe_ink.extent('lines'); q10, q90 = wipe_ink.ink_quantiles('lines')
    return {'wipe': [round(v, 3) for v in (left, right, q10, q90)], 'fit': fit, 'cover': difference(scratch / 'lines/beauty-1800.png', scratch / 'cover/1800.png'), 'dropped': stats['droppedComponents']}


def step_arrival(job, scratch, out):
    """The arrival's layers: averaged down from twice their size with their transparency, kept without loss; the folder's name is their hash."""
    meta = json.loads((scratch / 'arrival/meta.json').read_text(encoding='utf-8')); w, h, ss = meta['W'], meta['H'], meta['SS']
    shrink = lambda a, f: a.reshape(a.shape[0] // f, f, a.shape[1] // f, f, 4).mean(axis=(1, 3))

    def picture(a):
        alpha = a[..., 3:4]
        colour = np.where(alpha > 0, a[..., :3] / np.maximum(alpha, 1e-6), 0)
        return Image.fromarray((np.concatenate([np.clip(colour, 0, 1), alpha], axis=-1) * 255 + .5).astype(np.uint8), 'RGBA')

    digest, size = hashlib.sha256(), {1800: 0, 900: 0}
    for name in [*range(meta['steps']), 'all']:
        raw = np.fromfile(scratch / f'arrival/layer-{name}.rgba', np.uint8).reshape(h, w, 4)[::-1].astype(np.float32) / 255
        full = shrink(raw, ss)
        if name == 'all': break
        for width in (1800, 900):
            data = io.BytesIO(); picture(full if width == 1800 else shrink(full, 1800 // width)).save(data, 'WEBP', lossless=True, quality=100, method=6, exact=False)
            digest.update(data.getvalue()); size[width] += len(data.getvalue()); (out / f'{name}-{width}.webp').write_bytes(data.getvalue())
    ghost = Image.fromarray((255 - (255 - rgb(scratch / 'cover/1800.webp')) * .18).clip(0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    Image.alpha_composite(ghost, picture(full)).convert('RGB').resize((1200, 800), Image.LANCZOS).save(scratch / 'look-arrival.png')
    return {'tag': digest.hexdigest()[:10], 'steps': meta['steps'], 'bytes': size, 'loose': meta['loose'], 'cover': difference(scratch / 'arrival/cover-1800.png', scratch / 'cover/1800.png')}


def step_see(job, scratch, out):
    pair = [Image.open(scratch / 'see' / name).convert('RGB') for name in ('model.png', 'exhibit.png')]
    sheet = Image.new('RGB', (2400, 800), 'white')
    for i, picture in enumerate(pair): sheet.paste(picture, (1200 * i, 0))
    sheet.save(scratch / 'look-exhibit.png')
    a, b = (light(np.asarray(picture).astype(np.int16)) < 250 for picture in pair)
    return {'outline': round(float((a & b).sum() / (a | b).sum()), 4)}


def step_compare(job, scratch, out):
    return [difference(a, b) for a, b in job['pairs']]


if __name__ == '__main__':
    step, job = sys.argv[1], json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
    folder = Path(job['scratch']); out = folder / 'out' / step
    shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    result = globals()[f'step_{step}'](job, folder, out)
    (folder / f'{step}.json').write_text(json.dumps(result), encoding='utf-8')

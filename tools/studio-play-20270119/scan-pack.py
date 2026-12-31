"""python -X utf8 scan-pack.py <folder of scan-bake.py's raw files> <checkout>      (needs numpy and Pillow)
Makes what the website loads for POINT CLOUD NINE out of what Blender made: assets/play/20270203/scanner/* (names carry the first 16 signs of their SHA-256)
and play/20270203/scan-hall.js, the list of it that the rules, the scene and the tests read. Nothing in an older dated folder is touched: those are online and fixed.

depth.bin.gz    the hall: rows from the top, one 12-bit number a point, 4095 * ln(metres / near) / ln(far / near), kept as the difference from what the three neighbours let one
                expect (the median predictor of lossless JPEG), low bytes first, then the high halves, two of them in a byte; gzipped.
things.bin.gz   27 pictures of SIDE x SIDE bytes (nine things, each from three heights): 0 is beside it, else how far the point lies before or behind the thing's middle, 128 + 127 * metres / 0.8;
                then the robot's points, seven bytes each: place (x, y, z; 127 is half a metre of a robot one metre long), the way it looks, how light it is.
things.webp     the same 27 in the hall's light, nine beside each other, three rows."""
import sys, os, io, json, gzip, hashlib, re
import numpy as np
from PIL import Image
RAW, SITE = sys.argv[1:3]; FOLDER = 'assets/play/20270203/scanner'; OUT = os.path.join(SITE, FOLDER); os.makedirs(OUT, exist_ok=True)
NEAR, FAR = 1.0, 24.0; CELL = .25; SIDE = 96; PIC = 160; MASK = 24; GRID = .25; DEEP = .8      # metres; degrees; points; metres
info = json.load(open(os.path.join(RAW, 'hall.json'))); deep, yaw, pitch, eye = info['deep'], info['yaw'], info['pitch'], info['eye']; made = []


def write(name, ext, data):
    f = '%s.%s.%s' % (name, hashlib.sha256(data).hexdigest()[:16], ext); [os.remove(os.path.join(OUT, g)) for g in os.listdir(OUT) if g.startswith(name + '.') and g.endswith(ext) and g != f]
    open(os.path.join(OUT, f), 'wb').write(data); made.append((f, len(data))); return FOLDER + '/' + f
def webp(im, q, **k): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
def raw(name): return os.path.join(RAW, name)


# ---- the hall's depth ----
hall = np.load(raw('hall.npy')); H, W = hall.shape; v = np.clip(np.round(4095 * np.log(np.where(hall > 0, hall, FAR) / NEAR) / np.log(FAR / NEAR)), 0, 4095).astype(np.int32); p = np.pad(v, ((1, 0), (1, 0))); a, b, c = p[1:, :-1], p[:-1, 1:], p[:-1, :-1]
guess = np.where(c >= np.maximum(a, b), np.minimum(a, b), np.where(c <= np.minimum(a, b), np.maximum(a, b), a + b - c)); d = ((v - guess) & 4095).ravel(); high = (d >> 8).astype(np.uint8); depth = (d & 255).astype(np.uint8).tobytes() + (high[::2] | high[1::2] << 4).astype(np.uint8).tobytes()

# ---- where something can stand: the floor that is seen from the eye with nothing over it up to 1.1 m, half a metre round each place; and the air for the aircraft ----
far = np.where(hall > 0, hall, FAR)
def seen(x, y, z, near=.10):      # is this place met by nothing before it? (the game's world: the eye at 0, 2.25, 0, the hall towards -z)
    y = y - eye[2]; t = np.sqrt(x * x + y * y + z * z); i = ((np.degrees(np.arctan2(x, -z)) - yaw[0]) * deep).astype(int); j = ((pitch[1] - np.degrees(np.arcsin(y / t))) * deep).astype(int); ok = (i >= 0) & (i < W) & (j >= 0) & (j < H); return ok & (far[np.clip(j, 0, H - 1), np.clip(i, 0, W - 1)] > t - near)
X0, Z0, GW, GH = -8.5, -20.5, 68, 76; zz, xx = np.mgrid[0:GH, 0:GW]; gx, gz = X0 + (xx + .5) * GRID, Z0 + (zz + .5) * GRID
def free(low, tall, round_):
    ok = np.ones(gx.shape, bool); ring = [(0, 0)] + [(r * np.cos(t), r * np.sin(t)) for r in (round_, round_ * .5) for t in np.arange(12) * np.pi / 6]
    for q in ring:
        for y in np.arange(low, tall + .01, .22): ok &= seen(gx + q[0], np.full(gx.shape, y), gz + q[1])
    return ok & (np.hypot(gx, gz) > 2.0)
floor, air = free(.03, 1.15, .5), free(2.95, 3.65, .75); pack = lambda g: np.packbits(g.ravel(), bitorder='little').tobytes().hex()
print('floor: %d places of %d, air: %d' % (floor.sum(), floor.size, air.sum())); Image.fromarray(np.uint8(np.stack([floor * 200, air * 200, (~floor) * 60], 2))[::-1].repeat(6, 0).repeat(6, 1)).save(raw('floor.png'))

# ---- the nine things and the robot ----
things = json.load(open(raw('things.json'))); blocks = []; sheet = Image.new('RGBA', (PIC * len(things), PIC * 3)); rows = []
for n, t in enumerate(things):
    views = []
    for k in range(3):
        z = np.load(raw('%s-%d.npy' % (t['id'], k))); on = np.isfinite(z); assert z.shape == (SIDE, SIDE); assert np.nanmax(np.abs(z)) < DEEP, t['id']; blocks.append(np.where(on, np.clip(np.round(128 + 127 * np.nan_to_num(z) / DEEP), 1, 255), 0).astype(np.uint8).tobytes()); sheet.paste(Image.open(raw('%s-%d.png' % (t['id'], k))).convert('RGBA').resize((PIC, PIC), Image.LANCZOS), (PIC * n, PIC * k))
        s = SIDE // MASK; m = on.reshape(MASK, s, MASK, s).mean((1, 3)) > .4; ys, xs = np.nonzero(on); views.append(dict(box=[round(float(q), 3) for q in (xs.min() / SIDE, 1 - (ys.max() + 1) / SIDE, (xs.max() + 1) / SIDE, 1 - ys.min() / SIDE)], bits=pack(m[::-1])))
        if min(xs.min(), ys.min(), SIDE - 1 - xs.max(), SIDE - 1 - ys.max()) < 1: print('NOTE: %s-%d touches the rim of its picture' % (t['id'], k))
    rows.append((t, views))
bot = np.load(raw('robot.npy')); spin = lambda q, w: np.concatenate([q[:, :1] * np.cos(w) - q[:, 1:2] * np.sin(w), q[:, :1] * np.sin(w) + q[:, 1:2] * np.cos(w), q[:, 2:3]], 1)
w = min(np.radians(np.arange(0, 180, .5)), key=lambda w: np.ptp(spin(bot, w)[:, 0]) * 3 + np.ptp(spin(bot, w)[:, 1])); q = spin(bot, w); tip = lambda q: np.ptp(q[q[:, 1] > np.quantile(q[:, 1], .985), 0]); w += np.pi if tip(q) > tip(spin(q, np.pi)) else 0      # (its narrow end, the gripper, goes ahead)
bot[:, :3], bot[:, 3:6] = spin(bot, w), spin(bot[:, 3:6], w); at = bot[:, :3]; at = at - (at.min(0) + at.max(0)) / 2; at[:, 2] -= at[:, 2].min(); long = np.ptp(at[:, :2], 0).max(); at = at / long; size = np.ptp(at, 0)
turned = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)      # (Blender's z up becomes y up)
order = np.random.default_rng(3).permutation(len(bot)); points = np.concatenate([np.clip(np.round(turned(at) * 254), -127, 127), np.round(turned(bot[:, 3:6]) * 127), np.round(bot[:, 6:7] * 255) - 128], 1).astype(np.int8)[order]; blocks.append(points.tobytes())

files = dict(hall=write('hall', 'webp', webp(Image.open(raw('hall.png')).convert('RGB'), 80)), depth=write('depth', 'bin.gz', gzip.compress(depth, 9, mtime=0)), round=write('round', 'webp', webp(Image.open(raw('round.png')).convert('RGB'), 70)),
             things=write('things', 'webp', webp(sheet, 84, alpha_quality=90)), shapes=write('things', 'bin.gz', gzip.compress(b''.join(blocks), 9, mtime=0)), cards='assets/play/20270119/scanner/cards.fc7d926b7197f632.webp')
js = lambda q: re.sub(r'"([a-zA-Z]+)": ', r'\1: ', json.dumps(q)).replace('"', "'")
open(os.path.join(SITE, 'play/20270203/scan-hall.js'), 'w', encoding='utf8', newline='\n').write('''// Made by tools/studio-play-20270119/scan-pack.py from the hall's Blender model (layout version %d, without the stands that are gone). Do not edit: make it again.
// Angles in degrees as the eye in the scanner's booth sees them: yaw 0 looks down the hall to the doors, + to the right; pitch 0 is level, + up.
// The game's points are calculated from that model. The project's scanner has not measured this hall.
export const HALL = Object.freeze(%s);
export const CELL = %s; // degrees: the net in which light is counted
// Where something can stand and be seen whole: squares of `cell` metres, rows from the far end, eight to a byte, lowest bit first; and the same for the aircraft, that hangs.
export const FLOOR = Object.freeze(%s);
// tall, wide: metres, larger than life; side: metres that a picture of it is wide and high. views: seen from 5, 8 and 15 metres away; box: what of the picture it fills (from the lower left);
// bits: its outline in %d x %d squares, row by row from the lower left.
export const THINGS = Object.freeze([
%s
]);
export const ROBOT = Object.freeze(%s); // points; the size of it when it is one metre long: x, y (up), z
''' % (info['layout'], js(dict(eye=eye, yaw=yaw, pitch=pitch, deep=deep, size=[W, H], near=NEAR, far=FAR, home=[[round(q, 2) for q in b] for b in info['home']], files=files)), CELL, js(dict(cell=GRID, x=X0, z=Z0, size=[GW, GH], floor=pack(floor), air=pack(air))), MASK, MASK, ',\n'.join('  ' + js(dict(id=t['id'], name=t['name'], tall=t['tall'], wide=t['wide'], side=t['side'], views=v)) for t, v in rows), js(dict(count=len(bot), size=[round(float(q), 3) for q in (size[0], size[2], size[1])]))))
print({f: n for f, n in made}, 'in all', sum(n for _, n in made))

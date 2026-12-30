# Joins the film of `arcade-film.cjs sound` and what the page itself sounded during it, and measures it.   python -X utf8 film.py <film.mp4 as the film tool wrote it> <out.mp4>   (FFMPEG)
# One factor for the whole film brings it to -18 LUFS. A limiter at -1.5 dB catches the few knocks that would then be too high (it says where); nothing else is done to the sound.
import json, os, re, subprocess, sys
import numpy as np
film, out = sys.argv[1], sys.argv[2]; FF = os.environ['FFMPEG']; RATE = 48000
x = np.fromfile(film + '.f32', '<f4').reshape(-1, 2); info = json.load(open(film + '.json', encoding='utf8'))
assert len(x) == info['frames'] * 800 and np.isfinite(x).all()
def loud(gain, first=''):
    said = subprocess.run([FF, '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af', first + 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], input=(x * gain).astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', said)[-1])
raw, peak = loud(1); gain = 10 ** ((-18 - raw) / 20)
print(f'as the page gave it {raw} LUFS, peak {peak}; factor {20 * np.log10(gain):+.1f} dB')
over = np.flatnonzero(np.abs(x).max(1) * gain > 10 ** (-1.5 / 20)); print(f'the limiter acts on {len(np.unique(over // 480))} hundredths of a second, between {over[0] / RATE:.2f} and {over[-1] / RATE:.2f} s' if len(over) else 'the limiter has nothing to do')
LIMIT = 'alimiter=limit=0.841:attack=2:release=60:level=false:latency=true'
# loudness by part of the film, and the sharpest corners (second difference) near every change against the whole
db = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
marks = [(round(float(line.split(' s  ')[0]) * 60), line.split(' s  ')[1]) for line in info['seen']]
for (a, what), (b, _) in zip(marks, marks[1:] + [(info['frames'], '')]):
    if b > a: print(f'{a / 60:6.2f} s  {what:28s} {db(x[a * 800:b * 800] * gain):6.1f} dB')
L = np.array(info['levels']); hall = L[:, 0] > 0.01; game = L[:, 3] > 0.01
print('pictures with the hall alone, the game\'s music alone, both, neither:', int((hall & ~game).sum()), int((game & ~hall).sum()), int((hall & game).sum()), int((~hall & ~game).sum()))
for name, on in (('hall', hall), ('game', game)):
    edges = np.flatnonzero(np.diff(on.astype(int))); print(name, 'music changes at', [round(float(e + 1) / 60, 2) for e in edges], 's')
corner = np.abs(np.diff(x[:, 0], 2)); joints = sorted({r for one in info['told'] for r in one[:2]} | {int(e) + 1 for on in (hall, game) for e in np.flatnonzero(np.diff(on.astype(int)))})
for j in joints:
    near = corner[max(0, j * 800 - 200):j * 800 + 200]; far = corner[max(0, j * 800 - RATE // 2):j * 800 + RATE // 2]
    if len(near): print(f'joint at {j / 60:.2f} s: sharpest corner {near.max() * gain:.4f}, within half a second {far.max() * gain:.4f}')
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', film, '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map', '0:v', '-map', '1:a', '-af', LIMIT, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], input=(x * gain).astype('<f4').tobytes(), check=True)
print('film', loud(gain, LIMIT + ','))

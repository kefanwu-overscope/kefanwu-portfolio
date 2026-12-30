# The recorded hits of POOL SNIPER, from single takes to one small file and a list of places (pool-sound.js plays them; pool.md, "The hits", says where they come from).
#   python -X utf8 pool-sound-pack.py <folder with the takes: 48 kHz, mono, 24 bit> <folder for pool-hits.mp3 and pool-hits.json> <ffmpeg>
# What is done to a take, in this order: cut before a second contact; laid on the weight of its kind (an octave filter without ringing, at most 9 dB up or down, since every
# source had another microphone and another distance); its own room faded out (one room for all is laid under them in the game); the same energy for all takes of a kind; the first wave upwards.
import json, os, subprocess, sys
import numpy as np
SOURCE, OUT, FFMPEG = sys.argv[1:4]; RATE = 48000
BANDS = [180, 355, 710, 1420, 2840, 5680, 11000]  # Hz, the middle of each octave
# how loud each octave of a ball's click is against the loudest (dB): medians of the recorded ones, soft, medium and hard. The cue's: the two live takes of one source
BALL = {'soft': [-24, -22, -10, -0.5, 0, -25, -40], 'medium': [-24, -22, -15, -3, 0, -18, -34], 'hard': [-25, -21, -18, -6, 0, -11, -26]}
CUE = {'soft': [-5, -1, 0, -6, -14, -20, -34], 'firm': [-6, -3, 0, -2, -5, -10, -20]}
POCKET = {'both': [-5, -7, -7, -1.5, 0, -8, -18]}  # (leather and resin; the source stood close and is brighter than the balls of the others)
# file, kind, which weight, how fast the balls met (m/s; ours, from its level in its own source and the one series there is), cut at (ms), the source's number
TAKES = [
    ('ball-hard-4', 'ball', 'hard', 5.0, 0, 245397), ('ball-hard-5', 'ball', 'hard', 6.0, 0, 245397), ('ball-hard-1', 'ball', 'hard', 5.0, 0, 763603), ('ball-hard-2', 'ball', 'hard', 5.5, 0, 763603), ('ball-hard-6', 'ball', 'hard', 4.0, 0, 675330),
    ('ball-medium-5', 'ball', 'medium', 1.8, 0, 245397), ('ball-medium-3', 'ball', 'medium', 2.0, 6.8, 886454), ('ball-medium-4', 'ball', 'medium', 1.7, 0, 886454), ('ball-medium-6', 'ball', 'medium', 1.6, 6.6, 443067),
    ('ball-soft-1', 'ball', 'soft', 0.6, 0, 675330), ('ball-soft-2', 'ball', 'soft', 0.6, 0, 675330), ('ball-soft-3', 'ball', 'soft', 0.5, 0, 886454), ('ball-soft-4', 'ball', 'soft', 0.4, 17, 886454),
    ('cue-hard-1', 'tip', 'firm', 4.5, 0, 886454), ('cue-hard-2', 'tip', 'firm', 5.0, 0, 886454), ('cue-medium-1', 'tip', 'firm', 2.6, 0, 886454), ('cue-hard-3', 'tip', 'firm', 3.4, 0, 675330), ('cue-hard-5', 'tip', 'firm', 3.0, 0, 675330), ('cue-soft-1', 'tip', 'soft', 0.9, 0, 763603),
    ('pocket-hard-1', 'pocket', 'both', 3.0, 0, 851090), ('pocket-hard-2', 'pocket', 'both', 3.4, 0, 851090), ('pocket-hard-3', 'pocket', 'both', 2.6, 0, 851090), ('pocket-medium-1', 'pocket', 'both', 1.4, 0, 851090), ('pocket-hard-4', 'pocket', 'both', 2.0, 0, 851090),
]
# how long each kind keeps its own sound (ms), by how much it then falls (dB in a ms), and its length (ms)
SHAPE = {'ball': (4, 1.0, 46), 'tip': (40, 0.28, 165), 'pocket': (190, 0.11, 470)}

def read(name):
    with open(os.path.join(SOURCE, name + '.wav'), 'rb') as f: raw = f.read()
    at = raw.index(b'data') + 8; b = np.frombuffer(raw[at:at + (len(raw) - at) // 3 * 3], np.uint8).reshape(-1, 3).astype(np.int32); v = b[:, 0] | b[:, 1] << 8 | b[:, 2] << 16; v[v >= 1 << 23] -= 1 << 24; return v / 2 ** 23
ms = lambda t: int(round(t * RATE / 1000))
def bands(x, n=32768):
    s = np.abs(np.fft.rfft(x, n)) ** 2; f = np.fft.rfftfreq(n, 1 / RATE); return np.array([10 * np.log10(s[(f >= m / 2 ** 0.5) & (f < m * 2 ** 0.5)].sum() + 1e-15) for m in BANDS])
def weigh(x, wanted, most=9, n=16384):
    gain = np.zeros(len(BANDS))
    for _ in range(4):  # (the bands leak into one another: a few rounds)
        have = bands(shaped(x, gain, n)); off = np.array(wanted, float) - have; off -= np.average(off, weights=10 ** (np.array(wanted) / 20)); gain = np.clip(gain + 0.8 * off, -most, most)
    return shaped(x, gain, n)
def shaped(x, gain, n):  # a filter of least phase: nothing comes before the hit
    f = np.fft.rfftfreq(n, 1 / RATE); db = np.interp(np.log2(np.maximum(f, 20)), np.log2(BANDS), gain); c = np.fft.irfft(db * np.log(10) / 20, n); c[1:n // 2] *= 2; c[n // 2 + 1:] = 0
    h = np.fft.irfft(np.exp(np.fft.rfft(c)), n)[:n // 4]; return np.convolve(x, h)[:len(x)]

row, places, at = [np.zeros(ms(120))], [], 120.0
for name, kind, weight, speed, cut, source in TAKES:
    x = read(name); keep, fall, most = SHAPE[kind]; first = int(np.argmax(np.abs(x) > 0.1 * np.abs(x[:ms(20)]).max())); x = x[max(0, first - ms(0.5)):]; x = np.concatenate([np.zeros(ms(1)), x])[:ms(most) + ms(1.5)]
    x = np.concatenate([x, np.zeros(max(0, ms(most) + ms(1.5) - len(x)))]); t = np.arange(len(x)) / RATE * 1000 - 1.5
    if cut: x = x * np.clip((cut - t) / 1.2, 0, 1)
    x = weigh(x, {'ball': BALL, 'tip': CUE, 'pocket': POCKET}[kind][weight])
    x = x * 10 ** (-np.maximum(0, t - keep) * fall / 20) * np.clip((most - t) / (most * 0.12), 0, 1) * np.clip((t + 1.2) / 0.6, 0, 1)
    if kind != 'pocket':
        top = np.argmax(np.abs(x[:ms(3.5)]) > 0.35 * np.abs(x).max()); x = x if x[top] > 0 else -x
        x = x / np.sqrt((x[:ms(20 if kind == 'ball' else 60)] ** 2).sum())
    else: x = x / np.sqrt((x ** 2).sum()) * 10 ** ((speed - 3) / 1.6 * 2 / 20)
    places.append([kind, x, speed, source, name])
for kind in SHAPE:  # as loud as the file can carry it, the same for all of a kind
    top = max(np.abs(p[1]).max() for p in places if p[0] == kind)
    for p in places:
        if p[0] == kind: p[1] = p[1] / top * 0.89
listed = []
for kind, x, speed, source, name in places:
    listed.append({'kind': kind, 'at': round(at + 1.5, 3), 'long': SHAPE[kind][2], 'speed': speed, 'source': source}); gap = ms(70) + (-len(x)) % 48; row += [x, np.zeros(gap)]; at += (len(x) + gap) / RATE * 1000
    print(f"{name:16} {kind:7} peak {np.abs(x).max():.2f}  " + ' '.join(f'{v - bands(x).max():5.0f}' for v in bands(x)))
row = np.concatenate(row + [np.zeros(ms(60))]); os.makedirs(OUT, exist_ok=True); mp3 = os.path.join(OUT, 'pool-hits.mp3')
subprocess.run([FFMPEG, '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '192k', '-compression_level', '0', mp3], input=row.astype(np.float32).tobytes(), check=True)
note = 'Real hits on pool and billiard tables, cut and cleaned. at and long in ms, speed in m/s, source: freesound.org/s/<number>. All CC0 1.0 but 851090: "SPRTIndor-BILLIARDS_Dropping Ball In Pocket 01" by KVV Audio, CC BY 4.0 (creativecommons.org/licenses/by/4.0), changed: cut, cleaned and faded.'
with open(os.path.join(OUT, 'pool-hits.json'), 'w', encoding='utf8', newline='\n') as f: f.write('{\n  "note": ' + json.dumps(note) + ',\n  "file": "pool-hits.mp3", "rate": 48000,\n  "takes": [\n' + ',\n'.join('    ' + json.dumps(one) for one in listed) + '\n  ]\n}\n')
np.save(os.path.join(os.environ['ROW'], 'row.npy'), row) if os.environ.get('ROW') else None
print(f'{len(listed)} takes, {len(row) / RATE:.2f} s, {os.path.getsize(mp3)} bytes')

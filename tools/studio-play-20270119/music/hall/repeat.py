# Does anything come again? Every bar of the hall beside every other: by its notes, by its strokes and by its sound; and whether four bars can be counted by ear alone.
#   python repeat.py [folder with hall-notes.json and hall-*.wav]
import json, os, sys, wave
import numpy as np
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.environ['HALL_TMP'], 'out'); N = json.load(open(f'{D}/hall-notes.json', encoding='utf8')); bars = N['bars']; bar = 4 * N['beat']; where = [s['name'] for s in N['sections'] for _ in range(s['bars'])]
def load(name):
    b = open(f'{D}/hall-{name}.wav', 'rb').read(); k = b.find(b'data') + 8; return np.frombuffer(b[k:], np.float32).reshape(-1, 2)[960:960 + bars * bar]
key = lambda list_: [tuple(sorted((round(x[0] % 4, 2),) + tuple(x[1:]) for x in list_ if int(x[0] // 4) == b)) for b in range(bars)]
print('by the notes (bars that are note for note alike, of those in which the part plays)')
rows = {p['name']: key(p['notes']) for p in N['parts']}; rows.update({d['name']: key([[n[0], round(n[1], 2)] for n in d['notes']]) for d in N['drums']})
for name, r in rows.items():
    full = [b for b in range(bars) if r[b]]; groups = {}; [groups.setdefault(r[b], []).append(b + 1) for b in full]; twins = [g for g in groups.values() if len(g) > 1]; print(f'   {name:8s} plays in {len(full):2d} bars, {len(groups):2d} different ones; alike: {"; ".join(" = ".join(map(str, g)) for g in twins) or "none"}')
whole = [tuple(r[b] for r in rows.values()) for b in range(bars)]; print(f'   all parts together: {len(set(whole))} different bars of {bars}')
F = 2 ** np.arange(np.log2(45), np.log2(14000), 1 / 3)
def picture(x): # thirds of an octave, 32 windows to a bar, within 55 dB of the loudest
    m = x.mean(1); n = 4096; hop = bar / 32; f = np.fft.rfftfreq(n, 1 / 48000); M = np.array([(f >= a) & (f < a * 2 ** (1 / 3) + 6) for a in F], float); w = np.hanning(n); m = np.concatenate([m[-n // 2:], m, m[:n]]); P = np.array([M @ np.abs(np.fft.rfft(m[int(k * hop):int(k * hop) + n] * w)) ** 2 for k in range(bars * 32)]); L = 10 * np.log10(P + 1e-12).reshape(bars, 32, -1); return np.maximum(L, L.max() - 55)
print('by the sound (mean distance of two bars, dB; under 3 dB the ear takes them for the same)')
for name in ['full', 'base', 'open']:
    B = picture(load(name)); d = np.array([[np.abs(B[a] - B[b]).mean() for a in range(bars)] for b in range(bars)]); silent = B.max((1, 2)) < B.max() - 30; near = [(d[a, b], a + 1, b + 1) for a in range(bars) for b in range(a) if not silent[a] and not silent[b]]; near.sort(); print(f'   {name}: the three nearest pairs ' + ', '.join(f'bars {b} and {a}: {v:.1f}' for v, a, b in near[:3]) + f'; pairs under 3 dB: {sum(v < 3 for v, *_ in near)}; the bar before: middle {np.median([d[b, b - 1] for b in range(1, bars) if where[b] == where[b - 1]]):.1f}')
    far = [np.median([d[b, b - k] for b in range(k, bars) if where[b] == where[b - k] and not silent[b]]) for k in (1, 2, 3, 4, 5, 6)]; print('        distance to the bar 1, 2, 3, 4, 5, 6 before, in the same section: ' + ' '.join(f'{v:.1f}' for v in far))
    e = B.mean(2).ravel(); e = e - np.convolve(np.concatenate([e[-128:], e, e[:128]]), np.ones(257) / 257, 'same')[128:-128]; r = [float((e * np.roll(e, 32 * k)).sum() / (e * e).sum()) for k in range(1, 13)]; print('        how alike the whole is to itself 1 to 12 bars later: ' + ' '.join(f'{v:.2f}' for v in r))

# The second look at the hall's piece, by somebody who trusts none of the other tools here: the shipped files decoded by ffmpeg, the score read by a reader of its own.
#   NODE=<node> FFMPEG=<ffmpeg> python -X utf8 second.py [folder with a recording of the page's steps and calls, *.f32, mono, 48000]        (about a minute)
import json, os, re, subprocess, sys
import numpy as np
np.seterr(all='ignore'); R = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../..'); FILES = ROOT + '/assets/play/20270129/hall-music'; GAMES = ROOT + '/assets/play/20270127/loops'
db = lambda p: 10 * np.log10(np.maximum(p, 1e-14))
def read(file, mono=False):
    b = subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-v', 'error', '-i', file, '-ar', '48000', '-ac', '1' if mono else '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(b, np.float32).astype(np.float64); return np.stack([x, x], 1) if mono else x.reshape(-1, 2)
def weigh(x):  # BS.1770
    n = len(x); s = 1 << int(np.ceil(np.log2(n + 4096))); z = np.exp(-2j * np.pi * np.fft.rfftfreq(s)); h = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + 0.73248077421585 * z * z) * (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + 0.99007225036621 * z * z)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c], s) * h, s)[:n] for c in (0, 1)], 1)
def blocks(k, w): e = np.concatenate([[0], np.cumsum((k ** 2).sum(1))]); at = np.arange(0, len(k) - int(w * R) + 1, R // 10); return db((e[at + int(w * R)] - e[at]) / (w * R)) - 0.691
def lufs(x): l = blocks(weigh(x), 0.4); l = l[l > -70]; p = 10 ** (l / 10); return db(p[l > db(p.mean()) - 10].mean())
def spread(x): l = blocks(weigh(x), 3); l = l[l > -70]; l = l[l > db((10 ** (l / 10)).mean()) - 20]; return np.percentile(l, 95) - np.percentile(l, 10)
def peak(x):  # four times as many samples, in pieces that overlap
    top = 0
    for c in (0, 1):
        for a in range(0, len(x), 60000): s = x[a:a + 65536, c]; F = np.fft.rfft(s, 65536); y = np.fft.irfft(np.concatenate([F, np.zeros(131073 - len(F))]), 262144) * 4; top = max(top, np.abs(y[4000 if a else 0:-4000]).max())
    return 20 * np.log10(top)
def only(x, lo, hi): s = 1 << int(np.ceil(np.log2(len(x) + 4096))); F = np.fft.rfft(x, s, axis=0); f = np.fft.rfftfreq(s, 1 / R); F[(f < lo) | (f >= hi)] = 0; return np.fft.irfft(F, s, axis=0)[:len(x)]

# ---- the score, by a reader of its own
SCORE = json.loads(subprocess.run([os.environ.get('NODE', 'node'), '--input-type=module', '-e', f"const m = (await import({json.dumps('file:///' + (HERE + '/score.mjs').replace(os.sep, '/'))})).default; console.log(JSON.stringify({{ sections: m.sections, beat: m.beat, swing: m.swing, parts: m.parts.map(({{ name, layer, notes, of, down, only }}) => ({{ name, layer, notes, of, down, only }})) }}))"], capture_output=True, check=True, encoding='utf8').stdout)
BEAT = SCORE['beat']; form, at = [], 0
for name, bars in SCORE['sections']: form.append((name, at, bars)); at += bars
BARS = at; NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; called = lambda m: NAMES[m % 12] + str(m // 12 - 1); where = lambda b: next(f'{n} {int(b // 4) - f + 1}.{b % 4 + 1:.2f}' for n, f, k in form if f * 4 <= b < (f + k) * 4)
def line(text, first, part, bars):
    out, long = [], 1.0; rows = [r.strip() for r in text.split('|')]; assert len(rows) <= bars, part
    for i, row in enumerate(rows):
        t = 0.0
        for w in re.findall(r'\[[^\]]*\][^\s]*|\S+', row):
            m = re.fullmatch(r"(\[[^\]]*\]|[A-G][#b]?\d|r)(?::(\d*\.?\d+))?[^\s\d]*", w); assert m, (part, w); long = float(m[2]) if m[2] else long
            if m[1] != 'r': out += [(4 * (first + i) + t, long, {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[p[0]] + (p[1] == '#') - (p[1] == 'b') + 12 * (int(p[-1]) + 1)) for p in m[1].strip('[]').split()]
            t += long
        assert abs(t - 4) < 1e-6, f'{part}, bar {i + 1}: {t} beats'
    return out
PARTS = {p['name']: sorted(sum((line(p['notes'][n], f, p['name'], k) for n, f, k in form if p['notes'].get(n)), [])) for p in SCORE['parts'] if not p.get('of')}
for p in SCORE['parts']:
    if p.get('of'): PARTS[p['name']] = [(a, d, m - p['down']) for a, d, m in PARTS[p['of']] if any(f * 4 <= a < (f + k) * 4 for n, f, k in form if n in p['only'])]
rubs = sorted({(where(max(a, b)), called(min(m, n)), called(max(m, n)), round(min(a + d, b + e) - max(a, b), 2), x, y) for i, x in enumerate(PARTS) for y in list(PARTS)[i:] for a, d, m in PARTS[x] for b, e, n in PARTS[y] if abs(m - n) % 12 == 1 and (max(m, n) - min(m, n)) % 12 == 1 and min(a + d, b + e) - max(a, b) >= 0.5 - 1e-9})
print(f'{BARS} bars, every one of four beats; semitones, also octaves apart, that stand together for half a beat or more: {len(rubs)}', rubs)

# ---- the files
lists = {s: json.load(open(f'{FILES}/{s}.json', encoding='utf8')) for s in ('hall', 'hall-small')}; N, S = lists['hall']['length'], lists['hall']['start']; whole = {}
for s, l in lists.items():
    for n, one in l['layers'].items():
        b = open(f"{FILES}/{one['file']}", 'rb').read(); f = one['frame']; assert len(b) == one['bytes'] and len(b) % f == 0 and all(b[i] == 0xff and b[i + 1] & 0xe0 == 0xe0 and b[i + 4] == 0 for i in range(0, len(b), f)), n; whole[s, n] = read(f"{FILES}/{one['file']}", one['channels'] == 1)
    B, O = (whole[s, n][S:S + N] for n in ('base', 'open')); F = B + O; print(f'{s}: both {lufs(F):.1f} LUFS, range {spread(F):.1f}, true peak {peak(F):.1f} dB; base alone {lufs(B):.1f}, range {spread(B):.1f}, true peak {peak(B):.1f}')
    for n in ('base', 'open'):  # the seam as the player makes it: ten milliseconds of what lies behind the end, crossed with the beginning
        x = whole[s, n]; w = np.arange(480)[:, None] / 480; y = np.concatenate([x[S + N - R:S + N], x[S + N:S + N + 480] * (1 - w) + x[S:S + 480] * w, x[S + 480:S + R]]); j = np.abs(np.diff(y, 2, axis=0)).max(1); print(f'   seam of {n}: sharpest corner in it {j[R - 48:R + 528].max():.4f}, within a second {j.max():.4f}')
B, O = (whole['hall', n][S:S + N] for n in ('base', 'open')); F = B + O; EDGES = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 12000]
def bands(x): X = sum(np.abs(np.fft.rfft(x[a:a + 16384, c] * np.hanning(16384))) ** 2 for a in range(0, len(x) - 16384, 16384) for c in (0, 1)); f = np.fft.rfftfreq(16384, 1 / R); X = db(X / ((len(x) // 16384) * (np.hanning(16384) ** 2).sum() * 8192)); return [round(float(db((10 ** (X[(f >= a) & (f < b)] / 10)).sum()) - lufs(x)), 1) for a, b in zip(EDGES, EDGES[1:])]
print('octaves from', EDGES[:-1], 'Hz against the own loudness:'); print('   hall', bands(F)); print('   near a machine', bands(B))
for g in ('drive', 'steering', 'pool'): l = json.load(open(f'{GAMES}/{g}.json')); print('  ', g, bands(sum(read(f'{GAMES}/{g}-{n}.mp3')[l['start']:l['start'] + l['length']] for n in ('base', 'drive'))))
low = only(F, 20, 200); m = low.mean(1)[:N // 2400 * 2400].reshape(-1, 2400); q = (low ** 2).mean(1)[:N // 2400 * 2400].reshape(-1, 2400).mean(1); lost = db((m ** 2).mean(1)) - db(q); print(f'one loudspeaker, under 200 Hz: worst 50 ms {lost[db(q) > db(q.mean()) - 15].min():.1f} dB; without all that is under 200 Hz {lufs(only(F, 200, 12000)) - lufs(F):.1f} dB softer (near a machine {lufs(only(B, 200, 12000)) - lufs(B):.1f})')

# ---- the tune as it sounds: every tone against its pitch, and who comes back
when = lambda b: b * BEAT + (SCORE['swing'] * BEAT / 4 if abs(b * 4 - round(b * 4)) < 1e-6 and round(b * 4) % 2 else 0); off = []; x = O.mean(1)
for a, d, m in PARTS['tune']:
    i, n = int(when(a) + d * BEAT * 0.3), int(min(d * BEAT * 0.55, 24000))
    if n < 7000: continue
    A, f0, got = np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n), 1 << 19)), 440 * 2 ** ((m - 69) / 12), []
    for h in (1, 2, 3): lo, hi = (int(f0 * h * 2 ** (c / 1200) * (1 << 19) / R) for c in (-70, 70)); k = lo + int(A[lo:hi].argmax()); got.append((1200 * np.log2(k * R / (1 << 19) / (f0 * h)), A[k]))
    off.append(np.average([g[0] for g in got], weights=[g[1] for g in got]))
print(f'the tune, {len(off)} tones: middle {np.median(off):+.1f} cents, nine of ten within {np.percentile(np.abs(off), 90):.0f}')
tones = [m for _, _, m in PARTS['tune']]; sings = np.zeros(BARS * 4, bool)
for a, d, _ in PARTS['tune']: sings[int(a):int(np.ceil(a + d))] = True
start = [tones[i:i + 4] for i in range(len(tones))].count(tones[:4]); runs = lambda v: max(len(r) for r in ''.join('x' if q == v else '.' for q in sings).split('.')) * BEAT / R
print(f'it sings in {100 * sings.mean():.0f} percent of the beats, at most {runs(True):.0f} s without a rest, and is away for up to {runs(False):.0f} s; its first four tones come {start} times a round, {600 * R / N * start:.0f} times in ten minutes')
step = BEAT // 4; f = np.fft.rfftfreq(4096, 1 / R); e = 21.4 * np.log10(1 + 0.00437 * f); y = np.concatenate([F, F[:4096]]).mean(1); P = np.stack([np.abs(np.fft.rfft(y[i * step:i * step + 4096] * np.hanning(4096))) ** 2 for i in range(BARS * 16)]); E = np.maximum(db(np.stack([P[:, (e >= u) & (e < u + 0.8)].sum(1) for u in np.arange(2, 32, 0.8)], 1) / 4096), -75).reshape(BARS, -1); D = np.sqrt(((E[:, None] - E[None]) ** 2).mean(2)); i, k = np.unravel_index((D + 99 * np.eye(BARS)).argmin(), D.shape); print(f'the two bars most alike: {i + 1} and {k + 1}, {D[i, k]:.1f} dB apart; two bars at random {np.median(D[np.triu_indices(BARS, 1)]):.1f}')

# ---- steps and calls of the page over it
if len(sys.argv) > 1:
    f = np.fft.rfftfreq(2400, 1 / R); e = 21.4 * np.log10(1 + 0.00437 * f); h = np.hanning(2400) / np.sqrt((np.hanning(2400) ** 2).sum() * 1200); ear = lambda x, hop: (lambda S: np.stack([S[:, (e >= u) & (e < u + 1)].sum(1) for u in np.arange(2, 30)], 1))(np.stack([np.abs(np.fft.rfft(x[i:i + 2400] * h)) ** 2 for i in range(0, len(x) - 2400, hop)])); page = lambda n: np.fromfile(f'{sys.argv[1]}/{n}.f32', np.float32).astype(np.float64)
    slow = lambda x: db((x[:len(x) // 2400 * 2400].reshape(-1, 2400) ** 2).mean(1)); a, b = slow(page('music')), slow(np.tile(F.mean(1), 2)); a = a[60:-20]; d = [np.std(a - b[k:k + len(a)]) for k in range(N // 2400)]; k = int(np.argmin(d)); up = np.median(a - b[k:k + len(a)])  # where in the piece the recording stands, and how much softer it is
    M = np.maximum(ear(F.mean(1) * 10 ** (up / 20), 2400), 1e-7); print(f'as it leaves the page (recorded from {k * 0.05:.0f} s on, its course {min(d):.1f} dB from the file) the piece has {lufs(F) + up:.1f} LUFS')
    for n in ('walk', 'run', 'call-tick', 'call-bell', 'call-good', 'call-clunk'):
        z = page(n); t = np.arange(len(z)) / R; hum = np.stack([g(2 * np.pi * w * t) for w in (100, 200, 301) for g in (np.sin, np.cos)], 1); z = z - hum @ np.linalg.lstsq(hum, z, rcond=None)[0]  # (without music the lamps hum)
        Z = ear(z, 600); q = Z.sum(1); at = [i for i in range(3, len(q) - 3) if q[i] == q[i - 3:i + 4].max() and q[i] > q.max() * 0.1] if n in ('walk', 'run') else [int(q.argmax())]; r = (db(Z[at].mean(0)[None]) - db(M)).max(1); print(f'   {n}: {lufs(np.stack([z, z], 1)):.1f} LUFS' + (f', {60 * (len(at) - 1) * len(q) / (at[-1] - at[0]) * R / len(z):.0f} a minute' if len(at) > 1 else '') + f'; in its best band over the piece by {np.median(r):.0f} dB, {np.percentile(r, 10):.0f} at the loudest tenth of the piece')

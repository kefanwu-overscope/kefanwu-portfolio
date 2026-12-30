# The second look at a piece: what makes home-made music sound thin, static and cheap, in figures. Written apart from measure.mjs, so that the two can contradict each other.
#   python second.py <key> [what ...]        reads <TMP>/out/<key>-*.wav (render.mjs <key> --stems) and <key>-notes.json
#   what: loud bands parts hits image change still same mask tune time low small top words      (nothing given: all of them)
import sys, os, json, numpy as np
np.seterr(all='ignore'); OUT = os.path.join(os.environ.get('TMP', '.'), 'out'); RATE, ZERO = 48000, 960
def wav(file):
    b = open(file, 'rb').read(); at = 12
    while at < len(b):
        name, size = b[at:at + 4], int.from_bytes(b[at + 4:at + 8], 'little')
        if name == b'fmt ': kind = int.from_bytes(b[at + 8:at + 10], 'little')
        if name == b'data': x = np.frombuffer(b[at + 8:at + 8 + size], np.float32 if kind == 3 else np.int16); return (x if kind == 3 else x / 32768).reshape(-1, 2).astype(np.float64)
        at += 8 + size
db = lambda p: 10 * np.log10(np.maximum(p, 1e-14))
def weigh(x):  # the K curve, by its own answer in the frequency domain (BS.1770's two stages at 48 kHz)
    n = len(x); size = 1 << int(np.ceil(np.log2(n + 4096))); z = np.exp(-1j * 2 * np.pi * np.fft.rfftfreq(size)); a = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + 0.73248077421585 * z * z); h = (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + 0.99007225036621 * z * z)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c], size) * a * h, size)[:n] for c in range(2)], 1)
def lufs(k, gate=True):  # k: weighted
    w, h = int(0.4 * RATE), int(0.1 * RATE); e = np.concatenate([[0], np.cumsum((k ** 2).sum(1))]); at = np.arange(0, len(k) - w, h); p = (e[at + w] - e[at]) / w
    if not gate: return -0.691 + db(p)
    p = p[p > 10 ** -6.931]; q = p[-0.691 + db(p) > -0.691 + db(p.mean()) - 10] if len(p) else p; return float(-0.691 + db(q.mean())) if len(q) else -99.
def frames(x, size, hop): n = max(0, 1 + (len(x) - size) // hop); return np.lib.stride_tricks.as_strided(x, (n, size), (x.strides[0] * hop, x.strides[0]))
def erb(size, many=40, lo=40, hi=16000):  # bands as wide as the ear's, as a matrix over the lines of a spectrum
    e = lambda f: 21.4 * np.log10(1 + 0.00437 * f); inv = lambda u: (10 ** (u / 21.4) - 1) / 0.00437; edge = inv(np.linspace(e(lo), e(hi), many + 2)); f = np.fft.rfftfreq(size, 1 / RATE); M = np.zeros((many, len(f)))
    for k in range(many): a, b, c = edge[k:k + 3]; M[k] = np.clip(np.minimum((f - a) / (b - a), (c - f) / (c - b)), 0, None)
    return M, edge[1:-1]
def power(x, size=4096, hop=1024, M=None): F = np.abs(np.fft.rfft(frames(x, size, hop) * np.hanning(size), axis=1)) ** 2 / size; return F if M is None else F @ M.T
name = lambda m: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][int(round(m)) % 12] + str(int(round(m)) // 12 - 1)
class Piece:
    def __init__(s, key, beat=None):
        s.key = key; s.told = json.load(open(f'{OUT}/{key}-notes.json', encoding='utf8')); s.full, s.base = wav(f'{OUT}/{key}-full.wav'), wav(f'{OUT}/{key}-base.wav'); s.beat = beat or s.told.get('beat') or {'drive': 18000, 'steering': 16940, 'pool': 31160}[key]; s.bar = s.told.get('bar', 4); s.bars = s.told['bars']; s.round = s.bars * s.bar * s.beat; s.stems = {}
        for f in sorted(os.listdir(OUT)):
            if f.startswith(f'{key}-part-') and f.endswith('.wav'): layer, part = f[len(key) + 6:-4].split('-'); s.stems[part, layer] = f
    def stem(s, part): layer = next(l for p, l in s.stems if p == part); return wav(f'{OUT}/{s.stems[part, layer]}')
    def lap(s, x): a = ZERO + s.told.get('join', s.beat * 4); return np.concatenate([x[s.round + ZERO:s.round + a], x[a:s.round + ZERO]])  # one round as it is heard from the second time on
    def of(s, b): return next(c['name'] for c in reversed(s.told['sections']) if c['bar'] <= b)
BANDS = [(20, 60, 'sub'), (60, 120, 'bass'), (120, 250, 'upper bass'), (250, 500, 'low middle'), (500, 1000, 'middle'), (1000, 2000, 'upper middle'), (2000, 4000, 'presence'), (4000, 8000, 'edge'), (8000, 16000, 'air')]
# The mean of 12,345 records of popular music for each Hz, by the paper's own two fits (Elowsson and Friberg, AES 142, 2017, equations 5 and 6; the lost minus of the first follows from "both meet at bin 100").
# A bow, not a straight line: up to 94 Hz it rises, at 800 Hz it falls 5 dB an octave, at 3.2 kHz 7.6. One record differs from the mean by about 4 dB, more at both ends; much percussion lifts both ends.
def record(f): x = 1 + 60 * np.log2(np.maximum(np.asarray(f, float), 25) / 30); return np.where(x < 100, -0.000907 * x * x + 0.256 * x - 32.942, -0.000183 * x * x + 0.0213 * x - 16.735)
def bands(x):
    size = 16384; F = power(x.mean(1), size, size // 2).mean(0) + 0; f = np.fft.rfftfreq(size, 1 / RATE); have = np.array([F[(f >= a) & (f < b)].sum() for a, b, _ in BANDS]); R = 10 ** (record(f) / 10); want = np.array([R[(f >= a) & (f < b)].sum() for a, b, _ in BANDS]); d = db(have / have.sum()) - db(want / want.sum()); return db(have / have.sum()), d - d[3:7].mean()

def loud(p):
    for what, x in (('full', p.full), ('base', p.base)):
        k = weigh(p.lap(x)); v = [lufs(k[b * p.bar * p.beat:(b + 1) * p.bar * p.beat]) for b in range(p.bars)]; m = lufs(k, False); peak = [db((np.abs(p.lap(x)[b * p.bar * p.beat:(b + 1) * p.bar * p.beat]).max()) ** 2) for b in range(p.bars)]
        print(f'  {what}: {lufs(k):.1f} LUFS; bar by bar', ' '.join(f'{x:.0f}' for x in v)); print(f'        from bar to bar inside a section at most {max(abs(v[b] - v[b - 1]) for b in range(1, p.bars) if p.of(b) == p.of(b - 1)):.1f} dB, usually {np.median([abs(v[b] - v[b - 1]) for b in range(1, p.bars) if p.of(b) == p.of(b - 1)]):.1f}; 0.4 s windows 10th to 95th {np.percentile(m, 95) - np.percentile(m, 10):.1f} dB; peak over loudness {np.median(np.array(peak) - np.array(v)):.1f} dB')
def bandlist(p):
    print('  share of the power, and how far from the mean record (0 = the mean of the middle bands)')
    for what, x in (('full', p.lap(p.full)), ('base', p.lap(p.base))): have, d = bands(x); print(f'   {what}: ' + '  '.join(f'{n} {h:.0f} ({e:+.1f})' for (_, _, n), h, e in zip(BANDS, have, d)))
    for c in p.told['sections']: _, d = bands(p.lap(p.full)[c['bar'] * p.bar * p.beat:(c['bar'] + c['bars']) * p.bar * p.beat]); print(f"   {c['name']:8}" + '  '.join(f'{e:+5.1f}' for e in d))
def parts(p):
    for (part, layer), f in p.stems.items(): x = wav(f'{OUT}/{f}'); k = weigh(x); F = power(x.mean(1), 8192, 8192).mean(0); fr = np.fft.rfftfreq(8192, 1 / RATE); print(f'   {part:8} {layer:5} {lufs(k):6.1f} LUFS  middle of its power {fr[np.searchsorted(np.cumsum(F) / F.sum(), 0.5)]:6.0f} Hz, 95 % under {fr[np.searchsorted(np.cumsum(F) / F.sum(), 0.95)]:6.0f}')
def hits(p):
    for d in p.told['drums']:
        if (d['name'], d['layer']) not in p.stems or len(d['notes']) < 6: continue
        x = p.stem(d['name'])if len([1 for q, _ in p.stems if q == d['name']]) == 1 else wav(f"{OUT}/{p.stems[d['name'], d['layer']]}"); m = x.mean(1); cuts = []
        for beat, v in d['notes']:
            a = int(ZERO + beat * p.beat) - 200; y = m[a:a + 4300]
            if len(y) == 4300: cuts.append(y)
        c = np.array(cuts); top = db(np.abs(c).max(1) ** 2); F = np.fft.rfft(c, 8192, axis=1); near = []
        for i in range(1, len(c)): r = np.fft.irfft(F[i] * np.conj(F[i - 1])); near.append(r.max() / np.sqrt((c[i] ** 2).sum() * (c[i - 1] ** 2).sum()))
        S = db(np.abs(F[:, 8:2700]) ** 2).reshape(len(c), -1, 4).mean(2); colour = np.median(np.abs(np.diff(S - S.mean(1, keepdims=True), axis=0)).mean(1)); print(f"   {d['name']:8} {d['layer']:5} {len(c):4} strokes, strengths used {len(set(round(v, 2) for _, v in d['notes']))}, peaks {np.percentile(top, 5):.0f} to {np.percentile(top, 95):.0f} dB (spread {top.std():.1f}), alike with the one before {np.median(near):.2f}, colour moves {colour:.1f} dB")
def image(p):
    for what, x in (('full', p.lap(p.full)), ('base', p.lap(p.base))):
        out = []
        for a, b, n in BANDS: size = 8192; f = np.fft.rfftfreq(size, 1 / RATE); L, R = (np.fft.rfft(frames(x[:, c].copy(), size, size) * np.hanning(size), axis=1)[:, (f >= a) & (f < b)] for c in (0, 1)); out.append(f'{n} {np.real((L * np.conj(R)).sum()) / np.sqrt((np.abs(L) ** 2).sum() * (np.abs(R) ** 2).sum()):.2f}')
        print(f'   {what}: likeness of the sides ' + '  '.join(out) + f"; left over right {db((x[:, 0] ** 2).sum() / (x[:, 1] ** 2).sum()):+.1f} dB")
def picture(p, x):  # each bar as 16 steps (four to a beat) of 40 ear bands, dB, against its own middle
    M, _ = erb(2048); step = p.beat // 4; y = p.lap(x).mean(1); y = np.concatenate([y, np.zeros(2048)]); F = db(power(y.copy(), 2048, step // 2, M)); n = 8 * p.bar; F = F[:p.bars * n].reshape(p.bars, n, 40); return np.maximum(F, F.max() - 55)
def change(p):
    for what, x in (('full', p.full), ('base', p.base)):
        B = picture(p, x); d = lambda k: [np.abs(B[b] - B[b - k]).mean() for b in range(k, p.bars) if p.of(b) == p.of(b - k)]; print(f'   {what}: how far a bar lies from the one before {np.median(d(1)):.1f} dB (least {min(d(1)):.1f}), from two before {np.median(d(2)):.1f}, from four before {np.median(d(4)):.1f}'); far = [min((np.abs(B[b] - B[a]).mean(), a + 1) for a in range(p.bars) if a != b) for b in range(p.bars)]; print('        bars with a twin nearer than 3 dB:', ' '.join(f'{b + 1}={a}({v:.1f})' for b, (v, a) in enumerate(far) if v < 3) or 'none')
    for q in p.told['parts'] + p.told['drums']:
        by = {}; [by.setdefault(int(n[0] // p.bar), []).append((round(n[0] % p.bar, 3), *[round(v, 2) for v in n[1:]])) for n in q['notes']]; seen, again = set(), 0
        for b in sorted(by): t = str(sorted(by[b])); again += t in seen; seen.add(t)
        if len(by) > 3: print(f"   {q['name']:8} {q['layer']:5} plays in {len(by)} bars, {again} of them note for note an earlier one ({100 * again / len(by):.0f} %)")
def still(p):  # a long tone: how much does its colour move once its own falling away is taken out? the ear hears about 1 dB
    M, fc = erb(4096, 30, 80, 12000)
    for q in p.told['parts']:
        x = wav(f"{OUT}/{p.stems[q['name'], q['layer']]}").mean(1); got = []; last = {}
        starts = sorted({n[0] for n in q['notes']}); 
        for b, n in zip(starts, starts[1:] + [p.bars * p.bar]):
            long = min(n - b, max(m[1] for m in q['notes'] if m[0] == b)); a, e = int(ZERO + b * p.beat + 0.06 * RATE), int(ZERO + (b + long) * p.beat - 0.03 * RATE)
            if e - a < 0.28 * RATE: continue
            F = db(power(x[a:e].copy(), 4096, 960, M)); F = F[:, F.max(0) > F.max() - 30]; t = np.arange(len(F)); A = np.stack([t, np.ones(len(t))], 1); got.append((F - A @ np.linalg.lstsq(A, F, rcond=None)[0]).std(0).mean())
        if got: print(f"   {q['name']:8} {len(got):4} long tones: colour moves {np.median(got):.2f} dB (stillest {min(got):.2f})")
def same(p):  # the same tone struck again: how alike are the two? 1 = a machine
    for q in p.told['parts']:
        x = wav(f"{OUT}/{p.stems[q['name'], q['layer']]}").mean(1); by = {}; [by.setdefault(n[0], []).append(n[2]) for n in q['notes']]; seq = sorted((b, tuple(sorted(m))) for b, m in by.items()); near = []; run = longest = 0
        for (b, m), (c, o) in zip(seq, seq[1:]):
            run = run + 1 if m == o else 0; longest = max(longest, run + 1)
            if m != o: continue
            a, e = int(ZERO + b * p.beat), int(ZERO + c * p.beat); w = min(e - a, 7000); 
            if e + w > len(x): continue
            y, z = x[a:a + w], x[e - 300:e + w + 300]; r = np.fft.irfft(np.fft.rfft(z, 16384) * np.conj(np.fft.rfft(y, 16384)))[:600]; near.append(r.max() / np.sqrt((y ** 2).sum() * (x[e:e + w] ** 2).sum() + 1e-12))
        if near: print(f"   {q['name']:8} {len(near):4} times the same again (longest row {longest}): alike {np.median(near):.2f}")
def mask(p):  # in each ear band and moment: who is loudest, and how much of each part stands within 6 dB of the rest or above
    M, fc = erb(4096, 36, 45, 12000); S = {k: power(wav(f'{OUT}/{f}').mean(1), 4096, 2400, M) for k, f in p.stems.items()}; total = sum(S.values())
    for k, E in S.items():
        rest = total - E; on = E > E.max() * 10 ** -4.5; w = E * on; heard = (E > rest * 10 ** -0.6); share = np.array([(w * heard)[:, (fc >= a) & (fc < b)].sum() / max(1e-12, w[:, (fc >= a) & (fc < b)].sum()) for a, b in ((45, 150), (150, 500), (500, 2000), (2000, 6000), (6000, 12000))]); own = np.array([w[:, (fc >= a) & (fc < b)].sum() for a, b in ((45, 150), (150, 500), (500, 2000), (2000, 6000), (6000, 12000))]); own = own / own.sum(); print(f'   {k[0]:8} {k[1]:5} heard ' + '  '.join(f'{a}: {100 * s:3.0f} %' if o > 0.005 else f'{a}:   -  ' for a, s, o in zip(('45', '150', '500', '2k', '6k'), share, own)) + f'   of all {100 * (w * heard).sum() / w.sum():.0f} %')
def pitch(y, want):  # the tone a held note really has, in cents beside the wanted one: its first partials, each by the peak of a long spectrum
    n = 1 << 17; F = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); f0 = 440 * 2 ** ((want - 69) / 12); got = []
    for h in range(1, 5):
        a, b = int(f0 * h * 2 ** (-0.7 / 12) * n / RATE), int(f0 * h * 2 ** (0.7 / 12) * n / RATE) + 1
        if b >= len(F): break
        k = a + int(F[a:b].argmax()); 
        if k in (a, b - 1): continue
        u, v, w = np.log(F[k - 1:k + 2] + 1e-12); got.append((1200 * np.log2((k + 0.5 * (u - w) / (u - 2 * v + w)) * RATE / n / (f0 * h)), F[k]))
    return sum(c * w for c, w in got) / sum(w for _, w in got) if got else None
def tune(p):
    for q in p.told['parts']:
        x = wav(f"{OUT}/{p.stems[q['name'], q['layer']]}").mean(1); by = {}; [by.setdefault(n[0], []).append(n) for n in q['notes']]; got = []
        for b, l in by.items():
            if l[0][1] * p.beat < 0.3 * RATE: continue
            for one in l: a = int(ZERO + b * p.beat + 0.05 * RATE); c = pitch(x[a:a + int(min(one[1] * p.beat - 0.07 * RATE, 0.9 * RATE))], one[2]); got += [c] if c is not None else []
        if got: print(f"   {q['name']:8} {len(got):4} tones: middle {np.median(got):+5.1f} cents, half of them within {np.percentile(np.abs(np.array(got) - np.median(got)), 50):.1f}, nine in ten within {np.percentile(np.abs(np.array(got) - np.median(got)), 90):.1f}")
def when(x, at, gap=4800):  # the moment a stroke is felt: where its rise passes half way (dB) from what was before to its top
    a = at - 1440; y = x[a:at + min(4800, int(gap * 0.72))]
    if a < 0 or len(y) < 1440 + min(4800, int(gap * 0.72)): return None
    e = np.sqrt(np.convolve(np.diff(y, prepend=y[0]) ** 2, np.ones(96) / 96, 'same')); d = db(e ** 2); top = d[960:].max(); low = np.median(d[:900]);
    if top - low < 9: return None
    i = int(np.argmax(d[900:] > top - 6)) + 900; return (i - 1440) / RATE * 1000
def timing(p):
    kick = None
    for q in p.told['drums'] + p.told['parts']:
        if (q['name'], q['layer']) not in p.stems: continue
        x = wav(f"{OUT}/{p.stems[q['name'], q['layer']]}").mean(1); at = sorted({n[0] for n in q['notes']}); got = [when(x, int(ZERO + b * p.beat), (n - b) * p.beat) for b, n in zip(at, at[1:] + [at[-1] + 1])]; got = np.array([g for g in got if g is not None])
        if len(got) > 4: print(f"   {q['name']:8} {q['layer']:5} {len(got):4} strokes felt {np.median(got):+5.1f} ms from the beat, spread {got.std():.1f}")
def words(p):  # what tune and bass say
    chords = p.told['chords']; at = lambda b: [c for c in chords if c[0] <= b + 1e-6][-1]
    for q in p.told['parts']:
        by = {}; [by.setdefault(n[0], []).append(n) for n in q['notes']]; seq = [max(l, key=lambda n: n[2]) for _, l in sorted(by.items())]; m = np.array([n[2] for n in seq]); b = np.array([n[0] for n in seq])
        if len(m) < 8: continue
        d = np.diff(m); rhythm = {}; [rhythm.setdefault(int(v // p.bar), []).append(round(v % p.bar, 2)) for v in b]; print(f"   {q['name']:8} {len(m):4} tones, from {name(m.min())} to {name(m.max())}; repeated {100 * (d == 0).mean():.0f} %, steps {100 * ((abs(d) > 0) & (abs(d) < 3)).mean():.0f} %, leaps {100 * (abs(d) > 4).mean():.0f} %; {len(set(map(str, rhythm.values())))} rhythms in {len(rhythm)} bars")
def low(p):  # do the kick and the bass agree? the tone the kick settles on, against the roots of the bass; and who is louder below 150 Hz while both sound
    kick = next((d for d in p.told['drums'] if d['name'].startswith('kick') and (d['name'], d['layer']) in p.stems), None); bass = next((q for q in p.told['parts'] if q['name'] in ('bass', 'sub')), None)
    if not kick or not bass: print('   no kick, or no bass'); return
    x = wav(f"{OUT}/{p.stems[kick['name'], kick['layer']]}").mean(1); y = wav(f"{OUT}/{p.stems[bass['name'], bass['layer']]}").mean(1); f = []
    for b, _ in kick['notes'][:12]:
        a = int(ZERO + b * p.beat); z = x[a + 2400:a + 7200]; F = np.abs(np.fft.rfft(z * np.hanning(len(z)), 1 << 17)); f.append(F[80:400].argmax() + 80)
    hz = np.median(f) * RATE / (1 << 17); m = 69 + 12 * np.log2(hz / 440); print(f'   the kick settles on {hz:.1f} Hz = {name(m)} {100 * (m - round(m)):+.0f} cents'); roots = {}
    for n in bass['notes']: roots[n[2]] = roots.get(n[2], 0) + n[1]
    print('   the bass holds', ', '.join(f'{name(k)} ({440 * 2 ** ((k - 69) / 12):.0f} Hz) {v:.0f} beats' for k, v in sorted(roots.items(), key=lambda e: -e[1])[:7])); K, B = (power(z, 4096, 1200)[:, 2:14].sum(1) for z in (x, y)); on = (K > K.max() * 0.03) & (B > B.max() * 0.03); print(f'   under 150 Hz, while both sound ({100 * on.mean():.0f} % of the time): the kick {np.median(db(K[on] / B[on])):+.1f} dB over the bass; the bass alone the other times {np.median(db(B[~on & (B > B.max() * 0.03)] / K[on].mean())):+.1f} dB against the kick')
def small(p):  # what is left on a phone (nothing below 200 Hz, one loudspeaker) and on a laptop (below 120): each part's loss
    def cut(x, f0): n = len(x); f = np.fft.rfftfreq(n, 1 / RATE); return np.fft.irfft(np.fft.rfft(x, axis=0) * (1 / np.sqrt(1 + (f0 / np.maximum(f, 1)) ** 8))[:, None], n, axis=0)
    for what, x in (('full', p.lap(p.full)), ('base', p.lap(p.base))): one = np.repeat(x.mean(1)[:, None], 2, 1); print(f'   {what}: {lufs(weigh(x)):.1f} LUFS; laptop {lufs(weigh(cut(x, 120))):.1f}; phone {lufs(weigh(cut(one, 200))):.1f}; both sides laid together, by bands: ' + '  '.join(f'{n} {db((bandpower(one, a, b)) / bandpower(x, a, b)):+.1f}' for a, b, n in BANDS[3:]))
    phone = []; 
    for (part, layer), f in p.stems.items(): x = wav(f'{OUT}/{f}'); y = cut(np.repeat(x.mean(1)[:, None], 2, 1), 200); phone.append((lufs(weigh(y)), part, lufs(weigh(x))))
    top = max(v for v, _, _ in phone); print('   on the phone, under the loudest part: ' + '  '.join(f'{n} {v - top:.0f} ({v - w:+.0f})' for v, n, w in sorted(phone, reverse=True)))
def bandpower(x, a, b): size = 8192; f = np.fft.rfftfreq(size, 1 / RATE); return sum((np.abs(np.fft.rfft(frames(x[:, c].copy(), size, size) * np.hanning(size), axis=1)[:, (f >= a) & (f < b)]) ** 2).sum() for c in (0, 1))
def top(p):  # who makes what lies above 4 kHz
    M, fc = erb(4096, 36, 45, 16000); S = {k: power(wav(f'{OUT}/{f}').mean(1), 4096, 4096, M)[:, fc > 4000].sum() for k, f in p.stems.items()}; all_ = sum(S.values()); print('   above 4 kHz: ' + '  '.join(f'{k[0]} {100 * v / all_:.0f} %' for k, v in sorted(S.items(), key=lambda e: -e[1])[:9]))
WHAT = dict(loud=loud, bands=bandlist, parts=parts, hits=hits, image=image, change=change, still=still, same=same, mask=mask, tune=tune, time=timing, low=low, small=small, top=top, words=words)
if __name__ == '__main__':
    p = Piece(sys.argv[1]); print(f"== {p.told['name']}: {p.bars} bars, {p.round / RATE:.2f} s")
    for w in sys.argv[2:] or WHAT: print(w); WHAT[w](p)

# What the renders of motor-render.cjs sound like, in numbers and as pictures (nobody hears here).   python -X utf8 motor-look.py <wav> [picture.png] [run.json]
# Without a run: the whole file in one line. With a run that has `names`: one line for each two seconds of moments.json.
import json, sys, wave
import numpy as np

def read(path):
    with wave.open(path) as w: rate, n = w.getframerate(), w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    return rate, x.reshape(-1, n)

def spectra(x, rate, size=4096, hop=1024):
    win = np.hanning(size); k = max(1, 1 + (len(x) - size) // hop); return np.array([np.abs(np.fft.rfft(x[i * hop:i * hop + size] * win)) ** 2 for i in range(k)]) / (win ** 2).sum() / rate * 2, np.fft.rfftfreq(size, 1 / rate)

def weigh(f):  # the K curve of BS.1770, as a gain on power, close enough
    f = np.maximum(f, 1.0); s = 1j * f / 1681.97; vh, vb, q = 10 ** (3.99984 / 20), 10 ** (3.99984 / 20 * 0.4996667), 0.7071752; shelf = (vh * s * s + vb / q * s + 1) / (s * s + s / q + 1); h = 1j * f / 38.135; high = h * h / (h * h + h / 0.5003270 + 1); return np.abs(shelf * high) ** 2

BANDS = [(20, 120), (120, 300), (300, 700), (700, 1400), (1400, 2500), (2500, 5000), (5000, 16000)]
dB = lambda p: 10 * np.log10(np.maximum(p, 1e-12))
def sharp(P, f):  # sharpness after Zwicker's idea, with a simple loudness a band (acum, roughly: for comparing our own renders only)
    bark = 13 * np.arctan(0.00076 * f) + 3.5 * np.arctan((f / 7500) ** 2); n = np.array([P[(bark >= b) & (bark < b + 1)].sum() for b in range(24)]) ** 0.23; n[n < (1e-10) ** 0.23] = 0; z = np.arange(24) + 0.5; g = np.where(z < 15.8, 1, 0.15 * np.exp(0.42 * (z - 15.8)) + 0.85); return 0.11 * (n * g * z).sum() / max(1e-9, n.sum())

def band(m, rate, a, b): X = np.fft.rfft(m); f = np.fft.rfftfreq(len(m), 1 / rate); X[(f < a) | (f > b)] = 0; return np.fft.irfft(X, len(m))

def describe(x, rate):
    m = x.mean(axis=1); S, f = spectra(m, rate); df = f[1]; P = S.mean(axis=0); both = sum(np.mean([spectra(x[:, c], rate)[0].mean(axis=0) * weigh(f) for c in range(x.shape[1])], axis=0)) * df * x.shape[1]
    total = P.sum() * df; share = [100 * P[(f >= a) & (f < b)].sum() * df / total for a, b in BANDS]
    loud = dB((S * weigh(f)).sum(axis=1) * df); centre = np.exp((S * np.log(np.maximum(f, 20))).sum(axis=1) / S.sum(axis=1)); tone = dB(S[:, (f > 100)].max(axis=1)) - dB(np.median(S[:, (f > 100) & (f < 8000)], axis=1)) if len(S) else [0]
    env = lambda a, b: np.abs(np.convolve(np.abs(band(m, rate, 700, 2500)), np.ones(96) / 96, 'same')[::48])  # the whine's own band, how it swells and flutters
    e = env(0, 0); e = e[20:-20] if len(e) > 200 else e; E = np.abs(np.fft.rfft((e - e.mean()) * np.hanning(len(e)))) ** 2; ef = np.fft.rfftfreq(len(e), 48 / rate); depth = lambda a, b: 100 * np.sqrt(2 * E[(ef >= a) & (ef < b)].sum() / (np.hanning(len(e)) ** 2).sum() / len(e) * 2) / max(1e-9, e.mean())
    ear = P * weigh(f); hard = dB(ear[(f >= 2500) & (f < 5000)].sum() / ear.sum()); top = f[(f > 60) & (f < 12000)][np.argmax(ear[(f > 60) & (f < 12000)])]
    return dict(LUFS=-0.691 + dB(both), peak=np.abs(x).max(), share=share, hard=hard, top=top, sharp=sharp(P * df, f), swing=np.std(loud), move=np.std(centre) / np.mean(centre), tone=np.median(tone), sway=depth(0.5, 12), rough=depth(30, 150))

def line(name, d): return f"{name:12s} {d['LUFS']:6.1f} LUFS  peak {d['peak']:.2f}  " + ' '.join(f'{s:4.0f}' for s in d['share']) + f"  2.5-5k {d['hard']:6.1f} dB  loudest {d['top']:5.0f} Hz  sharp {d['sharp']:.2f}  level +-{d['swing']:.1f} dB  colour +-{100 * d['move']:.0f}%  tone {d['tone']:.0f} dB  whine sways {d['sway']:.0f}% flutters {d['rough']:.0f}%"

def putter(x, rate, turns):  # how deep the whole sound beats with the motor's own turn (%): what pistons do and this car must not
    m = np.abs(band(x.mean(axis=1), rate, 60, 6000)); e = np.convolve(m, np.ones(120) / 120, 'same')[::60]; e = e[40:-40]; w = np.hanning(len(e)); E = np.abs(np.fft.rfft((e - e.mean()) * w)); f = np.fft.rfftfreq(len(e), 60 / rate); return 100 * E[(f > 0.94 * turns) & (f < 1.06 * turns)].max() * 4 / len(e) / e.mean()

def picture(x, rate, path, note=''):
    from PIL import Image, ImageDraw
    m = x.mean(axis=1); wide = 1500; high = 620; size = 4096; hop = max(256, (len(m) - size) // wide); S, f = spectra(m, rate, size, hop); rows = np.geomspace(40, 12000, high)[::-1]; D = dB(np.array([np.interp(rows, f, s) for s in S]).T); D = np.clip((D + 100) / 62, 0, 1)
    stops = np.array([[0, 0, 0], [30, 20, 90], [150, 30, 110], [240, 110, 40], [255, 245, 190]], float); k = D * 4; i = np.minimum(3, k.astype(int)); u = (k - i)[..., None]; rgb = stops[i] * (1 - u) + stops[i + 1] * u
    im = Image.fromarray(rgb.astype(np.uint8)).resize((wide, high)); d = ImageDraw.Draw(im)
    for hz in (50, 100, 200, 500, 1000, 2000, 2500, 5000, 8000): y = int(np.interp(-hz, -rows, np.arange(high))); d.line([(0, y), (wide, y)], fill=(70, 70, 70)); d.text((4, y - 11), str(hz), fill=(220, 220, 220))
    step = 1 if len(m) / rate < 40 else 5
    for t in range(0, int(len(m) / rate) + 1, step): px = int((t * rate - size / 2) / hop / len(S) * wide); d.line([(px, high - 6), (px, high)], fill=(255, 255, 255)); d.text((px + 2, high - 14), str(t), fill=(255, 255, 255))
    d.text((60, 4), note, fill=(255, 255, 255)); im.save(path)

if __name__ == '__main__':
    path = sys.argv[1]; rate, x = read(path); pic = next((a for a in sys.argv[2:] if a.endswith('.png')), None); run = next((a for a in sys.argv[2:] if a.endswith('.json')), None)
    print(' ' * 41 + 'share % ' + ' '.join(f'{a}' for a, _ in BANDS))
    runs = json.load(open(run, encoding='utf8')) if run else {}; names = runs.get('names')
    if names:
        long = len(x) / rate; each = 1.5 if 'contactor' in names else 2
        for k, name in enumerate(names): a = k * each; b = long if k == len(names) - 1 else a + each; part = x[int((a + (0 if each == 1.5 else 0.5)) * rate):int(b * rate)]; v = runs['frames'][int((a + 1) * 60)].get('speed', 0) if each == 2 else 0; print(line(name, describe(part, rate)) + (f'  beats with the shaft {putter(part, rate, v * 82.3):.0f}%' if v * 82.3 > 8 else ''))
    else: print(line('all', describe(x, rate)))
    if pic: picture(x, rate, pic, path)

# Does the hall's piece leave room? Its middle-high band (2 to 5 kHz, where steps, machines and words are understood) in windows of 50 ms, beside the three games' pieces at the same loudness;
# and what is left of it on small loudspeakers and when both sides are one.   python room.py   (needs hall-*.wav of make.mjs, ffmpeg and the games' loops)
import os, subprocess, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(os.environ['HALL_TMP'], 'out'); LOOPS = os.path.join(HERE, '../../../../assets/play/20270127/loops'); FF = os.environ.get('FFMPEG', 'ffmpeg')
def load(f): return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', f, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
def windows(x, n=2400): # power by thirds of an octave of 50 ms windows, K weight on demand
    m = x[:len(x) // n * n].reshape(-1, n, 2) * np.hanning(n)[None, :, None] * 1.633; return np.abs(np.fft.rfft(m, axis=1)) ** 2 / n / n * 2, np.fft.rfftfreq(n, 1 / 48000)
def k(f): w = 2j * np.pi * np.maximum(f, 1); a = w ** 2 / (w ** 2 + w * 2 * np.pi * 38 * 2 + (2 * np.pi * 38) ** 2); return np.abs(a) ** 2 * 10 ** (0.4 / (1 + (1600 / np.maximum(f, 1)) ** 4))
db = lambda v: 10 * np.log10(v + 1e-12)
def rows(name, x):
    P, f = windows(x); P = P.sum(2); loud = (P * k(f)).sum(1); gate = loud > loud.mean() * 0.1; L = db(loud[gate].mean()); out = []
    for a, b in [(500, 2000), (2000, 5000), (5000, 11000)]: v = db(P[:, (f >= a) & (f < b)].sum(1)) - L; out.append(f'{a}-{b} Hz: middle {np.median(v):.1f}, loudest twentieth over {np.percentile(v, 95):.1f}')
    v = P[:, (f >= 2000) & (f < 5000)].sum(1); print(f'   {name:26s} {"; ".join(out)}; windows with 2-5 kHz quieter than -30 dB: {100 * np.mean(db(v) - L < -30):.0f} %')
print('levels in windows of 50 ms, dB against the loudness of the piece itself')
full, base = load(f'{OUT}/hall-full.wav')[960:], load(f'{OUT}/hall-base.wav')[960:]; rows('hall, both layers', full); rows('hall, base', base)
for g in ['drive', 'pool', 'steering']:
    j = json.load(open(f'{LOOPS}/{g}.json')); parts = [load(f'{LOOPS}/{l["file"]}') for l in j['layers'].values()]; n = min(map(len, parts)); rows(f'{g}, all layers', sum(p[:n] for p in parts))
print('one side for all (mono) against two')
for name, x in [('both layers', full), ('base', base)]:
    P, f = windows(x); m = windows(np.repeat(x.mean(1, keepdims=True), 2, 1))[0]; print(f'   {name}: ' + '  '.join(f'{a}-{b} Hz {db(m[:, (f >= a) & (f < b)].sum()) - db(P[:, (f >= a) & (f < b)].sum()):+.2f}' for a, b in [(30, 100), (100, 200), (200, 500), (500, 2000), (2000, 5000), (5000, 14000)]) + ' dB; worst window under 200 Hz (of those that count, within 15 dB of the middle) ' + f'{np.min((db(m[:, (f >= 30) & (f < 200)].sum(1)) - db(P[:, (f >= 30) & (f < 200)].sum(1)))[P[:, (f >= 30) & (f < 200)].sum(1) > np.median(P[:, (f >= 30) & (f < 200)].sum(1)) / 30]):+.2f} dB')

# Two pictures to look at what nobody here can hear: the score as a piano roll (each part its colour, the chords above, the drums below) and the sound as a spectrogram
# with its long spectrum beside a line of -4.5 dB an octave.     python pictures.py roll <notes.json> <out.png>      python pictures.py sound <file.wav> <out.png> [from seconds] [to seconds]
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
def font(size):
    for f in ('C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arial.ttf'):
        try: return ImageFont.truetype(f, size)
        except OSError: pass
    return ImageFont.load_default()
INKS = ['#1f77b4', '#d62728', '#2ca02c', '#ff7f0e', '#17becf', '#8c564b', '#7f7f7f', '#bcbd22', '#0b5fa5', '#c44e52', '#55a868', '#8172b2', '#64b5cd', '#937860']
def roll(file, out):
    d = json.load(open(file, encoding='utf8')); bar = d.get('bar', 4); beats = d['bars'] * bar; px = max(8, min(14, 2600 // beats)); notes = [n for p in d['parts'] for n in p['notes']]; lo = min(n[2] for n in notes) - 2; hi = max(n[2] for n in notes) + 2; row = 9; left, top = 70, 64; drums = d['drums']; H = top + (hi - lo + 1) * row + 26 + 11 * len(drums) + 40; W = left + beats * px + 20
    im = Image.new('RGB', (W, H), 'white'); g = ImageDraw.Draw(im); f = font(12); s = font(10); y = lambda m: top + (hi - m) * row
    for m in range(lo, hi + 1):
        if m % 12 in (1, 3, 6, 8, 10): g.rectangle([left, y(m), W - 20, y(m) + row], fill='#f3f4f6')
        if m % 12 == 0: g.text((left - 30, y(m) - 3), f'C{m // 12 - 1}', fill='#444', font=s); g.line([left, y(m) + row, W - 20, y(m) + row], fill='#c9ccd1')
    for b in range(beats + 1): g.line([left + b * px, top, left + b * px, H - 40], fill='#9aa0a8' if b % bar == 0 else '#e5e7eb')
    for c in d['sections']: x = left + c['bar'] * bar * px; g.line([x, 20, x, H - 40], fill='#111', width=2); g.text((x + 4, 18), f"{c['name']} (bar {c['bar'] + 1})", fill='#111', font=f)
    was = None
    for beat, long, name in d['chords']:
        if name != was or long >= bar: g.text((left + beat * px + 2, 42 if was is None or int(beat / bar) % 2 == 0 else 52), name, fill='#333', font=s)
        was = name
    for k, p in enumerate(d['parts']):
        ink = INKS[k % len(INKS)]; g.text((left + 90 * (k % 14), 2), p['name'] + (' *' if p['layer'] == 'drive' else ''), fill=ink, font=f)
        for beat, long, m in p['notes']: g.rectangle([left + beat * px + 1, y(m) + 1, max(left + beat * px + 2, left + (beat + long) * px - 1), y(m) + row - 2], fill=ink)
    base = y(lo) + row + 16
    for k, p in enumerate(drums):
        yy = base + 11 * k; g.text((4, yy - 2), p['name'] + (' *' if p['layer'] == 'drive' else ''), fill='#222', font=s)
        for beat, v in p['notes']: r = 1 + 3 * v; x = left + beat * px; g.ellipse([x - r, yy + 4 - r, x + r, yy + 4 + r], fill='#222' if p['layer'] == 'base' else '#d62728')
    g.text((left, H - 22), f"{d['name']}   * = drive layer", fill='#444', font=f); im.save(out)
def read(file):
    b = open(file, 'rb').read(); at = 12
    while at < len(b):
        name, size = b[at:at + 4], int.from_bytes(b[at + 4:at + 8], 'little')
        if name == b'fmt ': kind, bits = int.from_bytes(b[at + 8:at + 10], 'little'), int.from_bytes(b[at + 22:at + 24], 'little'); rate = int.from_bytes(b[at + 12:at + 16], 'little')
        if name == b'data': x = np.frombuffer(b[at + 8:at + 8 + size], np.float32 if kind == 3 else np.int16); return (x if kind == 3 else x / 32768).reshape(-1, 2), rate
        at += 8 + size
def sound(file, out, a=0, b=1e9):
    x, rate = read(file); x = x[int(a * rate):int(min(len(x), b * rate))]; size, W, H = 4096, 1700, 520; m = x.mean(1); hop = max(64, (len(m) - size) // W); win = np.hanning(size); cols = [np.abs(np.fft.rfft(m[i:i + size] * win)) for i in range(0, len(m) - size, hop)]; S = 20 * np.log10(np.array(cols).T / size * 4 + 1e-9)
    fr = np.geomspace(35, 19000, H)[::-1]; idx = np.clip((fr * size / rate).astype(int), 1, size // 2); P = S[idx] + 4.5 * np.log2(fr / 1000)[:, None]; top = np.percentile(P, 99.8); v = np.clip((P - top + 62) / 62, 0, 1); lut = np.array([[8, 10, 26], [22, 52, 110], [20, 130, 160], [120, 200, 120], [250, 220, 90], [255, 250, 235]], float); u = v * 5; i = np.minimum(u.astype(int), 4); rgb = lut[i] + (lut[i + 1] - lut[i]) * (u - i)[..., None]
    im = Image.new('RGB', (W + 460, H + 40), 'white'); im.paste(Image.fromarray(rgb.astype(np.uint8)).resize((W, H)), (40, 10)); g = ImageDraw.Draw(im); f = font(11)
    for q in (50, 100, 200, 500, 1000, 2000, 5000, 10000): y = 10 + H * np.log(19000 / q) / np.log(19000 / 35); g.text((2, y - 7), f'{q // 1000}k' if q >= 1000 else str(q), fill='#222', font=f); g.line([40, y, 46, y], fill='white')
    long = (np.array(cols) ** 2).mean(0); thirds = 1000 * 2 ** (np.arange(-14, 13) / 3); val = np.array([10 * np.log10(long[max(1, int(q * 2 ** (-1 / 6) * size / rate)):int(q * 2 ** (1 / 6) * size / rate) + 1].mean()) for q in thirds]); line = -4.5 * np.log2(thirds / 1000); line += (val - line)[4:23].mean(); X = lambda q: W + 80 + 360 * np.log(q / 35) / np.log(19000 / 35); Y = lambda d: 10 + H * (val.max() + 4 - d) / 80
    g.line([(X(q), Y(d)) for q, d in zip(thirds, line)], fill='#d62728', width=1); g.line([(X(q), Y(d)) for q, d in zip(thirds, val)], fill='#1f77b4', width=3)
    for q in (100, 1000, 10000): g.line([X(q), 10, X(q), 10 + H], fill='#ddd'); g.text((X(q) - 8, H + 14), str(q), fill='#222', font=f)
    for t in range(0, int(len(x) / rate) + 1, max(1, int(len(x) / rate / 12))): g.text((40 + W * t * rate / max(1, len(x)), H + 14), f'{t + int(a)}s', fill='#222', font=f)
    im.save(out)
if __name__ == '__main__':
    if sys.argv[1] == 'roll': roll(sys.argv[2], sys.argv[3])
    else: sound(sys.argv[2], sys.argv[3], *map(float, sys.argv[4:6]))

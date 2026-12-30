# Are picture and sound of a Solo film together? Both are read from the finished mp4 alone: the moment each white tile's red stroke comes to the line (its height
# in the decoded pictures before the press, laid through the lanes' perspective, a straight line in time) and the strokes in the decoded sound (the rise of everything above 1.5 kHz).
#   python film-sync.py <film.mp4> <ffmpeg>          (beside it <film.mp4>.json of guitar-film.cjs: which tile is in which lane, about when)
import sys, json, subprocess, numpy as np
film, ff = sys.argv[1:3]; told = json.load(open(film + '.json')); RATE = 48000
size = subprocess.run([ff, '-hide_banner', '-i', film], capture_output=True, text=True).stderr; import re
W, H = map(int, re.search(r' (\d{3,4})x(\d{3,4})[ ,]', size).groups())
sound = np.frombuffer(subprocess.run([ff, '-loglevel', 'error', '-i', film, '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
hop, win = 48, 144; n = (len(sound) - win) // hop; loud = np.empty(n, np.float32); taper = np.hanning(win); low = int(1500 / (RATE / win))
for i in range(n): loud[i] = np.log(1e-4 + np.abs(np.fft.rfft(sound[i * hop:i * hop + win] * taper))[low:].sum())
rise = np.maximum(0, loud - np.concatenate([loud[:4], loud[:-4]])) # (what is louder than 4 ms before; rise[i] is the sound at about i + 1.5 ms)
starts = []; at = 0
for c in told['cuts']: starts.append((c['from'], c['from'] + c['shots'] * 1000 / 60, at)); at += c['shots'] / 60
def filmed(ms):
    for a, b, t in starts:
        if a <= ms < b: return t + (ms - a) / 1000
scale = W / (390 if W < 1000 else 1440); every = []
for one in told['songs']:
    v = one['view']; found = []
    for t in one['tiles']:
        if t['twin'] is not None and t['twin'] >= 0: continue
        when = filmed(one['zero'] + 1000 * t['at'])
        if when is not None and when > 0.4: found.append((when, t['lane']))
    found = found[:: max(1, len(found) // 40)][:44]; ys = []
    for when, lane in found:
        first = int((when - 0.3) * 60); raw = subprocess.run([ff, '-loglevel', 'error', '-ss', f'{first / 60 - 0.001:.4f}', '-i', film, '-frames:v', '17', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        pics = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.int16); points = []; before = None
        for k, pic in enumerate(pics):
            best = None
            for y in range(int(v['line'] * scale) - 4, int((v['vanish'] + v['depth'] / (1 + 0.9 * v['slope'])) * scale), -1): # from the line up: the lowest red stroke between white
                w = (y / scale - v['vanish']) / v['depth']; x = int((v['x'] + (lane - 1.5) * v['lane'] * w) * scale); row = pic[y, x - 6:x + 7].mean(0)
                if row[0] > 165 and row[1] < 95 and row[2] < 85:
                    up = down = y
                    while up > 2 and pic[up - 1, x][0] > 150 and pic[up - 1, x][1] < 140: up -= 1
                    white = pic[up - 6, x]; best = (up + down) / 2 if min(white) > 170 else None
                    if best is not None: break
            if best is not None: points.append(((first + k) / 60, (1 / ((best / scale - v['vanish']) / v['depth']) - 1) / v['slope']))
        # the tile that comes next to the line: the points on one falling straight line up to the end
        if len(points) < 6: continue
        P = np.array(points); keep = [len(P) - 1]
        for i in range(len(P) - 2, -1, -1):
            if P[i, 1] > P[keep[-1], 1] and P[i, 1] - P[keep[-1], 1] < 0.06: keep.append(i)
            else: break
        if len(keep) < 6: continue
        Q = P[keep]; m, b = np.polyfit(Q[:, 0], Q[:, 1], 1); cross = -b / m; left = np.abs(m * Q[:, 0] + b - Q[:, 1]).max()
        if left < 0.006 and abs(cross - when) < 0.08: ys.append((cross, cross - when))
    if len(ys) < 10: print(f"{one['tune']}: only {len(ys)} tiles read, no word on it"); every.append(999); continue
    cross = np.array([c for c, _ in ys]); shifts = np.arange(-70, 71); score = []
    for d in shifts: idx = np.round(cross * 1000 + d - 1.5).astype(int); idx = idx[(idx > 3) & (idx < n - 3)]; score.append(np.mean([rise[i - 1:i + 2].sum() for i in idx])) # how much of the sound's rises stands so far from the tiles
    score = np.array(score); top = int(shifts[score.argmax()]); every.append(top)
    print(f"{one['tune']}: {len(cross)} tiles read from the pictures, {1000 * np.median([d for _, d in ys]):.1f} ms from the plan; the sound comes {top} ms after the tile reaches the line (rises there {score.max() / np.median(score):.1f} times the usual)")
good = bool(every) and all(abs(t) <= 20 for t in every); print('together within 20 ms' if good else 'NOT TOGETHER' if every else 'NOTHING MEASURED'); sys.exit(0 if good else 1)

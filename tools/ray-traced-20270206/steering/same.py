"""same.py: poses that are the same get the same picture (the card rests at both ends and at the turns; the denoiser is not exact to the last digit)."""
import json, shutil
F = json.load(open('pkg/steering/homecard/model.json', encoding='utf8'))['frames']; first = {}; n = 0
for f in F:
    k = json.dumps([[p['name'], p['matrix']] for p in f['parts']])
    if k in first: shutil.copyfile(f'steering/frames/{first[k]}.png', f'steering/frames/{f["label"]}.png'); n += 1
    else: first[k] = f['label']
print(n, 'pictures reused,', len(first), 'poses')

"""same.py <key>...: poses that are the same (place, shape and fade of every part) get the same picture."""
import json, shutil, sys
for k in sys.argv[1:]:
    d = json.load(open(f'pkg/{k}/card/model.json', encoding='utf8')); first = {}; n = 0; keys = [json.dumps([(p['name'], p['mesh'], p['looks'], [round(v, 7) for v in p['matrix']]) for p in f['parts']]) for f in d['frames']]
    for i, f in enumerate(d['frames']):
        key = keys[i]
        if k == 'lineFollower' and (keys[max(0, i - 1)], keys[min(len(keys) - 1, i + 1)]) != (key, key): key += str(i)   # (a turning wheel's blur also depends on the pictures beside it)
        if k == 'lineFollower' and i in (0, len(keys) - 1): key = keys[i]
        if key in first: shutil.copyfile(f'{k}/frames/{first[key]}.png', f'{k}/frames/{f["label"]}.png'); n += 1
        else: first[key] = f['label']
    print(k, n, 'pictures reused')

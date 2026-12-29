# One cache label for everything this release changes: every page, script and style that asks for a changed file by `?v=` asks for the new label, and so does
# whoever asks for that one, up to the pages. A changed module that others import by its bare name gets a line in the import map of the two detail pages.
#   python tools/release-20270118/labels.py [--base 6c2c4ad7]      (from the site's root; run it again after every merge, it changes nothing twice)
# It writes labels.json beside itself: which pages ask for which file by the new label (home-catalogue.test.mjs holds the pages to it).
import json, re, subprocess, sys, pathlib
LABEL = 'real-20270118'
BASE = sys.argv[sys.argv.index('--base') + 1] if '--base' in sys.argv else '6c2c4ad7'
PAGES, DETAIL = ['index.html', '404.html', 'case-study.html', 'project-3d.html', 'experience.html'], ['case-study.html', 'project-3d.html']
git = lambda *a: subprocess.run(['git', *a], capture_output=True, check=True).stdout.decode('utf8')
root = [p.name for p in pathlib.Path('.').iterdir() if p.suffix in ('.js', '.css', '.html')]
texts = {name: pathlib.Path(name).read_bytes().decode('utf8') for name in root}; before = dict(texts)
published = set(git('ls-tree', '--name-only', BASE).split('\n'))
def differs(name): return name not in published or re.sub(r'\?v=[\w.-]+', '', git('show', f'{BASE}:{name}')).replace('\r\n', '\n') != re.sub(r'\?v=[\w.-]+', '', texts[name]).replace('\r\n', '\n')
todo = [name for name in root if name.endswith(('.js', '.css')) and differs(name)]
# the catalogue of the models: fetched by the name in studio-inspector.js (RELEASE) and preloaded by project-3d.html
if git('diff', '--name-only', BASE, '--', 'assets/studio-motion/index.json').strip():
    texts['studio-inspector.js'] = re.sub(r"const RELEASE = '[^']+'", f"const RELEASE = '{LABEL}'", texts['studio-inspector.js'], count=1)
    texts['project-3d.html'] = re.sub(r'(assets/studio-motion/index\.json\?v=)[\w.-]+', rf'\g<1>{LABEL}', texts['project-3d.html'])
    todo.append('studio-inspector.js')
done = set()
while todo:
    file = todo.pop()
    if file in done: continue
    done.add(file); rx = re.compile(rf'(?<![\w-]){re.escape(file)}\?v=[\w.-]+')
    for name in root:
        if name != file and rx.search(texts[name]):
            now = rx.sub(f'{file}?v={LABEL}', texts[name])
            if now != texts[name] or name not in done: texts[name] = now
            if name.endswith('.js'): todo.append(name)  # (its importers ask for it anew as well)
bare = lambda file: any(re.search(rf"['\"`]\./{re.escape(file)}['\"`]", texts[name]) for name in root if name.endswith('.js') and name != file)
for page in DETAIL:
    m = re.search(r'(<script type="importmap">)(\{.*?\})(</script>)', texts[page]); imports = json.loads(m[2])['imports']
    named = lambda key: key.startswith('./') and not key.startswith('./vendor')
    for file in sorted(done):
        if file.endswith('.js') and bare(file): imports[f'./{file}'] = f'./{file}?v={LABEL}'
    order = [k for k in imports if not named(k)] + sorted(k for k in imports if named(k))
    texts[page] = texts[page][:m.start(2)] + json.dumps({'imports': {k: imports[k] for k in order}}, separators=(',', ':'), ensure_ascii=False) + texts[page][m.end(2):]
    # (a preload has to name the very address the map gives)
    texts[page] = re.sub(r'(<link rel="modulepreload"[^>]* href=")([\w.-]+\.js)(")', lambda p: p[1] + imports.get('./' + p[2], './' + p[2])[2:] + p[3], texts[page])
for name in root:
    if texts[name] != before[name]: pathlib.Path(name).write_bytes(texts[name].encode('utf8'))
# the tests that name a label name the new one
for test in [*pathlib.Path('tools/room-tests').glob('*.test.mjs'), *pathlib.Path('tools/hero-tests').glob('*.test.cjs')]:
    old = now = test.read_bytes().decode('utf8')
    for file in done: now = re.sub(r'(?<![\w-])(' + re.escape(file).replace(r'\.', r'\\?\.') + r'\\?\?v=)[a-z][\w-]*-\d{8}', rf'\g<1>{LABEL}', now)
    if now != old: test.write_bytes(now.encode('utf8')); print('test:', test.name)
asks = {file: [page for page in PAGES if f'{file}?v={LABEL}' in texts[page]] for file in sorted(done)}
silent = [file for file, pages in asks.items() if not pages and not any(f'{file}?v={LABEL}' in texts[name] for name in root)]
pathlib.Path('tools/release-20270118/labels.json').write_bytes((json.dumps({'label': LABEL, 'files': {f: p for f, p in asks.items() if p}}, indent=1) + '\n').encode('utf8'))
print(len(done), 'files with the label; changed now:', ', '.join(name for name in root if texts[name] != before[name]) or 'nothing')
if silent: print('Asked for by nobody with a label:', ', '.join(silent))

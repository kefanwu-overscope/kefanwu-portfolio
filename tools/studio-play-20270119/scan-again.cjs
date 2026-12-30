// The points of POINT CLOUD NINE made again after the hall has changed, in one go (about five minutes):
//   node tools/studio-play-20270119/scan-again.cjs <hall.blend>          bake, cards, pack into this checkout, test the rules
//   node tools/studio-play-20270119/scan-again.cjs <hall.blend> trial    first of all: three pictures with all nine things at their first, second and third place, to look at
// The scene is opened and never written. Raw files go to RAW (default: scan-raw beside this checkout's folder tmp). Out of the environment, when they are not where they are here:
// BLENDER, PY (python with numpy and Pillow), HALL_SOURCE (the hall's scripts: kit.py with the way to the models), HALL_ASSETS (assets.blend, the other models beside it).
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const [scene, what = 'all'] = process.argv.slice(2), HERE = __dirname, SITE = path.resolve(HERE, '../..'), BASE = path.resolve(SITE, '..'), { env } = process;
const BLENDER = env.BLENDER || 'blender', PY = env.PY || 'python', RAW = path.resolve(env.RAW || path.join(BASE, 'tmp/scan/raw')), KIT = env.HALL_SOURCE || path.join(BASE, 'hall/tools/studio-play-20270119/hall');
if (!scene || !fs.existsSync(scene)) { console.error('Which hall? node scan-again.cjs <hall.blend> [trial]'); process.exit(2); }
const run = (name, file, args) => { const from = Date.now(), out = spawnSync(file, args, { cwd: SITE, env: { ...env, HALL_SOURCE: KIT }, encoding: 'utf8', maxBuffer: 1 << 28 }), all = `${out.stdout || ''}${out.stderr || ''}`; fs.writeFileSync(path.join(RAW, `${name}.log`), all); const lines = all.split(/\r?\n/).filter((l) => /^(BUILT|RENDER|DEPTH|NOTE|THING|NOT SEEN|DONE|\{|largest|# (tests|pass|fail))|Error|Traceback/.test(l)); console.log(`${name}: ${Math.round((Date.now() - from) / 1000)} s${out.status ? `, ended with ${out.status}` : ''}\n  ${lines.join('\n  ')}`); if (out.error || out.status || /Traceback/.test(all)) { console.error(out.error || `see ${RAW}/${name}.log`); process.exit(1); } };
const blender = (step) => run(step, BLENDER, ['-b', '--factory-startup', '-t', '10', '-P', path.join(HERE, 'scan-bake.py'), '--', step, RAW, `scene=${path.resolve(scene)}`]);
fs.mkdirSync(RAW, { recursive: true });
if (what === 'trial') { blender('trial'); console.log(`look at ${RAW}/trial-0.png, trial-1.png, trial-2.png`); }
else { blender('bake'); blender('cards'); run('pack', PY, ['-X', 'utf8', path.join(HERE, 'scan-pack.py'), RAW, SITE]); run('test', process.execPath, ['--test', '--test-reporter=tap', path.join(SITE, 'tools/play-tests/scan-core.test.mjs')]); console.log('Now look at it: tools/play-tests/scan-browser.cjs, and git status for the files to commit.'); }

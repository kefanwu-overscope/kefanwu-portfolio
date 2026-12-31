// node screens.cjs [machine,machine|all] [--from <branch>] [--check]: pictures of the games as they run, with the interface the owner chose, for the machines' screens.
//   They go to <HALL_WORK>/screens/<picture>.png; then `node make.mjs pictures` makes the hall's files of them. Needs PLAYWRIGHT_MODULE.
//   node screens.cjs                        every machine, each game from the branch it is made on
//   node screens.cjs all --from play-joint  every machine from one branch: the joined one, HEAD, a commit
//   node screens.cjs weld,scanner@8         only these; @8: after eight seconds of play
// The files come straight out of git's store, no other worktree is read; the commit of every branch is taken once at the start and named in the table.
// One game that does not run does not stop the others: it keeps the picture it has. The table at the end says what was taken and what was not, and why. Look at every
// picture before it goes into the hall (`--check` also writes them all on one sheet, screens/sheet.jpg).
const http = require('node:http'), path = require('node:path'), fs = require('node:fs'), { spawn, execFileSync } = require('node:child_process'), { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const REPO = path.resolve(__dirname, '../../../..'), OUT = path.join(process.env.HALL_WORK || path.join(REPO, '../tmp/hallweb'), 'screens');
// picture: its name in the hall (`SCREENS` in pictures.mjs); size: the shape of the machine's screen; at: seconds of play by the game's own autopilot; skill: how well it plays; set: a choice of the start screen, [value, name]; hide: what a machine must not show (TIG MASTER's current: nothing outside the puddle tells it)
const LIST = {
  steering: { picture: 'screen-cone-9', branch: 'play-light-race', at: 22, size: [1440, 768] },
  brakeSim: { picture: 'screen-lap-9', branch: 'play-light-race', at: 24, size: [1440, 768] },
  drive: { picture: 'screen-send-9', branch: 'play-real', more: '&mode=race', at: 27, size: [1440, 530] },
  jacket: { picture: 'screen-ride-9', branch: 'play-ride', at: 6, size: [1440, 925] },
  telecaster: { picture: 'screen-fret-9', branch: 'play-guitar', more: '&mode=solo', at: 14, size: [840, 1501] },
  education: { picture: 'screen-strings-9', branch: 'play-guitar', at: 14, size: [1080, 1200] },
  javelin: { picture: 'screen-jet-9', branch: 'play-jet', at: 14, size: [1440, 1267] },
  weld: { picture: 'screen-weld-10', branch: 'a-main', set: ['butt', 'piece'], hide: '.dial', at: 20, size: [1440, 929] },
  lineFollower: { picture: 'screen-hold-9', branch: 'play-line', at: 6, size: [1440, 645] },
  vineRobot: { picture: 'screen-duct-9', branch: 'play-vine', at: 12, size: [1440, 413] },
  scanner: { picture: 'screen-scan-10', branch: 'a-main', at: 8, size: [1440, 907] },
  aura: { picture: 'screen-duty-11', branch: 'b-main', at: 52, size: [1440, 806] },
  seat: { picture: 'screen-seat-11', branch: 'b-main', at: 60, size: [1440, 806] },
  ftc: { picture: 'screen-cones-11', branch: 'b-main', at: 100, size: [1440, 806] },
};
const NONE = { pool: 'the table itself is the game', carbonSeat: 'a clock, no screen', materialTest: 'a tower of lamps, no screen' };
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
function store(commit) { // files of one commit over http
  const git = spawn('git', ['-C', REPO, 'cat-file', '--batch']), asked = []; let got = Buffer.alloc(0);
  git.stdout.on('data', (d) => { got = Buffer.concat([got, d]); while (asked.length) { const end = got.indexOf(10); if (end < 0) return; const head = got.subarray(0, end).toString(); if (/(missing|ambiguous)$/.test(head)) { got = got.subarray(end + 1); asked.shift()(null); continue; } const n = Number(head.split(' ')[2]); if (got.length < end + n + 2) return; const file = Buffer.from(got.subarray(end + 1, end + 1 + n)); got = got.subarray(end + n + 2); asked.shift()(file); } });
  const server = http.createServer(async (request, answer) => { const name = decodeURIComponent(request.url.split('?')[0]).slice(1), file = /[\r\n]/.test(name) ? null : await new Promise((yes) => { asked.push(yes); git.stdin.write(`${commit}:${name}\n`); }); answer.writeHead(file ? 200 : 404, { 'content-type': TYPE[path.extname(name)] || 'application/octet-stream' }); answer.end(file || ''); });
  return new Promise((yes) => server.listen(0, '127.0.0.1', () => yes({ at: `http://127.0.0.1:${server.address().port}/tools/studio-play-20270119/`, close() { server.closeAllConnections?.(); server.close(); git.kill(); } })));
}
async function take(browser, key, one, commit) {
  const files = await store(commit), context = await browser.newContext({ viewport: { width: one.size[0], height: one.size[1] }, deviceScaleFactor: 1 }), wrong = []; let said = '';
  try {
    const page = await context.newPage(); page.setDefaultTimeout(60000); page.on('pageerror', (e) => wrong.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.text().startsWith('[play]')) said = m.text(); });
    await page.goto(`${files.at}lab.html?play=${key}&seed=4&project=none&room=0${one.more || ''}`);
    await page.waitForFunction(() => ['start', 'failed'].includes(window.__exp?.play?.phase));
    if (await page.evaluate(() => window.__exp.play.phase) === 'failed') throw Object.assign(new Error(/Failed to fetch/.test(said) ? 'the game is not in this commit' : said.slice(0, 200) || 'the game did not start'), { sure: true });
    await page.waitForTimeout(1500); await page.addStyleTag({ content: `.tools${one.hide ? ', ' + one.hide : ''} { visibility: hidden !important; }` }); // the buttons Back, Open project, Sound and Pause belong to the page, not to a machine
    await page.evaluate(({ seconds, skill, set }) => { const { play } = window.__exp; if (set) play.setting(...set); play.manual(true); play.bot(skill); play.start({ countdown: false }); for (let i = Math.round(seconds * 60); i > 0; i--) play.step(1 / 60); }, { seconds: one.at, skill: one.skill ?? 0.95, set: one.set });
    await page.waitForTimeout(900); const phase = await page.evaluate(() => window.__exp.play.phase);
    if (wrong.length) throw new Error(wrong[0]); if (phase !== 'running') throw new Error(`stands at "${phase}" after ${one.at} s`);
    await page.screenshot({ path: path.join(OUT, one.picture + '.png') });
  } finally { await soon(context.close()); files.close(); }
}
const soon = (work) => Promise.race([work.catch(() => {}), new Promise((yes) => setTimeout(yes, 5000))]); // a dead page never closes
(async () => {
  const words = process.argv.slice(2), from = words.includes('--from') ? words.splice(words.indexOf('--from'), 2)[1] : null, sheet = words.includes('--check') && words.splice(words.indexOf('--check'), 1);
  const keys = !words[0] || words[0] === 'all' ? [...Object.keys(LIST), ...Object.keys(NONE)] : words[0].split(','), table = [], commits = {};
  const commitOf = (branch) => (commits[branch] ||= execFileSync('git', ['-C', REPO, 'rev-parse', '--verify', branch + '^{commit}'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  fs.mkdirSync(OUT, { recursive: true }); const open = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }); let browser = await open();
  try {
    for (const word of keys) {
      const [key, at] = word.split('@'), one = LIST[key] && { ...LIST[key], ...(at ? { at: Number(at) } : {}) }, branch = from || one?.branch; if (!one) { table.push([key, '-', 'no screen', NONE[key] || 'not a machine']); continue; }
      try { const commit = commitOf(branch); try { await take(browser, key, one, commit); } catch (e) { if (e.sure) throw e; await soon(browser.close()); browser = await open(); await take(browser, key, one, commit); } /* a page that dies on a loaded computer gets a second try in a new browser */ table.push([key, one.picture, 'taken', `${branch} ${commit.slice(0, 8)}, ${one.at} s`]); } catch (e) { table.push([key, one.picture, 'KEPT', String(e.message || e).split('\n')[0].slice(0, 160)]); }
      console.log(table.at(-1).join('  '));
    }
  } finally { await soon(browser.close()); }
  console.log(`\n${table.filter((r) => r[2] === 'taken').length} taken, ${table.filter((r) => r[2] === 'KEPT').length} keep the picture they had, ${table.filter((r) => r[2] === 'no screen').length} without a screen`); for (const r of table) console.log('  ' + r[0].padEnd(13) + r[1].padEnd(16) + r[2].padEnd(10) + r[3]);
  if (sheet) {
    const sharp = require('node:module').createRequire(process.env.PLAYWRIGHT_MODULE + '/')('sharp'), there = Object.values(LIST).map((one) => path.join(OUT, one.picture + '.png')).filter((f) => fs.existsSync(f)), W = 640, H = 480;
    const parts = await Promise.all(there.map(async (f, i) => ({ input: await sharp(f).resize(W, H, { fit: 'contain', background: '#777' }).toBuffer(), left: (i % 3) * (W + 6), top: Math.floor(i / 3) * (H + 6) })));
    await sharp({ create: { width: 3 * W + 12, height: Math.ceil(parts.length / 3) * (H + 6), channels: 3, background: '#fff' } }).composite(parts).jpeg({ quality: 90 }).toFile(path.join(OUT, 'sheet.jpg'));
  }
})().catch((e) => { console.error(e); process.exit(1); });

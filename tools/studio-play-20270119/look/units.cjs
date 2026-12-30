// Makes the style sheets of the interface from look/src/*.u.css, where 12u is twelve units of the window (calc(12*var(--u))) and one writes [data-layout="tall"] (made .tall) and [data-kind="guitar"] (made .k-guitar); look-a.js sets them.
// Comments, blanks and rgba(11, 17, 24, .8) (made #0b1118cc) stay in the source: what is made is about a quarter shorter.
// node tools/studio-play-20270119/look/units.cjs [--check]        (--check: says whether the made files are up to date, writes nothing)
const fs = require('node:fs'), path = require('node:path');
const FROM = path.join(__dirname, 'src'), TO = path.resolve(__dirname, '../../../play/20270119');
const made = (text, name) => `/* Made from tools/studio-play-20270119/look/src/${name} by look/units.cjs: change it there. */\n${text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(-?\d*\.?\d+)u(?=[\s;,)}/])/g, 'calc($1*var(--u))').replace(/\[data-layout="(wide|tall|low)"\]/g, '.$1').replace(/\[data-kind="(\w+)"\]/g, '.k-$1')
  .split(/("[^"\n]*")/).map((part, k) => (k % 2 ? part : part.replace(/[ \t]+/g, ' ').replace(/ ?\{ ?/g, '{').replace(/;? ?\}/g, '}').replace(/([:;,]) /g, '$1'))).join('').replace(/\n\s*\n+/g, '\n').replace(/^ /gm, '').replace(/\}\s+(?=[^\s])/g, '}').replace(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/g, (all, ...c) => `#${c.slice(0, 4).map((v, k) => Math.round(k < 3 ? +v : 255 * v).toString(16).padStart(2, '0')).join('')}`).trim()}\n`;
function run(check = false) {
  const stale = [];
  for (const name of fs.readdirSync(FROM).filter((one) => one.endsWith('.u.css'))) { const to = path.join(TO, name.replace('.u.css', '.css')), text = made(fs.readFileSync(path.join(FROM, name), 'utf8').replace(/\r/g, ''), name), now = fs.existsSync(to) ? fs.readFileSync(to, 'utf8').replace(/\r/g, '') : ''; if (now === text) continue; stale.push(path.basename(to)); if (!check) fs.writeFileSync(to, text); }
  return stale;
}
module.exports = { run };
if (require.main === module) { const check = process.argv.includes('--check'), stale = run(check); console.log(stale.length ? `${check ? 'not up to date' : 'written'}: ${stale.join(', ')}` : 'up to date'); if (check && stale.length) process.exitCode = 1; }

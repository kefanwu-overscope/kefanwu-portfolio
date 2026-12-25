// Holds the drawn curves against the testing machine's own files, and against the numbers the page states:
//   node tools/material-test-20261227/check.mjs <raw.json>
// raw.json (private, not in this repository): { specimens: { 'MD-1': { width, thickness, gauge, raw: [[mm, N], ...] } }, rods: { 1: [[mm, N], ...] } },
// every point the machine wrote, unsmoothed.
import fs from 'node:fs';
import { RODS, SPECIMENS } from '../../project-model-tour-materialTest-data-20261227.js';
import { curveOf, members } from '../../project-model-tour-materialTest-chart-20261227.js';
import { TOUCH, loadAt } from '../../project-model-tour-materialTest-shapes-20261227.js';
const { specimens, rods } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), wrong = [], say = (ok, text) => { console.log(`${ok ? 'ok ' : 'NO '} ${text}`); if (!ok) wrong.push(text); };
const fit = (points) => { const n = points.length, mx = points.reduce((a, p) => a + p[0], 0) / n, my = points.reduce((a, p) => a + p[1], 0) / n; let sxx = 0, sxy = 0, syy = 0; for (const [x, y] of points) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; } return { slope: sxy / sxx, r2: sxy * sxy / sxx / syy }; };
const mean = (list) => list.reduce((a, v) => a + v, 0) / list.length, peak = (list) => Math.max(...list.map(([, y]) => y)), pairs = (record) => record.flatMap((v, i) => (i % 2 ? [] : [[v, record[i + 1]]]));
let worst = [0, '']; const off = (record, raw, name) => { for (const [x, y] of raw) if (x >= record[0] && x <= record.at(-2)) { const d = Math.min(...[-0.02, -0.01, 0, 0.01, 0.02].map((s) => Math.abs(loadAt(record, x + s) - y))); if (d > worst[0]) worst = [d, `${name} at ${x.toFixed(2)} mm`]; } };
for (const name of ['MD-1', 'TD-1', '45-1', 'LDPE-1']) off(SPECIMENS[name].at, specimens[name].raw, name); off(RODS[4], rods[4], 'rod 4');
say(worst[0] < 1.5, `the five leading curves lie, to 0.02 mm of travel, within ${worst[0].toFixed(2)} N of every point of the machine's files (${worst[1]})`);
say(Object.keys(specimens).every((k) => ['width', 'thickness', 'gauge'].every((f) => specimens[k][f] === SPECIMENS[k][f])), 'width, thickness and gauge length are the data sheet\'s');
for (const [group, modulus, r2, window] of [['MD', 76.30, 0.992, 20], ['TD', 69.89, 0.993, 20], ['45', 41.78, 0.967, 20], ['LDPE', 100.96, 0.950, 7]]) {
  const fits = members(group).map((name) => { const s = specimens[name]; return fit(s.raw.map(([x, y]) => [x / s.gauge, y / (s.width * s.thickness)]).filter(([e]) => e <= window / 100)); }), own = mean(fits.map(({ slope }) => slope)), r = mean(fits.map((f) => f.r2));
  say(Math.abs(own - modulus) < 0.02 * modulus && Math.abs(r - r2) < 0.004, `${group}: ${fits.length} specimens, ${own.toFixed(2)} MPa from the raw files (page ${modulus.toFixed(2)}), R2 ${r.toFixed(3)} (page ${r2.toFixed(3)})`);
}
const fabric = Object.keys(specimens).filter((k) => !k.startsWith('LDPE'));
say(fabric.length === 22 && fabric.every((k) => { const { raw } = specimens[k]; return raw.at(-1)[0] >= 19.95 && raw.at(-1)[1] > 0.98 * peak(raw); }), 'all 22 fabric specimens carry load at 20 mm');
const far = members('LDPE').filter((k) => specimens[k].raw.at(-1)[0] >= 199 && specimens[k].raw.at(-1)[1] > 20); say(far.length === 7, `${far.length} LDPE specimens stretched 200 mm under load`);
const lost = specimens['LDPE-5'].raw.find(([x, y], i, all) => x > 20 && y < 0.5 * all[i - 1]?.[1] || (x > 20 && y < 5)); say(Math.abs(lost[0] - 78) < 1.5, `LDPE-5 loses its load at ${lost[0].toFixed(1)} mm`);
const peaks = Object.values(rods).map(peak); say(Math.round(Math.min(...peaks)) === 167 && Math.round(Math.max(...peaks)) === 254, `rod peaks ${Math.min(...peaks).toFixed(1)} to ${Math.max(...peaks).toFixed(1)} N`);
say(Object.values(rods).every((raw) => raw.at(-1)[1] < 0.1 * peak(raw)), 'every rod went past failure (under a tenth of its peak at the end)');
const slopes = Object.values(rods).map((raw) => fit(raw.filter(([x, y], i) => y > 20 && y < 110 && x < raw.find(([, v]) => v === peak(raw))[0]))).map(({ slope }) => slope); say(Math.abs(mean(slopes) - 81.7) < 3, `mean rod slope between 20 and 110 N ${mean(slopes).toFixed(1)} N/mm (page 81.7)`);
say(Object.keys(SPECIMENS).every((k) => Math.abs(peak(pairs(SPECIMENS[k].at)) - peak(specimens[k].raw)) < 0.6), 'every specimen\'s drawn peak is its measured peak'); say(Object.keys(RODS).every((k) => Math.abs(peak(pairs(RODS[k])) - peak(rods[k])) < 4), 'every rod\'s drawn peak is its measured peak within 4 N');
console.log(`LDPE-1 ends at ${curveOf('LDPE-1').at(-1).map((v) => v.toFixed(1)).join(' %, ')} MPa; rod 4 touches at ${TOUCH[4].toFixed(3)} mm`); process.exitCode = wrong.length ? 1 : 0;

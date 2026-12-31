// Players for the build of STRING THEORY (play/20270204/kit-core.js, person): four skills, three devices, two benches. The tests use this file; by itself it prints
// the table of kit.md:   node tools/play-tests/kit-people.mjs [runs] [detail]
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270204/kit-core.js';

export const SKILLS = Object.freeze({ newcomer: 0, middling: 0.4, good: 0.7, best: 1 }), DEVICES = Object.freeze({ keys: 'wide', mouse: 'wide', thumb: 'tall' });
export function run({ skill = 0.7, device = 'mouse', layout = DEVICES[device], seed = 1, options = {}, watch = null } = {}) {
  const state = core.create({ seed, options: { layout, ...options } }), act = core.bot(skill, { device, seed }), spent = {}, heard = {}; let guard = Math.ceil(core.LIMIT / core.STEP) + 9;
  while (!state.done && guard--) { const before = core.next(state).step, t = state.time; core.step(state, act(state)); spent[before] = (spent[before] || 0) + state.time - t; for (const one of state.events) heard[one.type] = (heard[one.type] || 0) + 1; watch?.(state); }
  return { ...core.result(state), state, spent, heard };
}
export const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
export const mean = (list) => list.reduce((sum, v) => sum + v, 0) / Math.max(1, list.length);
export const many = (n, one) => Array.from({ length: n }, (unused, i) => run({ ...one, seed: i + 1 }));
export function row(list) {
  const t = list.map((one) => one.total).sort((a, b) => a - b), n = list.length;
  return { finished: list.filter((one) => one.finished).length / n, median: median(t), low: t[Math.floor(0.1 * n)], high: t[Math.min(n - 1, Math.floor(0.9 * n))], beaten: list.filter((one) => one.beaten).length / n, seconds: mean(list.map((one) => one.seconds)), added: mean(list.map((one) => one.added)), left: mean(list.map((one) => one.left.seconds)),
    wrong: mean(list.map((one) => one.count.wrong)), stripped: mean(list.map((one) => one.count.stripped)), loose: mean(list.map((one) => one.left.loose)), broken: mean(list.map((one) => one.count.broken)), silent: list.filter((one) => one.left.silent > 0).length / n, clean: list.filter((one) => one.left.seconds === 0).length / n };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2]) || 60, detail = process.argv.includes('detail'), f = (v, k = 1) => v.toFixed(k).padStart(6), share = (v) => `${Math.round(100 * v)} %`.padStart(6);
  console.log(`${n} runs each. s: median (a tenth faster, a tenth slower); under ${core.TARGET} s; worked, added, left undone; wrong grips, stripped, loose, broken strings a run; with a silent lead; nothing left undone`);
  for (const [name, skill] of Object.entries(SKILLS)) for (const device of Object.keys(DEVICES)) {
    const list = many(n, { skill, device }), r = row(list); console.log(`${name.padEnd(9)} ${device.padEnd(6)}${f(r.median)} (${f(r.low)},${f(r.high)}) ${share(r.beaten)} |${f(r.seconds)}${f(r.added)}${f(r.left)} |${f(r.wrong)}${f(r.stripped)}${f(r.loose)}${f(r.broken, 2)} ${share(r.silent)} ${share(r.clean)}  finished ${share(r.finished)}`);
    if (detail) { const keys = [...new Set(list.flatMap((one) => Object.keys(one.spent)))]; console.log(`            ${keys.map((k) => `${k} ${mean(list.map((one) => one.spent[k] || 0)).toFixed(1)}`).join('  ')}`); }
  }
}

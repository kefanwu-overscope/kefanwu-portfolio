// HOT SEAT: which orders of bending are possible, for every part, from its shape and the brake's tools alone (seat-fold.js). It goes through every set of lines that can be reached and tries every next line, the right side up.
//   node tools/studio-play-20270119/seat-orders.mjs [part ...] [--why]
import { PARTS } from '../../play/20270204/seat-parts.js';
import { meets, BRAKE } from '../../play/20270204/seat-fold.js';

export function orders(part, tool = BRAKE) {
  const { lines } = part, all = (1 << lines.length) - 1, ways = new Map([[0, 1]]), next = new Map(), why = new Map();
  const doneOf = (mask) => Object.fromEntries(lines.flatMap((line, j) => (mask >> j & 1 ? [...line.bends, ...line.ride].map((b) => [b.name, 1]) : [])));
  const tryOne = (mask, i) => { const done = doneOf(mask), line = lines[i]; for (const b of line.ride) done[b.name] = 1; for (const bend of line.bends) { const hit = meets(part, done, bend, bend.way, { tool }); if (hit) return hit; done[bend.name] = 1; } return null; };
  for (let mask = 0; mask <= all; mask++) { if (!ways.has(mask)) continue; const ok = []; for (let i = 0; i < lines.length; i++) { if (mask >> i & 1) continue; const hit = tryOne(mask, i); if (hit) { const k = `${lines[i].kind} x ${hit.panel.replace(/[LR]$/, '')} ${hit.what}`; why.set(k, [...(why.get(k) || []), `${lines.filter((x, j) => mask >> j & 1).map((x) => x.kind).join('+') || 'flat'} @${hit.amount.toFixed(2)} ${hit.at.map((v) => v.toFixed(0))}`]); } else { ok.push(i); ways.set(mask | 1 << i, (ways.get(mask | 1 << i) || 0) + ways.get(mask)); } } next.set(mask, ok); }
  const good = new Set(ways.has(all) ? [all] : []); for (let m = all - 1; m >= 0; m--) if (next.get(m)?.some((i) => good.has(m | 1 << i))) good.add(m);
  const before = []; for (let i = 0; i < lines.length; i++) for (let j = 0; j < lines.length; j++) if (i !== j && good.size && ![...good].some((m) => !(m >> i & 1) && !(m >> j & 1) && next.get(m)?.includes(i) && good.has(m | 1 << i))) before.push([lines[j].kind, lines[i].kind]);
  const one = []; for (let m = 0; good.size && m !== all;) { const i = next.get(m).find((k) => good.has(m | 1 << k)); one.push(lines[i].kind); m |= 1 << i; }
  return { count: ways.get(all) || 0, of: lines.reduce((p, x, i) => p * (i + 1), 1), reached: ways.size, traps: ways.size - good.size, before, why, one, next, good };
}
if (process.argv[1]?.endsWith('seat-orders.mjs')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const part of PARTS) { if (names.length && !names.includes(part.key)) continue; const t = performance.now(), r = orders(part); console.log(`${part.key}: ${r.count} of ${r.of} orders, ${r.reached} states, ${r.traps} without a way on, ${(performance.now() - t).toFixed(0)} ms | ${r.before.map(([a, b]) => `${a} < ${b}`).join(', ')} | ${r.one.join(' ')}`); if (process.argv.includes('--why')) for (const [k, v] of r.why) console.log('   ', k, v.length, '|', v[0], '|', v.at(-1)); }
}

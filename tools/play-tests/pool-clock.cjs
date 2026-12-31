// Is a second in the picture a second of the balls? The page runs freely (nothing is stepped by hand); in every picture the drawn places of all balls and the computer's clock are taken down, and afterwards laid beside the
// same stroke worked out by the physics alone.      node tools/play-tests/pool-clock.cjs [part of a name: snooker, eight, nine, practice, slow]
// Said for each stroke: how the game's time goes with the clock (1 = true), how far the drawn balls are from where they ought to be then, and whether any ball is drawn faster than before without having been hit.
// (A ball that slides may gain a little of its own, by the spin a hit left in it: follow after a full contact. It counts apart, and only a ball that rolls must never gain.)
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), ONLY = process.argv[2] || '';
const STROKES = [
  ['snooker, a hard one round the table', 'mode=snooker', {}, 1, { keep: [0, 16, 17, 18, 19, 20, 21], cue: [-1.05, -0.15], aim: 0.42, tip: [0.1, 0.1], power: 0.86 }],
  ['snooker, a soft one off the far cushion and back', 'mode=snooker', {}, 1, { keep: [0, 1, 2, 3], cue: [-1.05, 0.55], aim: 0.02, tip: [0, 0], power: 0.62 }],
  ['snooker on a phone, processor four times slower', 'mode=snooker', { width: 390, height: 844, touch: true, scale: 2 }, 4, { keep: [0, 16, 17, 18, 19, 20, 21], cue: [-1.05, -0.15], aim: 0.42, tip: [0.1, 0.1], power: 0.86 }],
  ['eight, the break', 'mode=eight', {}, 1, { aim: 0, tip: [0, 0], power: 1 }], ['nine, round the table', 'mode=nine', {}, 1, { cue: [-0.9, -0.2], aim: 0.5, tip: [0.1, 0.1], power: 0.86 }], ['practice, as it is laid out', 'mode=practice', {}, 1, { power: 0.8 }],
];
const middle = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
(async () => {
  const lab = await bench(); let bad = 0; const { POOL } = await import('../../play/20270204/pool-physics.js'), { SNOOKER } = await import('../../play/20270204/snooker-table-data.js');
  try {
    for (const [name, query, size, slow, stroke] of STROKES.filter(([n]) => n.includes(ONLY))) {
      const page = await lab.open(`play=pool&${query}&seed=7&room=0&project=none`, size); await page.phase('start'); await page.hooks((p) => p.start({ countdown: false })); await page.waitForFunction(() => window.__exp.play.state?.phase === 'aim' && window.__exp.play.phase === 'running');
      if (slow > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
      const took = await page.evaluate(async (stroke) => {
        const p = window.__exp.play, s = p.state, snooker = s.mode === 'snooker', scene = snooker ? p.context.skin.parts.games.snooker.house.scene : p.context.stage.scene, mesh = scene.getObjectByName('balls'), list = []; let laid = null, rolled = 0;
        if (stroke.keep) for (const b of s.balls) if (!stroke.keep.includes(b.id)) { b.mode = 7; } if (stroke.cue) [s.balls[0].x, s.balls[0].y] = stroke.cue; if (stroke.keep || stroke.cue) { s.breaking = s.inHand = false; }
        p.bot((now) => ({ aim: stroke.aim ?? now.aim, tip: stroke.tip ?? now.tip, power: stroke.power, shoot: now.phase === 'aim' && now.clock > 0.6 && !laid }));
        await new Promise((done) => { const look = (t) => { const n = p.state; if (n.phase === 'pull' || n.phase === 'stroke') laid = { balls: n.balls.map((b) => ({ ...b, q: b.q.slice() })), aim: n.aim, tip: n.tip.slice(), power: n.power };
          if (laid && n.phase === 'roll') { rolled ||= t; const a = mesh.instanceMatrix.array; list.push([t, n.balls.map((b) => (b.mode < 5 ? [b.id, a[16 * b.id + 12], -a[16 * b.id + 14]] : null)).filter(Boolean)]); } if ((laid && !['pull', 'stroke', 'roll'].includes(n.phase)) || (rolled && t - rolled > 25000)) done(); else requestAnimationFrame(look); }; requestAnimationFrame(look); }); return { laid, list, snooker };
      }, stroke);
      // the same stroke by the physics alone, in steps of 1/480 s
      const g = took.snooker ? SNOOKER : POOL, balls = took.laid.balls, H = 1 / 480, track = [], hits = new Map(balls.map((b) => [b.id, [0]])); g.strike(balls[0], took.laid.aim, took.laid.tip[0], took.laid.tip[1], took.laid.power);
      for (let i = 0; i < 30 / H; i++) { track.push(balls.map((b) => [b.id, b.x, b.y, b.mode, Math.hypot(b.vx, b.vy)])); if (balls.every((b) => b.mode < 2 || b.mode > 5)) break; const log = []; g.advance(balls, H, log, false); for (const e of log) for (const id of e.type === 'ball' ? [e.a, e.b] : [e.ball]) hits.get(id)?.push(i * H); }
      const place = (id, t) => { const u = Math.min(track.length - 1.001, Math.max(0, t / H)), i = Math.floor(u), a = track[i].find((x) => x[0] === id), b = track[i + 1].find((x) => x[0] === id); return [a[1] + (b[1] - a[1]) * (u - i), a[2] + (b[2] - a[2]) * (u - i), a[3], a[4]]; };
      const off = (all, t) => { let sum = 0; for (const [id, x, y] of all) { const [a, b] = place(id, t); sum += (a - x) ** 2 + (b - y) ** 2; } return sum; }, fits = [], first = took.list[0][0]; let last = 0;
      for (const [t, all] of took.list) { const real = (t - first) / 1000; let best = last, least = Infinity; for (let k = -0.02; k <= 0.2; k += H / 2) { const e = off(all, last + k); if (e < least) { least = e; best = last + k; } } if (track[Math.min(track.length - 1, Math.max(0, Math.floor(best / H)))].some((b) => b[4] > 0.15 && b[3] < 5 && all.some((x) => x[0] === b[0]))) fits.push([real, best, Math.sqrt(least)]); last = best; } // (only while something moves fast enough to tell the time by)
      const n = fits.length, mx = fits.reduce((s, f) => s + f[0], 0) / n, my = fits.reduce((s, f) => s + f[1], 0) / n, rate = fits.reduce((s, f) => s + (f[0] - mx) * (f[1] - my), 0) / fits.reduce((s, f) => s + (f[0] - mx) ** 2, 0), adrift = Math.max(...fits.map((f) => Math.abs(f[1] - my - (f[0] - mx)))), far = Math.max(...fits.map((f) => f[2]));
      // how fast each ball is drawn, over a twelfth of a second of the clock; it gains where that is more than a moment before, with no hit in between
      let gain = 0, own = 0, cushions = 0; const ids = balls.map((b) => b.id); for (const id of ids) {
        const way = took.list.map(([t, all]) => { const b = all.find((x) => x[0] === id); return b && [(t - first) / 1000, b[1], b[2]]; }).filter(Boolean), v = []; for (let i = 0, j = 0; i < way.length; i++) { while (j < way.length && way[j][0] - way[i][0] < 0.083) j++; if (j >= way.length) break; v.push([way[i][0], way[j][0], Math.hypot(way[j][1] - way[i][1], way[j][2] - way[i][2]) / (way[j][0] - way[i][0])]); }
        const shift = my - mx; for (let i = 0, j = 0; i < v.length; i++) { while (j < v.length && v[j][0] < v[i][1]) j++; if (j >= v.length) break; if (hits.get(id).some((h) => h > v[i][0] + shift - 0.03 && h < v[j][1] + shift + 0.03)) continue; const more = v[j][2] - v[i][2]; if (place(id, v[i][0] + shift)[2] === 2 && place(id, v[j][1] + shift)[2] <= 2) gain = Math.max(gain, more); else own = Math.max(own, more); }
      }
      cushions = hits.get(0).length - 1;
      const ok = Math.abs(rate - 1) < 0.02 && gain < 0.03 && far < 0.03; if (!ok) bad++; const gaps = took.list.slice(1).map((x, i) => x[0] - took.list[i][0]);
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${fits.at(-1)[0].toFixed(1)} s, the cue ball met ${cushions} things; game time per clock time ${rate.toFixed(4)}, never more than ${(1000 * adrift).toFixed(0)} ms adrift; drawn places within ${(1000 * far).toFixed(1)} mm; a rolling ball gains at most ${gain.toFixed(3)} m/s, a sliding one by its spin ${own.toFixed(3)}; pictures every ${middle(gaps).toFixed(1)} ms, longest ${Math.max(...gaps).toFixed(0)}${page.errors.length ? ` ERRORS ${page.errors}` : ''}`); await page.close();
    }
  } finally { await lab.close(); }
  assert.equal(bad, 0);
})().catch((error) => { console.error('FAILED', String(error.stack || error).slice(0, 1500)); process.exit(1); });

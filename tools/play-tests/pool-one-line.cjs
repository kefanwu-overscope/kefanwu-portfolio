// The only aiming help in Pool Sniper, in every mode: one straight line from the cue ball to the first ball or cushion (the owner's word of 2026-12-29). For both browser tests.
// ONE_LINE runs in the page while the visitor aims (time stepped by hand): it looks at every corner of what is drawn on the cloth, at the words on the screen and at the camera, and gives a list of what is too much.
const ONE_LINE = async (tips) => {
  const p = window.__exp.play, c = p.context, snooker = p.state.mode === 'snooker', core = await import(`/play/20270204/${snooker ? 'snooker' : 'pool'}-core.js`), house = snooker ? c.skin.parts.games.snooker.house : null, wrong = [], R = core.BALL.radius;
  const FORETOLD = /Rolls on|Stops|Comes back|Goes (left|right)|Kicks|Falls in|Wrong ball|Slips off|Off the rail|Stops short/i, at = () => `${p.state.mode}, aim ${p.state.aim.toFixed(4)}, tip ${p.state.tip.map((v) => v.toFixed(2))}`;
  const mesh = () => (house ? house.scene : c.stage.scene).getObjectByName('lines'), set = (aim, tip, power) => { p.bot(() => ({ aim, tip, power, shoot: false })); for (let i = 0; i < 40; i++) p.step(0.05); };
  const look = () => {
    const s = p.state, line = core.sight(s), [x, y] = line.from, C = Math.cos(line.aim), S = Math.sin(line.aim), long = Math.hypot(line.to[0] - x, line.to[1] - y), g = mesh().geometry, place = g.attributes.position, ink = g.attributes.aColor; let ivory = 0, first = 9, last = -9;
    const ring = s.mode === 'practice' && core.LESSONS[s.lesson].ring, marked = s.balls.filter((b) => s.may.includes(b.id) && b.mode < 5);
    for (let i = 0; i < g.drawRange.count; i++) {
      const u = place.getX(i) - x, v = -place.getZ(i) - y, along = u * C + v * S, off = Math.abs(v * C - u * S);
      if (ink.getZ(i) > 0.4) { ivory++; first = Math.min(first, along); last = Math.max(last, along); if (off > 0.012) wrong.push(`${at()}: a light ${(1000 * off).toFixed(0)} mm beside the line`); continue; } // (the line itself)
      if (ink.getX(i) < 0.8 || ink.getY(i) < 0.2 || ink.getY(i) > 0.7) { wrong.push(`${at()}: another colour is drawn: ${[ink.getX(i), ink.getY(i), ink.getZ(i)].map((v) => v.toFixed(2))}`); break; }
      if (marked.some((b) => Math.hypot(u + x - b.x, v + y - b.y) < 2.4 * R) || (ring && Math.hypot(u + x - ring.x, v + y - ring.y) < ring.r + 0.02)) continue; wrong.push(`${at()}: something else is drawn ${along.toFixed(2)} m along the line and ${off.toFixed(2)} m beside it`); break; // (the marks under the balls, the ring of a set shot: nothing more)
    }
    if (!ivory) wrong.push(`${at()}: no line`); else if (first < R || last > long + 0.004 || last < long - 0.004) wrong.push(`${at()}: the line runs from ${first.toFixed(3)} to ${last.toFixed(3)} m, the first ball or cushion comes at ${long.toFixed(3)}`);
    for (const b of marked) if (line.ball === b.id) for (let i = 0; i < g.drawRange.count; i++) if (ink.getZ(i) < 0.4 && Math.hypot(place.getX(i) - b.x, -place.getZ(i) - b.y) < 2.4 * R) { wrong.push(`${at()}: a ring is drawn round the ball the line comes to`); break; } // (the place where the balls touch stays free)
    const said = document.querySelector('.pool-hud').innerText.match(FORETOLD); if (said) wrong.push(`${at()}: "${said[0]}" foretells the shot`);
  };
  // turned past a pot in small steps, then soft and hard and with every kind of spin: the line, and nothing of what would come of it
  const s = p.state, chance = s.mode === 'practice' ? null : core.openShots(s).find((x) => s.may.includes(x.ball)), aim = chance ? chance.aim : s.aim; for (const off of [-0.03, -0.01, 0, 0.01, 0.03]) { set(aim + off, [0, 0], 0.45); look(); }
  for (const [tip, power] of tips || [[[0, 0], 0.02], [[0, 0], 1], [[0.3, 0], 0.5], [[-0.3, 0.2], 0.4], [[0, -0.4], 0.7], [[0, 0.4], 0.7]]) { set(aim, tip, power); look(); }
  // nor does the camera give it away: with that ball alone on the table (over others the launcher stands up, and the camera with it) it goes as evenly past the pot as beside it
  if (chance) { const rest = s.balls.filter((b) => b.id && b.id !== chance.ball).map((b) => [b, b.mode]), stands = []; for (const [b] of rest) b.mode = 7; for (const k of [-10, -9, -8, -6, -4, -2, 0, 2, 4, 6]) { for (let i = 0; i < 3; i++) set(aim + 0.3 * k * chance.window, [0, 0], 0.45); const q = c.stage.camera.position; stands.push([q.x, q.y, q.z]); } for (const [b, mode] of rest) b.mode = mode; const steps = stands.slice(3).map((q, i) => Math.hypot(...q.map((v, n) => v - stands[i + 2][n]))), usual = [...steps].sort((a, b) => a - b)[3]; /* (the first ones only let the launcher and the camera come down again; the ball falls between -3.3 and 3.3) */ if (Math.max(...steps) > 1.5 * usual + 0.012) wrong.push(`${s.mode}: the camera moves when the aim passes a pot: ${steps.map((v) => v.toFixed(3))}`); }
  p.bot(null); return wrong;
};
module.exports = { ONE_LINE };

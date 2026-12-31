// The plan before a match of LAST CONE STANDING: one taps poles, and the robot's own program is written: drive, take, lift, place, and park in a corner. The strip shows what each block takes of the 30 seconds;
// on the field the robot tries the program at once. Nothing here decides anything: how long it takes and what it brings, the rules say (tryProgram).
import * as core from './ftc-core.js';
import { SOURCES, corners, lengthOf, wayTo } from './ftc-field.js';
import { defaultProgram, tryProgram } from './ftc-minds.js';

const NAMES = { drive: 'Drive', take: 'Take', lift: 'Lift', place: 'Place', park: 'Park' }, ORDER = Object.keys(NAMES), FAST = 2.2, MOST = 9; // (so much faster than the match the robot shows its program; no more poles than this)
export const CSS = `
.ftc-plan { position: fixed; left: 0; top: 0; width: 520px; display: grid; gap: 10px; pointer-events: none; color: var(--white); text-align: left; }
.play-hud .end [data-do="offer"] { min-width: 50px; }
.play-hud .rh.tall .again[data-offer] [data-do="again"]:not(.yes) { white-space: normal; text-align: center; }
@media (max-width: 359px) { .play-hud .rh.tall .again[data-offer] [data-do="back"] { white-space: normal; text-align: center; } }
.ftc-plan > * { pointer-events: auto; } .ftc-plan[hidden] { display: none; }
.ftc-plan .bar { position: relative; height: 46px; background: var(--glass-deep); overflow: hidden; clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); }
.ftc-plan .bar i { position: absolute; top: 0; bottom: 0; border-right: 2px solid rgba(8, 12, 18, 0.55); box-sizing: border-box; }
.ftc-plan .bar .drive { background: rgba(255, 255, 255, 0.16); } .ftc-plan .bar .take { background: #ffc21a; } .ftc-plan .bar .lift { background: #39b7ff; } .ftc-plan .bar .place { background: #e3201b; } .ftc-plan .bar .park { background: #35d06a; }
.ftc-plan .bar b { position: absolute; top: 0; bottom: 0; width: 3px; background: #fff; }
.ftc-plan .words { width: fit-content; padding: 5px 10px; background: rgba(12, 17, 23, 0.82); display: flex; flex-wrap: wrap; gap: 4px 14px; font: 700 14px/1.25 "Inter Tight", Inter, Arial, sans-serif; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7); } .ftc-plan .words span { display: inline-flex; align-items: center; gap: 6px; } .ftc-plan .words span::before { content: ""; width: 12px; height: 12px; background: var(--c); transform: skewX(-12deg); }
.ftc-plan.small { gap: 7px; } .ftc-plan.small .bar { height: 38px; } .ftc-plan.small .words { gap: 3px 8px; font-size: 14px; } .ftc-plan.small .words span { gap: 4px; } .ftc-plan.small .words span::before { width: 9px; }
.ftc-plan .words em { margin-left: auto; font-style: normal; }
`;

const homes = (pole) => core.POLES[pole];
export function buildPlan({ seed = 1 } = {}) {
  let program = defaultProgram(0), tried = null, sim = null, stop = 0, chosen = 5, moved = 0; const list = []; // (kept in the order in which they were tapped)
  const poles = () => program.filter((s) => s.do === 'place').map((s) => s.pole), corner = () => program.find((s) => s.do === 'park')?.x ?? 0;
  // the nearest place to take the next cone from, on the way from one pole to the next
  const sourceFor = (from, to) => { let best = 0, least = Infinity; SOURCES.forEach((s, i) => { if (s.side || s.kind === 'last') return; const at = { x: s.x - 0.8 * s.out[0], y: s.y - 0.8 * s.out[1] }, long = lengthOf(from, wayTo(from, at)) + lengthOf(at, wayTo(at, { x: to.x * 0.8, y: to.y * 0.8 - 0.2 })) + (s.kind === 'stack' && program.filter((o) => o.do === 'take' && o.i === i).length > 4 ? 9 : 0); if (long < least) { least = long; best = i; } }); return best; };
  function write(next, park) { program = []; let at = null; next.forEach((pole) => { if (at) program.push({ do: 'take', i: sourceFor(at, homes(pole)) }); program.push({ do: 'place', pole }); at = { x: homes(pole).x * 0.75, y: homes(pole).y * 0.75 - 0.15 }; }); if (park) program.push({ do: 'park', x: park }); tell(next.length - 1); }
  function show(from = 0) { sim = core.create({ seed, options: { solo: true, program } }); stop = 0; const until = Math.max(0, from); let n = 0; while (sim.phase === 'own' && sim.minds[0].at < until && n++ < 3600) core.step(sim, {}); moved++; }
  function tell(last = -1) { tried = tryProgram(program); tried.blocks = blocks(); const step = last > 0 ? program.findIndex((s, i) => s.do === 'place' && program.slice(0, i + 1).filter((o) => o.do === 'place').length === last + 1) : 0; show(Math.max(0, step - 1)); }
  // the strip: what the robot does when, from the marks of the trial
  function blocks() {
    const out = [], put = (kind, a, b, pole) => { if (b > a + 0.02) out.push({ kind, a, b, pole }); }; let t = 0, was = 'drive'; const parkAt = () => { for (let i = Math.ceil(t / tried.each); i < tried.path.length; i++) { const [x, y] = tried.path[i]; if (core.parked({ x, y }, 0)) return i * tried.each + 0.3; } return core.OWN; };
    for (const m of tried.marks) { if (m.type === 'reach') { put('drive', t, m.t); t = m.t; was = 'take'; } else if (m.type === 'take') { put('take', t, m.t); t = m.t; was = 'drive'; } else if (m.type === 'lift') { put('drive', t, m.t); t = m.t; was = 'lift'; } else if (m.type === 'turn') { put('lift', t, m.t); t = m.t; was = 'place'; } else if (m.type === 'drop') { put('place', t, m.t + 0.3, m.pole); t = m.t + 0.3; was = 'drive'; } } void was;
    if (tried.parked) { const end = parkAt(); put('park', t, Math.max(t + 0.4, end)); tried.seconds = end; } else tried.seconds = Math.min(core.OWN, t); return out;
  }
  tell();
  const el = document.createElement('div'); el.className = 'ftc-plan'; el.hidden = true; el.innerHTML = `<div class="words"></div><div class="bar" role="img"></div>`; const bar = el.querySelector('.bar'), words = el.querySelector('.words'), COLOR = { drive: 'rgba(255,255,255,.55)', take: '#ffc21a', lift: '#39b7ff', place: '#e3201b', park: '#35d06a' }; let drawn = -1, needle = null;
  words.innerHTML = ORDER.map((k) => `<span style="--c:${COLOR[k]}">${NAMES[k]}</span>`).join('');
  // where the strip stands: before the two buttons; on an upright phone over them
  let stood = ''; function stand(W, H, button) { const b = button?.getBoundingClientRect(), key = [W, H, b && Math.round(b.left), b && Math.round(b.top), el.offsetHeight].join(); if (!b?.width || key === stood) return; stood = key; const tall = W < H * 0.9, wide = tall ? W - 28 : Math.min(640, (H < 500 ? W * 0.37 : b.left - 60) - 20); el.style.width = `${Math.round(wide)}px`; el.style.position = 'absolute'; el.classList.toggle('small', wide < 420); words.style.display = tall && H < 700 ? 'none' : ''; /* (a short phone needs the room for the front poles) */ const x = tall ? 14 : H < 500 ? 24 : 52, y = tall ? b.top - 8 - el.offsetHeight : b.bottom - el.offsetHeight; el.style.left = el.style.top = '0px'; const o = el.getBoundingClientRect(); el.style.left = `${Math.round(x - o.left)}px`; el.style.top = `${Math.round(y - o.top)}px`; stood = [W, H, Math.round(b.left), Math.round(b.top), el.offsetHeight].join(); }
  return {
    stand, el, get program() { return program; }, get tried() { return tried; }, get sim() { return sim; }, get chosen() { return chosen; }, get poles() { return poles(); }, get corner() { return corner(); }, get moved() { return moved; },
    reset() { program = defaultProgram(0); chosen = 5; tell(); },
    pole(i) { const now = poles(); chosen = i; if (now.at(-1) === i) now.pop(); else if (now.includes(i) || now.length >= MOST) return false; else now.push(i); write(now, corner()); return true; }, // (the last one tapped again is taken away)
    park(x) { write(poles(), corner() === x ? 0 : x); return true; }, undo() { const now = poles(); if (!now.length) return false; now.pop(); write(now, corner()); return true; },
    move(dx, dy) { const c = chosen % 4, r = Math.floor(chosen / 4); chosen = 4 * Math.min(3, Math.max(0, r + dy)) + Math.min(3, Math.max(0, c + dx)); },
    // the robot shows its program, over and over
    step(dt) { for (let left = dt * FAST; left > 0; left -= core.STEP) { if (sim.phase === 'own' && sim.time < tried.seconds + 0.6) core.step(sim, {}); else { stop += core.STEP; if (stop > 2.4) { show(); break; } } } },
    paint() {
      if (drawn !== moved) { drawn = moved; const s = 100 / core.OWN; bar.innerHTML = `${tried.blocks.map((b) => `<i class="${b.kind}" style="left:${(b.a * s).toFixed(2)}%;width:${((b.b - b.a) * s).toFixed(2)}%"></i>`).join('')}<b></b>`; needle = bar.querySelector('b'); bar.setAttribute('aria-label', `The program: ${tried.placed} cones${tried.parked ? ', parked' : ''}, ${Math.round(tried.seconds)} of 30 seconds, ${tried.score} points`); }
      if (needle) needle.style.left = `${Math.min(100, 100 * sim.time / core.OWN).toFixed(2)}%`;
    }, corners: corners(0), list,
  };
}

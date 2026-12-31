// The page of pool-interface.html: the skin of POOL SNIPER (pool-hud.js) in every state, over still pictures of the game.
//   ?state=aim          one state; without it the rules are really played (pool-core.js, its computer too), only the picture stands still
//   &still=1  &bare=1   everything where it ends up; no list of states       &safe=47,34,0,0  a phone's insets: top, right, bottom, left
// The few lines called "the frame" stand in for hud.js and frame.js, by the contract the skin is written to.
import * as core from '../../../play/20270204/pool-core.js';
import { createSkin } from '../../../play/20270204/pool-hud.js';
import { fill, LINE, MODES, STATES } from './interface-pool.js';

const query = new URLSearchParams(location.search), $ = (q) => document.querySelector(q), root = $('.play-hud'), plate = $('#plate'), still = query.has('still');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((yes) => { setTimeout(yes, ms); });

/* ---------- the picture behind ---------- */
const PLATES = { start: ['1440x900', '390x844', '844x390'], aim: ['1440x900', '390x844', '844x390'], result: ['1440x900', '390x844', '844x390'] };
function behind(name) { const at = innerHeight < 520 && innerWidth > innerHeight ? 2 : innerWidth < 700 ? 1 : 0, img = new Image(); return new Promise((yes) => { img.onload = () => { plate.style.backgroundImage = `url(${img.src})`; yes(true); }; img.onerror = () => yes(false); img.src = `/plates/pool-${name}-${PLATES[name][at]}.jpg`; }); }

/* ---------- the frame, in short ---------- */
const insets = (query.get('safe') || '0,0,0,0').split(',').map(Number); ['t', 'r', 'b', 'l'].forEach((k, i) => root.style.setProperty(`--safe-${k}`, `${insets[i]}px`));
const calls = []; let phase = '', mode = 'eight', rival = 'computer', run = null, loud = true;
const act = Object.fromEntries(['start', 'resume', 'pause', 'menu', 'mode', 'setting', 'sound', 'project', 'back', 'retry'].map((name) => [name, (value) => { calls.push(value === undefined ? name : `${name} ${value}`); if (name === 'sound') loud = value; else if (!query.has('state')) ACT[name]?.(value); }]));
const skin = await createSkin({ root, key: 'pool', title: 'Pool Sniper', name: { lines: ['POOL', 'SNIPER'] }, reduced, sound: () => loud, act, best: () => null });
function go(state, what = {}) { phase = state; skin.screen(state, what); }
const pictures = { start: 'start', running: 'aim', paused: 'aim', done: 'result', failed: 'start' }, screen = (state, what) => { behind(pictures[state]); go(state, what); }, begin = () => { run = live(core.create({ seed: Date.now() % 1e6, options: { mode, rival } })); }, first = () => { run = null; screen('start', { line: LINE, best: null, modes: MODES, mode, setting: mode === 'practice' ? null : rival }); };
const ACT = { start() { begin(); screen('running', { mode }); }, resume() { go('running', { mode }); }, pause() { go('paused', { mode }); }, menu: first, retry: first, mode(v) { mode = v; first(); }, setting(v) { rival = v; first(); } };
const held = new Set(); addEventListener('keyup', (e) => { held.delete(e.code); }); addEventListener('blur', () => held.clear());
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') root.dataset.tabbed = ''; if (e.target.closest?.('button, [role="slider"]') && ['Enter', 'Space'].includes(e.code)) return;
  if (e.code === 'KeyP') { act[phase === 'paused' ? 'resume' : 'pause'](); return; } if (e.code === 'Escape') { act.back(); return; } if (['Enter', 'Space'].includes(e.code) && phase !== 'running') { skin.press(phase); return; }
  if (e.code === 'Space' && phase === 'running' && !e.repeat) skin.parts.hands.shoot(); held.add(e.code);
});

/* ---------- the real rules under it, without a picture ---------- */
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let dial = { aim: 0, tip: [0, 0], power: 0.45 };
Object.assign(skin.parts.hands, { tip(t) { calls.push('tip'); dial.tip = t; }, power(v) { calls.push('power'); dial.power = v; }, turn(px) { calls.push('turn'); dial.aim = near(dial.aim - px * 0.0012); skin.parts.roll(px); }, shoot() { calls.push('shoot'); run?.shoot(); } });
const word = () => { const [x, y] = dial.tip; return Math.hypot(x, y) > core.CUE.miscue + 0.004 ? 'Slips off' : y > 0.06 ? 'Top spin' : y < -0.06 ? 'Back spin' : x > 0.06 ? 'Right' : x < -0.06 ? 'Left' : 'Middle'; };
function live(s) {
  let shot = -1, asked = 0, placing = false, spare = 0, end = 0, foe = core.rival(); const mine = () => s.mode === 'practice' || s.rival === 'two' || s.turn === 0, who = (t) => (s.rival === 'two' ? `Player ${t + 1}` : t ? 'Computer' : 'You');
  return { shoot() { if (placing) { placing = false; const a = core.towards(s); if (a !== null) dial.aim = a; } else asked = 0.45; }, tick(dt) {
    if (phase === 'running') for (spare += Math.min(dt, 0.1); spare >= core.STEP; spare -= core.STEP) {
      if (s.shot !== shot) { shot = s.shot; asked = 0; dial = { aim: s.aim, tip: s.tip.slice(), power: s.power }; placing = mine() && s.inHand && !s.breaking; }
      let ask; if (mine()) { ask = { ...dial, shoot: !placing && asked > 0 }; asked -= core.STEP; } else { const a = foe(s); ask = { ...a, shoot: a?.shoot && s.phase === 'aim' && s.clock > 0.75 }; } core.step(s, ask); if (!mine()) dial = { aim: s.aim, tip: s.tip.slice(), power: s.power };
      for (const e of s.events) { if (e.type === 'note' && s.mode === 'practice') skin.flash(s.note.text, { tone: e.good ? 'good' : 'miss' }); else if (e.type === 'note' && core.WORDS[e.code]) skin.flash(core.WORDS[e.code], { tone: 'miss' }); if (e.type === 'groups') skin.flash(`${who(s.turn)}: ${e.own}`); if (e.type === 'turn' && !e.keep) skin.flash(e.hand && mine() ? 'Place the cue ball' : e.turn && s.rival !== 'two' ? 'Computer plays' : s.rival === 'two' ? who(e.turn) : 'Your turn'); }
    }
    const x = held.has('ArrowRight') - held.has('ArrowLeft'), y = held.has('ArrowUp') - held.has('ArrowDown'); if (phase === 'running' && mine() && !placing) { if (x) { dial.aim = near(dial.aim - x * dt * 0.3); skin.parts.roll(x * dt * 200); } if (y) dial.power = Math.min(1, Math.max(0, dial.power + y * dt * 0.55)); }
    skin.parts.show(skin.parts.tell(s, { ...dial, word: word(), placing, live: mine() && (s.phase === 'set' || s.phase === 'aim'), fixed: s.mode === 'practice' && !!core.LESSONS[s.lesson].fixed })); if (s.over && phase === 'running' && (end += dt) > 1.7) screen('done', { score: s.over.score ?? null });
  } };
}

/* ---------- one state, or the walk through all of them ---------- */
async function show(name) {
  const one = STATES[name]; run = null; await behind(one.picture); if (one.view) { const [g, now] = one.view(); dial = { aim: now.aim ?? g.aim, tip: now.tip || g.tip, power: now.power ?? g.power }; fill(skin, name); }
  go(one.state, one.what || {}); fill(skin, name); if (still) { skin.tick(3); skin.tick(0.01); skin.tick(2); }
}
const links = $('#list div'); if (query.has('bare')) $('#list').remove(); else for (const name of ['', ...Object.keys(STATES)]) { const a = document.createElement('a'); a.href = name ? `?state=${name}` : '?'; a.textContent = name || 'play the rules'; if ((query.get('state') || '') === name) a.setAttribute('aria-current', 'page'); links.append(a); }
if (query.has('state')) await show(query.get('state')); else first();
let last = performance.now(); const frame = (now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!window.__held) { run?.tick(dt); skin.tick(dt); } requestAnimationFrame(frame); }; if (still) window.__held = true; requestAnimationFrame(frame);
await wait(30); Object.assign(window, { skin, calls, STATES, show, ready: true });

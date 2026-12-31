// KEEP YOUR COOL (jacket) and the interface: the only file of the game that speaks to it. The look is the shared one of the racing games (race-hud.js, look-a.js: version A), and the frame says
// which state begins (look: 'race'). What the look lacks stands here: a lever with places in between, the climate ahead, the jacket in the dial and its hot side. See tools/studio-play-20270119/jacket.md
import './race-hud.js';
import { COMFORT, HOT_SIDE, help } from './ride-heat.js';
import { placeAt } from './ride-course.js';

const SHEETS = ['race-hud.css', 'jacket.css'].map((name) => new URL(name, import.meta.url).href), PICTURES = new URL('../../assets/play/20270123/jacket/', import.meta.url).href, STILL = (tall) => new URL(`../../assets/play/20270129/jacket/start${tall ? '-tall' : ''}.webp`, import.meta.url).href;
const NAME = { desert: 'Desert', blizzard: 'Blizzard', volcano: 'Volcano' }, COLOR = { desert: '#ffb84a', blizzard: '#cfeaff', volcano: '#ff5a1f' }, STEP = 4, AGAIN = 3.6, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), metres = (n) => Math.round(n).toLocaleString('en-US');
// the place on the dial: its white part is exactly the part in which one is comfortable
const onDial = (body) => { const b = Math.abs(body); return clamp(Math.sign(body) * (b < COMFORT ? (0.24 * b) / COMFORT : 0.24 + (0.76 * (b - COMFORT)) / (1 - COMFORT)), -1, 1); };

const sheet = (href) => { const there = [...document.styleSheets].some((s) => s.href === href); if (there) return Promise.resolve(); return new Promise((yes) => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; link.dataset.play = 'jacket'; link.onload = link.onerror = () => yes(); document.head.append(link); }); };
// act: ctx.act. tune: ctx.music (its switch stands in the pause). best(): the metres of the best ride or null. lever(v): sets the visitor's lever and gives where it stands.
// It stands at once, over a still of the start: the start screen itself, whose large button fills while the game loads (loading()).
export async function createScreens({ root, surface, act, tune = null, best, reduced, sound, touch, lever, signal }) {
  await Promise.all(SHEETS.map(sheet)); if (signal.aborted) throw new DOMException('left', 'AbortError');
  let going = false, way = null, hot = null, hint = null, chipKey = '', view = 'loading', said = { until: -1, rank: 0 }, heard = {}, warm = null, lastClose = -9, time = 0, tick = -1, blew = 1, stands = 0, loud = null, asked = '', due = 0, live = true, most = 0, beat = 0, aim = 0, told = false; const note = { called: '', asked: '', side: 0, leg: 0, why: '', goal: 0 };
  const on = (what) => { switch (what) { case 'start': case 'again': go(what); break; case 'resume': act.resume(); break; case 'pause': act.pause(); break; case 'sound': act.sound(!sound()); hud.sound(sound()); break; case 'music': act.music(!tune.on); hud.music(tune.on); break; case 'project': act.project(); break; case 'back': act.back(); break; default: } };
  // the large button: the bands of colour cross the picture, and behind them the ride begins
  function go(what = 'start') { if (going) return true; if (reduced()) { act.start(); return true; } going = true; hud.pressed(what); hud.sweep(() => { going = false; act.start(); }); return true; }
  const node = (parent, html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild; parent.append(n); return n; };
  const hud = globalThis.createRaceHud(root, { game: 'jacket', reduced: reduced(), on }), layer = hud.el; hud.sound(sound()); surface.after(layer); layer.toggleAttribute('data-touch', touch());
  let pic = node(layer, `<div class="jacket-pic" aria-hidden="true" style="background-image:url('${STILL(hud.layout === 'tall')}')"></div>`); surface.after(pic);
  const KEYS = touch() ? [] : [[['←', '→', 'Drag'], 'Steer'], [['↑', '↓', 'Wheel'], 'Warm, cold']];
  hud.start({ keys: KEYS, loading: 0 }); { let last = performance.now(); const run = (now) => { if (!live || !pic) return; hud.tick(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now; beat = requestAnimationFrame(run); }; beat = requestAnimationFrame(run); } // (until the first picture of the game nobody else steps it)
    // the lever: a thumb or the mouse takes it to a place, and there it stays; the thin line is the air that reaches the rider, a moment later
  const grip = node(layer.querySelector('.race'), `<div class="jacket-lever" role="slider" tabindex="0" aria-label="Jacket, from cold to warm" aria-orientation="vertical" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><span class="tip up">Warm</span><div class="track"><i class="fill"></i><i class="zero"></i><i class="air"></i><i class="goal"></i><span class="grip"><i></i></span><div class="push" aria-hidden="true"><svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="8"><path d="M5 21 20 5 35 21"/></svg></div>${touch() ? '' : '<kbd class="key up">↑</kbd><kbd class="key down">↓</kbd>'}</div><span class="tip up">Cold</span></div>`);
  const track = grip.querySelector('.track'); let id = null; const at = (e) => { const b = track.getBoundingClientRect(); lever(clamp(1 - (2 * (e.clientY - b.top - 18)) / Math.max(40, b.height - 36), -1, 1)); };
  grip.addEventListener('pointerdown', (e) => { if (id !== null || view !== 'running') return; id = e.pointerId; grip.setPointerCapture(id); grip.dataset.held = ''; at(e); e.preventDefault(); e.stopPropagation(); }); grip.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; delete grip.dataset.held; } });
  // the dial: the jacket itself. Its hoses breathe cold or warm, the grille of the hot side begins to glow
  const port = hud.port(); node(port, `<img alt="" src="${PICTURES}dial.webp">`); hot = node(port, '<svg viewBox="0 0 432 432" aria-hidden="true"><defs><filter id="jacket-soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="13"/></filter></defs><path class="heat" filter="url(#jacket-soft)" d="M232 188 278 172 276 336 236 352z"/><path class="heat grille" d="M243 194 269 183 266 332 240 346z"/><g class="blow" fill="none" stroke-linecap="round"><path d="M262 118c50 6 92 44 98 106s-20 118-62 142"/><path d="M62 196c-36 14-48 58-36 96s36 54 62 58"/></g></svg>');
  hint = document.createElementNS('http://www.w3.org/2000/svg', 'path'); hint.setAttribute('class', 'soon'); hint.setAttribute('d', 'M0 -9 15 0 0 9'); layer.querySelector('.dial .ring').append(hint);
  // a finger that lands on the pad belongs to the picture, whose whole left half steers; an arrow ends the show of the autopilot though the large button has the keys (the frame hears both only from the surface)
  const pad = layer.querySelector('.thumbs .pad'); pad.tabIndex = -1; pad.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); surface.dispatchEvent(new PointerEvent('pointerdown', e)); }, true);
  layer.addEventListener('keydown', (e) => { if (view === 'attract' && e.code.startsWith('Arrow')) surface.dispatchEvent(new KeyboardEvent('keydown', { code: e.code, key: e.key, bubbles: true, cancelable: true })); });
  function map() { const points = []; for (let s = 0; s <= way.length; s += STEP) { const p = placeAt(way, s, 0); points.push([p.y, p.x]); } hud.map.set(points, { step: STEP, closed: false, scale: 0.86, zones: way.legs.map((l) => [l.from, Math.min(l.to ?? way.length, way.length)]) }); layer.querySelectorAll('.map .zone').forEach((z, k) => { z.style.stroke = COLOR[way.legs[k].name]; }); }
  // one word at a time over the road; a lesser one waits for nobody and is not said while a greater one stands there
  function say(text, rank, { small = '', seconds = 1.05, color = '' } = {}) { if (time < said.until && rank < said.rank) return false; said = { until: time + seconds, rank }; layer.querySelector('.call').dataset.color = color; hud.call(text, { small, seconds }); return true; }
  // What the lever should do now, or nothing (help in ride-heat.js knows). As long as it is not done the lever shows the way (chevrons, the key), and the word comes again every AGAIN seconds:
  // nobody rides on frozen without knowing what helps, and the way is shown back when it was too much. Who switches in time never sees any of it.
  function coach(state) {
    note.asked = asked; let ask = help(state, note); if (view !== 'running' || state.done) ask = ''; if (ask !== asked) { const was = asked; asked = ask; grip.dataset.push = ask === 'ease' ? 'warm' : ask; grip.toggleAttribute('data-ease', ask === 'ease'); if (ask && !(was && ask !== 'ease')) due = Math.max(due, time); if (ask) due = Math.min(due, time + 0.4); }
    if (ask) { const { goal } = note; aim = told ? aim + (goal - aim) * 0.12 : goal; grip.style.setProperty('--goal', `${(50 - 50 * aim).toFixed(1)}%`); } told = !!ask; // (where it should stand: a slot on the lever, and in it the key that goes there)
    if (ask && time >= due) { const out = note.why !== 'next', lever = state.jacket.lever, done = note.why === 'back' && (ask === 'warm' ? lever < -0.15 : lever > 0.15) ? say('Ease back', 4, { seconds: 1.1, color: 'good' }) : ask === 'ease' ? say('Ease off', 4, { small: 'Hot side too hot', seconds: 1.4, color: 'bad' }) : ask === 'cold' ? say(out ? 'Cool down' : 'Cool down now', 4, { seconds: 1.4, color: 'cold' }) : say(out ? 'Warm up' : 'Warm up now', 4, { seconds: 1.4, color: 'warm' }); if (done) due = time + AGAIN; }
  }
  const first = (name, times = 1) => (heard[name] = (heard[name] || 0) + 1) <= times;

  // screen(state, what) of the frame, and the state of the rules
  function screen(name, what, state) {
    view = name; layer.dataset.view = name; const under = layer.querySelector('.race'); if (under) under.inert = name === 'paused';
    if (name === 'start') { going = false; hud.start({ keys: KEYS, best: what.best ? `${metres(what.best)} m` : null, kept: !!pic }); if (what.focus) hud.focus(); if (pic) { pic.dataset.gone = ''; const old = pic; setTimeout(() => old.remove(), 220); cancelAnimationFrame(beat); pic = null; } }
    else if (name === 'attract') { fresh(); hud.showing(what.words); }
    else if (name === 'countdown') { if (what.lamp === 3) { if (layer.dataset.screen !== 'race') hud.race(true); if (!state || state.tick < 2) fresh(); } layer.querySelector('.call').dataset.color = ''; surface.focus({ preventScroll: true }); hud.call(`${what.lamp}`, { big: true, seconds: 0.52 }); }
    else if (name === 'running') { if (layer.dataset.screen !== 'race') hud.race(true); if (!warm || (state && state.tick < 2)) fresh(); hud.call('Go', { big: true, seconds: 0.5 }); }
    else if (name === 'paused') { going = false; hud.music(tune?.has ? tune.on : null); hud.pause({ change: false, facts: state ? [[`${metres(state.s)} m`, 'so far'], [globalThis.raceClock(Math.max(0, state.left ?? 0)), 'left']] : [] }); hud.focus(); }
    else if (name === 'done') done(what);
  }
  function fresh() { asked = ''; Object.assign(note, { called: '', asked: '', side: 0, leg: 0, why: '', entered: undefined }); due = 0; told = false; delete grip.dataset.push; grip.removeAttribute('data-ease'); warm = { desert: [0, 0], blizzard: [0, 0], volcano: [0, 0] }; heard = {}; said = { until: -1, rank: 0 }; lastClose = -9; tick = -1; chipKey = ''; hud.chips([]); hud.points(0, true); delete layer.dataset.ten; }
  // before: the best until now; isNew: longer than that. A first ride has nothing to beat: it says First score
  // what cost the most way, in one sentence
  const advice = (r) => (r.comfort < 0.6 ? 'Stay comfortable: switch sooner.' : r.falls > 2 ? 'Look further ahead: falls cost time.' : r.clean < r.climates - 3 ? 'A switch in time gives a boost.' : 'You kept your cool.');
  function done({ result: r, before, fresh: isNew }) {
    going = false; const beaten = isNew && before !== null, share = Object.entries(warm || {}).filter(([, [all]]) => all > 0.5), rows = share.map(([name, [all, good]]) => ({ name: NAME[name], value: `${Math.round((100 * good) / all)}% comfortable`, color: COLOR[name] })), of = (n, one, more) => [n, n === 1 ? one : more];
    hud.result({ time: `${metres(r.metres)} m`, score: null, best: before === null || beaten ? null : `${metres(Math.max(before, r.metres))} m`, fresh: beaten, note: isNew && before === null ? 'First score' : '', rows, words: advice(r), facts: [of(r.climates, 'climate', 'climates'), of(r.clean, 'clean switch', 'clean switches'), of(r.batteries, 'battery', 'batteries'), of(r.falls, 'fall', 'falls')] }); hud.focus(); hud.say(`${metres(r.metres)} metres`);
  }

  // every picture of a ride
  function ride({ state, me, where, hands, phase }) {
    if (['loading', 'start', 'attract', 'done'].includes(view)) return; const j = state.jacket, { leg, next, far } = where, long = next.index > leg.index ? next.from - leg.from : 300;
    hud.points(state.done ? state.score : state.s); hud.speed(me.speed * 3.6); hud.steer(state.steer); hud.clock(Math.max(0, state.left ?? 0)); hud.lap('', '', clamp((me.s - leg.from) / long), NAME[leg.name]); hud.map.at(me.s, me.road, []); layer.style.setProperty('--here', COLOR[leg.name]);
    const feels = state.feels; stands = j.lever; layer.dataset.feels = feels; if (!!state.down !== layer.hasAttribute('data-down')) layer.toggleAttribute('data-down', !!state.down); hud.gauge({ value: onDial(j.body), word: feels === 'hot' ? 'Too hot' : feels === 'cold' ? 'Too cold' : 'Comfortable', tone: feels === 'good' ? 'good' : 'bad' });
    // the lever shows what the rules have; while a hand moves it, what the hand asks for
    const v = phase === 'running' && hands.touched ? lever() : j.lever, y = (x) => `${(50 - 50 * clamp(x, -1, 1)).toFixed(2)}%`; grip.style.setProperty('--at', y(v)); grip.style.setProperty('--air', y(j.air / (j.air < 0 ? 0.73 : 0.54))); grip.style.setProperty('--much', Math.abs(v).toFixed(3)); grip.dataset.side = v > 0.03 ? 'warm' : v < -0.03 ? 'cold' : ''; const now = `${Math.round(100 * v)}`; if (grip.getAttribute('aria-valuenow') !== now) { grip.setAttribute('aria-valuenow', now); grip.setAttribute('aria-valuetext', v > 0.03 ? `Warm ${now}` : v < -0.03 ? `Cold ${-now}` : 'Off'); }
    const glow = clamp((j.hot - 0.25) / 0.75), blow = Math.abs(j.air) / 0.6; hot.style.setProperty('--hot', glow.toFixed(3)); hot.style.setProperty('--blow', clamp(blow).toFixed(3)); hot.dataset.side = j.air < 0 ? 'cold' : 'warm';
    const early = leg.index === 0; blew = early ? 1 : Math.max(0, blew - 0.02); hint.style.opacity = blew.toFixed(2); { const a = ((128 + 122 * (onDial(clamp(state.soon ?? 0, -1, 1)) + 1)) * Math.PI) / 180, R = 138; hint.setAttribute('transform', `translate(${(185 + R * Math.cos(a)).toFixed(1)} ${(141 + R * Math.sin(a)).toFixed(1)}) rotate(${((a * 180) / Math.PI + 180).toFixed(1)})`); }
    const chips = [], away = Math.round(far / 10) * 10; if (far < 300 && far > 4) { chips.push({ calm: true, text: `${NAME[next.name]} ${away} m` }); layer.style.setProperty('--next', COLOR[next.name]); } if (state.overheated) chips.push({ text: 'Hot side too hot' }); coach(state); const key = chips.map((c) => c.text).join('~'); if (key !== chipKey) { chipKey = key; hud.chips(chips); }
    if (state.left < 10 && view === 'running') layer.dataset.ten = ''; else delete layer.dataset.ten;
    if (warm && state.tick > tick) { if (tick >= 0 && state.tick - tick < 60) { const w = warm[leg.name], dt = (state.tick - tick) / 120; w[0] += dt; if (feels === 'good') w[1] += dt; } tick = state.tick; }
  }
  // what the rules say, in one word (the dial says how one feels; the call says what to do, unless the lever is there already)
  function event(e) {
    switch (e.type) {
      case 'ahead': if (first('ahead', 3)) say(`${NAME[e.climate]} ahead`, 3, { seconds: 1.3, color: e.climate }); break;
      case 'switch': note.called = e.to; break; // (said by coach)
      case 'clean': say('Clean switch', 2, { small: e.row > 1 ? `${e.row} in a row` : '', seconds: 1.1, color: 'good' }); break;
      case 'hot': if (stands < -0.4 && first('hot', 2)) say('Too hot', 2, { color: 'warm' }); break;
      case 'cold': if (stands > 0.35 && first('cold', 2)) say('Too cold', 2, { color: 'cold' }); break;
      case 'overheat': break; // (the plate says so, and coach what to do, if there is something to do)
      case 'close': if (time - lastClose > 5) { lastClose = time; say('Near miss', 0, { seconds: 0.7 }); } break;
      case 'up': say('Back on', 2, { seconds: 0.8 }); break;
      case 'last': say('Last stretch', 3, { seconds: 1.3 }); break;
      case 'record': if (first('record')) say('Past your best', 2, { seconds: 1.3, color: 'good' }); break;
      case 'time': say('Time', 5, { seconds: 1.5 }); break;
      default: }
  }
  return { screen, ride, event, go, battery() { if (first('battery')) say('Fresh battery', 1, { small: 'Full power', color: 'good' }); hot.classList.remove('charged'); void hot.getBoundingClientRect(); hot.classList.add('charged'); }, tick(dt) { time += dt; if (loud !== sound()) hud.sound(loud = sound()); if (!pic) hud.tick(dt); }, course(next) { way = next; map(); },
    loading(share) { most = Math.max(most, Math.min(1, share)); hud.loading(most); },
    get hud() { return hud; }, get asks() { return asked; },
    // the share of the picture, from below, that the thumbs' place takes on an upright phone
    get below() { return hud.layout === 'tall' ? layer.querySelector('.apron').offsetHeight / innerHeight || 0.36 : 0; }, get layout() { return hud.layout; }, get view() { return view; }, get going() { return going; }, dispose() { live = false; cancelAnimationFrame(beat); if (!pic?.closest('[data-leaving]')) pic?.remove(); hud.dispose(); }  };
}

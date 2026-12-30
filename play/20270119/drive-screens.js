// FULL THROTTLE (drive) and the race interface (race-hud.js, version A): the only file of the game that speaks to it. What the interface lacks stands here too:
// the picture while the game loads, the camera button of a phone, the line that says who drives. tools/studio-play-20270119/drive.md, "What stands on the screen"
import './race-hud.js';
import { createDial } from './drive-dial.js';
import { TEAMS, YOU } from './drive-field.js';

const SHEETS = ['race-hud.css', 'drive.css'].map((name) => new URL(name, import.meta.url).href), PICTURES = new URL('../../assets/play/20270122/drive/', import.meta.url).href;
globalThis.RACE_GAMES.driveTime ||= { ...globalThis.RACE_GAMES.drive, about: 'Three laps alone. Beat the ghost of your own best lap.', first: 'time' };
const clock = (t, places = 3) => globalThis.raceClock(t, places), short = (t) => `${t.toFixed(3)} s`, sign = (t, places = 2) => `${t < 0 ? '-' : '+'}${Math.abs(t).toFixed(places)}`;
export const timeOf = (score) => (100000 - score) / 1000; // TIME ATTACK keeps thousandths of a second under a hundred seconds

const sheet = (href) => { const there = [...document.styleSheets].some((s) => s.href === href); if (there) return Promise.resolve(); return new Promise((yes) => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; link.dataset.play = 'drive'; link.onload = link.onerror = () => yes(); document.head.append(link); }); };
export const loadSheets = () => Promise.all(SHEETS.map(sheet));

// The picture while it loads: a still of the start, the name, a bar that tells the truth.
export function createLoading(root, { reduced = false } = {}) {
  const el = document.createElement('div'); el.className = 'drive-load'; el.innerHTML = `<div class="pic" style="background-image:url('${PICTURES}load.webp')"></div><div class="dark"></div><div class="words">${globalThis.raceTitle(globalThis.RACE_GAMES.drive)}<div class="bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>`; root.append(el); const bar = el.querySelector('.bar'), fill = el.querySelector('i'); let most = 0;
  return { el, set(share) { most = Math.max(most, Math.min(1, share)); fill.style.transform = `scaleX(${most.toFixed(3)})`; bar.setAttribute('aria-valuenow', Math.round(most * 100)); }, gone() { if (!el.isConnected) return; if (reduced) { el.remove(); return; } el.dataset.gone = ''; setTimeout(() => el.remove(), 420); }, remove() { el.remove(); } };
}

// act: ctx.act. tune: ctx.music (its switch stands in the pause). best(mode): ctx.best.get. want: what the game gives and takes { touch(), camera() }.
export function createScreens({ root, act, tune = null, best, reduced, want, sound }) {
  let hud = null, dial = null, mode = null, going = false, wasPlace = null, chipKey = '', wrongShown = false, view = 'start', tag = null, extra = null, course = null;
  const on = (what, value) => { switch (what) { case 'start': case 'again': go(what); break; case 'mode': act.mode(value); break; case 'resume': act.resume(); break; case 'pause': act.pause(); break; case 'modes': act.menu(); break; case 'sound': act.sound(!sound()); hud.sound(sound()); break; case 'music': act.music(!tune.on); hud.music(tune.on); break; case 'project': act.project(); break; case 'back': act.back(); break; default: } };
  // the large button: the bands of colour cross the picture, and behind them the game begins
  function go(what = 'start') { if (going) return true; if (reduced()) { act.start(); return true; } going = true; hud.pressed(what); hud.sweep(() => { going = false; act.start(); }); return true; }
  function make(next) {
    if (hud && mode === next) return; hud?.dispose(); tag?.remove(); tag = null; mode = next; chipKey = hinted = ''; wasPlace = null; hud = globalThis.createRaceHud(root, { game: next === 'time' ? 'driveTime' : 'drive', reduced: reduced(), on }); hud.el.dataset.game = 'drive'; dial = createDial(hud.port(), { still: reduced }); hud.sound(sound()); hud.map.set(course.points, { step: course.step, closed: true, scale: 1.35 });
    extra = document.createElement('div'); extra.className = 'drive-touch'; extra.innerHTML = '<button type="button" aria-label="Change camera"><svg viewBox="0 0 24 24"><path d="M3 7.500h4l1.800-2.500h6.400L17 7.500h4v11.500H3z"/><circle cx="12" cy="13" r="3.600"/></svg></button>'; extra.querySelector('button').addEventListener('click', () => want.camera()); hud.el.append(extra);
  }
  const pads = () => { hud.el.toggleAttribute('data-touch', want.touch()); };
  function start({ focus }) {
    const place = best('race'), lap = best('time'); going = false; hud.start({ mode, modes: [{ value: 'race', label: 'Race', note: 'Three laps, five rivals', picture: `${PICTURES}race.webp`, best: place ? place.toLocaleString('en-US') : null }, { value: 'time', label: 'Time attack', note: 'You against your ghost', picture: `${PICTURES}time.webp`, best: lap ? short(timeOf(lap)) : null }],
      keys: want.touch() ? [] : [[['↑'], 'Throttle'], [['↓'], 'Brake'], [['←', '→'], 'Steer'], [['Mouse'], 'Hold and move'], [['C'], 'Camera'], [['L'], 'Line']] }); hud.free(); if (focus) hud.focus();
  }
  // screen(state, what) of the frame
  function screen(state, what) {
    view = state; make(what.mode ?? mode ?? 'race'); pads(); if (state !== 'running') hud.el.removeAttribute('data-home'); const under = hud.el.querySelector('.race'); if (under) under.inert = state === 'paused'; // (the thumbs' places lie under the pause)
    hud.freeze(state !== 'running'); tag?.remove(); tag = null; if (state !== 'attract') hud.el.removeAttribute('data-show'); if (state !== 'running' && state !== 'countdown') hint('');
    if (state === 'start') start(what);
    else if (state === 'attract') { hud.race(true); hud.el.dataset.show = ''; tag = document.createElement('div'); tag.className = 'drive-tag'; tag.innerHTML = `<b class="up">${what.words}</b><span class="up">${want.touch() ? 'Touch to play' : 'Press any key to play'}</span>`; hud.el.append(tag); wasPlace = null; }
    else if (state === 'countdown') { if (what.lamp === 3) { hud.race(true); hud.drop(); if (what.fresh) { wasPlace = null; wrongShown = false; } } hud.call(`${what.lamp}`, { big: true, seconds: 0.52 }); }
    else if (state === 'running') { if (hud.el.dataset.screen !== 'race') hud.race(true); hud.call('Go', { big: true, seconds: 0.55 }); }
    else if (state === 'paused') { going = false; hud.music(tune?.has ? tune.on : null); hud.pause({ facts: what.facts }); hud.plan(course.points, what.s, what.rivals, { step: course.step, closed: true }); hud.focus(); }
    else if (state === 'done') { going = false; const { result: r, before, fresh, words } = what, first = !!what.first || (fresh && before === null); hud.drop(); const section = hud.result({ ...(r.mode === 'time' ? timeResult : raceResult)(r, before, fresh && !first), note: first ? (r.mode === 'time' ? 'First time' : 'First score') : '' }); const line = document.createElement('p'); line.className = `drive-word${r.mode === 'time' ? ' is-time' : ''}`; line.textContent = words.text ?? words; section.append(line); hud.say(''); hud.focus(); }
  }
  const color = (name) => (name === 'YOU' ? YOU : TEAMS.find((one) => one.name === name)?.color || '#fff'), nice = (name) => (name === 'YOU' ? 'You' : name);
  const raceResult = (r, before, fresh) => ({ title: r.place, score: r.score, best: before, fresh, rows: r.rows.map((one, k) => ({ place: k + 1, name: nice(one.name), value: one.value, color: color(one.name), me: one.name === 'YOU' })), facts: [[r.time === null ? (r.ended === 'idle' ? 'No start' : 'Not home') : clock(r.time, 1), 'race'], [r.best === null ? '-' : clock(r.best, 2), 'best lap'], [r.skills.toLocaleString('en-US'), 'skill points']], again: 'Race again' });
  const timeResult = (r, before, fresh) => ({ time: r.best === null ? 'No lap' : clock(r.best, 3), score: null, best: before === null ? null : clock(timeOf(before), 3), fresh, rows: r.laps.map((t, k) => ({ place: k + 1, name: `Lap ${k + 1}`, value: clock(t, 3), add: k && Number.isFinite(t) ? sign(t - r.laps[0]) : '', color: t === r.best ? YOU : 'rgba(255,255,255,.5)', me: t === r.best })), facts: r.first !== null && r.best !== null ? [[sign(r.best - r.first, 3), 'to the ghost']] : [], again: 'Drive again' });
  // every frame of a race. now: figures the game has worked out
  function race(now) {
    dial.set(now); hud.pedals(now.throttle, now.brake); hud.steer(now.steer); hud.lap(now.lap, now.laps, now.share, 'Lap'); hud.clock(now.time); if (now.place !== null) { hud.place(now.place, now.of); wasPlace = now.place; } hud.map.at(now.s, now.heading, now.rivals); hud.tags(now.tags); const key = now.chips.map((c) => `${c.text}|${c.calm ? 1 : 0}`).join('~'); if (key !== chipKey) { chipKey = key; hud.chips(now.chips); }
    if (now.wrong && !wrongShown) hud.call('Wrong way', { small: 'Turn round', seconds: 1.6 }); wrongShown = now.wrong;
  }
  let hinted = ''; const hint = (text) => { if (text === hinted || !hud) return; hinted = text; hud.tell(text); }; // (a word beside the plates, as the other races have it)
  // what the rules say in one word
  function event(e) {
    if (e.type === 'skill') hud.skill(e.name, e.points, { hold: 2.85 }); else if (e.type === 'bank') hud.bank(); else if (e.type === 'lost') hud.drop();
    else if (e.type === 'last') hud.call('Final lap', { seconds: 1.2 }); else if (e.type === 'back') hud.call('Back on track', { seconds: 1.0 });
    else if (e.type === 'lap' && mode === 'time' && e.left > 0) hud.call(clock(e.time, 3), { small: e.delta === null ? (e.best ? 'First lap' : '') : sign(e.delta, 3), seconds: 1.4 }); else if (e.type === 'finish') { hud.el.dataset.home = ''; hud.call(e.how === 'finished' ? 'Finish' : e.how === 'idle' ? 'No start' : 'Time is up', { small: '', seconds: 1.5 }); }
  }
  // the rows of the result again, when another car has come home behind it: only what is new is written, and it comes in with a short move
  function board(rows, words, still) {
    const drawn = hud?.el.querySelectorAll('.end .board .row') || []; if (drawn.length !== rows.length) return;
    rows.forEach((one, k) => { const el = drawn[k], who = el.querySelector('span:not(.p)'), value = el.querySelector('b'); if (who.textContent !== nice(one.name)) { who.textContent = nice(one.name); el.style.setProperty('--c', color(one.name)); } if (value.textContent !== one.value) { value.textContent = one.value; if (!still) value.animate([{ opacity: 0, transform: 'translateX(12px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }); } });
    const line = hud.el.querySelector('.end .drive-word'); if (words && line && line.textContent !== words) line.textContent = words;
  }
  return { screen, race, hint, event, go, board, pads, tick(dt) { hud?.tick(dt); dial?.tick(dt); }, course(points, step) { course = { points, step }; }, get hud() { return hud; }, get layout() { return hud?.layout || 'wide'; }, get mode() { return mode; }, get view() { return view; }, get going() { return going; }, dispose() { hud?.dispose(); tag?.remove(); hud = dial = null; } };
}

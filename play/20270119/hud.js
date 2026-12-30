// What stands between the visitor and a play: the surface for the fingers, the curtain, the spoken words, who has the keys, one call for each state.
// Its look: version A (look-a.js; names.js says with which parts), a skin of the game's own, or none (look: 'race'). How a play asks for what: tools/studio-play-20270119/interface.md
import { nameOf } from './names.js';

export const STANDING = Object.freeze(['loading', 'start', 'attract', 'paused', 'done', 'failed']);
const make = (tag, name, more = {}) => { const el = document.createElement(tag); if (name) el.className = name; for (const [key, value] of Object.entries(more)) if (key === 'text') el.textContent = value; else if (value !== undefined && value !== null) el.setAttribute(key, value); return el; };
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value)), thousands = (value) => (typeof value === 'number' ? Math.round(value).toLocaleString('en-US') : value ?? '');
// What nothing covers, from the left, top, right and bottom edge (interface.md, part 4). A game's own: names.js, clear
const CLEAR = { running: { wide: [62, 200, 62, 200], tall: [0, 204, 0, 240], low: [0, 90, 0, 84] }, start: { wide: [620, 100, 40, 240], tall: [0, 250, 0, 330], low: [360, 60, 20, 130] }, done: { wide: [760, 235, 40, 145], tall: [0, 130, 0, 434], low: [420, 66, 20, 90] } };

/* ---------- what is fetched ---------- */
const sheets = new Map(), url = (file) => new URL(`./${file}`, import.meta.url).href;
export function loadSheet(file = 'hud.css') {
  if (!sheets.has(file)) sheets.set(file, new Promise((resolve) => { const link = make('link', '', { rel: 'stylesheet', href: url(file) }); link.onload = () => resolve(true); link.onerror = () => { sheets.delete(file); link.remove(); resolve(false); }; document.head.append(link); }));
  return sheets.get(file);
}
// version A with the parts this game needs
async function loadA(name) {
  const race = name.needs === 'race', hands = !race || name.hands, [a, controls, parts, more] = await Promise.all([import('./look-a.js'), hands ? import('./hud-controls.js') : null, hands ? import('./look-a-play.js') : null, race ? import('./race-hud.js') : name.kind === 'line' ? import('./look-a-map.js') : null, loadSheet('look-a.css'), hands ? loadSheet('look-a-play.css') : null, race ? loadSheet('race-hud.css') : null]);
  return { ...a, ...controls, ...parts, ...more };
}
// before a play stands there: its look. (A skin that does not come is replaced by version A)
export async function loadLook(play) {
  const name = nameOf(play.key, play.title, play.line); if (play.look === 'race') return { name, own: true };
  if (name.skin) try { return { name, skin: await import(url(name.skin)) }; } catch (error) { console.warn('[play] its own interface did not come', error); }
  return { name, a: await loadA(name) };
}

// about: the game is about sound: muted, its Sound button says so. act: what the buttons do. cue(name): a sound of the machine. best(mode): its best score or null.
export async function createHud({ parent = document.body, title, line: rule = '', look: given = null, sound, music = () => null, about = false, reduced = () => false, cue = () => {}, best = () => null, act }) {
  const { name, skin: module = null, own = false } = given || { name: nameOf('', title, rule) }; let { a = null } = given || {};
  const root = make('div', 'play-hud', { role: 'region', 'aria-label': title, 'data-state': 'loading', 'data-standing': '', 'data-play': name.key, 'data-by': matchMedia('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'mouse' }), /* (data-by: what one plays with, input.js; no key is named to a finger) */ surface = make('div', 'play-surface', { tabindex: '0', role: 'application' }), curtain = make('div', 'play-curtain', { 'aria-hidden': 'true' }), live = make('p', 'play-live', { role: 'status', 'aria-live': 'polite' });
  root.style.setProperty('--accent', name.accent.color); root.style.setProperty('--on-accent', name.accent.on); if (own) root.dataset.look = 'race'; root.append(surface, curtain, live);

  // The page behind is out of reach while a play is open.
  const behind = [...parent.children].filter((el) => !el.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)), focused = document.activeElement, ringed = !!focused?.matches?.(':focus-visible');
  parent.append(root); for (const el of behind) el.inert = true; document.documentElement.classList.add('studio-playing');

  let look = null, parts = {}, skin = null, tools = null, input = null, state = 'loading', guarded = 0, quiet = false, gone = false, said = '', sayTimer = 0, told = 0, area = null, busy = false;
  let face = null; root.addEventListener('play-face', (event) => { face = event.detail; }); // (race-hud.js, made by the game itself: whoever waits for the interface waits for it too)
  let shown = null, lampRow = null, modes = null, mode = null, setting = [], figure = null, keys = null, share = 0, offer = null, entered = false, thumbs = null;
  const writes = new Map(), added = [], later = (key, write) => writes.set(key, write); // (written at the end of the frame, only what changed)

  function say(text) { if (!text || text === said || quiet) return; said = text; clearTimeout(sayTimer); live.textContent = ''; sayTimer = setTimeout(() => { live.textContent = text; sayTimer = setTimeout(() => { said = ''; }, 1500); }, 60); }
  const guard = (seconds) => { guarded = seconds; root.toggleAttribute('data-guarded', seconds > 0); };
  const score = (value) => (figure ? figure(value) : thousands(value)); // (a play whose score is a time shows it as one: figure(score) => '37.18')

  /* ---------- version A ---------- */
  function build() {
    look = a.createLook(root, { game: name.key, name, reduced, on: press, speak: say }); if (a.addRace && name.needs === 'race') a.addRace(look, { pads: false, on: (what, value) => { if (what === 'input') thumbs?.(value); } }); else if (a.addMap) a.addMap(look);
    parts = { ...a.addPlay?.(look), look, map: look.map }; for (const key of ['tags', 'chips', 'tell', 'call', 'share', 'faults', 'plates', 'figure', 'points', 'place', 'lap', 'clock', 'plan', 'skill', 'bank', 'drop', 'freeze', 'speed', 'pedals', 'steer', 'lever', 'gauge', 'port', 'dial']) if (look[key]) parts[key] = look[key];
    if (a.createControls) tools = a.createControls({ look, parts, input: () => input, cue, later, state: () => state, changed: () => { area = null; } }); look.sound(sound(), about); root.insertBefore(live, null); shows = false; look.kit.main.hidden = name.first !== 'place'; // (what a play never uses is not there: parts.points, clock, figure and the display show it)
  }
  // the buttons of the screens, by their data-do
  function press(what, value, name) {
    if (guarded || (busy && !['back', 'sound', 'music', 'project'].includes(what))) return;
    if (what === 'sound') { act.sound(!sound()); paintSound(); return; } if (what === 'music') { act.music(!music()); paintSound(); return; }
    if (what === 'offer') { offer?.(); return; }
    ({ start: act.start, again: act.start, resume: act.resume, pause: act.pause, modes: act.menu, mode: () => act.mode(value), setting: () => act.setting(value, name), project: act.project, back: act.back, retry: act.retry })[what]?.();
  }
  // a mouse or a finger on a button leaves the keys with the play; only Tab moves them. (A play's own buttons are heard by their press)
  root.addEventListener('mousedown', (event) => { if (event.target.closest('button, a, [role="slider"], [role="radio"], .play-control')) event.preventDefault(); });
  root.addEventListener('pointerdown', (event) => { const one = event.target.closest('button'); if (one && !one.disabled && one.dataset.do && !guarded) cue('press'); }, true);
  // arrow keys in tiles, a pause, a result; Enter on the chosen tile starts it
  root.addEventListener('keydown', (event) => { if (event.code === 'Enter' && state === 'start' && event.target.matches('[role="radio"][aria-checked="true"]')) { event.preventDefault(); hud.press(); return; } const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.code], group = step && event.target.closest?.('[role=radiogroup],.list,.again'); if (!group || guarded) return; event.preventDefault(); const all = [...group.querySelectorAll('button')], next = all[(all.indexOf(event.target) + step + all.length) % all.length]; next.focus({ preventScroll: true }); if (next.role) press(next.dataset.do, next.dataset.value, next.dataset.name); });
  function paintSound() { look?.sound(sound(), about); look?.music(music()); skin?.sound?.(sound()); root.dataset.sound = sound() ? 'on' : 'off'; }

  /* ---------- the figure that counts, and how far one is ---------- */
  const spoken = (what) => what.label || [what.word, what.before, what.big !== undefined && what.big !== '' ? (typeof what.big === 'number' ? `Score ${thousands(what.big)}` : what.big) : '', what.small, what.under, ...[what.plate].flat(), what.up, ...[what.glass ?? what.down].flat()].filter((one) => one !== undefined && one !== null && one !== '').map(thousands).join(', ');
  let shows = false;
  function paintScreen() {
    if (skin) { skin.show?.(shown); return; } if (!look) return;
    const what = shown, place = typeof what?.big === 'string' && /^(\d+)(ST|ND|RD|TH)$/i.exec(what.big); if (!what) { if (shows) { look.kit.main.hidden = true; look.plates('', '', ''); shows = false; } return; } shows = true; look.kit.main.hidden = false;
    const { plate = what.up, glass = what.down } = what, [one, two] = [plate].flat(), turn = typeof plate === 'string' && /^(.*\D) (\S*\d\S*)$/.exec(plate); // ('LAP 1/3': a word and its figure)
    if (what.place !== undefined || (place && name.first === 'place')) look.place(what.place ?? +place[1], what.of); else if (typeof what.big === 'number' && !what.small && name.first !== 'place') { look.number(); look.points(what.big); } else look.figure(what.big ?? what.word ?? '', what.small, what.under);
    look.plates(...(two !== undefined ? [one, thousands(two)] : turn ? [turn[1], turn[2]] : ['', thousands(one)]), Array.isArray(glass) ? glass : thousands(glass)); if (what.share !== undefined) look.share(what.share, what.parts); if (what.chips) look.chips(what.chips); if (what.tell !== undefined) look.tell(...[what.tell].flat()); look.label(spoken(what));
  }
  function paintLamps() { if (!look) return; if (!lampRow) { look.share(null); return; } look.share(lampRow.share, lampRow.count); look.faults(lampRow.hits, lampRow.count); look.kit.way.setAttribute('role', 'img'); look.kit.way.setAttribute('aria-label', `${lampRow.label}: ${Math.round(100 * lampRow.share)} percent`); }
  // How far one is: the thin line under the figure. Empty with every new start.
  function lamps({ label = 'Progress', count = 0 } = {}) {
    lampRow = { label, count, share: 0, hits: [], set(value) { value = clamp(value); if (value === lampRow.share) return; const n = count || 40; if (Math.floor(value * n + 1e-6) > Math.floor(lampRow.share * n + 1e-6) && state === 'running') cue('tick', { gain: 0.5 }); const seen = Math.round(value * 200) !== Math.round(lampRow.share * 200) || value === 1; lampRow.share = value; if (seen) later('lamps', paintLamps); },
      hit(at = lampRow.share) { lampRow.hits.push(clamp(at, 0, 0.9999)); later('lamps', paintLamps); }, clear() { lampRow.share = 0; lampRow.hits = []; later('lamps', paintLamps); }, remove() { lampRow = null; later('lamps', paintLamps); } };
    later('lamps', paintLamps); return lampRow;
  }

  /* ---------- the states ---------- */
  function turn(next) { state = next; root.dataset.state = next; root.toggleAttribute('data-standing', STANDING.includes(next)); root.setAttribute('aria-busy', String(next === 'loading')); surface.tabIndex = STANDING.includes(next) ? -1 : 0; area = null; } // (while a screen stands, Tab goes round its buttons, not over the picture)
  const list = () => (modes || []).map((one) => { const top = best(one.value); return { value: one.value, label: one.label, note: one.note || '', picture: one.picture || '', best: top === null ? null : (one.figure || score)(top) }; }), choice = () => (setting.length > 1 ? setting : setting[0] || null);
  // the keys, from the controls themselves, unless the play says them
  const hints = () => keys ?? [...(tools?.controls.values() || [])].filter((c) => !c.el.hidden && c.el.querySelector('kbd')).slice(0, 4).map((c) => [[...c.el.querySelectorAll('kbd')].map((k) => k.textContent), c.name]);
  // what a start screen shows; loading: not ready yet
  function begin({ loading = null, best: value = null } = {}) {
    const all = { modes: list(), mode, best: value === null ? null : score(value), about: rule, keys: hints(), setting: choice(), loading };
    if (loading !== null || !look.refresh(all)) { const at = document.activeElement; look.start({ ...all, kept: entered }); if (document.activeElement !== at) (at.isConnected ? at : look.el.querySelector(`[data-do="${at.dataset.do}"]${at.dataset.name ? `[data-name="${at.dataset.name}"]` : ''}[aria-checked="true"]`) || look).focus(); } entered = true; look.showing('');
  }
  const facts = (board) => board.facts || [...(Number.isFinite(board.score) ? [[score(board.score), figure ? 'Time' : 'Score']] : []), ...(lampRow ? [[`${Math.round(100 * lampRow.share)}%`, lampRow.label]] : []), ...(board.best !== null && board.best !== undefined ? [[score(board.best), 'Best']] : [])];

  // What is free of version A: from the table, or, on an upright phone before and after a game, what its words leave
  function measured({ width, height }) {
    const stand = ['loading', 'start', 'attract'].includes(state) ? 'start' : state === 'done' ? 'done' : 'running'; look.resize(); if (stand === 'running' && look.free) return look.free();
    const kind = look.layout, unit = kind === 'wide' ? parseFloat(look.el.style.getPropertyValue('--base')) || 1 : 1, tall = kind === 'tall', rows = setting.find((row) => row.face), s = getComputedStyle(root), inset = (side) => parseFloat(s.getPropertyValue(`--safe-${side}`)) || 0, own = stand === 'running' && name.clear;
    const [l, t, r, b] = (stand === 'done' && look.el.matches('.tight.low') ? [380, 66, 20, 90] : (own || CLEAR[stand])[kind]).map((v, k) => (v + (v === 330 && setting.length ? 70 : 0) + (stand === 'start' && rows?.face.clear[kind][k] || 0) - (k === 3 && v === 292 && stand === 'running' && look.el.matches('.tight.tall') ? 46 : 0) + (k === 1 && tall ? look.lower : 0)) * unit);
    const x = l + inset('l'), between = tall && stand !== 'running' && !(stand === 'start' && rows) && look.between(), [y, to] = between || [t + inset('t'), height - b - inset('b')]; return { x, y, width: Math.max(80, width - x - r - inset('r')), height: Math.max(80, to - y) };
  }

  const nothing = () => { throw new Error('This play has no controls of the frame: it draws its own interface, or names.js needs `hands` for it.'); };
  const hud = {
    root, surface, say, name, get look() { return look; }, get skin() { return skin; }, get face() { return look || face; }, get parts() { return parts; }, get controls() { return tools?.controls || new Map(); }, get state() { return state; }, set onThumbs(f) { thumbs = f || null; look?.pads?.(!!f); }, get onThumbs() { return thumbs; },
    button: (o) => (tools ? tools.button(o) : nothing()), switch: (o) => (tools ? tools.switch(o) : nothing()), slider: (o) => (tools ? tools.slider(o) : nothing()), gauge: (o) => (tools ? tools.gauge(o) : nothing()), custom: (el, o) => (tools ? tools.custom(el, o) : nothing()), lamps,
    // A word while one plays, spoken too: a small plate at the side. kind: 'miss', 'good' or none
    flash(text, { seconds = 1.6, kind = '', speak = true } = {}) { if (quiet && text) return; told = text ? seconds : 0; if (skin) skin.flash?.(text, { kind, seconds }); else look?.tell(text, kind === 'miss' ? 'bad' : kind); if (text && speak) say(text); },
    // What stands large in the corner while it runs (interface.md, part 3), or null. (up, down: older names of plate, glass)
    display: { set(what) { if (what === shown) return; shown = what; later('screen', paintScreen); }, get what() { return shown; } },
    miss(at) { lampRow?.hit(at); },
    keys(rows) { keys = rows; }, // [[['Q', 'A'], 'P'], ...]: what the start screen says about the keys
    style(css) { const el = make('style', '', { text: css }); root.append(el); added.push(el); return el; }, // (the play's own; it goes with the play)
    deck() {}, sign() {}, title(text) { root.setAttribute('aria-label', text); title = text; }, line(text) { rule = text || name.about; surface.setAttribute('aria-label', `${title}. ${rule}`); },

    /* ---------- the frame's: one call for each state ---------- */
    set quiet(value) { quiet = !!value; if (quiet) hud.flash(''); }, get quiet() { return quiet; }, set pausable(value) { root.toggleAttribute('data-pausable', !!value); const b = look?.el.querySelector('.tools [data-do="pause"]'); if (b) b.hidden = !value; },
    modes(all, value) { modes = all?.length ? all : null; mode = value; }, mode(value) { mode = value; root.dataset.mode = value || ''; look?.mode(value); }, figure(fn) { figure = fn || null; }, setting(rows) { setting = rows; },
    list, choice,
    loading() { turn('loading'); share = 0; entered = false; if (look) begin({ loading: 0 }); skin?.screen?.('loading', { share: 0 }); },
    progress(value) { share = clamp(value); if (state !== 'loading') return; look?.loading(share); skin?.screen?.('loading', { share }); },
    // before every go: nothing left over from the last one
    fresh() { lampRow?.clear(); hud.flash(''); look?.quiet(); shown = null; later('screen', paintScreen); if (look) { look.points(0, true); look.kit.main.hidden = name.first !== 'place'; parts.drop?.(); } },
    start({ best: value = null, focus = true } = {}) { turn('start'); if (look) { begin({ best: value }); if (focus) look.focus(); } if (focus) say(value === null ? rule : `${rule} Your best: ${score(value)}.`); },
    attract(words) { turn('attract'); look?.showing(words); },
    // n: 3, 2, 1. again: after a pause
    countdown(n) { if (state !== 'countdown') { const again = state === 'paused'; turn('countdown'); look?.race(true, { entering: !again, pausable: root.hasAttribute('data-pausable') }); say('Get ready'); surface.focus({ preventScroll: true }); } look?.call(`${n}`, { big: true, seconds: 0.52, speak: false }); },
    playing({ word = false } = {}) { const from = state; turn('running'); if (look && from !== 'countdown') look.race(true, { entering: from !== 'paused', pausable: root.hasAttribute('data-pausable') }); if (word && from === 'countdown') look?.call('Go', { big: true, seconds: 0.55, speak: false }); const at = document.activeElement; if (!root.contains(at) || !at.closest('.hands, .chords, .neck')) surface.focus({ preventScroll: true }); },
    paused(board = {}) { turn('paused'); if (look) { look.kit.race.hidden = true; look.quiet(); look.music(music()); look.pause({ facts: facts(board), change: modes?.length > 1 || !!setting.length }); look.focus(); } say('Paused'); },
    // text, detail: how it went; before: the best until now; fresh: a new best; the rest: interface.md, part 3
    result({ text = '', detail = '', word = 'Done', head = null, score: value = null, before = null, fresh = false, rows = [], facts: more = [], up, down, offer: other = null }) {
      turn('done'); offer = other?.run || null; const beat = fresh && before !== null, words = [text, detail].filter(Boolean).join(' '), full = value === null ? '' : `${figure ? '' : 'Score '}${score(value)}${beat ? `. Your last best: ${score(before)}` : before !== null ? `. Your best: ${score(Math.max(before, value))}` : ''}`;
      if (look) { const extra = /\d/.test(`${up ?? ''}${down ?? ''}`) ? [/^[\d.,:+-]/.test(`${up}`) || down === undefined ? [thousands(up), thousands(down)] : [thousands(down), thousands(up)]] : [], main = head ?? (value === null ? word : figure ? figure(value) : value);
        look.result({ time: main, score: head !== null && value !== null && !figure ? value : null, note: beat ? '' : fresh ? `First ${figure ? 'time' : 'score'}` : '', fresh: beat, best: before === null || beat ? null : score(Math.max(before, value ?? before)), rows, facts: [...more, ...extra], words, offer: other?.label, change: modes?.length > 1 || !!setting.length }); look.focus(); }
      guard(0.45); say([beat ? 'New best.' : '', head !== null && !full.startsWith(head) ? `${head}.` : '', full ? `${full}.` : '', words].filter(Boolean).join(' ')); // (guard: a finger that was still tapping a control must not press what comes up under it)
    },
    async fail(text = 'This one could not be loaded.') {
      turn('failed'); delete root.dataset.look; look?.quiet?.(); say(text);
      let last = null; const beat = (now) => { if (gone || state !== 'failed') return; const real = last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now; if (look) look.tick(real); else skin?.tick?.(real); if (!look?.still) requestAnimationFrame(beat); }; requestAnimationFrame(beat); // (a broken game may have no clock left: this screen brings its own)
      if (skin?.screen && !skin.broken) try { skin.screen('failed', { text }); return; } catch { skin.broken = true; }
      if (!look) try { a ||= await loadA(name); if (gone || state !== 'failed') return; build(); } catch { return; }
      look.kit.race.hidden = true; look.pause({ head: 'Out of order', words: text, items: [['retry', 'Try again'], ['project', 'Open project'], ['back', 'Back to the arcade']] }); look.focus();
    },
    busy(value) { busy = !!value; const b = look?.button; if (b) b.disabled = busy; },
    // Enter or Space on a standing screen
    press() { if (guarded || busy) return; if (skin && !skin.broken) { skin.press?.(state); return; } const b = look?.button; if (b && !b.disabled) { cue('press'); press(b.dataset.do); } },
    // the answer to a press of the large button, then the bands of colour: run() while they cover the picture
    sweep(what, run) { if (!look || reduced()) { run(); return; } look.pressed(what); look.sweep(run); },
    curtain(on, seconds = 0.22) { curtain.style.transition = seconds ? `opacity ${seconds}s linear` : 'none'; /* (none also ends one that is under way) */ curtain.classList.toggle('is-on', on); return seconds ? new Promise((resolve) => setTimeout(resolve, seconds * 1000 + 30)) : Promise.resolve(); },

    // What nothing covers, in CSS pixels: { x, y, width, height }; one for the standing screens, one for play (and its pause). words: without the line in which flash() speaks on an upright phone.
    // (A skin works out its own each time it is asked: it may change while one plays)
    free({ words = false } = {}) {
      const whole = { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }; if (skin) return skin.free?.(state) || whole; if (!look) return whole; area ||= measured(whole); if (!words || look.layout !== 'tall' || STANDING.includes(state)) return area;
      const less = Math.max(0, (shown?.chips?.length ? 276 : 242) + look.lower - area.y); return { ...area, y: area.y + less, height: Math.max(80, area.height - less) };
    },
    spaces: () => [hud.free()], floor() { const f = hud.free(); return look?.layout === 'tall' ? f.y + f.height : window.innerHeight; },
    paintSound, listen(value) { input = value; },
    // nothing moves any more
    get still() { return look ? look.still : face ? face.still : !skin?.moving; }, // (moving: a skin may say so)
    // real seconds, in every state: what moves, a word that goes again, the moment after a result
    tick(dt) { look?.tick(dt); skin?.tick?.(dt); if (told > 0 && told !== Infinity && !look?.calling && (told -= dt) <= 0) hud.flash(''); /* (under a figure of the count it is not seen: its time begins after it) */ if (guarded > 0) guard(Math.max(0, guarded - dt)); if (look?.counting && state === 'done') cue('tick'); },
    frame(dt) { for (const control of hud.controls.values()) control.frame?.(dt); },
    flush() { if (!writes.size || gone) return; const all = [...writes.values()]; writes.clear(); for (const write of all) write(); },
    resized() { look?.resize(); area = null; },
    // everything the play added (another try starts from nothing)
    clear() { for (const control of [...hud.controls.values()]) control.remove(); for (const el of added.splice(0)) el.remove(); lampRow = shown = keys = modes = null; setting = []; quiet = false; writes.clear(); if (look) { look.dispose(); look = null; build(); } },
    dispose() { gone = true; for (const control of [...hud.controls.values()]) control.remove(); clearTimeout(sayTimer); look?.dispose(); try { skin?.dispose?.(); } catch {} root.remove(); for (const el of behind) el.inert = false; document.documentElement.classList.remove('studio-playing'); if (focused?.isConnected) focused.focus?.({ preventScroll: true, focusVisible: ringed }); },
  };
  hud.line(rule); root.dataset.sound = sound() ? 'on' : 'off';
  if (module) try { skin = await module.createSkin({ root, key: name.key, title, name, accent: name.accent, reduced, sound, music, act, best }); } catch (error) { console.warn('[play] its own interface did not start', error); a = await loadA(name); }
  if (a && !skin) build();
  return hud;
}

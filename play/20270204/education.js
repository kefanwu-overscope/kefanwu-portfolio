// STRING THEORY: one builds the kit guitar at a bench (kit-bench.js), then plays it (guitar-play.js, which the Telecaster shares). This file joins the two:
// which of them is on, the lock on playing until a guitar is built, the guitar that is kept, and the way back to the keys and to a new build.
import { playGuitar } from './guitar-play.js';
import { createBench, CLEAR, clock } from './kit-bench.js';
import { createKeep } from './kit-keep.js';
import { setupOf } from './kit-voice.js';
import { STEPS, TARGET, faults, stepsDone, work } from './kit-core.js';

export async function create(ctx) {
  const { hud, stage, input } = ctx, keep = createKeep(), { camera } = stage, own = { clear: hud.name.clear, first: hud.name.first, near: camera.near }; let building = true, guitar = null, sound = null, entered = false, moving = false;
  const speak = (events) => sound?.(events);

  // ---- the guitar's part of the play, as it is for both guitars, deaf and out of sight while one builds ----
  const wrote = { letters: [], tags: [] }, write = (what) => ({ value: (list) => { wrote[what] = list; if (!building) hud.parts[what](list); } }); // (the letters over the guitar's frets: away while one builds, and there again afterwards)
  const made = [], seen = [], keepIt = (control) => { made.push(control); return control; }, plate = (make) => (...given) => { const one = make(...given); seen.push(one.el); return one; };
  const guest = Object.create(ctx, {
    input: { value: Object.create(input, { on: { value: (name, f) => input.on(name, (...given) => (building ? undefined : f(...given))) } }) }, runner: { get: () => (building || ctx.runner?.state?.packets ? null : ctx.runner) },
    hud: { value: Object.create(hud, { button: { value: (o) => keepIt(hud.button(o)) }, parts: { get: () => Object.create(hud.parts, { chords: { value: plate(hud.parts.chords) }, neck: { value: plate(hud.parts.neck) }, notes: { value: plate(hud.parts.notes) }, letters: write('letters'), tags: write('tags') }) } }) },
  });
  const [bench, played] = await Promise.all([createBench(ctx, { string: speak, finished: (g, how) => { if (how === 'built' || how === 'mended') keep.set(g); }, play: () => goPlay() }), playGuitar(guest, { key: 'education', body: 'printed' })]); guitar = played;
  { const voice = guitar.hooks.sound, send = voice.send; voice.send = (events) => { send.call(voice, events); if (!building && keep.guitar) bench.hooks.sounds.played(events, keep.guitar); }; sound = (events) => voice.send(events); }

  // ---- one of the two is on ----
  function dress() { // each has its own free part of the picture and its own figure in the corner
    const { look, name } = hud; name.clear = building ? CLEAR : own.clear; name.first = building ? 'time' : own.first; look?.el.classList.toggle('k-kit', building); look?.el.classList.toggle('k-guitar', !building); look?.number(); stage.centered = !building;
    if (!building && camera.near !== own.near) { camera.near = own.near; camera.updateProjectionMatrix(); }
  }
  async function mode(value, before) {
    const next = value === 'build', other = next !== building || before === null; if (other && entered) await hud.curtain(true);
    building = next; if (next) { for (const el of seen) el.hidden = true; for (const control of made) { control.disable(true); control.hide(true); } } else for (const control of made) control.disable(false);
    dress(); bench.show(next); for (const what of ['letters', 'tags']) hud.parts[what](next ? [] : wrote[what]); if (next) hud.keys([[['←', '→', '↑', '↓'], 'Choose'], [['Enter'], 'Take, put'], [['Space'], 'Turn, drive']]); else { bench.repair(null); if (keep.guitar) sound([setupOf(keep.guitar)]); await guitar.mode(value, before); if (entered && other) guitar.enter(); }
    guitar.hooks.board?.show(!next); // (the pedals belong to playing)
    if (other && entered && !moving) setTimeout(() => { void hud.curtain(false); }, 40);
  }
  // straight from the one into the other, without the start screen between them
  async function over(value) { if (moving) return; moving = true; try { const there = ctx.mode === value || await ctx.act.mode(value); if (there) ctx.again(); } finally { moving = false; void hud.curtain(false); } }
  const goPlay = () => over('free'), goBench = (guitarToMend) => { bench.repair(guitarToMend, true); return over('build'); };

  // ---- the three games. Playing is locked until a guitar is built: the list itself does not give a locked one out, whoever asks ----
  const [free, lights] = guitar.modes, locked = (value) => value !== 'build' && !keep.guitar, tile = (name) => new URL(`../../assets/play/20270127/kit/${name}.webp`, import.meta.url).href;
  // music only while a new guitar is built: none on the start screen, none from the first string that can be plucked, none while one plays or tunes the guitar that is there
  const music = { heat: (s) => (s?.packets ? stepsDone(s) / STEPS.length : 0) }, builds = ({ state: s, phase }) => ['running', 'paused'].includes(phase) && !!s?.packets && !s.mend && !['tune', 'ready', 'done'].includes(work(s));
  const modes = [
    { value: 'build', label: 'Build', note: `Beat ${clock(TARGET)}`, picture: tile('build'), place: 'stage', ...bench.mode, music, draw(o) { ctx.music[builds(o) ? 'play' : 'stop'](1.2); bench.mode.draw(o); } },
    { ...free, label: 'Play', line: 'Your guitar, as you built and tuned it.', get note() { return keep.guitar ? 'Your guitar' : 'Build it first'; } },
    { ...lights, get note() { return keep.guitar ? lights.note : 'Build it first'; } },
  ];
  const all = modes.find; Object.defineProperty(modes, 'find', { value(test) { const one = all.call(modes, test); return one && locked(one.value) ? undefined : one; } });
  hud.style('.ph .tile[aria-disabled="true"] .pic{filter:saturate(.25) brightness(.62)}.ph .tile[aria-disabled="true"] .t{opacity:.82}.ph.tall .end button:not(.yes){word-spacing:0}'); // (four buttons under the result: with the plates' wider words the row, and Play it over it, ran out of the smallest phone)
  // a press on a locked one, or the arrow keys: it says why, and the keys stay with the tile that can be started
  const shut = (event) => { const one = event.target.closest?.('.tile[aria-disabled="true"]'); if (!one) return; hud.say('Build the guitar first.'); if (event.type === 'click') ctx.audio.machine?.cue('clunk', { gain: 0.5 }); else queueMicrotask(() => { hud.look?.el.querySelector('.tile[aria-checked="true"]')?.focus(); }); };
  hud.root.addEventListener('click', shut); hud.root.addEventListener('focusin', shut); const unlisten = () => { hud.root.removeEventListener('click', shut); hud.root.removeEventListener('focusin', shut); };
  // what the frame has just put up, in this game's words
  function screen(state) {
    const el = hud.look?.el; bench.screen(state); if (!el) return; place();
    if (state === 'start') { for (const one of el.querySelectorAll('.tile')) { if (locked(one.dataset.value)) one.setAttribute('aria-disabled', 'true'); else one.removeAttribute('aria-disabled'); } const best = ctx.best.get('build'), at = el.querySelector('.tile[data-value="build"] .best'), row = ctx.best.get('lights'), beside = el.querySelector('.tile[data-value="lights"] .best'); if (at && best !== null) at.textContent = `Best ${bench.mode.figure(best)}`; if (beside && row !== null) beside.textContent = `Best ${row}`; }
    if (state === 'done' && building) { const yes = el.querySelector('.end .yes'), offer = el.querySelector('.end [data-do="offer"]'); if (yes) yes.textContent = 'Build again'; if (yes && offer) { yes.className = 'up'; offer.className = 'yes heavy up'; yes.before(offer); hud.look.focus(); } }
  }

  // back to the bench while one plays: this guitar on it to be tuned (and put right, if something is), or a new one
  const pair = document.createElement('div'); pair.className = 'kit-own'; pair.setAttribute('role', 'group'); pair.setAttribute('aria-label', 'Bench'); pair.innerHTML = '<button type="button" data-kit="tune"><span>Tune<i> again</i></span></button><button type="button" data-kit="build"><span>Build<i> again</i></span></button>';
  pair.addEventListener('click', (event) => { const what = event.target.closest('button')?.dataset.kit; if (!what) return; ctx.audio.machine?.cue('press'); void goBench(what === 'tune' ? keep.guitar : null); }); const place = () => { const el = hud.look?.el; if (el && pair.parentNode !== el) el.append(pair); pair.hidden = building || ctx.mode !== 'free'; };
  hud.style('.kit-own{position:absolute;display:flex;gap:1px;transform:skewX(var(--slant));right:calc(34*var(--u));top:calc(max(48px,48*var(--u)) + 42*var(--u))}.play-hud:not([data-state="running"]) .kit-own{display:none}.kit-own button{height:max(48px,calc(48*var(--u)));min-width:48px;padding:0 max(16px,calc(16*var(--u)));background:var(--glass);backdrop-filter:blur(10px);color:var(--white);font:italic 700 max(15px,calc(15*var(--u)))/1 var(--display);white-space:nowrap}.kit-own button:hover{background:#ffffff29}.kit-own i{font-style:inherit}.kit-own span{display:block;transform:skewX(calc(-1*var(--slant)))}.ph.low .kit-own{right:auto;left:26px;top:72px}.ph.low .kit-own i{display:none}.ph.tall .kit-own{right:auto;left:30px;top:auto;bottom:192px;gap:6px}.ph.tight.tall .kit-own{bottom:196px}.ph.tight.tall .kit-own i{display:none}.ph.tall.k-guitar:has(.kit-own:not([hidden])) .first .under{margin-bottom:33px}');
  const play = {
    ...guitar, modes, mode, screen, draw(o) { ctx.music.stop(1.2); if (!o.state?.packets) guitar.draw(o); }, display: (s) => (s?.packets ? null : guitar.display(s)), // (between two games the frame draws the new one with the last one's state for a moment)
    async enter() { entered = true; if (building) dress(); else guitar.enter(); },
    leave() { guitar.leave?.(); }, dispose() { unlisten(); guitar.dispose?.(); if (globalThis.__kit === hooks) delete globalThis.__kit; },
    hooks: { guitar: guitar.hooks, keep, bench, goPlay, goBench, faults },
  };
  const hooks = globalThis.__kit = { ...bench.hooks, get live() { return bench.hooks.live; }, get px() { return bench.px; }, get rise() { return bench.hooks.rise; }, voice: guitar.hooks.sound, goPlay, goBench: () => goBench(keep.guitar) }; return play; // (for tests only)
}

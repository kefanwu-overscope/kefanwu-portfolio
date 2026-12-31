// What CONE RUSH says and in which colours: its words, one colour for each free play, the three angles at their true size on the start screen, and the flash round the picture when the free play
// changes. DOM and CSS only; no rules. The words about the angles are the published ones (case-study-data.js, steering). tools/studio-play-20270119/steering.md

// the names are those of the rules (FREE_PLAY in race-core.js); tone: tight, loose, very loose, on every sign of it: the word, the dial's gap, the window in the dial, the flash
export const PLAYS = Object.freeze({ now: { deg: 1, text: 'about 1°', short: '1°', when: 'Now', tone: '#35b8f0', on: '#0b1118' }, mk7: { deg: 5, text: '5°', short: '5°', when: 'Mk.7 when new', tone: '#ffc51f', on: '#0b1118' }, mk7Worn: { deg: 10, text: '10°', short: '10°', when: 'Mk.7 after approximately 40 km', tone: '#e2200f', on: '#ffffff' } });
export const playOf = (deg) => Object.values(PLAYS).find((one) => one.deg === deg) || PLAYS.now;
// (shell.js has the last word on all of these, as soon as it has some)
export const GAMES = { run: { label: 'Race', note: 'Three laps', line: 'Steer between the flags. Free play (wheel turns, car waits) keeps changing.' }, hand: { label: 'By hand', note: 'Feel the gap' } };

const CSS = `
.play-hud { --gap: #35b8f0; --on-gap: #0b1118; } .play-hud[data-free="5"] { --gap: #ffc51f; } .play-hud[data-free="10"] { --gap: #e2200f; --on-gap: #fff; }
.rh .dial .ring .seg[style*="rgb(255, 255, 255)"] { fill: var(--gap) !important; } .rh .dial .word { background: var(--gap); color: var(--on-gap); }
.rh .call[data-gap] .slab { background: var(--gap); color: var(--on-gap); --accent: var(--gap); } .rh.tall .call:not(:has(.big)) { top: calc(min(216px, 27%) + var(--drop, 0px)); } .rh.low .call .slab { height: 56px; font-size: 44px; padding: 0 20px 0 17px; } .rh.tall .call .slab { height: 42px; font-size: 34px; padding: 0 16px 0 14px; gap: 9px; } .rh.tall .call .slab small { font-size: 16px; }
.rh:not(.tall, .low) .chips { flex-direction: column; align-items: flex-start; } .rh:not(.tall, .low):has(.chips:not([hidden])) .tell { top: calc(332 * var(--u)); } .rh.tall:has(.call .slab) .first .under, .rh:is(.tall, .low):has(.call .slab) .chips { visibility: hidden; }
.steer-flash { position: absolute; inset: 0; pointer-events: none; opacity: 0; box-shadow: inset 0 0 min(28vmin, 260px) min(5vmin, 44px) var(--gap); }
.rh .angles { position: absolute; left: calc(84 * var(--u)); bottom: calc(238 * var(--u)); display: grid; grid-template-columns: repeat(3, auto); gap: calc(8 * var(--u)) calc(12 * var(--u)); margin: 0; }
.rh .angles div { display: grid; grid-template: auto auto / auto 1fr; column-gap: calc(12 * var(--u)); align-content: center; align-items: center; background: var(--glass-deep); padding: calc(8 * var(--u)) calc(18 * var(--u)) calc(8 * var(--u)) calc(12 * var(--u)); min-height: calc(84 * var(--u)); transform: skewX(var(--slant)); border-bottom: 4px solid var(--c); }
.rh .angles svg { grid-row: 1 / 3; width: calc(64 * var(--u)); height: calc(72 * var(--u)); overflow: visible; transform: skewX(12deg); } .rh .angles b { align-self: end; font-size: calc(28 * var(--u)); letter-spacing: -.02em; white-space: nowrap; } .rh .angles span { align-self: start; font: 600 max(14px, calc(16 * var(--u)))/1.15 var(--text); color: var(--soft); letter-spacing: -.005em; max-width: calc(176 * var(--u)); margin-top: calc(4 * var(--u)); text-wrap: balance; }
.rh:has(.angles) .about { left: calc(92 * var(--u)); top: auto; bottom: calc(238 * var(--u) + max(96 * var(--u), 88px)); max-width: calc(900 * var(--u)); font-size: max(15px, calc(21 * var(--u))); }
.rh.tall .angles { left: 30px; right: 20px; bottom: 278px; grid-template-columns: 1fr 1fr 1.3fr; gap: 7px 7px; } .rh.tall .angles div { min-height: 86px; padding: 7px 5px 7px 7px; column-gap: 5px; align-content: start; } .rh.tall .angles svg { width: 16px; height: 72px; grid-row: 1 / 3; align-self: center; } .rh.tall .angles b { font-size: 19px; } .rh.tall .angles div:first-of-type b { font-size: min(15px, 3.7vw); } .rh.tall .angles span { font-size: 13px; margin-top: 3px; max-width: none; }
.rh.tall:has(.angles) .about { left: 32px; right: 20px; bottom: 378px; max-width: none; font-size: 16px; }
.rh.low .angles { left: auto; right: 34px; top: 66px; bottom: auto; gap: 5px 7px; } .rh.low .angles div { min-height: 58px; padding: 5px 9px 5px 8px; column-gap: 7px; } .rh.low .angles svg { width: 18px; height: 50px; } .rh.low .angles b { font-size: 18px; } .rh.low .angles span { font-size: 13px; max-width: 118px; margin-top: 2px; } .rh.tight.low:has(.angles) .name { font-size: 64px; } .rh.tight.low .angles { gap: 5px 3px; } .rh.tight.low .angles div { padding: 5px 5px 5px 6px; column-gap: 5px; } @media (max-width: 600px) { .rh.tight.low .angles div { display: block; } .rh.tight.low .angles svg { display: none; } .rh.tight.low .angles span { display: block; max-width: 92px; } } .rh.low:has(.angles) .about { left: 34px; bottom: auto; top: 189px; font-size: 15px; max-width: 262px; } @media (max-height: 350px) { .rh.low:has(.angles) .about { top: 156px; max-width: 292px; line-height: 1.15; } }
@media (forced-colors: active) { .rh .angles div { border: 1px solid; } }`;

const RAD = Math.PI / 180, wedge = ({ deg, tone }) => { const long = 78, s = long * Math.sin(deg * RAD / 2), c = long * Math.cos(deg * RAD / 2), at = (x, y) => `${(32 + x).toFixed(2)} ${(80 - y).toFixed(2)}`; return `<svg viewBox="0 0 64 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M${at(0, 0)}L${at(-s, c)}A${long} ${long} 0 0 1 ${at(s, c)}Z" fill="${tone}"/><path d="M${at(0, 0)}L${at(-s, c)}M${at(0, 0)}L${at(s, c)}" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="32" cy="80" r="3.4" fill="#fff"/></svg>`; };
// The three angles as a row of the start screen (`setting: { ..., face }`, README.md). Nothing to choose: they come by themselves while one drives.
export function anglesRow() {
  const face = { clear: { wide: [0, 0, 0, 96], tall: [0, 0, 0, 0], low: [0, 0, 0, 0] }, paint() {},
    html: () => `<div class="angles" role="group" aria-label="Free play">${Object.values(PLAYS).map((one) => `<div style="--c:${one.tone}">${wedge(one)}<b class="heavy">${one.text}</b><span>${one.when}</span></div>`).join('')}</div>` };
  return { name: 'shows', label: 'Free play', value: 'all', options: [{ value: 'all', label: 'Free play' }], face };
}
export function createWords(hud, { calm = () => false } = {}) {
  hud.style(CSS); const flash = document.createElement('div'); flash.className = 'steer-flash'; flash.setAttribute('aria-hidden', 'true'); hud.root.insertBefore(flash, hud.look?.el ?? null); let deg = 0;
  const words = {
    // the free play that holds now: every sign of it takes its colour
    set(next) { if (next !== deg) hud.root.dataset.free = `${deg = next}`; },
    // it changes: one large word in its colour, and the picture's edges light up once
    changed(next, larger) { words.set(next); words.call(`Free play ${next}°`, { seconds: 1.5, gap: true }); flash.getAnimations().forEach((one) => one.cancel()); if (!calm()) flash.animate([{ opacity: 0 }, { opacity: larger ? 0.95 : 0.6, offset: 0.12 }, { opacity: 0 }], { duration: larger ? 900 : 600, easing: 'ease-out' }); else flash.animate([{ opacity: 0.35 }, { opacity: 0.35 }], { duration: 1200 }); },
    call(text, { small = '', seconds = 1.2, gap = false, speak = true } = {}) { hud.parts.call(text, { small, seconds, speak }); hud.root.querySelector('.rh .call')?.toggleAttribute('data-gap', gap); },
    dispose() { flash.remove(); delete hud.root.dataset.free; },
  };
  return words;
}

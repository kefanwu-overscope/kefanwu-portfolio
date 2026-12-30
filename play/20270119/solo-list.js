// The songs of the solo as a row of the start screen: a list, each with its composer and its best. On a phone the chosen one stands between two arrows.
// A face of a row (`setting: { ..., face }`, README.md): html(row, radio) is its element, paint(screen, row) what changed, clear what it takes from the picture.
// the chosen one alone between two arrows (its best stands on the mode's own tile): on phones, and where a window is too narrow for the list and the guitar
const slim = (at) => `${at} .picks { display: grid; grid-template-columns: 48px 1fr 48px; gap: 5px; width: auto; height: 58px; transform: skewX(var(--slant)); } ${at} .picks .all { grid-area: 1 / 2; display: block; min-width: 0; } ${at} .picks .all button { width: 100%; height: 58px; padding: 0 12px 0 16px; transform: none; gap: 3px 10px; } ${at} .picks .all [aria-checked="false"] { display: none; } ${at} .picks .all [aria-checked="true"]::before { width: 6px; } ${at} .picks b { font-size: clamp(13px, 4vw, 17px); } ${at} .picks small { font-size: 14px; } ${at} .picks .mine { display: none; } ${at} .step { display: grid; place-items: center; grid-area: 1 / 1; background: var(--glass-deep); padding: 0; } ${at} .step[data-by="1"] { grid-column: 3; }`;
const CSS = `
.rh .picks { position: absolute; right: calc(62 * var(--u)); top: calc(122 * var(--u)); width: calc(476 * var(--u)); } .rh .picks .all { display: grid; gap: calc(7 * var(--u)); }
.rh .picks .all button { position: relative; height: max(52px, calc(82 * var(--u))); padding: 0 calc(24 * var(--u)) 0 calc(28 * var(--u)); display: grid; grid-template: auto auto / 1fr auto; align-content: center; gap: calc(5 * var(--u)) calc(14 * var(--u)); text-align: left; background: var(--glass-deep); transform: skewX(var(--slant)); }
.rh .picks b { font-size: max(15px, calc(23 * var(--u))); line-height: 1.02; letter-spacing: -.022em; grid-column: 1 / -1; white-space: nowrap; } .rh .picks small { font: 600 max(14px, calc(17 * var(--u)))/1.15 var(--text); letter-spacing: -.005em; color: var(--soft); white-space: nowrap; } .rh .picks .mine { all: unset; font-size: max(14px, calc(16 * var(--u))); line-height: 1.15; letter-spacing: 0; color: var(--soft); white-space: nowrap; } .rh .picks .mine[hidden] { display: none; }
.rh .picks .all [aria-checked="true"] { background: var(--white); color: var(--ink); } .rh .picks .all [aria-checked="true"] :is(small, .mine) { color: rgba(11, 17, 24, .72); } .rh .picks [aria-checked="true"]::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: calc(9 * var(--u)); background: var(--accent); }
.rh .step { display: none; } .rh .step svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 3.4; }
.rh:has(.picks) .auto { display: none; }
${slim('.rh:is([data-layout="tall"], [data-layout="low"])')} @media (max-width: 1150px) { ${slim('.rh[data-layout="wide"]')} .rh[data-layout="wide"] .picks { left: auto; right: calc(62 * var(--u)); top: auto; bottom: calc(318 * var(--u)); width: calc(590 * var(--u)); } .rh[data-layout="wide"] .picks b { font-size: 16px; } }
.rh[data-layout="tall"] .picks { left: 44px; right: 14px; top: auto; bottom: 350px; } .rh[data-layout="tall"]:has(.picks) .about { display: none; } .rh[data-layout="tall"] .picks b { white-space: normal; font-size: clamp(13px, 4vw, 16px); line-height: .98; }
.rh[data-layout="low"] .picks { left: 356px; right: 24px; top: auto; bottom: 195px; height: 52px; } .rh[data-layout="low"] .picks .all button { height: 52px; } .rh[data-layout="low"]:has(.picks) .duo { left: 402px; top: auto; bottom: 138px; height: 48px; }
.rh.tight[data-layout="tall"]:has(.picks) .name { font-size: 64px; } .rh.tight[data-layout="tall"]:has(.picks) :is(.tile, .begin) { height: 84px; } .rh.tight[data-layout="tall"]:has(.picks) .begin b { font-size: 54px; } .rh.tight[data-layout="tall"]:has(.picks) .duo { bottom: 214px; } .rh.tight[data-layout="tall"] .picks { bottom: 270px; } .rh[data-layout="low"] .picks b { font-size: 17px; }
@media (prefers-reduced-motion: no-preference) { .rh .picks { animation: picks .36s cubic-bezier(.2, .9, .3, 1) .06s both; } @keyframes picks { from { translate: 40% 0; opacity: 0; } } }
`;
const safe = (text) => `${text}`.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), mine = (best) => (best === null || best === undefined ? '' : `Best ${best.toLocaleString('en-US')}`);
const beside = ({ options, value }, by) => options[(options.findIndex((one) => one.value === value) + by + options.length) % options.length].value;

export const songList = (hud) => {
  hud.style(CSS);
  return {
    clear: { get wide() { return window.innerWidth <= 1150 ? [0, 0, 0, 130] : [0, 0, 512, 0]; }, get tall() { return hud.look.el.matches('.tight') ? [0, -46, 0, -72] : [0, 18, 0, 72]; }, low: [0, 0, 0, 120] },
    html: (row, radio) => `<div class="picks">${[-1, 1].map((by) => `<button type="button" class="step" data-by="${by}" data-do="setting" data-name="${row.name}" data-value="${beside(row, by)}" aria-label="${by < 0 ? 'Previous' : 'Next'} song"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${by < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`).join('')}<div class="all" role="radiogroup" aria-label="${safe(row.label)}">${row.options.map((one) => `<button type="button" ${radio(row, one)}><b class="up">${safe(one.label)}</b><small>${safe(one.note)}</small><span class="mine up">${mine(one.best)}</span></button>`).join('')}</div></div>`,
    paint(screen, row) {
      const box = screen.querySelector('.picks'); for (const one of row.options) box.querySelector(`[role][data-value="${one.value}"] .mine`).textContent = mine(one.best);
      for (const step of box.querySelectorAll('.step')) step.dataset.value = beside(row, +step.dataset.by);
    },
  };
};

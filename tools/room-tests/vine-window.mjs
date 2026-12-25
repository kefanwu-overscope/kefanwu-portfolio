// matchMedia for a window of VINE_WINDOW ("390x844"), so that a module which reads its layout once, when it loads, can be tested in Node in each of them:
//   VINE_WINDOW=390x844 node --import ./tools/room-tests/vine-window.mjs tools/room-tests/model-tour-vine-tour.test.mjs
// Widths, heights, aspect ratios and the orientation; every other query does not match. (model-tour-vine-layouts.test.mjs runs the vine tour's tests with it.)
const [wide, high] = (process.env.VINE_WINDOW || '1486x750').split('x').map(Number);
const number = (value) => value.split('/').map(Number.parseFloat).reduce((a, b) => a / b);
const RULES = {
  'min-width': (v) => wide >= number(v), 'max-width': (v) => wide <= number(v), 'min-height': (v) => high >= number(v), 'max-height': (v) => high <= number(v),
  'min-aspect-ratio': (v) => wide / high >= number(v), 'max-aspect-ratio': (v) => wide / high <= number(v), orientation: (v) => v.trim() === (high >= wide ? 'portrait' : 'landscape'),
};
const holds = (one) => { const [, name, value] = /\(\s*([a-z-]+)\s*:\s*([^)]+)\)/.exec(one) || []; return Boolean(RULES[name]?.(value)); };
globalThis.matchMedia = (query) => ({ matches: query.split(',').some((part) => part.split(/\band\b/).every(holds)), addEventListener() {}, removeEventListener() {} });

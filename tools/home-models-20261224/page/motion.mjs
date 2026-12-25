// Small helpers for a card's motion (projects/<key>/card.mjs). No library, so the same file runs in the page and in Node.
const clamp = (x) => Math.max(0, Math.min(1, x));
// From 0 to 1 and at rest at both ends (minimum jerk).
export const ease = (x) => { const t = clamp(x); return t * t * t * (10 + t * (6 * t - 15)); };
// The eased share of a movement that lasts from `from` to `to` (shares of the whole pass).
export const during = (t, from, to) => ease((t - from) / (to - from));
// One after another: the i-th of n equal movements, each `length` long, spread over from..to.
export const inTurn = (t, i, n, from, to, length) => { const start = from + (n > 1 ? (to - from - length) * i / (n - 1) : 0); return during(t, start, start + length); };
export const degrees = (angle) => angle * Math.PI / 180;

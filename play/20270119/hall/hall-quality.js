// How much picture this device gets. Four levels; one is chosen by drawing the first view a few times, and afterwards it only goes down
// when frames get slow, and up at most once, after a long calm. A level that was too slow is never tried again, so nothing flickers.
// No THREE, no DOM: see hall-core.test.mjs.

// ratio: most device pixels for one CSS pixel; finer: least of them, also where the screen has fewer (one point drawn as more takes the steps out of edges and seams that
// the card's four samples leave); pixels: most of them in all (a large 4K window gets fewer for each point).
// mirror: size of the floor's picture against the canvas, 0 = the cheap stand-in; taps: how finely it is smeared; sky: edge of the cube
// for reflections; walls: edge of the cube with the empty room, which is what the floor mirrors behind the machines; coat: lacquer mirrors apart from the paint under it; near: from how far a zone stands there in full;
// guests: from how far a project's published model (one drawing for each of its materials) takes the place of its light copy;
// below: how far away things may be that the floor mirrors; least: smallest radius (m) of a project's model that it mirrors, smaller ones are smeared away anyway;
// glints: how many of an exhibit's lamps glint on its paint.
export const LEVELS = Object.freeze([
  { name: 'plain', ratio: 1, pixels: 0.8e6, mirror: 0, taps: 0, sky: 256, walls: 128, coat: false, near: 7.5, guests: 2.5, below: 0, least: 0, glints: 0, light: 'small' },
  { name: 'light', ratio: 1.5, pixels: 1.3e6, mirror: 0.5, taps: 9, sky: 128, walls: 256, coat: false, near: 7.5, guests: 2.5, below: 9, least: 1.5, glints: 3, light: 'small' },
  { name: 'good', ratio: 2, pixels: 2.4e6, mirror: 0.45, taps: 9, sky: 256, walls: 512, coat: true, near: 9, guests: 3, below: 12, least: 0, glints: 4, light: 'full' },
  { name: 'full', ratio: 2, finer: 1.5, pixels: 5.2e6, mirror: 0.5, taps: 20, sky: 512, walls: 512, coat: true, near: 9, guests: 3, below: 17, least: 0.6, glints: 4, light: 'full' },
].map(Object.freeze));
// And what holds for the device, whatever the level. most: triangles in one picture, floor included, drawn: drawings; when there would be more, the
// exhibits that matter least in it give way to their light copies. guest: the most triangles of a published model that is fetched at all, load: the most bytes
// (whoever walks past everything shall not have fetched more than 9 MB, on a phone 6; the light copies of the heavier ones stand in for them).
// A phone that rises gets finer points and a smoother floor, but not more things to draw or larger maps of light than level 1 has.
export function limitsOf(level, phone = false) {
  const own = LEVELS[level]; if (!phone) return { ...own, most: 350e3, drawn: 150, guest: Infinity, load: 600e3 };
  const { near, guests, below, least, light } = LEVELS[Math.min(level, 1)]; return { ...own, near, guests, below, least, light, most: 200e3, drawn: 150, guest: 50e3, load: 280e3 };
}

export function pixelRatio(level, width, height, device = 1) {
  const { ratio, finer = 0, pixels } = LEVELS[level]; return Math.max(0.6, Math.min(Math.max(device, finer), ratio, Math.sqrt(pixels / Math.max(1, width * height))));
}

// First guess: ms = what one frame at level `at` took this device, finished drawing included. The share of a frame is 60 %: the page has other things to do.
// cost: how the levels compare. Measured on the reference computer: 1.1, 1.1, 1, 0.7 (computer) and 0.7, 1, 1, 1.2 (phone size, 4x
// slowdown), where the processor is the limit; the top level is set higher, because on a slow graphics card its points count.
const COST = [0.55, 0.9, 1, 1.6];
export function firstLevel({ ms, at = 2, phone = false, memory = 8, budget = 1000 / 60 * 0.6 }) {
  const top = phone ? 1 : memory <= 2 ? 0 : 3; if (!(ms > 0)) return Math.min(top, phone ? 1 : 2);
  let level = 0; for (let i = 0; i <= top; i++) if (ms * COST[i] / COST[at] <= budget) level = i; return level;
}

// Watches the frames. take(ms, drawn, busy) after each one; answers the level to use from now on. Slow has to last `enough` ms before the level
// goes down (45 frames alone are a third of a second on a fast screen: some other program's hiccup), three times as long while files come in (busy).
export function createWatch({ level, top = 3, slow = 1000 / 42, calm = 1000 / 57, frames = 45, patience = 900, enough = 1200 } = {}) {
  let gaps = [], heavy = 0, quiet = 0, ceiling = top, raised = false, rest = 0, stuck = 0;
  const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], sum = (list) => list.reduce((a, b) => a + b, 0);
  return {
    get level() { return level; }, get ceiling() { return ceiling; },
    // The measured start.
    start(first) { level = Math.min(first, top); ceiling = top; gaps = []; heavy = 0; quiet = 0; rest = 30; },
    // After a change of level, a load or a hidden tab the next frames say nothing.
    pause(count = 30) { gaps = []; heavy = 0; rest = count; },
    take(ms, drawn = true, busy = false) {
      // One very long gap is a hidden tab or a hitch; four in a row are a device that cannot draw this at all.
      if (!drawn) { gaps = []; heavy = 0; stuck = 0; return level; } if (ms > 400) { gaps = []; heavy = 0; if (++stuck < 4 || !level) return level; stuck = 0; level = ceiling = 0; this.pause(); return level; } stuck = 0;
      if (rest > 0) { rest--; return level; }
      gaps.push(ms); if (gaps.length < frames) return level;
      const typical = middle(gaps), late = gaps.filter((gap) => gap > slow).length / gaps.length; heavy = typical > slow ? heavy + sum(heavy ? gaps.slice(-(frames >> 1)) : gaps) : 0; gaps = gaps.slice(frames >> 1);
      if (typical > slow) { quiet = 0; if (!level || heavy < enough * (busy ? 3 : 1)) return level;  ceiling = level - 1; level = ceiling; quiet = 0; this.pause(); }
      else if (late < 0.03 && typical <= calm) { quiet += frames - (frames >> 1); if (!raised && quiet >= patience && level < ceiling) { raised = true; quiet = 0; level += 1; this.pause(); } }
      else quiet = 0;
      return level;
    },
  };
}

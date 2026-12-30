// Where the camera stands before a guitar. Numbers only (no THREE, no page), so that a test can ask how many pixels lie between two strings.
//
// WORLD. The guitar lies on its back: x from the bridge to the nut, y up out of its front, the thick string at the smallest z. That is the frame of
// guitar-map.js moved a little (`toWorld`), and the package's frame (z up) laid flat.
// A view is { position, target, up, fov }: the target is what stands in the middle of the free part of the picture (the frame's stage.centered).
import { FRETS, share, gapAt, xAt, stringPoint, fingerPoint } from './guitar-map.js';

export const toWorld = (g, [x, y, z]) => [x + g.toPackage.x, y + g.toPackage.y, z - g.toPackage.z];
export const fromWorld = (g, [x, y, z]) => [x - g.toPackage.x, y - g.toPackage.y, z + g.toPackage.z];

export const LAMP = Object.freeze([-0.34, 1, -0.52]); // where the lamp's light comes from

const RAD = Math.PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const axes = (way, up) => { const right = unit(cross(up, way)); return [right, cross(way, right), way]; };
export const focal = (fov, height) => height / 2 / Math.tan(fov * RAD / 2); // pixels

// The pixel at which a point of the world is seen, from the middle of the free part of the picture (y down), and how far away it is.
export function pixel(view, height, point) {
  const back = sub(view.position, view.target), [right, up, way] = axes(unit(back), view.up), at = sub(point, view.position), depth = -dot(at, way), f = focal(view.fov, height);
  return [f * dot(at, right) / depth, -f * dot(at, up) / depth, depth];
}
// The view from a direction that shows all points as large as fits into width x height pixels.
export function fit(points, { way, up, fov, width, height, screen, least = 0 }) {
  way = unit(way); const f = focal(fov, screen), [right, top] = axes(way, up); let target = points.reduce((a, p) => add(a, p, 1 / points.length), [0, 0, 0]), distance = 3;
  for (let i = 0; i < 40; i++) {
    const view = { position: add(target, way, distance), target, up, fov }; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of points) { const [x, y] = pixel(view, screen, p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    target = add(add(target, right, 0.8 * (x0 + x1) / 2 * distance / f), top, -0.8 * (y0 + y1) / 2 * distance / f);
    distance = Math.max(least, distance * Math.max((x1 - x0) / width, (y1 - y0) / height) ** 0.8);
  }
  return { position: add(target, way, distance), target, up, fov };
}

// ---- the three pictures ----
// screen: { width, height, rect: { width, height } the free part, touch }. upright: the neck stands (a phone or tablet in portrait).
export const upright = ({ width, height }) => height > width * 1.08;
export const NEED = Object.freeze({ touch: 36, mouse: 21 }); // pixels between two strings at the nut that a finger or a mouse asks for

const BODY = { telecaster: [[-0.46, 0.06, -0.30], [-0.46, 0.06, 0.30], [0.1, 0.06, -0.457], [0.1, 0.06, 0.457], [0.70, 0.06, 0.41]], education: [[-0.38, 0.06, 0.05], [-0.093, 0.06, -0.19], [-0.093, 0.06, 0.29], [0.48, 0.06, 0.29], [0.59, 0.06, -0.19]] };
const HEAD = [[2.342, 0.05, 0.03], [2.26, 0.05, -0.154], [1.88, 0.05, -0.075]];

// The whole guitar, before the start and with the result: lying, or standing where the free part of the picture is taller than wide.
export function whole(g, screen) {
  const { rect } = screen, tall = rect.height > rect.width * 1.15;
  return tall ? fit([...BODY[g.key], ...HEAD], { way: [-0.34, 1, 0.1], up: rect.height > rect.width * 1.5 ? [0.94, 0, -0.34] : [0.8, 0, -0.6], fov: 30, width: rect.width * 0.94, height: rect.height * 0.94, screen: screen.height })
    : fit([...BODY[g.key], ...HEAD], { way: [-0.3, 1, 0.42], up: [0.2126, 0, -1], fov: 34, // (leaning up by the family's twelve degrees; the kit's guitar has air before it, for its name is the longer one)
      width: rect.width * 0.9, height: rect.height * 0.94, screen: screen.height });
}

// The start screen and the result: near before the body, the neck running out of the picture up to the right (the picture the owner chose: tmp/playhud-a, fret-start and fret-end).
// at: the point (world x, z) that stands in the middle of the free part of the picture; lean: how far the neck rises, degrees; way: where the camera hangs;
// size: pixels a unit of the model, in a window of 1440 x 900, 390 x 844, 844 x 390. It grows and shrinks with the window as the interface does.
const COVER = {
  telecaster: { start: { wide: { at: [0.27, -0.01], lean: 31, way: [-0.1, 1, 0.5], size: 535 }, tall: { at: [-0.08, -0.07], lean: 31, way: [-0.1, 1, 0.5], size: 322 }, low: { at: [0.02, 0.02], lean: 31, way: [-0.1, 1, 0.5], size: 262 } },
    end: { wide: { at: [-0.03, -0.06], lean: 36, way: [-0.15, 1, 0.55], size: 718 }, tall: { at: [-0.1, -0.1], lean: 31, way: [-0.1, 1, 0.5], size: 330 }, low: { at: [-0.12, -0.2], lean: 36, way: [-0.15, 1, 0.55], size: 296 } } },
  education: { start: { wide: { at: [0.13, 0.08], lean: 31, way: [-0.1, 1, 0.5], size: 690 }, tall: { at: [0.12, 0.05], lean: 31, way: [-0.1, 1, 0.5], size: 400 }, low: { at: [0.13, 0.13], lean: 31, way: [-0.1, 1, 0.5], size: 310 } },
    end: { wide: { at: [0.17, 0.0], lean: 36, way: [-0.15, 1, 0.55], size: 800 }, tall: { at: [0.2, -0.08], lean: 31, way: [-0.1, 1, 0.5], size: 400 }, low: { at: [0.0, 0.0], lean: 36, way: [-0.15, 1, 0.55], size: 330 } } },
};
const SHORT = { less: { telecaster: 0.28, education: 0.2 }, move: { telecaster: [0.12, 0.13], education: [0.1, 0.08] } }; // (of its size; to the right and up, in widths of the window)
export function cover(g, { width, height }, end = false) {
  const kind = upright({ width, height }) ? 'tall' : height < 500 ? 'low' : 'wide', [w, h] = { wide: [1440, 900], tall: [390, 844], low: [844, 390] }[kind], one = COVER[g.key][end ? 'end' : 'start'][kind], fov = 34, a = one.lean * RAD;
  // a short upright phone: the start sentence stands nearer to the title there, so the guitar is smaller and goes up to the right, clear of it
  const short = kind === 'tall' && !end ? Math.min(1, Math.max(0, (780 - height) / 110)) : 0, size = one.size * Math.min(width / w, height / h) * (1 - SHORT.less[g.key] * short), [right, rise] = SHORT.move[g.key].map((d) => d * width * short / size);
  const target = [one.at[0] - right * Math.cos(a) - rise * Math.sin(a), 0, one.at[1] - right * Math.sin(a) + rise * Math.cos(a)];
  return { target, position: add(target, unit(one.way), focal(fov, height) / size), up: [Math.sin(a), 0, -Math.cos(a)], fov };
}

// A wide screen: one view with everything in it that can be played. The camera stands over the nut and looks down along the neck to the body: near the
// nut, where the strings lie closest, it is nearest, so all along the neck they come out about equally far apart.
export const LEAN = Object.freeze({ along: 0.9, aside: 0.17, fov: 32 }); // (chosen by looking)
export function home(g, screen) {
  const { rect } = screen, at = (u, k, over = 0) => { const p = stringPoint(g, k, u), gap = gapAt(g, u); return toWorld(g, [p[0], p[1], p[2] + over * gap]); }, controls = [g.controls.tone, g.controls.volume, g.controls.lever].map((p) => toWorld(g, p));
  const points = [at(1.055, 0, -0.9), at(1.055, 5, 0.9), at(-0.045, 0, -0.9), at(-0.045, 5, 0.9), ...controls.map((p) => [p[0], p[1], p[2] + 0.05])];
  return fit(points, { way: [LEAN.along, 1, LEAN.aside], up: [0, 0, -1], fov: LEAN.fov, width: rect.width * 0.95, height: rect.height * 0.92, screen: screen.height });
}

// A small or a touched screen: close to the neck, a few frets at a time, `look` along it (0: the nut at the end, 1: the strings over the body, 2: the
// switch and the knobs). The travel is worked out once for a screen; `at(look)` is then cheap enough for every frame.
export const CLOSE = Object.freeze({ least: 28, frets: 4 }); // pixels between two strings that a finger needs at the very least; so many frets are to be seen from the nut on
export function travel(g, screen) {
  const { rect } = screen, stand = upright(screen), fov = stand ? 20 : 34, f = focal(fov, screen.height), way = unit(stand ? [-1.45, 1, 0] : [0.3, 1, 0.42]), up = stand ? [1, 0, 0] : [0, 0, -1];
  const wide = stand ? rect.width : rect.height, half = (stand ? rect.height : rect.width) / 2, y = toWorld(g, stringPoint(g, 2, 1))[1], middle = (toWorld(g, stringPoint(g, 0, 0.7))[2] + toWorld(g, stringPoint(g, 5, 0.7))[2]) / 2;
  const most = screen.touch ? (stand ? 62 : 44) : 34; let gap = clamp(wide / (stand ? 10.4 : 9), CLOSE.least, most), found = null; // (a tablet shows it larger)
  for (;;) {
    const distance = f * gapAt(g, 1) / gap, at = (x) => { const target = [x, y, middle]; return { position: add(target, way, distance), target, up, fov }; };
    // where the middle has to be so that a point of the string plane stands at the end of the free part of the picture
    const reach = (x, edge) => { let lo = -1.5, hi = 3; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2, p = pixel(at(mid), screen.height, [x, y, middle]), end = stand ? -p[1] : p[0]; if (end > edge) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const first = reach(xAt(g, 1.056) + g.toPackage.x, half - 6), last = Math.min(first, reach(xAt(g, share(FRETS)) + g.toPackage.x, half * 0.72)); found = { at, first, last, gap, distance };
    if (gap <= CLOSE.least || shown(g, at(first), screen)?.[1] >= CLOSE.frets) break; gap = Math.max(CLOSE.least, gap - 1);
  }
  const { at, first, last } = found, box = [g.controls.tone, g.controls.volume, g.controls.lever].map((p) => toWorld(g, p)), points = [...box.map((p) => [p[0], p[1], p[2] + 0.07]), [box[0][0] - 0.06, y, box[0][2]], toWorld(g, stringPoint(g, 0, 0.27)), toWorld(g, stringPoint(g, 5, 0.27))];
  const end = fit(points, { way, up, fov, width: rect.width * 0.94, height: rect.height * 0.94, screen: screen.height }), start = at(last), mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  return { ...found, perUnit: found.gap / gapAt(g, 1), at: (look) => (look <= 1 ? at(lerp(first, last, Math.max(0, look))) : { position: mix(start.position, end.position, Math.min(1, look - 1)), target: mix(start.target, end.target, Math.min(1, look - 1)), up, fov }) };
}
export const along = (g, screen, look = 0) => travel(g, screen).at(look);

// How far apart the strings are at the nut in a view, in pixels.
export const gapPixels = (g, view, screen, u = 1) => { const [a, b] = [2, 3].map((k) => pixel(view, screen.height, toWorld(g, stringPoint(g, k, u)))); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
// Does the whole neck fit this screen at a size that can be played?
export const roomy = (g, screen) => !upright(screen) && gapPixels(g, home(g, screen), screen) >= NEED[screen.touch ? 'touch' : 'mouse'];
export const play = (g, screen, look = 0) => (roomy(g, screen) ? home(g, screen) : along(g, screen, look));
// The frets between the ends of the free part of the picture: [first, last], open string and body included as 0 and 23.
export function shown(g, view, screen) {
  const { rect } = screen, seen = (fret) => { const p = pixel(view, screen.height, toWorld(g, fingerPoint(g, 2, fret))); return Math.abs(p[0]) < rect.width / 2 && Math.abs(p[1]) < rect.height / 2; };
  const list = Array.from({ length: FRETS + 1 }, (unused, n) => n).filter(seen); return list.length ? [list[0], list.at(-1)] : null;
}

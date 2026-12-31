// How each game's name is set, its colour, and what its interface needs (every word below: interface.md, part 2).
// The name and the sentence stand in ONE table, PLAYS in shell.js; nameOf() reads them there. `lines` only says where the name breaks.
//   size    how large each line stands, so that short and long words make one block of about 560 units
//   accent  the one colour of the game;  first: what stands large upper left: 'place', 'time' or 'score'
//   needs   the parts it takes from the interface: 'play' (chords, ring, faders ...) or 'race' (dial, chain of skills, pads);  hands: a race that still has buttons and drawings of its own
//   ring    the slider or gauge that is a ring on a computer;  skin: a file that draws everything itself (POOL SNIPER: version B)
//   clear   where the thing one plays with may stand, from the left, top, right and bottom edge: wide in units (1 = a pixel of 1440 x 900), tall and low in pixels
//   count   where 3-2-1 and GO stand (COUNT below)
import { findPlay } from './shell.js?v=play-20270204'; // (the page's own name for it)

const INK = '#0b1118', WHITE = '#ffffff';
export const COLORS = Object.freeze({ red: { color: '#e2200f', on: WHITE }, orange: { color: '#ff6a1f', on: INK }, yellow: { color: '#ffc51f', on: INK }, green: { color: '#72c92b', on: INK }, cyan: { color: '#35b8f0', on: INK } });
export const NAMES = {
  steering: { lines: ['CONE', 'RUSH'], accent: 'orange', needs: 'race', first: 'time', dial: 'steer', thumbs: ['steer'] },
  brakeSim: { lines: ['HOT', 'LAP'], accent: 'red', needs: 'race', first: 'score', dial: 'heat', thumbs: ['brake'] },
  drive: { lines: ['FULL', 'THROTTLE'], size: [1.2, 0.53], accent: 'yellow', needs: 'race', first: 'place', dial: 'speed', thumbs: ['steer', 'brake', 'throttle'] },
  javelin: { lines: ['STRAIGHT', 'UP'], size: [0.60, 1.25], accent: 'green', needs: 'race', first: 'place', dial: 'tilt', thumbs: ['steer', 'lever'], lever: { up: 'Stand up', down: 'Tip over', back: true } },
  jacket: { lines: ['KEEP YOUR', 'COOL'], size: [0.56, 1.05], accent: 'cyan', needs: 'race', first: 'score', dial: 'body', thumbs: ['steer', 'lever'], lever: { up: 'Warm', down: 'Cold' } },
  aura: { lines: ['HEAVY', 'DUTY'], size: [0.86, 1.06], accent: 'cyan', needs: 'race', first: 'time', dial: 'steer', thumbs: ['steer', 'brake', 'throttle'] },
  telecaster: { lines: ['FRET', 'NOT'], accent: 'red', needs: 'play', kind: 'guitar', clear: { wide: [62, 222, 68, 198], tall: [0, 62, 0, 336], low: [0, 66, 0, 98] } },
  education: { lines: ['STRING', 'THEORY'], size: [0.78, 0.69], accent: 'cyan', needs: 'play', kind: 'guitar', clear: { wide: [62, 222, 68, 198], tall: [0, 62, 0, 336], low: [0, 66, 0, 98] } },
  pool: { lines: ['POOL', 'SNIPER'], size: [1.04, 0.82], accent: 'green', kind: 'pool', skin: 'pool-hud.js' },
  weld: { lines: ['TIG', 'MASTER'], size: [1.25, 0.68], accent: 'orange', needs: 'play', kind: 'weld', ring: 'Current', clear: { wide: [320, 190, 420, 270], tall: [0, 204, 0, 292], low: [200, 66, 220, 96] } },
  ftc: { lines: ['LAST CONE', 'STANDING'], size: [0.56, 0.62], accent: 'red', needs: 'play' },
  seat: { lines: ['HOT', 'SEAT'], size: [1.05, 0.88], accent: 'orange', needs: 'play', kind: 'seat', ring: 'Angle', clear: { wide: [410, 150, 420, 60], tall: [0, 204, 0, 292], low: [172, 66, 220, 14] } },
  lineFollower: { lines: ['HOLD THE', 'LINE'], size: [0.575, 1.22], accent: 'yellow', needs: 'play', kind: 'line', first: 'place', clear: { wide: [200, 160, 450, 140], tall: [0, 204, 0, 292], low: [148, 66, 288, 14] } },
  vineRobot: { lines: ['GROWTH', 'SPURT'], size: [0.62, 0.86], accent: 'green', needs: 'play', kind: 'vine', ring: 'Air', clear: { wide: [200, 160, 420, 170], tall: [0, 204, 0, 292], low: [60, 104, 60, 104] } },
  carbonSeat: { lines: ['BEAT THE', 'CURE'], size: [0.6, 1.05], accent: 'red', needs: 'play', kind: 'carbon', clear: { wide: [425, 60, 300, 170], tall: [0, 204, 0, 214], low: [216, 24, 130, 104] } },
  scanner: { lines: ['POINT CLOUD', 'NINE'], size: [0.425, 1.22], accent: 'green', needs: 'play', kind: 'scan', clear: { wide: [62, 190, 62, 230], tall: [0, 204, 0, 292], low: [0, 110, 0, 90] } },
  materialTest: { lines: ['STRETCH', 'GOAL'], size: [0.61, 1.02], accent: 'red', needs: 'play', kind: 'stretch', clear: { wide: [330, 90, 330, 170], tall: [0, 204, 0, 292], low: [196, 14, 236, 104] } },
};
// 3, 2, 1 and GO, off the thing one plays with: for each layout (and `tight`, under 376 px) [across, down, how large]. Up to 1 a share of the window, else units (wide) or pixels. A race has them over the road, upright beside its figure
// (a time leaves no room there: lower down, look-a.js); any other game in the free band above its picture, upright in the right corner; a game whose thing reaches up there has a line here, or `count` in its row
const COUNT = {
  race: { wide: [0.5, 0.16, 240], tall: [0.67, 104, 96], low: [0.5, 0.17, 100] }, play: { wide: [0.5, 98, 176], tall: [0.8, 133, 116], low: [0.5, 38, 74] },
  telecaster: { tall: [0.5, 108, 92] }, education: { tall: [0.5, 108, 92] }, weld: { low: [104, 164, 92] }, lineFollower: { tall: [0.5, 0.29, 130] }, carbonSeat: { wide: [170, 0.5, 190], tall: [0.84, 118, 92], low: [128, 0.5, 92] }, materialTest: { wide: [0.29, 0.22, 190], tall: [0.28, 0.56, 120], tight: [0.66, 108, 78], low: [128, 0.5, 92] },
};
// The music under a game (README.md, "Music")
const A = '20270130/music', B = '20270131/music', C = '20270201/music';
export const MUSIC = {
  drive: { set: 'drive', level: 1.2 }, steering: { set: 'steering', level: 0.8 }, pool: { set: 'jazz', level: 0.75, folder: '20270128/music' },
  brakeSim: { set: 'brakeSim', folder: A }, javelin: { set: 'javelin', folder: A }, jacket: { set: 'jacket', first: 'desert', folder: A },
  lineFollower: { set: 'lineFollower', level: 0.9, words: ['lap', 'last'], folder: B }, carbonSeat: { set: 'carbonSeat', level: 0.8, folder: B }, materialTest: { set: 'materialTest', level: 0.9, folder: B },
  ftc: { set: 'ftc', level: 0.8, words: ['line', 'lost', 'horn'], folder: '20270204/music' },
  weld: { set: 'weld', level: 0.8, words: ['hole', 'touch'], folder: C }, scanner: { set: 'scanner', level: 0.8, folder: C }, vineRobot: { set: 'vineRobot', level: 0.8, words: ['tock', 'siren', 'clack'], folder: C }, education: { set: 'education', waits: true, level: 0.6, folder: C },
  aura: { set: 'aura', level: 0.8, folder: '20270204/music' },
  seat: { set: 'seat', level: 0.8, words: ['clash', 'pierce'], folder: '20270204/music' },
};
// a game that is not in the table (an example, a new one): its title in two lines, as large as it fits
function made(title) {
  const words = title.toUpperCase().split(/\s+/); let at = 1, best = Infinity;
  for (let k = 1; k < words.length; k++) { const wide = Math.max(words.slice(0, k).join(' ').length, words.slice(k).join(' ').length); if (wide < best) { best = wide; at = k; } }
  const lines = words.length > 1 ? [words.slice(0, at).join(' '), words.slice(at).join(' ')] : [words[0]];
  return { lines, size: lines.map((text) => +Math.min(1.2, Math.max(0.34, 4.3 / text.length)).toFixed(3)) };
}
export function nameOf(key, title = findPlay(key)?.title ?? key, line = findPlay(key)?.line ?? '') {
  const row = NAMES[key] || { needs: 'play' }, own = row.lines?.join(' ') === title.toUpperCase() ? row : { ...row, ...made(title) };
  return { key, title, first: 'score', kind: '', thumbs: [], size: [1, 1], ...own, about: line, accent: COLORS[own.accent] || COLORS.yellow, count: { ...COUNT[row.needs === 'race' ? 'race' : 'play'], ...COUNT[key], ...row.count } };
}

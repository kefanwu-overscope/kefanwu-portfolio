// The sheet-cutting kit's machine (seven-tours-20261223): a long low abrasive waterjet, as loaded parts of a tour. Its tank, slats and
// water stand; the box on its long folded cover, the barrel that comes forward out of it with the round cover, the hopper and the head,
// and the two folding arms follow the cut (project-model-tour-waterjet-20261223.js), or several cuts one after another.
// How to use it: tools/model-tour/README.md, "The sheet-cutting kit". The model and its generator: assets/model-tour/waterjet-20261223/ and
// tools/model-tour/waterjet/waterjet.py. Proportions from photographs of the kind of machine the parts were cut on; no make, no lettering.
import { timesTurn, turnOfAxes } from './project-model-tour-waterjet-20261223.js';

const TIP = 2.5;                                     // the nozzle's end over the sheet, mm, while it cuts
const SHEET = 6.35;                                  // the thickness the slats were drawn for
// The model's own numbers, mm, in its axes (x along the tank, y to its back, z 0 the sheet's top; 0, 0 the middle of what the nozzle reaches):
const COVER = { from: -784, to: 1264, y: 0, box: [66, 414], drawn: 900 };          // the long cover's ends, the box's from the nozzle, its length in the file
const UPRIGHT = { above: 650.65, below: 367.65, cap: 788, shoe: 168, drawn: 200 }; // the housing's two ends; the cap's and the shoe's height over the nozzle
const ARM_A = { from: [-942, 892, 352.65], to: [73, 811.65], links: [930, 815] };  // from the tank's left end to the box: along x, in one plane
const ARM_B = { from: [223, 854, 821.65], to: [-9, 902], links: [701, 737] };      // from the box to the head's cap: along y
const LINES = [430, 640];                            // from the nozzle, mm: where the two lines of a head with no machine over it are lost
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const smoother = (u) => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
const mix = (a, b, u) => a + (b - a) * u;

// The slats, as a tank's are: dark strip, streaked and stained by the water, their eaten tops a thin light line.
// (its points are in the file's steps, 16 a millimetre)
const SLATS = Object.freeze({ key: 'wj-slats', uniforms: {},
  vertexHead: 'varying vec3 vWjS; varying float vWjTop;',
  vertex: [['#include <project_vertex>', '#include <project_vertex>\n\tvWjS = position / 16.0; vWjTop = normal.z;']],
  fragmentHead: `varying vec3 vWjS; varying float vWjTop;
float wjHash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.11369 ) ); p += dot( p, p.yx + 19.19 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float wjNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( wjHash( i ), wjHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wjHash( i + vec2( 0.0, 1.0 ) ), wjHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ) - 0.5; }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	vec2 wjAt = vec2( vWjS.y + vWjS.x * 7.3, vWjS.z );
	float wjRun = wjNoise( wjAt * vec2( 0.31, 0.022 ) ) + 0.6 * wjNoise( wjAt * vec2( 0.9, 0.05 ) + 5.0 ), wjSpot = wjNoise( wjAt * 0.045 + 11.0 ) + 0.5 * wjNoise( wjAt * 0.13 + 3.0 ) + 0.25 * wjNoise( wjAt * 0.6 );
	float wjRust = smoothstep( 0.02, 0.5, wjSpot + 0.35 * wjRun + 0.004 * ( vWjS.z + 40.0 ) );
	diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.95, 0.74, 0.58 ), 0.7 * wjRust ) * ( 1.0 + 0.28 * wjRun + 0.12 * wjNoise( wjAt * 1.7 ) ) * mix( 1.0, 1.9, smoothstep( 0.4, 0.8, vWjTop ) );`]] });

// What moves over the bed goes as a fine grain of itself (fixed in the picture, so nothing flickers): never metal seen
// through metal. By its presence, and by its distance from the pose's point between the pose's two lengths, so that the lines of a head
// with nothing over it are lost on their way up and have no end. The grain is an even one, four pixels by four with its finest step across two, so that a
// picture drawn at twice the page's pixels shows a tone and no dots. A presence of 2 and more: as the machine first comes, all of it at once, it
// comes up out of the page's white with no grain at all (presence - 2 of it).
const VANISH = Object.freeze({ key: 'wj-vanish', fade: true, uniforms: {},
  vertexHead: 'varying vec3 vWjW;',
  vertex: [['#include <project_vertex>', '#include <project_vertex>\n\tvWjW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;']],
  fragmentHead: 'uniform vec3 uTourFocus; uniform vec2 uTourRange; uniform float uTourPresence; varying vec3 vWjW;',
  fragmentStart: `
	bool wjPlain = uTourPresence >= 1.5;
	float wjHere = wjPlain ? uTourPresence - 2.0 : uTourPresence, wjLeft = ( wjPlain ? 1.0 : wjHere ) * ( 1.0 - smoothstep( uTourRange.x, uTourRange.y, distance( vWjW, uTourFocus ) ) );
	vec2 wjPix = floor( gl_FragCoord.xy ), wjFine = mod( wjPix, 2.0 ), wjWide = mod( floor( wjPix / 2.0 ), 2.0 );
	if ( ( 4.0 * ( 2.0 * abs( wjFine.x - wjFine.y ) + wjFine.y ) + 2.0 * abs( wjWide.x - wjWide.y ) + wjWide.y + 0.5 ) / 16.0 >= wjLeft ) discard;`,
  fragment: [[/\}\s*$/, '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0 ), ( wjPlain ? 1.0 : 0.4 ) * ( 1.0 - wjHere ) );\n}\n']] });

// The machine's room about the middle of what its nozzle reaches, mm: where a sheet can lie on the slats, how far the nozzle goes, where the
// water stands, and the slats, on edge from front to back, by their x (an opening between two of them drops its slug clear of both).
export const WATERJET_ROOM = Object.freeze({ sheet: Object.freeze({ x: Object.freeze([-640, 1120]), y: Object.freeze([-370, 490]) }), x: Object.freeze([-660, 660]), y: Object.freeze([-330, 330]),
  water: Object.freeze({ x: Object.freeze([-697, 1177]), y: Object.freeze([-376, 498]) }), pitch: 76.2, slats: Object.freeze(Array.from({ length: 24 }, (unused, i) => (i - 9 + 0.5) * 76.2)), up: 180 });

// How high the head is over its cutting height, mm: down on to the sheet before the first pierce, away upward after the last cut.
// (it clears the lifted piece: up `away` mm by the time the piece has turned; the upright goes up no more than WATERJET_ROOM.up. `start`: how high
// it stands before it comes down in `down` seconds: 100 is how the photographs of such a machine at rest have it)
export function headUp(cut, time, { down = 0.28, start = 8, up = 0.62, away = 160 } = {}) {
  const first = cut.moves.find((move) => !move.hop)?.from ?? cut.opens;
  return start * (1 - smoother((time - first + down) / down)) + away * smoother((time - cut.closes - 0.04) / up);
}

// Where the middle joint of a folding arm is, over the line between its ends: [along, up] (its links' lengths l and m).
function elbowOf([ax, ay], [bx, by], l, m) {
  const d = Math.hypot(bx - ax, by - ay), k = (d * d + l * l - m * m) / (2 * d), h = Math.sqrt(Math.max(0, l * l - k * k)), u = [(bx - ax) / d, (by - ay) / d];
  if (d > l + m) throw new Error('Waterjet: an arm cannot reach that far.');
  return [ax + u[0] * k - Math.abs(u[1]) * h * Math.sign(u[0] * u[1] || 1), ay + u[1] * k + Math.abs(u[0]) * h];
}

// kit: createCutParts' result, or several of one frame in the order they are cut (nested sheets side by side: the head goes from one to the
//   next, raised by `over`; give only the first of them water). options:
//   base      the folder of waterjet.glb.gz (the tour's own assets.base may be another: give `file` then)
//   finishes  the folder of shop-materials.js and its tiles
//   shown     (pose) => { bed, bridge, head, fade, focus }: each 0 (gone) to 1: the tank and slats; what moves over them, which can go
//             if a close view wants the head alone; the head;
//             `plain`: as it first comes, all of it at once, by a plain fade out of the page's white (else what moves goes as a fine grain);
//             and `fade`, [near, far] mm: the tank goes white with its distance from the sheet's middle, or from `focus` [x, y] on it
//   standoff  how high the nozzle stands over the sheet while it cuts, mm (default 2.5; the kit's jet option takes the same)
//   head      headUp's times and heights; `over`, how high it goes from one sheet to the next (default 60); `park`, [x, y], where it goes when
//             all is cut, in `leave` seconds (default 1)
//   lines     [near, far] mm from the nozzle: where the head's lines are lost with nothing over it (default LINES)
//   middle    where the middle of the nozzle's reach stands, in the sheet's axes (default: the sheet's middle)
export function waterjetMachine(kit, options = {}) {
  const kits = Array.isArray(kit) ? kit : [kit], cuts = kits.map((one) => one.cut), [cut] = cuts, { frame, name } = kits[0], unit = frame.unit, lines = options.lines || LINES, clock = options.clock || ((pose) => pose.channels.cut), shown = options.shown || (() => ({}));
  const middle = options.middle || [(cut.sheet.x[0] + cut.sheet.x[1]) / 2, (cut.sheet.y[0] + cut.sheet.y[1]) / 2], low = SHEET - cut.thickness;
  const reaches = (area, x, y) => area.x[0] - middle[0] >= x[0] && area.x[1] - middle[0] <= x[1] && area.y[0] - middle[1] >= y[0] && area.y[1] - middle[1] <= y[1];
  for (const each of cuts) {
    if (!reaches(each.sheet, WATERJET_ROOM.sheet.x, WATERJET_ROOM.sheet.y)) throw new Error('Waterjet: the sheet is larger than the basin; cut it with no machine (createCutParts, machine: false).');
    if (!reaches(each.box, WATERJET_ROOM.x, WATERJET_ROOM.y)) throw new Error('Waterjet: the head cannot reach all of the piece; turn the sheet, or move the machine (`middle`).');
  }
  if (cuts.some((each, k) => k && (each.opens < cuts[k - 1].closes + 0.2 || each.thickness !== cut.thickness))) throw new Error('Waterjet: one sheet after the other, and of one thickness.');
  const id = (node) => `${name}-machine-${node}`, wide = kits[0].point([middle[0], middle[1], 0]), head = { over: 60, leave: 1, ...options.head };
  // What the one head does at a time, in the sheets' axes: { nozzle: [x, y], jet, up (mm over its cutting height) }.
  // (up as it leaves a sheet, along, and down on the next one's first cut)
  const travels = cuts.slice(1).map((next, k) => ({ from: cuts[k].closes + 0.12, to: next.opens - 0.15, rest: Math.min(0.32, (next.opens - cuts[k].closes) / 2) }));
  function headAt(time) {
    let k = 0; while (k + 1 < cuts.length && time >= cuts[k + 1].opens) k += 1;
    const { nozzle, jet } = cuts[k].at(time), last = cuts.at(-1), travel = travels[k];
    if (travel && time > cuts[k].closes) {
      const u = smoother((time - travel.from) / (travel.to - travel.from)), to = cuts[k + 1].from;
      return { nozzle: [mix(nozzle[0], to[0], u), mix(nozzle[1], to[1], u)], jet, up: head.over * smoother((time - cuts[k].closes - 0.04) / travel.rest) * smoother((cuts[k + 1].opens - time) / travel.rest) };
    }
    const gone = head.park ? smoother((time - last.closes - 0.16) / head.leave) : 0;
    return { nozzle: gone ? [mix(nozzle[0], head.park[0], gone), mix(nozzle[1], head.park[1], gone)] : nozzle, jet, up: headUp(cut, time, { ...head, away: 0 }) + headUp(last, time, { ...head, start: 0 }) };
  }
  const tipAt = (time) => { const { nozzle, up } = headAt(time); return [nozzle[0], nozzle[1], (options.standoff ?? TIP) + up]; };
  const { point, quaternion } = kits[0];
  const stand = (at, presence, more) => ({ position: point(at), quaternion, scale: [1, 1, 1], visible: presence > 0.002, fade: CLEAR, ...more });
  const CLEAR = { focus: wide, near: 1e4, far: 2e4, presence: 1 };
  const reach = ({ fade: [near, far] = [2400, 3600], focus }, presence) => ({ focus: focus ? point([focus[0], focus[1], 0]) : wide, near: near * unit, far: far * unit, presence });
  const cabinet = (pose) => { const now = shown(pose), { bed = 1 } = now; return stand([middle[0], middle[1], low], bed, { opacity: 1, fade: reach(now, bed) }); };
  // What moves over the bed (it does not go white with its distance: near the cut it is over the view, and as a white shape it would hide
  // the bed behind it; a close view of the cut lets it go whole, `bridge`, and keeps the head).
  const moving = (pose, at, more) => { const { bridge = 1, plain } = shown(pose); return stand(at, bridge, { fade: { ...CLEAR, presence: plain && bridge < 1 ? 2 + bridge : smooth(bridge) }, ...more }); };
  const tip = (pose) => tipAt(clock(pose));
  // The folding arms' links: each from its own pivot, x along it, z on the outside of the bend.
  const link = (pose, arm, second) => {
    const [x, y, z] = tip(pose), a = arm === ARM_A, [px, py, pz] = arm.from, to = a ? [middle[0] + x - middle[0] + arm.to[0], low + arm.to[1]] : [-(y + arm.to[0]), z + arm.to[1]];
    const from = a ? [middle[0] + px, low + pz] : [-(middle[1] + py), low + pz], joint = elbowOf(from, to, ...arm.links), [s, e] = second ? [joint, to] : [from, joint], l = Math.hypot(e[0] - s[0], e[1] - s[1]), c = (e[0] - s[0]) / l, n = (e[1] - s[1]) / l;
    return moving(pose, a ? [s[0], middle[1] + py, s[1]] : [x + px, -s[0], s[1]], { quaternion: timesTurn(quaternion, a ? turnOfAxes([c, 0, n], [0, 1, 0], [-n, 0, c]) : turnOfAxes([0, -c, n], [1, 0, 0], [0, n, c])) });
  };
  const PLACES = {
    tank: cabinet,
    slats: cabinet,
    box: (pose) => moving(pose, [tip(pose)[0], middle[1], low]),
    'cover-l': (pose) => { const from = middle[0] + COVER.from; return moving(pose, [from, middle[1], low], { scale: [Math.max(0.05, (tip(pose)[0] + COVER.box[0] - from) / COVER.drawn), 1, 1] }); },
    'cover-r': (pose) => { const from = tip(pose)[0] + COVER.box[1]; return moving(pose, [from, middle[1], low], { scale: [Math.max(0.05, (middle[0] + COVER.to - from) / COVER.drawn), 1, 1] }); },
    arm: (pose) => { const [x, y] = tip(pose); return moving(pose, [x, y, low]); },
    hopper: (pose) => { const [x, y] = tip(pose); return moving(pose, [x, y, low], { opacity: 0.24 }); },
    'fold-u': (pose) => { const [x, y, z] = tip(pose); return moving(pose, [x, y, low + UPRIGHT.above], { scale: [1, 1, Math.max(0.05, (z + UPRIGHT.cap - low - UPRIGHT.above) / UPRIGHT.drawn)] }); },
    'fold-d': (pose) => { const [x, y, z] = tip(pose); return moving(pose, [x, y, low + UPRIGHT.below], { scale: [1, 1, Math.max(0.05, (low + UPRIGHT.below - z - UPRIGHT.shoe) / UPRIGHT.drawn)] }); },
    // (as what is over it goes, the head's lines have nothing to run to: they are lost on their way up while it is still half there)
    head: (pose) => {
      const { head: there = 1, bridge = 1, plain } = shown(pose), at = tip(pose), first = plain && there < 1, alone = first ? 1e-3 : Math.max(1e-3, clamp((1 - bridge) / 0.45));
      return stand(at, there, { fade: { focus: point(at), near: lines[0] / alone * unit, far: lines[1] / alone * unit, presence: first ? 2 + there : there } });
    },
    mast: (pose) => moving(pose, tip(pose)),
    'link-a1': (pose) => link(pose, ARM_A, false), 'link-a2': (pose) => link(pose, ARM_A, true), 'link-b1': (pose) => link(pose, ARM_B, false), 'link-b2': (pose) => link(pose, ARM_B, true),
  };
  const parts = Object.keys(PLACES).map((node) => Object.freeze({ name: id(node), file: 'waterjet', node: `wj-${node.startsWith('cover') ? 'cover' : node}`, material: node === 'slats' ? { machine: true, shader: SLATS } : node === 'tank' ? { machine: true } : { shader: VANISH, ...(node === 'head' ? { envMapIntensity: 1.7 } : {}) }, cast: node === 'head' || node === 'slats', ...(node === 'tank' ? { receive: false } : {}),
    ...(node === 'hopper' ? { renderOrder: 2 } : {}), ...(node === 'hopper' ? {} : { fades: false }), place: (channels, pose) => PLACES[node](pose) }));
  const base = options.base || './assets/model-tour/waterjet-20261223/';
  return {
    parts, tipAt, middle, file: { waterjet: { file: options.file || 'waterjet.glb.gz', scale: unit } },
    // What stirs the water (the kit's `shown.under`): the one head's jet, whichever cut it is on.
    jetAt: (time) => { const { nozzle, jet } = headAt(time); return { nozzle, jet }; },
    has: (part) => part.startsWith(`${name}-machine-`),
    // Whether the machine is there to be shown, for the kit's `shown.machine` (pose.assets: the engine's list of files in use).
    live: (pose) => !pose.assets || pose.assets.has('waterjet'),
    place: (part, pose) => PLACES[part.slice(name.length + 9)]?.(pose) || null,
    // For a tour with no other loaded models: tour.assets as it is.
    assets: Object.freeze({ base, wait: options.wait ?? 4000, sets: [['waterjet']], files: { waterjet: { file: 'waterjet.glb.gz', scale: unit } }, parts,
      finish: async ({ base: from }) => {
        const folder = new URL(options.finishes || '../steering-machines-20261221/', from).href, { shopMaterials } = await import(`${folder}shop-materials.js`), library = shopMaterials({ base: folder });
        return { get: (finish, ao) => (finish.startsWith('shop-') ? library.get(finish, ao) : null), dispose: library.dispose };
      } }),
  };
}
// The basin's water, for the kit that has it: `water: basinAt(middle)` (middle: the machine's own option, in the sheet's axes): grey with garnet.
export const basinAt = ([x, y]) => ({ tone: '#3a3d3e', z: -40, basin: { x: WATERJET_ROOM.water.x.map((v) => v + x), y: WATERJET_ROOM.water.y.map((v) => v + y) } });

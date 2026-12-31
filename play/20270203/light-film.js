// The film every game's light falls on: one curve with a white point, a small grade for each game, and a grain too fine to see that keeps soft shades from breaking into bands.
// A play asks for it with `film: { white, warm, contrast, colour }` in what create() returns (frame.js does the rest); without it a play keeps the old curve. All about it: tools/studio-play-20270119/light.md.
//   exposure  1        how much light reaches the film. Or instead
//   white     1.2      the light (linear, albedo x light) of the brightest white thing in full sun: it lands at 243 of 255, so that only glints and lamps are brighter
//   warm      0        -0.16 (cool) to 0.15 (golden): the white balance; greys turn, black stays black
//   contrast  0        -0.15 to 0.60: steeper round the middle grey; black and white stay where they are
//   colour    1        0 (grey) to 1.55
//   noViolet  false    where red and blue light meet, green is brought up, as in the hall (hall-tone.js). Not for a game with something pink in it
// How it reaches every material: three.js gives all of them one number, toneMappingExposure. A plain number under 1024 is an exposure; a larger one holds exposure and grade together, in whole bits. So a grade
// may change from picture to picture, no shader is built anew for it, and nothing is left behind in the next game's. Its slot is three's "neutral" curve, which nobody else here uses.
import * as THREE from 'three';

// Straight in the middle, a short foot, a long shoulder (after H. Uchimura, "HDR theory and practice", 2017). In: light x exposure. Out: linear, 0 to 1.
const FOOT = 0.22, KNEE = 0.42, SOFT = 1.22, S0 = FOOT + (1 - FOOT) * KNEE, C2 = 1 / (1 - S0), PIVOT = 0.18, WHITE = S0 - Math.log((1 - 0.896) / (1 - S0)) / C2; // (0.896: 243 of 255)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), f = (v) => { const s = Number(v).toFixed(6); return s; };

/* ---------- grade and exposure in one number ---------- */
const bits = ({ exposure, white, warm = 0, contrast = 0, colour = 1, noViolet = false }) => ({ e: clamp(Math.round((Math.log2(exposure ?? (white ? WHITE / white : 1)) + 3) / 6 * 510) + 1, 1, 511), c: clamp(Math.round(colour * 20), 0, 31), k: clamp(Math.round(contrast * 20) + 3, 0, 15), w: clamp(Math.round(warm * 100) + 16, 0, 31), v: noViolet ? 1 : 0 });
const pack = (look) => { const { e, c, k, w, v } = bits(look); return e * 32768 + c * 1024 + k * 64 + w * 2 + v; };
const read = (n) => (n < 1024 ? { exposure: n, warm: 0, contrast: 0, colour: 1, noViolet: false } : { exposure: 2 ** (((n >> 15) - 1) / 510 * 6 - 3), colour: ((n >> 10) & 31) / 20, contrast: (((n >> 6) & 15) - 3) / 20, warm: (((n >> 1) & 31) - 16) / 100, noViolet: !!(n & 1) });
export const numberOf = (look) => (typeof look === 'number' ? look : pack(look)), lookOf = read;

/* ---------- the curve, for shaders ---------- */
const CURVE = `vec3 filmCurve( vec3 c ) { float most = max( c.r, max( c.g, c.b ) ); c += 0.06 * max( most - 1.0, 0.0 ); /* (what is brighter than white grows pale, as on film) */
	vec3 foot = ${f(FOOT)} * pow( c / ${f(FOOT)}, vec3( ${f(SOFT)} ) ), top = 1.0 - ${f(1 - S0)} * exp( - ${f(C2)} * ( c - ${f(S0)} ) ), w0 = 1.0 - smoothstep( vec3( 0.0 ), vec3( ${f(FOOT)} ), c ), w2 = step( vec3( ${f(S0)} ), c ); return clamp( foot * w0 + c * ( 1.0 - w0 - w2 ) + top * w2, 0.0, 1.0 ); }
vec3 filmGrade( vec3 c, float colour, float contrast, float noViolet ) { float k = 1.0 + contrast; vec3 low = ${f(PIVOT)} * pow( max( c, vec3( 1e-6 ) ) / ${f(PIVOT)}, vec3( k ) ), high = 1.0 - ${f(1 - PIVOT)} * pow( max( 1.0 - c, vec3( 0.0 ) ) / ${f(1 - PIVOT)}, vec3( k ) ); c = mix( low, high, step( vec3( ${f(PIVOT)} ), c ) );
	c = clamp( mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, colour ), 0.0, 1.0 ); c.g += 0.8 * noViolet * max( 0.0, min( c.r, c.b ) + 0.2 * max( 0.0, c.b - c.r ) - c.g ); return c; }`;
const SLOT = `${CURVE}
vec3 NeutralToneMapping( vec3 color ) { color = max( color, vec3( 0.0 ) );
	if ( toneMappingExposure < 1024.0 ) color = filmCurve( color * toneMappingExposure );
	else { int n = int( toneMappingExposure + 0.5 ); float warm = float( ( n >> 1 ) & 31 ) * 0.01 - 0.16; vec3 tint = vec3( 1.0 + warm, 1.0 + 0.12 * warm, 1.0 - 1.25 * warm ); tint /= dot( tint, vec3( 0.2126, 0.7152, 0.0722 ) );
		color = filmGrade( filmCurve( color * tint * exp2( float( ( n >> 15 ) - 1 ) * ${f(6 / 510)} - 3.0 ) ), float( ( n >> 10 ) & 31 ) * 0.05, float( ( ( n >> 6 ) & 15 ) - 3 ) * 0.05, float( n & 1 ) ); }
	color += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) * 0.0089 * pow( max( color, vec3( 0.0015 ) ), vec3( 0.5833 ) ); return clamp( color, 0.0, 1.0 ); /* (half a step of the screen, up or down) */
}`;
// The same backwards: a picture that is finished already (a photograph, the hall) becomes the light that this film turns into the picture again. Linear in, light x exposure out.
export const UNFILM = `vec3 unfilm( vec3 y ) { y = clamp( y, 0.0, 0.985 ); vec3 x = mix( ${f(FOOT)} * pow( max( y, vec3( 1e-5 ) ) / ${f(FOOT)}, vec3( ${f(1 / SOFT)} ) ), y, smoothstep( vec3( 0.0 ), vec3( ${f(FOOT)} ), y ) ); x = y / max( mix( pow( max( x, vec3( 1e-5 ) ) / ${f(FOOT)}, vec3( ${f(SOFT - 1)} ) ), vec3( 1.0 ), smoothstep( vec3( 0.0 ), vec3( ${f(FOOT)} ), x ) ), vec3( 0.05 ) ); /* (one good guess and one step: right to a fifth of a step of the screen) */ vec3 top = ${f(S0)} - log( max( 1.0 - y, vec3( 0.015 ) ) / ${f(1 - S0)} ) * ${f(1 - S0)}; return mix( x, top, step( vec3( ${f(S0)} ), y ) ); }`;

/* ---------- the same on numbers, for tests and for choosing colours ---------- */
export function filmed(rgb, look = 1) {
  const { exposure, warm, contrast, colour, noViolet } = read(numberOf(look)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, L = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  let tint = [1 + warm, 1 + 0.12 * warm, 1 - 1.25 * warm]; const by = L(tint); let c = rgb.map((v, i) => Math.max(0, v * exposure * tint[i] / by)); const most = Math.max(...c);
  c = c.map((v) => { v += 0.06 * Math.max(most - 1, 0); const w0 = 1 - step(0, FOOT, v), w2 = v >= S0 ? 1 : 0; return clamp(FOOT * (v / FOOT) ** SOFT * w0 + v * (1 - w0 - w2) + (1 - (1 - S0) * Math.exp(-C2 * (v - S0))) * w2, 0, 1); });
  if (typeof look === 'number' && look < 1024) return c; const k = 1 + contrast; c = c.map((v) => (v < PIVOT ? PIVOT * (Math.max(v, 1e-6) / PIVOT) ** k : 1 - (1 - PIVOT) * ((1 - v) / (1 - PIVOT)) ** k)); const grey = L(c); c = c.map((v) => clamp(grey + (v - grey) * colour, 0, 1)); if (noViolet) c[1] += 0.8 * Math.max(0, Math.min(c[0], c[2]) + 0.2 * Math.max(0, c[2] - c[0]) - c[1]); return c;
}
export const shown = (linear) => linear.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));

/* ---------- into the renderer ---------- */
// (the place is asked for again each time: the hall puts the whole text back as it was when it goes)
export function installFilm() {
  const text = THREE.ShaderChunk.tonemapping_pars_fragment; if (text.includes(SLOT)) return; const from = text.indexOf('vec3 filmCurve(') >= 0 ? text.indexOf('vec3 filmCurve(') : text.indexOf('vec3 NeutralToneMapping'), end = text.indexOf('\n}', text.indexOf('vec3 NeutralToneMapping')) + 2;
  if (from < 0 || end < 2) throw new Error('three.js has no place for the film curve.'); THREE.ShaderChunk.tonemapping_pars_fragment = text.slice(0, from) + SLOT + text.slice(end);
}
// look: a number (exposure alone) or the grade described above. Costs nothing when called for every picture.
export function film(renderer, look = 1) { installFilm(); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = numberOf(look); }
// For what a game builds or draws while it loads: `work()` with this film, and the renderer as it was afterwards, for the room may still be in the picture. (Shaders are bound to the curve: built before it is set, they would be built again at the first picture.)
export function withFilm(renderer, look, work) { const was = [renderer.toneMapping, renderer.toneMappingExposure]; film(renderer, look); try { return work(); } finally { [renderer.toneMapping, renderer.toneMappingExposure] = was; } }

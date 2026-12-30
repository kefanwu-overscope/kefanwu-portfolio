// The hall's look in one step: distance haze, a little more colour, exposure, and the curve of the approved pictures.
// The pictures came out of Blender through AgX with the look "Medium High Contrast"; three.js' own AgX has no such look and comes out
// paler in strong colours. The steps here are those of Blender's: a matrix, the logarithm, the look's step in colour, one curve for all three,
// then the hue drawn most of the way back to where it was before the curve, and a matrix. Without that step of the hue a bright amber came out
// lemon and a bright green yellowish. The numbers are fitted against Blender's own colour table on the hall's own paints
// (tools/studio-play-20270119/hall/web/tone-fit.py): 1.44 of 255 off on average, 4.62 at the 95th percentile.
// `veil` stands for the soft glow which the pictures got around their lamps afterwards: it lifts the dark places by about 5 of 255. The
// glow itself would need the whole picture once more; this is its mean, and the dark places come out closer by a third.
import { ShaderChunk } from 'three';

export const TONE = Object.freeze({
  exposure: 2 ** 0.08, saturation: 1.16, veil: 0.006, low: -7, high: 6,
  into: [[0.573676, 0.34301, 0.083314], [0.121344, 0.748151, 0.130504], [0.098302, 0.161081, 0.740617]], look: 0.88709,
  curve: [0.0194, -2.87177, 42.39219, -226.1269, 601.69553, -820.02714, 551.81753, -145.87293], hue: 0.78622,
  out: [[1.984678, -0.863058, -0.121619], [-0.228653, 1.306182, -0.07753], [-0.219221, -0.285267, 1.504487]],
});
// No violet in this hall: where red and blue light meet and green stays behind both, green is brought most of the way up, and the place
// turns grey-blue. Pure reds, oranges and blues have no such gap and stay as they are.
// Blue paint with red light on it leans to violet long before that: green is therefore held a fifth of the way from red to blue, which is where
// the bluest places of the approved pictures end (a hue of 225 degrees).
export const NO_VIOLET = 0.8, BLUE_ENDS = 0.2;
// Dusty air: at `far` metres behind `near` the picture has gone `share` of the way to this colour.
export const HAZE = Object.freeze({ color: [0.10, 0.12, 0.16], share: 0.10, near: 8, far: 26 });

const times = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
const within = (v) => { const low = Math.min(...v), high = Math.max(...v); return v.map((c) => (c - low) / Math.max(high - low, 1e-6)); }; // 0 for the least of the three, 1 for the most
const encode = (v) => (v <= 0.0031308 ? 12.92 * Math.max(v, 0) : 1.055 * v ** (1 / 2.4) - 0.055);
// More colour as Blender's Hue/Saturation step does it: beyond the full colour it goes on and cuts at zero, which is why the hall's orange
// (1, .13, 0) is so red in the approved pictures.
// The same on numbers: scene colour (linear) in, what the screen shows (0 to 1) out.
export function tone(color, { exposure = TONE.exposure, saturation = TONE.saturation, veil = TONE.veil } = {}) {
  color = color.map((c) => c + veil);
  const high = Math.max(...color);
  let v = times(TONE.into, color.map((c) => Math.max(0, high - (high - c) * saturation) * exposure)).map((c) => (Math.log2(Math.max(c, 1e-6) / 0.18) - TONE.low) / (TONE.high - TONE.low));
  const grey = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; v = v.map((c) => Math.min(Math.max(grey + (c - grey) * TONE.look, 0), 1));
  const was = within(v.map((c) => 2 ** ((TONE.high - TONE.low) * c))), now = v.map((x) => Math.max(0, TONE.curve.reduceRight((sum, c) => sum * x + c, 0)) ** 2.2), is = within(now), low = Math.min(...now), far = Math.max(...now) - low;
  const [r, g, b] = times(TONE.out, is.map((c, i) => low + far * (c + TONE.hue * (was[i] - c)))).map((c) => Math.min(Math.max(c, 0), 1));
  const least = Math.min(r, b) + BLUE_ENDS * Math.max(0, b - r);
  return [r, g + NO_VIOLET * Math.max(0, least - g), b].map(encode);
}

const f = (x) => { const s = String(x); return /[.e]/.test(s) ? s : `${s}.0`; }, columns = (m) => `mat3(${[0, 1, 2].map((c) => m.map((row) => f(row[c])).join(', ')).join(', ')})`;
export const TONE_GLSL = /* glsl */`
vec3 hallWithin( vec3 c ) { float low = min( c.r, min( c.g, c.b ) ); return ( c - low ) / max( max( c.r, max( c.g, c.b ) ) - low, 1e-6 ); }
vec3 hallTone( vec3 c ) {
  c += ${f(TONE.veil)};
  float high = max( c.r, max( c.g, c.b ) );
  c = max( vec3( 0.0 ), high - ( high - c ) * ${f(TONE.saturation)} ) * toneMappingExposure;
  c = ( log2( max( ${columns(TONE.into)} * c, vec3( 1e-6 ) ) / 0.18 ) - ${f(TONE.low)} ) / ${f(TONE.high - TONE.low)};
  c = clamp( mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, ${f(TONE.look)} ), 0.0, 1.0 ); vec3 was = hallWithin( exp2( ${f(TONE.high - TONE.low)} * c ) );
  c = ${TONE.curve.slice(0, -1).reduceRight((sum, k) => `${f(k)} + c * ( ${sum} )`, f(TONE.curve.at(-1)))};
  c = pow( max( c, vec3( 0.0 ) ), vec3( 2.2 ) ); float low = min( c.r, min( c.g, c.b ) ); c = low + ( max( c.r, max( c.g, c.b ) ) - low ) * mix( hallWithin( c ), was, ${f(TONE.hue)} );
  c = clamp( ${columns(TONE.out)} * c, 0.0, 1.0 ); c.g += ${f(NO_VIOLET)} * max( 0.0, min( c.r, c.b ) + ${f(BLUE_ENDS)} * max( 0.0, c.b - c.r ) - c.g ); return c;
}`;

const EMPTY = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
let users = 0, before = null;
// Every material of the hall goes through the renderer's "custom" curve, the project's own models too. The place for it in three.js is
// one shared piece of shader text: it is put in while a hall is open and taken out again with the last one.
export function installTone() {
  if (!users++) {
    before = ShaderChunk.tonemapping_pars_fragment;
    if (!before.includes(EMPTY)) { users = 0; throw new Error('three.js has moved its custom tone mapping'); }
    ShaderChunk.tonemapping_pars_fragment = before.replace(EMPTY, `${TONE_GLSL}\nvec3 CustomToneMapping( vec3 color ) { return hallTone( color ); }`);
  }
  let mine = true;
  return () => { if (!mine) return; mine = false; if (!--users) { ShaderChunk.tonemapping_pars_fragment = before; before = null; } };
}

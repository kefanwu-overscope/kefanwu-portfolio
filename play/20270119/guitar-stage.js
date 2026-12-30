// The set of the two guitars: the project's own published model before the light wall of the music corner (guitar-ground.js), its switch and knobs as parts
// that turn, and the soft lights that show where a finger is. Everything stands in the world of guitar-view.js (x to the nut, y out of the front).
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAMP, toWorld } from './guitar-view.js';
import { LEVER } from './guitar-map.js';
import { createGround } from './guitar-ground.js';
import { WARM, mirrorOf, shine } from './guitar-light.js';

const MOVING = /^(knob|knurl|index)_(volume|tone)$|^lever(_tip)?$|^string_[1-6]$/;

// ---- light ----
// The hall round the guitar, as metal and lacquer show it: y is out of the guitar's front, so its floor is the wall the guitar hangs on, blue with its light
// tubes, and its ceiling is the hall over the visitor's shoulder. There hang two pairs of tubes, leaning as those on the wall do: one overhead,
// where the white front shows it from the start screen's place, one high on the left wall, where it shows it from over the neck. (LINES: middle x and z, how wide,
// how long, how far turned, colour, light. BESIDE: how high, how thick, colour, light)
const LINES = [[-1.15, -4.6, 0.62, 15, -0.75, 0xffffff, 11], [0.35, -5.4, 0.2, 15, -0.75, 0xfff0c4, 9]], BESIDE = [[5.15, 0.4, 0xffffff, 11], [5.95, 0.14, 0xfff0c4, 9]];
const surroundings = (ctx) => mirrorOf(ctx, (add) => {
  add(20, 12, 20, [0, 4, 0], 0xa9b1b7, 0.6); add(7, 0.1, 5, [6.6, 9.75, 2.2], 0x4b545b, 0.35, [6.6, 0, 2.2]); add(6, 0.1, 5, [-6.4, 9.75, 3.4], 0x4b545b, 0.35, [-6.4, 0, 3.4]); // (dark fields between the lamps: the knobs and nuts of the front show them as black) for (const [x, z, w, d] of [[0, -9.7, 19, 0.1], [0, 9.7, 19, 0.1], [-9.7, 0, 0.1, 19], [9.7, 0, 0.1, 19]]) add(w, 2.6, d, [x, 0.2, z], 0x39434c, 0.45).rotation.set(0, x || z > 0 ? Math.PI : 0, 0); // (a dark band all round: what makes chrome look like chrome)
  add(20, 0.1, 20, [0, -1.95, 0], 0x5a9cc4, 0.85, [0, 9, 0]); for (const [x, w, c] of [[-6.4, 0.5, 0xf2fbff], [5.6, 0.5, 0xf2fbff], [6.8, 0.3, 0xffe9a8]]) add(w, 0.12, 19, [x, -1.88, 0], c, 5, [x, 9, 0]);
  for (const [x, z, w, long, turn, c, p] of LINES) add(w, 0.1, long, [x, 9.6, z], c, p, [x, 0, z]).rotation.set(0, turn, 0); for (const [y, h, c, p] of BESIDE) add(0.1, h, 13, [-9.8, y, -2], c, p, [0, y, -2]).rotation.set(0.21, 0, 0);
  add(2.6, 4.6, 0.1, [-7.6, 5.4, -8.4], 0xfffaf2, 5.5, [0, 0, 0]); add(3.6, 0.8, 0.1, [0.6, 6.4, -8.6], 0xffffff, 6, [0, 0, 0]); // the lamp and its fellow
  add(7, 0.5, 0.1, [1, 5.4, 6.8], 0xe4f0ff, 5, [0, 0, 0]); // a window's strip, behind the visitor
  add(0.45, 5, 0.1, [9.4, 4.6, -2], 0xffe2a0, 5, [0, 0, 0]); add(0.7, 5, 0.1, [-9.4, 3, 2], 0x9fdcff, 4, [0, 0, 0]);
}, 0.006);

// A shadow edge without grain: a tent over the shadow map in nine filtered looks, in place of three.js's five scattered ones, whose
// pattern reads as woven cloth on pale wood.
function smoothShadows(THREE) {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('float getShadow('), to = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if (from < 0 || to < from) return chunk;
  const looks = ['x', 'y', 'z'].flatMap((a) => ['x', 'y', 'z'].map((b) => `uw.${a} * vw.${b} * texture( shadowMap, vec3( base + vec2( u.${a}, v.${b} ), c.z ) )`)).join(' + ');
  return `${chunk.slice(0, from)}float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; float shadow = 1.0;
    if ( all( greaterThan( c.xy, vec2( 0.0 ) ) ) && all( lessThan( c.xy, vec2( 1.0 ) ) ) && c.z <= 1.0 ) {
      vec2 texel = shadowRadius / shadowMapSize, at = c.xy / texel, base = floor( at + 0.5 ), f = at + 0.5 - base; base = ( base - 0.5 ) * texel;
      vec3 uw = vec3( 4.0 - 3.0 * f.x, 7.0, 1.0 + 3.0 * f.x ), vw = vec3( 4.0 - 3.0 * f.y, 7.0, 1.0 + 3.0 * f.y );
      vec3 u = vec3( ( 3.0 - 2.0 * f.x ) / uw.x - 2.0, ( 3.0 + f.x ) / uw.y, f.x / uw.z + 2.0 ) * texel.x, v = vec3( ( 3.0 - 2.0 * f.y ) / vw.x - 2.0, ( 3.0 + f.y ) / vw.y, f.y / vw.z + 2.0 ) * texel.y;
      shadow = ( ${looks} ) / 144.0; }
    vec2 far = ( ( c.xy - 0.5 ) * vec2( 3.1, 1.5 ) - vec2( 0.42, -0.3 ) ) / 1.7; // (the lamp hangs over the body's upper bout: farther out its light is weaker, along the front and down the neck)
    return mix( 1.0, shadow, shadowIntensity ) / ( 1.0 + dot( far, far ) );
  }
  ${chunk.slice(to)}`;
}
function soften(THREE, materials) {
  const chunk = smoothShadows(THREE);
  for (const m of materials) { const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = function (shader, renderer) { before?.call(this, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', chunk); }; m.customProgramCacheKey = () => `${key ? key() : ''}|soft`; m.needsUpdate = true; }
}

// ---- the guitar ----
export async function buildStage(ctx, g) {
  const { THREE } = ctx, { scene } = ctx.stage, model = await ctx.models.detail(g.key);
  scene.background = null;
  scene.environment = surroundings(ctx); scene.environmentIntensity = 0.7; shine(model.materials, scene.environment, { metal: 0.85 });
  model.root.updateMatrixWorld(true);

  // Parts that never move are joined, one mesh for each finish: a guitar of a hundred parts is then drawn in some twenty strokes.
  const still = new Map(), moving = {}, tubes = [], guitar = new THREE.Group();
  for (const node of [...model.nodes || []]) {
    if (!node.isMesh) continue; let seen = node.visible, up = node.parent; while (up && up !== model.root) { seen &&= up.visible; up = up.parent; }
    if (!seen) { node.removeFromParent(); node.geometry?.dispose(); continue; }
    if (/^string_/.test(node.name)) { tubes[Number(node.name.slice(7)) - 1] = node; continue; }
    if (MOVING.test(node.name)) { moving[node.name] = node; continue; }
    if (Array.isArray(node.material)) continue;
    const kind = `${node.material.uuid}|${Object.keys(node.geometry.attributes).sort()}|${!!node.geometry.index}|${node.castShadow}|${node.receiveShadow}`; if (!still.has(kind)) still.set(kind, []); still.get(kind).push(node);
  }
  for (const list of still.values()) {
    if (list.length < 2) continue; const joined = mergeGeometries(list.map((n) => n.geometry), false); if (!joined) continue;
    const mesh = new THREE.Mesh(joined, list[0].material); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.name = list[0].material.name; list[0].parent.add(mesh); for (const n of list) { n.removeFromParent(); n.geometry.dispose(); }
  }
  // a lacquered body shows the light tubes (its white a little darker, or it burns out and they do not show)
  const lacquer = model.materials?.find((m) => /^Body/.test(m.name)); if (lacquer && 'clearcoat' in lacquer) { lacquer.clearcoat = 1; lacquer.clearcoatRoughness = 0.03; if (g.key === 'telecaster') lacquer.color.multiplyScalar(0.7); }
  guitar.add(model.root); scene.add(guitar);
  const ground = createGround(ctx, g);

  // knobs turn about their own axis, the lever about its foot
  const pivot = (names, at, axis) => { const group = new THREE.Group(), home = toWorld(g, at); group.position.set(...home); scene.add(group); const parts = names.map((n) => moving[n]).filter(Boolean); for (const part of parts) { part.updateWorldMatrix(true, false); group.attach(part); } return { group, axis, home, parts }; };
  const parts = { volume: pivot(['knob_volume', 'knurl_volume', 'index_volume'], g.controls.volume, 'y'), tone: pivot(['knob_tone', 'knurl_tone', 'index_tone'], g.controls.tone, 'y'), lever: pivot(['lever', 'lever_tip'], g.controls.leverFoot, 'z') };
  // a set screw in the side of a knob that has none in the model, so that one sees how far it is turned
  const line = new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.5, metalness: 0.4 }), screw = new THREE.CylinderGeometry(0.0042, 0.0042, 0.008, 14);
  for (const name of ['volume', 'tone']) { const box = new THREE.Box3(), own = parts[name].parts; for (const part of own) if (/^knob/.test(part.name)) box.expandByObject(part); parts[name].top = box.isEmpty() ? parts[name].home[1] + 0.05 : box.max.y; if (own.some((part) => /^index/.test(part.name))) continue; const mark = new THREE.Mesh(screw, line); mark.rotation.x = Math.PI / 2; mark.position.set(0, (box.min.y + box.max.y) / 2 - parts[name].home[1] + 0.004, 0.0028 - g.controls.knobRadius); mark.castShadow = true; parts[name].group.add(mark); }

  // ---- lamps ----
  const key = new THREE.DirectionalLight(WARM, 2.7), way = new THREE.Vector3(...LAMP).normalize(); key.castShadow = true;
  const cam = key.shadow.camera, detail = 2048; key.shadow.mapSize.set(detail, detail / 2); key.shadow.bias = -0.0003; key.shadow.radius = 1;
  scene.add(key, key.target, new THREE.HemisphereLight(0xeaf6ff, 0x6ea6cc, 0.45));
  // (the shadow covers the whole guitar, always: its edges stay as soft, whatever is looked at)
  key.target.position.set(0.95, 0.05, 0); key.position.copy(key.target.position).addScaledVector(way, 4); cam.left = -1.55; cam.right = 1.55; cam.top = 0.75; cam.bottom = -0.75; cam.near = 2.2; cam.far = 5.6; key.shadow.normalBias = 3.1 / detail * 2.4;

  scene.updateMatrixWorld(true); ground.cast([guitar, ...Object.values(parts).map((p) => p.group)]);
  const worn = new Set(); scene.traverse((n) => { if (n.isMesh && n.receiveShadow && !Array.isArray(n.material) && !n.material.isShaderMaterial) worn.add(n.material); }); soften(THREE, worn);
  // At the very rim of the body the clear coat becomes a full mirror and shows the dark side of the hall: on a white body a row of dark dots, one pixel wide. Its mirror there is held back.
  if (lacquer && lacquer.clearcoat) { const before = lacquer.onBeforeCompile, key = lacquer.customProgramCacheKey?.bind(lacquer); lacquer.onBeforeCompile = (shader, renderer) => { before?.call(lacquer, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tmaterial.clearcoatF90 = .16;'); }; lacquer.customProgramCacheKey = () => `${key ? key() : ''}|rim`; lacquer.needsUpdate = true; }

  const turn = { volume: 0, tone: 0, lever: LEVER[0] };
  return {
    model, guitar, ground, key, tubes, parts, names: Object.keys(moving),
    // the knobs and the switch go where they are set, softly
    controls(set, dt) { let moved = false; for (const [name, goal] of [['volume', (1 - set.volume) * 4.9], ['tone', (1 - set.tone) * 4.9], ['lever', LEVER[set.pickup]]]) { const by = (goal - turn[name]) * (1 - Math.exp(-(name === 'lever' ? 26 : 34) * dt)); if (Math.abs(by) > 1e-6) { turn[name] += by; moved = true; } parts[name].group.rotation[parts[name].axis] = name === 'lever' ? -turn.lever : turn[name]; } return moved; },
    // where a control is in the world: its middle, on top
    spot(name) { const p = parts[name].home; return name === 'lever' ? toWorld(g, g.controls.leverTip) : [p[0], parts[name].top, p[2]]; },
  };
}

// ---- marks of light on the wood ----
// One mesh of flat pieces just over the fingerboard, each a soft disc, a ring, a cell between two frets or a cross. Added to what is below, so the
// grain and the inlays stay to be seen; the strings lie above them.
export const DISC = 0, RING = 1, CELL = 2, CROSS = 3, WAVE = 4;
export function createMarks(ctx, g, most = 32) {
  const { THREE } = ctx, shape = new THREE.InstancedBufferGeometry(), at = new Float32Array(3 * most), size = new Float32Array(2 * most), look = new Float32Array(4 * most), tint = new Float32Array(3 * most);
  shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); shape.setIndex([0, 2, 1, 0, 3, 2]);
  const fields = { at: new THREE.InstancedBufferAttribute(at, 3), size: new THREE.InstancedBufferAttribute(size, 2), look: new THREE.InstancedBufferAttribute(look, 4), tint: new THREE.InstancedBufferAttribute(tint, 3) };
  for (const [name, field] of Object.entries(fields)) { field.setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, field); }
  const paint = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 at; attribute vec2 size; attribute vec4 look; attribute vec3 tint; varying vec2 p; varying vec2 s; varying vec4 l; varying vec3 c;
      void main() { s = size; p = position.xz * (size + .4 * min(size.x, size.y)); l = look; c = tint; gl_Position = projectionMatrix * viewMatrix * vec4(at + vec3(p.x, 0., p.y), 1.); }`,
    // look: kind, how bright, part of the ring (1: all of it), how solid the middle is
    fragmentShader: `varying vec2 p; varying vec2 s; varying vec4 l; varying vec3 c;
      float line(float d, float w) { float e = fwidth(d); return 1. - smoothstep(w - e, w + e, abs(d)); }
      void main() {
        float r = min(s.x, s.y), d = length(p), a = 0., cover = 0.; int kind = int(l.x + .5);
        if (kind == 0) { d = length(max(abs(p) - s + r, 0.)); float e = fwidth(d), disc = 1. - smoothstep(r * .8 - e, r * .8 + e, d), glow = exp(-3. * max(0., d - r * .7) * max(0., d - r * .7) / (r * r * .09)) * .5; a = disc * (.55 + .45 * l.w) + glow * (1. - disc); cover = disc * l.w;
          float rim = line(d - r * .8, r * .085); if (l.w > .75) { gl_FragColor = vec4(mix(c * disc, vec3(1.), rim), max(disc * .96, rim)) * l.y; return; } } // (a clear disc with a white rim, crisp at any size; longer than high: a pill, for two letters)
        else if (kind == 1) { float way = atan(p.y, -p.x) / 6.2831853 + .5; float on = step(way, l.z); float edge = line(d - r * .74, r * .15); a = edge * mix(.16, 1., on) + exp(-4. * d * d / (r * r)) * .35 * l.w; cover = edge * on * .9 + (1. - edge) * .72 * exp(-14. * (d - r * .74) * (d - r * .74) / (r * r)); }
        else if (kind == 2) { vec2 q = abs(p) - s + vec2(r * .45); float b = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r * .45, e = fwidth(b); a = (1. - smoothstep(-e, e, b)) * .55 + line(b + e * 1.2, e * 1.1) * .6; }
        else if (kind == 4) { float w = .1 * r * l.w; a = line(d - r * .86, w) + .4 * smoothstep(.1, .86, d / r) * (1. - smoothstep(r * .86, r * .86 + w, d)) * l.w; }
        else { vec2 q = vec2(p.x + p.y, p.x - p.y) * .7071; float x = min(max(abs(q.x) - r * .7, abs(q.y) - r * .1), max(abs(q.y) - r * .7, abs(q.x) - r * .1)), e = fwidth(x); a = 1. - smoothstep(-e, e, x); cover = a * .7; }
        gl_FragColor = vec4(c * a * l.y, cover * l.y);
      }` });
  const mesh = new THREE.Mesh(shape, paint); mesh.frustumCulled = false; mesh.renderOrder = 2; ctx.stage.scene.add(mesh); let n = 0;
  const api = { mesh, begin() { n = 0; },
    // x and z in the world, y the height (over the board, or over the fret wires with `over`), color: a THREE.Color in the display's own values
    add(kind, x, y, z, sx, sz, color, bright = 1, part = 1, solid = 0) { if (n >= most || bright < 0.004) return; at.set([x, y, z], 3 * n); size.set([sx, sz], 2 * n); look.set([kind, bright, part, solid], 4 * n); tint.set([color.r, color.g, color.b], 3 * n); n++; },
    end() { shape.instanceCount = n; mesh.visible = n > 0; for (const field of Object.values(fields)) { field.needsUpdate = true; } } };
  return api;
}

// The six strings: wound and plain steel, pressed down to the fret, pushed aside by a bend, and swinging after a pluck.
//
// A string that sounds swings some hundred times a second: an eye, or a picture that is open for a sixtieth of a second, sees no line but a clear band
// between two brighter edges, where the string turns back. That is what is drawn here: a band whose thickness at each place follows from the string's
// own radius and swing (the share of the time it covers that place), and the string itself again as the swing dies. The band has the shape of a
// plucked string: at first with the corner at the place it was plucked, then the even arch that is left when the high partials are gone.
import { LAMP } from './guitar-view.js';
import { STRINGS, FRETS, SHAPE_POINTS, share, stringPoint, stringShape } from './guitar-map.js';

export const WOUND = 3; // the thick strings with a winding round them: E A D
export const WIDE = Object.freeze([0.0074, 0.007, 0.0066, 0.006, 0.0055, 0.005]); // the widest swing to each side after a hard pluck, in the model's units: about a third of the way to the next string (a little more than real, so that it shows)
export const CLOSER = 1.35; // and a little wider where the camera stands close to the nut, near which a string hardly swings
export const SIDES = 10;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// How wide the band is at each point, to the thin side and to the thick one, in the model's units. swing: the widest. Numbers only (tested).
export function band(g, string, { fret, press, bend, swing, pluck, corner }, still, more, less, scratch) {
  const n = still.length / 3; if (!(swing > 0)) { more.fill(0); less.fill(0); return; }
  stringShape(g, string, { fret, press, bend, swing, pluck, corner, aside: true }, scratch); for (let i = 0; i < n; i++) more[i] = Math.abs(scratch[3 * i + 2] - still[3 * i + 2]);
  stringShape(g, string, { fret, press, bend, swing: -swing, pluck, corner, aside: true }, scratch); for (let i = 0; i < n; i++) less[i] = Math.abs(scratch[3 * i + 2] - still[3 * i + 2]);
}

// ctx, the guitar's map, the six published meshes (their ends behind the saddles and on the posts stay, the middle is drawn anew)
export function createStrings(ctx, g, published) {
  const { THREE } = ctx, group = new THREE.Group(), n = SHAPE_POINTS; group.position.set(g.toPackage.x, g.toPackage.y, -g.toPackage.z); ctx.stage.scene.add(group);
  const cos = Array.from({ length: SIDES + 1 }, (unused, i) => Math.cos(2 * Math.PI * i / SIDES)), sin = Array.from({ length: SIDES + 1 }, (unused, i) => Math.sin(2 * Math.PI * i / SIDES));
  const index = [], flat = []; for (let i = 0; i < n - 1; i++) { for (let k = 0; k < SIDES; k++) { const a = i * (SIDES + 1) + k, b = a + SIDES + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } flat.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); }

  const all = Array.from({ length: STRINGS }, (unused, k) => {
    // the published string: how thick it is, and its two ends
    const mesh = published[k], radius = thickness(mesh), wound = k < WOUND, metal = new THREE.MeshStandardMaterial(wound ? { color: 0xcdc3b2, metalness: 0.95, roughness: 0.36 } : { color: 0xe3e6ea, metalness: 1, roughness: 0.2 });
    metal.transparent = true; metal.envMap = ctx.stage.scene.environment; metal.envMapIntensity = 1.25; ctx.own(metal); // (a strength of its own: strings catch the tubes' light while the wood under them stays dark)
    // the winding: fine rings, gone where they would be smaller than a pixel. `clear`: how much of the string is still to be seen while it swings
    metal.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float clear; varying float vClear; varying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClear = clear; vAlong = position.x;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClear; varying float vAlong;').replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.a *= vClear; if (diffuseColor.a < .01) discard;${wound ? `\n float turn = vAlong / ${(radius * 0.92).toFixed(6)}, fine = 1. - smoothstep(.18, .5, fwidth(turn)); diffuseColor.rgb *= 1. - .5 * fine * smoothstep(.1, .5, abs(fract(turn) - .5)) ;` : ''}`);
    };
    metal.customProgramCacheKey = () => `guitar-string-${wound ? radius.toFixed(6) : 'plain'}`;
    const shape = new THREE.BufferGeometry(), place = new Float32Array(3 * n * (SIDES + 1)), normal = new Float32Array(3 * n * (SIDES + 1)), clear = new Float32Array(n * (SIDES + 1)).fill(1);
    for (const [name, data, size] of [['position', place, 3], ['normal', normal, 3], ['clear', clear, 1]]) { const field = new THREE.BufferAttribute(data, size); field.setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, field); } shape.setIndex(index);
    const tube = new THREE.Mesh(shape, metal); tube.castShadow = false; tube.receiveShadow = false; tube.frustumCulled = false; tube.renderOrder = 4; group.add(tube);
    // its shadow on the wood, drawn as it falls: sharp and dark where the string is pressed down, soft and faint where it lies high
    const below = new THREE.BufferGeometry(), under = new Float32Array(3 * n * 2), soft = new Float32Array(3 * n * 2); for (const [name, data] of [['position', under], ['soft', soft]]) { const field = new THREE.BufferAttribute(data, 3); field.setUsage(THREE.DynamicDrawUsage); below.setAttribute(name, field); } below.setIndex(flat);
    const shade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 soft; varying vec3 q; void main() { q = soft; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 q; void main() { float d = q.x / q.y; gl_FragColor = vec4(.02, .012, .008, q.z * exp(-2.2 * d * d)); }' });
    const shadow = new THREE.Mesh(below, shade); shadow.frustumCulled = false; shadow.renderOrder = 1; group.add(shadow);
    // the band
    const sheet = new THREE.BufferGeometry(), spot = new Float32Array(3 * n * 2), wide = new Float32Array(3 * n * 2); for (const [name, data] of [['position', spot], ['wide', wide]]) { const field = new THREE.BufferAttribute(data, 3); field.setUsage(THREE.DynamicDrawUsage); sheet.setAttribute(name, field); } sheet.setIndex(flat);
    const blur = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tone: { value: new THREE.Color(wound ? 0xd9cebb : 0xe9edf2) }, radius: { value: radius }, light: { value: 1 } },
      vertexShader: 'attribute vec3 wide; varying vec3 w; void main() { w = wide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // wide: the place across (-less .. more), and the two half widths. The time a swinging string spends at a place, times how thick it is.
      fragmentShader: `uniform vec3 tone; uniform float radius; uniform float light; varying vec3 w;
        void main() { float a = .5 * (w.y + w.z), z = w.x - .5 * (w.y - w.z), e = max(fwidth(w.x), 1e-7), r = max(radius, .5 * e); if (a < 1e-6) discard;
          // the mean over a pixel of 1 / sqrt(a^2 - z^2), so that the bright edges neither flicker nor grow with the distance
          float lo = clamp((z - r - .5 * e) / a, -1., 1.), hi = clamp((z + r + .5 * e) / a, -1., 1.), share = (asin(hi) - asin(lo)) / 3.14159265 * (radius / r);
          float cover = clamp(share, 0., 1.) * smoothstep(.7, 2.4, a / radius); gl_FragColor = vec4(tone * light, min(1., cover * 1.15)); }` });
    const haze = new THREE.Mesh(sheet, blur); haze.frustumCulled = false; haze.renderOrder = 3; haze.visible = false; group.add(haze);
    const own = { k, radius, tube, haze, shadow, metal, blur, under, soft, place, normal, clear, spot, wide, still: new Float32Array(3 * n), more: new Float32Array(n), less: new Float32Array(n), last: '', press: 0, bend: 0, swing: 0, fret: 0 };
    ends(mesh, metal); return own;
  });
  // How thick the published string is: the extent of its straight part over the saddles.
  function thickness(mesh) { const p = mesh.geometry.getAttribute('position'); let low = Infinity, high = -Infinity; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - 1.81356) < 0.02) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); } return high > low ? (high - low) / 2 : 0.0012; }
  // Takes the free length out of the published string, triangle by triangle, and leaves what lies behind the saddles and beyond the nut.
  function ends(mesh, metal) {
    const shape = mesh.geometry, p = shape.getAttribute('position'), old = shape.index ? shape.index.array : Array.from({ length: p.count }, (unused, i) => i), kept = [];
    for (let i = 0; i < old.length; i += 3) { const x = [0, 1, 2].map((k) => p.getX(old[i + k])), low = Math.min(...x), high = Math.max(...x); if (high <= 0.0015 || low >= 1.8121) kept.push(old[i], old[i + 1], old[i + 2]); }
    shape.setIndex(kept); const plain = ctx.own(new THREE.MeshStandardMaterial({ color: metal.color, metalness: metal.metalness, roughness: metal.roughness, envMap: metal.envMap })); plain.envMapIntensity = metal.envMapIntensity; mesh.material = plain; mesh.castShadow = false;
  }

  const scratch = new Float32Array(3 * n), aim = [LAMP[0] / LAMP[1], LAMP[2] / LAMP[1]], floor = g.boardTop + 0.0003, body = stringPoint(g, 0, share(FRETS))[0] - 0.02, shape = { fret: 0, press: 0, bend: 0, swing: 0, pluck: 0.17, corner: 0, aside: true };
  function draw(s) {
    const { place, normal, clear, spot, wide, still, more, less, under, soft, radius } = s; shape.fret = s.fret; shape.press = s.press; shape.bend = s.bend; shape.swing = 0; shape.pluck = s.pluck; shape.corner = s.corner;
    stringShape(g, s.k, shape, still); shape.swing = s.swing; band(g, s.k, shape, still, more, less, scratch);
    let v = 0; const on = s.swing > 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = still[3 * b] - still[3 * a], dy = still[3 * b + 1] - still[3 * a + 1], dz = still[3 * b + 2] - still[3 * a + 2], long = Math.hypot(dx, dy, dz) || 1, half = (more[i] + less[i]) / 2, seen = on ? 1 - smooth(0.7, 2.4, half / radius) : 1;
      // two directions square to the string: up (y) and aside (z), leaned with it
      const ux = -dy / long, uy = 1, zx = -dz / long, x = still[3 * i], y = still[3 * i + 1], z = still[3 * i + 2];
      for (let k = 0; k <= SIDES; k++) { const c = cos[k], o = sin[k], nx = ux * o + zx * c, ny = uy * o, nz = c; normal[v] = nx; normal[v + 1] = ny; normal[v + 2] = nz; place[v] = x + radius * nx; place[v + 1] = y + radius * ny; place[v + 2] = z + radius * nz; clear[v / 3] = seen; v += 3; }
      { const high = Math.max(0, y - floor), half2 = radius * 1.15 + high * 0.11 + (on ? half * 0.8 : 0), out = 2.2 * half2, sx = x - aim[0] * high, sz = z - aim[1] * high, dark = 0.62 * Math.min(1, 1.2 * radius / half2) * smooth(-0.004, 0.004, x - body), w = 6 * i; under[w] = under[w + 3] = sx; under[w + 1] = under[w + 4] = floor; under[w + 2] = sz + out; under[w + 5] = sz - out; soft[w] = out; soft[w + 3] = -out; soft[w + 1] = soft[w + 4] = half2; soft[w + 2] = soft[w + 5] = dark; }
      if (on) { const m = more[i] + 2.5 * radius, l = less[i] + 2.5 * radius, w = 6 * i; spot[w] = spot[w + 3] = x; spot[w + 1] = spot[w + 4] = y; spot[w + 2] = z + m; spot[w + 5] = z - l; wide[w] = m; wide[w + 3] = -l; wide[w + 1] = wide[w + 4] = more[i]; wide[w + 2] = wide[w + 5] = less[i]; }
    }
    s.shadow.geometry.getAttribute('position').needsUpdate = true; s.shadow.geometry.getAttribute('soft').needsUpdate = true;
    for (const name of ['position', 'normal', 'clear']) s.tube.geometry.getAttribute(name).needsUpdate = true;
    s.haze.visible = on; if (on) { s.haze.geometry.getAttribute('position').needsUpdate = true; s.haze.geometry.getAttribute('wide').needsUpdate = true; }
  }
  return {
    all, group,
    // state: the rules' strings; now: their clock; held(k): the fret that is held there. dt: seconds since the last picture (0 in a pause)
    update(state, held, dt, { quiet = false, near: close = false } = {}) {
      let moved = false; const soft = 1 - Math.exp(-dt / 0.012);
      all.forEach((s, k) => {
        const string = state.strings[k], age = Math.max(0, state.time - string.since), down = held(k) > 0 ? 1 : 0, fret = down ? held(k) : s.press > 0.02 ? s.fret : 0;
        s.press += (down - s.press) * soft; if (Math.abs(down - s.press) < 0.004) s.press = down; s.bend += (string.bend - s.bend) * (1 - Math.exp(-dt / 0.03)); if (Math.abs(string.bend - s.bend) < 0.002) s.bend = string.bend;
        // the ring of the rules, the first instant of the pluck (the band opens in a fiftieth of a second), and the slow turning of the plane it swings in
        const turning = quiet ? 0.9 : 0.86 + 0.14 * Math.cos(2 * Math.PI * (1.3 + 0.21 * k) * age), reach = string.ring > 0.004 ? WIDE[k] * (close ? CLOSER : 1) * share(string.fret) ** 0.35 * Math.min(1, string.ring) ** 0.8 * (1 - Math.exp(-age / 0.012)) * turning : 0;
        const swing = reach < 0.12 * s.radius ? 0 : reach, corner = Math.exp(-age / 0.32), pluck = string.pluck, sign = `${fret}|${s.press.toFixed(3)}|${s.bend.toFixed(3)}|${swing.toFixed(6)}|${swing ? corner.toFixed(3) : 0}|${swing ? pluck.toFixed(3) : 0}`;
        if (sign === s.last) return; s.last = sign; s.fret = fret; s.swing = swing; s.corner = corner; s.pluck = pluck; draw(s); moved = true;
      });
      return moved;
    },
    // where the string is now at a share of its length, in the world (for tests)
    at(k, u) { const p = stringPoint(g, k, u); return [p[0] + g.toPackage.x, p[1] + g.toPackage.y, p[2] - g.toPackage.z]; },
  };
}

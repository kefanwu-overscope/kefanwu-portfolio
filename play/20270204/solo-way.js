// The picture of the solo: four lanes of dark glass that run to a line, the tiles on them, and what a hit throws up. Drawn over the scene in one call.
//
// The lanes are a plane that leans away from the visitor. A place on it is (x, a): x in lanes from the middle (-2 to 2), a the way still to go (1 where a
// tile comes into sight, 0 on the line, below 0 on this side of it). Everything is worked out in the shader from a few numbers for each piece, so
// it is crisp at any size. The rules' time goes in as it is heard (`drawn()` of solo-core.js): nothing here has a clock that could drift.
const MOST = 340, SPARKS = 150, GRAVITY = 1500;
const DECK = 0, RAIL = 1, BEAT = 2, BEAM = 3, TAIL = 4, TILE = 5, KEY = 6, BRIDGE = 7, SPARK = 10, BURST = 11, FLARE = 12, PRESS = 8;
const WHITE = [1, 1, 1], INK = [0.043, 0.067, 0.094], RED = [0.886, 0.125, 0.059], YELLOW = [1, 0.773, 0.122], CYAN = [0.208, 0.722, 0.941], SKY = [0.62, 0.84, 1];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (t) => t * t * (3 - 2 * t);

// Where the lanes stand on a page of w x h: kind as the interface has it (wide, tall, low). lane: width on the line; line: its height on the page; far: how much smaller the far end is; near: how far the glass comes on this side of the line
export function plan(w, h, kind, { calm = false } = {}) {
  const u = Math.min(w / 1440, h / 900); let p;
  if (kind === 'wide') p = { x: w - 494 * u, lane: Math.max(94, 140 * u), line: h - 158 * u, top: 96 * u, far: 1.75, high: 46 * Math.max(0.8, u) };
  else if (kind === 'low') p = { x: w / 2, lane: 74, line: h - 62, top: 52, far: 1.45, high: 31 };
  else { const strip = clamp(0.185 * h, 78, 165); p = { x: w / 2, lane: w / 4, line: h - clamp(0.178 * h, 118, 170), top: 128 + strip, far: 1.42, high: clamp(0.054 * h, 34, 46), strip: [128, strip] }; }
  if (calm) p.far = 1 + (p.far - 1) * 0.3; const way = p.line - p.top, vanish = p.line - way / (1 - 1 / p.far), depth = p.line - vanish, slope = p.far - 1; // a point's size is 1 / W, W = 1 + a * slope
  const at = (x, a) => { const W = 1 + a * slope; return [p.x + x * p.lane / W, vanish + depth / W, 1 / W]; }, end = (depth / (h + 6 - vanish) - 1) / slope; // (a where the lower edge of the page cuts the glass)
  return { ...p, kind, w, h, u, way, vanish, depth, slope, at, end, unit: depth * slope }; // (unit: pixels for one `a` on the line)
}

export function createWay(ctx) {
  const { THREE } = ctx, shape = new THREE.InstancedBufferGeometry(), strip = 14, corner = [], index = [];
  for (let k = 0; k <= strip; k++) { corner.push(-1, k / strip, 0, 1, k / strip, 0); if (k < strip) index.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2); }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corner, 3)); shape.setIndex(index);
  const data = Object.fromEntries(['box', 'what', 'tint', 'more'].map((name) => { const field = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4); field.setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, field); return [name, field]; }));
  const paint = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { page: { value: new THREE.Vector2(1, 1) }, eye: { value: new THREE.Vector4() }, slope: { value: 0.5 }, unit: { value: 1000 }, time: { value: 0 }, beat: { value: 0 }, show: { value: 1 } }, // eye: middle, lane, vanishing height, depth
    vertexShader: `uniform vec2 page; uniform vec4 eye; uniform float slope; attribute vec4 box; attribute vec4 what; attribute vec4 tint; attribute vec4 more; varying vec2 p; varying vec2 g; flat varying vec4 b; flat varying vec4 k; flat varying vec4 c; flat varying vec4 m;
      void main() { b = box; k = what; c = tint; m = more; vec2 at; float w = 1.;
        if (what.x > 9.5) { float s = sin(what.y), o = cos(what.y); p = vec2(position.x, position.y * 2. - 1.); vec2 q = p * box.zw; at = box.xy + vec2(q.x * o - q.y * s, q.x * s + q.y * o); g = p * box.zw; }
        else { p = vec2(position.x, position.y); g = vec2(mix(box.x, box.y, position.x * .5 + .5), mix(box.z, box.w, position.y)); w = 1. + g.y * slope; at = vec2(eye.x + g.x * eye.y / w, eye.z + eye.w / w); }
        gl_Position = vec4((at.x / page.x * 2. - 1.) * w, (1. - at.y / page.y * 2.) * w, 0., w); }`,
    fragmentShader: `uniform vec4 eye; uniform float unit; uniform float time; uniform float beat; uniform float show; varying vec2 p; varying vec2 g; flat varying vec4 b; flat varying vec4 k; flat varying vec4 c; flat varying vec4 m;
      float box2(vec2 q, vec2 s, float r) { q = abs(q) - s + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      float fill(float d) { float e = max(fwidth(d), 1e-4); return 1. - smoothstep(-.6 * e, .6 * e, d); }
      vec4 over(vec4 a, vec4 b) { return b + a * (1. - b.a); }
      vec4 ink(vec3 color, float a) { return vec4(color * a, a); }
      void main() {
        int kind = int(k.x + .5); vec4 o = vec4(0.);
        if (kind == 0) { // (k.y: something white stands behind it, on a phone; then it is closer, and lies beside the lanes too) the glass: darker towards the visitor, dissolving where it begins; every other lane a breath lighter; the hall's lamps lie on it as two long streaks
          float a = g.y, x = g.x, lane = floor(x + 2.), far = 1. - smoothstep(.86, 1.2, a), dark = mix(.95, .80 + .13 * k.y, clamp(a, 0., 1.)) * far; dark *= mix(1., .66 * k.y, smoothstep(0., .03, abs(x) - 2.)); vec3 col = mix(vec3(.050, .078, .110), vec3(.085, .150, .205), clamp(a, 0., 1.)); col += mod(lane, 2.) * vec3(.012, .017, .022);
          float gloss = exp(-pow((x + 1.15 - a * .9) / .26, 2.)) * .050 + exp(-pow((x - 1.3 - a * .5) / .42, 2.)) * .040; col += gloss * (1. + beat); col += vec3(.02, .045, .06) * beat * (1. - clamp(a * 1.6, 0., 1.));
          float seam = abs(fract(x + 2. + .5) - .5), e = fwidth(x); if (abs(x) < 1.5) col = mix(col, vec3(1.), (1. - smoothstep(.006, .006 + 1.2 * e, seam)) * .22 * far); o = ink(col, dark); }
        else if (kind == 1) { // a rail of light at the side: k.y how strong, k.z how much of it runs
          float x = p.x, a = g.y, far = 1. - smoothstep(.80, 1.16, a), core = fill(abs(x) - .22), glow = exp(-9. * x * x) * (.18 + .55 * k.y) + exp(-2.6 * x * x) * .14 * k.y * (1. + .8 * beat), run = pow(.5 + .5 * sin(6.2831853 * (a * 2.4 + time * 1.7)), 6.) * k.z; vec3 light = mix(c.rgb, vec3(1.), .12 + .6 * run);
          float edge = 1. - smoothstep(.75, 1., abs(x)); o = ink(light, core * far * (.82 + .18 * k.y)); o.rgb += mix(c.rgb, vec3(1.), .25 * run) * min(1., glow * (.8 + 1.0 * run)) * (1. - core * .9) * far * edge; if (k.w > 0.) { float up = exp(-pow((a - (1. - k.w) * 1.5) / .16, 2.)); o.rgb += vec3(1.) * up * exp(-5. * x * x) * edge * 1.1; } }
        else if (kind == 2) { float a = fill(abs(p.y - .5) * 2. - .5); o = ink(vec3(1.), a * c.a * (1. - smoothstep(.7, 1.05, g.y))); }
        else if (kind == 3) { // light over a lane whose key is down, and the short flood of a hit
          float x = p.x, y = clamp(p.y, 0., 1.), a = pow(1. - y, 2.2) * (1. - smoothstep(.72, 1., abs(x))); o = vec4(mix(c.rgb, vec3(1.), pow(1. - y, 6.) * .7) * a * c.a, a * c.a * .25); }
        else if (kind == 4) { // what a long note draws behind it: bends as the string does, shakes with the hand, burns while it is held (k.y); k.z: let go or missed
          float a = g.y, t = a - m.x, bent = m.z * smoothstep(m.y, m.y + .10, t) * .17, shake = m.w * sin(a * 95. - time * 26. * k.y) * .035 * smoothstep(.02, .10, t), x = (g.x - k.w - bent - shake) * eye.y, half_ = eye.y * .125, d = abs(x) - half_, end = (b.w - a) * unit, body = fill(max(d, -end)) , e = fill(abs(d + 1.8) - 1.8);
          float far = 1. - smoothstep(.86, 1.02, a), flow = .5 + .5 * sin(a * 40. + time * 22.); vec3 lit = mix(c.rgb, vec3(1.), .25 + .45 * flow * k.y); vec4 idle = ink(vec3(.80, .86, .91), .52 * body); idle = over(idle, ink(vec3(1.), e * body * .95)); vec4 on = ink(lit, body * .96); on = over(on, ink(vec3(1.), e * body)); vec4 gone = ink(vec3(.62, .68, .74), e * body * .55);
          o = mix(mix(idle, on, clamp(k.y, 0., 1.)), gone, k.z) * far; o.rgb += c.rgb * exp(-max(d, 0.) / 13.) * k.y * .55 * far * (1. - smoothstep(-34., 4., -end)); }
        else if (kind == 5) { // a tile: a white cap with a line of colour across, as on a desk of faders. k.y: 0 to come, 2 missed, 3 half; k.z: two at once; k.w half its height in pixels
          vec2 q = vec2((g.x - (b.x + b.y) * .5) * eye.y, (g.y - (b.z + b.w) * .5) * unit), s = vec2(eye.y * .43, k.w); float far = 1. - smoothstep(.88, 1.03, g.y), d = box2(q, s, 7.), under = box2(q + vec2(0., 7.), s, 7.);
          float shade = exp(-max(box2(q + vec2(0., 15.), s, 10.), 0.) / 8.) * .55; o = ink(vec3(0.), shade * (k.y > 1.5 ? .4 : 1.));
          if (k.y < 1.5) { vec3 lip = k.z > .5 ? vec3(.50, .055, .02) : vec3(.42, .50, .57), face = k.z > .5 ? mix(vec3(.80, .09, .035), vec3(.95, .17, .09), smoothstep(-s.y, s.y, q.y)) : mix(vec3(.83, .875, .91), vec3(1.), smoothstep(-s.y, s.y * .5, q.y)), mark = k.z > .5 ? vec3(1.) : c.rgb;
            o = over(o, ink(lip, fill(under))); o = over(o, ink(face, fill(d))); o = over(o, ink(vec3(1.), fill(abs(d + 1.6) - .9) * .8 * smoothstep(-s.y, s.y, q.y))); o = over(o, ink(mark, fill(box2(q, vec2(s.x * .66, 3.4), 2.)))); }
          else { float edge = fill(abs(d + 1.8) - 1.8), cross_ = min(abs(q.x + q.y), abs(q.x - q.y)) * .7071; float body = fill(d), left = k.y > 2.5 ? step(q.x, 0.) : 1.; o = over(o, ink(vec3(.06, .09, .13), body * .72)); o = over(o, ink(vec3(.80, .85, .89), edge * .95)); if (k.y > 2.5) o = over(o, ink(vec3(.96), body * (1. - left))); float r = max(abs(q.x), abs(q.y)) - s.y * .62; o = over(o, ink(vec3(.92), fill(max(cross_ - 1.9, r)) * (k.y > 2.5 ? 0. : 1.))); }
          o *= far * c.a; }
        else if (kind == 7) { // the bar that ties two tiles
          vec2 q = vec2((g.x - (b.x + b.y) * .5) * eye.y, (g.y - (b.z + b.w) * .5) * unit), s = vec2((b.y - b.x) * .5 * eye.y, k.w * .42); float far = 1. - smoothstep(.88, 1.03, g.y), d = box2(q, s, 3.); o = ink(vec3(.42, .045, .02), fill(box2(q + vec2(0., 5.), s, 3.))); o = over(o, ink(vec3(.90, .13, .06), fill(d))); o = over(o, ink(vec3(1.), fill(box2(q, vec2(s.x, 1.7), 1.)))); o *= far * c.a; }
        else if (kind == 6) { // the key on the line: a frame of white, sinking and filling when it is pressed (k.y), burning while a note is held (k.z)
          vec2 q = vec2((g.x - (b.x + b.y) * .5) * eye.y, (g.y - (b.z + b.w) * .5) * unit), s = vec2(eye.y * .455, k.w); q.y += 4. * k.y; float d = box2(q, s, 8.), wall = box2(q + vec2(0., 9. - 6. * k.y), s, 8.);
          o = ink(vec3(0.), exp(-max(box2(q + vec2(0., 13.), s, 10.), 0.) / 9.) * .6); o = over(o, ink(vec3(.36, .43, .49), fill(wall))); vec3 face = mix(vec3(.075, .115, .155) + .05 * beat, c.rgb, k.y); o = over(o, ink(face, fill(d) * .97)); float inner = exp(min(d, 0.) / 9.); o = over(o, ink(vec3(1.), inner * fill(d) * (.10 + .35 * k.y + .10 * beat))); o = over(o, ink(vec3(1.), fill(abs(d + 2.) - 2.)));
          o.rgb += mix(c.rgb, vec3(1.), .4) * exp(-max(d, 0.) / 16.) * (.75 * k.z + .28 * k.y + .10 * beat) * step(0., d); }
        else if (kind == 8) { float a = .10 + .22 * p.y; o = vec4(c.rgb * a * c.a, a * c.a * .4); } // the lane under a thumb
        else if (kind == 10) { float d = length(vec2(max(abs(p.x) - .55, 0.) / .45, p.y)), a = pow(clamp(1. - d, 0., 1.), 1.6); o = vec4(mix(c.rgb, vec3(1.), a * a) * a * c.a, a * c.a * .2); }
        else if (kind == 11) { float d = box2(g, b.zw - 14., 12. + 10. * k.z), w = 3.4 * (1. - k.z) + .5, line = fill(abs(d) - w), a = max(line, exp(-abs(d) / 8.) * .55) * pow(1. - k.z, 1.3) * step(d, 13.); o = vec4(mix(c.rgb, vec3(1.), .55 * line * (1. - k.z)) * a * c.a, a * c.a * .3); }
        else { float d = length(p), a = exp(-7. * d * d) * (1. - smoothstep(.8, 1., d)); o = vec4(mix(c.rgb, vec3(1.), .5 * a) * a * c.a, 0.); }
        gl_FragColor = o * show; }`,
  });
  const mesh = new THREE.Mesh(shape, paint); mesh.frustumCulled = false; mesh.renderOrder = 900; mesh.visible = false; ctx.stage.scene.add(mesh);
  let n = 0, view = null; const u = paint.uniforms, put = (kind, x0, x1, a0, a1, [r, g, b], alpha = 1, k1 = 0, k2 = 0, k3 = 0, m = null) => { if (n >= MOST) return; const at = 4 * n; data.box.array.set([x0, x1, a0, a1], at); data.what.array.set([kind, k1, k2, k3], at); data.tint.array.set([r, g, b, alpha], at); data.more.array.set(m || [0, 0, 0, 0], at); n++; };

  // ---- what a hit throws up ----
  const sparks = [], bursts = [], keys = Array.from({ length: 4 }, () => ({ down: false, press: 0, flood: 0, color: RED, burn: 0 })); let sweep = 0, turn = 0;
  const chance = () => { turn = (turn * 16807 + 11) % 2147483647; return turn / 2147483647; }; turn = 20270126;
  function spray(lane, count, color, force = 1) { const [x, y] = view.at(lane - 1.5, 0); for (let k = 0; k < count && sparks.length < SPARKS; k++) { const up = -Math.PI / 2 + (chance() - 0.5) * 1.5, v = (300 + 640 * chance() ** 1.4) * force * Math.max(0.62, view.lane / 140); sparks.push({ x: x + (chance() - 0.5) * view.lane * 0.7, y: y - 4, vx: Math.cos(up) * v, vy: Math.sin(up) * v, age: 0, lasts: 0.28 + 0.36 * chance(), size: (1.8 + 2.6 * chance()) * Math.max(0.75, view.lane / 140), color }); } }
  return {
    mesh, keys, get view() { return view; }, colors: { WHITE, INK, RED, YELLOW, CYAN },
    resize(next) { view = next; u.page.value.set(view.w, view.h); u.eye.value.set(view.x, view.lane, view.vanish, view.depth); u.slope.value = view.slope; u.unit.value = view.unit; },
    clear() { sparks.length = bursts.length = 0; sweep = 0; for (const key of keys) Object.assign(key, { down: false, press: 0, flood: 0, burn: 0 }); },
    down(lane, on) { keys[lane].down = on; if (on) keys[lane].press = 1; },
    // grade: 'perfect', 'good', 'half', 'miss'; hot: a long chain burns yellow
    hit(lane, grade, { calm = false, hot = false } = {}) {
      const key = keys[lane], color = grade === 'perfect' ? (hot ? YELLOW : WHITE) : RED; if (grade === 'miss') { key.flood = 0; return; } key.flood = grade === 'perfect' ? 1 : 0.62; key.color = grade === 'perfect' && hot ? YELLOW : RED;
      bursts.push({ lane, age: 0, lasts: grade === 'perfect' ? 0.34 : 0.24, color, big: grade === 'perfect' ? 1 : 0.6 }); if (!calm) spray(lane, grade === 'perfect' ? 20 : 8, grade === 'perfect' ? YELLOW : WHITE, grade === 'perfect' ? 1 : 0.7);
    },
    burning(lane, on, calm) { keys[lane].burn = on ? 1 : 0; if (on && !calm && chance() < 0.55) spray(lane, 1, YELLOW, 0.75); },
    // the end of a clean phrase: light runs up both rails, sparks from every lane
    phrase({ calm = false } = {}) { sweep = 1; if (!calm) for (let k = 0; k < 4; k++) spray(k, 9, k % 2 ? WHITE : YELLOW, 1.25); },
    // list: drawn() of the rules; beats: [a, strong] lines of the bars in sight; power 0 to 1 the chain; look: seconds from sight to the line
    draw({ list = [], beats = [], power = 0, hot = false, beat = 0, time = 0, look = 1.6, show = 1, dt = 0, calm = false, thin = false, body = 0, late = 0.07 }) {
      if (!view || show <= 0.002) { mesh.visible = false; return; } mesh.visible = true; n = 0; u.time.value = calm ? 0 : time; u.beat.value = calm ? 0 : beat; u.show.value = show; const end = view.end, half = view.high / 2 / view.unit, light = hot ? YELLOW : WHITE.map((v, k) => v + (YELLOW[k] - v) * power); // (white, and with the chain more and more gold; red is only what is to be played)
      put(DECK, body > 0 ? -3.05 : -2, body > 0 ? 3.05 : 2, end, 1.24, INK, 1, body); for (const [a, strong] of beats) if (a > 0.03 && a < 1.05) put(BEAT, -2, 2, a - (strong ? 0.0034 : 0.002), a + (strong ? 0.0034 : 0.002), WHITE, strong ? 0.34 : 0.13);
      if (sweep > 0) sweep = Math.max(0, sweep - dt / 0.7); const rail = view.kind === 'tall' ? 0.055 : 0.11; for (const side of [-1, 1]) { const mid = side * (2 + (view.kind === 'tall' ? -0.012 : 0.05)); put(RAIL, mid - rail * 1.6, mid + rail * 1.6, end, 1.2, light, 1, 0.25 + 0.75 * power, hot ? 1 : 0, sweep); }
      keys.forEach((key, k) => { key.press = key.down ? 1 : Math.max(0, key.press - dt / 0.11); key.flood = Math.max(0, key.flood - dt / 0.26); const on = Math.max(0.5 * key.press, key.flood, 0.75 * key.burn); if (on > 0.01) put(BEAM, k - 2 + 0.02, k - 1 - 0.02, 0, 0.26 + 0.40 * key.flood, SKY, 0.62 * on); if (view.kind === 'tall' && key.press > 0.01) put(PRESS, k - 2, k - 1, end, 0, SKY, key.press); });
      for (let i = list.length - 1; i >= 0; i--) { const t = list[i]; if (t.end === null || (t.state === 1 && !t.holding && t.held > 0.98)) continue; for (const lane of t.twin >= 0 ? [t.lane, t.twin] : [t.lane]) { const a = 1 - t.y, z = 1 - t.end, middle = lane - 1.5, held = t.holding, bad = t.state === 2 || (t.state === 1 && !held), from = held ? Math.max(a, 0) : a; if (z <= from) continue; const bend = t.note.bend, top = bend?.length ? Math.max(...bend.map(([, v]) => v)) : 0, first = bend?.find(([, v]) => v > 0)?.[0] ?? 0; put(TAIL, middle - 0.46, middle + 0.46, Math.max(from, end), Math.min(z, 1.05), t.state === 1 ? YELLOW : RED, 1, held ? 1 : 0, bad ? 1 : 0, middle, [a, Math.max(0, first - 0.12) / look, top, t.note.vib ? 1 : 0]); } }
      keys.forEach((key, k) => { put(KEY, k - 2, k - 1, -half * 1.9, half * 1.9, key.press || key.burn ? key.color : RED, 1, key.press, key.burn, view.high * 0.62); });
      for (let i = list.length - 1; i >= 0; i--) { const t = list[i]; if (t.state !== 2 && t.state !== 3) continue; tile(t); } // (what was missed lies under what is to come)
      for (let i = list.length - 1; i >= 0; i--) { const t = list[i]; if (t.state) continue; tile(t); }
      for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.age += dt; const t = b.age / b.lasts; if (t >= 1) { bursts.splice(i, 1); continue; } const [x, y] = view.at(b.lane - 1.5, 0), grow = 1 - (1 - t) ** 3; put(FLARE, x, y - view.high * 0.5, view.lane * (0.8 + 0.4 * b.big), view.high * (2.4 + 2.4 * b.big), b.color, (1 - t) ** 2 * 0.85 * b.big); if (!calm) put(BURST, x, y, view.lane * (0.47 + 0.10 * grow * b.big) + 14, view.high * (0.60 + 0.62 * grow * b.big) + 14, b.color, 1, 0, t); }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.age += dt; if (s.age >= s.lasts) { sparks.splice(i, 1); continue; } s.vy += GRAVITY * dt; s.vx *= 1 - 1.6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const v = Math.hypot(s.vx, s.vy); put(SPARK, s.x, s.y, s.size * 2 + v * 0.012, s.size * 1.7, s.color, (1 - s.age / s.lasts) ** 0.7, Math.atan2(s.vy, s.vx)); }
      shape.instanceCount = n; for (const field of Object.values(data)) { field.needsUpdate = true; field.clearUpdateRanges?.(); field.addUpdateRange?.(0, 4 * n); }
      function tile(t) { const a = 1 - t.y, reach = half * 1.5 + 18 / view.unit; if (a + reach < end || a > 1.06) return; const fade = t.state === 2 || t.state === 3 ? clamp(1 - (-a - 0.01) / 0.16) : a < 0 ? 1 - 0.62 * clamp(-a / late) ** 2 : 1; if (fade <= 0.01) return; const both = t.twin >= 0, lanes = both ? [t.lane, t.twin] : [t.lane]; // (past the line a tile pales as its time runs out; two at once: two caps in the game's colour, tied by a bar)
        if (both && t.state !== 2) put(BRIDGE, Math.min(...lanes) - 1.9, Math.max(...lanes) - 1.1, a - half * 0.75, a + half * 0.75, RED, fade, 0, 0, view.high * 0.36);
        for (const lane of lanes) { if (t.state === 3 && t.got & (1 << lane)) continue; put(TILE, lane - 2, lane - 1, a - reach, a + reach, RED, fade, t.state === 3 ? 2 : t.state, both ? 1 : 0, view.high * 0.36); } }
      void thin;
    },
    get count() { return n; }, sparks, dispose() { mesh.removeFromParent(); shape.dispose(); paint.dispose(); },
  };
}
export { smooth };

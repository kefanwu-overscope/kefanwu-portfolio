// The feeling of speed, one module for the three races. Speed is seen by how far the picture of the road moves from one frame to the next, and by how much there is on it to follow.
// Four parts, each to be had alone, all off until a game asks for them; measured and told in tools/studio-play-20270119/race-rush.md:
//   createLens     where a camera behind the car stands and how wide it looks: low, close, left a little behind under power, up on the car's tail under braking, a fine shake
//   createSweep    the picture's edges, drawn soft along the way they really move; the car, the middle and the words stay sharp
//   createPosts    slim posts at an even step beside the road, which fall when they are hit
//   createWind     wind and tyres on the road, for audio.voice
// The road's own paint (seams at an even step, grit that draws out into streaks) is in race-scenery-ground.js, uniform uRush, all zeros unless paintRoad() sets it.
// Reduced motion: no shake, no blur, no kick of the lens; the lens stands still at `rest`. Axes: three.js, heading 0 along +z, plus to the left. Units: m, s, rad, degrees for a lens.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, soft = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// ---- settings per game: metres, degrees, m/s ----
// back, up: from the car to the camera; reach, aim: the point it looks at, ahead of the car and above the road; fov: standing, at full speed (vertical). full: the speed at which all of it is there.
// lag: metres further back for each m/s^2 of power, nearer for each of braking; dive: metres its aim falls for each m/s^2 of braking. shake: css pixels at full speed. sweep: share of a frame's way that is drawn soft; from: where in the picture it begins (0 the middle, 1 the edge).
export const RUSH = Object.freeze({
  brakeSim: Object.freeze({ full: 46, wide: { back: 3.95, up: 1.54, reach: 6.5, aim: 0.70, fov: [52, 72] }, tall: { back: 5.7, up: 2.40, reach: 5.2, aim: 0.16, fov: [66, 81] }, lag: { power: 0.050, brake: 0.034, most: 0.62 }, dive: 0.012, shake: 1.5, sweep: 0.8, from: 0.50, rest: 0.45, paint: { seam: 6, tone: 1, grit: 1 } }),
  // (for whoever takes these two over: CONE RUSH drives on a course drawn larger, as HOT LAP does; FULL THROTTLE's road has its true size, so its fastest is 30 m/s, and there the low eye and what stands close beside the road do more than the lens)
  steering: Object.freeze({ full: 38, wide: { back: 4.1, up: 1.58, reach: 6.0, aim: 0.65, fov: [52, 71] }, tall: { back: 5.8, up: 2.45, reach: 5.0, aim: 0.16, fov: [66, 80] }, lag: { power: 0.050, brake: 0.034, most: 0.5 }, dive: 0.012, shake: 1.2, sweep: 0.9, from: 0.52, rest: 0.45, paint: { seam: 5, tone: 1, grit: 1 } }),
  drive: Object.freeze({ full: 30, wide: { back: 4.0, up: 1.56, reach: 7.0, aim: 0.52, fov: [62, 82] }, tall: { back: 4.4, up: 1.44, reach: 5.8, aim: -0.06, fov: [72, 90] }, lag: { power: 0.050, brake: 0.034, most: 0.5 }, dive: 0.012, shake: 1.6, sweep: 0.8, from: 0.50, rest: 0.45, paint: { seam: 4, tone: 1, grit: 1 } }),
});

// ---- the road's own paint ----
// paint: seams every `seam` m (`tone`: how strong, 0 to 1), grit (0 to 1). land: what buildWorld() gave. Call it for every picture: the grit draws out with speed. Reduced motion: seams and grit stand, nothing draws out.
export function paintRoad(land, set, speed, { calm = false } = {}) { const at = land?.road?.uniforms?.uRush?.value, p = set.paint; if (at && p) at.set(p.seam, p.tone, p.grit, calm ? 0 : clamp(speed / 60 * 0.6, 0, 0.56)); }

// ---- the lens: numbers in, numbers out ----
// step(car, dt, { tall, rough }): car { speed, ax }; tall 0 (wide picture) to 1 (a phone held upright); rough 0 to 1 (kerb, grass). Returns { back, up, reach, aim, fov, quick }.
// shake(camera, height): turns the camera by the shake, after lookAt; height: css pixels of the picture.
export function createLens(set, { calm = () => false } = {}) {
  const out = { back: 0, up: 0, reach: 0, aim: 0, fov: 50, quick: 0 }; let quick = null, pull = 0, dive = 0, rough = 0, clock = 0;
  const wave = (t, a, b, c) => 0.5 * Math.sin(a * t) + 0.32 * Math.sin(b * t + 1.7) + 0.18 * Math.sin(c * t + 4.1); // (three beats that do not meet: no rhythm of its own)
  return {
    out, reset() { quick = null; pull = dive = rough = clock = 0; },
    step(car, dt, { tall = 0, rough: ground = 0 } = {}) {
      const still = calm(), v = Math.max(0, car.speed || 0) / set.full, want = still ? set.rest : clamp(1.3 * v - 0.3 * v * v, 0, 1.08), k = (rate) => (quick === null || dt <= 0 ? (quick === null ? 1 : 0) : 1 - Math.exp(-rate * dt)), ax = still ? 0 : car.ax || 0;
      const a = k(ax < -3 ? 5.5 : 3.0), b = k(4.2), c = k(6); quick = quick === null ? want : quick + (want - quick) * a; pull += (clamp(ax > 0 ? ax * set.lag.power : ax * set.lag.brake, -set.lag.most, set.lag.most) - pull) * b; dive += (clamp(-ax, 0, 20) * set.dive - dive) * c; rough += (clamp(ground) - rough) * c; clock += dt;
      const f = (name) => mix(set.wide[name], set.tall[name], tall); out.quick = quick; out.back = f('back') + pull - 0.30 * quick; out.up = f('up') - 0.10 * quick; out.reach = f('reach'); out.aim = f('aim') - dive; out.fov = mix(mix(set.wide.fov[0], set.tall.fov[0], tall), mix(set.wide.fov[1], set.tall.fov[1], tall), quick); return out;
    },
    shake(camera, height) {
      if (calm() || !height || quick === null) return; const px = set.shake * (quick ** 2 + 1.6 * rough * Math.min(1, 2 * quick)); if (px < 0.05) return; const one = camera.fov * Math.PI / 180 / height;
      camera.rotateX(px * one * wave(clock, 71, 113, 167)); camera.rotateY(0.7 * px * one * wave(clock + 9, 63, 97, 149)); camera.updateMatrixWorld();
    },
  };
}

// ---- the edges ----
// What a pixel shows is taken to be the ground, or a wall `wall` metres to the side: that gives the way it moves in a frame, and it is drawn soft along a share of that way.
const SWEEP = (taps) => `precision highp float; uniform sampler2D tPic; uniform mat4 uAway, uSee; uniform vec3 uEye, uMove, uRight; uniform vec4 uCar, uLook; uniform vec2 uSize, uMid; uniform float uWall;
float car(vec2 p, float grow) { vec2 q = (abs(p - uCar.xy) - uCar.zw) * vec2(uSize.x / uSize.y, 1.0); return smoothstep(0.0, grow, max(max(q.x, q.y), 0.0) + 0.6 * length(max(q, 0.0))); }
void main() { vec2 uv = gl_FragCoord.xy / uSize, q = (uv - uMid) / max(uMid, 1.0 - uMid); float edge = smoothstep(uLook.x, uLook.y, length(q * vec2(1.0, 0.92))) * car(uv, 0.10); if (edge < 0.01) discard;
	vec4 f = uAway * vec4(uv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(f.xyz / f.w - uEye); float down = d.y < -1e-3 ? uEye.y / -d.y : 1e5, aside = uWall / max(abs(dot(d, uRight)), 1e-4), t = min(down, aside); vec3 P = uEye + d * t; edge *= 1.0 - smoothstep(4.0, 9.0, P.y); if (edge < 0.01) discard;
	vec4 g = uSee * vec4(P - uMove, 1.0); vec2 way = (g.xy / g.w * 0.5 + 0.5 - uv) * (g.w > 0.0 ? 1.0 : 0.0); float far = length(way * uSize) ; way *= min(1.0, uLook.z * uSize.y / max(far, 1e-3)); far = min(far, uLook.z * uSize.y);
	float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; vec3 sum = vec3(0.0); float all = 0.0;
	for (int i = 0; i < ${taps}; i++) { vec2 p = uv + way * ((float(i) + 0.5 + grain) / ${taps}.0 - 0.5); float w = 0.001 + car(p, 0.02) * step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y); sum += w * texture2D(tPic, p).rgb; all += w; }
	gl_FragColor = vec4(sum / all, edge * smoothstep(0.6, 2.4, far)); }`;
// draw(camera, car, { quick, height }): after the game has drawn its picture into the canvas. car: { x, y, z, heading, speed }. Costs one copy of the canvas and one pass over its edges; switches itself off for good
// when frames come slowly (1.5 s of them under 40 a second), and is never on for a device of the low tier.
export function createSweep(renderer, set, { calm = () => false, simple = false, low = false, wall = 8.6 } = {}) {
  const taps = simple ? 6 : 10, uniforms = { tPic: { value: null }, uAway: { value: new THREE.Matrix4() }, uSee: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMove: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uCar: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector2(0.5, 0.5) }, uWall: { value: wall } };
  const material = new THREE.ShaderMaterial({ name: 'race-sweep', uniforms, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SWEEP(taps), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geometry, material), scene = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new THREE.Vector2(), at = new THREE.Vector3(); mesh.frustumCulled = false; scene.add(mesh); let picture = null, off = low, slow = 0, last = null;
  return {
    scene, camera: flat, get off() { return off; }, set off(value) { off = value; },
    // (real time between two frames, told by the game; a test that steps by hand tells none)
    pace(dt) { if (dt > 0.2) return; slow = clamp(slow + (dt > 1 / 40 ? dt : -2 * dt), 0, 2); if (slow > 1.5) off = true; },
    draw(camera, car, { quick = 1 } = {}) {
      const share = set.sweep * soft((quick - 0.22) / 0.55); last = null; if (off || calm() || share < 0.02 || !(car.speed > 4)) return false; renderer.getDrawingBufferSize(size); const w = Math.floor(size.x), h = Math.floor(size.y); if (w < 8 || h < 8) return false;
      if (!picture || picture.image.width !== w || picture.image.height !== h) { picture?.dispose(); picture = new THREE.FramebufferTexture(w, h); picture.minFilter = picture.magFilter = THREE.LinearFilter; uniforms.tPic.value = picture; }
      const u = uniforms, s = Math.sin(car.heading), c = Math.cos(car.heading), way = car.speed / 60 * share, floor = car.y || 0; u.uSize.value.set(w, h); u.uEye.value.copy(camera.position); u.uEye.value.y -= floor; u.uMove.value.set(s * way, 0, c * way); u.uRight.value.set(c, 0, -s);
      u.uSee.value.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(M.makeTranslation(0, floor, 0)); u.uAway.value.copy(u.uSee.value).invert(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const along of [-1.25, 1.7]) for (const side of [-0.78, 0.78]) for (const up of [0, 1.15]) { at.set(car.x + s * along + c * side, floor + up, car.z + c * along - s * side).project(camera); x0 = Math.min(x0, at.x); x1 = Math.max(x1, at.x); y0 = Math.min(y0, at.y); y1 = Math.max(y1, at.y); }
      u.uCar.value.set((x0 + x1) / 4 + 0.5, (y0 + y1) / 4 + 0.5, (x1 - x0) / 4, (y1 - y0) / 4); at.set(car.x + s * 60, floor + 0.5, car.z + c * 60).project(camera); u.uMid.value.set(clamp(at.x / 2 + 0.5, 0.3, 0.7), clamp(at.y / 2 + 0.5, 0.35, 0.72)); u.uLook.value.set(set.from, set.from + 0.55, 0.085, 0);
      const was = renderer.autoClear, tone = renderer.toneMapping; renderer.copyFramebufferToTexture(picture); renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; const { info } = renderer, { triangles, calls } = info.render; renderer.render(scene, flat); if (info.autoReset) { info.render.triangles += triangles; info.render.calls += calls; } /* (so that a count of the picture is one of the whole picture) */ renderer.autoClear = was; renderer.toneMapping = tone; last = { share, way }; return true;
    },
    get last() { return last; }, dispose() { picture?.dispose(); geometry.dispose(); material.dispose(); },
  };
}
const M = new THREE.Matrix4();

// ---- posts beside the road ----
// places: [{ x, y, z, heading }], heading along the road (the light looks back at the driver); slim posts, white with a dark head and a light on it, as they stand along roads. touch(car, size): those the car's outline meets fall. pack(camera): only the near ones are drawn.
export function createPosts(places, { high = 0.86, far = 90, tone = 0xe9ebea, head = 0x15181c, light = 0xe23a24 } = {}) {
  // (only the faces one sees: twenty triangles a post)
  const at3 = [], n3 = [], c3 = [], C = new THREE.Color(), quad = (p, n, color) => { C.set(color); for (const k of [0, 1, 2, 0, 2, 3]) { at3.push(...p[k]); n3.push(...n); c3.push(C.r, C.g, C.b); } }, W = 0.055, D = 0.024, H = high * 0.78;
  for (const [y0, y1, color] of [[0, H, tone], [H, high, head]]) { quad([[-W, y0, D], [W, y0, D], [W, y1, D], [-W, y1, D]], [0, 0, 1], color); quad([[W, y0, -D], [-W, y0, -D], [-W, y1, -D], [W, y1, -D]], [0, 0, -1], color); quad([[W, y0, D], [W, y0, -D], [W, y1, -D], [W, y1, D]], [1, 0, 0], color); quad([[-W, y0, -D], [-W, y0, D], [-W, y1, D], [-W, y1, -D]], [-1, 0, 0], color); }
  quad([[-W, high, D], [W, high, D], [W, high, -D], [-W, high, -D]], [0, 1, 0], head); quad([[0.031, H + 0.03, -D - 0.004], [-0.031, H + 0.03, -D - 0.004], [-0.031, high - 0.03, -D - 0.004], [0.031, high - 0.03, -D - 0.004]], [0, 0, -1], light); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n3, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c3, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), mesh = new THREE.InstancedMesh(g, material, Math.max(1, places.length)), posts = places.map((p) => ({ ...p, fall: 0, turn: 0, speed: 0, x0: p.x, z0: p.z })), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Matrix4(); mesh.name = 'rush-posts'; mesh.frustumCulled = false; mesh.count = 0; let falling = [];
  return {
    root: mesh, posts, reset() { for (const p of posts) Object.assign(p, { fall: 0, speed: 0, x: p.x0, z: p.z0 }); falling = []; },
    touch(car, size) { let hit = 0; const s = Math.sin(car.heading), c = Math.cos(car.heading); if (!(car.speed > 0.4)) return 0; for (const p of posts) { if (p.fall > 0 || p.speed > 0) continue; const dx = p.x - car.x, dz = p.z - car.z, along = dx * s + dz * c, aside = dx * c - dz * s; if (along < size.nose + 0.06 && along > -size.tail - 0.06 && Math.abs(aside) < size.half + 0.06) { p.turn = car.heading; p.speed = clamp(car.speed * 0.9, 3, 9); falling.push(p); hit += 1; } } return hit; },
    update(dt) { for (const p of falling) { if (p.fall >= 1.5) continue; p.fall = Math.min(1.5, p.fall + p.speed * dt); } },
    pack(camera) { let n = 0; const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10]; for (const p of posts) { const dx = p.x - camera.position.x, dz = p.z - camera.position.z, d = dx * fx + dz * fz; if (d < 0.2 || d > far || dx * dx + dz * dz > far * far) continue; if (p.fall > 0) E.set(p.fall, p.turn, 0); else E.set(0, p.heading, 0); T.compose(P.set(p.x, p.y || 0, p.z), Q.setFromEuler(E), S); mesh.setMatrixAt(n++, T); } mesh.count = n; mesh.instanceMatrix.needsUpdate = true; },
    dispose() { mesh.dispose(); g.dispose(); material.dispose(); },
  };
}

// ---- wind and tyres ----
// A voice for audio.voice (so the Sound button and the pause reach it, and music has its place above it: nothing here has a pitch). set({ speed, slip 0..1, rough 0..1, rest }); full: the speed at which it is all there.
export function createWind({ full = 36 } = {}) {
  return (context, out) => {
    const gain = (value, to) => { const g = context.createGain(); g.gain.value = value; g.connect(to); return g; }, filter = (type, freq, q, to) => { const f = context.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(to); return f; }, buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate), data = buffer.getChannelData(0), nodes = [];
    let seed = 11; for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; data[i] = seed / 2147483648; }
    const hiss = (to, rate) => { const s = context.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, rate); nodes.push(s); }, all = gain(0, out), wind = gain(0, all), low = filter('lowpass', 300, 0.4, wind), air = gain(0, all), high = filter('bandpass', 1500, 0.5, air), tyre = gain(0, all), hum = filter('bandpass', 180, 1.1, tyre); hiss(low, 0.9); hiss(high, 1.0); hiss(hum, 0.63);
    return { set({ speed = 0, rough = 0, rest = false } = {}) { const t = context.currentTime, v = clamp(speed / full, 0, 1.15), to = (p, value, lag = 0.12) => p.setTargetAtTime(value, t, lag); to(all.gain, rest ? 0 : 1, 0.1); to(wind.gain, 0.30 * v * v * (1 + 0.16 * Math.sin(t * 5.3) * Math.sin(t * 2.1))); to(low.frequency, 190 + 620 * v); to(air.gain, 0.085 * v ** 3); to(high.frequency, 900 + 1500 * v); to(tyre.gain, (0.16 * v + 0.30 * clamp(rough) * Math.min(1, 3 * v)) * 1.0, 0.06); to(hum.frequency, 90 + 260 * v); }, stop() { for (const n of nodes) n.stop(); } };
  };
}

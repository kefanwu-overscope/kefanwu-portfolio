// POINT CLOUD NINE: the LiDAR scanner of the project (scan-rig.js) in the arcade (scan-cloud.js). The lights go out, the beam finds the hall again as
// points, nine rounds long, and at the end the cloud one has made turns behind the result. Rules: scan-core.js. Notes: tools/studio-play-20270119/scan.md.
import * as core from './scan-core.js';
import { EYE, angles, direction, loadHall } from './scan-cloud.js';
import { loadRig } from './scan-rig.js';
import { CUES, motor, patter } from './scan-sound.js';
import { loadHall as loadRoom } from './light-hall.js';
import { floorTouch } from './light-touch.js';

const { HALL, THINGS, ROUNDS, ROVER, CHAIN, LOW, netOf, fits, roundOf, wantedOf, middle } = core, D = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const LIT = 60; // metres of light: more than the hall is long
// s after the end of a go: everything one has ever seen comes back, the view rises over the hall, and from then on the cloud turns, for as long as the result stands
const END = Object.freeze({ fill: 1.2, rise: 0.2, fly: 3.4, ready: 4.2 }), LOST = Object.freeze({ fill: 0.9, rise: 0.5, fly: 2.8, ready: 2.6 });
const OVER = Object.freeze({ far: 10.6, high: 6.4, low: 5, cut: 3.05, at: [0.2, 0.35, -8.4], sway: 1.05, slow: 0.105 }); // metres: how the turning view stands round what it looks at, what is cut off above; radians to each side, radians a second
const SWAY = Object.freeze({ side: 0.26, up: 0.09 });          // metres the eye moves with the hand while it is dark, so that near stands before far
const REST = Object.freeze({ wide: 30.5, square: 20, tall: 32 }); // degrees: where the hall is looked at while nobody plays
const OUT = Object.freeze([[0, 11.5], [0.7, 6.4], [1.4, 0]]);  // s of the count 3, 2, 1: which part of the hall is still lit, from the far end on
const LIFT = 62; // px that the beam stays above a finger (less and less over the last 130 px of the picture, or its lower edge could not be reached)

export async function create(ctx) {
  const { THREE, stage, hud, input, audio } = ctx, { scene, camera } = stage;
  const [hall, rig, booth] = await Promise.all([loadHall(ctx).then((h) => { ctx.progress(0.6); return h; }), loadRig(ctx), loadRoom(ctx, 'scan', { picture: false })]); ctx.progress(0.85);
  scene.background = new THREE.Color(0); scene.add(hall.room, hall.cloud.mesh, hall.found.mesh, hall.moving.mesh); const u = hall.uniforms;

  // ---- the booth: a green stand with a lit rim, a turntable, the scanner on it ----
  // It stands in the hall's own light: metal and enamel mirror the hall as it is seen from the booth, with a long lamp over the visitor and a tall one at his left (they make the straight bright edges on profiles and rods);
  // one lamp from above, hardly anything else, so that every part has a lit side and a dark one.
  const SKY = 1.35, lamps = stage.light({ environment: booth.mirror({ turn: 0, calm: 0.45, lamps: [{ at: [1.5, 9, 6], size: [13, 1.5], light: 8 }, { at: [-10, 3.4, 3], size: [1.5, 8], light: 6 }] }), center: new THREE.Vector3(0, 1.2, -1.6), radius: 1, environmentIntensity: SKY, key: 3, fill: 0.6, hemisphere: 0.45, from: [3.2, 6.5, 3.4] }), bright = [lamps.key, lamps.fill, lamps.hemisphere].map((l) => [l, l.intensity]);
  const stand = new THREE.Group(), table = new THREE.Group(), WIDTH = 0.74, scale = WIDTH / rig.size.x; scene.add(stand); stand.add(table); rig.root.scale.setScalar(scale); rig.root.position.y = 0.012; table.add(rig.root);
  const enamel = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.10, 0.52, 0.02), roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.1, vertexColors: true }), black = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.72 }), rim = new THREE.MeshBasicMaterial({ color: 0x9dff8a });
  const profile = [[0.12, -0.24], [0.12, -0.17], [0.15, -0.09], [0.40, -0.035], [0.43, -0.022], [0.43, -0.002], [0.424, 0.002], [0.40, 0.002]].map(([x, y]) => new THREE.Vector2(x, y));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 64, 12, true), enamel), cone = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), enamel), top = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.012, 96), black), ring = new THREE.Mesh(new THREE.TorusGeometry(0.431, 0.0055, 10, 128), rim); ring.rotation.x = Math.PI / 2; ring.position.y = -0.012; top.position.y = 0.005; top.receiveShadow = true; stand.add(cone, ring); table.add(top);
  // the turntable: grey rubber with fine rings and a light edge; dark where the scanner's feet stand (worked out once from the scanner itself; it turns with it)
  const under = floorTouch({ renderer: ctx.renderer, own: ctx.own, box: [-0.4, -0.4, 0.4, 0.4], y: 0.011, reach: 0.07, tall: 0.2, size: ctx.lowTier ? 256 : 512, things: (() => { const list = []; stand.updateMatrixWorld(true); rig.root.traverse((o) => { if (o.isMesh && o.castShadow) list.push(o); }); return list; })() });
  black.onBeforeCompile = (shader) => { shader.uniforms.uFoot = { value: under.texture }; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPad = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPad; uniform sampler2D uFoot; float padFoot = 1.0;').replace('#include <color_fragment>', `#include <color_fragment>
      { float r = length(vPad.xz), w = max(fwidth(r) * 1.2, 1e-5), p = r / 0.0135, line = abs(fract(p) - 0.5) * 0.0135, groove = (1.0 - smoothstep(0.0012, 0.0012 + w, line)) * step(0.03, r) * step(r, 0.385) * (1.0 - smoothstep(0.003, 0.0075, w)); padFoot = texture2D(uFoot, vPad.xz / 0.8 + 0.5).r; diffuseColor.rgb *= (1.0 - 0.38 * groove) * (1.0 + 0.5 * smoothstep(0.386, 0.392, r)); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ reflectedLight.indirectDiffuse *= padFoot; reflectedLight.indirectSpecular *= padFoot; reflectedLight.directDiffuse *= mix(1.0, padFoot, 0.55); reflectedLight.directSpecular *= padFoot; }'); };
  const foot = new THREE.Mesh(new THREE.LatheGeometry([[0.36, 0], [0.36, 0.012], [0.33, 0.026], [0.2, 0.05], [0.14, 0.11], [0.12, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 96), enamel); stand.add(pole, foot); // (down to the hall's floor, whatever the height)
  // the enamel darkens where the plate hangs over it: under the lit rim, in the throat, and down the first hand's breadth of the pole
  for (const [{ geometry: g }, dark] of [[cone, (y) => (y > -0.022 ? 1 : mix(1, 0.42, smooth((-0.022 - y) / 0.03)))], [pole, (y) => mix(0.42, 1, smooth((0.5 - y) / 0.45))], [foot, () => 1]]) { const p = g.attributes.position, c = new Float32Array(3 * p.count); for (let i = 0; i < p.count; i += 1) c.fill(dark(p.getY(i)), 3 * i, 3 * i + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const casters = []; rig.root.traverse((o) => { if (o.castShadow) casters.push(o); }); let thrown = true;
  const glow = new THREE.PointLight(0x7dff6a, 0, 1.6, 1.6); glow.position.set(0, 0.06, 0.62); stand.add(glow); const beamLight = new THREE.PointLight(0xffffff, 0, 1.4, 1.8); scene.add(beamLight);

  // ---- the beam: thin lines from the sensor to the newest points; a ring where it falls; rings that spread ----
  const LINES = 30, line = new THREE.BufferGeometry(), linePlace = new Float32Array(6 * LINES), lineColor = new Float32Array(8 * LINES); line.setAttribute('position', new THREE.BufferAttribute(linePlace, 3)); line.setAttribute('color', new THREE.BufferAttribute(lineColor, 4));
  const beam = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); beam.frustumCulled = false; scene.add(beam); const recent = []; let lineAt = 0;
  const circle = (inner) => new THREE.RingGeometry(inner, 1, 96, 1), paintRing = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const thin = circle(0.978), put = (mesh, x, y, r) => { const goal = hall.distance(x, y) * 0.97, far = mesh.userData.far = mix(mesh.userData.far || goal, goal, 0.3); direction(x, y, mesh.position).multiplyScalar(far).add(EYE); mesh.lookAt(EYE); mesh.scale.setScalar(far * Math.tan(r * D)); }; // (it lies on what it points at)
  const spot = new THREE.Mesh(thin, paintRing(0xffffff)), clue = new THREE.Mesh(circle(0.973), paintRing(0xffc51f)), gauge = new THREE.Group(), gaugeInk = paintRing(0x8dff7a); gauge.add(new THREE.Mesh(circle(0.925), gaugeInk)); for (let i = 0; i < 4; i += 1) { const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.08), gaugeInk); tick.rotation.z = i * Math.PI / 2; tick.position.set(1.1 * Math.cos(tick.rotation.z), 1.1 * Math.sin(tick.rotation.z), 0); gauge.add(tick); } for (const one of gauge.children) one.renderOrder = 7; scene.add(gauge); for (const one of [spot, clue]) { one.renderOrder = 6; scene.add(one); } // (the green ring is as large as the thing that is wanted, wherever it lies)
  const waves = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(thin, paintRing(0xffffff)); m.renderOrder = 6; m.visible = false; scene.add(m); return { mesh: m, t: 9 }; }); let waveAt = 0;
  const wave = (x, y, from, to, seconds, color, delay = 0, power = 0.9, pin = false) => { const w = waves[waveAt = (waveAt + 1) % waves.length]; Object.assign(w, { x, y, from, to, seconds, power, pin, t: -delay }); w.mesh.material.color.set(color); w.mesh.userData.far = 0; };

  // ---- the interface: what is wanted with the battery under it, Scan and Mark, nine lamps ----
  const { kit } = hud.look, card = hud.parts.want('Find', 'Charge'), scanKey = hud.button({ label: 'Scan', slot: 'right', hold: true, keys: ['Space'], hint: 'Space', silent: true }), markKey = hud.button({ label: 'Mark', slot: 'right', second: true, keys: ['Enter'], hint: 'Enter' }), row = hud.lamps({ label: 'Rounds', count: ROUNDS.length });
  hud.keys([[['\u2190', '\u2192', '\u2191', '\u2193'], 'Aim'], [['Space'], 'Scan'], [['Enter'], 'Mark']]);
  // Own: the time a chain still has runs out behind its figure; what stands over the picture lets
  // the beam through; and nothing stands in the last flight but the way out.
  hud.style(`.ph.k-scan .strip .clock { position: relative; z-index: 0; } .ph.k-scan .strip .clock::before { content: ""; position: absolute; z-index: -1; inset: 0; background: var(--accent); opacity: 0.42; transform: scaleX(var(--left, 0)); transform-origin: 0 50%; }
    .ph.k-scan :is(.first, .want) { transition: opacity 0.18s; } .ph.k-scan .is-aside { opacity: 0.2; } .ph.k-scan .race { transition: opacity 0.4s; } .ph.k-scan.is-bare .race { opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 0.4s, visibility 0s 0.4s; } .ph.k-scan.is-bare .race * { pointer-events: none; }
    .ph.k-scan.is-bare .tools :is([data-do="project"], [data-do="pause"], .words) { display: none; }
    @media (max-width: 359px) { .ph.k-scan .again[data-offer] [data-do="back"] { white-space: normal; text-align: center; } .ph.k-scan .end .score { flex-wrap: wrap; } }`);
  const CARDS = new URL(`../../${HALL.files.cards}`, import.meta.url).href, touch = matchMedia('(hover: none) and (pointer: coarse)').matches, bare = (on) => hud.look.el.classList.toggle('is-bare', on);

  // ---- looking and aiming ----
  const { LOWEST } = core, view = { yaw: 0, pitch: -5.5, tilt: -5.5, fov: 56, room: 14, edge: 28, half: 16, low: 0, bottom: 900, rest: 0, berth: null, near: 1.62, off: 0 }, want = { yaw: 0, by: 'mouse' }; let boxes = null, boxesAt = -1, aim = [0, -9], pan = 0, arrived = false, mark = null, holding = null, still = 0;
  function frameView() {
    const wide = ctx.width / ctx.height; view.fov = wide > 1.25 ? (ctx.height < 480 ? 50 : 56) : wide > 0.8 ? 66 : 78; const v = Math.tan(view.fov / 2 * D), h = v * wide, free = hud.free(), middleY = free.y + free.height / 2, before = ['loading', 'start', 'attract', 'done'].includes(hud.state), keys = before && hud.state !== 'done' && !touch && hud.look.layout === 'wide' ? 84 * free.height / 560 : 0;
    view.bottom = hud.floor(); view.low = Math.atan(2 * ((before ? free.y + Math.max((free.height - keys) * (hud.look.layout === 'tall' && hud.state !== 'done' ? 0.8 : 1), hud.look.layout !== 'tall' ? 0 : hud.state === 'done' ? 200 : 130) : view.bottom) - middleY) / ctx.height * v) / D; // (degrees from the middle of the free picture to where the scanner stands: before and after a game on the free part's lower edge, or as far under the title as it is high; upright a little above that edge, out of the shade under the words; else where the picture ends)
    view.pitch = before ? (hud.look.layout === 'wide' && hud.state !== 'done' ? 1 : -5.5) : Math.min(-5.5, LOWEST + view.low); const p = view.pitch * D; // (on a small phone it looks further down, or what lies on the floor would lie under the buttons; on a wide start screen a little up, so that the title stands before the ceiling and not on the hall's own sign)
    view.edge = Math.atan(h) / D; const room = (h) => Math.max(0, HALL.yaw[1] - Math.min(Math.max(...[-1, 1].map((s) => Math.atan2(h, Math.cos(p) - s * v * Math.sin(p)) / D)), Math.atan(h) / D + 6) - 0.5); view.room = room(h); // (how far the picture can turn before it ends)
    stage.centered = true; boxes = null; boxesAt = -1;
    view.berth = null; if (before) view.rest = Math.min(room(h * (2 - (2 * free.x + free.width) / ctx.width)), REST[wide > 1.25 ? 'wide' : wide > 0.8 ? 'square' : 'tall']); // (the free part lies to the right: less of the hall is needed there)
    camera.fov = view.fov; camera.near = 0.1; camera.far = 200; camera.updateProjectionMatrix(); const fine = ctx.height / view.fov; hall.cloud.thin(clamp((fine / 2.35) ** 2, 16, 48)); u.uSize.value = ctx.pixelRatio * clamp(fine * 0.137, 1.75, 2.9); // (picture points in a degree)
  }
  // between the card and Mark, where the scanner rides while one plays (never wider again in a round, or it would step aside with each name; places as laid out, not as they fly in)
  const leftOf = (el) => { let x = 0; for (; el; el = el.offsetParent) x += el.offsetLeft; return x; };
  function seat() { const l = Math.max(leftOf(card.el) + card.el.offsetWidth, view.berth?.l ?? 0), r = leftOf(markKey.el), free = hud.free(); if (r > 0) view.berth = { l, width: r - l, off: (l + r) / 2 - free.x - free.width / 2 }; }
  // which direction from the scanner's eye the pointer means: the view stands a little beside that eye, so the ray is followed to where it meets the hall
  const met = new THREE.Vector3(); function wayOf(pointer, up = 0) {
    const y = clamp(pointer.ny + 2 * up / ctx.height, -1, 1), { origin, direction: way } = ctx.ray({ ...pointer, nx: pointer.nx, ny: y, x: pointer.x, y: pointer.y - up }).ray, off = met.copy(origin).sub(EYE), b = off.dot(way), c = off.lengthSq(); let out = angles(way); if (c < 1e-6) return out;
    for (let i = 0, d = 0; i < 5; i += 1) { d = i ? 0.35 * d + 0.65 * hall.distance(...out) : hall.distance(...out); const far = -b + Math.sqrt(Math.max(0, b * b - c + d * d)); met.copy(origin).addScaledVector(way, far).sub(EYE); out = angles(met); } return out;
  }
  const pinned = ({ x, y }) => { const far = view.edge * 0.95, high = view.half * 0.9; return [clamp(x, pan - far, pan + far), clamp(y, view.pitch - high, view.pitch + high)]; }; // (what lies outside the picture shows at its edge)
  const perPixel = () => 2 * Math.tan(view.fov / 2 * D) / ctx.height / D;
  input.on('hover', (p) => { want.by = 'mouse'; want.point = p; });
  input.on('down', (p) => { p.claim('play'); if (!holding) { holding = p; want.by = p.type === 'touch' ? 'touch' : 'mouse'; still = 0; } want.point = p; });
  input.on('move', (p) => { if (p === holding) want.point = p; });
  input.on('up', (p) => { if (p === holding) holding = null; });
  input.on('tap', (p) => { const [x, y] = wayOf(p); mark = { x, y, reach: (p.type === 'touch' ? 20 : 9) * perPixel() }; want.by = p.type === 'touch' ? 'tap' : 'mouse'; if (want.by === 'tap') aim = [x, y]; }); // (the head goes where one tapped: Scan and Mark work there)

  const arrows = () => [input.axis(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']), input.axis(['ArrowDown', 'KeyS'], ['ArrowUp', 'KeyW'])];
  const beamOn = () => Boolean(holding && (holding.seconds > 0.09 || holding.travel > 5));

  audio.cues(CUES); const beamSound = audio.voice(patter), motors = [audio.voice(motor), audio.voice(motor)];

  // ---- one round ----
  let layFor = null, dark = false, light = LIT, clock = 0, phaseWas = '', since = 0, zone = 0, over = null, beat = 0, shownThing = '', turned = 0, up = 1, aside = null, flip = 0, turnOf = 0, duck = 0, sunk = 0, taught = false, told = 0, shots = 0, titled = 0, said = 0, fallen = false, shake = 0, ping = 0, warned = false, glad = 0, quiet = 0; const sway = { x: 0, y: 0 };
  function again() { dark = false; over = null; hall.cloud.clear(); hall.cloud.forget(); hall.found.clear(); hall.moving.clear(); hall.solid(false); u.uTrue.value = u.uAll.value = u.uTrace.value = u.uShake.value = 0; u.uCut.value = 99; recent.length = 0; told = 0; aim = [0, -9]; pan = 0; mark = null; holding = null; want.by = 'mouse'; want.point = null; shownThing = ''; beat = 0; row.clear(); bare(false); layFor = null; titled = 0; said = 0; fallen = false; shake = 0; ping = 0; warned = false; glad = 0; frameView(); }
  const layRound = (state) => { const key = `${state.seed}/${state.round}`; if (layFor === key) return; layFor = key; hall.cloud.clear(); hall.found.clear(); hall.lay(state.things, state.mirrors); };
  const nameOf = (id) => THINGS.find((t) => t.id === id)?.name.toLowerCase() ?? '';

  // what a found thing looks like: a dense burst of points in its own colours, inside its outline
  function burst(thing, time) {
    const { w, h, on } = netOf(thing), b = thing.box, sx = (b[2] - b[0]) / w, sy = (b[3] - b[1]) / h, is = (i, j) => i >= 0 && j >= 0 && i < w && j < h && on[j * w + i], cells = []; for (let j = -1; j <= h; j += 1) for (let i = -1; i <= w; i += 1) if (is(i, j) || is(i - 1, j) || is(i + 1, j) || is(i, j - 1) || is(i, j + 1)) cells.push([i, j]);
    const [mx, my] = middle(thing), each = clamp(Math.round(9000 / cells.length), 6, 40), reach = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2, deep = 0.55 * Math.max(1, thing.size);
    cells.forEach(([i, j], c) => { for (let k = 0; k < each; k += 1) { const x = b[0] + sx * (i + (0.7548776662 * k + 0.31 * c) % 1), y = b[1] + sy * (j + (0.5698402910 * k + 0.17 * c) % 1); if (Math.abs(hall.distance(x, y) - thing.d) < deep) hall.found.add(x, y, time + 0.35 * Math.hypot(x - mx, y - my) / reach); } });
  }

  function act(event, state, loud) {
    if (event.type === 'shot') {
      hall.cloud.shine(event, event.line ? 1 : event.to ? 0.9 : 0.8); if (event.to && !event.line) return; if (event.r) for (const [i, r] of state.rovers.entries()) { if (Math.hypot(r.yaw - event.x, r.pitch - event.y) > event.r + 2.4 * r.wide) continue; hall.moving.touch(r, event, ctx.lowTier ? 30 : 60, clock); if (r.load !== null && !state.things[r.load].found) hall.moving.load(state.things[r.load], event, ctx.lowTier ? 30 : 60, clock); } // (what the beam meets glows while it does)
      const n = shots += 1, u = 2 * ((0.7548776662466927 * n) % 1) - 1, v = 2 * ((0.5698402909980532 * n) % 1) - 1; recent.push(event.line ? [event.to, clamp(view.pitch + 30 * v, ...HALL.pitch)] : [event.x + 0.7 * event.r * u / Math.cos(event.y * D), clamp(event.y + 0.7 * event.r * v, ...HALL.pitch)]); if (recent.length > LINES) recent.shift(); lineAt = clock;
    } else if (event.type === 'find') {
      const thing = state.things[event.thing], [x, y] = middle(thing), b = thing.box, r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2; if (thing.rider === undefined) burst(thing, clock); wave(x, y, r * 0.7, r * 2.1 + 1, 0.7, 0xffffff); wave(x, y, r * 0.7, r * 3 + 2, 1, 0xffb64d, 0.12, 0.6);
    } else if (event.type === 'wrong') wave(event.x, event.y, 1, 2.6, 0.5, 0xff4a2e);
    else if (event.type === 'hint') { for (let i = 0; i < 2; i += 1) wave(event.x, event.y, event.r * 0.35, event.r, 1.2, 0xffc51f, 0.6 * i, 0.9, true); }
    else if (event.type === 'clear') { glad = 0.001; fallen = false; }
    else if (event.type === 'turned') { const r = state.rovers[event.rover]; wave(r.yaw, r.pitch, r.wide, r.wide * 2.6 + 2, 0.6, 0x8dff7a); }
    else if (event.type === 'bump') { shake = 1; hall.cloud.shake(); for (let i = 0; i < 2; i += 1) wave(event.yaw, -26, 4, 60, 0.9, 0xff4a2e, 0.14 * i, 0.8); }
    else if (event.type === 'over') { const won = event.why === 'all'; if (loud) { if (won) audio.cue('fly', { delay: 0.25 }); else audio.cue('off', { rate: 0.8 }); } over = { t: 0, turn: 0, plan: won ? END : LOST, won }; }
  }

  const hot = (state) => state.wanted > 0 && !state.done && state.phase === 'hunt' && state.spent < CHAIN.within, corner = (state) => ({ big: state.score, plate: ['Round', `${state.round}/${ROUNDS.length}`], glass: hot(state) ? [`\u00d7${Math.min(CHAIN.most, state.chain + 1)}`, 'next'] : '', label: `${state.score} points, round ${state.round} of nine${hot(state) ? `, the next find counts ${Math.min(CHAIN.most, state.chain + 1)} times` : ''}` }); // (what the next find would count, as long as it is made with little beam)

  const goal = new THREE.PerspectiveCamera(), eye = new THREE.Vector3(), look = new THREE.Vector3(), away = new THREE.Vector3(), lens = new THREE.Vector3(), tip = new THREE.Vector3(), hue = new THREE.Color();
  function draw({ state, events, dt, phase }) {
    const calmly = ctx.reducedMotion;
    if (phase !== phaseWas) { if (phase === 'countdown') { zone = 0; if (!dark) since = 0; } phaseWas = phase; } since += dt; clock += dt; u.uTime.value = clock;
    const game = phase === 'running' || phase === 'attract' || phase === 'paused' && state.time > 0, play = phase !== 'attract' && phase !== 'loading';
    // the hall's light: out in three clunks while it counts, back from the scanner outwards at the end
    if (phase === 'countdown' && !dark) { while (zone < 3 && since >= OUT[zone][0]) { zone += 1; if (play) audio.cue('off', { rate: 1.25 - 0.16 * zone, gain: 0.7 + 0.15 * zone }); } const goal = zone ? OUT[zone - 1][1] : LIT; light = goal + (light > 14 && goal ? 0 : (light - goal) * Math.exp(-dt * 26)); if (zone === 3 && light < 0.6) { light = 0; dark = true; } }
    if (game && !over && !dark) { light = 0; dark = true; }
    if (dark && !over && !(state.phase === 'clear' && state.cleared === state.round)) layRound(state);
    for (const event of events) act(event, state, play);
    // a round is done: all of the cloud for a moment, then the dark again, and the next one
    if (glad) { glad += dt; if (glad < 1.5) { const wide = 130 * smooth(glad / 1.1) ** 1.4, [x, y] = state.cleared === state.round ? middle(state.things[state.wanted - 1] ?? state.things[0]) : [0, -9]; hall.cloud.shine({ x: clamp(x, -50, 50), y, from: -1, to: wide, power: 1 }, 0.25, 1, false); u.uAll.value = smooth(glad / 0.8); } else if (!fallen) { fallen = true; if (play) audio.cue('off', { rate: 0.9 }); u.uAll.value = 0; } if (glad > core.CLEAR.seconds) glad = 0; }
    if (over) { over.t += dt; if (!over.full) hall.cloud.all((over.full = over.t > over.plan.fill) ? 1 : 1 - Math.exp(-6 * dt)); u.uTrace.value = 0.75 * smooth(over.t / over.plan.fill); if (!over.sang && over.won && over.t > 0.8) { over.sang = true; if (play) audio.cue('dawn'); } }
    else if (!game && phase !== 'countdown' && !state.time) { light = LIT; dark = false; }
    if (over) light = 0; u.uLit.value = light; u.uBand.value = 0.9; u.uEdge.value = 0; const lit = clamp(light / 9);

    // where one looks
    const standing = !game || over;
    if (!standing && state.time > 0) {
      if (phase === 'attract') pan = mix(pan, clamp(state.aim[0] * 0.75, -view.room, view.room), 1 - Math.exp(-dt * 2.2));
      else if (want.by === 'mouse' && want.point) pan = mix(pan, view.room * Math.sign(want.point.nx) * clamp(Math.abs(want.point.nx) * 1.08) ** 1.7, 1 - Math.exp(-dt * 6)); // (hardly at all in the middle, or a thing would run from the hand that wants to click it)
      else if (want.by === 'touch' && holding && beamOn()) { const e = Math.abs(holding.nx); if (e > 0.5) pan += Math.sign(holding.nx) * ((e - 0.5) / 0.5) ** 1.3 * 62 * dt; }
      else if (want.by === 'keys') { const off = state.aim[0] - pan, far = view.edge * 0.45; if (Math.abs(off) > far) pan += (off - Math.sign(off) * far) * (1 - Math.exp(-dt * 6)); }
      pan = clamp(pan, -view.room, view.room);
    } else if (standing) pan = arrived ? mix(pan, phase === 'countdown' ? 0 : game ? Math.min(view.room, view.rest) : view.rest, calmly ? 1 : 1 - Math.exp(-dt * (over ? 1.6 : 4))) : view.rest; arrived = true; // (less motion: a cut)
    const alive = !standing && !calmly && state.time > 0 ? 1 : 0, beside = alive * SWAY.side * (clamp((pan / Math.max(1, view.room)) * 0.7 + (want.by === 'mouse' && want.point ? 0.6 * want.point.nx : 0), -1, 1) + 0.25 * Math.sin(0.6 * clock)), above = alive * SWAY.up * (want.by === 'mouse' && want.point ? want.point.ny : 0), soon = 1 - Math.exp(-dt * (over ? 7 : 3)); sway.x = mix(sway.x, beside, soon); sway.y = mix(sway.y, above, soon); if (light >= LIT || !dark && !over) sway.x = sway.y = 0;
    eye.copy(EYE); eye.x += Math.cos(pan * D) * sway.x; eye.z += Math.sin(pan * D) * sway.x; eye.y += sway.y; view.tilt = mix(view.tilt, view.pitch, calmly ? 1 : 1 - Math.exp(-dt * 4)); let pitch = view.tilt, yaw = pan, flight = 0;
    camera.position.copy(eye); camera.lookAt(look.copy(eye).add(direction(yaw, pitch, away)));
    if (over) { const { plan } = over, t = clamp((over.t - plan.rise) / (plan.fly - plan.rise)); flight = calmly ? 1 : smooth(t); hall.solid(flight > 0.02);
      if (flight > 0) { if (!calmly) over.turn += dt * smooth((over.t - plan.fly * 0.6) / 1.6); const round = OVER.sway * Math.sin(OVER.slow / OVER.sway * over.turn * 1.6), high = OVER.high + (OVER.low - OVER.high) * (0.5 - 0.5 * Math.cos(0.11 * over.turn)), upright = ctx.width < ctx.height ? 1.45 : 1; goal.position.set(OVER.at[0] + OVER.far * upright * Math.sin(round), OVER.at[1] + high * upright, OVER.at[2] + OVER.far * upright * Math.cos(round)); goal.lookAt(OVER.at[0], OVER.at[1], OVER.at[2]); look.copy(eye); eye.lerp(goal.position, flight); eye.y += 1.4 * Math.sin(Math.PI * flight) * (calmly ? 0 : 1); camera.position.copy(eye); camera.quaternion.slerp(goal.quaternion, smooth(flight * 1.1)); }
      u.uCut.value = flight > 0 ? mix(6, OVER.cut, smooth(flight * 4)) : 99; u.uAll.value = smooth(flight * 1.5); const real = over.t - plan.fly - 2.5; u.uTrue.value = real > 0 ? 25 * smooth(0.5 - 0.5 * Math.cos(0.32 * real)) : 0; } // (every now and then the hall's own colours run out through the cloud and back again)
    else if (!glad) { u.uTrue.value = 0; u.uAll.value = 0; }
    shake = Math.max(0, shake - dt / 0.9); u.uShake.value = calmly ? 0 : shake ** 2; if (shake > 0 && !calmly) { camera.rotateZ(0.05 * shake ** 2 * Math.sin(47 * clock)); camera.rotateX(0.035 * shake ** 2 * Math.sin(61 * clock)); }

    // the stand comes up to be looked at, sinks when the game starts, and the scanner turns to the hall
    const raised = standing && !(phase === 'countdown' && dark) && !(phase === 'countdown' && since > 0.35) && !over ? 1 : 0; up = mix(up, raised, 1 - Math.exp(-dt * (calmly ? 60 : 4.2))); turned = mix(turned, raised ? 0 : 1, 1 - Math.exp(-dt * (calmly ? 60 : 3.6)));
    const tall = hud.look.layout === 'tall', most = tall ? 1.9 : 1.62, berth = tall ? null : view.berth, narrow = berth ? WIDTH * 1.06 / (2 * Math.tan(clamp(berth.width * perPixel() / 2, 0.5, 40) * D)) : 0, soonest = 1 - Math.exp(-dt * 7), gone = narrow > 2.9 ? 1 : 0; view.near = mix(view.near, gone ? view.near : mix(Math.max(most, narrow), most, up), soonest); view.off = mix(view.off, berth && !raised ? berth.off * perPixel() : 0, soonest); const near = view.near, floor = Math.tan((view.half * (tall ? 0.86 : 0.92) - view.tilt) * D); view.half = mix(view.half, view.low, 1 - Math.exp(-dt * 7)); const low = game && !over && Math.abs(state.aim[0] - yaw) < 19 && state.aim[1] < view.pitch - view.half * 0.42; duck = mix(duck, low ? 1 : 0, 1 - Math.exp(-dt * (low ? 9 : 3))); // (it makes room when one looks where it stands)
    const at = (yaw + view.off) * D; stand.position.set(Math.sin(at) * near, EYE.y - near * floor - mix((tall ? 0.56 : 0.31 * near / 1.62) + 0.42 * duck, 0, up), -Math.cos(at) * near); sunk = mix(sunk, over || gone && !raised ? 1 : 0, soonest); stand.visible = flight < 0.5 && sunk < 0.97; stand.position.y -= 1.2 * sunk;
    { const high = Math.max(0.3, stand.position.y); pole.scale.y = high - 0.401; pole.position.y = -0.239 - pole.scale.y / 2; foot.position.y = -high; }
    stand.rotation.y = -yaw * D; table.rotation.y = mix(-0.42, Math.PI, smooth(turned)); // (its face to the visitor, then to the hall)
    const s = state.aim, tx = clamp((s[0] - yaw + 40) / 80), ty = clamp((s[1] + 34) / 48), rest = 0.5 - 0.5 * Math.cos(0.5 * clock); if (!game || over || (turnOf += 1) % 2) rig.pose(raised ? { lift: 0.25 + 0.6 * rest, across: 0.2 + 0.6 * rest } : { lift: ty, across: 1 - tx, tilt: clamp(-(s[1] + 8) * D, -0.5, 0.5), pan: clamp(-(s[0] - yaw) * D * 0.6, -0.6, 0.6) }); // (every other picture is enough while it is small)
    for (const [l, power] of bright) l.intensity = power * mix(0.24, 1, lit); scene.environmentIntensity = mix(0.4, SKY, lit);
    lamps.key.shadow.intensity = smooth(lit * 4); const throws = lit > 0.001; if (throws !== thrown) { thrown = throws; for (const one of casters) one.castShadow = throws; } // (in the dark it throws no shadow anybody could see: its 79,000 triangles are drawn once instead of twice) glow.intensity = mix(0.5, 0.12, lit); rim.color.setHex(0x9dff8a).multiplyScalar(mix(0.8, 1, lit));

    // the beam
    const shining = game && !over && (state.scanning || state.phase === 'sweep') ? 1 : 0; beam.visible = Boolean(shining && recent.length); rig.lens.getWorldPosition(lens); beamLight.position.copy(lens); beamLight.intensity = 0.12 * shining;
    if (beam.visible) { for (let i = 0; i < LINES; i += 1) { const p = recent[recent.length - 1 - i], a = p ? 0.34 * (1 - i / LINES) ** 1.5 : 0; hall.point(...(p || [0, 0]), tip); lens.toArray(linePlace, 6 * i); tip.toArray(linePlace, 6 * i + 3); hue.setHSL(clamp(Math.log(hall.distance(...(p || [0, 0])) / 3.4) / 1.82) * 0.6, 1, 0.55); for (const j of [0, 4]) { hue.toArray(lineColor, 8 * i + j); lineColor[8 * i + j + 3] = a * (j ? 0.35 : 1); } } line.attributes.position.needsUpdate = line.attributes.color.needsUpdate = true; }
    put(spot, s[0], s[1], core.BEAM.r * 0.62); const showSpot = game && !over; spot.material.opacity = mix(spot.material.opacity, showSpot ? (state.scanning ? 0.75 : 0.42) : 0, 1 - Math.exp(-dt * 14)); spot.visible = spot.material.opacity > 0.01;
    { const w = wantedOf(state), way = roundOf(state).copies && w && w.rider === undefined && showSpot && state.phase === 'hunt' ? (want.by === 'mouse' && roundOf(state).axis && phase !== 'attract' ? aim : s) : null, on = way && hall.cloud.at(clamp(way[0], -55.9, 55.9), clamp(way[1], -45.9, 37.9)) > 0.22, at = on && state.things.find((t) => !t.found && t.rider === undefined && core.shown(t) > core.DARK && way[0] > t.box[0] - 0.4 && way[0] < t.box[2] + 0.4 && way[1] > t.box[1] - 0.4 && way[1] < t.box[3] + 0.4); // (it says only what the cloud already shows: how far away the points under it are)
      gaugeInk.opacity = mix(gaugeInk.opacity, on ? 0.95 : 0, 1 - Math.exp(-dt * (on ? 16 : 10))); gauge.visible = gaugeInk.opacity > 0.02; if (on) { const [x, y] = at ? middle(at) : way, far = at ? at.d : hall.distance(x, y); gauge.userData.far = mix(gauge.userData.far || far, far, 1 - Math.exp(-dt * 16)); direction(x, y, tip).multiplyScalar(0.94 * gauge.userData.far).add(EYE); gauge.position.lerp(tip, 1 - Math.exp(-dt * 26)); gauge.lookAt(EYE); gauge.scale.setScalar(0.94 * 0.56 * fits(w)); } }
    if (game && !over && since > 0.8 && Math.floor(since) !== boxesAt) { boxesAt = Math.floor(since); boxes = [kit.first, card.el].map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => r.width); seat(); }
    if (phase === 'countdown' && !view.berth) seat(); // (once a second: they travel to their places when a round begins)
    if (boxes || aside) { camera.updateMatrixWorld(); tip.copy(spot.position).project(camera); const x = (tip.x + 1) / 2 * ctx.width, y = (1 - tip.y) / 2 * ctx.height, near = (game && !over && boxes?.find(([, r]) => x > r.left - 26 && x < r.right + 26 && y > r.top - 26 && y < r.bottom + 26)?.[0]) || null; if (near !== aside) { aside?.classList.remove('is-aside'); near?.classList.add('is-aside'); aside = near; } } // (figure and card let through what the beam finds behind them)
    for (const w of waves) { w.t += dt; const share = w.t / (w.seconds || 1); w.mesh.visible = share > 0 && share < 1; if (w.mesh.visible) { put(w.mesh, ...(w.pin ? pinned(w) : [w.x, w.y]), mix(w.from, w.to, 1 - (1 - share) ** 2.4)); w.mesh.material.opacity = w.power * (1 - share) ** 1.2; } }
    { const { hint } = state, on = Boolean(hint && game && !over); clue.material.opacity = mix(clue.material.opacity, on ? (ctx.reducedMotion ? 0.75 : 0.72 + 0.16 * Math.sin(4 * clock)) : 0, 1 - Math.exp(-dt * (on ? 3 : 14))); clue.visible = clue.material.opacity > 0.01; if (on) put(clue, ...pinned(hint), hint.r); } // (the ring round the place stays until the thing is found: who looked elsewhere finds it too)
    hall.cloud.settle(dt, game && !over ? (state.phase === 'clear' ? (glad > 1.5 ? 0.12 : 0) : roundOf(state).fade) : 0); hall.found.flush(); hall.moving.flush(); beamSound.set({ on: shining && play ? 1 : 0, far: hall.distance(...s), tight: clamp(state.speed / 90), spin: game && !over ? 1 : 0 });
    if (game && !over && play && state.battery < LOW) { beat -= dt; if (beat <= 0) { beat = mix(0.42, 0.95, state.battery / LOW); audio.cue('beat', { gain: mix(1, 0.6, state.battery / LOW) }); } }

    // the robots: heard before they are seen, and the nearer the quicker their signal
    motors.forEach((voice, i) => { const r = game && !over && state.rovers[i]; voice.set(r && play ? { near: clamp(1 - (r.d - 2) / 13), side: clamp((r.yaw - pan) / 50, -1, 1), pace: clamp(r.speed / ROVER.flee), pitch: i } : { near: 0, side: 0, pace: 0, pitch: i }); });
    if (game && !over && state.phase === 'hunt') { const r = state.rovers.reduce((a, one) => (one.mood === 'come' && one.d < 8.5 && (!a || one.d < a.d) ? one : a), null); ping -= dt; if (r && ping <= 0) { const near = clamp((r.d - ROVER.hit) / 6); ping = mix(0.28, 1.1, near); if (play) audio.cue('ping', { rate: mix(1.5, 1, near), gain: mix(1, 0.55, near), side: clamp((r.yaw - pan) / 45, -1, 1) }); wave(r.yaw, r.pitch, r.wide * 0.8, r.wide * 1.7 + 1, mix(0.3, 0.7, near), 0xff5a3c, 0, mix(0.85, 0.4, near), true); if (!warned && play && state.round < 5) { warned = true; hud.flash(roundOf(state).carried.length ? 'Here it comes' : 'Hold the beam on it', { kind: 'miss', seconds: 2 }); } } }

    // a round begins: its number and its name, then the one sentence it needs
    if (game && !over && state.phase === 'sweep' && titled !== state.round) { titled = state.round; said = 0; quiet = clock + 2.4; hud.look.call(`Round ${state.round}`, { small: ctx.width < 700 ? '' : roundOf(state).name, seconds: 1.9 }); }
    if (game && !over && state.phase === 'hunt' && said !== state.round && clock > quiet) { said = state.round; if (state.round > 1 && play) hud.flash(roundOf(state).say, { seconds: 4.5 }); }

    // the first round ever: what the hand has to do, said when it has to do it
    if (game && !over && play && !taught && state.phase === 'hunt' && state.round === 1 && clock > quiet) {
      const thing = wantedOf(state), way = want.by === 'keys' ? 2 : touch ? 1 : 0; if (state.found) taught = true;
      else if (told < 1 && !state.scanning && state.since > 0.15 && !state.used) { told = 1; hud.flash(['Hold and sweep the ring', 'Hold and sweep the ring', 'Hold Space, arrows aim'][way], { seconds: 6 }); }
      else if (told < 2 && state.used > 0.25 && core.shown(thing) > 0.6 && Math.abs(middle(thing)[0] - pan) < 0.9 * view.edge) { told = 2; hud.flash(`See the ${THINGS[thing.kind].name.toLowerCase()}? ${['Click it', 'Tap it', 'Aim, then Enter'][way]}`, { seconds: 5 }); }
      else if (told === 1 && state.used > 0.3) { told = 1.5; hud.flash(''); }
    }

    // the card, the corner, and nothing at all while the light comes back
    if (`${state.round}/${state.wanted}` !== shownThing && state.phase !== 'clear') { shownThing = `${state.round}/${state.wanted}`; const t = wantedOf(state); if (t) { card({ name: THINGS[t.kind].name, picture: { src: CARDS, at: t.kind, of: THINGS.length } }); if (state.time > 0 && play) hud.say(`Find: ${THINGS[t.kind].name}`); } row.set((state.round - 1 + state.wanted / roundOf(state).finds) / ROUNDS.length); }
    card({ left: state.battery }); const left = hot(state) && !over ? Math.round(50 * (1 - state.spent / CHAIN.within)) / 50 : 0; if (left !== flip) { flip = left; kit.strip.style.setProperty('--left', left); }
    if (phase === 'countdown') hud.display.set(corner(state)); bare(Boolean(over) && phase === 'running');
  }

  // how far one has ever come: from there one may go on (kept by this browser)
  const KEY = 'arcade-point-cloud-round'; let reached = 1; try { reached = clamp(Number(localStorage.getItem(KEY)) || 1, 1, ROUNDS.length); } catch { /* a private window */ }
  const FIRST = { name: 'from', label: 'Begin at', value: 1 }, setting = () => (reached > 1 ? { ...FIRST, options: [1, reached].map((n) => ({ value: n, label: `Round ${n}` })) } : null);
  return {
    music: { heat: (s) => clamp(0.12 + 0.08 * s.round + 0.25 * s.wanted / Math.max(1, roundOf(s).finds) + (s.rovers.some((r) => r.mood === 'come' && r.d < 7) ? 0.25 : 0)) }, get setting() { return setting(); }, // (fills with every find, every round, and when one of them is near)
    core, record: () => 'nine', /* (a best of its own: the first POINT CLOUD NINE kept its best under the plain name and counted in other points) */ film: { white: 1.35, contrast: 0.1, colour: 1.05 }, linger: (state, result) => (result.ok ? END : LOST).ready, // (asked before `draw` has heard of the end)
    enter() { frameView(); }, resize: frameView, again,
    view: () => [],
    input(state) {
      const turn = arrows(), byKeys = turn[0] || turn[1]; if (byKeys) want.by = 'keys'; const pressed = mark || (markKey.hit() ? { x: state.aim[0], y: state.aim[1], reach: 2 } : null); mark = null; if (scanKey.held && want.by === 'tap') want.by = 'touch';
      const scan = scanKey.held || beamOn(); if (want.by === 'keys') return { turn, scan, mark: pressed };
      if (want.point && (want.by === 'mouse' || (want.by === 'touch' && holding))) aim = wayOf(want.point, want.by === 'touch' ? LIFT * clamp((view.bottom - want.point.y) / 130) : 0); else if (want.by !== 'tap') aim = state.aim; return { aim, scan, mark: pressed };
    },
    draw,
    display: corner,
    react: {
      find: ({ chain, last }) => ({ sound: 'bloom', rate: 2 ** ([0, 2, 4, 5, 7][chain - 1] / 12), flash: last ? '' : chain > 1 ? `Found it \u00d7${chain}` : 'Found it', kind: 'good', seconds: 0.9 }),
      wrong: ({ id, how }) => ({ sound: 'miss', flash: { mirror: 'Only a reflection', large: 'Same shape, too large', small: 'Same shape, too small' }[how] || `That is the ${nameOf(id)}`, kind: 'miss', seconds: 1.4 }),
      clear: ({ round, bonus }) => ({ sound: 'dawn', flash: `Round ${round} done +${bonus.toLocaleString('en-US')}`, kind: 'good', seconds: 1.8 }), turned: { sound: 'turned', flash: 'It turns away', kind: 'good', seconds: 1 }, bump: { sound: 'crash', flash: 'It hit the scanner', kind: 'miss', seconds: 1.8 },
      nothing: { sound: 'tick', flash: 'Nothing shows there', kind: 'miss', seconds: 1 }, dark: { sound: 'tick', flash: 'Scan it first', seconds: 1 }, home: { sound: 'locate', flash: 'That one lives here', seconds: 1.4 }, hint: { sound: 'locate' }, low: { flash: 'Charge low', kind: 'miss', seconds: 1 },
    },
    facts: (state) => [[state.score.toLocaleString('en-US'), 'Score'], [`${state.round}/${ROUNDS.length}`, 'Round'], [`${Math.round(100 * state.battery)}%`, 'Charge']],
    outcome: (r) => {
      if (r.round > reached) { reached = r.round; try { localStorage.setItem(KEY, String(reached)); } catch { /* a private window */ } hud.setting([{ ...setting(), value: r.from }]); }
      const next = r.ok ? (r.from > 1 ? 1 : 0) : r.round > r.from ? r.round : r.from > 1 ? 1 : 0;
      return { head: r.ok ? '9/9' : `${r.cleared}/9`, text: r.ok ? `All nine rounds. This is the cloud you made.${r.chain > 1 ? ` Best\u00a0chain\u00a0\u00d7${r.chain}.` : ''}` : `${ROUNDS[r.round - 1].name}: the charge ran out, the ${nameOf(r.missed)} got away.`, offer: next ? { label: `From round ${next}`, set: { from: next } } : undefined };
    },
    demo: { skill: 0.9, words: 'Autopilot playing' },
  };
}

// STRING THEORY, the build: the bench one works at. The rules are kit-core.js, places and numbers kit-parts.js, the shapes kit-set.js, the sounds
// kit-voice.js. This file joins them: mouse, thumb and keys in; light, camera, words and the end of it out. education.js puts it beside the playing.
//
// The scene is one of its own. The guitar that is played afterwards has another (guitar-stage.js); only one of the two is drawn at a time.
import * as core from './kit-core.js';
import * as P from './kit-parts.js';
import { buildSet } from './kit-set.js';
import { createSounds } from './kit-voice.js';
import { lightStage } from './stage.js';
import { mirrorOf, shine, WARM } from './guitar-light.js';
import { loadSurfaces } from './light-surface.js';
import { createShades } from './light-touch.js';
const { U } = P, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => t * t * t * (t * (6 * t - 15) + 10);

// ---- words: two or three, never more ----
const NAME = { front: 'Neck pickup', rear: 'Bridge pickup', guard: 'Pickguard', bridge: 'Bridge', controls: 'Controls', jack: 'Jack', shield: 'Cover', neck: 'Neck' }, LETTER = ['E', 'A', 'D', 'G', 'B', 'E'];
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export function words(s) { // { step: what stands on the coloured plate, say: on the dark one }
  const n = core.next(s), w = core.work(s), put = (step, say) => ({ step, say }); if (w === 'ready') return put('', 'Strum it'); if (w === 'done') return put('', core.soundOfKit(core.guitarOf(s)).silent ? 'Hardly a sound' : 'It plays');
  const h = s.hand; if (h?.kind === 'piece') return put(n.step === 'neck' ? 'Neck' : n.step, !h.over ? 'Set it in' : !core.fits(s, h.id, h.turn) ? 'Turn it' : h.by === 'keys' ? 'Set it in' : 'Let go'); if (h?.kind === 'packet') return put(h.id, `Onto mark ${h.id}`);
  if (n.kind === 'piece') return put(n.step === 'neck' ? 'Neck' : n.step, NAME[n.id]); if (n.kind === 'packet') return put(n.id, `Packet ${n.id}`);
  if (n.kind === 'screws') { const { kind, first } = P.PACKETS[n.id]; return put(n.id, kind === 'nut' ? 'Tighten the nut' : first && s.packets[n.id].screws.some((q) => q.p < core.STARTED) ? 'Start them all' : 'Stop in the green'); }
  if (n.kind === 'leads') return put('Leads', s.pushing && !s.plugs[s.pushing].depth ? 'Push until it clicks' : 'Match the marks'); // (a plug that is half in says nothing)
  if (n.kind === 'strings') { const k = n.id < 0 ? 0 : n.id; return put('String', `Pull to ${k + 1}`); }
  const one = s.strings[s.key], off = one.cents; return put(LETTER[s.key], !one.ring ? 'Pluck it' : Math.abs(off) <= core.IN_TUNE ? 'In tune' : off < 0 ? 'Flat: turn up' : 'Sharp: turn down');
}
// how to do it, with what one has in the hand: on a computer only until one has done it once, on a phone wherever no button stands in its place
const TIP = (s, w, tall, keyed) => {
  const h = s.hand; if (h) keyed = h.by === 'keys'; if (w === 'strings') return tall ? 'Drag up to the post' : s.strings.some((one) => one.on) ? '' : keyed ? 'Right to the post, then Enter' : 'Drag the blue end to the post';
  if (w === 'leads') return tall || P.LEAD_IDS.some((id) => s.plugs[id].depth) || (s.pushing && !h) ? '' : !keyed ? 'Drag a plug onto its socket' : h ? 'Arrows to its socket, Enter' : 'Enter takes a plug';
  if (!tall && core.stepsDone(s)) return ''; if (w === 'fasten') return tall ? '' : 'Hold, let go in the green'; if (w !== 'bench') return '';
  if (keyed) return h ? 'Arrows to its mark, then Enter' : 'Arrows choose, Enter takes'; if (h) return h.kind === 'packet' ? `Drop it on mark ${h.id}` : tall ? '' : 'Drop it on the blue mark'; const n = core.next(s); return n.kind === 'packet' ? `Drag packet ${n.id} onto it` : keyed === null && !tall ? 'Drag it there, or arrows and Enter' : 'Drag it to its place';
};
const BUTTON = (s, w) => ({ bench: 'Turn', fasten: s.letter && P.PACKETS[s.letter].kind === 'nut' ? 'Tighten' : 'Drive', leads: 'Push', tune: 'Pluck', ready: 'Strum' }[w] || 'Turn');

// ---- light: one warm lamp over the bench, and the room round it as steel, chrome, copper and clear acrylic show it: dim walls, thin bright tubes ----
const LIGHT = { walls: 0.3, floor: 0.3, low: 0.10, lamps: 15, front: 2.6, env: 0.5, metal: 0.8, key: 3.1, fill: 0.22, hemi: 0.12, from: [-3.4, 5.4, 2.9] };
function hall(ctx, L = LIGHT) {
  return mirrorOf(ctx, (add) => {
  add(20, 12, 20, [0, 4, 0], 0xb9c6d0, L.walls); add(20, 0.1, 20, [0, -1.95, 0], 0xb3a68f, L.floor, [0, 9, 0]); for (const [at, w, d] of [[[0, -0.6, -9.6], 19, 0.1], [[0, -0.6, 9.6], 19, 0.1]]) add(w, 2.4, d, at, 0x5b6a76, L.low, [0, -0.6, 0]); for (const x of [-9.6, 9.6]) add(19, 2.4, 0.1, [x, -0.6, 0], 0x5b6a76, L.low, [0, -0.6, 0]); // (a dark band all round over the bench: what makes chrome look like chrome)
  for (const [x, w, c] of [[-4.6, 0.9, 0xffffff], [-3.2, 0.3, 0xfff0c4], [0.2, 1.3, 0xffffff], [1.7, 0.3, 0xfff0c4], [4.9, 0.9, 0xffffff]]) add(w, 0.1, 15, [x, 9.4, -1.5], c, L.lamps, [x, 0, -1.5]);
  add(0.5, 6, 0.1, [-9.2, 3.8, -4], 0x6fd0ff, 5, [0, 1, 0]); add(0.4, 6, 0.1, [9.2, 3.8, -5], 0xffd45a, 4, [0, 1, 0]); add(9, 2.6, 0.1, [0, 4, 9.4], 0xffffff, L.front, [0, 1, 0]); add(8, 3, 0.1, [0, 4.6, -9.4], 0xdff1ff, L.front, [0, 1, 0]);
  }, 0.012);
}

const STYLE = `.ph.tall.k-kit{--apron:112px}.ph.tight.tall.k-kit{--apron:102px}.ph.tall.k-kit .hands,.ph.tight.tall.k-kit .hands{height:70px;bottom:14px}.ph.tight.tall.k-kit .hands{height:64px;bottom:12px}
.k-kit.is-tuning .tagp::after{display:none}.k-kit.is-tuning .tagp b{bottom:auto;transform:translate(-50%,-50%);background:none;box-shadow:none;color:#fff;font-size:calc(40*var(--u))}
.kit-tip{position:absolute;left:calc(62*var(--u));bottom:calc(54*var(--u));padding:calc(15*var(--u)) calc(22*var(--u));background:var(--glass-deep);transform:skewX(var(--slant));font:700 calc(28*var(--u))/1.1 var(--display);letter-spacing:-.03em;word-spacing:.08em;color:var(--white);pointer-events:none}.kit-tip:empty{display:none}.ph.tall .kit-tip{left:30px;right:26px;bottom:14px;height:70px;padding:0;background:none;font-size:24px;display:grid;place-items:center;text-align:center}.ph.tight.tall .kit-tip{height:64px;bottom:12px;font-size:22px}.ph.low .kit-tip{left:28px;bottom:14px;padding:12px 16px;font-size:20px}`;
export const CLEAR = Object.freeze({ wide: [40, 150, 40, 120], tall: [0, 192, 0, 116], low: [150, 68, 150, 10] });
const RISE = 1.35, WAITS = 1.75, HINT = 4.2; // s: how long the finished guitar comes up; then the chord rings by itself; how long nothing may happen until a light shows what is next

// string(events): to the guitar's voice. finished(guitar): one is built or put right. play(): over to playing it
export async function createBench(ctx, { string, finished, play }) {
  const { THREE, hud } = ctx, { camera } = ctx.stage, scene = new THREE.Scene(), [model, [wood]] = await Promise.all([ctx.models.detail('education'), loadSurfaces(ctx, ['bench-wood'])]);
  scene.background = new THREE.Color(0xd9cbb0); scene.environment = hall(ctx);  const lamps = lightStage({ scene, renderer: ctx.renderer, own: ctx.own, environment: null, environmentIntensity: LIGHT.env, key: LIGHT.key, fill: LIGHT.fill, hemisphere: LIGHT.hemi, from: LIGHT.from, center: [0.36, 0, 0], radius: 1.7 }); lamps.key.shadow.radius = 2.2; lamps.key.color.set(WARM);
  scene.add(model.root); const shades = createShades({ own: ctx.own, count: P.IDS.length + 1 }), set = buildSet(ctx, model, { wood, shades }); scene.add(shades.mesh); { const all = new Set(); set.board.traverse((one) => { if (one.material) all.add(one.material); }); shine(all, scene.environment, { metal: LIGHT.metal, turn: scene.environmentRotation }); } model.root.removeFromParent(); scene.add(set.board); ctx.own(scene); hud.style(STYLE);
  const sounds = createSounds(ctx, string), layoutNow = () => (ctx.width < 0.9 * ctx.height ? 'tall' : 'wide');

  // ---- controls: one large button for what the hand does, a small one that goes on ----
  const main = hud.button({ label: 'Turn', slot: 'right', hold: true, main: true, silent: true, keys: ['Space'], hint: 'Space' }), next = hud.button({ label: 'Next', slot: 'left', second: true, keys: ['Enter'], hint: 'Enter' }); let lamp = null, on = false;
  const tip = document.createElement('p'); tip.className = 'kit-tip'; tip.setAttribute('aria-hidden', 'true'); let told = ''; const tell = (text) => { if (text === told && tip.parentNode === hud.look?.el) return; told = text; tip.textContent = text; if (hud.look && tip.parentNode !== hud.look.el) hud.look.el.append(tip); };
  const use = (button, is) => { button.hide(!is); button.disable(!on); };
  let live = null, held = null, wheel = 0, keyed = matchMedia('(hover: none) and (pointer: coarse)').matches ? false : null, idle = 0, risen = 0, rang = -1, task = null, left = false; // (keyed: whether the keys were used last, null before anything was; risen: s since the last string came in tune; rang: s since the chord)
  ctx.input.on('wheel', ({ notches }) => { if (on) wheel += notches; }); ctx.input.on('hover', () => { keyed = false; }); ctx.input.on('down', () => { keyed = false; }); ctx.input.on('key', (code) => { if (/^Arrow|^Enter|^Space/.test(code)) keyed = true; });

  // ---- the camera goes by itself to the place of the step: it sets off softly and is nearly there when the hand may work again ----
  let eye = null, speed = null, px = 1; const RATE = 10.5, FOV = 32, numbers = (v) => [v.center.x, v.center.y, v.center.z, v.yaw, v.pitch, Math.log(v.distance), v.shift[0], v.shift[1]], view = (n) => ({ center: new THREE.Vector3(n[0], n[1], n[2]), yaw: n[3], pitch: n[4], distance: Math.exp(n[5]), shift: [n[6], n[7]] });
  // the nearest place from which all these points are inside the free part of the window, seen from yaw and pitch, and stand in its middle
  function frameOf(points, yaw, pitch, fill = 0.985, rect = hud.spaces()[0]) {
    const { width, height } = ctx, a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, way = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), right = new THREE.Vector3(0, 1, 0).cross(way).normalize(), up = way.clone().cross(right);
    const tall = Math.tan(FOV * Math.PI / 360), wide = tall * width / height, kx = wide * fill * rect.width / width, ky = tall * fill * rect.height / height, p = points.map((v) => [v.dot(right), v.dot(up), v.dot(way)]); let x = 0, y = 0, d = 1; const z = Math.max(...p.map((q) => q[2]));
    for (let n = 0; n < 12; n++) { d = Math.max(...p.map((q) => Math.max(Math.abs(q[0] - x) / kx, Math.abs(q[1] - y) / ky) + q[2] - z)); const mid = (k, off) => { const all = p.map((q) => (q[k] - off) / (d + z - q[2])); return off + (Math.max(...all) + Math.min(...all)) / 2 * d; }; x = mid(0, x); y = mid(1, y); }
    d = Math.max(...p.map((q) => Math.max(Math.abs(q[0] - x) / kx, Math.abs(q[1] - y) / ky) + q[2] - z)); return { center: right.multiplyScalar(x).addScaledVector(up, y).addScaledVector(way, z), yaw, pitch, distance: d, shift: [(rect.x + rect.width / 2) / width * 2 - 1, 1 - (rect.y + rect.height / 2) / height * 2] };
  }
  let stands = 'start'; // which screen the frame shows: the bench stands beside the name, and the finished guitar beside the result
  function goalOf(s) {
    const tall = s.layout === 'tall', side = tall ? -90 : 0, free = hud.spaces()[0]; let look = core.lookOf(s);
    if (look.name === 'whole') { const shown = stands === 'done'; return tall ? frameOf(set.finished(), side + (shown ? 78 : 0), shown ? 58 : 64, 0.97) : frameOf(set.finished(), -13, 38, 0.95); }
    if (stands === 'start') { if (tall) { const at = (x, y) => new THREE.Vector3(x * U, P.BENCH * U, -y * U); return frameOf([at(82, -232), at(82, 278), at(252, -232), at(252, 278)], side, 58, 1.12); } if (ctx.height > 480) { const x = (ctx.width < 1.5 * ctx.height ? 0.57 : 0.54) * ctx.width; look = { ...look, yaw: look.yaw + 13, pitch: 45, rect: { x, y: 0.09 * ctx.height, width: 1.24 * ctx.width - x, height: 0.62 * ctx.height } }; } } // (beside the name, not under it)
    if (!tall && look.name === 'head' && free.y > 60) { const u = free.y / 150, y = 0.75 * free.y; look = { ...look, rect: { ...free, y, height: ctx.height - 170 * u - y } }; } // (the needle of the last string stays above the buttons)
    if (tall && look.name === 'guard' && ctx.height < 700) look = { ...look, rect: { ...free, y: free.y + 26, height: free.height - 26 } };
    if (tall && look.name === 'strings' && s.hand?.kind === 'string') { const x = clamp(s.end, 150, 690); look = { ...look, box: [x - 190, look.box[1], x + 205, look.box[3]] }; }
    const [x0, y0, x1, y1] = look.box, points = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [-6, 6].map((z) => new THREE.Vector3(x * U, (look.z + z) * U, -y * U)))), flat = tall && look.name === 'bench' ? clamp(26 * (1.42 - free.height / free.width), 0, 16) : 0; // (a short phone sees the bench from lower, so that it stays as wide as the window)
    return frameOf(points, look.yaw + side, look.pitch - flat, 0.985, look.rect);
  }
  function aim(s, dt, cut = false) {
    if (camera.fov !== FOV || camera.near !== 0.05) { camera.fov = FOV; camera.near = 0.05; camera.updateProjectionMatrix(); } camera.up.set(0, 1, 0);
    const to = numbers(goalOf(s)); if (!eye || cut || ctx.reducedMotion) { eye = to; speed = to.map(() => 0); } else { const less = Math.exp(-RATE * dt); eye = eye.map((v, i) => { const off = v - to[i], push = (speed[i] + RATE * off) * dt; speed[i] = (speed[i] - RATE * push) * less; return to[i] + (off + push) * less; }); }
    const seen = view(eye); ctx.place(seen, camera); { const size = clamp(1.06 ** Math.ceil(Math.log(seen.distance * 0.56) / Math.log(1.06)), 0.4, 1.7); lamps.follow(seen.center, size); } /* (the shadow has the same soft edge near and far) */ const look = core.lookOf(s), c = [(look.box[0] + look.box[2]) / 2, (look.box[1] + look.box[3]) / 2], d = s.layout === 'tall' ? [0, 40] : [40, 0], a = set.spot([c[0] - d[0], c[1] - d[1], look.z], camera), b = set.spot([c[0] + d[0], c[1] + d[1], look.z], camera); px = Math.max(0.05, Math.hypot((a.x - b.x) * ctx.width, (a.y - b.y) * ctx.height) / 80);
  }

  // ---- what the hand means ----
  const sloped = () => { const a = P.onSlope([0, 0]), b = P.onSlope([0, P.SLOPE]); return { a, b, plane: new THREE.Plane().setFromCoplanarPoints(new THREE.Vector3(0, a[2] * U, -a[1] * U), new THREE.Vector3(1, a[2] * U, -a[1] * U), new THREE.Vector3(0, b[2] * U, -b[1] * U)) }; }, slope = sloped();
  function pointerAt(s) {
    const p = [...ctx.input.pointers.values()][0] || (ctx.input.point.over && ctx.input.point.type !== 'touch' ? ctx.input.point : null); if (!p) return null; const { ray } = ctx.ray(p), look = core.lookOf(s), hit = new THREE.Vector3();
    if (look.name === 'leads') { if (!ray.intersectPlane(slope.plane, hit)) return null; return [hit.x / U, (-hit.z / U - slope.a[1]) / (slope.b[1] - slope.a[1]) * P.SLOPE]; }
    if (!ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -look.z * U), hit)) return null; const at = [hit.x / U, -hit.z / U]; if (look.name !== 'strings' || s.layout !== 'tall' || !p.id) { pull = null; return at; }
    if (pull?.id !== p.id) pull = { id: p.id, y: p.y, mm: at[0], px }; return [pull.mm + (pull.y - p.y) / pull.px, at[1]];
  }
  // On an upright phone the picture rides along with a string's end. So how far the thumb has come is counted on the glass from where it was laid down: seen
  // through the picture, a thumb that rests would travel on with it and the end would run past the head.
  let pull = null;
  // How far a finger or the mouse has moved up since the last step of the rules, 12 pixels at most, the rest in the next ones. (Not the frame's own `dy`: that
  // is the way since the last picture, and the rules make two steps in one picture at 60 a second, at 144 now and then none.)
  let grip = null; const drawn = (one) => { if (grip?.id !== one.id) grip = { id: one.id, y: one.startY ?? one.y }; const way = clamp(grip.y - one.y, -12, 12); grip.y -= way; return way; };
  function input(s) {
    if (held || !s?.packets) return {}; live = s; const w = core.work(s), by = Math.trunc(wheel); wheel -= by; if (w === 'ready') { const one = [...ctx.input.pointers.values()][0], pressed = main.held || next.hit() || (one && risen > 0.4); return { act: Boolean(pressed) || risen > WAITS }; }
    const one = [...ctx.input.pointers.values()][0]; if (!one || w !== 'tune') grip = null; const go = [ctx.input.hit('ArrowRight') - ctx.input.hit('ArrowLeft'), ctx.input.hit('ArrowUp') - ctx.input.hit('ArrowDown')];
    const { position: from } = camera; return { at: pointerAt(s), eye: w === 'bench' ? [from.x / U, -from.z / U, from.y / U] : undefined, down: Boolean(one), act: main.held, take: next.hit() || undefined, go: go[0] || go[1] ? go : undefined, turn: w === 'bench' && by ? Math.sign(by) : undefined, wind: w === 'tune' ? ctx.input.axis('ArrowDown', 'ArrowUp') : 0, twist: w === 'tune' ? (one ? drawn(one) : by * 24) : 0, reach: ((one || ctx.input.point).type === 'touch' ? 24 : 9) / px }; // (on the step in which a finger lifts there is no pointer any more: it was a finger all the same)
  }

  // ---- letters: at the parts that wait for their packet, at the leads' two ends, at the post a string goes to ----
  function tagsOf(s, w) {
    const tags = [], add = (at, place, color = 'var(--accent)', size = 1) => tags.push({ ...set.spot(at, camera), place, color, size }), lift = (id) => (s.pieces[id].on ? 0 : P.restLift(id)), blank = '#ffffff';
    if (w === 'bench') for (const l of P.LETTERS) { const { of, head } = P.PACKETS[l]; if (s.pieces[of].on && !s.packets[l].open) { const [x, y] = core.seatOf(s, of).at, { host } = P.PIECES[of]; add([x, y, head + 4 + lift(host === 'body' ? of : host)], l); } }
    if (w === 'leads') for (const id of P.LEAD_IDS) { const { mouth: [x, y, z], mark, colour } = P.LEADS[id], p = s.plugs[id]; if (!P.LEAD_IDS.some((q) => s.plugs[q].socket === id && s.plugs[q].depth === 1)) add([x + 11, y - 2, z + 6], mark, colour === 'white' ? blank : '#f3c623', 0.9); if (!p.socket) { const [a, b, c] = P.onSlope(p.at); add([a - 3, b - 6, c + 11], mark, colour === 'white' ? blank : '#f3c623', 0.9); } }
    if (w === 'strings') { const k = s.strings.findIndex((one) => !one.on); if (k >= 0) { add([...P.POSTS[k], 44], String(k + 1)); const tag = tags.at(-1), free = hud.spaces()[0]; if (tag.y * ctx.height < free.y + 44) { tag.y = (free.y + 44) / ctx.height; tag.x = clamp(tag.x, 0.1, 0.9); } } } /* (while the post is not in the picture yet: at the edge where it will come from) */ if (w === 'tune') add(set.dialAt(s.key), LETTER[s.key], 'var(--accent)', s.layout === 'tall' ? 1.5 : 1.4); return tags;
  }
  // ---- the corner: the time large, the step, what to do, how far, and a red place for every mistake ----
  function board(s, w) {
    const { step, say } = words(s), t = s.time + s.added, { parts, look } = hud; if (!parts.clock) return;
    if (w === 'ready' || w === 'done') { if (s.mend) look.kit.main.hidden = true; else parts.clock(t); parts.plates('', '', say); }
    else if (s.mend) { look.kit.main.hidden = false; look.figure(w === 'tune' ? LETTER[s.key] : step); parts.plates('', w === 'tune' ? 'Tune' : 'Fix', say); } else { parts.clock(t); parts.plates(w === 'tune' ? 'Tune' : step ? 'Step' : '', step, say); }
    lamp?.set((core.stepsDone(s) + (w === 'tune' ? s.strings.filter((one) => one.left).length / 6 : 0)) / core.STEPS.length); look.label(`${s.mend ? 'Putting it right' : clock(t)}, ${step ? `step ${step}: ` : ''}${say}`);
  }
  const WHY = { wrong: (e) => [`${e.why}  +${e.price} s`, 'miss'], shift: () => ['Start them all  +2 s', 'miss'], snap: () => ['String broke  +2 s', 'miss'], strip: () => ['Thread stripped', 'miss'], turnit: (e) => [e.why, ''], closer: () => ['Closer', ''], back: (e) => (e.missed ? [e.kind === 'piece' ? 'Onto the blue mark' : e.kind === 'plug' ? 'Onto its socket' : `Onto mark ${e.id}`, ''] : null), slipped: () => ['Not at the post yet', ''], elsewhere: () => ['Start at the bridge', ''] }, busy = /^(take|turn|seat|pour|drive|mouth|click|string|pluck|key|back|started)$/;
  function heard(events, s) {
    for (const e of events) { if (busy.test(e.type)) idle = 0; sounds.hear(e, s); const why = WHY[e.type]?.(e); if (why) hud.flash(why[0], { kind: why[1], seconds: 1.5 }); if (why?.[1] === 'miss' && !s.mend) lamp?.hit(Math.min(0.999, (core.stepsDone(s) + 0.5) / core.STEPS.length));
      if (e.type === 'strum') { rang = 0; finished(e.guitar, s.done); sounds.strum(e.guitar); } }
  }

  const time = (t) => core.figure(6000 - 10 * t), plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const mode = {
    core, options: () => ({ layout: layoutNow(), ...(task ? { guitar: task.guitar, all: task.all } : {}) }), figure: core.figure, countdown: false, demo: { skill: 0.72, words: 'Autopilot building' }, linger: 3, runOn: false, free: false,
    input, view: core.view, display: () => null, react: null, angles: undefined,
    render: ({ renderer }) => renderer.render(scene, camera), compile: () => [[scene, camera]], // (this bench is what the first picture shows, not the stage's own scene: the frame builds these shaders first)
    resize(width, height, { cut } = {}) { const s = [held, ctx.runner?.state, live].find((one) => one?.packets); if (s) aim(s, 0, cut || !eye); },
    again() { live = ctx.runner?.state?.packets ? ctx.runner.state : null; held = null; idle = 0; risen = 0; rang = -1; left = false; lamp?.clear(); sounds.fresh(); if (live) { if (!eye) aim(live, 0, true); set.draw(live, camera, { cut: true }); } string([{ t: 'damp', s: -1, q: 0.04 }]); },
    draw({ state: running, events, dt, phase, real = dt }) {
      const s = held || running; if (!s?.packets) return; live = s; const w = core.work(s), plays = phase === 'running', shows = plays || phase === 'attract', step = Math.max(dt, plays ? 0 : Math.min(real, 1 / 30)); idle += dt; if (plays) { heard(events, s); if (!held) sounds.run(s, w); }
      const ready = w === 'ready' || (w === 'done' && s.done !== 'closed'); if (ready && phase !== 'paused') { if (!risen && plays) sounds.lift(); risen += Math.max(1e-6, step); if (rang >= 0) rang += dt; } const rise = ready ? (ctx.reducedMotion ? 1 : ease(clamp(risen / RISE, 0, 1))) : 0;
      aim(s, step); const n = core.next(s), hintAt = shows && w === 'bench' && !s.hand && idle > (s.started ? HINT : 1.1) ? (n.kind === 'piece' ? `piece:${n.id}:` : n.kind === 'packet' ? `packet:${n.id}:` : null) : null;
      scene.environmentRotation.y = 0.9 * rise; // (the lamps' light runs over the chrome as it comes up)
      set.draw(s, camera, { dt: step, still: ctx.reducedMotion, rise, hintAt, keyed, bare: phase === 'start' && s.layout === 'tall' }); /* (on a phone's start screen the packets would lie half behind the tiles) */ hud.parts.tags(shows ? tagsOf(s, w) : []);
      hud.look?.el.classList.toggle('is-tuning', shows && w === 'tune'); tell(plays && on ? TIP(s, w, s.layout === 'tall', keyed) : ''); if (!plays) return; board(s, w); main.label(BUTTON(s, w)); use(main, !['strings', 'done'].includes(w) && (w !== 'bench' || Boolean(s.hand && s.hand.kind === 'piece'))); use(next, w === 'tune');
      if (s.done === 'mended' && rang > 1.9 && !left) { left = true; play(); }
    },
    facts: (s) => (s ? [[clock(s.time + s.added), 'Time'], [`${core.stepsDone(s)}/${core.STEPS.length}`, 'Steps']] : []),
    outcome(r) {
      if (r.mended) return { head: 'In tune', text: '' }; if (!r.finished) return { head: 'Closed', text: 'The bench closes after ten minutes.' };
      const { left: undone } = r, slip = r.count.stripped, rows = [['At the bench', time(r.seconds), true], ['Mistakes', r.added ? `+${r.added} s` : 'None', false, r.added > 0]], loose = undone.loose * core.CARE.loose + undone.height * core.CARE.height + undone.silent * core.CARE.sound; if (loose) rows.push(['Left undone', `+${loose} s`, false, true]); rows.push(['Tuning', undone.tune ? `+${undone.tune} s` : 'In tune', false, undone.tune > 0]); if (slip) rows.push(['Stripped', plural(slip, 'thread')]);
      return { text: r.beaten ? 'Under 1:20. Now play it.' : `${clock(core.TARGET)} is the time to beat.`, rows: rows.map(([name, value, me, bad]) => ({ name, value, me: Boolean(me), bad: Boolean(bad) })), offer: { label: 'Play it', run: () => { play(); } } };
    },
  };
  const bench = {
    scene, set, mode, get px() { return px; },
    // on: the bench is what one sees. The guitar's own view takes the camera over when it is not
    show(value) { on = value; if (!on) { tell(''); hud.look?.el.classList.remove('is-tuning'); } use(main, false); use(next, false); if (on) { eye = null; lamp ||= hud.lamps({ label: 'Steps', count: core.STEPS.length }); hud.parts.tags?.([]); } else { lamp?.remove(); lamp = null; task = null; hud.flash(''); hud.parts.tags?.([]); } },
    // which screen the frame shows now
    screen(state) { stands = state === 'done' ? 'done' : ['start', 'loading', 'attract'].includes(state) ? 'start' : 'running'; },
    // the next go puts this guitar right in place of building a new one; null: build
    repair(guitar, all = false) { task = guitar ? { guitar, all } : null; }, get task() { return task; },
    // for tests and films only
    hooks: { relight(L) { L = { ...LIGHT, ...L }; scene.environment = hall(ctx, L); scene.environmentIntensity = L.env; set.board.traverse(({ material: m }) => { if (m?.envMap) { m.envMap = scene.environment; m.envMapIntensity = L.metal; } }); lamps.key.intensity = L.key; lamps.fill.intensity = L.fill; lamps.hemisphere.intensity = L.hemi; }, core, P, set, scene, words, sounds, hold(s) { held = s; live = s; idle = 0; risen = s && ['ready', 'done'].includes(core.work(s)) ? RISE : 0; if (s) { aim(s, 0, true); set.draw(s, camera, { cut: true }); } }, get live() { return live; }, get px() { return px; }, get rise() { return risen; }, look() { if (live) aim(live, 0, true); }, screen(at) { const s = live; const v = core.lookOf(s).name === 'leads' ? P.onSlope(at) : [at[0], at[1], core.lookOf(s).z], q = set.spot(v, camera); return [q.x * innerWidth, pull && core.lookOf(s).name === 'strings' ? pull.y - (at[0] - pull.mm) * pull.px : q.y * innerHeight]; }, back: () => live && pointerAt(live) },
  };
  return bench;
}

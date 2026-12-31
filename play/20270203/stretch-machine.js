// STRETCH GOAL's machine as it stands in the hall (tools/studio-play-20270119/hall/hall_gc.py, "striker"), in the hall's metres: x right, y up, z to the
// visitor, 0 the machine's place on the floor. The project's tester stands in it 1.55 times its size; `bench` carries what is measured in the tester's own
// millimetres (X right, Y up, Z to the front, 0 the bench). Round it the real hall, out of focus (stretch-hall.js). Two things are the arcade's own, for the
// one who stands close: a slim scale of light beside the sample, which shows what the tall one shows, and the carriage that changes the samples.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lettering } from './signs.js';
import { hallRound } from './stretch-hall.js';
import { buildCarriage } from './stretch-carriage.js';

export const SCALE = 1.55, STAND = Object.freeze([-0.32, 0.43, -0.18]);
const PAINT = Object.freeze({ red: [0.76, 0.010, 0.022], yellow: [1, 0.53, 0.002], blue: [0, 0.40, 0.74], green: [0.12, 0.60, 0.008], orange: [1, 0.13, 0.001], deep: [0.002, 0.10, 0.74] }); // the hall's paints, linear
const GRIPS = /^(lower_collar|lower_grip|lower_jaws|upper_link|upper_grip|upper_jaws)(:|$)/, CARRIED = new Set(['cross', 'grip_high']);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;

// ---- small tools ----
function lampOf(T, w, h, d, r) { const s = new T.Shape(), x = d / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2); } // one light of the slim scale
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const css = ([r, g, b], k = 1) => `rgb(${[r, g, b].map((v) => Math.round(255 * Math.min(1, Math.max(0, v * k)) ** (1 / 2.2))).join(' ')})`;
const rounded = (T, w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI); return s; };

// Collects pieces by finish and gives back one mesh for each.
function joiner(T) {
  const lists = new Map();
  return {
    add(material, geometry, at = [0, 0, 0], turn = [0, 0, 0]) { let g = geometry.index ? geometry.toNonIndexed() : geometry; for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(1, 1, 1))); if (!lists.has(material)) lists.set(material, []); lists.get(material).push(g); if (g !== geometry) geometry.dispose(); },
    into(parent, { cast = true, receive = true } = {}) { const made = []; for (const [material, list] of lists) { const mesh = new T.Mesh(mergeGeometries(list, false), material); list.forEach((g) => g.dispose()); mesh.castShadow = cast && !material.isMeshBasicMaterial; mesh.receiveShadow = receive && !material.isMeshBasicMaterial; parent.add(mesh); made.push(mesh); } lists.clear(); return made; },
  };
}
const box = (T, w, h, d, r = 0) => { if (!r) return new T.BoxGeometry(w, h, d); const g = new T.ExtrudeGeometry(rounded(T, w - 2 * r, h - 2 * r, Math.max(0.001, r)), { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(d - 2 * r) / 2); return g; };
const slab = (T, w, d, h, r, bevel) => { const g = new T.ExtrudeGeometry(rounded(T, w, d, r), { depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g; };
const loop = (T, points, r, seg = 8, closed = true) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), closed, 'catmullrom', 0), points.length * 2, r, seg, closed);
const frameOf = (w, h, r, n = 5) => { const out = []; for (const [cx, cy, from] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (from + i / n) * Math.PI / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; };

/* ---------- what is painted ---------- */
const textureOf = (ctx, canvas, repeat) => { const { THREE: T } = ctx, t = ctx.own(new T.CanvasTexture(canvas)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } return t; };
function signFace(ctx) {
  const w = 1088, h = 672, c = canvasOf(w, h), pen = c.getContext('2d'), arch = () => { pen.beginPath(); pen.moveTo(34, h - 34); pen.lineTo(34, 235); pen.bezierCurveTo(40, 90, 260, 30, w / 2, 30); pen.bezierCurveTo(w - 260, 30, w - 40, 90, w - 34, 235); pen.lineTo(w - 34, h - 34); pen.closePath(); };
  arch(); pen.fillStyle = css(PAINT.red, 0.92); pen.fill(); pen.lineWidth = 20; pen.lineJoin = 'round'; pen.strokeStyle = '#fff'; pen.stroke(); pen.strokeStyle = '#fff'; pen.lineCap = 'round';
  for (const [text, high, top] of [['STRETCH', 138, 190], ['GOAL', 168, 398]]) { const ink = lettering(text, { pen: 24, gap: 34 }), [, , wide] = ink.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), k = high / 100; pen.save(); pen.translate(w / 2 - (wide - 30) * k / 2, top); pen.scale(k, k); pen.lineWidth = 23; for (const [, d, x] of ink.matchAll(/<path d="([^"]+)" transform="translate\(([\d.-]+) 0\)"/g)) { pen.save(); pen.translate(Number(x), 0); pen.stroke(new Path2D(d)); pen.restore(); } pen.restore(); }
  return c;
}
function plinthPrint() {
  const w = 1024, h = 190, c = canvasOf(w, h), pen = c.getContext('2d'); pen.fillStyle = '#e9ebee'; pen.fillRect(0, 0, w, h); pen.fillStyle = css(PAINT.red); pen.fillRect(300, 0, w - 300, h);
  pen.fillStyle = '#f4f5f7'; pen.beginPath(); pen.moveTo(596, 0); pen.lineTo(728, 0); pen.bezierCurveTo(728, 70, 676, 60, 676, 95); pen.bezierCurveTo(676, 130, 728, 120, 728, h); pen.lineTo(596, h); pen.bezierCurveTo(596, 120, 648, 130, 648, 95); pen.bezierCurveTo(648, 60, 596, 70, 596, 0); pen.fill();
  pen.fillStyle = css(PAINT.yellow); for (const x of [505, 819]) { pen.beginPath(); pen.moveTo(x - 30, 132); pen.lineTo(x + 30, 132); pen.lineTo(x, 56); pen.fill(); } return c;
}
// parts that lie in or on another part: their shadow is nobody's loss, and each is a draw call
const FLUSH = new Set(['Dark recess', 'Green lamp', 'Yellow stop', 'Red stop button', 'Black panel', 'Bare aluminum', 'Blank steel plate', 'Satin nickel, turned edge']);
const SMALL = new Set(['Spring wire', 'Hardened steel', 'Satin nickel', 'Grey cable']);

// The bellows: dark down in each fold, and on the outermost edge a fine line of light, as on worked rubber (z in the tester's millimetres: folds from -102 out to -94.5)
function pleated(material) {
  material.roughness = 0.5; material.customProgramCacheKey = () => 'stretch bellows'; material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float vOut;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvOut = position.z;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying float vOut;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n\tfloat outer = smoothstep(-102.0, -94.6, vOut), rim = smoothstep(-95.7, -94.7, vOut); diffuseColor.rgb *= mix(0.16, 1.15, outer) + 4.0 * rim;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(0.85, 0.42, outer);');
  };
}

/* ---------- everything together ---------- */
export async function buildMachine(ctx) {
  const { THREE: T } = ctx, { scene } = ctx.stage, own = ctx.own, plain = (o) => own(new T.MeshStandardMaterial(o)), coat = (o) => own(new T.MeshPhysicalMaterial(o)), glow = (color, power = 1.3) => own(new T.MeshBasicMaterial({ color: new T.Color(...color).multiplyScalar(power) }));
  const room = await hallRound(ctx); scene.background = new T.Color(0.045, 0.055, 0.085); scene.environment = room.mirror; scene.environmentIntensity = 1;
  const white = coat({ color: new T.Color(0.74, 0.75, 0.77), roughness: 0.34, clearcoat: 0.4, clearcoatRoughness: 0.2 }), red = coat({ color: new T.Color(...PAINT.red), roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08 }), ink = coat({ color: new T.Color(0.022, 0.025, 0.034), roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  const steel = plain({ color: new T.Color(0.55, 0.57, 0.59), roughness: 0.3, metalness: 0.95 }), rubber = plain({ color: new T.Color(0.030, 0.031, 0.035), roughness: 0.85 }), tube = glow([0.86, 0.94, 1], 2.5), redTube = glow(PAINT.red, 2.8);
  const machine = new T.Group(), join = joiner(T); machine.name = 'stretch-goal'; scene.add(machine); const W = 1.90, back = -0.60;

  // the plinth
  join.add(ink, slab(T, W - 0.12, 1.10, 0.08, 0.09, 0), [0, 0, 0.01]); join.add(white, slab(T, W, 1.22, 0.34, 0.10, 0.006), [0, 0.08, 0.01]); join.add(rubber, slab(T, W - 0.06, 1.16, 0.006, 0.08, 0), [0, 0.42, 0.01]);
  join.add(redTube, loop(T, frameOf(W + 0.008, 1.228, 0.10, 6).map(([x, z]) => [x, 0.10, z + 0.01]), 0.010));
  const print = new T.Mesh(own(new T.PlaneGeometry(W - 0.24, 0.28)), plain({ map: textureOf(ctx, plinthPrint()), roughness: 0.35 })); print.position.set(0, 0.26, 0.6215); print.receiveShadow = true; machine.add(print);
  // the board behind, its lit panel and its line of light
  join.add(red, box(T, W, 2.25, 0.05, 0.006), [0, 1.54, back + 0.04]);
  const lit = canvasOf(256, 432); { const pen = lit.getContext('2d'), g = pen.createLinearGradient(0, 0, 0, 432); g.addColorStop(0, '#1b7db8'); g.addColorStop(0.35, '#3596ca'); g.addColorStop(0.75, '#419fd2'); g.addColorStop(1, '#2583bd'); pen.fillStyle = g; pen.fillRect(0, 0, 256, 432); const s = pen.createRadialGradient(150, 262, 10, 150, 262, 170); s.addColorStop(0, 'rgba(255,255,255,.12)'); s.addColorStop(1, 'rgba(255,255,255,0)'); pen.fillStyle = s; pen.fillRect(0, 0, 256, 432); }
  const litMap = textureOf(ctx, lit), panel = new T.Mesh(own(box(T, 1.16, 1.95, 0.012, 0)), plain({ color: 0xffffff, map: litMap, emissive: 0xffffff, emissiveMap: litMap, emissiveIntensity: 0.62, roughness: 0.6 })); panel.position.set(-0.30, 1.46, back + 0.072); machine.add(panel);
  for (const [w, h, x, y] of [[0.022, 1.994, -0.591, 0], [0.022, 1.994, 0.591, 0], [1.16, 0.022, 0, 0.986], [1.16, 0.022, 0, -0.986]]) join.add(ink, box(T, w, h, 0.016, 0), [x - 0.30, y + 1.46, back + 0.073]); // (the dark profile that holds it)
  join.add(tube, loop(T, frameOf(W - 0.04, 2.19, 0.04).map(([x, y]) => [x, y + 1.545, back + 0.075]), 0.009));
  // the sign
  const face = signFace(ctx), arch = new T.Shape(); arch.moveTo(-0.66, -0.40); arch.lineTo(-0.66, 0.13); arch.bezierCurveTo(-0.65, 0.31, -0.35, 0.385, 0, 0.385); arch.bezierCurveTo(0.35, 0.385, 0.65, 0.31, 0.66, 0.13); arch.lineTo(0.66, -0.40); arch.closePath(); join.add(white, new T.ExtrudeGeometry(arch, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 16 }), [-0.24, 3.07, back + 0.055]);
  const sign = new T.Mesh(own(new T.PlaneGeometry(1.36, 0.84)), own(new T.MeshBasicMaterial({ map: textureOf(ctx, face), transparent: true, alphaTest: 0.5, color: new T.Color(1.5, 1.5, 1.5) }))); sign.position.set(-0.24, 3.07, back + 0.102); machine.add(sign);

  // the tall scale of light with its lamp
  const z0 = 0.46, z1 = 3.72, sx = 0.66, bars = 30; join.add(ink, box(T, 0.40, z1 - z0, 0.16, 0.012), [sx, (z0 + z1) / 2, back + 0.17]); join.add(tube, loop(T, frameOf(0.39, z1 - z0 - 0.02, 0.03).map(([x, y]) => [x + sx, y + (z0 + z1) / 2, back + 0.255]), 0.008));
  const steps = new T.InstancedMesh(own(box(T, 0.30, 0.066, 0.014, 0.004)), own(new T.MeshBasicMaterial({ color: 0xffffff })), bars), put = new T.Matrix4(); steps.frustumCulled = false; for (let i = 0; i < bars; i++) { steps.setMatrixAt(i, put.makeTranslation(sx, z0 + 0.12 + i / (bars - 1) * (z1 - z0 - 0.24), back + 0.256)); steps.setColorAt(i, new T.Color(0, 0, 0)); } machine.add(steps);
  const dome = new T.Mesh(own(new T.LatheGeometry([[0.125, 0], [0.128, 0.012], ...Array.from({ length: 13 }, (_, i) => [0.122 * Math.cos(i / 12 * Math.PI / 2) ** 0.8, 0.02 + 0.15 * Math.sin(i / 12 * Math.PI / 2)])].map(([x, y]) => new T.Vector2(x, y)), 48)), coat({ color: new T.Color(0.6, 0.012, 0.02), emissive: new T.Color(1, 0.03, 0.03), emissiveIntensity: 0.5, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 })); dome.position.set(sx, z1, back + 0.17); machine.add(dome);

  // the crank on its post, the yellow button on the other
  join.add(white, box(T, 0.16, 0.50, 0.16, 0.012), [0.20, 0.66, 0.48]); join.add(white, box(T, 0.10, 0.52, 0.10, 0.012), [-0.74, 0.66, 0.48]); join.add(steel, new T.CylinderGeometry(0.056, 0.060, 0.016, 32), [-0.74, 0.928, 0.48]); join.add(coat({ color: new T.Color(...PAINT.yellow), roughness: 0.25, clearcoat: 0.8, emissive: new T.Color(...PAINT.yellow), emissiveIntensity: 0.25 }), new T.SphereGeometry(0.043, 28, 12, 0, 7, 0, 1.2), [-0.74, 0.905, 0.48]);
  const body = [print, panel, sign, steps, dome, ...join.into(machine)];
  const crank = new T.Group(), wheel = joiner(T), r = 0.19; for (let i = 0; i < 3; i++) wheel.add(steel, box(T, 0.36, 0.030, 0.012, 0.003), [0, 0, 0.035], [0, 0, i * Math.PI / 3 + 0.3]); wheel.add(red, new T.TorusGeometry(r, 0.016, 14, 64), [0, 0, 0.04]); wheel.add(steel, new T.CylinderGeometry(0.045, 0.045, 0.10, 32), [0, 0, 0], [Math.PI / 2, 0, 0]); wheel.add(ink, new T.CapsuleGeometry(0.022, 0.085, 6, 20), [r * 0.98, 0, 0.115], [Math.PI / 2, 0, 0]);
  body.push(...wheel.into(crank)); const around = body.filter((one) => one.castShadow); /* (their shadows fall beside what one sees close to the sample: they throw none then) */ const post = new T.Group(); post.position.set(0.20, 1.03, 0.56); post.rotation.x = -14 * Math.PI / 180; post.add(crank); machine.add(post);

  // the hall it stands in, and its own place on the floor: a soft shadow under the plinth and the red of its line of light
  machine.add(room.mesh); const ground = canvasOf(256, 256); { const pen = ground.getContext('2d'), put = (color, x, y, w, h, blur, times = 1) => { pen.save(); pen.shadowColor = color; pen.shadowBlur = blur; pen.shadowOffsetX = 1000; pen.fillStyle = '#000'; for (let i = 0; i < times; i++) pen.fillRect(x - 1000, y, w, h); pen.restore(); }; put('rgba(196,14,20,.34)', 62, 78, 132, 100, 44); put('rgba(5,7,12,.86)', 68, 84, 120, 88, 13, 2);
    const low = canvasOf(124, 50), p = low.getContext('2d'), fade = p.createLinearGradient(0, 0, 0, 50); p.translate(0, 50); p.scale(1, -1); p.drawImage(plinthPrint(), 6, 2, 112, 38); p.fillStyle = '#e9ebee'; p.fillRect(0, 2, 6, 38); p.fillRect(118, 2, 6, 38); p.fillStyle = 'rgb(255,60,50)'; p.fillRect(0, 41, 124, 2); p.setTransform(1, 0, 0, 1, 0, 0); // (the plinth once more, upside down in the polished floor before it: fainter the further from its foot)
    for (const [at, a] of [[0, 0], [0.12, 0.46], [0.5, 0.24], [1, 0]]) fade.addColorStop(at, `rgba(0,0,0,${a})`); p.globalCompositeOperation = 'destination-in'; p.fillStyle = fade; p.fillRect(0, 0, 124, 50); const upright = ctx.width < ctx.height, eye = upright ? 128 - 66 : 128 + 72, off = (upright ? 6.7 : 3.8) * 72; for (let i = 0; i < 50; i++) { const k = 1 - i / off; pen.drawImage(low, 0, i, 124, 1, eye + (66 - eye) * k, 172 + i, 124 * k, 1.02); } } /* (its uprights point at the eye's place on the floor, so in the picture they stand upright) */
  const place = new T.Mesh(own(new T.PlaneGeometry(3.9, 3.55)), own(new T.MeshBasicMaterial({ map: textureOf(ctx, ground), transparent: true, depthWrite: false }))); place.rotation.x = -Math.PI / 2; place.position.set(0, 0.002, 0.01); place.renderOrder = -5; machine.add(place); const hall = [room.mesh, place];

  // ---- the project's tester ----
  const model = await ctx.models.detail('materialTest'); ctx.progress(0.55);
  const bench = new T.Group(); bench.position.set(...STAND); bench.scale.setScalar(0.001 * SCALE); machine.add(bench); // millimetres
  const still = new Map(), sets = { frame: new T.Group(), head: new T.Group(), low: new T.Group(), high: new T.Group() }, rise = new T.Group(); rise.add(sets.head, sets.high); bench.add(sets.frame, sets.low, rise);
  model.root.updateMatrixWorld(true); const into = new T.Matrix4().makeScale(500, 500, 500); // the package: 0.002 a millimetre
  for (const node of [...model.nodes]) {
    const { group } = node.userData; if (['strip', 'film', 'graph'].includes(group)) { node.removeFromParent(); node.geometry.dispose(); continue; }
    const where = CARRIED.has(group) ? (GRIPS.test(node.name) ? 'high' : 'head') : GRIPS.test(node.name) ? 'low' : 'frame', kind = `${where}|${node.material.uuid}|${!!node.geometry.index}|${Object.keys(node.geometry.attributes).sort()}`;
    if (!still.has(kind)) still.set(kind, { where, material: node.material, list: [] }); const g = node.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(into, node.matrixWorld)); if (g.attributes.objectCoordinates === undefined) { /* (worn finishes read the package's own places; these have none) */ } still.get(kind).list.push(g); node.removeFromParent();
  }
  for (const { material } of still.values()) if (/^Satin nickel/.test(material.name)) material.color.set(/edge/.test(material.name) ? 0xb0b1b2 : 0xb6b7b7); // (the page's nickel is a little warm for its white stage; between these walls it turned brown)
  for (const { material } of still.values()) { if (material.name === 'Black bellows') pleated(material); if (material.name === 'Black painted steel') material.roughness = 0.34; } // (each fold and each edge gets its line of light)
  const small = []; // springs, jaw faces, cable: seen from afar their shadows are less than a pixel wide, so they throw one only near by (materialTest.js, focus)
  // The machine's frame is drawn into the lens' picture, what it carries straight onto the screen: a material in both would be looked up anew twice in every picture. So the frame has twins of its own.
  const twin = (m) => { const own_ = own(m.clone()); own_.onBeforeCompile = m.onBeforeCompile; own_.customProgramCacheKey = m.customProgramCacheKey; return own_; }, shared = new Set([...still.values()].filter((one) => one.where !== 'frame').map((one) => one.material)); for (const one of still.values()) if (one.where === 'frame' && shared.has(one.material)) one.material = twin(one.material);
  for (const { where, material, list } of still.values()) { const g = list.length > 1 ? mergeGeometries(list, false) : list[0]; if (list.length > 1) list.forEach((x) => x.dispose()); const mesh = new T.Mesh(g, material); mesh.name = `${where}:${material.name}`; mesh.receiveShadow = true; mesh.castShadow = !FLUSH.has(material.name); sets[where].add(mesh); if (where === 'frame') { body.push(mesh); if (mesh.castShadow && /column|bellows|housing|rubber/.test(material.name)) around.push(mesh); } else if (SMALL.has(material.name)) small.push(mesh); }
  // the jaws in each grip let go while a sample is changed: their two halves, one on each side of it
  const fine = []; for (const set of Object.values(sets)) for (const mesh of set.children) if (/Spring wire|Blank steel plate|turned edge|^(low|high):Dark recess|Green lamp|Grey cable/.test(mesh.name)) fine.push(mesh); // less than a pixel from afar: drawn only near by
  const jaws = []; for (const set of [sets.low, sets.high]) for (const mesh of [...set.children]) { if (!/Hardened steel$/.test(mesh.name)) continue; const flat = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, at = flat.attributes.position; if (flat !== mesh.geometry) mesh.geometry.dispose(); small.splice(small.indexOf(mesh), 1); mesh.removeFromParent();
    for (const side of [-1, 1]) { const keep = []; for (let i = 0; i < at.count; i += 3) if ((at.getX(i) + at.getX(i + 1) + at.getX(i + 2) > 0 ? 1 : -1) === side) keep.push(i, i + 1, i + 2); if (!keep.length) continue; const half = new T.BufferGeometry(); for (const [name, from] of Object.entries(flat.attributes)) { const n = from.itemSize, list = new Float32Array(keep.length * n); keep.forEach((v, i) => { for (let c = 0; c < n; c++) list[i * n + c] = from.getComponent(v, c); }); half.setAttribute(name, new T.BufferAttribute(list, n)); } const one = new T.Mesh(half, mesh.material); one.name = mesh.name; one.receiveShadow = true; set.add(one); small.push(one); jaws.push([one, side]); } flat.dispose(); }
  const open = (u) => { for (const [one, side] of jaws) one.position.x = side * 1.9 * u; };
  own({ dispose() { for (const set of Object.values(sets)) for (const mesh of set.children) mesh.geometry.dispose(); } });

  // ---- close to the sample: the slim scale of light on the tester's column, and the carriage ----
  const thin = own(new T.InstancedMesh(own(lampOf(T, 3, 4.1, 9, 0.6)), own(new T.MeshBasicMaterial({ color: 0xffffff })), 110)), AT = [-108, 300, -62], EACH = 5.6; thin.frustumCulled = false; thin.name = 'stretch-scale'; for (let i = 0; i < 110; i++) { thin.setMatrixAt(i, put.makeTranslation(AT[0] + 5.4, AT[1] + i * EACH, AT[2])); thin.setColorAt(i, new T.Color(0, 0, 0)); }
  const holds = joiner(T), tall = 110 * EACH + 16; holds.add(ink, box(T, 9, tall, 17, 2), [AT[0], AT[1] + tall / 2 - 10, AT[2]]); for (const y of [330, 880]) holds.add(ink, box(T, 8, 22, 44, 1.5), [AT[0] + 14, y, AT[2] - 28]); const beside = new T.Group(); body.push(...holds.into(beside)); beside.add(thin); bench.add(beside); // (it may stand a little nearer to the sample, in the narrow picture of a phone)
  const carriage = buildCarriage(ctx, bench, { box: (w, h, d, r) => box(T, w, h, d, r), steel, paint: PAINT.red });

  // ---- lamps ----
  const key = new T.DirectionalLight(0xfffaf2, 1.6), from = new T.Vector3(0.80, 0.95, 0.72).normalize(); key.castShadow = true; key.shadow.mapSize.setScalar(ctx.lowTier ? 1024 : 1536); key.shadow.radius = 3; scene.add(key, key.target, new T.HemisphereLight(0xeaf2ff, 0x3c4046, 0.16));
  const lampAt = (at, size) => { key.intensity = 1.35 + 1.4 * clamp((size - 0.4) / 1.2); /* (brighter on the whole machine, before the start and at the end) */ key.target.position.copy(at); key.position.copy(at).addScaledVector(from, 4); const cam = key.shadow.camera; if (cam.right !== size) { cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = 1; cam.far = 7; cam.updateProjectionMatrix(); key.shadow.bias = -0.0006; key.shadow.normalBias = 2.4 * size / key.shadow.mapSize.x; } };
  const strain = new T.SpotLight(0xffffff, 0, 0.8, 0.74, 0.55, 1.2); bench.add(strain, strain.target); // what the slim scale throws on the sample
  const alarm = new T.PointLight(0xff2a1c, 0, 3.2, 1.6); alarm.position.set(0.4, 1.6, -0.1); scene.add(alarm);

  // the scale: how much of it is lit, 0 to 1, over the part between two heights (what one sees of it)
  const tint = new T.Color(), shades = [[0, PAINT.green], [0.54, PAINT.green], [0.64, PAINT.yellow], [0.76, PAINT.yellow], [0.83, PAINT.orange], [0.88, PAINT.red], [1, PAINT.red]]; let last = '', lastThin = '';
  const shade = (u, on, warn) => { let k = 0; while (k < shades.length - 2 && u > shades[k + 1][0]) k++; const v = clamp((u - shades[k][0]) / (shades[k + 1][0] - shades[k][0])), a = shades[k][1], b = shades[k + 1][1], [r, g, bl] = [0, 1, 2].map((c) => { const one = mix(a[c], b[c], v); return mix(0.03 * one + 0.004, 1.35 * one + 0.03, on) * (1 - warn) + warn * [1.7, 0.07, 0.05][c]; }); return tint.setRGB(r, g, bl); };
  function light(level, low = z0, high = z1, warn = 0) {
    const id = `${level.toFixed(3)} ${low.toFixed(2)} ${high.toFixed(2)} ${warn.toFixed(2)}`; if (id === last) return; last = id;
    for (let i = 0; i < bars; i++) { const y = z0 + 0.12 + i / (bars - 1) * (z1 - z0 - 0.24), u = clamp((y - low) / (high - low)); steps.setColorAt(i, shade(u, y < low ? 1 : clamp((level - u) * (high - low) / 0.10 + 0.5), warn)); }
    steps.instanceColor.needsUpdate = true;
  }
  // the slim one: the part of it between two heights (mm of the bench) is what the player sees, so that is the whole of it
  function near(level, low, high, warn = 0, much = 1) {
    strain.position.set(-100, mix(low, high, 0.45), -60); strain.target.position.set(0, mix(low, high, 0.45), 6); strain.color.copy(shade(clamp(level), 1, warn)); strain.intensity = much * (0.02 + 0.16 * clamp(level) ** 1.5 + 0.30 * warn);
    const id = `${level.toFixed(3)} ${low.toFixed(0)} ${high.toFixed(0)} ${warn.toFixed(2)}`; if (id === lastThin) return; lastThin = id;
    for (let i = 0; i < 110; i++) { const y = AT[1] + i * EACH, u = clamp((y - low) / (high - low)); thin.setColorAt(i, shade(u, y < low ? 1 : clamp((level - u) * (high - low) / EACH + 0.5), warn).multiplyScalar(0.92)); } thin.instanceColor.needsUpdate = true;
  }
  light(0); near(0, 400, 560);
  return { machine, body, around, small, fine, hall, room, bench, rise, sets, crank, light, near, carriage, open, thin: { get at() { return [STAND[0] + AT[0] * 0.001 * SCALE, STAND[2] + (AT[2] + beside.position.z) * 0.001 * SCALE]; }, get shift() { return beside.position.z; }, set shift(mm) { beside.position.z = mm; } }, lampAt, alarm, dome, key, scale: { x: sx, z: back + 0.256, low: z0, high: z1 }, model };
}

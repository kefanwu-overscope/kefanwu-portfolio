// The effect pedals as things: small steel boxes, each with two knobs, a foot switch, a lamp and one plain word, and the patch leads between them.
// Nothing here knows a game or a page: it takes three.js, the list of pedals and a size, and gives a group to put into any scene.
//
//   const boxes = createBoxes({ THREE, pedals: rack.pedals, unit: g.span / 648 });   // unit: how long a millimetre is in that scene
//   scene.add(boxes.group); boxes.place({ overdrive: [0, 0], reverb: [66, 0] });     // millimetres, x to the right, z towards the one who plays
//   each picture: boxes.set('overdrive', { on: true, knobs: [0.42, 0.45], down: false }); boxes.update(dt);
//
// The boxes are our own: 50 x 90 x 30 mm, one knob over the other with its word beside it, the name on a slanted plate over the switch. Colours are the
// arcade's; none stands on the effect that a well known pedal of that colour makes.
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const BOX = Object.freeze({ wide: 50, long: 90, high: 30, gap: 7 }); // millimetres
export const KNOBS = Object.freeze([[-13.6, -31.2], [14.6, -5.4]]), SWITCH = Object.freeze([-2.6, 32.6]), LAMP = Object.freeze([17.2, 32.6]); // on the top: x, z from its middle
const INK = '#0b1118', PALE = '#ffffff';
// the box, and the ink its words are printed in
export const COLOURS = Object.freeze({ wah: ['#5fb822', INK], fuzz: ['#2fa9e2', INK], overdrive: ['#d81f10', PALE], distortion: ['#eef1f3', INK], chorus: ['#fbbd16', INK], tremolo: ['#1458b8', PALE], echo: ['#141a21', PALE], reverb: ['#fb6a1c', INK] });
const TURN = [-2.42, 2.42]; // a knob's way from 0 to 10, in turns of the hand (from half past seven to half past four)
const SHEET = 384, PER = SHEET / BOX.wide; // pixels of the print
const FACE = '"Race", "Inter Tight", "Arial Narrow", sans-serif';

// deep: how much of their colour is left to the light (a bright hall washes paint out)
export function createBoxes({ THREE, pedals, unit = 1, contact = false, deep = 0.5 }) {
  const group = new THREE.Group(), made = [], own = (x) => (made.push(x), x), n = pedals.length, order = new Map(pedals.map((p, k) => [p.key, k])); group.scale.setScalar(unit); group.name = 'pedals';
  const at = pedals.map((p) => ({ key: p.key, x: 0, z: 0, y: 0, size: 0, on: false, light: 0, knobs: [0, 0], shown: [0, 0], down: 0, press: 0 })), box = (key) => at[order.get(key)];

  // ---- shapes ----
  const lathe = (list, parts = 40) => new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), parts), creased = (g, angle = 0.62) => { const out = toCreasedNormals(g, angle); if (out !== g) g.dispose(); return out; };
  function body() { // a folded and welded box: round upright edges, a soft edge round the top, a little narrower above
    const w = BOX.wide / 2 - 1.7, l = BOX.long / 2 - 1.7, r = 4.6, s = new THREE.Shape(); s.moveTo(-w + r, -l); s.lineTo(w - r, -l); s.absarc(w - r, -l + r, r, -Math.PI / 2, 0); s.lineTo(w, l - r); s.absarc(w - r, l - r, r, 0, Math.PI / 2); s.lineTo(-w + r, l); s.absarc(-w + r, l - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -l + r); s.absarc(-w + r, -l + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: BOX.high - 3.4, bevelEnabled: true, bevelThickness: 1.7, bevelSize: 1.7, bevelSegments: 4, curveSegments: 7 }); g.rotateX(-Math.PI / 2); g.translate(0, 1.7, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = 1 - 0.022 * p.getY(k) / BOX.high; p.setX(k, p.getX(k) * t); p.setZ(k, p.getZ(k) * t); } return creased(g, 0.5);
  }
  const tint = (g, color) => { const c = new THREE.Color(color), a = new Float32Array(3 * g.attributes.position.count); for (let k = 0; k < a.length; k += 3) c.toArray(a, k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, plain = (g) => { const out = g.index ? g.toNonIndexed() : g; if (out !== g) g.dispose(); out.deleteAttribute('uv'); return out; }, join = (list) => { const all = list.map(plain), out = mergeGeometries(all, false); all.forEach((g) => g.dispose()); return out; };
  function knob() { // fluted, with a skirt and a white line that says where it stands
    const g = lathe([[0, 0], [7.9, 0], [7.9, 1.3], [7.2, 2.2], [6.7, 2.8], [6.4, 9.6], [5.7, 10.6], [0, 10.6]], 72), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), y = p.getY(k), r = Math.hypot(x, z); if (y > 2.6 && y < 10 && r > 5) { const f = 1 - 0.055 * Math.max(0, Math.cos(18 * Math.atan2(z, x))); p.setX(k, x * f); p.setZ(k, z * f); } }
    const line = new THREE.BoxGeometry(1.5, 0.5, 5.8).translate(0, 10.65, -3.3), side = new THREE.BoxGeometry(1.5, 7, 0.7).translate(0, 6.3, -6.4), out = join([tint(creased(g, 0.45), '#15191e'), tint(line, '#ffffff'), tint(side, '#ffffff')]); return out;
  }
  const nut = () => join([creased(lathe([[4, 0], [8.8, 0], [8.8, 0.9], [8, 1.2], [4, 1.2]])), creased(new THREE.CylinderGeometry(7.2, 7.4, 3, 6).translate(0, 2.6, 0)), creased(lathe([[4.4, 3.9], [5.6, 3.9], [5.6, 5.6], [5.2, 6], [4.4, 6]]))]), plunger = () => creased(lathe([[4.5, 3], [4.5, 10.2], [4.1, 11.3], [2.8, 12.1], [0, 12.4]]));
  const bezel = () => creased(lathe([[2.5, 0.2], [4.3, 0.2], [4.2, 1.1], [3.4, 2], [2.6, 1.9]], 28)), lens = () => new THREE.SphereGeometry(2.7, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.9, 0);

  // ---- finishes: paint, polished steel, black plastic ----
  const paint = own(new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, specularIntensity: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.16 })), bright = own(new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.12, metalness: 1 })), plastic = own(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, specularIntensity: 0.45 })), glass = own(new THREE.MeshBasicMaterial({ color: 0xffffff })), rubber = own(new THREE.MeshStandardMaterial({ color: 0x12161b, roughness: 0.62 }));
  const many = (shape, finish, count, colours = false) => { const m = new THREE.InstancedMesh(own(shape), finish, count); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (colours) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * count).fill(1), 3); group.add(m); made.push(m); return m; };
  const shell = body(), painted = many(shell, paint, n, true), knobs = many(knob(), plastic, 2 * n), nuts = many(nut(), bright, n), plungers = many(plunger(), bright, n), rings = many(bezel(), bright, n), lenses = many(lens(), glass, n, true);
  pedals.forEach((p, k) => { const [c] = COLOURS[p.key]; painted.setColorAt(k, new THREE.Color(c).multiplyScalar(deep)); });

  // ---- print: the words and the marks round the knobs, one sheet for all ----
  const across = 4, down = Math.ceil(n / across), high = Math.round(BOX.long * PER), sheet = document.createElement('canvas'); sheet.width = across * SHEET; sheet.height = down * high; const print = own(new THREE.CanvasTexture(sheet)); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = 8;
  function word(pen, text, x, z, size, most, align) { pen.textAlign = align; pen.textBaseline = 'alphabetic'; let s = size; pen.font = `italic 800 ${s}px ${FACE}`; const fit = Math.min(1, most / pen.measureText(text).width), thin = Math.max(0.82, fit); if (fit < thin) { s *= fit / thin; pen.font = `italic 800 ${s}px ${FACE}`; } pen.save(); pen.translate(x, z + 0.36 * s); pen.scale(thin, 1); if (pen.fillStyle === INK) { pen.lineWidth = 0.05 * s; pen.strokeStyle = INK; pen.lineJoin = 'round'; pen.strokeText(text, 0, 0); } pen.fillText(text, 0, 0); pen.restore(); } // (a long word is printed a little narrower rather than smaller: no word on a pedal is under 14 px on the screen. Dark letters on a light plate look thinner than light ones)
  function draw() {
    const pen = sheet.getContext('2d'); pen.clearRect(0, 0, sheet.width, sheet.height);
    pedals.forEach((p, k) => {
      const [, ink] = COLOURS[p.key], other = ink === INK ? PALE : INK; pen.save(); pen.translate((k % across + 0.5) * SHEET, (Math.floor(k / across) + 0.5) * high); pen.beginPath(); pen.rect(-SHEET / 2, -high / 2, SHEET, high); pen.clip(); pen.scale(PER, PER);
      const shade = (x, z, r, a, dz = 1.6) => { const g = pen.createRadialGradient(x, z + dz, r * 0.62, x, z + dz, r * 1.55); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.4, `rgba(0,0,0,${0.42 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); pen.fillStyle = g; pen.fillRect(x - 2 * r, z - 2 * r, 4 * r, 4.4 * r); };
      shade(...KNOBS[0], 8.2, 0.55, 2.2); shade(...KNOBS[1], 8.2, 0.55, 2.2);
      // eleven marks round each knob, the first and the last longer
      pen.strokeStyle = ink; pen.lineCap = 'butt'; for (const [x, z] of KNOBS) for (let i = 0; i <= 10; i++) { const a = TURN[0] + (TURN[1] - TURN[0]) * i / 10, end = i % 5 === 0, r = end ? 11.5 : 10.8; pen.lineWidth = end ? 1.05 : 0.6; pen.beginPath(); pen.moveTo(x + 9.2 * Math.sin(a), z - 9.2 * Math.cos(a)); pen.lineTo(x + r * Math.sin(a), z - r * Math.cos(a)); pen.stroke(); }
      pen.fillStyle = ink; word(pen, p.knobs[0].name, 11.2, KNOBS[0][1], 9.6, 23.5, 'center'); word(pen, p.knobs[1].name, -13.6, KNOBS[1][1], 9.6, 20.4, 'center');
      // the name on its plate, slanted as the interface's plates are
      const lean = 0.2126, z0 = 10.6, z1 = 22.4, plate = (x0, x1) => { pen.beginPath(); pen.moveTo(x0 + lean * (z1 - z0), z0); pen.lineTo(x1, z0); pen.lineTo(x1 - lean * (z1 - z0), z1); pen.lineTo(x0, z1); pen.closePath(); pen.fill(); }; plate(-23.4, 23.4); pen.fillStyle = other; word(pen, p.name, 0, (z0 + z1) / 2, 10.6, 41.5, 'center');
      shade(...SWITCH, 9, 0.6, 1.4); shade(...LAMP, 4.4, 0.6, 0.6); pen.restore();
    }); print.needsUpdate = true;
  }
  draw(); let gone = false; document.fonts?.load?.(`italic 800 40px "Race"`).then(() => { if (!gone) { draw(); api.changed = true; } }, () => {}); // (the interface's letters come from the network: once they are there it is printed again)
  const faces = own(mergeGeometries(pedals.map((p, k) => { const g = new THREE.PlaneGeometry(BOX.wide * 0.955, BOX.long * 0.965); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, u0 = k % across, v0 = Math.floor(k / across); for (let i = 0; i < 4; i++) uv.setXY(i, (u0 + 0.5 + (uv.getX(i) - 0.5) * 0.955) / across, 1 - (v0 + 0.5 - (uv.getY(i) - 0.5) * 0.965) / down); return g; }), false)), printed = new THREE.Mesh(faces, own(new THREE.MeshPhysicalMaterial({ map: print, transparent: true, depthWrite: false, roughness: 0.6, specularIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))), flat = faces.attributes.position; printed.frustumCulled = false; printed.renderOrder = 1; const corner = flat.array.slice(0, 12); group.add(printed);

  // ---- the lamps' light, and the shadow each box stands in (where the scene draws none) ----
  const dot = (size, stops) => { const c = document.createElement('canvas'); c.width = c.height = size; const pen = c.getContext('2d'), g = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([t, s]) => g.addColorStop(t, s)); pen.fillStyle = g; pen.fillRect(0, 0, size, size); const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const halo = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ map: dot(64, [[0, '#ffffff'], [0.10, '#fff3ea'], [0.2, '#ff5a3a'], [0.42, '#7a1408'], [1, '#000000']]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })), n, true); halo.renderOrder = 3;
  let under = null; if (contact) { const c = document.createElement('canvas'); c.width = 128; c.height = 192; const pen = c.getContext('2d'); pen.shadowColor = '#000'; pen.shadowBlur = 20; pen.shadowOffsetX = 1000; pen.fillRect(-1000 + 26, 26, 76, 140); const t = own(new THREE.CanvasTexture(c)); under = many(new THREE.PlaneGeometry(BOX.wide * 128 / 76, BOX.long * 192 / 140).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85, toneMapped: false })), n); under.renderOrder = -1; }

  // ---- patch leads: a plug in the side of each box, and the lead between; ends: where the first comes from and the last goes ----
  const plug = own(creased(join([new THREE.BoxGeometry(7.2, 9, 13), new THREE.CylinderGeometry(5.6, 5.6, 1.4, 6).rotateZ(Math.PI / 2).translate(-3.6, 0, 0)]), 0.5)), plugs = new THREE.InstancedMesh(plug, own(new THREE.MeshStandardMaterial({ color: 0x4a535b, roughness: 0.5, metalness: 0.6 })), 2 * n + 2); plugs.frustumCulled = false; group.add(plugs); made.push(plugs); const leads = new THREE.Mesh(new THREE.BufferGeometry(), rubber); leads.frustumCulled = false; group.add(leads);
  // the board they stand on, where the scene has no ground: two rails a row
  const slat = own(creased(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.5, -11); s.lineTo(0.5, -11); s.lineTo(0.5, 11); s.lineTo(-0.5, 11); s.closePath(); return s; })(), { depth: 7, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -7, 0), 0.3)), slats = new THREE.InstancedMesh(slat, own(new THREE.MeshStandardMaterial({ color: 0x1b2127, roughness: 0.7, metalness: 0.2 })), 4); slats.visible = false; slats.frustumCulled = false; group.add(slats); made.push(slats);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), white = new THREE.Color(), off = new THREE.Color('#33100c'), hot = new THREE.Color('#ff4a2c'), nothing = new Q.constructor();
  const put = (mesh, k, x, y, z, size = 1, turn = 0) => mesh.setMatrixAt(k, M.compose(P.set(x, y, z), turn ? Q.setFromAxisAngle(UP, turn) : nothing, S.setScalar(size))); let ends = null, cabled = false;
  const OUT = -29, IN = -8, TALL = 13; // where the plugs sit along the side, and how high
  function cable() {
    const row = at.filter((b) => b.size > 0.5), list = [], half = BOX.wide / 2 + 3.8; let k = 0; const tube = (points, steps) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), steps, 2.1, 7, false); g.deleteAttribute('uv'); list.push(g); };
    if (cabled) row.forEach((b, i) => {
      const next = row[i + 1], first = !i && ends?.from, last = !next && ends?.to; if (next || last) put(plugs, k++, b.x + half, TALL + b.y, b.z + OUT); if (i || first) put(plugs, k++, b.x - half, TALL + b.y, b.z + IN, 1, Math.PI);
      const from = [b.x + half, TALL + b.y, b.z + OUT + 6];
      if (next && Math.abs(next.z - b.z) < 20) { const to = [next.x - half, TALL + next.y, next.z + IN - 6], wide = to[0] - from[0]; tube(wide < 14 ? [from, [from[0] + 0.2 * wide, TALL + 3, from[2] + 4], [to[0] - 0.2 * wide, TALL + 3, to[2] - 4], to] : [from, [from[0] + 3, 6, from[2] + 7], [lerp(from[0], to[0], 0.35), 2.2, from[2] + 22], [lerp(from[0], to[0], 0.7), 2.2, to[2] - 26], [to[0] - 3, 6, to[2] - 8], to], 20); }
      else if (next) { const z = (b.z + next.z) / 2 + 0.5; tube([from, [from[0] + 2, 4, from[2] + 12], [from[0] + 2, 2.2, z - 14], [from[0] - 12, 2.2, z], [next.x - half + 12, 2.2, z], [next.x - half - 2, 2.2, z + 14], [next.x - half - 1, 7, next.z + IN - 16], [next.x - half, TALL, next.z + IN - 6]], 90); }
      if (first) tube([...ends.from, [b.x - half, 6, b.z + IN - 18], [b.x - half, TALL + b.y, b.z + IN - 6]], 60); if (last) tube([from, [from[0], 6, from[2] + 12], ...ends.to], 60);
    });
    plugs.count = k; plugs.instanceMatrix.needsUpdate = true; leads.geometry.dispose(); leads.geometry = list.length ? mergeGeometries(list, false) : new THREE.BufferGeometry(); leads.visible = list.length > 0; list.forEach((g) => g.dispose());
  }
  function pose() {
    at.forEach((b, k) => {
      const s = b.size, y = b.y, on = (mesh, i, dx, dy, dz, turn, own = 1) => put(mesh, i, b.x + dx * s, y + dy * s, b.z + dz * s, s * own, turn);
      put(painted, k, b.x, y, b.z, s); KNOBS.forEach(([x, z], i) => on(knobs, 2 * k + i, x, BOX.high, z, -(TURN[0] + (TURN[1] - TURN[0]) * b.shown[i])));
      on(nuts, k, SWITCH[0], BOX.high, SWITCH[1]); on(plungers, k, SWITCH[0], BOX.high - 2.6 * b.press, SWITCH[1]); on(rings, k, LAMP[0], BOX.high, LAMP[1]); on(lenses, k, LAMP[0], BOX.high, LAMP[1]); lenses.setColorAt(k, white.copy(off).lerp(hot, b.light)); on(halo, k, LAMP[0], BOX.high + 4.2, LAMP[1], 0, 25); halo.setColorAt(k, white.setScalar(b.light)); if (under) on(under, k, 1.5, 0.25, 3);
      for (let i = 0; i < 4; i++) { flat.setXYZ(4 * k + i, b.x + corner[3 * i] * s, y + (BOX.high + 0.04) * s, b.z + corner[3 * i + 2] * s); }
    }); flat.needsUpdate = true; for (const m of [painted, knobs, nuts, plungers, rings, lenses, halo, under]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor && (m === lenses || m === halo)) m.instanceColor.needsUpdate = true; }
  }
  const lerp = (a, b, t) => a + (b - a) * t; let goals = {}, moving = 0; const start = new Map();
  const api = { metals: [bright],
    group, changed: true, colours: COLOURS, box, get moving() { return moving > 0; },
    // where each stands ({ key: [x, z] }); one that is not named is put away. leads: false for none, or { from: [[x, y, z], ...], to: [...] } for the ends. cut: at once
    place(where, { leads: wanted = true, cut = false } = {}) { goals = where; ends = typeof wanted === 'object' ? wanted : null; cabled = !!wanted; for (const b of at) { const g = where[b.key]; if (g && b.size < 0.01) { b.x = g[0]; b.z = g[1]; } start.set(b.key, { x: b.x, z: b.z, size: b.size }); } moving = cut ? 1e-6 : 0.3; api.changed = true; },
    set(key, { on, knobs: k, down: pressed }) { const b = box(key); if (on !== undefined && on !== b.on) { b.on = on; api.changed = true; } if (k && (k[0] !== b.knobs[0] || k[1] !== b.knobs[1])) { b.knobs = [...k]; api.changed = true; } if (pressed !== undefined && +pressed !== b.down) { b.down = +pressed; api.changed = true; } },
    // a step on; true if the picture has changed. cut: everything at once where it goes
    update(dt, cut = false) {
      if (!api.changed && !moving) return false; let still = true;
      if (moving) { moving = Math.max(0, moving - (cut ? 1 : dt)); const t = 1 - moving / 0.3, e = 1 - (1 - t) ** 3; for (const b of at) { const g = goals[b.key], s = start.get(b.key); b.size = lerp(s.size, g ? 1 : 0, e); if (g) { b.x = lerp(s.x, g[0], e); b.z = lerp(s.z, g[1], e); } b.y = g && s.size < 0.5 ? 14 * (1 - e) : 0; } cable(); if (moving) still = false; }
      for (const b of at) for (const [name, goal, i] of [['light', +b.on], ['press', b.down], ['shown', b.knobs[0], 0], ['shown', b.knobs[1], 1]]) { const now = i === undefined ? b[name] : b[name][i], rate = name === 'light' ? 30 : 38; let next = cut ? goal : now + (goal - now) * (1 - Math.exp(-rate * dt)); if (Math.abs(goal - next) < 0.002) next = goal; else still = false; if (i === undefined) b[name] = next; else b[name][i] = next; }
      pose(); api.changed = !still; return true;
    },
    under(on) { if (under) under.visible = on; },
    rails(rows, wide) { slats.visible = rows > 0; slats.count = 2 * rows; for (let k = 0; k < 2 * rows; k++) slats.setMatrixAt(k, M.compose(P.set(0, 0, (Math.floor(k / 2) - (rows - 1) / 2) * (BOX.long + 9) + (k % 2 ? 24 : -24)), nothing, S.set(wide, 1, 1))); slats.instanceMatrix.needsUpdate = true; },
    // a place on a box in the scene's own world: x, z from the middle of its top, millimetres
    point(key, x, z, y = BOX.high) { const b = box(key); return group.localToWorld(P.set(b.x + x, b.y + y, b.z + z)).toArray(); },
    dispose() { gone = true; group.removeFromParent(); leads.geometry.dispose(); made.forEach((x) => x.dispose()); made.length = 0; },
  };
  return api;
}

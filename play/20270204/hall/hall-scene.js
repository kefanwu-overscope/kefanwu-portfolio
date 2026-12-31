// The hall of Project Arcade as a picture: takes the exported files (manifest.json), puts up what is near in full and the rest as light
// copies, mirrors it in the floor, picks how much of all that this device can draw, and leaves nothing behind when it goes.
//
//   const hall = await createHall({ renderer, camera, base: 'assets/play/20270204/hall/' });
//   await hall.first;                       // the first picture is complete (performance mark `hall-first`)
//   hall.frame(seconds);                    // once a frame, after the camera has moved; draws, and answers whether it did
//   hall.dispose();
//
// How the files look: tools/studio-play-20270119/hall/web/hall-web.md. The hall draws nothing into the page but the renderer's canvas.
import * as THREE from 'three';
import { TONE, installTone } from './hall-tone.js';
import { LAMPS, PANES } from './hall-lamps.js';
import { readManifest, guestShown, tooHeavy, lampsFor, piecesFor, zoneOrder, zonesInFull } from './hall-manifest.js';
import { createMaterials, showOf, showScreen, starOf, stripsOf, tubesOf, MOST_LAMPS } from './hall-materials.js';
import { createGlow } from './hall-glow.js';
import { createFiles, createQueue } from './hall-files.js';
import { createMirror, MIRROR_LAYER } from './hall-mirror.js';
import { panesGeometry } from './hall-panes.js';
import { createSky } from './hall-sky.js';
import { createModelLoader } from './hall-models.js';
import { createWatch, firstLevel, pixelRatio, limitsOf } from './hall-quality.js';

const DOOR = -3; // whoever stands this side of it (three.js z) is at the door
const UNSEEN = ['point-cloud-nine:print', 'growth-spurt:screen', 'full-throttle:print']; // from the door other machines stand before them (counted in pixels at seven sizes)
const SLIVER = 'point-cloud-nine:screen'; // a strip three pixels high over FULL THROTTLE: 30 kB a phone fetches right after
const FIRST = 7.5; // metres: what is farther away stands in the first picture as a light copy
// STRING THEORY and FRET NOT stand on the stage, whose dark deck mirrors them; places as in layout.json and the scene (x, z; along the width)
// Machines with a real surface on them, and the way their front runs (x, z). The files come after the first picture, and not to a phone.
const SURFACES = { 'fret-not': [0.2079, -0.9781], 'string-theory': [0, 1], 'bench-left': [0, 1] };
const FEET = { stage: [
  { at: [-7.4675, -9.05], along: [0, 1], tube: [0, 3.6, 7], side: [0.06, 0.12, 0.17] },
  { at: [-7.4695, -6.532], along: [0.2079, -0.9781], tube: [8, 0.1, 0.16], side: [0.2, 0.05, 0.05] },
] };
// Of the drawing's wide lamps the floor shows only the one that hangs in the room to be seen, over the pool table. The others light the drawing from places
// where nothing hangs: in the floor they lay as white fields over the mirrored machines and their names.
const inTheRoom = ([x, , z, , ay, , , by]) => x === -4 && z === -16.95 && !ay && !by;
const quiet = (error) => { if (error?.name !== 'AbortError') console.warn('Hall:', error); };

// level: 0 to 3 to hold one, null to measure; mirror: false holds the floor's stand-in; models: false leaves the light copies of the
// projects' models standing; still: draw only when something has changed (true for the site, false for measuring).
export async function createHall({ renderer, camera, base, manifest: given = null, level: fixed = null, mirror: mirrored = true, models: wantModels = true, phone = matchMedia('(pointer: coarse)').matches, still = true, onLevel = () => {} }) {
  const ended = new AbortController(), { signal } = ended, removeTone = installTone(), scene = new THREE.Scene();
  const held = { tone: renderer.toneMapping, exposure: renderer.toneMappingExposure, space: renderer.outputColorSpace, reset: renderer.info.autoReset, ratio: renderer.getPixelRatio(), shadow: renderer.shadowMap.enabled };
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = TONE.exposure; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.info.autoReset = false; renderer.shadowMap.enabled = false;

  let source = given; if (!source) { const answer = await fetch(`${base}manifest.json`, { signal }); if (!answer.ok) throw new Error(`Hall manifest: ${answer.status}`); source = await answer.json(); }
  const data = readManifest(source, base, { phone }), kit = createMaterials(data), { shared } = kit, queue = createQueue({ signal, atOnce: phone ? 4 : 6 }), files = createFiles({ signal, renderer }), mirror = createMirror(kit), sky = createSky(kit, 'sky', { softSize: phone ? 128 : 256 }), behind = createSky(kit, 'behind');
  const loader = createModelLoader({ signal, room: shared, onBytes: (name) => files.stats.files.push(name) }), farSkin = kit.far(), belowSkin = kit.twin(farSkin), pictures = new Map(), zones = new Map(data.zones.map((zone) => [zone.id, { zone, near: null, far: null, light: null, state: 'none', farState: 'none', share: 0, copies: new Map(), pieces: new Set(), waits: new Set() }])); // copies: light copies of single models; pieces, waits: models of the zone in full, asked for and not here yet
  let level = fixed ?? (phone ? 1 : 2), dirty = 3, full = new Set(), size = [0, 0], closed = false, skyWanted = 0, firstDone = false, slept = false, order = [], animated = null, mirroredNow = ''; const away = new Map();
  const limits = () => limitsOf(level, phone);
  const watch = createWatch({ level, top: phone ? 2 : 3 }), touch = () => { dirty = Math.max(dirty, 2); };

  // the lamp that goes with the visitor lights only the projects' models: the hall's own surfaces carry their light in them
  const lamp = new THREE.PointLight(0xfff6ea, 0.9, 6, 1.6); scene.add(lamp); const forward = new THREE.Vector3(), view = new THREE.Matrix4(), frustum = new THREE.Frustum(), box3 = new THREE.Box3();
  const room = new THREE.BoxGeometry(17, 4.5, 22.1), backdrop = new THREE.Mesh(panesGeometry(PANES.filter(inTheRoom), { box: room, shift: [0, 2.25, -11.05] }), kit.backdrop()); room.dispose(); backdrop.position.set(0, 2.25, -11.05); backdrop.layers.set(MIRROR_LAYER); backdrop.renderOrder = 9; backdrop.updateMatrixWorld(); scene.add(backdrop);

  // ---------------------------------------------------------------- what comes in
  const rank = (id) => { const at = order.findIndex((o) => o.zone.id === id); return at < 0 ? 99 : at; };
  // small: half as large, enough for a light copy and for a phone. Without one in the manifest it is the large one.
  function picture(name, id, small = false) {
    const about = data.pictures[name]; if (!about?.url) return null; const url = small && about.small || about.url;
    if (!pictures.has(url)) pictures.set(url, queue.add(() => rank(id) + 0.2, () => files.texture(url)).then((texture) => { if (closed) { texture.dispose(); return null; } return { texture, about }; }).catch((e) => { quiet(e); pictures.delete(url); return null; }));
    return pictures.get(url);
  }
  // A screen keeps its name: hall.screen(name, texture) gives it another picture, also when its zone comes in later; null takes it back.
  const swapped = new Map();
  function named(material, name) { const { picture } = material.uniforms; material.userData.name = name; material.userData.first = picture.value; if (swapped.has(name)) picture.value = swapped.get(name); return material; }
  function screen(name, texture) {
    if (texture) swapped.set(name, texture); else swapped.delete(name);
    for (const state of zones.values()) for (const group of [state.near, state.far]) for (const skin of group?.userData.skins.values() || []) if (skin.userData.name === name && skin.userData.first) skin.uniforms.picture.value = texture || skin.userData.first;
    for (const [show, skin] of mirroredIn) show.showPicture.value = skin.uniforms.picture.value;
    touch();
  }
  // Is any of this print to be seen from where the visitor stands: turned to him, and in the picture?
  function inSight(geometry, matrix) {
    camera.updateMatrixWorld(); const eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), cone = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), { index, attributes: { position } } = geometry, face = new THREE.Triangle(), box = new THREE.Box3();
    for (let i = 0; i < index.count; i += 3) { face.setFromAttributeAndIndices(position, index.getX(i), index.getX(i + 1), index.getX(i + 2)); for (const corner of [face.a, face.b, face.c]) corner.applyMatrix4(matrix); if (face.isFrontFacing(eye.clone().sub(face.a).negate()) && cone.intersectsBox(box.setFromPoints([face.a, face.b, face.c]))) return true; }
    return false;
  }
  const shows = new Map(), showFor = (item) => { if (!shows.has(item)) shows.set(item, showOf()); return shows.get(item); }, mirroredIn = new Map(); // each machine's screen, for its own lacquer, and the surface that shows it
  const later = []; let dark = null;
  let line = Promise.resolve(); const breath = () => (line = line.then(() => new Promise((yes) => setTimeout(yes, 12)))); // a frame between two pieces of work, once the hall is there
  // Meshes of one file with their surfaces. `light` is the zone's, or null.
  // below: also make what the floor mirrors. Those are drawings of their own with surfaces of their own, because three.js looks a surface's
  // shader up anew each time it is used now for the screen, now for a picture: with 60 of them that took longer than drawing.
  // into: a group that already holds other parts of the zone; they share its surfaces.
  const shell = (id) => { const group = new THREE.Group(); group.name = id; group.matrixAutoUpdate = false; group.userData = { skins: new Map() }; return group; };
  async function build(entry, id, light, below, group = shell(id)) {
    const parts = await queue.add(() => rank(id), () => files.meshes(entry)), { skins } = group.userData, skin = (key, make) => { if (!skins.has(key)) skins.set(key, make()); return skins.get(key); };
    const dress = async ({ name, geometry, matrix, material }, to = group) => {
      const [item, kind = ''] = name.split(':'); let surface = null;
      if (!firstDone && to === group && (kind === 'screen' || kind === 'print') && (camera.position.z > DOOR && (UNSEEN.includes(name) || phone && name === SLIVER) || !inSight(geometry, matrix))) { later.push(async (ready) => { // the first picture does not wait for what nobody sees in it
        const aside = shell(id); if (group.userData.gone) geometry.dispose(); else await dress({ name, geometry, matrix, material }, aside); ready.push([aside, group]);
      }); return; }
      if (geometry.attributes.seen && kind !== 'print') surface = farSkin; // a light copy, also `<item>:model`
      if (kind === 'screen' || !surface && kind === 'print') { const got = await picture(material, id, light === null || phone); surface = got && !group.userData.gone ? skin(`${kind} ${material}`, () => (kind === 'screen' ? named(kit.screen(got.texture, got.about), material) : geometry.attributes.seen ? kit.far(got.texture) : kit.print(light, got.texture, got.about))) : null; if (!surface) { geometry.dispose(); return; } }
      surface ||= kind === 'glass' ? skin('glass', () => kit.glass()) : kind === 'beam' ? skin('beam', () => kit.beam()) : kind === 'film' || kind === 'cloth' ? skin(`${kind} ${item}`, () => kit[kind](light, lampsFor(LAMPS, data.items[item]?.center), data.items[item]?.sign)) : kind === 'floor' ? skin('floor', () => kit.floor(light)) : id === 'room' || id.startsWith('sign') ? skin('paint', () => kit.paint(light, [], { ceiling: id === 'room' })) : skin(`${entry.item ? 'model' : 'paint'} ${item}`, () => kit.paint(light, lampsFor(LAMPS, data.items[item]?.center), { live: !!entry.item, sign: !entry.item && data.items[item]?.sign, show: entry.item ? null : showFor(item), feet: FEET[item], touch: !phone && data.touch && !entry.item && SURFACES[item] }));
      if (kind === 'screen' && (light !== null || !showFor(item).showHow.value.w) && showScreen(showFor(item), geometry, matrix, surface)) mirroredIn.set(showFor(item), surface);
      const put = (skinned, what, layer, renderOrder, shape = geometry) => { const mesh = new THREE.Mesh(shape, skinned); mesh.name = name; mesh.userData = { item, kind: what, below: layer === MIRROR_LAYER, alone: !!entry.item }; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.matrix.copy(matrix); mesh.matrixWorld.copy(matrix); mesh.layers.set(layer); mesh.renderOrder = renderOrder; to.add(mesh); if (layer === MIRROR_LAYER) mesh.onBeforeRender = (a, b, c, d, own) => { const { share } = zones.get(id); shared.mirrorShare.value = share; if (own.userData.share !== share) { own.userData.share = share; own.uniformsNeedUpdate = true; } }; return mesh; };
      const own = put(surface, kind, 0, kind === 'floor' ? 8 : id === 'room' ? 6 : kind === 'film' ? 11 : kind === 'glass' ? 12 : kind === 'beam' ? 14 : 0);
      if (below && !['floor', 'glass', 'beam', 'film'].includes(kind)) put(surface === farSkin ? belowSkin : skin(`below ${kind} ${kind === 'screen' || kind === 'print' ? material : ''}`, () => { const other = kit.twin(surface); other.userData.name = surface.userData.name; return other; }), kind, MIRROR_LAYER, 0);
      if (kind !== 'paint') return; const big = id.startsWith('sign');
      if (big) { const glow = createGlow(renderer, { palette: shared.palette.value }, geometry, matrix); if (glow) { glow.userData = { ...glow.userData, item, kind: 'halo' }; glow.matrixAutoUpdate = glow.matrixWorldAutoUpdate = false; glow.renderOrder = 19; group.add(glow); } return; }
      if (firstDone) await breath(); const tubes = tubesOf(geometry, data.palette, 0.4 / matrix.getMaxScaleOnAxis()); if (tubes) put(skin('halo', () => (id === 'room' ? kit.halo(0.085, 0.06) : kit.halo())), 'halo', 0, 20, tubes); if (tubes && item === 'room-walls') stripsOf(tubes, matrix, shared.stripAt.value);
      const star = starOf(geometry, data.palette); if (star) put(skin('star', () => kit.star()), 'halo', 0, 10, star); // before the film: the amber strips hang over the arc
      if (tubes && id === 'room') put(skin('below tubes', () => kit.paint(null)), 'paint', MIRROR_LAYER, 0, tubes.clone()); // the lines of light under the ceiling show in the floor; the rest of the room is the backdrop
      if (tubes && id === 'room') { const rest = new THREE.BufferGeometry(); for (const [own, attribute] of Object.entries(geometry.attributes)) rest.setAttribute(own, attribute); rest.setIndex(tubes.userData.rest()); rest.boundingSphere = geometry.boundingSphere; dark = { mesh: own, whole: geometry, rest }; } // and the backdrop's cube is taken without them, or every line of light lay in the floor twice
    };
    await Promise.all(parts.map((part) => dress(part)));
    if (closed || group.userData.gone) { drop(group); throw new DOMException('Nobody waits for it any more.', 'AbortError'); } return group;
  }
  function drop(group) { if (!group) return; group.userData.gone = true; group.removeFromParent(); for (const mesh of group.children) { mesh.geometry.dispose(); mesh.userData.free?.(); } for (const skin of group.userData.skins?.values() || []) kit.drop(skin); }

  // `shown(item)`: which of the zone's models are wanted now; the others come with the next call. Without it: all.
  const all = () => true, spare = (state) => { if (!state.far) { state.far = shell(state.zone.id); scene.add(state.far); } return state.far; };
  function copies(state, pieces) { // light copies of single models
    return pieces.filter((piece) => piece.side === 'far').map((piece) => {
      if (!state.copies.has(piece.item)) state.copies.set(piece.item, { here: false, load: build(piece, state.zone.id, null, true, spare(state)).then(() => { state.copies.get(piece.item).here = true; fresh(); }).catch((e) => { state.copies.get(piece.item).here = true; quiet(e); }) });
      return state.copies.get(piece.item).load;
    });
  }
  function fetchFar(state, shown = all) {
    const { zone } = state; if (!zone.far) return null;
    if (state.farState === 'none') { state.farState = 'coming'; state.farLoad = build(zone.far, zone.id, null, zone.id !== 'room', spare(state)).then(() => { state.farState = 'here'; fresh(); }).catch((e) => { state.farState = 'failed'; quiet(e); }); }
    return Promise.all([state.farLoad, ...copies(state, piecesFor(zone, false, shown))]);
  }
  // A model in full is mirrored in the floor itself until its light copy is here.
  function fetchNear(state, shown = all) {
    const { zone } = state, { light, id } = zone; if (!zone.near) return state.load;
    const missing = () => piecesFor(zone, true, shown).filter((piece) => piece.side === 'near' && !state.pieces.has(piece.item)), own = (pieces) => Promise.all(pieces.map((piece) => { state.pieces.add(piece.item); state.waits.add(piece.item); return build(piece, id, state.light, true, state.near).then(() => state.waits.delete(piece.item)).catch(quiet); }));
    if (state.state === 'none') {
      state.state = 'coming'; state.load = (async () => {
        const url = light && (limits().light === 'small' && light.small || light.url), plain = (from) => (from ? queue.add(() => rank(id) + 0.1, () => files.texture(from, { colour: false, mips: false })) : null), [map, gainMap] = await Promise.all([plain(url), plain(light?.gain)]);
        if (id === 'room' && data.sheen) { const seen = await plain(hasTwo && unused('sign') && data.sheen.upright || data.sheen.url); if (closed) seen?.dispose(); else { shared.sheen.value = seen; } }
        if (closed) { map?.dispose(); gainMap?.dispose(); return; } state.light = light && { ...light, texture: map, gainMap }; state.near = shell(id);
        await Promise.all([build(zone.near, id, state.light, !zone.far && id !== 'room', state.near), own(missing())]); upload(state.near); state.near.visible = false; await programs(state.near); if (closed || state.near?.userData.gone) return; scene.add(state.near); state.state = 'here'; fresh();
      })().catch((e) => { state.state = e?.name === 'AbortError' ? 'none' : 'failed'; quiet(e); });
    } else if (state.state === 'here' && missing().length) { const { near } = state; void own(missing()).then(() => { if (closed || near.userData.gone) return; upload(near); fresh(); }); }
    return state.load;
  }
  // Pictures and shaders go to the graphics card before the thing is shown, so that no frame waits for them.
  // Waits until the card has made the programs. three.js' compileAsync() trips over a surface that is given back in the meantime.
  // Somebody who leaves does not cut it short: what is still being prepared is given back when it is ready, else Chrome complains about programs that are gone.
  // Twice, because a surface needs one program for the screen and another for the pictures of the floor and the cube.
  let aside = null;
  const making = new Set(); // what still waits for programs
  // A thing that is drawn by itself (`alone`) has no lamps around it, and is drawn into pictures only.
  function programs(root, how) { const work = compiled(root, how); making.add(work); const done = () => { making.delete(work); }; work.then(done, done); return work; }
  async function compiled(root, { alone = false, onScreen = false } = {}) {
    if (!onScreen && !alone) await compiled(root, { onScreen: true }); if (closed && !root.parent && !alone) return; aside ||= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const waiting = new Set(), write = (part) => { if (!onScreen) renderer.setRenderTarget(aside); for (const material of renderer.compile(part, camera, alone ? null : scene)) waiting.add(material); renderer.setRenderTarget(null); };
    // three.js writes a shader's text at once for all it is given; a published model has a dozen, a fifth of a second for a slow phone. So: surface by surface, some milliseconds a frame.
    if (alone) write(root); else {
      const kinds = new Map(); root.traverse((o) => { if (o.material && !Array.isArray(o.material)) kinds.set(o.material, [...(kinds.get(o.material) || []), o]); else if (o.material) kinds.set(o, [o]); }); let begun = performance.now();
      for (const list of kinds.values()) { if (performance.now() - begun > 5) { await new Promise((yes) => setTimeout(yes, 0)); if (closed) break; begun = performance.now(); } const stay = list.filter((o) => o.parent); if (stay.length) write({ traverse: (run) => stay.forEach((o) => run(o)), traverseVisible() {} }); }
    }
    // getUniforms() is three.js' first use of a program: done here, a few at a time, it does not fall into a frame, and the sources of the shaders are given back.
    // Clear things seen from both sides have two programs, one for each side.
    while (waiting.size) { let some = 8; for (const material of waiting) { const made = [...renderer.properties.get(material).programs?.values() || []]; if (made.some((program) => !program.isReady())) continue; for (const program of made) program.getUniforms(); waiting.delete(material); if (!--some) break; } if (waiting.size) await new Promise((yes) => setTimeout(yes, some ? 10 : 0)); }
  }
  function upload(group) {
    if (closed) return; // left in the meantime: what went to the card now would stay there
    for (const mesh of group.children) for (const { value } of Object.values(mesh.material.uniforms)) if (value?.isTexture && value.image && !mesh.userData.free && !value.isCubeTexture && !value.isRenderTargetTexture) renderer.initTexture(value);
  }
  function dim(state) { state.light?.texture?.dispose(); state.light?.gainMap?.dispose(); }
  function letGo(state) { drop(state.near); dim(state); state.near = state.light = null; state.state = 'none'; state.load = null; state.pieces.clear(); state.waits.clear(); }

  // ---------------------------------------------------------------- the projects' own models, after the first picture
  const guests = new Map(); // item -> { models: [made], shown, whole }
  let roomy = false; // the picture is far from full: published models from farther away too
  const reachOf = () => limits().guests + (roomy ? 6 : 0);
  function guestsNow() { // who is near enough for the published model, fetched when first wanted; true if anything changes
    let changed = false; if (!wantModels) return false; roomy = !phone && level > 1 && weigh() < (roomy ? 0.8 : 0.5); const at = camera.position.toArray();
    for (const item of Object.values(data.items)) {
      if (!item.models.length || tooHeavy(item, limits())) continue; let guest = guests.get(item.id); const state = zones.get(item.zone), copied = state.far?.children.some((mesh) => mesh.userData.item === item.id && mesh.userData.kind === 'model'), wanted = full.has(item.zone) && guestShown(item, at, { reach: state.farState === 'coming' || state.copies.get(item.id)?.here === false ? 0 : copied ? reachOf() : 20, held: !!guest?.shown }); // no light copy of it: the model itself stands there from afar
      if (wanted && !guest) {
        guest = { made: [], whole: false, shown: false, wanted }; guests.set(item.id, guest);
        void Promise.all(item.models.map((model) => queue.add(() => rank(item.zone) + 0.5, () => loader.load(model)).then(async (made) => { if (closed) { made.free(); return; } guest.made.push(made); made.root.name = `${item.id}:published`; made.waits = true; await softly; if (!closed) { scene.environment ||= sky.soft(renderer); await programs(made.root); } made.waits = false; if (closed) made.free(); }))).then(() => { if (closed) return; guest.whole = true; for (const { root } of guest.made) scene.add(root); arrange(); }).catch(quiet);
      }
      if (guest && guest.wanted !== wanted) { guest.wanted = wanted; changed = true; }
    }
    return changed;
  }

  // ---------------------------------------------------------------- what is shown
  const upright = new Set(); // of those that gave way: only the machine round it did, the project's own model stands there in full
  const light = new Map(), plain = new Map(); // exhibits that gave way to their light copies, and when; and those of which only the published model did
  // What comes into the floor's reach, or leaves it, does so within SOFTLY seconds and not from one frame to the next.
  const SOFTLY = 0.4, inReach = (id) => (away.get(id) || 0) <= limits().below, there = (state) => state.state === 'here' || state.farState === 'here';
  function soften(seconds) {
    let gone = false; for (const [id, state] of zones) { const to = inReach(id) && there(state) ? 1 : 0; if (state.share === to) continue; state.share = to > state.share ? Math.min(1, state.share + seconds / SOFTLY) : Math.max(0, state.share - seconds / SOFTLY); if (!state.share) gone = true; touch(); } if (gone) place();
  }
  function place() {
    if (!firstDone) for (const [id, state] of zones) state.share = inReach(id) && there(state) ? 1 : 0; // the first picture stands at once
    for (const [id, state] of zones) {
      const { below, least } = limits(), stands = inReach(id) || state.share > 0, low = (mesh, model = mesh.userData.kind === 'model') => stands && !(least && model && mesh.geometry.boundingSphere?.radius * mesh.matrixWorld.getMaxScaleOnAxis() < least), near = !unused(id) && state.state === 'here' && (full.has(id) || state.farState !== 'here'), own = new Set();
      for (const itemId of state.zone.items) { const guest = guests.get(itemId); if (!guest?.whole) continue; guest.shown = near && guest.wanted && !light.has(itemId) && !plain.has(itemId); if (guest.shown) own.add(itemId); for (const { root } of guest.made) root.visible = guest.shown; }
      const drawn = new Set(); if (state.near) { state.near.visible = near; for (const mesh of state.near.children) if (mesh.userData.below) mesh.visible = low(mesh, !!state.zone.far) && !state.copies.get(mesh.userData.item)?.here; else if (light.has(mesh.userData.item)) { mesh.visible = mesh.userData.alone && upright.has(mesh.userData.item); if (mesh.visible) drawn.add(mesh.userData.item); } else if (mesh.userData.kind === 'model') { drawn.add(mesh.userData.item); mesh.visible = !own.has(mesh.userData.item); } else mesh.visible = true; } // `<item>:model` in a near file: the model in paints of the hall
      if (state.far) { state.far.visible = !unused(id); for (const mesh of state.far.children) { const { item, kind, below: under } = mesh.userData; if (under) mesh.visible = low(mesh); else mesh.visible = kind === 'model' && (state.waits.has(item) || data.items[item]?.models.length && !(near && drawn.has(item))) ? !own.has(item) : !near || light.has(item) && !(kind === 'model' && drawn.has(item)); } }
    }
  }
  const passes = ({ material: m }) => (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass ? 2 : 1), trianglesOf = ({ geometry: g, isInstancedMesh, count }) => Math.min(g.drawRange.count, (g.index || g.attributes.position).count - g.drawRange.start) / 3 * (isInstancedMesh ? count : 1);
  function weigh() { // the picture as it is placed now, the floor's too, against the limits of triangles and drawings: 1 is full
    let sum = 0, drawings = 0; const twice = !!mirror.target; scene.traverseVisible((o) => {
      if (!o.isMesh || !o.geometry?.attributes.position) return; const low = o.layers.mask === 1 << MIRROR_LAYER; if (low && !twice) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.boundingSphere || o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (low) ball.center.y *= -1; if (!o.frustumCulled || frustum.intersectsSphere(ball)) { const times = passes(o); sum += trianglesOf(o) * times; drawings += times; }
    }); const { most, drawn } = limits(); return Math.max(sum / most, drawings / drawn);
  }
  // How much of the picture an exhibit is: its size from here, less towards the edge.
  const weight = (id) => { const { center, radius } = data.items[id]; if (!center) return 0; const size = radius / Math.max(0.5, spot.fromArray(center).distanceTo(camera.position)); return size * (1 - 0.7 * Math.min(1, Math.abs(spot.project(camera).x))); };
  // Never more than the limit: the exhibits that matter least in the picture give way to their light copies first. The one that matters most gives
  // up its published model before its own form; when that made room, the others come back, the greater ones first, at
  // least in the hall's own paints. What gave way stays so
  // for two seconds at least, so that nothing goes to and fro. Where the room is enough for the project's own model alone, that one stays in full in its light machine: from the door the
  // motorcycle was a heap of flat pieces. True if anything changes.
  function fit() {
    const now = performance.now(), told = () => [...light.keys(), ...plain.keys()].sort().join(), before = told(); for (const list of [light, plain]) for (const [id, since] of list) if (now - since > 2000) list.delete(id); const bared = [...upright].sort().join(); for (const id of upright) if (!light.has(id)) upright.delete(id); place(); let sum = weigh(); if (sum <= 1) return before !== told() || bared !== [...upright].sort().join();
    const able = [...full].flatMap((id) => { const state = zones.get(id); return state.state === 'here' && state.farState === 'here' ? state.zone.items.filter((item) => itemInView(data.items[item]) && (!state.near.children.some((mesh) => mesh.userData.item === item && mesh.userData.kind === 'model') && !guests.get(item)?.shown || state.copies.get(item)?.here !== false)) : []; });
    const gives = (list, id) => { if (sum <= 1 || light.has(id) || list.has(id)) return false; list.set(id, now); place(); const next = weigh(); if (next < sum) { sum = next; return true; } list.delete(id); place(); return false; };
    const sorted = able.map((id) => ({ id, w: weight(id) })).sort((a, b) => a.w - b.w).map(({ id }) => id), first = sorted.pop(), gone = sorted.filter((id) => gives(light, id)).reverse(); for (const id of [...upright]) if (sum > 1) { upright.delete(id); place(); sum = weigh(); }
    if (first && sum > 1) { if (guests.get(first)?.shown) gives(plain, first); gives(light, first); }
    if (sum <= 1) for (const id of gone) { light.delete(id); place(); let next = weigh(); if (next > 1 && guests.get(id)?.shown) { plain.set(id, now); place(); next = weigh(); if (next > 1) plain.delete(id); } if (next <= 1) sum = next; else { light.set(id, now); if (!zones.get(data.items[id].zone).near.children.some((mesh) => mesh.userData.alone && mesh.userData.item === id)) continue; upright.add(id); place(); next = weigh(); if (next <= 1) sum = next; else upright.delete(id); } } place();
    return before !== told() || bared !== [...upright].sort().join();
  }
  function arrange() { fit(); touch(); }
  const tooMuch = () => { frustum.setFromProjectionMatrix(view); return weigh() > 1; }; // for a frame that moves: `view` is this frame's
  const fresh = () => { skyWanted = 1; arrange(); }; // something new stands there: the mirrors must know it
  const ball = new THREE.Sphere(), spot = new THREE.Vector3();
  const itemInView = (item) => !item?.center || frustum.intersectsSphere(ball.set(spot.fromArray(item.center), item.radius));
  const central = (id) => { const { center } = data.items[id] || {}; return !!center && Math.abs(spot.fromArray(center).project(camera).x) < 0.85 && spot.z < 1; }; // not only at the picture's edge
  function inView(zone) {
    const items = zone.items.map((id) => data.items[id]).filter((item) => item?.center); if (items.length) return items.some(itemInView);
    if (!zone.box) return true; box3.min.set(zone.box[0], 0, -zone.box[3]); box3.max.set(zone.box[2], 3.6, -zone.box[1]); return frustum.intersectsBox(box3);
  }
  // The big sign has a wide form and one of two lines for an upright window; only the one that fits is fetched and shown.
  const hasTwo = ['sign', 'sign-phone'].every((id) => zones.has(id)), unused = (id) => hasTwo && id === (camera.aspect < 1 ? 'sign' : 'sign-phone');
  function plan() {
    camera.updateMatrixWorld(); camera.getWorldDirection(forward); frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const seen = new Set(data.zones.filter(inView).map((zone) => zone.id));
    order = zoneOrder(data.zones.filter((zone) => !unused(zone.id)), camera.position.toArray(), forward.toArray()); const stands = order.filter((o) => o.distance <= limits().below).map((o) => o.zone.id).sort().join(), next = zonesInFull(order, { near: limits().near, held: full, seen }), changed = stands !== mirroredNow || next.size !== full.size || [...next].some((id) => !full.has(id)); full = next; mirroredNow = stands; for (const { zone, distance } of order) away.set(zone.id, distance);
    if (firstDone) for (const { zone } of order) { const state = zones.get(zone.id); if (zone.far) void fetchFar(state); if (full.has(zone.id) || !zone.far) void fetchNear(state); }
    const other = firstDone && guestsNow();
    if (phone) for (const [id, state] of zones) if (state.state === 'here' && state.farState === 'here' && !full.has(id)) letGo(state);
    if (changed || other) arrange(); else if (firstDone && fit()) touch(); return seen;
  }

  // ---------------------------------------------------------------- how much is drawn
  function apply() {
    const L = limits(), [w, h] = size; if (!w) return; const on = mirrored && L.mirror > 0;
    renderer.setPixelRatio(pixelRatio(level, w, h, globalThis.devicePixelRatio || 1)); renderer.setSize(w, h, false); const pixels = renderer.getDrawingBufferSize(new THREE.Vector2()); mirror.resize(pixels.x, pixels.y, on ? L.mirror : 0);
    kit.change(surfaces(L)); touch(); onLevel(level);
  }
  const surfaces = (L) => ({ coat: L.coat, mirror: mirrored && L.mirror > 0, taps: L.taps, glints: L.glints });
  // The next level while the frames go on at the old one: its programs are built on copies of the surfaces, off the frames; then the change itself waits for nothing.
  let coming = null;
  function expect(next) {
    if (coming) return; const copies = kit.ahead(surfaces(limitsOf(next, phone))), aside = new THREE.Group(), mine = coming = { level: next, ready: false, drop() { for (const copy of copies.values()) copy.dispose(); } };
    scene.traverse((o) => { const copy = copies.get(o.material); if (copy) { const one = o.clone(false); one.material = copy; aside.add(one); } }); void programs(aside).catch(quiet).then(() => { mine.ready = true; });
  }
  // After a change of level the surfaces need new programs; those for the cube come aside from the frames, and it waits for them.
  let preparing = 0, softly = null;
  function setLevel(next) { if (next === level) return; level = next; const done = coming; coming = null; preparing++; void Promise.resolve().then(() => programs(scene)).catch(quiet).then(() => { preparing--; done?.drop(); }); skyWanted = Math.max(skyWanted, 1); apply(); if (firstDone) { plan(); arrange(); } watch.pause(); }
  function resize(w, h) { size = [w, h]; apply(); }
  // whole: all six sides now (the first picture); otherwise frame() takes one side a frame.
  // Taken where the visitor stands, near the door a few steps ahead; again when somebody has walked on, else the floor at the back mirrors the machines at the door.
  const skyFrom = new THREE.Vector3(0.1, 1.75, -4.4), standing = (out) => { const { x, z } = camera.position, door = z > -4.4; return out.set(door ? Math.max(-1, Math.min(1, x)) : Math.max(-7.5, Math.min(7.5, x)), 1.75, Math.max(-21, Math.min(-4.4, z))); };
  function takeSky(whole = true) {
    skyWanted = 0; sky.begin({ size: limits().sky, point: standing(skyFrom) }); behind.begin({ size: limits().walls, point: skyFrom }); if (whole) while (sky.busy || behind.busy) skySide();
  }
  // Without the halos and with the light copies in place of published models: they are plenty for a cube, and need no programs of their own.
  // The lamp only goes dark: with another number of lamps every surface would be prepared anew.
  function skySide() {
    const turned = [], turn = (o, visible) => { if (o.visible !== visible) { o.visible = visible; turned.push(o); } }, power = lamp.intensity; lamp.intensity = 0;
    for (const [id, guest] of guests) if (guest.shown) { for (const { root } of guest.made) turn(root, false); for (const mesh of zones.get(data.items[id].zone).far?.children || []) if (mesh.userData.item === id && mesh.userData.kind === 'model' && !mesh.userData.below) turn(mesh, true); }
    scene.traverse((o) => { if (o.userData.kind === 'halo') turn(o, false); });
    const room = !sky.busy; if (room) for (const [id, state] of zones) if (id !== 'room' && (away.get(id) || 0) <= limits().below) for (const group of [state.near, state.far]) if (group) turn(group, false); // what stands in the floor's picture by itself
    if (!room) for (const id of ['sign', 'sign-phone']) for (const group of [zones.get(id)?.near, zones.get(id)?.far]) if (group) turn(group, false); // it hangs right over the cube's place and would fill what the whole ceiling and the high walls mirror
    if (room && dark) dark.mesh.geometry = dark.rest;
    shared.mirrorOn.value = 0; const done = (room ? behind : sky).step(renderer, scene, firstDone); shared.mirrorOn.value = 1; if (room && dark) dark.mesh.geometry = dark.whole; for (const o of turned) o.visible = !o.visible; lamp.intensity = power; if (room) { if (done) touch(); } else if (done) { if (guests.size) scene.environment = sky.soft(renderer) || scene.environment; touch(); }
  }
  function draw() { renderer.info.reset(); if (mirror.target) mirror.draw(renderer, scene, camera); shared.mirrorShare.value = 1; renderer.render(scene, camera); }
  // The first view drawn a few times with the card's work waited for: what a frame really costs here.
  function measure(times = 5) {
    const gl = renderer.getContext(), dot = new Uint8Array(4), took = []; for (let i = 0; i < times; i++) { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); took.push(performance.now() - t); } return took.sort((a, b) => a - b)[times >> 1];
  }

  const lastView = new THREE.Matrix4(); let sinceSky = 0, planned = 0, lively = 0, awake = 0; // lively: seconds for which the screens go on after the last movement; then the hall is not drawn any more
  function live(seconds, stirs) { if (stirs) awake = lively; if (awake <= 0) return; awake = Math.max(0, awake - seconds); const { value } = shared.wave; value.x = (value.x + seconds / 5.5) % 1; value.y = Math.min(1, awake, value.y + seconds); touch(); }
  function frame(seconds = 0) {
    if (closed || slept) return false;
    camera.updateMatrixWorld(); view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const stirs = !view.equals(lastView); if (stirs) lastView.copy(view);
    sinceSky += seconds; planned += seconds; if (firstDone && !skyWanted && !sky.busy && !behind.busy && standing(spot).distanceTo(skyFrom) > 4.5) skyWanted = 1; if (firstDone && (planned > 0.25 && stirs || planned > 1 || stirs && tooMuch())) { planned = 0; plan(); }
    const fades = [sky, behind].filter((one) => one.fade(seconds)).length; if (fades) touch();
    if (sky.busy || behind.busy) skySide(); else if (firstDone && skyWanted && !preparing && !fades && sinceSky > 0.6) { sinceSky = 0; takeSky(false); }
    if (firstDone) { soften(seconds); live(seconds, stirs); } if (animated?.(seconds)) touch(); if (still && !stirs && !dirty) { watch.take(0, false); return false; }
    if (firstDone && fixed === null) { const next = watch.take(seconds * 1000, true, queue.busy > 0); if (coming ? coming.ready : next !== level) { if (!coming) expect(next); else if (coming.level !== level) setLevel(coming.level); else { coming.drop(); coming = null; } } } // before the drawing: another size empties the canvas, and one white frame would be seen
    lamp.position.copy(camera.position); lamp.position.y += 0.35; dirty = Math.max(0, dirty - 1); draw(); return true;
  }

  // ---------------------------------------------------------------- the first picture
  const first = (async () => {
    // Fetched for it: what is always there; the zones in the picture, in full if they are close and not only at its edge, else as light
    // copies; of the projects' models those one sees (not what stands hidden from the door, `behind`); for the floor the light copies of the machines close by. All the rest follows.
    // On a phone what hangs overhead is its light copy until the model itself is here: 30 kB less before one sees the hall.
    const overhead = (id) => phone && (data.items[id]?.center?.[1] ?? 0) > 3;
    const seen = plan(), needed = [], atDoor = camera.position.z > DOOR, slit = phone && camera.aspect < 1; /* upright one sees the back wall between HOT LAP and FULL THROTTLE */ for (const { zone, distance } of order) { const state = zones.get(zone.id); if (!zone.always && (!seen.has(zone.id) || zone.behind && atDoor && !slit)) continue;
      const shown = (id) => itemInView(data.items[id]) && !(atDoor && zone.loose.some((piece) => piece.item === id && piece.behind)); if (zone.always || !zone.far) { needed.push(fetchNear(state)); continue; }
      if (!(full.has(zone.id) && distance <= FIRST && zone.items.some(central))) { needed.push(fetchFar(state, shown)); continue; }
      const pieces = piecesFor(zone, true, (id) => shown(id) && !overhead(id)), high = zone.loose.filter((piece) => piece.side === 'far' && overhead(piece.item) && shown(piece.item)), copied = new Set(pieces.filter((piece) => piece.side === 'far').map((piece) => piece.item)); for (const piece of high) state.waits.add(piece.item); needed.push(fetchNear(state, (id) => shown(id) && !overhead(id)), ...copies(state, high), ...(mirrored && limits().mirror ? [fetchFar(state, (id) => copied.has(id))] : copies(state, pieces)));
    }
    await Promise.all(needed); if (closed) return; if (!size[0]) resize(renderer.domElement.clientWidth || innerWidth, renderer.domElement.clientHeight || innerHeight);
    arrange(); takeSky(); draw(); if (fixed === null) { const ms = measure(), next = firstLevel({ ms, at: level, phone, memory: navigator.deviceMemory || 8 }); hall.measured = { ms, at: level, next }; if (next !== level) { watch.start(next); setLevel(next); } }
    draw(); performance.mark('hall-first'); firstDone = true; sinceSky = 0; skyWanted = 0; hall.owes = later.length; if (later.length) void (async () => { // all of them at once: every new thing costs the mirrors a round
      const ready = []; await Promise.all(later.splice(0).map((job) => job(ready).catch(quiet))); for (const [aside, group] of ready) if (!closed && !group.userData.gone) { upload(aside); await programs(aside); }
      for (const [aside, group] of ready) if (closed || group.userData.gone) for (const mesh of aside.children) mesh.geometry.dispose(); else group.add(...aside.children); hall.owes = 0; if (!closed) fresh();
    })().catch(quiet); softly = wantModels ? sky.prepare(renderer, (both) => programs(both, { alone: true })).catch(quiet) : null; plan();
  })().catch(quiet);

  // Cloth, covering and leather: after the first picture. Until then these finishes are plain, as in a light copy.
  let bare = !phone && !!data.touch; const grain = []; if (bare) void first.then(async () => {
    const names = Object.entries(data.touch); await Promise.all(names.map(async ([, { url }], i) => { if (!closed) grain[i] = await files.texture(url, { colour: false }); })); if (closed) return;
    grain.forEach((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.format = THREE.RedFormat; renderer.initTexture(t); shared[`touch${names[i][0]}`].value = t; }); shared.touchOn.value = 1; touch();
  }).catch(quiet).finally(() => { bare = false; if (closed) for (const t of grain) t?.dispose(); });

  const hall = {
    scene, data, first, files: files.stats, measured: null, frame, draw, resize, setLevel, measure, takeSky, touch, kit, sky, mirror,
    get level() { return level; }, get full() { return [...full]; }, get gave() { return [...light.keys()]; }, get load() { return weigh(); }, // the share of the limit that this picture takes
    owes: 0, get settled() { return firstDone && !bare && !hall.owes && !queue.busy && !skyWanted && !sky.busy && !behind.busy && !sky.fading && !behind.fading && [...zones].every(([id, state]) => state.share === (inReach(id) && there(state) ? 1 : 0)); }, get queue() { return queue.busy; },
    item: (id) => data.items[id] || null, screen,
    // up to three lamps that move (the welding arc, the glowing disc): they light the hall's surfaces too. null takes one away.
    lamp(i, one) { if (i >= MOST_LAMPS) return; const at = shared.lampAt.value[i], color = shared.lampColor.value[i]; if (one) { at.set(...one.at, one.reach || 3); color.setRGB(...one.color); } else { color.setRGB(0, 0, 0); at.w = 1; } const count = shared.lampColor.value.reduce((n, c, k) => (c.r + c.g + c.b > 0 ? k + 1 : n), 0); if (count > kit.settings.lamps) kit.change({ lamps: count }); touch(); },
    animate(run) { animated = run; }, enliven(seconds = 0) { lively = awake = seconds; if (!seconds) { shared.wave.value.y = 0; touch(); } },
    // A game has the screen: the hall keeps its files and gives back its large pictures; wake() draws them again.
    sleep() { slept = true; mirror.resize(size[0], size[1], 0); }, wake() { slept = false; apply(); },
    dispose() {
      if (closed) return; closed = true; ended.abort(); const gl = renderer.getContext(), guestsLeft = [...guests.values()].flatMap((guest) => guest.made.filter((made) => !made.waits));
      const giveBack = (give) => { const sources = renderer.info.programs.map((program) => [program, gl.getAttachedShaders(program.program) || []]); give(); for (const [program, shaders] of sources) if (!renderer.info.programs.includes(program)) for (const shader of shaders) gl.deleteShader(shader); }; // three.js forgets those of a program that was never drawn with
      const surfaces = () => { coming?.drop(); for (const made of guestsLeft) made.free(); kit.dispose(); }, late = [...making]; kit.held = late.length > 0; if (late.length) void Promise.allSettled(late).then(() => giveBack(surfaces)); // a program that is still being made is asked for its state: one that is gone by then makes Chrome complain
      giveBack(() => { for (const state of zones.values()) { drop(state.near); drop(state.far); dim(state); } if (!late.length) surfaces(); loader.dispose();
      for (const promise of pictures.values()) promise.then((got) => got?.texture.dispose(), () => {}); mirror.dispose(); sky.dispose(); behind.dispose(); shared.sheen.value?.dispose(); aside?.dispose(); scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); dark?.rest.dispose(); lamp.dispose(); scene.clear(); scene.environment = null; removeTone(); });
      renderer.toneMapping = held.tone; renderer.toneMappingExposure = held.exposure; renderer.outputColorSpace = held.space; renderer.info.autoReset = held.reset; renderer.shadowMap.enabled = held.shadow; renderer.setPixelRatio(held.ratio); renderer.renderLists.dispose();
    },
  };
  return hall;
}

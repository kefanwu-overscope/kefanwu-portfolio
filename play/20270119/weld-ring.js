// TIG Master: the ring of light on the seam. It stands where the next coin belongs and fills while the pool grows and the torch comes into it; full and green it says: tap now.
// It is drawn in the scene and not over it, so it lies on the metal. The rules give its place and whether it is lit (state.ring); here is only the picture, with the burst and
// the count of every coin that counts.
import * as THREE from 'three';
import { UNIT, ACROSS, alongX, corner } from './weld-place.js';
import { GOOD_WIDTH } from './weld-core.js';

const HALF = Math.SQRT1_2, SIZE = 5.6, RIGHT = 0.5 * GOOD_WIDTH[1] * ACROSS * HALF + 0.35; // drawn mm: half the plate it is painted on; the radius that a right pool fills
const COUNTS = 3, COLUMNS = 6, LINES = 6, face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, HALF, HALF));

export function createRing({ own }) {
  const group = new THREE.Group(), plate = own(new THREE.PlaneGeometry(2, 2)), vertexShader = 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const ringLook = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader, uniforms: { uOn: { value: 0 }, uFill: { value: 0 }, uLit: { value: 0 }, uHot: { value: 0 }, uTime: { value: 0 } },
    fragmentShader: /* glsl */`varying vec2 vAt; uniform float uOn, uFill, uLit, uHot, uTime;
      void main() { float r = length(vAt) * ${SIZE.toFixed(2)}, radius = ${RIGHT.toFixed(3)} * (1.0 + 0.05 * uLit * sin(uTime * 14.0)), d = abs(r - radius), px = fwidth(r);
        float turn = fract(atan(-vAt.x, vAt.y) / 6.28318 + 0.5), full = smoothstep(uFill + 0.012, uFill - 0.012, turn) + step(0.995, uFill), thick = mix(0.10, 0.24, clamp(full, 0.0, 1.0)) + 0.10 * uLit;
        float line = smoothstep(thick + px, thick - px, d), shade = 0.42 * exp(-d * d / 0.35), glow = uLit * 0.55 * exp(-d * 1.7);
        vec3 light = mix(mix(vec3(1.0), vec3(0.10, 0.98, 0.42), uLit), vec3(1.0, 0.24, 0.12), uHot); float a = max(line * mix(0.55, 1.0, clamp(full + uLit, 0.0, 1.0)), glow);
        gl_FragColor = vec4(mix(vec3(0.02, 0.05, 0.08), light, a / max(a + shade * (1.0 - a), 0.001)), (a + shade * (1.0 - a)) * uOn); }` }));
  const ring = new THREE.Mesh(plate, ringLook); ring.scale.setScalar(SIZE * UNIT); ring.quaternion.copy(face); ring.renderOrder = 8; group.add(ring);
  // The way to go: arrowheads on the plate beside the gap, ahead of the ring, for somebody who does not know yet where the torch goes from here.
  const WAY = [15, 2.6], wayLook = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader, uniforms: { uOn: { value: 0 }, uTime: { value: 0 } }, // (drawn mm: half its length, half its width)
    fragmentShader: /* glsl */`varying vec2 vAt; uniform float uOn, uTime; void main() { vec2 p = vAt * vec2(${WAY.map((v) => v.toFixed(1)).join(', ')}); float s = (p.x - 0.95 * abs(p.y) + uTime * 9.0) / 5.0, px = fwidth(s), k = fract(s), wide = smoothstep(2.35 + 5.0 * px, 2.35 - 5.0 * px, abs(p.y)), rim = smoothstep(2.0 + 5.0 * px, 2.0 - 5.0 * px, abs(p.y));
      float body = smoothstep(0.0, px, k) * smoothstep(0.56, 0.56 - px, k) * wide, face = smoothstep(0.08, 0.08 + px, k) * smoothstep(0.46, 0.46 - px, k) * rim, ends = smoothstep(1.0, 0.72, abs(vAt.x));
      gl_FragColor = vec4(mix(vec3(0.03, 0.05, 0.07), vec3(1.0), face), max(face, body * 0.72) * ends * uOn); }` }));
  const ahead = new THREE.Mesh(plate, wayLook); ahead.scale.set(WAY[0] * UNIT, WAY[1] * UNIT, 1); ahead.rotation.x = -Math.PI / 2; ahead.renderOrder = 4; ahead.visible = false; group.add(ahead);
  const burstLook = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader, uniforms: { uAge: { value: 9 }, uBest: { value: 0 } },
    fragmentShader: /* glsl */`varying vec2 vAt; uniform float uAge, uBest; void main() { float k = clamp(uAge / 0.42, 0.0, 1.0), out1 = 1.0 - (1.0 - k) * (1.0 - k), r = length(vAt) * ${SIZE.toFixed(2)}, d = abs(r - mix(${(RIGHT * 0.95).toFixed(2)}, 5.1, out1)), a = exp(-d * d / mix(0.16, 0.03, k)) * (1.0 - k);
      gl_FragColor = vec4(mix(vec3(0.85, 1.0, 0.92), vec3(0.10, 0.98, 0.42), k * 0.8 + 0.2 * uBest), a * mix(0.6, 1.0, uBest)); }` }));
  const burst = new THREE.Mesh(plate, burstLook); burst.scale.setScalar(SIZE * UNIT); burst.quaternion.copy(face); burst.renderOrder = 7; burst.visible = false; group.add(burst);
  // the count: a small number that leaves the coin
  // (all of them are written once, before the play, on one sheet: to write and send one at every coin cost a slow phone a picture each time)
  const sheet = document.createElement('canvas'); sheet.width = 192 * COLUMNS; sheet.height = 96 * LINES; const numbers = own(new THREE.CanvasTexture(sheet)); numbers.colorSpace = THREE.SRGBColorSpace;
  const write = () => { const g = sheet.getContext('2d'); g.clearRect(0, 0, sheet.width, sheet.height); g.font = '700 72px "Inter Tight", Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(8,14,20,0.8)'; g.fillStyle = '#ffffff';
    for (let i = 0; i < COLUMNS * LINES; i++) { const x = 192 * (i % COLUMNS) + 96, y = 96 * Math.floor(i / COLUMNS) + 50; g.strokeText(`\u00d7${i + 2}`, x, y); g.fillText(`\u00d7${i + 2}`, x, y); } for (const one of [{ map: numbers }, ...counts]) one.map.needsUpdate = true; };
  const counts = Array.from({ length: COUNTS }, () => { const map = own(numbers.clone()); map.repeat.set(1 / COLUMNS, 1 / LINES); const material = own(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })), sprite = new THREE.Sprite(material); sprite.renderOrder = 9; sprite.visible = false; sprite.scale.set(0.9, 0.45, 1); group.add(sprite); return { map, material, sprite, age: 9, from: [0, 0, 0] }; });
  write(); document.fonts?.load?.('700 72px "Inter Tight"').then(write, () => {}); let warm = 0;
  let turn = 0, age = 9, led = 0, on = 0, fill = 0, lit = 0, hot = 0, at = null; const V = [0, 0, 0];
  const soft = (v, to, dt, rate) => v + (to - v) * (1 - Math.exp(-dt * rate));
  return { group,
    // a coin was laid at x: grade 2 or 1 as the rules gave it, `row` coins without a slip
    coin({ x, grade, row }) { if (!grade) return; age = 0; burst.position.fromArray(corner(x, 0, 4, V)); burstLook.uniforms.uBest.value = grade === 2 ? 1 : 0; if (row < 2) return;
      for (const old of counts) old.age = 9; /* one figure at a time */ const one = counts[turn++ % COUNTS], i = Math.min(row - 2, COLUMNS * LINES - 1); one.map.offset.set((i % COLUMNS) / COLUMNS, 1 - (Math.floor(i / COLUMNS) + 1) / LINES); one.material.color.set(grade === 2 ? '#58f59a' : '#ffffff'); one.age = 0; one.from = corner(x, 0, 0); },
    rest() { age = 9; led = on = fill = lit = hot = 0; at = null; for (const one of counts) one.age = 9; },
    // show: whether the ring is wanted; fill 0 to 1; still: no bursts, no flight (reduced motion); big: how much larger the count is written on a small screen
    show({ x, show, share, ready, over, dt, time, still, big = 1, way = false }) {
      led = soft(led, way ? 1 : 0, dt, way ? 7 : 12); ahead.visible = led > 0.01; if (ahead.visible) { ahead.position.set(alongX(x + 4 + WAY[0]), 0.02, 6.4 * UNIT); wayLook.uniforms.uOn.value = led; wayLook.uniforms.uTime.value = still ? 0 : time; }
      on = soft(on, show ? 1 : 0, dt, 9); lit = soft(lit, ready ? 1 : 0, dt, ready ? 40 : 14); hot = soft(hot, over ? 1 : 0, dt, 10); fill = share > fill ? soft(fill, share, dt, 24) : soft(fill, share, dt, 40);
      at = at === null || still ? x : soft(at, x, dt, 26); ring.visible = on > 0.01; ring.position.fromArray(corner(at, 0, 4, V)); const u = ringLook.uniforms; u.uOn.value = on; u.uFill.value = fill; u.uLit.value = lit; u.uHot.value = hot; u.uTime.value = still ? 0 : time;
      age += dt; burst.visible = age < 0.42 && !still; burstLook.uniforms.uAge.value = age;
      if (warm < 40) warm++; // (drawn unseen at first, so that the sheet is with the graphics before the first coin)
      for (const one of counts) { one.age += dt; const k = one.age / 0.95; one.sprite.visible = k < 1 || warm < 40; if (k >= 1) { one.material.opacity = 0; continue; } const go = still ? 0 : 1 - (1 - k) * (1 - k); one.sprite.position.set(one.from[0] + 0.1 * go, 0.2 - 0.05 * go, 1.5 + 0.5 * go); const s = big * (still ? 1 : 1 + 0.5 * Math.max(0, 1 - one.age / 0.12)); one.sprite.scale.set(0.9 * s, 0.45 * s, 1); one.material.opacity = Math.min(1, (1 - k) * 2.2); }
    } };
}

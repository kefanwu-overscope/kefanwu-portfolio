// TIG Master: what stands round the work. The machine's own bench (steel with its rows of holes) is made here; the hall behind it is a soft picture all round, taken from the place where this
// machine stands in the approved hall (tools/studio-play-20270119/weld-hall.py). One looks out of the machine into the hall, as somebody does who stands behind the bench.
import * as THREE from 'three';
import { floorTouch } from './light-touch.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const smooth = (g, blur, draw) => { g.save(); g.filter = `blur(${blur}px)`; draw(); g.restore(); };
// The bench's top: steel, holes in rows, as an eye close to the work sees it (soft).
function benchPicture() {
  const s = 512, c = canvas(s, s), g = c.getContext('2d'); g.fillStyle = '#85878a'; g.fillRect(0, 0, s, s);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { smooth(g, 7, () => { g.fillStyle = '#b9bbbd'; g.beginPath(); g.arc(x * s, y * s, 66, 0, 7); g.fill(); }); smooth(g, 5, () => { g.fillStyle = '#1b1e22'; g.beginPath(); g.arc(x * s, y * s + 2, 60, 0, 7); g.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export const TURN = -78 + 180; // degrees: which part of the hall stands behind the work (its machine is turned by -78; one looks out of it, away from its wall)
const BLOCK = 2.2; // units: the bars under the work
export function createBooth({ own, hall, film, renderer, low = false }) {
  const group = new THREE.Group(), far = hall.backdrop({ origin: [7.62, 6.45, 0.95], turn: TURN, unit: 27, exposure: film, blur: 0.9, calm: 0.25, last: true }); group.add(far.mesh);
  const make = (geometry, material, x, y, z, shadow = true) => { const m = new THREE.Mesh(own(geometry), material); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = shadow; group.add(m); return m; };
  const paint = (color, rough, more = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: rough, ...more })); // (none of it sees the arc: the work lies between)
  const map = own(benchPicture()); map.repeat.set(5, 2.4); map.offset.set(0.5, 0.2);
  const bench = make(new THREE.PlaneGeometry(90, 44), paint(0xffffff, 0.5, { map, metalness: 0.55 }), 0, 0, 0, false); bench.rotation.x = -Math.PI / 2;
  make(new THREE.BoxGeometry(90, 0.9, 1.4), paint(0xeef1f3, 0.4), 0, 0.45, -22.7); make(new THREE.BoxGeometry(90, 0.5, 0.2), paint(new THREE.Color(0, 0.32, 0.62), 0.4), 0, 0.42, -21.9); // the lip at the back of the bench
  const dark = paint(new THREE.Color(0.022, 0.023, 0.026), 0.7), blocks = [-4.6, 4.6].map((x) => make(new THREE.BoxGeometry(1.8, BLOCK, 1), dark, x, BLOCK / 2, 0)), shades = new Map(); let live = null; // (the dark under each piece is drawn once)
  return { group, far, bench, blocks, dim(k) { far.light = k; },
    // the bench under another piece: `foot` is where the piece ends below, z and deep what it covers toward the visitor
    lay(key, meshes, { foot, z, deep }) {
      const top = foot - BLOCK; group.position.y = top; for (const one of blocks) { one.position.z = z; one.scale.z = deep; }
      if (!shades.has(key)) { const made = floorTouch({ renderer, own, box: [-15, -17, 15, 15], y: top, reach: 5, things: [...meshes, ...blocks], size: low ? 320 : 512, dark: 0.92 }); shades.set(key, Object.fromEntries(Object.entries(made.uniforms).map(([name, u]) => [name, u.value]))); if (!live) { live = made.uniforms; made.wear(bench.material, { sun: 0.5 }); } }
      for (const [name, value] of Object.entries(shades.get(key))) live[name].value = value;
    },
  };
}

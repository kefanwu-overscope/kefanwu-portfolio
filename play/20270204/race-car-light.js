// The light on the races' own car, the same in CONE RUSH, HOT LAP and FULL THROTTLE. The car is black carbon with blue plates, and one drives behind it, often into a low sun:
// lit by the landscape alone its back is a black hole. So it gets what a photographer would give it: light from behind the camera, the sun's light thrown up by the tarmac, and an edge
// of light from ahead. They shine on the car only (the land has a light of its own) and follow the sun: less of them in the shade, where the road is dark too, more against the light.
// tools/studio-play-20270119/race-car-real.md
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), root22 = (c) => c.map((v) => Math.pow(v, 1 / 2.2));
export const BLUE = [0.012, 0.150, 0.62]; // the car's blue in this light, linear
export const MIRROR = 1.55; // how strongly the car mirrors the sky and the land (the environment's strength on the car alone): carbon, paint and metal live from it, not from a lamp
const WING = (y, z) => y > 0.72 && z < -0.6; // the rear wing, in the car's own metres

// The car keeps its real colours, only told apart better: black parts a little lighter than dark tarmac, tyres darker than a road in the sun, the blue clear.
// flap: the colour of the rear wing's topmost element, which is what one sees of the car from behind (linear).
export function dress(root, { flap = null } = {}) {
  root.traverse((o) => { const dust = o.material?.userData?.uniforms?.uDust; if (dust) dust.value = Math.min(dust.value, 0.12); if (o.name !== 'race-car-body') return; const g = o.geometry, { position: P, aTint: T, aLook: L, aBone: B } = g.attributes; if (!T || g.userData.dressed) return; g.userData.dressed = true;
    for (let k = 0; k < P.count; k++) { const x = Math.abs(P.getX(k)), y = P.getY(k), z = P.getZ(k), finish = B.getZ(k), weave = L.getW(k) > 0.3 && L.getW(k) < 0.7, rough = L.getX(k), tone = [T.getX(k), T.getY(k), T.getZ(k)], dark = Math.max(...tone) ** 2.2;
      if (dark < 0.042 && rough < 0.58) T.setXYZ(k, ...tone.map((v) => Math.min(1, v * 1.34))); else if (dark < 0.030 && rough > 0.58) T.setXYZ(k, ...tone.map((v) => v * 0.76));
      if (finish === 3) T.setXYZ(k, ...root22(BLUE)); else if (flap && WING(y, z) && x < 0.70 && weave && Math.abs(rough - 0.5) < 0.01 && y > 1.06) { T.setXYZ(k, ...root22(flap)); L.setXYZW(k, 0.36, 0, 0.5, 0); } }
    T.needsUpdate = L.needsUpdate = true; });
}

// car: what createRaceCar() gives back.
export function createCarLight(car, { flap = null } = {}) {
  const fill = new THREE.DirectionalLight(0xeaf2ff, 1), bounce = new THREE.DirectionalLight(0xfff0dc, 1), rim = new THREE.DirectionalLight(0xfff1d8, 1), root = new THREE.Group(), V = new THREE.Vector3(), body = car.root.getObjectByName('race-car-body'), all = [fill, bounce, rim]; for (const l of all) root.add(l, l.target); dress(car.root, { flap });
  const put = (light, side, up) => { light.target.position.copy(car.root.position); light.position.copy(car.root.position).addScaledVector(V, side); light.position.y += up; };
  const now = { sun: 1, way: null }; // (what it was last told: for the tests and the tools)
  return { root, fill, bounce, rim, now,
    // key: the sun's own lamp on the car, set anew for every picture. Whoever walks round the car sees its sunny side: half the sun shows its blue and its black, the whole sun a pale blue and a grey.
    // sun: how much of the sun reaches the car (0 to 1); way: where the sun stands; behind: the camera drives behind the car (else one walks round it, and it has the sun's side)
    update(camera, { sun = 1, way, behind = true, key = null } = {}) {
      now.sun = sun; now.way = way; if (!body.geometry.userData.dressed) dress(car.root, { flap }); // (the near form comes later than the far one, and is painted when it is there)
      camera.getWorldDirection(V).setY(0).normalize(); const open = clamp(sun), against = clamp(0.5 + 0.62 * (V.x * way.x + V.z * way.z));
      const day = (shade, sunny) => shade + (sunny - shade) * open; fill.intensity = behind ? day(0.45, 0.14 + 0.52 * against) : 0.32; bounce.intensity = behind ? day(0.40, 0.16 + 0.60 * against) : 0.30; rim.intensity = behind ? day(1.2, 2.2 + 2.4 * against) : 1.0;
      if (key && !behind) key.intensity *= 0.5;
      put(fill, -10, 6); put(bounce, -10, -2.2); put(rim, 10, 8);
    },
    dispose() { root.removeFromParent(); for (const l of all) l.dispose(); } };
}

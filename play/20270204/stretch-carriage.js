// STRETCH GOAL's sample carriage: a post on a rail in front of the tester, with an arm for the lower grip and one that goes up and down with the crosshead.
// Between two samples it comes from the side, takes what is left out of the grips and brings the next one; for the last round it changes the grips
// themselves for the bending kit. So nothing ever floats in: whatever moves in the change is held by one of its two arms.
// In the tester's millimetres (X right, Y up from the bench, Z to the visitor). It belongs to the arcade's machine, not to the project's tester.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SIDE = -104, POST = 64; // the post stands behind the sample (seen by the player) and this far to the side of it when it is docked
const plainly = (g) => (g.index ? g.toNonIndexed() : g);
export const RAIL = 460;      // how far the rail reaches

export function buildCarriage(ctx, bench, { box, steel, paint }) {
  const { THREE: T, own } = ctx, group = new T.Group(), low = new T.Group(), high = new T.Group(); group.name = 'stretch-carriage'; bench.add(group); group.add(low, high);
  const GREY = [0.50, 0.52, 0.54], DARK = [0.030, 0.033, 0.042], RED = paint;
  const made = (list, into) => { const parts = list.map(([w, h, d, at, color, r = 0.8]) => { const g = plainly(box(w, h, d, r)), n = g.attributes.position.count, tone = new Float32Array(3 * n); for (let i = 0; i < n; i++) tone.set(color, 3 * i); g.setAttribute('color', new T.BufferAttribute(tone, 3)); g.deleteAttribute('uv'); g.translate(...at); return g; }), mesh = new T.Mesh(own(mergeGeometries(parts, false)), finish); parts.forEach((g) => g.dispose()); mesh.castShadow = mesh.receiveShadow = true; into.add(mesh); return mesh; };
  const finish = own(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.55 }));
  // the rail with its foot stands on the machine; the post rides on it
  const rail = new T.Mesh(own(mergeGeometries([box(30, 12, RAIL + 40, 1.5).translate(SIDE, 234, RAIL / 2 + 10), box(18, 234, 18, 1.5).translate(SIDE, 111, RAIL)].map((g) => { const flat = plainly(g); flat.deleteAttribute('uv'); return flat; }), false)), steel); rail.castShadow = rail.receiveShadow = true; bench.add(rail);
  made([[46, 26, 74, [SIDE, 254, POST], DARK, 3], [16, 590, 16, [SIDE, 552, POST], GREY, 2.4], [20, 10, 20, [SIDE, 850, POST], RED, 2]], group);
  // an arm: the clamp that rides on the post, a bar towards the player, and a flat pair of fingers that takes the strip by its edge, close to the jaw
  const arm = (y) => [[30, 24, 30, [SIDE, y, POST], DARK, 2.4], [Math.abs(SIDE) + 4, 7, 7, [SIDE / 2 + 2, y, POST], GREY], [11, 11, 14, [0, y, POST - 6], RED, 1.6], [3.4, 6, POST - 24, [3.2, y, (POST + 8) / 2], GREY, 0.6], [3.4, 6, POST - 24, [-3.2, y, (POST + 8) / 2], GREY, 0.6], [5, 7.4, 6.4, [2.9, y, 10.6], RED, 0.8], [5, 7.4, 6.4, [-2.9, y, 10.6], RED, 0.8]];
  // the same arm with a plate for a grip or a part of the bending kit, behind it
  const plate = (y) => [[30, 24, 30, [SIDE, y, POST], DARK, 2.4], [9, 14, POST + 8, [SIDE + 6, y, POST / 2], GREY], [26, 16, 30, [SIDE + 16, y, 0], DARK, 2], [4, 40, 46, [SIDE + 31, y, 0], RED, 1.2]];
  const clips = [made(arm(438), low), made(arm(522), high)], plates = [made(plate(366), low), made(plate(596), high)];
  return { group, rail,
    // off: mm it stands away from the sample; tools: it carries grips or the kit, not a strip; lift: how high the crosshead stands; drop: mm the upper plate
    // takes hold lower or higher (the kit's nose is not where the grip was)
    show({ off, tools = false, lift = 0, lower = 0 }) { group.position.z = off; for (const one of clips) one.visible = !tools; for (const one of plates) one.visible = tools; high.position.y = lift; low.position.y = tools ? lower : 0; } };
}

// A slot's finish, in plain glTF terms, for the 3D studio's room exhibit (tools/room-exhibits/export.mjs). The room loads a merged,
// simplified copy under its own baked light, where the finishes' shaders have nothing to stand on (they read the package's own
// coordinates and the canvas), so each slot that asks for one is given the plain colour and metal that comes nearest. By eye, not measured.
const linear = (hex) => [...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)), 1];

export function roomSlot({ finish, ...slot }) {
  if (!finish) return slot;
  if (finish.film) return { ...slot, baseColor: linear('#e3e8ea'), opacity: 0.55, transparent: true, depthWrite: false, roughness: 0.42 };
  if (finish.sheet) return { ...slot, baseColor: linear('#9ea1a2'), metalness: 0.85, roughness: 0.42 };
  if (finish.wound) return { ...slot, baseColor: linear('#7d8285'), metalness: 0.45, roughness: 0.34 };
  return slot; // (printed lines, folds, a mottled casting: too fine to read across a room)
}

// What a part keeps of its triangles (the room's usual share is a tenth): the pail all of them, as their order is what draws its far
// wall before its near one; screws and the outlet's rings enough to stay round.
export const ROOM_RATIOS = [[/^mat_glass_part_0$/, 1], [/^(lid|converter|bracket|spool_mount)_screws/, 0.15], [/^outlet_band$/, 0.2], [/^outlet_tube_end$/, 0.22], [/^motor_can$/, 0.4], [/^mat_rubber_part_\d+$/, 0.4]];

// Written by tools/studio-play-20270119/steering-groups.mjs. The room's steering model (steering.c18e59f203e23fd5.glb.gz): for every
// mesh and its primitive, the triangles [from, to) and the moving part they belong to (its place in PARTS).
export const MODEL = 'models/room-current/steering.c18e59f203e23fd5.glb.gz';
export const PARTS = Object.freeze(['fixed_frame', 'wheel_and_upper_shaft', 'middle_shaft_and_yokes', 'lower_shaft_and_yoke', 'rack_and_tie_rod_ends']);
// The three shafts in the model's own frame (Y up): a point on each and its direction.
export const SHAFTS = Object.freeze([{point:[0.020632831379771233,2.1602742671966553,-0.7481511235237122],direction:[-9.358618768828819e-8,0.20791156589984894,-0.9781476259231567]},{point:[0.02063283883035183,1.7275497913360596,0.137972891330719],direction:[2.2621215610332118e-13,0.6360781788825989,-0.7716246247291565]},{point:[0.020632846280932426,0.5140593647956848,0.9127449989318848],direction:[-2.582039542176062e-7,0.9205048680305481,-0.39073115587234497]}]);
export const RANGES = Object.freeze([
  [0, 0, [[0, 5690, 0]]],
  [1, 0, [[0, 904, 1]]],
  [2, 0, [[0, 1288, 1]]],
  [3, 0, [[0, 602, 1], [602, 1008, 2], [1008, 1216, 3], [1216, 1426, 1], [1426, 3628, 0], [3628, 6032, 4], [6032, 7970, 0], [7970, 8268, 1]]],
  [3, 1, [[0, 566, 2], [566, 1132, 3], [1132, 1698, 1], [1698, 2264, 2], [2264, 2482, 3], [2482, 2584, 2], [2584, 2728, 1], [2728, 3842, 0]]],
  [4, 0, [[0, 649, 0], [649, 1072, 1], [1072, 1874, 0], [1874, 2144, 1], [2144, 2953, 0], [2953, 3216, 3]]],
  [5, 0, [[0, 1608, 0]]],
  [6, 0, [[0, 1296, 3]]],
  [7, 0, [[0, 288, 3]]],
  [8, 0, [[0, 1269, 1]]],
  [9, 0, [[0, 448, 2]]],
]);

'use strict';
// node steer.cjs <degrees>  ->  pkg/steered/: the model as this film shows it. Two things differ from the exported cover:
// 1. the steering is turned by the angle of the wheel in the photograph, by the site's own kinematics (rigAngles, rackUnits, in project-model-tour-steering-20261221.js):
//    every part turns about its own group's shaft axis (the axes of the model's motion report), the rack slides 4.0 in a turn. The same angle for the whole film.
// 2. the clamp on the shaft and the sensor stop are left out (rig.cjs, OUT): the photographed car does not carry them.
// 3. the printed lower cage, with its bearing, stands where the photograph has it (rig.cjs, CAGE).
const fs = require('fs'), path = require('path'), R = require('./rig.cjs'), SITE = path.join(__dirname, '../render/site'), from = path.join(__dirname, '../render/pkg/steering/car'), to = path.join(__dirname, 'pkg/steered');
const deg = +(process.argv[2] || 1.2), report = JSON.parse(fs.readFileSync(path.join(SITE, 'assets/studio-motion/steering-cage-20270207/manifest.056407f621fcdcb6.json'))).source.motionReport;
(async () => {
  const source = fs.readFileSync(path.join(SITE, 'project-model-tour-steering-20261221.js'), 'utf8'), a = source.indexOf('const cardan ='), b = source.indexOf('// Quaternion helpers'), head = source.slice(source.indexOf('export const UNITS_PER_INCH'), source.indexOf('// A display range'));
  const { rigAngles, rackUnits } = new Function(`${(head + source.slice(a, b)).replace(/export const/g, 'const').replace(/export function/g, 'function')}; return { rigAngles, rackUnits };`)();
  const axes = report.shaftAxes.map(({ point, direction }) => ({ point: R.world(point), direction: R.norm(R.world(direction)) })), dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0), raw = report.shaftAxes.map((x) => x.direction), turn = rigAngles(deg * Math.PI / 180, dot(raw[0], raw[1])), rack = rackUnits(turn.lower);
  const spin = ({ point, direction: [x, y, z] }, angle) => { const c = Math.cos(angle), s = Math.sin(angle), k = 1 - c, M = [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; return (m) => { const o = m.slice(); for (let col = 0; col < 4; col++) { const v = [0, 1, 2].map((r) => m[4 * col + r] - (col === 3 ? point[r] : 0)); for (let r = 0; r < 3; r++) o[4 * col + r] = dot(M[r], v) + (col === 3 ? point[r] : 0); } return o; }; };
  const move = { wheel_and_upper_shaft: spin(axes[0], turn.upper), middle_shaft_and_yokes: spin(axes[1], turn.middle), lower_shaft_and_yoke: spin(axes[2], turn.lower), rack_and_tie_rod_ends: (m) => { const o = m.slice(); o[12] += rack; return o; } };
  const table = JSON.parse(fs.readFileSync(from + '/model.json')), f = table.frames[0], out = new Set(R.OUT), cage = new Set(R.G.cage), stand = (m) => m.map((v, i) => (i >= 12 && i < 15 ? v + R.CAGE_PLACE[i - 12] : v));
  f.parts = f.parts.filter((p) => !out.has(p.name)).map((p) => (move[p.group] ? { ...p, matrix: move[p.group](p.matrix) } : p)).map((p) => (cage.has(p.name) ? { ...p, matrix: stand(p.matrix) } : p)); table.frames = [f];
  fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(to + '/model.json', JSON.stringify(table)); fs.copyFileSync(from + '/model.glb', to + '/model.glb');
  fs.writeFileSync(to + '/steer.json', JSON.stringify({ wheelDegrees: deg, turn: Object.fromEntries(Object.entries(turn).map(([k, v]) => [k, v * 180 / Math.PI])), rackMm: rack / R.MM, axes }));
  console.log(f.parts.length, 'parts; degrees', Object.values(turn).map((v) => (v * 180 / Math.PI).toFixed(2)).join(' '), 'rack', (rack / R.MM).toFixed(2), 'mm');
})();

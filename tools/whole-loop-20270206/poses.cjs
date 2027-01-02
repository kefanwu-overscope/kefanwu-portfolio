'use strict';
// node poses.cjs  ->  pkg/poses.json: where every part stands in every frame of the closing (60 a second), the stage and the photograph's camera for it
const R = require('./rig.cjs'), fs = require('fs'), N = Math.round(R.SECONDS * 60), eye = JSON.parse(fs.readFileSync(__dirname + '/../render/pkg/steering/photo.json'));
const P = eye.projection.slice(), [x0, y0, x1, y1] = R.BOX, a = [x0 / 800 - 1, 1 - y1 / 600, x1 / 800 - 1, 1 - y0 / 600], sx = 2 / (a[2] - a[0]), sy = 2 / (a[3] - a[1]);
P[0] *= sx; P[5] *= sy; P[8] = P[8] * sx + sx * (a[0] + a[2]) / 2; P[9] = P[9] * sy + sy * (a[1] + a[3]) / 2;
fs.writeFileSync(__dirname + '/pkg/poses.json', JSON.stringify({ box: R.BOX, camera: { matrix: eye.matrix, projection: P }, frames: Array.from({ length: N + 1 }, (_, k) => ({ label: `f${String(k).padStart(3, '0')}`, offsets: R.closing(k / N) })) }));
console.log(N + 1, 'frames');

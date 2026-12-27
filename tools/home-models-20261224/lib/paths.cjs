'use strict';
// Where everything of this folder lives. A new round of renders after a release takes a new day here, so that no published file is written again.
const path = require('path');
const DAY = process.env.HOME_MODELS_DAY || '20270107'; // (or a day of its own for one project between rounds: jacket, 20270113)
const HOME = path.resolve(__dirname, '..');
const ROOT = path.resolve(HOME, '../..');
module.exports = {
  DAY, HOME, ROOT,
  PUBLISHED: 'c10d3b058767fe84e483d0c997a82ab429326222',     // the release these files are made after: nothing in it is ever written again
  REVISION: `home-models-${DAY}`,
  COVERS: `assets/editorial/home-models-${DAY}`,          // <key>-wide-<width>.webp, <key>.json
  FRAMES: `assets/exploded/home-models-${DAY}/sd`,        // <key>/NNN.webp, <key>/provenance.json, chunks/<key>/NNN.bin
  LINES: `assets/editorial/lines-${DAY}`,                 // <key>.webp, <key>-600.webp, <key>.json
  ARRIVAL_DATE: `home-${DAY}`,                            // assets/detail-drawing-home-<day>/<key>.<tag>/<step>-<width>.webp, <key>.json
  ARRIVAL: `assets/detail-drawing-home-${DAY}`,
  ROOM: 'models/room-current',                            // <key>.<sha16>.glb.gz
  WIDTHS: [480, 960, 1200, 1800],
  project: (key) => path.join(HOME, 'projects', key, 'project.json'),
  record: (key) => path.join(HOME, 'sets', `${key}.json`),
  // Renders and other intermediate files: one folder per project, outside the repository.
  scratch(key, ...rest) {
    const base = process.env.HOME_MODELS_WORK;
    if (!base) throw new Error('Set HOME_MODELS_WORK to a folder outside the repository, with room for a few GB.');
    return path.join(path.resolve(base), key, ...rest);
  },
};

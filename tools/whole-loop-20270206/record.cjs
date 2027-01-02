'use strict';
// node record.cjs   the record of what the page loads -> provenance.json beside it
const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), dir = path.join(process.env.SITE || path.join(__dirname, '../..'), 'assets/whole-loop-20270206'), files = {};
for (const f of fs.readdirSync(dir).sort()) if (f !== 'provenance.json') { const b = fs.readFileSync(path.join(dir, f)); files[f] = { bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; }
fs.writeFileSync(path.join(dir, 'provenance.json'), JSON.stringify({ release: 'whole-loop-20270206', shows: 'The steering system: line drawing, saved stress field of the lower shaft, ray-traced steel, the parts closing up, the finished system in the chassis.',
  photograph: 'photo.webp, photo-m.webp: one photograph, its own pixels; colours converted from Display P3 to sRGB, cropped and scaled down, metadata removed, nothing retouched.',
  rendered: 'first*.webp and film-*.bin: made from the steering model that the site already publishes, through a camera fitted to the photograph. Wheel and column are turned by 1.4 degrees to match it. Left out: the lower bearing cage, the clamp and the sensor stop. The space between the parts when they stand apart is a presentation choice.',
  stress: 'The saved von Mises field of the lower shaft with the colours of the steering tour. No value is read from it here.', tools: 'tools/whole-loop-20270206/README.md', files }, null, 1) + '\n'); console.log(Object.keys(files).length, 'files');

// Writes assets/jacket-20270116/provenance.json: what the picture of the folder is, its size and its hash.
// (assets/jacket-20261224 is published as it is, with its own record: the page's other pictures, and the chart of the model this one took the place of.)
//   node tools/jacket-page-20261224/provenance.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../../assets/jacket-20270116/', import.meta.url));
const PICTURES = [
  { name: 'model-before-after-correction.svg', width: 1280, height: 940, generator: 'tools/jacket-page-20261224/charts.mjs',
    about: 'Drawn from tools/jacket-page-20261224/data.mjs. Measured: the highest average core temperature in the log of each of four runs of one processor. Model: its own maximum, before and after one fixed correction per run: 2, 9, 28 and 27 degrees, chosen by hand and subtracted from the model\'s curve. The runs stand side by side and not on a power axis: in the last two the model was given 250 and 300 W, while the logs show about 242 and 265 W.' },
];
const text = JSON.stringify({
  date: '2026-12-27',
  note: 'Pictures of the jA/Cket cooling module\'s page beside those in assets/jacket-20261223 and assets/jacket-20261224: tools/jacket-page-20261224/README.md.',
  pictures: PICTURES.filter(({ name }) => existsSync(DIR + name)).map(({ name, width, height, generator, about }) => {
    const bytes = readFileSync(DIR + name);
    return { name, width, height, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), generator, about };
  }),
}, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(`${DIR}provenance.json`, 'utf8') !== text) throw new Error('provenance.json does not describe the files beside it');
} else writeFileSync(`${DIR}provenance.json`, text);
console.log(text.length);

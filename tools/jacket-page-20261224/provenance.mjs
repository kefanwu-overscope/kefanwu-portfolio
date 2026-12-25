// Writes assets/jacket-20261224/provenance.json: what each picture of the folder is, its size and its hash.
//   node tools/jacket-page-20261224/provenance.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../../assets/jacket-20261224/', import.meta.url));
const PICTURES = [
  { name: 'module-close.webp', width: 960, height: 800, generator: 'tools/jacket-page-20261224/crop.py',
    about: 'The page\'s cover, a render of the module as drawn in its CAD, cut close round the module. Nothing in it is drawn again.' },
  { name: 'model-before-after-tuning.svg', width: 1280, height: 940, generator: 'tools/jacket-page-20261224/charts.mjs',
    about: 'Drawn from tools/jacket-page-20261224/data.mjs. Measured: the highest average core temperature in the log of each of four runs of one processor. Model: its own maximum, without and with the offset set by hand for each run. The runs stand side by side and not on a power axis: in the last two the model was given 250 and 300 W, while the logs show about 242 and 265 W.' },
  { name: 'cold-heatsink-temperature.svg', width: 1280, height: 940, generator: 'tools/jacket-page-20261224/charts.mjs',
    about: 'Drawn again from the team\'s own plot of the full-loop test; the 14 values were read off it to about 0.1 degrees. An infrared thermometer aimed at the cold heatsink through the outlet, one reading every 30 seconds: the surface of the heatsink, not the air. No emissivity setting is given for this test, so the true temperatures may differ.' },
  { name: 'thermometer-at-the-outlet.webp', width: 1600, height: 1126, generator: 'tools/jacket-page-20261224/thermometer.mjs',
    about: 'A render, not a photograph. The module is the page\'s own model. The thermometer is a plain, schematic one of no make, and its distance is for the picture only; the outlet is drawn clear so that the line can be followed to the fins.' },
];
const text = JSON.stringify({
  date: '2026-12-24',
  note: 'Pictures of the jA/Cket cooling module\'s page beside those in assets/jacket-20261223: tools/jacket-page-20261224/README.md.',
  pictures: PICTURES.filter(({ name }) => existsSync(DIR + name)).map(({ name, width, height, generator, about }) => {
    const bytes = readFileSync(DIR + name);
    return { name, width, height, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), generator, about };
  }),
}, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(`${DIR}provenance.json`, 'utf8') !== text) throw new Error('provenance.json does not describe the files beside it');
} else writeFileSync(`${DIR}provenance.json`, text);
console.log(text.length);

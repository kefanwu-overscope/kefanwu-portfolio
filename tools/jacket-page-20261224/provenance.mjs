// Writes provenance.json in assets/jacket-20270116 and assets/jacket-20270118: what the picture of each folder is, its size and its hash.
// (assets/jacket-20261224 is published as it is, with its own record: the page's other pictures, and the two pictures these took the place of.)
//   node tools/jacket-page-20261224/provenance.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FOLDERS = { 'jacket-20270116': ['2026-12-27', [
  { name: 'model-before-after-correction.svg', width: 1280, height: 940, generator: 'tools/jacket-page-20261224/charts.mjs',
    about: 'Drawn from tools/jacket-page-20261224/data.mjs. Measured: the highest average core temperature in the log of each of four runs of one processor. Model: its own maximum, before and after one fixed correction per run: 2, 9, 28 and 27 degrees, chosen by hand and subtracted from the model\'s curve. The runs stand side by side and not on a power axis: in the last two the model was given 250 and 300 W, while the logs show about 242 and 265 W.' },
  ]],
  'jacket-20270118': ['2026-12-28', [
    { name: 'thermometer-at-the-outlet.webp', width: 1600, height: 1126, generator: 'tools/jacket-page-20261224/thermometer.mjs',
      about: 'A render, not a photograph. The module is the page\'s own model. The thermometer is the tour\'s: a plain, schematic one of no make, in the yellow and black such tools commonly have, and its distance is for the picture only; the outlet is drawn clear so that the line can be followed to the fins.' },
  ]],
};
for (const [folder, [date, pictures]] of Object.entries(FOLDERS)) {
  const dir = fileURLToPath(new URL(`../../assets/${folder}/`, import.meta.url));
  const text = JSON.stringify({
    date,
    note: 'Pictures of the jA/Cket cooling module\'s page beside those in assets/jacket-20261223 and assets/jacket-20261224: tools/jacket-page-20261224/README.md.',
    pictures: pictures.filter(({ name }) => existsSync(dir + name)).map(({ name, width, height, generator, about }) => {
      const bytes = readFileSync(dir + name);
      return { name, width, height, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), generator, about };
    }),
  }, null, 2) + '\n';
  if (process.argv.includes('--check')) {
    if (readFileSync(`${dir}provenance.json`, 'utf8') !== text) throw new Error(`${folder}/provenance.json does not describe the files beside it`);
  } else writeFileSync(`${dir}provenance.json`, text);
  console.log(folder, text.length);
}

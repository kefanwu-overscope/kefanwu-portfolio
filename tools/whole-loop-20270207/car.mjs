// node car.mjs <a work copy of the site>: the published steering package with the square tube as long as on the car, for the film only (not published)
//   -> <copy>/assets/studio-motion/steering-on-the-car/; then, in the pipeline: export.cjs steering car --manifest assets/studio-motion/<the name it prints>
import fs from 'node:fs';
import path from 'node:path';
import { build } from '../steering-cage-20270207/build.mjs';
const folder = 'steering-on-the-car', made = build({ folder, onTheCar: true }), dir = path.join(process.argv[2], 'assets/studio-motion', folder); fs.mkdirSync(dir, { recursive: true });
for (const [name, bytes] of Object.entries(made.files)) fs.writeFileSync(path.join(dir, name), bytes);
console.log(made.entry.manifest);

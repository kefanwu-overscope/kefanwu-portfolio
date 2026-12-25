// Lists the scanner package's parts and their groups for the tour's data module, which needs both before the model has loaded:
//   node tools/model-tour/scanner-tour/parts.mjs          writes project-model-tour-scanner-parts-20261223.js
//   node tools/model-tour/scanner-tour/parts.mjs --check  fails if the file is not what the published package gives
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../../../', import.meta.url), json = (name) => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
const manifest = json(`assets/studio-motion/${json('assets/studio-motion/index.json').projects.scanner.manifest}`), groups = new Map();
for (const { name, group } of manifest.nodes) groups.set(group, [...(groups.get(group) || []), name]);
const out = `// Written by tools/model-tour/scanner-tour/parts.mjs from the scanner's package; do not edit.
const GROUPS = {
${[...groups].map(([group, names]) => `  ${group}: '${names.join(' ')}',`).join('\n')}
};
export const GROUP = Object.freeze(Object.fromEntries(Object.entries(GROUPS).flatMap(([group, names]) => names.split(' ').map((name) => [name, group]))));
export const PACKAGE = Object.freeze(Object.keys(GROUP));
`, file = new URL('project-model-tour-scanner-parts-20261223.js', root);
if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8') !== out) throw new Error('The part list is not the package’s.'); console.log('part list: as the package has it'); }
else { writeFileSync(file, out); console.log(`${manifest.nodes.length} parts in ${groups.size} groups -> ${fileURLToPath(file)}`); }

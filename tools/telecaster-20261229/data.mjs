// Writes project-model-tour-tele-data-20261229.js, the list of the package's parts with their groups: node tools/telecaster-20261229/data.mjs [--check]
import fs from 'node:fs';
import { manifestOf } from './package.mjs';
const { manifest } = manifestOf(), file = new URL('../../project-model-tour-tele-data-20261229.js', import.meta.url), groups = {};
for (const { name, group, visible } of manifest.nodes) (groups[group] ||= { names: [], shown: visible }).names.push(name);
const text = `// Written by tools/telecaster-20261229/data.mjs: the package's parts by group (true: a part of the finished guitar).\nexport const PARTS = Object.freeze({\n${Object.entries(groups).map(([group, { names, shown }]) => `  ${group}: [${shown}, ${names.map((n) => `'${n}'`).join(', ')}],`).join('\n')}\n});\nexport const GROUP = Object.freeze(Object.fromEntries(Object.entries(PARTS).flatMap(([group, [, ...names]]) => names.map((name) => [name, group]))));\n`;
if (process.argv.includes('--check')) { if (fs.readFileSync(file, 'utf8') !== text) throw new Error('the tour\'s list of parts is not the package\'s'); } else fs.writeFileSync(file, text);
console.log(JSON.stringify({ groups: Object.keys(groups).length, parts: manifest.nodes.length }));

// node share.mjs <older folder of the hall> <new folder>      after make.mjs wrote some zones into a new dated folder (HALL_OUT, its manifest begun as a copy of the older one):
// what is the same or was not made again stays where it lies online. The manifest names it by the way to the older folder, the second copy goes. --pictures: also take the older list of prints and screens
// (the games' own screens are not in HALL_WORK); what that list does not have yet stays new.
import fs from 'node:fs'; import path from 'node:path';
const [older, fresh] = process.argv.slice(2).map((p) => path.resolve(p)), file = path.join(fresh, 'manifest.json'), M = JSON.parse(fs.readFileSync(file, 'utf8')), O = JSON.parse(fs.readFileSync(path.join(older, 'manifest.json'), 'utf8')), way = path.relative(fresh, older).replaceAll('\\', '/') + '/';
if (process.argv.includes('--pictures')) M.pictures = { ...M.pictures, ...O.pictures };
const same = (f) => { const [a, b] = [older, fresh].map((d) => path.join(d, f)); return !fs.existsSync(b) || fs.existsSync(a) && fs.readFileSync(a).equals(fs.readFileSync(b)); }, kept = new Set(['manifest.json']);
const go = (x) => { for (const [key, v] of Object.entries(x)) if (v && typeof v === 'object') go(v); else if (['file', 'small', 'gain', 'upright'].includes(key) && typeof v === 'string' && !v.startsWith('../')) { if (same(v)) { if (!fs.existsSync(path.join(older, v))) throw new Error(`${v} is nowhere`); x[key] = way + v; } else kept.add(v); } };
go(M.zones); go(M.pictures); go(M.sheen); go(M.touch); fs.writeFileSync(file, JSON.stringify(M));
for (const f of fs.readdirSync(fresh, { recursive: true, withFileTypes: true })) if (f.isFile()) { const full = path.join(f.parentPath, f.name), name = path.relative(fresh, full).replaceAll('\\', '/'); if (!kept.has(name)) fs.rmSync(full); }
for (const d of ['pic', 'models', 'loose']) { const full = path.join(fresh, d); if (fs.existsSync(full) && !fs.readdirSync(full).length) fs.rmdirSync(full); }
console.log(kept.size, 'files of its own'); 

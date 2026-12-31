// HOT SEAT: the two beads at the hips, byte for byte as the published seat's package has them (assets/studio-motion/seat-mk7-20270118), in a file of their own: the package itself is 1.2 MB and the game needs nothing else of it.
//   node tools/studio-play-20270119/seat-bead.mjs [--check]
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
const ROOT = new URL('../../', import.meta.url), FROM = new URL('assets/studio-motion/seat-mk7-20270118/', ROOT), TO = new URL('assets/play/20270204/seat/', ROOT), SIZE = { uint16: 2, uint32: 4, float32: 4 };
const manifest = JSON.parse(readFileSync(new URL(readdirSync(FROM).find((f) => f.startsWith('manifest.')), FROM))), raw = gunzipSync(readFileSync(new URL(manifest.buffers.geometry.url, FROM)));
const parts = [], beads = {}; let at = 0;
for (const side of ['left', 'right']) { const { geometry } = manifest.nodes.find((n) => n.name === `Hip bead, ${side}`); beads[side] = {}; for (const name of ['position', 'normal', 'uv', 'index']) { const d = geometry[name], from = d.byteOffset || 0, long = d.count * (d.itemSize || 1) * SIZE[d.componentType || 'float32'], fill = (4 - at % 4) % 4; if (fill) { parts.push(Buffer.alloc(fill)); at += fill; } beads[side][name] = { ...d, byteOffset: at }; parts.push(raw.subarray(from, from + long)); at += long; } }
const zipped = gzipSync(Buffer.concat(parts), { level: 9 }), name = `hip-bead.${createHash('sha256').update(zipped).digest('hex').slice(0, 16)}.bin.gz`, about = `${JSON.stringify({ file: name, bytes: at, beads })}\n`;
if (process.argv.includes('--check')) { const was = JSON.parse(readFileSync(new URL('seat.json', TO))), old = gunzipSync(readFileSync(new URL(was.file, TO))); if (Buffer.compare(old, Buffer.concat(parts)) || JSON.stringify(was.beads) !== JSON.stringify(beads)) throw new Error('The beads are not the published ones.'); console.log('the same'); }
else { writeFileSync(new URL(name, TO), zipped); writeFileSync(new URL('seat.json', TO), about); console.log(name, zipped.length, about.length); }

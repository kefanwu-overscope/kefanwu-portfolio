// The welding jig's file with its chassis tubes in the tour's neutral steel (they were a little blue). The meshes are the published file's own bytes; only the
// colour of the material "jig-steel" changes. node tools/steering-realism-20270118/jig-steel.mjs [--check]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const root = new URL('../../assets/model-tour/', import.meta.url), at = (path) => fileURLToPath(new URL(path, root));
const FROM = 'steering-jig-20270115/steering-jig.glb.gz', TO = 'steering-jig-20270118/steering-jig.glb.gz';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = readFileSync(at(FROM)), glb = gunzipSync(source), length = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + length)), rest = glb.subarray(20 + length);
json.materials.find(({ name }) => name === 'jig-steel').pbrMetallicRoughness.baseColorFactor = [0.264, 0.264, 0.264, 1];
let text = Buffer.from(JSON.stringify(json)); while (text.length % 4) text = Buffer.concat([text, Buffer.from(' ')]);
const head = Buffer.from(glb.subarray(0, 20)); head.writeUInt32LE(20 + text.length + rest.length, 8); head.writeUInt32LE(text.length, 12);
const built = Buffer.concat([head, text, rest]);
if (process.argv.includes('--check')) {
  if (!gunzipSync(readFileSync(at(TO))).equals(built)) throw new Error('the jig on disk is not this script\'s');
  console.log('jig ok');
} else {
  const bytes = gzipSync(built, { level: 9 }), before = JSON.parse(readFileSync(at('steering-jig-20270115/provenance.json')));
  mkdirSync(at('steering-jig-20270118/'), { recursive: true }); writeFileSync(at(TO), bytes);
  writeFileSync(at('steering-jig-20270118/provenance.json'), `${JSON.stringify({ ...before, recoloured: { from: `assets/model-tour/${FROM}`, fromSha256: sha(source), sha256: sha(bytes), change: 'material jig-steel to linear 0.264 grey, neutral as the parts in the photographs; meshes unchanged' } }, null, 2)}\n`);
  console.log(TO, bytes.length, sha(bytes));
}

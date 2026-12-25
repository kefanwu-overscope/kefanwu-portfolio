'use strict';
// The clearance gate of the strip, the spool and the three bodies: tools/model-tour/clearance-motion.cjs --vine as it is, every part of every pose
// against every other, on the sample's own data module (project-model-tour-vineRobot-spool-20261223.js), with its own working contacts and its own
// positive controls. That file is read and run, not copied; what is changed in it on the way is written out below, and a change that no longer finds its place stops the run.
//   node tools/model-tour/vine-spool/clearance.cjs [--beat <id>] [--fps 30] [--out <dir>] [--phone]
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.resolve(__dirname, '../clearance-motion.cjs');
// What touches because it is held, sewn, or lies on it. Everything else must stay clear, the strip off the guide shaft and the pack off the spool's flanges too.
const WORK = [
  // the bodies on what they are drawn over, the clear band that holds one, the screws in the two blue converters' flanges
  ['tour-reel-round', 'mat_aero_part_5'], ['tour-reel-round', 'outlet_band'], ['tour-reel-chamber', 'tour-reel-chamber-converter'], ['tour-reel-chamber', 'tour-reel-chamber-band'],
  ['converter_screws', 'tour-reel-chamber-converter'], ['converter_screws', 'tour-reel-bamboo-converter'],
  // one film drawn as two parts, where the second takes over from the first
  ['tour-reel-flat-round', 'tour-reel-round'], ['tour-reel-chamber', 'tour-reel-flat-chamber'], ['tour-reel-bamboo', 'tour-reel-bamboo-tape'],
  // the strip sewn to each body's inner end
  ['tour-reel-flat-round', 'tour-reel-strip-round'], ['tour-reel-round', 'tour-reel-strip-round'], ['tour-reel-flat-chamber', 'tour-reel-strip-chamber'], ['tour-reel-chamber', 'tour-reel-strip-chamber'], ['tour-reel-bamboo-tape', 'tour-reel-strip-bamboo'], ['tour-reel-bamboo', 'tour-reel-strip-bamboo'],
  // the rods on the tube under the cloth that holds them, on the body and folded into the tape
  ['tour-reel-bamboo', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo-cloth', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo', 'tour-reel-bamboo-cloth'], ['tour-reel-bamboo-tape', 'tour-reel-bamboo-rods'], ['tour-reel-bamboo-cloth', 'tour-reel-bamboo-tape'],
];
// { beat, time, part moved, shift (source units), hits: a part it must then touch }
const CONTROLS = [
  { beat: 'spool', time: 0.6, part: 'tour-reel-strip-round', shift: [0, -0.05, 0], hits: 'mat_aero_part_2' },
  { beat: 'spool', time: 4.25, part: 'tour-reel-flat-round', shift: [0, -0.06, 0], hits: 'mat_aero_part_2' },
  { beat: 'three-bodies', time: 13.6, part: 'tour-reel-bamboo-tape', shift: [0, 0, 0.42], hits: 'mat_printed_part_35' },
  { beat: 'three-bodies', time: 13.6, part: 'tour-reel-bamboo-rods', shift: [0, 0, 0.3], hits: 'mat_brass_part_0' },
  { beat: 'three-bodies', time: 13.6, part: 'tour-reel-bamboo-tape', shift: [0, 0.2, 0], hits: 'tour-reel-bamboo-converter' },
];
const change = [
  ["load('project-model-tour-vineRobot-20261223.js')", "load('project-model-tour-vineRobot-spool-20261223.js')"],
  ['const VINE_WORK = new Set([', `const VINE_WORK = new Set([...${JSON.stringify(WORK)},`],
  [/const VINE_CONTROLS = \[[\s\S]*?\n\];/, `const VINE_CONTROLS = ${JSON.stringify(CONTROLS)};`],
  // (at rest: the robot as it stands on the cover, which is the sample's own end, with none of the parts here)
  ['const rest = new Set(contactsAt(0)', 'const rest = new Set(contactsAt(timeline.duration - 0.2)'],
];
let source = fs.readFileSync(file, 'utf8');
for (const [from, to] of change) { const next = source.replace(from, () => to); if (next === source) throw new Error(`clearance-motion.cjs: ${String(from).slice(0, 60)} is not there as expected.`); source = next; }
process.argv.push('--vine');
const run = new Module(file, module); run.filename = file; run.paths = Module._nodeModulePaths(path.dirname(file)); run._compile(source, file);

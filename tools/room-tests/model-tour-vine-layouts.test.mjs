// The vine robot's new tour reads the window's shape once, when it loads, and gives a phone, an upright window and a very wide one their own distances and lanes
// (LAYOUT, project-model-tour-vineRobot-20261223.js). The tour's own test and the one that follows the fabrics over the bench run here again in each of those layouts, each in a process of its own.
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const file = (name) => fileURLToPath(new URL(name, import.meta.url)), WINDOW = new URL('./vine-window.mjs', import.meta.url).href;
const run = (size, name) => new Promise((done, fail) => {
  const { NODE_TEST_CONTEXT: unused, ...env } = process.env;
  const child = spawn(process.execPath, ['--import', WINDOW, file(name)], { env: { ...env, VINE_WINDOW: size } }); let said = '';
  child.stdout.on('data', (part) => { said += part; }); child.stderr.on('data', (part) => { said += part; }); child.on('error', fail); child.on('close', (code) => done({ code, said }));
});
const LAYOUTS = { '390x844': 'a phone', '1000x1100': 'an upright window, its words beside the picture', '844x390': 'a phone on its side', '2560x1080': 'a very wide window' };
for (const [size, what] of Object.entries(LAYOUTS)) test(`${size}, ${what}: the tour's own checks hold`, async () => {
  for (const name of ['model-tour-vine-tour.test.mjs', 'model-tour-vine-bamboo.test.mjs']) {
    const { code, said } = await run(size, name); assert.equal(code, 0, `${name} at ${size}\n${said.split('\n').filter((line) => /not ok|✖|Error/.test(line)).join('\n')}`);
  }
});

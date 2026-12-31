// Renders play/20270203/race-motor.js in Chrome's offline audio context, through audio.js as in a game, and writes WAV files. No loudspeaker, no picture.
//   PLAYWRIGHT_MODULE=... node motor-render.cjs <folder> <run.json> [more.json ...]
// A run: { top, fps, frames: [ what drive.set() gets ], cues: [[seconds, word, { gain, rate }]] }, as motor-runs.mjs writes them. MODULE=... another file in place of race-motor.js.
const fs = require('node:fs'), path = require('node:path'), { bench } = require('../play-tests/browser.cjs'), RATE = 48000;
// runs in the page
async function sound({ run, RATE, file }) {
  const { createAudio } = await import('/play/20270203/audio.js'), { motor, CUES } = await import(file), { top, fps = 60, frames, cues = [] } = run, seconds = frames.length / fps, context = new OfflineAudioContext(2, Math.round(seconds * RATE), RATE); context.resume = context.resume.bind(context);
  const audio = createAudio({ context, on: true }); audio.cues(CUES); const drive = audio.voice(motor({ top })), words = [...cues].sort((a, b) => a[0] - b[0]); let next = 0, cost = 0;
  const now = (k) => { const at = performance.now(); if (frames[k] !== null) drive.set(frames[k]); cost += performance.now() - at; while (next < words.length && words[next][0] * fps <= k) { const [, word, given] = words[next++]; audio.cue(word, given); } };
  now(0); for (let k = 1; k < frames.length; k++) context.suspend(k / fps).then(() => { now(k); context.resume(); });
  const at = performance.now(), made = await context.startRendering(), took = performance.now() - at, L = made.getChannelData(0), R = made.getChannelData(1), x = new Int16Array(2 * L.length); let peak = 0;
  for (let i = 0; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); x[2 * i] = 32767 * Math.max(-1, Math.min(1, L[i])); x[2 * i + 1] = 32767 * Math.max(-1, Math.min(1, R[i])); }
  const bytes = new Uint8Array(x.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { peak, took, seconds, set: cost / frames.length, pcm: btoa(text) };
}
function wav(pcm) { const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40); return Buffer.concat([head, pcm]); }
module.exports = { sound, wav, RATE };
if (require.main === module) (async () => {
  const [folder, ...files] = process.argv.slice(2), lab = await bench(); fs.mkdirSync(folder, { recursive: true });
  try {
    const page = await lab.open('', { path: '404.html' }); page.setDefaultTimeout(0);
    for (const file of files) { const run = JSON.parse(fs.readFileSync(file, 'utf8')), made = await page.evaluate(sound, { run, RATE, file: process.env.MODULE || '/play/20270203/race-motor.js' }), out = path.join(folder, path.basename(file, '.json') + '.wav'); fs.writeFileSync(out, wav(Buffer.from(made.pcm, 'base64'))); console.log(out, `${made.seconds.toFixed(1)} s, peak ${made.peak.toFixed(3)}, worked out in ${(made.took / 1000).toFixed(1)} s, one set() ${(1000 * made.set).toFixed(0)} us`); }
    if (page.errors.length) { console.log('errors', page.errors); process.exitCode = 1; }
  } finally { await lab.close(); }
})().catch((error) => { console.error(error); process.exit(1); });

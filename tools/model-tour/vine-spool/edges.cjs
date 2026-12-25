'use strict';
// Is anything of the robot cut off by the picture's edge while it stands there? Draws the strip-and-spool sample in the real page at each size
// and looks along the four edges of the stage, words hidden:
//   node tools/model-tour/vine-spool/edges.cjs [--fps 6] [sizes, default 768x1024 390x844 1486x750 1440x900]
// Parts are carried in and out over the edge (a converter with its body and strip, the reinforcement): there it may touch, and must be seen to
// at least once, or the check looks at nothing. At every other time the nearest thing must stay ROOM px away. Needs PLAYWRIGHT_MODULE and Chrome.
const path = require('path'), { pathToFileURL } = require('url'), { open } = require('./shoot.cjs');
const ROOT = path.resolve(__dirname, '../../..'), args = process.argv.slice(2), at = args.indexOf('--fps'), FPS = at < 0 ? 6 : Number(args.splice(at, 2)[1]);
const SIZES = args.length ? args : ['768x1024', '390x844', '1486x750', '1440x900'], ROOM = 3;
(async () => {
  const load = (file) => import(pathToFileURL(path.join(ROOT, file)).href);
  const { TOUR } = await load('project-model-tour-vineRobot-spool-20261223.js'), { buildTimeline, channelAt } = await load('project-model-tour-20261221.js');
  const timeline = buildTimeline(TOUR), channel = (t, name) => channelAt(timeline, t, name);
  const carried = (t) => { const off = channel(t, 'off'), frame = channel(t, 'frame'); return off > 0 || (frame > 0 && frame < 0.999); };
  let pass = true;
  for (const size of SIZES) {
    const { page, beats, seek, frames, close } = await open(size);
    try {
      await page.addStyleTag({ content: '.tour-caption { visibility: hidden !important; }' });
      const clip = await page.evaluate(() => { const box = document.querySelector('.tour-stage').getBoundingClientRect(), y = Math.max(document.querySelector('header')?.getBoundingClientRect().bottom || 0, box.top); return { x: Math.max(0, box.left), y: Math.ceil(y) + 1, width: Math.min(document.documentElement.clientWidth, box.right) - Math.max(0, box.left), height: Math.floor(Math.min(innerHeight, box.bottom) - y) - 2 }; });
      const near = { left: [1e9], right: [1e9], top: [1e9], bottom: [1e9] }, bad = []; let over = 0, count = 0;
      for (let t = 0; t < beats.at(-1).start - 0.01; t += 1 / FPS) {
        await seek(t + 1e-4); await frames(2);
        const shot = (await page.screenshot({ type: 'png', scale: 'css', clip })).toString('base64');
        const room = await page.evaluate(async (data) => {
          const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), { width, height } = picture, canvas = new OffscreenCanvas(width, height), context = canvas.getContext('2d', { willReadFrequently: true });
          context.drawImage(picture, 0, 0); const { data: pixel } = context.getImageData(0, 0, width, height); let left = width, right = width, top = height, bottom = height;
          for (let y = 0, k = 0; y < height; y++) for (let x = 0; x < width; x++, k += 4) if (Math.min(pixel[k], pixel[k + 1], pixel[k + 2]) < 229) { left = Math.min(left, x); right = Math.min(right, width - 1 - x); top = Math.min(top, y); bottom = Math.min(bottom, height - 1 - y); }
          return { left, right, top, bottom };
        }, shot);
        count++;
        if (carried(t)) { if (Math.min(...Object.values(room)) < 1) over++; continue; }
        for (const [side, px] of Object.entries(room)) { if (px < near[side][0]) near[side] = [px, Number(t.toFixed(2))]; if (px < ROOM) bad.push(`${side} ${t.toFixed(2)} s`); }
      }
      const good = !bad.length && over > 0; pass &&= good;
      console.log(JSON.stringify({ size, stage: [clip.width, clip.height], pictures: count, nearestPxAtSeconds: near, cutOff: bad, carriedOverTheEdge: over, pass: good }));
    } finally { await close(); }
  }
  if (!pass) process.exitCode = 1;
})().catch((error) => { console.error(error); process.exitCode = 1; });

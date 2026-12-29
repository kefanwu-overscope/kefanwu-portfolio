// Which tours cut something off at the edge of the stage, where, and for how long.
//   node edges.cjs <root> <width>x<height> [key ...]
// Prints every cut it sees, and an entry's edge line for those over CUT percent. Run it at 1440x900 and at 390x844 and join the two.
// Looks at the canvas's edge rows and columns three times a beat, with the page's captions and lines hidden.
const path = require('path'), { serve, chrome } = require('./serve.cjs');
const CUT = 15; // (percent of the edge covered)
(async () => {
  const [root, size, ...named] = process.argv.slice(2), [w, h] = size.split('x').map(Number), site = await serve(path.resolve(root)), browser = await chrome();
  const keys = named.length ? named : ['steering', 'vineRobot', 'brakeSim', 'jacket', 'scanner', 'javelin', 'materialTest', 'aura', 'carbonSeat', 'seat', 'lineFollower', 'pool', 'telecaster', 'education', 'ftc'];
  for (const key of keys) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(`${site.url}/case-study.html?project=${key}&stage=no-edge`);
    try { await page.waitForFunction(() => window.__caseTour?.timeline && window.__caseTourRender?.getState().frames.renders > 0, null, { timeout: 90000 }); } catch { console.log(key, 'no tour'); await page.close(); continue; }
    await page.evaluate(() => { window.__caseTour.pause(); });
    await page.addStyleTag({ content: 'body * { visibility: hidden !important } .tour-stage canvas { visibility: visible !important }' });
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end }))), out = [];
    for (const { id, start, end } of beats) {
      const seen = {};
      const times = [0.15, 0.5, 0.85].map((f) => start + f * (end - start));
      for (const t of times) {
        await page.evaluate((at) => { window.__caseTour.seekTime(at); window.__caseTour.pause(); }, t);
        await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(150);
        const box = await page.evaluate(() => { const r = document.querySelector('.tour-stage canvas').getBoundingClientRect(); return { x: Math.max(0, r.left), y: r.top + scrollY, width: Math.min(innerWidth, r.right) - Math.max(0, r.left), height: r.height }; });
        const shot = (await page.screenshot({ clip: box, fullPage: true })).toString('base64');
        const sides = await page.evaluate(async (data) => {
          const map = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(map.width, map.height), g = c.getContext('2d');
          g.drawImage(map, 0, 0);
          const share = (x, y, ww, hh) => { const d = g.getImageData(x, y, ww, hh).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.min(d[i], d[i + 1], d[i + 2]) < 248) n += 1; return n / (d.length / 4); };
          return { top: share(0, 2, map.width, 1), bottom: share(0, map.height - 3, map.width, 1), left: share(2, 0, 1, map.height), right: share(map.width - 3, 0, 1, map.height) };
        }, shot);
        for (const [side, share] of Object.entries(sides)) if (share > 0.004) seen[side] = Math.max(seen[side] || 0, share);
      }
      const words = Object.entries(seen).map(([side, share]) => `${side} ${Math.round(share * 100)}%`);
      if (words.length) out.push(`${id}: ${words.join(', ')}`);
    }
    console.log(key.padEnd(13), out.join(' | ') || 'nothing');
    // (as an entry's edge: top and bottom only, where what is cut is not the window's own edge, and from CUT on: at 6% the fade melted a wheel)
    const cut = out.map((line) => line.split(': ')).map(([id, words]) => [id, ['top', 'bottom'].filter((side) => Number(words.match(new RegExp(`${side} (\\d+)%`))?.[1] || 0) >= CUT).join(' ')]).filter(([, sides]) => sides);
    if (cut.length) console.log(`  edge: { top: 80, bottom: 80, beats: { ${cut.map(([id, sides]) => `'${id}': '${sides}'`).join(', ')} } }`);
    await page.close();
  }
  await browser.close(); site.close();
})().catch((error) => { console.error(error); process.exit(1); });

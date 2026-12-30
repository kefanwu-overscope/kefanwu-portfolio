// The interface layer over the hall's first view. node overlay.cjs <look folder> <folder with wide.jpg, phone.jpg and *-steering.json> <out folder>
// Two changes to the layer as it is, because this hall carries lit names itself: the drawn SLALOM plate is hidden (the real panel shows), and the hall is dimmed half as much.
const path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), [look, from, out] = process.argv.slice(2), { serve } = require(path.join(look, 'serve.cjs'));
(async () => {
  const { server, origin } = await serve({ '/hall/': path.resolve(from) }), browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [name, width, height, more] of [['wide', 1440, 900, ''], ['phone', 390, 844, '&pointer=0']]) {
      const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e))); page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
      await page.goto(`${origin}/tools/studio-play-20270119/look/look.html?screen=hall&bg=/hall/${name}.jpg&at=/hall/${name}-steering.json&sign=0${more}`); await page.waitForFunction(() => window.__ready, null, { timeout: 15000 });
      await page.addStyleTag({ content: '.hall-machine .play-marquee { opacity: 0 } .hall-dim { opacity: .5 }' }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(out, `with-interface-${name}.jpg`), type: 'jpeg', quality: 90 }); console.log(name, 'done');
    }
  } finally { await browser.close(); server.close(); }
})();

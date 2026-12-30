// Background pictures of the race for the mock-ups, from a snapshot of the race pair's own bench (branch play-racelook).
// node shoot-race.cjs <snapshot folder> <out folder> <plan.json>    plan: [{ name, size: [w, h, scale], shot: {...}, eye: { out, side, up, at: [along, side, up], fov } }]
const fs = require('node:fs'), path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), { serve } = require('./serve.cjs');
const [snap, out, planFile] = process.argv.slice(2).map((p) => path.resolve(p)), plan = JSON.parse(fs.readFileSync(planFile, 'utf8')); fs.mkdirSync(out, { recursive: true });
(async () => {
  const { server, origin } = await serve({ '/play/': path.join(snap, 'play'), '/tools/studio-play-20270119/race': path.join(snap, 'none'), '/bench/': path.join(snap, 'tools/studio-play-20270119'), '/tools/': path.join(snap, 'tools') });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    let page, now = '';
    for (const p of plan) {
      const [width, height, deviceScaleFactor = 1] = p.size, key = p.size.join();
      if (key !== now) {
        if (page) await page.context().close();
        page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage(); now = key;
        page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
        await page.goto(`${origin}/tools/studio-play-20270119/race-look.html?course=slalom&heat=0.05`);
        await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.addStyleTag({ content: '#say{display:none}' });
      }
      await page.evaluate(async ({ shot, eye }) => {
        const b = window.__bench; await b.shot(shot || {});
        if (!eye) return;
        const { camera, state, world, renderer } = b, fx = Math.sin(state.heading), fz = Math.cos(state.heading), put = (along, side, up) => [state.x + fx * along - fz * side, up, state.z + fz * along + fx * side];
        camera.fov = eye.fov || 34; camera.position.set(...put(eye.out, eye.side, eye.up)); camera.lookAt(...put(...eye.at)); camera.updateProjectionMatrix();
        if (eye.shift) { camera.setViewOffset(innerWidth, innerHeight, eye.shift[0] * innerWidth, eye.shift[1] * innerHeight, innerWidth, innerHeight); }
        camera.updateMatrixWorld(); b.car.setDetail(true); world.update(state, camera, 0); renderer.render(world.scene, camera); renderer.render(world.scene, camera); renderer.getContext().finish(); camera.clearViewOffset();
      }, { shot: p.shot, eye: p.eye });
      await page.screenshot({ path: path.join(out, `${p.name}.jpg`), type: 'jpeg', quality: 93 }); console.log(p.name);
    }
  } finally { await browser.close(); server.close(); }
})();

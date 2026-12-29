// What a tour's stage costs, frame by frame: the tour plays by itself and every drawn frame's wait is written down.
//   node frames.cjs <root> <key> <width>x<height>@<density> <cpu slowdown> <seconds> [stage=<as in the address>] [from=<seconds>]
// Prints the frame interval (the screen's own rate is its floor), and for the callbacks that draw a picture the script's time and the graphics
// card's (EXT_disjoint_timer_query_webgl2, their own commands only), median and 95th percentile. Run it alone: other work is in it.
const path = require('path'), { serve, chrome } = require('./serve.cjs');
(async () => {
  const [root, key, size, slow, seconds, ...rest] = process.argv.slice(2), [, w, h, density] = size.match(/(\d+)x(\d+)@([\d.]+)/).map(Number);
  const option = (name) => rest.find((word) => word.startsWith(`${name}=`))?.slice(name.length + 1), stage = option('stage'), from = Number(option('from') || 1.6);
  const site = await serve(path.resolve(root)), browser = await chrome(), phone = w < 768;
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: density, isMobile: phone, hasTouch: phone });
  await page.addInitScript(() => {
    const own = HTMLCanvasElement.prototype.getContext, measure = window.__measure = { on: false, script: [], gpu: [], open: [] };
    HTMLCanvasElement.prototype.getContext = function (type, ...more) { const gl = own.call(this, type, ...more); if (type === 'webgl2' && gl && this.closest?.('.tour-stage')) { window.__gl = gl; measure.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } return gl; };
    const next = window.requestAnimationFrame.bind(window), pictures = () => window.__caseTourRender?.getState().frames.renders || 0;
    window.requestAnimationFrame = (call) => next((now) => {
      if (!measure.on) return call(now);
      const gl = window.__gl, { ext } = measure, before = pictures();
      for (let i = measure.open.length - 1; ext && i >= 0; i--) if (gl.getQueryParameter(measure.open[i], gl.QUERY_RESULT_AVAILABLE)) { const time = gl.getQueryParameter(measure.open[i], gl.QUERY_RESULT) / 1e6; if (time > 0.02) measure.gpu.push(time); gl.deleteQuery(measure.open[i]); measure.open.splice(i, 1); }
      const query = ext && gl.createQuery(); if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      const start = performance.now(); call(now); const time = performance.now() - start;
      if (query) { gl.endQuery(ext.TIME_ELAPSED_EXT); measure.open.push(query); }
      if (pictures() > before) measure.script.push(time);
    });
  });
  await page.goto(`${site.url}/case-study.html?project=${key}${stage ? `&stage=${stage}` : ''}`);
  await page.waitForFunction(() => window.__caseTour?.timeline && window.__caseTourRender?.getState().frames.renders > 0, null, { timeout: 90000 });
  await page.evaluate(() => window.__caseTour.pause());
  await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate: Number(slow) });
  const result = await page.evaluate(async ([start, length]) => {
    window.__caseTour.seekTime(start); window.__caseTour.play();
    await new Promise((done) => setTimeout(done, 400));
    window.__measure.on = true;
    const gaps = [], drawn = window.__caseTourRender.getState().frames.renders, t0 = performance.now(); let last = null;
    await new Promise((done) => {
      const tick = (now) => {
        if (last !== null) gaps.push(now - last); last = now;
        if (performance.now() - t0 < length * 1000) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
    const at = (list, f) => { const own = [...list].sort((a, b) => a - b); return own.length ? own[Math.min(own.length - 1, Math.floor(f * own.length))] : null; }, c = document.querySelector('.tour-stage canvas');
    return { canvas: `${c.width}x${c.height}`, frames: gaps.length, renders: window.__caseTourRender.getState().frames.renders - drawn, median: at(gaps, 0.5), p95: at(gaps, 0.95), over20: gaps.filter((g) => g > 20).length / gaps.length, over34: gaps.filter((g) => g > 34).length / gaps.length,
      gpuMedian: at(window.__measure.gpu, 0.5), gpu95: at(window.__measure.gpu, 0.95), script: at(window.__measure.script, 0.5), script95: at(window.__measure.script, 0.95), stage: window.__caseTourRender.stageState?.()?.occlusion || null };
  }, [from, Number(seconds)]);
  const f = (value) => (value === null ? '-' : value.toFixed(1));
  console.log(`${key} ${size} cpu/${slow} ${stage || 'on'}: canvas ${result.canvas}, ${result.renders} pictures in ${result.frames} frames, interval ${f(result.median)} / 95% ${f(result.p95)} ms, over 20 ms ${(100 * result.over20).toFixed(1)}%, over 34 ms ${(100 * result.over34).toFixed(1)}%, script ${result.script?.toFixed(2)} / 95% ${result.script95?.toFixed(2)} ms, graphics ${result.gpuMedian?.toFixed(2)} / 95% ${result.gpu95?.toFixed(2)} ms${result.stage ? `, shade ${result.stage.amount.toFixed(2)} at ${result.stage.size.join('x')}, watch ${JSON.stringify(result.stage.watch)}` : ''}`);
  await browser.close(); site.close();
})().catch((error) => { console.error(error); process.exit(1); });

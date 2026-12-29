// Pictures of a tour's stage, paused at a fraction of a beat, for comparing stages (project-tour-stage-20270118.js) and commits.
//   node shots.cjs <root> <out folder> <width>x<height>@<density> [rev=<commit>] [exact] [canvas] [stage=off] [try=<file.json>] key:beat:fraction ...
// rev: the page's own files (js, css, html) as they were at a commit. stage: as in the page's address (off, no-light, no-occlusion, no-edge).
// try: { "<variant>": { "<key>": { an entry as in STAGES, over the one in the file } }, ... }: every variant is drawn in one run, without touching the stage file.
// exact: for proofs that two versions draw the same: the canvas's viewport is pinned (three floors it after a render target and rounds it
//   after a resize, so by which of the two came last a picture is one pixel narrower), and every beat is reached from the tour's start
//   (the light's surroundings are rebuilt in steps on the way). Without it one version differs from itself from run to run.
// canvas: the drawn picture alone, without captions, labels and the soft edge (a caption still coming in is not the same twice).
// beat "*": every beat, with fractions by commas (telecaster:*:0.4,0.8). A picture is called <key>-<beat>-<percent>-<width>[-<variant>].png.
const fs = require('fs'), path = require('path'), { serve, chrome } = require('./serve.cjs');
(async () => {
  const [root, out, size, ...rest] = process.argv.slice(2), options = {}, jobs = [];
  for (const word of rest) { const [, name, value] = word.match(/^(rev|stage|try|exact|canvas)(?:=(.*))?$/) || []; if (name) options[name] = value ?? true; else jobs.push(word.split(':')); }
  const [, w, h, density] = size.match(/(\d+)x(\d+)@([\d.]+)/).map(Number), tries = options.try ? JSON.parse(fs.readFileSync(options.try, 'utf8')) : { '': null };
  fs.mkdirSync(out, { recursive: true });
  const site = await serve(path.resolve(root), options.rev), browser = await chrome(), byKey = {};
  for (const [key, beat, at] of jobs) (byKey[key] ||= []).push([beat, at]);
  const runs = Object.entries(tries).flatMap(([variant, stages]) => Object.entries(byKey).map(([key, list]) => ({ variant, stages, key, list })));
  async function run({ variant, stages, key, list }) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: density }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/X4122/.test(m.text()) && errors.push(m.text().slice(0, 1500)));
    if (stages) await page.route(/project-tour-stage-20270118\.js/, async (route) => {
      const text = fs.readFileSync(path.join(root, 'project-tour-stage-20270118.js'), 'utf8').replace('stages = STAGES,', `stages = Object.fromEntries(Object.entries({ ...STAGES, ...${JSON.stringify(stages)} }).map(([key, own]) => [key, { ...STAGES[key], ...own }])),`);
      await route.fulfill({ contentType: 'text/javascript', body: text });
    });
    if (options.exact) await page.addInitScript(() => {
      const own = WebGL2RenderingContext.prototype.viewport;
      WebGL2RenderingContext.prototype.viewport = function (x, y, width, height) { const { width: w, height: h } = this.canvas; const near = Math.abs(w - width) < 2 && Math.abs(h - height) < 2; own.call(this, x, y, near ? w : width, near ? h : height); };
    });
    await page.goto(`${site.url}/case-study.html?project=${key}${options.stage ? `&stage=${options.stage}` : ''}`);
    await page.waitForFunction(() => window.__caseTour?.timeline && window.__caseTourRender?.getState().frames.renders > 0, null, { timeout: 90000 });
    if (options.canvas) await page.addStyleTag({ content: 'body * { visibility: hidden !important } .tour-stage canvas { visibility: visible !important }' });
    await page.waitForTimeout(1500);
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
    const wanted = list.flatMap(([beat, at]) => (beat === '*' ? beats.map(({ id }) => id) : [beat]).flatMap((id) => String(at).split(',').map((f) => [id, Number(f)])));
    for (const [id, f] of wanted) {
      const beat = beats.find((own) => own.id === id);
      if (options.exact) { await page.evaluate(() => { window.__caseTour.seekTime(0); window.__caseTour.pause(); }); await page.waitForTimeout(400); }
      await page.evaluate((t) => { window.__caseTour.seekTime(t); window.__caseTour.pause(); }, beat.start + f * (beat.end - beat.start));
      await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(700);
      const clip = await page.evaluate(() => { const r = document.querySelector('.tour-frame').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top + scrollY), width: innerWidth, height: r.height }; });
      await page.screenshot({ path: path.join(out, `${key}-${id}-${Math.round(f * 100)}-${w}${variant ? `-${variant}` : ''}.png`), clip, fullPage: true });
    }
    const state = await page.evaluate(() => window.__caseTourRender.stageState?.() || null), drawn = await page.evaluate(() => { const c = document.querySelector('.tour-stage canvas'); return `${c.width}x${c.height}`; });
    console.log(key, variant || '', w, wanted.length, 'pictures', `canvas ${drawn}`, state?.finishes?.length ? `NO SUCH MATERIAL OR PART: ${JSON.stringify(state.finishes)}` : '', errors.length ? `ERRORS ${errors.slice(0, 3).join(' | ')}` : '');
    await page.close();
  }
  // (one page at a time: with more, the page's own slow-frame watch lowers the canvas's density and the pictures cannot be compared)
  for (const own of runs) await run(own);
  await browser.close(); site.close();
})().catch((error) => { console.error(error); process.exit(1); });

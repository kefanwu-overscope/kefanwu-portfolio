// Hero tagline halo regression check (aesthetic batch 1, #2 step 1 item 3).
//
// The white halo behind .hero-copy (white-home-20261011.css) must keep the tagline
// readable without washing out the car. For each viewport this check asserts:
//   1. Car lift (721px and wider): no dark photo pixel (luma < 110 in a no-halo capture)
//      is lifted by more than 20 levels by the halo box (.hero-copy::before). Phones are
//      reported only: there the tagline sits on the asphalt by design (10-22 layout).
//   2. Glyph contrast: for every word, the background in a 1-3 px ring around the
//      glyph strokes (text fill hidden, halo and text-shadow kept) is at least 4.5:1
//      against the text colour. Measured per glyph, not per line box, so a last glyph
//      on the halo's feather edge fails.
//   3. No horizontal page overflow and no console errors.
// refresh-20261120: .hero-copy is now the copy block that holds the imprint ("Leading 30
// mechanical engineers" / "Mechanical Lead · Olin Electric Motorsports") and the tagline, so each
// word is measured against its own text colour (ink, muted or body) and the glyphs are hidden on
// every descendant. The thresholds are unchanged.
//
// polish-20261222: the white plate behind the copy is gone. The photo now fades into the page through
// its own masks (home-20261120.css, "hero fade"), so check 1 alone would compare two equal pictures.
// It stays as a guard against a new plate, and these are measured as well:
//   4. Car pixels: inside the car's outline (photo coordinates) every pixel is the photo's own, within
//      MAX_CAR_DIFF levels of a capture with the photo unmasked, at every size, phones included.
//   5. The fade itself, measured with the photo swapped for a black one, so 255 minus the page is the
//      photo's strength (0-255):
//      a. along three rows of the copy block, the photo never weakens on the way to the car (a plate
//         ends in a pale edge and the photo comes back beside it): no dip over MAX_DIP;
//      b. 721px and wider: no corner. The contours of equal strength bend no tighter than MIN_RADIUS;
//      c. the photo is gone at the hero's foot (MAX_FOOT), where it used to be cut on tall wide windows;
//      d. the lower edge is level: the height at which the photo is at half strength stays within
//         MAX_FOOT_SPREAD px, across the full width on phones and from mid-nose to the right edge
//         elsewhere (left of that the sweep and the foot meet in one curve).
//   6. The name (large text, 3:1), the eyebrow and the resume link (4.5:1) are in the contrast check.
//
// Usage (no npm install; uses the Playwright that ships with the local Codex runtime):
//   node tools/hero-tests/hero-halo-20261024.cjs [--base http://localhost:4173/] [--out <dir>] [--viewports '[[820,1180]]']
// Set PLAYWRIGHT_MODULE to point at another Playwright install. Exit code 1 on failure.
const path = require('path');
const fs = require('fs');

const PLAYWRIGHT = process.env.PLAYWRIGHT_MODULE
  || 'C:/Users/oc/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(PLAYWRIGHT);

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const BASE = arg('base', 'http://localhost:4173/');
const OUT = arg('out', '');
// Required: 721/768/820/834/912/950/1024x768/1024x1366/1100. The rest cover the
// phone layout, the 721-767 band, the 901-1000 band and laptops.
const VIEWPORTS = JSON.parse(arg('viewports', JSON.stringify([
  [320, 640], [390, 844], [430, 932], [500, 900],
  [721, 1000], [732, 1000], [740, 1000], [744, 1133], [760, 1100], [768, 1024], [790, 1100], [819, 1000],
  [820, 900], [820, 1180], [834, 1194], [901, 1200], [912, 1368], [950, 1300], [960, 1200], [980, 1300],
  [1024, 768], [1024, 1366], [1100, 850], [940, 700], [1140, 900], [1180, 820], [1200, 1200], [1279, 900],
  [1280, 800], [1280, 1024], [1366, 1024], [1440, 900], [1440, 1200], [1486, 750], [1920, 1080],
  [2000, 1000], [2560, 1300], [1720, 1300], [1920, 1400], [2560, 1800],
])));
const DARK_LUMA = 110;
const MAX_LIFT = 20;
const MIN_CONTRAST = 4.5;
const MIN_LARGE = 3; // WCAG AA for large text: the name
const MAX_CAR_DIFF = 2;
const MAX_DIP = 12;
const MIN_RADIUS = 20;
const MAX_FOOT = 3;
const MAX_FOOT_SPREAD = 12;
const HERO_TEXT = '.hero .eyebrow, .hero h1, .hero-copy, .hero-actions .hero-resume';
// The car, driver and suspension in the photo's own 2200x1238 pixels
// (assets/hero-fsae-context-20261022/provenance.json, the band mask's hull).
const CAR = [[1462, 372], [1512, 374], [1586, 556], [1662, 636], [1722, 650], [1782, 686], [1794, 760], [1788, 818],
  [1700, 830], [1566, 862], [1506, 948], [1300, 958], [1150, 938], [918, 928], [882, 882], [900, 790], [958, 732],
  [1100, 668], [1296, 606], [1384, 512], [1416, 488]];
const UNMASKED = `.white-home .hero-media .hero-photo-background{opacity:1!important;filter:none!important;mask-image:none!important;-webkit-mask-image:none!important}
  .white-home .hero-media .hero-subject{display:none!important}`;

// Runs in the analyser page. E: photo with its masks, F: photo unmasked, G: a black photo with the masks.
async function measureFade({ E, F, G, info, CAR, mobile }) {
  const load = async (s) => {
    const im = new Image(); im.src = `data:image/png;base64,${s}`; await im.decode();
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, cv.width, cv.height);
  };
  const [e, f, g] = await Promise.all([load(E), load(F), load(G)]);
  const W = e.width, H = e.height, [x0, y0, x1, y1] = info.media;
  // object-fit: cover, so photo pixel (px, py) sits at (ox + px * s, oy + py * s).
  const s = Math.max((x1 - x0) / 2200, (y1 - y0) / 1238), ox = x0 + info.position[0] * (x1 - x0 - 2200 * s), oy = y0 + info.position[1] * (y1 - y0 - 1238 * s);
  const top = Math.max(Math.ceil(info.header) + 1, Math.ceil(info.hero[1])), right = Math.floor(info.hero[2]), bottom = Math.min(H, Math.round(info.hero[3]));
  // 4. The car's outline.
  const cv = new OffscreenCanvas(W, H), q = cv.getContext('2d');
  q.beginPath(); CAR.forEach(([px, py], i) => q[i ? 'lineTo' : 'moveTo'](ox + px * s, oy + py * s)); q.closePath(); q.fill();
  const inside = q.getImageData(0, 0, W, H).data;
  let carPixels = 0, carOver = 0, carDiff = 0;
  for (let y = top; y < bottom; y++) for (let x = 0; x < right; x++) {
    const i = (y * W + x) * 4; if (inside[i + 3] !== 255) continue;
    const d = Math.max(Math.abs(e.data[i] - f.data[i]), Math.abs(e.data[i + 1] - f.data[i + 1]), Math.abs(e.data[i + 2] - f.data[i + 2]));
    carPixels++; if (d > 2) carOver++; if (d > carDiff) carDiff = d;
  }
  // 5. The photo's strength, 0 to 255.
  let a = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = 255 - g.data[i * 4];
  const midNose = Math.min(right, Math.round(ox + 1150 * s)), c = info.copy;
  const dips = [.15, .5, .85].map((t) => Math.round(c[1] + t * (c[3] - c[1]))).filter((y) => y < bottom - 4).map((y) => {
    let peak = 0, dip = 0; for (let x = 0; x < right; x++) { peak = Math.max(peak, a[y * W + x]); dip = Math.max(dip, peak - a[y * W + x]); } return Math.round(dip);
  });
  const foot = info.hero[3] <= H ? Math.round(Math.max(...a.subarray((bottom - 2) * W, bottom * W))) : null;
  // The lower edge: per column, the last row at half strength or more.
  const edge = []; let whole = true;
  for (let x = mobile ? 2 : midNose; x < right - 2; x++) { let y = bottom - 1; while (y > top && a[y * W + x] < 128) y--; if (y === bottom - 1) whole = false; edge.push(y); }
  const footSpread = whole && edge.length ? Math.max(...edge) - Math.min(...edge) : null;
  let slope = 0; for (let y = top; y < bottom; y++) for (let x = 0; x < right - 20; x++) slope = Math.max(slope, Math.abs(a[y * W + x + 20] - a[y * W + x]));
  // Curvature of the contours after a 9px box blur, twice; the 99.5th percentile of it, as a radius.
  const blur = (v, dx, dy) => { const o = new Float32Array(v.length); for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) { let n = 0; for (let k = -4; k <= 4; k++) n += v[(y + k * dy) * W + x + k * dx]; o[y * W + x] = n / 9; } return o; };
  for (let k = 0; k < 2; k++) a = blur(blur(a, 1, 0), 0, 1);
  const nx = new Float32Array(a.length), ny = new Float32Array(a.length), mag = new Float32Array(a.length), bends = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, gx = (a[i + 1] - a[i - 1]) / 2, gy = (a[i + W] - a[i - W]) / 2, n = Math.hypot(gx, gy); mag[i] = n; nx[i] = gx / (n + 1e-6); ny[i] = gy / (n + 1e-6); }
  for (let y = top + 14; y < bottom - 14; y++) for (let x = 14; x < right - 14; x++) { const i = y * W + x; if (mag[i] > .35) bends.push(Math.abs((nx[i + 1] - nx[i - 1] + ny[i + W] - ny[i - W]) / 2)); }
  bends.sort((p, r) => p - r);
  const radius = bends.length ? +(1 / bends[Math.floor(bends.length * .995)]).toFixed(1) : null;
  return { carPixels, carOver, carDiff, dips, foot, footSpread, slope: Math.round(slope), radius };
}

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11'] })
    .catch(() => chromium.launch({ headless: true, args: ['--use-angle=swiftshader'] }));
  const analyser = await (await browser.newContext()).newPage();
  const results = {};
  let failures = 0;
  for (const [w, h] of VIEWPORTS) {
    const tag = `${w}x${h}`;
    const mobile = w < 721;
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${BASE}${BASE.includes('?') ? '&' : '?'}halo=${Date.now()}`, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.evaluate(() => Promise.all([...document.querySelectorAll('.hero-media img')].map((i) => i.decode().catch(() => {}))));
    await page.waitForTimeout(2400);
    await page.addStyleTag({ content: '*{transition:none!important}' });
    await page.waitForTimeout(150);
    const info = await page.evaluate((HERO_TEXT) => {
      const copy = document.querySelector('.hero-copy');
      const words = [];
      for (const host of document.querySelectorAll(HERO_TEXT)) {
        const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const style = getComputedStyle(node.parentElement), size = parseFloat(style.fontSize);
          const re = /\S+/g; let m;
          while ((m = re.exec(node.data))) {
            const r = document.createRange(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
            const q = r.getBoundingClientRect();
            if (q.width < 2 || q.height < 2) continue; // screen-reader notes
            words.push({ w: m[0], copy: host === copy, box: [q.left, q.top, q.right, q.bottom], color: style.color, name: host.tagName === 'H1' && size >= 24 });
          }
        }
      }
      const lines = [];
      for (const wd of words.filter((x) => x.copy)) {
        const l = lines[lines.length - 1];
        if (l && Math.abs(l.top - wd.box[1]) < 4) { l.text += ` ${wd.w}`; l.right = Math.max(l.right, wd.box[2]); } else lines.push({ top: wd.box[1], text: wd.w, right: wd.box[2] });
      }
      const c = copy.getBoundingClientRect();
      const box = (e) => { const r = document.querySelector(e).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
      return {
        media: box('.hero-media'), hero: box('.cinematic-hero'), header: box('.site-header')[3],
        position: getComputedStyle(document.querySelector('.hero-subject')).objectPosition.split(' ').map((v) => parseFloat(v) / 100),
        words, lines: lines.map((l) => ({ text: l.text, right: Math.round(l.right) })),
        color: getComputedStyle(copy).color, copy: [c.left, c.top, c.right, c.bottom],
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    }, HERO_TEXT);
    if (OUT) await page.screenshot({ path: path.join(OUT, `${tag}-fold.png`) });
    const shot = async () => (await page.screenshot()).toString('base64');
    const D = await shot();
    await page.addStyleTag({ content: `.white-home :is(${HERO_TEXT}),.white-home :is(${HERO_TEXT}) *{color:transparent!important}` });
    await page.waitForTimeout(80);
    const A = await shot(); // background behind the glyphs: halo box + glyph text-shadow
    await page.addStyleTag({ content: '.white-home .hero-copy{text-shadow:none!important}' });
    await page.waitForTimeout(80);
    const B = await shot(); // halo box only
    await page.addStyleTag({ content: '.white-home .hero-copy::before{display:none!important}' });
    await page.waitForTimeout(80);
    const C = await shot(); // no halo
    // Checks 4 and 5: the photo alone, then unmasked, then black under the same masks.
    await page.addStyleTag({ content: '.white-home .hero-content,.white-home .site-header{visibility:hidden!important}' });
    await page.waitForTimeout(80);
    const E = await shot();
    await page.evaluate((css) => { const s = document.createElement('style'); s.id = 'halo-unmasked'; s.textContent = css; document.head.append(s); }, UNMASKED);
    await page.waitForTimeout(80);
    const F = await shot();
    await page.evaluate(async () => {
      document.getElementById('halo-unmasked').remove();
      const cv = document.createElement('canvas'); cv.width = 2200; cv.height = 1238; cv.getContext('2d').fillRect(0, 0, 2200, 1238);
      const src = cv.toDataURL('image/png');
      await Promise.all([...document.querySelectorAll('.hero-media img')].map((i) => { i.removeAttribute('srcset'); i.src = src; return i.decode(); }));
    });
    await page.waitForTimeout(120);
    const G = await shot();
    const fade = await analyser.evaluate(measureFade, { E, F, G, info, CAR, mobile });
    const m = await analyser.evaluate(async ({ D, A, B, C, words, color, copy, DARK_LUMA, MAX_LIFT, MIN_CONTRAST, MIN_LARGE }) => {
      const load = async (s) => {
        const im = new Image(); im.src = `data:image/png;base64,${s}`; await im.decode();
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
        const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, cv.width, cv.height);
      };
      const [d, a, b, c] = await Promise.all([load(D), load(A), load(B), load(C)]);
      const W = d.width, H = d.height;
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (x, i) => 0.2126 * lin(x[i]) + 0.7152 * lin(x[i + 1]) + 0.0722 * lin(x[i + 2]);
      const luma = (x, i) => 0.2126 * x[i] + 0.7152 * x[i + 1] + 0.0722 * x[i + 2];
      const lum = (c) => { const [tr, tg, tb] = c.match(/\d+/g).map(Number); return 0.2126 * lin(tr) + 0.7152 * lin(tg) + 0.0722 * lin(tb); };
      const contrast = words.map((wd) => {
        const Lt = lum(wd.color || color);
        const ratio = (v) => (v + 0.05) / (Lt + 0.05);
        const x0 = Math.floor(wd.box[0]) - 3, y0 = Math.floor(wd.box[1]), x1 = Math.ceil(wd.box[2]) + 3, y1 = Math.ceil(wd.box[3]);
        const glyph = new Set();
        for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
          const i = (y * W + x) * 4; if (L(a.data, i) - L(d.data, i) > 0.08) glyph.add(y * W + x);
        }
        const ring = new Set();
        for (const p of glyph) {
          const gx = p % W, gy = (p / W) | 0;
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
            const x = gx + dx, y = gy + dy, q = y * W + x;
            if (x >= 0 && x < W && y >= 0 && y < H && !glyph.has(q)) ring.add(q);
          }
        }
        const ls = [...ring].map((q) => L(a.data, q * 4)).sort((p, q) => p - q);
        const need = wd.name ? MIN_LARGE : MIN_CONTRAST;
        const under = ls.filter((v) => ratio(v) < need).length;
        return { w: wd.w, name: wd.name, need, min: +ratio(ls[0] ?? 1).toFixed(2), p02: +ratio(ls[Math.floor(ls.length * 0.02)] ?? 1).toFixed(2), under45: under, ring: ls.length };
      });
      const lift = (top) => {
        let dark = 0, over = 0, max = 0;
        const X0 = Math.max(0, Math.floor(copy[0] - 80)), X1 = Math.min(W, Math.ceil(copy[2] + 80));
        const Y0 = Math.max(0, Math.floor(copy[1] - 60)), Y1 = Math.min(H, Math.ceil(copy[3] + 60));
        for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
          const i = (y * W + x) * 4; const base = luma(c.data, i);
          if (base >= DARK_LUMA) continue;
          dark++; const up = luma(top.data, i) - base;
          if (up > MAX_LIFT) over++; if (up > max) max = up;
        }
        return { dark, over20: over, maxLift: Math.round(max) };
      };
      const least = (list) => list.reduce((p, q) => (q.min < p.min ? q : p), list[0]);
      const worst = least(contrast.filter((c) => !c.name)), name = least(contrast.filter((c) => c.name));
      return { contrast, worst, name, liftBox: lift(b), liftAll: lift(a) };
    }, { D, A, B, C, words: info.words, color: info.color, copy: info.copy, DARK_LUMA, MAX_LIFT, MIN_CONTRAST, MIN_LARGE });
    const problems = [];
    if (w >= 721 && m.liftBox.over20 > 0) problems.push(`halo lifts ${m.liftBox.over20} dark car pixels by >${MAX_LIFT} (max ${m.liftBox.maxLift})`);
    for (const c of m.contrast) if (c.min < c.need) problems.push(`"${c.w}" glyph-ring contrast ${c.min} < ${c.need} (${c.under45}/${c.ring} px)`);
    if (fade.carDiff > MAX_CAR_DIFF) problems.push(`car pixels differ from the photo by up to ${fade.carDiff} levels (${fade.carOver}/${fade.carPixels} px over ${MAX_CAR_DIFF})`);
    if (Math.max(...fade.dips) > MAX_DIP) problems.push(`the photo weakens on the way to the car: dips ${fade.dips} > ${MAX_DIP}`);
    if (!mobile && fade.radius < MIN_RADIUS) problems.push(`the fade has a corner: tightest radius ${fade.radius}px < ${MIN_RADIUS}`);
    if (fade.foot !== null && fade.foot > MAX_FOOT) problems.push(`the photo is cut at the hero's foot (strength ${fade.foot} > ${MAX_FOOT})`);
    if (fade.footSpread !== null && fade.footSpread > MAX_FOOT_SPREAD) problems.push(`the photo's lower edge is not level: ${fade.footSpread}px > ${MAX_FOOT_SPREAD}`);
    if (info.overflowX > 0) problems.push(`horizontal overflow ${info.overflowX}px`);
    if (errors.length) problems.push(`${errors.length} console errors`);
    failures += problems.length ? 1 : 0;
    results[tag] = { lines: info.lines, overflowX: info.overflowX, errors, ...m, fade, problems };
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${tag.padEnd(10)} lines=${JSON.stringify(info.lines.map((l) => l.text))} lift>20=${m.liftBox.over20} (max ${m.liftBox.maxLift}; incl. text-shadow ${m.liftAll.over20}) worst="${m.worst.w}" ${m.worst.min} name ${m.name.min} | car diff ${fade.carDiff} dips ${fade.dips} radius ${fade.radius} foot ${fade.foot} spread ${fade.footSpread} slope ${fade.slope}${problems.length ? `\n     ${problems.join('\n     ')}` : ''}`);
    await ctx.close();
  }
  if (OUT) fs.writeFileSync(path.join(OUT, 'hero-halo.json'), JSON.stringify(results, null, 1));
  await browser.close();
  console.log(failures ? `${failures}/${VIEWPORTS.length} viewports failed` : `all ${VIEWPORTS.length} viewports passed`);
  process.exit(failures ? 1 : 0);
})();

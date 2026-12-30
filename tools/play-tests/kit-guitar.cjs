// The guitar's own browser tests (guitar-browser.cjs) for STRING THEORY, whose guitar can only be played once it is built: a well built one is put into the
// page's store first, and Play is the game that opens.      node tools/play-tests/kit-guitar.cjs [places|covered|motion|picture|games|keys|visitor|all]      (PLAYWRIGHT_MODULE set)
const browser = require('./browser.cjs'), { good, keep } = require('./kit-browser.cjs'), { bench } = browser, part = process.argv[2] || 'all';
(async () => {
  const put = keep(await good()); browser.bench = async (...given) => { const lab = await bench(...given), { open } = lab; return Object.assign(Object.create(lab), { open: (where, size, before) => open.call(lab, /play=education/.test(where) && !/mode=/.test(where) ? `${where}&mode=free` : where, size, async (page) => { await put(page); await before?.(page); }) }); };
  process.env.KIT_BUILT = '1'; process.argv = [process.argv[0], 'guitar-browser.cjs', part, 'education']; require('./guitar-browser.cjs');
})().catch((error) => { console.error(error); process.exit(1); });

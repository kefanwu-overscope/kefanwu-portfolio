'use strict';
// One step in Chrome: opens page/stage.html, waits for what it returns, and refuses the result if anything at all went wrong on the way.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function onStage(site, query) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const trouble = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1400 }, deviceScaleFactor: 1 });
    page.on('pageerror', (error) => trouble.push(String(error)));
    page.on('console', (message) => { if (message.type() === 'error') trouble.push(message.text()); });
    page.on('requestfailed', (request) => trouble.push(`failed ${request.url()} ${request.failure()?.errorText}`));
    page.on('response', (response) => { if (response.status() >= 400) trouble.push(`${response.status()} ${response.url()}`); });
    page.on('crash', () => trouble.push('The page crashed'));
    await page.goto(`${site.origin}/__home/page/stage.html?${new URLSearchParams(query)}`);
    await page.waitForFunction(() => window.__stage, null, { timeout: 60000 }).catch(() => { throw new Error(`The stage did not start. ${trouble.join(' | ')}`); });
    const result = await page.evaluate(() => window.__stage);
    if (!result.ok) throw new Error(`${result.error}\n${trouble.join('\n')}`);
    if (trouble.length) throw new Error(`Refused, although a picture was made: ${trouble.join(' | ')}`);
    if (/swiftshader|llvmpipe|basic render/i.test(result.value.gpu)) throw new Error(`Refused: no graphics card behind this Chrome (${result.value.gpu}).`);
    return { ...result.value, chrome: browser.version() };
  } finally { await browser.close(); }
}
module.exports = { onStage };

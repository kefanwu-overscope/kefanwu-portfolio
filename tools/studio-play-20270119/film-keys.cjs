// A small picture of the arrow keys in the lower middle of a film: which of them are down. const paint = await showKeys(page); await paint(down)   down: a Set of key codes
module.exports.showKeys = async (page) => {
  await page.evaluate(() => {
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);display:grid;grid-template-columns:repeat(3,46px);gap:5px;z-index:9998;pointer-events:none;font:600 22px/46px system-ui;text-align:center';
    const keys = [['', 0], ['ArrowUp', '\u2191'], ['', 0], ['ArrowLeft', '\u2190'], ['ArrowDown', '\u2193'], ['ArrowRight', '\u2192']].map(([code, sign]) => { const one = document.createElement('div'); one.textContent = sign || ''; if (sign) one.style.cssText = 'border-radius:8px;border:2px solid #ffffffb0'; box.append(one); return [code, one]; }); document.body.append(box);
    window.__keys = (down) => { for (const [code, one] of keys) if (code) { const on = down.includes(code); one.style.background = on ? '#fff' : '#0b1118a0'; one.style.color = on ? '#0b1118' : '#ffffffd0'; } }; window.__keys([]);
  }); return (down) => page.evaluate((down) => window.__keys(down), [...down]);
};

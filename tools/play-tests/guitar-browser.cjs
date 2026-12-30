// The two guitars in one headless Chrome: does a touch give the note it touches, does the picture show the string that sounds, can both games be
// played by mouse, by fingers and by keys alone, from the start to the result and back out.
//   node tools/play-tests/guitar-browser.cjs [places|covered|motion|picture|games|keys|visitor]      (PLAYWRIGHT_MODULE set)
// This is FRET NOT. STRING THEORY's guitar plays only once it is built: kit-guitar.cjs runs the same parts on a built one.
const { bench, AT } = require('./browser.cjs'), assert = require('node:assert/strict');
const [only, which] = process.argv.slice(2), KEYS = [which || 'telecaster'], PHONE = { width: 390, height: 844, touch: true, scale: 1 }, say = (...words) => console.log(...words);
const run = (page, seconds) => page.evaluate((t) => { for (let i = 0; i < Math.round(t * 60); i++) window.__exp.play.step(1 / 60); }, seconds);
const parts = {
  // Every string at every fret on a phone: a real touch up to 4 pixels beside the place, and the whole ring of 4 pixels round it by calculation.
  async places(lab, key) {
    const page = await lab.open(`play=${key}&room=0&project=none`, PHONE); await page.playing(); await page.hooks((p) => p.manual(true)); await run(page, 1.6);
    const cdp = await page.context().newCDPSession(page); let wrong = 0, near = 0, least = Infinity, looks = new Set(); const missed = [];
    for (let fret = 0; fret <= 22; fret++) for (let string = 0; string < 6; string++) {
      if (string === 0) { await page.evaluate(([f]) => { window.__guitar.reveal(f, 0); }, [fret]); await run(page, 0.9); }
      const spot = await page.evaluate(([s, f]) => { const G = window.__guitar, [x, y] = G.place(s, f), free = window.__exp.play.spaces.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a)); let off = 0; for (let i = 0; i < 16; i++) { const at = G.locate(x + 4 * Math.cos(i * Math.PI / 8), y + 4 * Math.sin(i * Math.PI / 8)); if (at.string !== s || at.fret !== f || (at.zone === 'open') !== (f === 0)) off++; }
        const other = G.place(s === 5 ? 4 : s + 1, f); return { x, y, off, gap: Math.hypot(other[0] - x, other[1] - y), seen: x > 0 && x < innerWidth && y > free.y && y < free.y + free.height, look: G.look }; }, [string, fret]);
      assert.ok(spot.seen, `string ${string} fret ${fret} is not in the picture: ${JSON.stringify(spot)}`); near += spot.off; least = Math.min(least, spot.gap); looks.add(spot.look.toFixed(2));
      const turn = (string * 7 + fret * 3) % 8 * Math.PI / 4, at = { x: spot.x + 4 * Math.cos(turn), y: spot.y + 4 * Math.sin(turn) };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...at, id: 1 }] }); const got = await page.evaluate(() => { const f = Object.values(window.__exp.play.state.fingers)[0], one = window.__exp.play.state.strings; return f ? [f.string, f.fret, one[f.string]?.fret, one[f.string]?.ring > 0.3] : null; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await run(page, 0.05); if (JSON.stringify(got) !== JSON.stringify([string, fret, fret, true])) { wrong++; missed.push([string, fret, got]); }
    }
    say(key, `138 places on a phone: ${138 - wrong} right by touch 4 px beside; ${near} of ${138 * 16} points 4 px round them give another place; least gap between strings ${least.toFixed(1)} px; views ${looks.size}`, missed.slice(0, 5)); assert.equal(wrong, 0); assert.deepEqual(page.errors, []); await page.close();
  },
  // Follow the lights on a phone: the row of notes looks like keys, and the neck runs on behind it and behind the dark panel. A press there is no wrong note; the light is.
  async covered(lab, key) {
    for (const [width, height] of [[390, 844], [360, 640], [844, 390]]) {
      const page = await lab.open(`play=${key}&room=0&project=none&seed=7&mode=lights`, { width, height, touch: true }); await page.playing(); await page.hooks((p) => p.manual(true)); await run(page, 1.6); assert.equal(await page.evaluate(() => window.__exp.play.playing), 'lights');
      const now = () => page.evaluate(() => { const x = window.__exp.play.state.exercise; return [x.next, x.wrong]; }), row = await page.locator('.row16').boundingBox(), panel = await page.locator('.apron').boundingBox(), spots = [0.12, 0.45, 0.85].map((t) => [row.x + t * row.width, row.y + row.height * 0.8]); if (panel) spots.push([width * 0.8, panel.y + 24], [width * 0.4, panel.y + panel.height * 0.5]);
      for (const [x, y] of spots) { await page.touchscreen.tap(x, y); await run(page, 0.2); } assert.deepEqual(await now(), [0, 0], `${width}x${height}: a press on the panel or on the row counted`);
      await page.touchscreen.tap(...await page.evaluate(async () => { const { lights } = await import('/play/20270119/guitar-core.js'), [one] = lights(window.__exp.play.state); return window.__guitar.place(one.string, one.fret); })); await run(page, 0.2); assert.deepEqual(await now(), [1, 0], `${width}x${height}: the light itself`); assert.deepEqual(page.errors, []); say(key, `${width}x${height}: ${spots.length} presses beside the neck, none wrong; the light counts`); await page.close();
    }
  },
  // The camera never jumps: how much the way of five points of the guitar changes from one frame to the next, from the start through pause,
  // continue and the other game to the result. (Before this was looked at the picture stepped by up to 1,044 pixels at a pause.)
  async motion(lab, key) {
    for (const [size, options, most] of [['a computer', {}, 6], ['a phone', PHONE, 14]]) {
      const page = await lab.open(`play=${key}&room=0&project=none`, options); await page.phase('start'); await page.settled();
      const kinks = await page.evaluate(async () => {
        const p = window.__exp.play, G = window.__guitar; p.manual(true); const at = () => [[0, 0], [5, 0], [2, 3], [3, 12]].map(([s, f]) => G.place(s, f)).concat([G.point(2, 0.1)]), found = {}; let last = at(), speed = last.map(() => [0, 0]), way = 0;
        const go = (name, seconds) => { let worst = 0; for (let i = 0; i < seconds * 60; i++) { p.step(1 / 60); const now = at(), v = now.map((q, k) => [q[0] - last[k][0], q[1] - last[k][1]]); now.forEach(([x, y], k) => { if (x > 0 && x < innerWidth && y > 0 && y < innerHeight) { worst = Math.max(worst, Math.hypot(v[k][0] - speed[k][0], v[k][1] - speed[k][1])); way += Math.hypot(...v[k]); } }); speed = v; last = now; } found[name] = +worst.toFixed(1); };
        const wait = () => new Promise((done) => setTimeout(done, 400));
        go('start', 0.2); p.start(); go('to the neck', 2); p.pause(); go('pause', 1.5); await wait(); p.resume(); go('continue', 1.5); p.pause(); go('pause again', 1.5); await p.mode('lights'); go('the other game', 2); p.start(); go('its start', 2); p.bot(1); go('to the result', 9); return { found, way, phase: p.phase };
      });
      say(key, size, 'change of speed from frame to frame, px:', JSON.stringify(kinks.found)); assert.equal(kinks.phase, 'done'); assert.ok(kinks.way > 1000, 'the camera did not move at all'); for (const [name, px] of Object.entries(kinks.found)) assert.ok(px <= most, `${size}, ${name}: ${px} px`); assert.deepEqual(page.errors, []); await page.close();
    }
  },
  // What the picture shows of a pluck: only the lane of that string changes, and beside the line of the string only between the saddles and the fret
  // (beyond the finger it lies still). On a computer, and on a phone, where a few frets are seen at a time.
  async picture(lab, key) {
    for (const [size, options, frets] of [['a computer', {}, [0, 5, 12]], ['a phone', PHONE, [0, 2, 7]]]) {
      const page = await lab.open(`play=${key}&room=0&project=none`, options); await page.playing(); await page.hooks((p) => p.manual(true)); await run(page, 1.6);
      const found = await page.evaluate((places) => {
        const p = window.__exp.play, G = window.__guitar, canvas = document.querySelector('canvas'), paper = document.createElement('canvas'), scale = canvas.width / innerWidth; paper.width = canvas.width; paper.height = canvas.height; const pen = paper.getContext('2d', { willReadFrequently: true }), out = [];
        const shot = () => { p.step(1 / 60); pen.drawImage(canvas, 0, 0); return pen.getImageData(0, 0, paper.width, paper.height).data; };
        const tap = (kind, x, y) => document.querySelector('.play-surface').dispatchEvent(new PointerEvent(`pointer${kind}`, { pointerId: 3, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
        const change = (a, b, x, y) => { const X = Math.round(x * scale), Y = Math.round(y * scale); if (X < 1 || Y < 1 || X > paper.width - 2 || Y > paper.height - 2) return null; let sum = 0; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const at = 4 * ((Y + k) * paper.width + X + i); for (let c = 0; c < 3; c++) sum += Math.abs(a[at + c] - b[at + c]); } return sum / 27; };
        const free = p.spaces.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a)), seen = ([x, y]) => x > 4 && x < innerWidth - 4 && y > free.y + 6 && y < free.y + free.height - 6;
        // the most that changes across a lane at u, from `from` to `to` pixels to both sides of the string's line
        const lane = (a, b, k, u, from, to) => { const [x, y] = G.point(k, u), [x2, y2] = G.point(k === 5 ? 4 : k + 1, u), long = Math.hypot(x2 - x, y2 - y), n = [(x2 - x) / long, (y2 - y) / long]; let most = 0; for (let d = from; d <= to; d += 0.5) for (const side of [-1, 1]) most = Math.max(most, change(a, b, x + side * d * n[0], y + side * d * n[1]) ?? 0); return +most.toFixed(1); };
        for (let string = 0; string < 6; string++) for (const fret of places) {
          for (let look = 0; look <= 1; look += 0.05) { G.lookAt(look, { cut: true }); p.step(1 / 60); if (G.screen.roomy || G.place(string, fret)[1] < free.y + 0.45 * free.height) break; } const stop = 2 ** (-fret / 12);
          // held down but silent, against held down and ringing: the finger, its light and the pressed string are in both
          tap('down', ...G.place(string, fret)); for (let i = 0; i < 260; i++) p.step(1 / 60); for (const s of p.state.strings) s.ring = 0; for (let i = 0; i < 30; i++) p.step(1 / 60); const still = shot(); tap('up', ...G.place(string, fret)); for (let i = 0; i < 90; i++) p.step(1 / 60);
          tap('down', ...G.place(string, fret)); for (let i = 0; i < 9; i++) p.step(1 / 60); const moved = shot(); tap('up', ...G.place(string, fret)); for (let i = 0; i < 60; i++) p.step(1 / 60);
          // the place of the ringing part that is seen and swings most, and the places between the fret and the nut
          let u = null, most = -1; for (let share = 0.03; share < 0.95; share += 0.02) if (seen(G.point(string, share * stop)) && Math.sin(Math.PI * share) > most) { most = Math.sin(Math.PI * share); u = share * stop; }
          const beyond = fret ? [0.75, 0.85, 0.95].map((t) => stop + (1 - stop) * t).filter((v) => seen(G.point(string, v)) && Math.abs(v - (stop + (2 ** (-(fret - 1) / 12) - stop) / 3)) > 0.03) : [];
          out.push({ string, fret, u: +u.toFixed(3), lanes: [0, 1, 2, 3, 4, 5].map((k) => lane(still, moved, k, u, 0, 4)), beside: lane(still, moved, string, u, 2.5, 5), beyond: beyond.length ? Math.max(...beyond.map((v) => lane(still, moved, string, v, 2.5, 5))) : null });
        }
        return out;
      }, frets);
      const own = found.map((f) => f.lanes[f.string]), others = found.map((f) => Math.max(...f.lanes.filter((v, k) => k !== f.string))), frets2 = found.filter((f) => f.beyond !== null);
      found.forEach((f, i) => assert.ok(own[i] > 6 && own[i] > 3 * others[i], `${size}, string ${f.string} fret ${f.fret} at ${f.u}: ${f.lanes}`)); for (const f of frets2) assert.ok(f.beyond < 3 && f.beside > 3 * f.beyond, `${size}, string ${f.string} fret ${f.fret}: beside the string ${f.beside} before the fret, ${f.beyond} beyond it`);
      say(key, `${size}, ${found.length} plucks: the string that sounds changes its lane by ${Math.min(...own)} to ${Math.max(...own)} of 255, every other lane by ${Math.max(...others)} at most; beside it ${Math.min(...frets2.map((f) => f.beside))} or more before the fret, ${Math.max(...frets2.map((f) => f.beyond))} at most beyond it (${frets2.length} plucks)`); assert.deepEqual(page.errors, []); await page.close();
    }
  },
  // Upright phones: what stands beside the note's name (its fret or its notes, the pickup) ends before Strum, for the longest names too.
  async plates(lab, key) {
    for (const [width, height] of [[360, 640], [390, 844], [412, 915]]) {
      const page = await lab.open(`play=${key}&room=0&project=none&seed=7`, { width, height, touch: true }); await page.playing(); await page.hooks((p) => p.manual(true)); await run(page, 1.6); const least = [];
      for (const what of ['Em', 'Open', [2, 0], [3, 11], [5, 16]]) {
        if (Array.isArray(what)) { await page.evaluate(([s, f]) => window.__guitar.reveal(f, s), what); await run(page, 1.2); await page.touchscreen.tap(...await page.evaluate((k) => window.__guitar.place(...k), what)); }
        else { const b = await page.locator('.chords button:visible').filter({ hasText: new RegExp(`^\\s*${what}\\b`) }).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
        await run(page, 0.7);
        const seen = await page.evaluate(() => { const strum = [...document.querySelectorAll('button')].find((b) => /strum/i.test(b.textContent) && b.getBoundingClientRect().width), from = strum.getBoundingClientRect(); const edge = (y) => { for (let x = from.left - 2; x < from.right; x += 0.5) if (strum.contains(document.elementFromPoint(x, y))) return x; return from.right; };
          return { name: document.querySelector('.rh .main .n').textContent, rooms: ['.rh .lap', '.rh .clock'].map((q) => document.querySelector(q)).filter((e) => e.getBoundingClientRect().width).map((e) => { const b = e.getBoundingClientRect(); return Math.round(edge(b.bottom - 2) - b.right); }) }; });
        assert.ok(seen.rooms.length && seen.rooms.every((r) => r >= 4), `${width}x${height}, ${what}: ${JSON.stringify(seen)}`); least.push(Math.min(...seen.rooms));
      }
      say(key, `${width}x${height}: ${Math.min(...least)} px or more between the plates and Strum`); assert.deepEqual(page.errors, []); await page.close();
    }
  },
  // Both games from the start to the end, Play again and Back; reduced motion.
  async games(lab, key) {
    for (const still of [false, true]) {
      const page = await lab.open(`play=${key}&room=0&project=none&mode=lights`, { still }); await page.phase('start'); assert.equal(await page.evaluate(() => window.__exp.play.playing), 'lights');
      await page.hooks((p) => { p.manual(true); p.start(); p.bot(1); }); await run(page, 12); const first = await page.hooks((p) => ({ phase: p.phase, result: p.result })); assert.equal(first.phase, 'done'); assert.ok(first.result.ok && first.result.score > 1400, JSON.stringify(first)); await page.hooks((p) => p.manual(false)); await page.settled(); assert.deepEqual(await page.layout(), []);
      await page.waitForTimeout(600); await page.click(AT.main); await page.phase('running'); const again = await page.evaluate(() => window.__exp.play.state.exercise.next); assert.ok(again <= 1, 'from the first note again');
      await page.out(); await page.waitForFunction(() => !document.querySelector('.play-hud'), null, { timeout: 4000 }); assert.deepEqual(page.errors, []); say(key, `the lights to the end${still ? ', reduced motion' : ''}: ${first.result.score} points, again, out`); await page.close();
    }
  },
  // Keys alone: start, find a fret, slide, chord, strum, knobs, the switch, along the neck, the other game to its end.
  async keys(lab, key) {
    const page = await lab.open(`play=${key}&room=0&project=none`, {}); await page.phase('start'); await page.settled(); await page.keyboard.press('Enter'); await page.phase('running'); await page.waitForTimeout(300);
    const state = () => page.evaluate(() => { const s = window.__exp.play.state; return { cursor: { ...s.cursor }, frets: s.strings.map((x) => x.fret), ring: s.strings.map((x) => x.ring > 0.1), chord: s.chord, controls: { ...s.controls }, fingers: Object.keys(s.fingers).length, shows: window.__exp.play.display }; });
    for (const code of ['ArrowLeft', 'ArrowLeft', 'ArrowDown']) { await page.keyboard.press(code); await page.waitForTimeout(120); } await page.keyboard.down('Enter'); await page.waitForTimeout(150); let s = await state(); assert.deepEqual([s.cursor, s.frets[1], s.ring[1]], [{ string: 1, fret: 5 }, 5, true]); assert.equal(s.shows.big, 'D3');
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(120); s = await state(); assert.equal(s.frets[1], 6, 'a held key slides'); await page.keyboard.up('Enter'); await page.keyboard.press('KeyG'); await page.waitForTimeout(250); s = await state(); assert.deepEqual([s.chord, s.frets], ['G', [3, 2, 0, 0, 0, 3]]); assert.equal(s.shows.big, 'G');
    await page.keyboard.press('Space'); await page.waitForTimeout(60); await page.keyboard.press('Shift+KeyE'); await page.waitForTimeout(200); s = await state(); assert.equal(s.chord, 'Em'); await page.keyboard.press('KeyS'); await page.keyboard.press('Comma'); await page.keyboard.press('Comma'); await page.keyboard.press('Minus'); await page.waitForTimeout(100); s = await state(); assert.deepEqual(s.controls, { pickup: 1, volume: 0.9, tone: 0.8 }); assert.equal(s.shows.plate, 'volume');
    await page.keyboard.press('KeyO'); await page.waitForTimeout(100); assert.equal((await state()).chord, null); await page.keyboard.press('KeyP'); await page.phase('paused');
    const tab = async (selector) => { for (let i = 0; i < 12 && !await page.evaluate((one) => !!document.activeElement?.closest(one), selector); i++) await page.keyboard.press('Tab'); }; // (by Tab: Change mode, the other tile, the large button)
    await page.settled(); await tab('[data-do="modes"]'); await page.keyboard.press('Enter'); await page.phase('start'); await page.settled(); await tab('.start .tiles'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => window.__exp.play.playing), 'lights');
    await page.settled(); await tab('.begin'); await page.keyboard.press('Enter'); await page.phase('running'); await page.waitForTimeout(400);
    for (let i = 0; i < 16; i++) { const [c, [string, fret]] = await page.evaluate(async () => { const { ROW } = await import('/play/20270119/guitar-core.js'), s = window.__exp.play.state; return [{ ...s.cursor }, ROW[s.exercise.next]]; }); for (let k = c.string; k !== string; k += Math.sign(string - k)) await page.keyboard.press(string > c.string ? 'ArrowDown' : 'ArrowUp'); for (let k = c.fret; k !== fret; k += Math.sign(fret - k)) await page.keyboard.press(fret > c.fret ? 'ArrowLeft' : 'ArrowRight'); await page.keyboard.press('Enter', { delay: 60 }); await page.waitForTimeout(40); }
    await page.phase('done'); const r = await page.evaluate(() => window.__exp.play.result); assert.deepEqual([r.right, r.wrong], [16, 0]); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.phase('running'); await page.out(); assert.deepEqual(page.errors, []); say(key, `keys alone: notes, slide, chords, knobs, switch, the other game ${r.score} points, again, out`); await page.close();
  },
  // A visitor with a mouse who takes a quarter of a second for each thing and misses now and then; and three fingers on a phone.
  async visitor(lab, key) {
    const page = await lab.open(`play=${key}&room=0&project=none`, {}); await page.phase('start'); await page.settled(); await page.click(AT.main); await page.phase('running'); const heard = () => page.evaluate(() => window.__guitar.heard.map((e) => ({ ...e }))); await page.evaluate(() => { window.__guitar.log(true); });
    await page.waitForTimeout(250); await page.mouse.move(700, 420); await page.waitForTimeout(250); await page.mouse.down(); await page.waitForTimeout(250); await page.mouse.up(); // (while the camera is still on its way, wherever that is)
    await page.waitForTimeout(1400); const place = (s, f) => page.evaluate(([a, b]) => window.__guitar.place(a, b), [s, f]); let [x, y] = await place(2, 7); await page.mouse.move(x, y, { steps: 6 }); await page.waitForTimeout(250); const hover = await page.evaluate(() => getComputedStyle(document.querySelector('.play-surface')).cursor); await page.mouse.down(); await page.waitForTimeout(200);
    let list = (await heard()).filter((e) => e.t === 'pluck'); assert.deepEqual([list.at(-1).s, list.at(-1).f], [2, 7]); [x, y] = await place(2, 10); await page.mouse.move(x, y, { steps: 14 }); await page.waitForTimeout(60); const slid = (await heard()).filter((e) => e.t === 'fret').map((e) => e.f); assert.deepEqual(slid, [8, 9, 10]); await page.mouse.up();
    // a strum over the strings by hand, down over the body, in a fifth of a second
    await page.evaluate(() => window.__guitar.log(true)); const from = await page.evaluate(() => window.__guitar.point(0, 0.16)), to = await page.evaluate(() => window.__guitar.point(5, 0.16)), way = [(to[0] - from[0]) / 5, (to[1] - from[1]) / 5]; await page.mouse.move(from[0] - way[0] * 1.6, from[1] - way[1] * 1.6); await page.mouse.down(); await page.mouse.move(to[0] + way[0], to[1] + way[1], { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(80); list = (await heard()).filter((e) => e.t === 'pluck').map((e) => e.s); assert.deepEqual(list, [0, 1, 2, 3, 4, 5], 'a strum over the body'); await page.waitForTimeout(400);
    // and over the neck at the fifth fret
    await page.evaluate(() => window.__guitar.log(true)); const a = await place(0, 5), b = await place(5, 5); await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(b[0], b[1], { steps: 9 }); await page.waitForTimeout(40); await page.mouse.up(); list = (await heard()).filter((e) => e.t === 'pluck'); assert.deepEqual(list.map((e) => [e.s, e.f]), [0, 1, 2, 3, 4, 5].map((k) => [k, 5]), 'a strum over the neck');
    // the volume knob turned down and up, the switch clicked
    const knob = await page.evaluate(() => window.__guitar.spot('volume')); await page.mouse.move(...knob); await page.waitForTimeout(250); await page.mouse.down(); await page.mouse.move(knob[0] - 60, knob[1] + 30, { steps: 6 }); await page.waitForTimeout(250); const low = await page.evaluate(() => window.__exp.play.state.controls.volume); await page.mouse.move(knob[0] + 60, knob[1], { steps: 6 }); await page.mouse.up(); const back = await page.evaluate(() => window.__exp.play.state.controls.volume); assert.ok(low < 0.5 && back === 1, `${low} ${back}`);
    const lever = await page.evaluate(() => window.__guitar.spot('lever')); await page.mouse.click(...lever); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => window.__exp.play.state.controls.pickup), 1); assert.deepEqual(page.errors, []); say(key, `a visitor with a mouse: first note while the camera moves, slide ${slid}, strums over body and neck, knob ${low.toFixed(2)} and back, switch (pointer: ${hover})`); await page.close();
    const phone = await lab.open(`play=${key}&room=0&project=none`, PHONE); await phone.playing(); await phone.waitForTimeout(1700); const cdp = await phone.context().newCDPSession(phone), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([px, py], id) => ({ x: px, y: py, id })) }), at = (s, f) => phone.evaluate(([p, q]) => window.__guitar.place(p, q), [s, f]);
    const shape = [await at(1, 2), await at(2, 2), await at(4, 1)]; await touch('touchStart', shape.slice(0, 1)); await touch('touchStart', shape.slice(0, 2)); await touch('touchStart', shape); await phone.waitForTimeout(60); const three = await phone.evaluate(() => Object.values(window.__exp.play.state.fingers).map((f) => [f.string, f.fret])); assert.deepEqual(three, [[1, 2], [2, 2], [4, 1]]); await touch('touchEnd', []);
    // along the neck by the strip, then a note high up
    const strip = await phone.locator(':is(.neck, .play-neck)').boundingBox(); await touch('touchStart', [[strip.x + 20, strip.y + 25]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[strip.x + 20 + i * strip.width * 0.07, strip.y + 25]]); await phone.waitForTimeout(16); } await touch('touchEnd', []); await phone.waitForTimeout(700); const look = await phone.evaluate(() => window.__guitar.look); const high = await at(3, 12); await touch('touchStart', [high]); await phone.waitForTimeout(60); const note = await phone.evaluate(() => Object.values(window.__exp.play.state.fingers).map((f) => [f.string, f.fret])); await touch('touchEnd', []); assert.deepEqual(note, [[3, 12]]);
    await phone.locator(':is(.chords, .play-chords) button').nth(3).tap(); await phone.waitForTimeout(80); assert.equal(await phone.evaluate(() => window.__exp.play.state.chord), 'G'); await phone.locator('.play-hud .act.main').tap(); assert.deepEqual(phone.errors, []); say(key, `on a phone: three fingers at once, the strip to ${look.toFixed(2)}, fret 12, a chord key, Strum`); await phone.close();
  },
};
(async () => { if (which === 'education' && !process.env.KIT_BUILT) { console.log('The kit guitar has to be built before it plays: node tools/play-tests/kit-guitar.cjs runs these parts on a built one.'); process.exitCode = 1; return; } if (only && only !== 'all' && !parts[only]) { console.log(`no part "${only}": all, ${Object.keys(parts).join(', ')}`); process.exitCode = 1; return; } const lab = await bench(); let bad = 0; try { for (const [name, part] of Object.entries(parts)) if (!only || only === 'all' || only === name) for (const key of KEYS) try { await part(lab, key); } catch (error) { bad++; console.log('FAIL', name, key, error.message.slice(0, 900), (error.stack || '').split('\n').filter((l) => /guitar-browser/.test(l)).slice(0, 2).join(' ')); } } finally { await lab.close(); } console.log(bad ? `${bad} failed` : 'all right'); process.exitCode = bad ? 1 : 0; })();

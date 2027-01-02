// Homepage catalogue pins (site refresh batch 1, refresh-20261120; plan B2):
// card order, hanging case numbers 01-15 (on 2026-12-24 jA/Cket joined as 04, the CFD project left and LineFollower went before Pool Sniper; on 2026-12-25 Smelly left), the inked-figure allowlist (real measured, built,
// calculated or design-review results only; targets stay in body weight), Javelin's status tag,
// and the first-screen and catalogue apparatus that replaced the old notes.
// Run: node --test tools/room-tests/home-catalogue.test.mjs (no browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const ORDER = ['steering', 'vineRobot', 'brakeSim', 'jacket', 'scanner', 'javelin', 'materialTest', 'aura', 'carbonSeat', 'seat', 'lineFollower', 'pool', 'telecaster', 'education', 'ftc'];
// Each inked figure is checked against the project's verification basis (case-study-data.js):
// steering free play 5° to about 1° (measured), brakeSim -22 % mass and -21 % inertia (V3 against Mk.7,
// calculated), jacket 17 °C drop at the cold heatsink (measured: an infrared thermometer on its surface, not the air),
// scanner 2,206 readings (measured scan), aura about 400 lb carried (a race car with its driver on the robot, the owner), lineFollower 428 g -> 284 g, -33.6 %
// (measured).
const ALLOW = { pool: ['noticeably better'], vineRobot: ['45 test runs'], seat: ['two years'], telecaster: ['seventeen'], ftc: ['269-point'], steering: ['5°', '1°'], brakeSim: ['22%', '21%'], jacket: ['17°C'], scanner: ['2,206-point'], aura: ['about 400 lb'], lineFollower: ['33.6%'] };
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cards = [...html.matchAll(/<article class="project-card"[^>]*data-project="([^"]+)">([\s\S]*?)<\/article>/g)]
  .map(([, key, body]) => ({ key, body }));

// The owner's years, 2026-12-25; ftc was not in their list and has its season's, as its own page says.
const YEARS = { steering: '2026', vineRobot: '2026', brakeSim: '2026–2027', jacket: '2026', scanner: '2025', javelin: '2026–2027', materialTest: '2026', aura: '2025',
  carbonSeat: '2025', seat: '2024', lineFollower: '2025', pool: '2025', telecaster: '2023', education: '2025', ftc: '2022–2023' };

test('Every card has its year once, between its title and its meta, and the page is where the years are kept (owner, 2026-12-25)', () => {
  const seen = Object.fromEntries(cards.map((c) => [c.key, [...c.body.matchAll(/<\/h3>\s*<p class="project-year">([^<]+)<\/p>\s*<p class="project-meta">/g)].map((m) => m[1]).join()]));
  assert.deepEqual(seen, YEARS);
  for (const c of cards) assert.equal((c.body.replace(/<img [^>]*>/g, '').match(/\b20\d\d\b/g) || []).length, YEARS[c.key].length > 4 ? 2 : 1, `${c.key}: no second date in the card`);
  assert.equal(html.match(/class="project-year"/g).length, 15);
  // in the meta's row from 1181px, in the picture's corner below: never in a row of its own
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.match(css, /\.project-body p\.project-year \{ grid-row: 2; grid-column: 1; justify-self: end; align-self: start;[^}]*font-variant-numeric: tabular-nums; white-space: nowrap; pointer-events: none; \}/);
  assert.match(css, /@media \(max-width: 1180px\) \{\n  \.white-home \.project-body p\.project-year \{ position: absolute; grid-area: auto; top: 0; right: 0;/);
});

test('15 cards in the project order, each with its hanging case number', () => {
  assert.deepEqual(cards.map((c) => c.key), ORDER);
  cards.forEach((c, i) => {
    const no = c.body.match(/<span class="card-no" aria-hidden="true">(\d+)<\/span>/);
    assert.ok(no, `${c.key} has a case number`);
    assert.equal(no[1], String(i + 1).padStart(2, '0'), `${c.key} is ${i + 1}`);
    assert.ok(c.body.indexOf('class="card-no"') < c.body.indexOf('class="project-body"'), `${c.key}: number before the body`);
  });
});

test('Inked figures are only the allowlisted real results; no target is inked', () => {
  const seen = {};
  for (const c of cards) {
    for (const [, f] of c.body.matchAll(/<b class="fig[^"]*">([^<]+)<\/b>/g)) (seen[c.key] = seen[c.key] || []).push(f);
  }
  assert.deepEqual(seen, ALLOW);
  for (const c of cards) {
    const figs = [...c.body.matchAll(/<b class="fig[^"]*">([^<]+)<\/b>/g)].map((m) => m[1]).join(' ');
    for (const bad of ['300 km', '200 lb', '15 s', '18 s']) assert.ok(!figs.includes(bad), `${c.key}: "${bad}" is not inked`);
    // every inked value appears in that card's own result line
    const sub = strip(c.body.match(/<p class="project-sub">([\s\S]*?)<\/p>/)[1]);
    for (const f of (ALLOW[c.key] || [])) assert.ok(sub.includes(f), `${c.key}: "${f}" is in its result line`);
  }
});

test('Javelin carries its In progress tag; the CFD project and Smelly are nowhere on the homepage (owner, 2026-12-24 and 2026-12-25)', () => {
  const jav = cards.find((c) => c.key === 'javelin').body;
  assert.match(jav, /<p class="project-status"><span class="kw-tag">In progress<\/span><\/p>/);
  // guides-20261222: in the sentence's own grid row, or a neighbour's longer sentence pushes the two apart
  assert.match(jav, /<div class="project-result">\s*<p class="project-sub">[\s\S]*?<\/p>\s*<p class="project-status">[\s\S]*?<\/p>\s*<\/div>/);
  assert.match(strip(jav.match(/<p class="project-sub">([\s\S]*?)<\/p>/)[1]), /^Designed to take off vertically and reach 300 km\/h, steered only by its four motors\.$/, 'a design target, said as one; the tag says the rest (owner, 2026-12-28)');
  assert.doesNotMatch(html, /ansysCfd|Agent-based|claude_ansys_cfd|PyFluent|formlabs-|project=formlabs|Smelly/);
  assert.doesNotMatch(readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8'), /ansysCfd|formlabs/);
});

test('The studio closes the grid after project 15 without being a project (polish-20261222; one cell wide, in two columns only, since years-20261228)', () => {
  const from = html.indexOf('id="project-cards"'), end = html.indexOf('</section>', from);
  const at = html.indexOf('<a class="studio-tile" href="experience.html">');
  assert.ok(at > html.indexOf('data-project="ftc"') && at < end, 'after the 15th card, inside the grid');
  assert.equal(html.match(/class="studio-tile"/g).length, 1);
  const tile = html.slice(at, html.indexOf('</a>', at));
  assert.doesNotMatch(tile, /project-card|data-project|data-category|card-no|project-body|<p[ >]/, 'no number, no count, no search text, no note');
  assert.match(tile, /<h2 id="studio-tile-title">Step inside my arcade\.<\/h2>\s*<span class="studio-entry-cta">Enter Project Arcade<\/span>/);
  assert.match(tile, /<img src="assets\/play\/20270204\/home\/arcade-1600\.webp"[^>]* loading="lazy"/, 'the arcade from its door, not loaded early');
  // The studio section takes over outside the two-column grid.
  assert.match(html, /<section id="studio" class="studio-entry section-shell" aria-labelledby="studio-entry-title">/);
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8');
  assert.match(css, /\.white-home \.studio-tile \{ display: none; \}\r?\n@media \(min-width: 601px\) and \(max-width: 1000px\) \{\r?\n  \.white-home \.studio-entry \{ display: none; \}/);
  // 15 cards leave one cell in two columns and none in three; the tile takes the last column and lines up with the card beside it
  assert.match(css, /\n  \.white-home \.studio-tile \{\r?\n    display: grid; grid-column: -2 \/ -1; grid-row: span 4; grid-template-rows: subgrid;/);
});

test('Phone cards and rows: every card has its own crop in both, and its cover asks for the size it is drawn at (polish-20261222; phone-cards-20270118)', () => {
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8');
  const all = [...css.matchAll(/\.project-card\[data-project="(\w+)"\] \{ --zoom: ([\d.]+); --cx: ([\d.]+); --cy: ([\d.]+); \}/g)], crops = all.slice(0, ORDER.length), cardCrops = all.slice(ORDER.length);
  assert.deepEqual(crops.map((m) => m[1]), ORDER); assert.deepEqual(cardCrops.map((m) => m[1]), ORDER);
  // the enlarged plate always covers the square from side to side
  for (const [, key, zoom, cx] of crops) assert.ok(cx * zoom >= 0.5 && (1 - cx) * zoom >= 0.5, `${key}: no bare edge`);
  // (up to 480px the window is as wide as the screen, so a plate is its --zoom in screen widths: tools/phone-cards-20270118/crops.py)
  for (const c of cards) assert.ok(c.body.includes(` sizes="(max-width: 480px) ${Math.round(100 * cardCrops.find((m) => m[1] === c.key)[2])}vw, (max-width: 600px) min(64vw, 308px),`), `${c.key} cover sizes`);
  // Up to 480px: one card a project, title first, white ground, one hairline between two cards (the owner's choice, 2026-12-28). No draft and no switch is left.
  const phone = css.slice(css.indexOf('one card a project')).match(/@media \(max-width: 480px\) \{\r?\n([\s\S]*?)\r?\n\}/)[1];
  assert.doesNotMatch(phone, /background|::after/, 'no tile');
  assert.match(phone, /::before \{ inset: 0 20px auto; \}/); assert.match(phone, /:first-child::before \{ display: none; \}/);
  const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /data-cards|dataset\.cards|home-cards-draft/); assert.throws(() => readFileSync(new URL('../../home-cards-draft-20261228.css', import.meta.url)));
  // a row's crop is not the detail page's stage: at these widths a return crossfades instead of morphing onto it
  assert.match(css, /@media \(max-width: 600px\) \{\r?\n  \.white-home \.project-grid \{ --pic:/);
  assert.match(readFileSync(new URL('../../page-transitions-20261027.js', import.meta.url), 'utf8'), /const ROWS = 600;\r?\n\s+const landscape = \(\) => innerWidth > ROWS && /);
});

test('Card pictures: six models are drawn larger from 601px up, on one plate that the cover, the drawing and the frames share (guides-20261222)', () => {
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const block = css.slice(css.indexOf('card pictures (guides-20261222)'), css.indexOf('============ leadership'));
  const wide = Object.fromEntries([...block.matchAll(/^\.white-home \.project-card\[data-project="(\w+)"\] \{ --zoom: ([\d.]+);/gm)].map(([, key, zoom]) => [key, zoom]));
  // Vine keeps its size: the owner once undid an enlargement of its cover.
  assert.deepEqual(wide, { steering: '1.21', jacket: '1.06', javelin: '1.35', carbonSeat: '1.24', seat: '1.18', ftc: '1.33', materialTest: '1.045' });
  assert.equal((css.match(/\.card-media > img\.card-draw-lines,\n\s*\.white-home \.project-card \.card-explode-stage \{/g) || []).length, 1, 'one plate rule at every width, phones too');
  // Each cover (and its line drawing, which copies the attribute) asks for the size its plate is drawn at.
  for (const { key, body } of cards) {
    const z = wide[key] ? ` * ${wide[key]}` : '';
    const sizes = `(max-width: 480px) ${/ sizes="\(max-width: 480px\) (\d+)vw, /.exec(body)?.[1]}vw, (max-width: 600px) min(64vw, 308px), `
      + [[720, 60, 2], [1000, 96, 2], [1100, 128, 3], [1568, 184, 3]].map(([to, gaps, columns]) => `(max-width: ${to}px) calc((100vw - ${gaps}px)${z} / ${columns})`).join(', ')
      + `, ${Math.round(462 * (wide[key] || 1))}px`;
    assert.ok(body.includes(` sizes="${sizes}"`), `${key} cover sizes: ${sizes}`);
  }
  // The card-to-stage morph takes the plate, which has the stage poster's framing, not the window that cuts it.
  const transitions = readFileSync(new URL('../../page-transitions-20261027.js', import.meta.url), 'utf8');
  assert.match(transitions, /const cardOf = [\s\S]*?card\.querySelector\("\.card-media > img"\) : null;/);
});

test('Section openers, no notes under headings, and the leadership spread after the grid', () => {
  // guides-20261222: the labels are the menu's own words (they were "How I work" and "Let’s build something")
  const menu = html.slice(html.indexOf('<nav id="site-nav"'), html.indexOf('</nav>'));
  for (const [num, label] of [['01', 'Projects'], ['02', 'Leadership'], ['03', 'Approach'], ['04', 'Contact']]) {
    assert.match(html, new RegExp(`<p class="kw-opener"><span class="kw-num">${num}</span><span class="kw-label">${label}</span>`), `${num} ${label}`);
    if (label !== 'Leadership') assert.ok(menu.includes(`>${label}</a>`), `${label} is the menu's word`);
  }
  assert.doesNotMatch(html, /class="section-note|class="cover-note|class="studio-entry-note|data-reveal/);
  const grid = html.indexOf('id="project-cards"'), lead = html.indexOf('<section id="leadership"'), studio = html.indexOf('<section id="studio"');
  assert.ok(grid > 0 && lead > grid && studio > lead, 'leadership is its own section between the grid and the studio teaser');
  assert.ok(html.indexOf('class="leadership"', grid) > html.indexOf('</section>', grid), 'never inside the grid section');
  // guides-20261222: the same photo in steps, since tablets now show it at full width (srcset and sizes stand before alt)
  assert.match(html, /<img src="assets\/fsae-mk7-shop\.webp"(?: srcset="[^"]+" sizes="[^"]+")? alt="[^"]+" width="1467" height="1100"/, 'the already-public Mk.7 photo, not the hero car or the team photo');
  // 2026-12-25, the owner's own sentence: a full-time position from Summer 2028, no internship any more.
  // (Summer 2028 stays on one line)
  const contact = html.replaceAll('Summer&nbsp;2028', 'Summer 2028'); assert.ok(contact.includes('<p>Seeking a full-time position in mechanical engineering, vehicle systems, robotics, or manufacturing, starting Summer 2028.</p>')); assert.equal((contact.match(/Summer 2028/g) || []).length, 1, 'the one line of availability'); assert.doesNotMatch(html, /Summer 2027|internship/i);
});

test('The 404 header has the margins of the pages (guides-20261222)', () => {
  const read = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  const tokens = read('site-tokens-20261120.css');
  assert.match(tokens, /\n\.kw-rh-plain \{[^}]*padding: 0 max\(64px, calc\(\(100% - 1440px\) \/ 2\)\);/);
  assert.match(tokens, /@media \(max-width: 1100px\) \{\s*\.kw-rh-plain \{ padding-inline: 36px; \}/);
  assert.match(tokens, /@media \(max-width: 720px\) \{\s*\.kw-rh-plain \{ min-height: 60px; padding-inline: 20px; \}/);
});

test('Leadership opens like the other sections, with one caption line under its photo (guides-20261222)', () => {
  const lead = html.slice(html.indexOf('<section id="leadership"'), html.indexOf('<section id="studio"'));
  for (const id of ['work-title', 'leadership-title', 'approach-title']) {
    assert.match(html, new RegExp(`<div [^>]*class="section-head kw-section-head"><p class="kw-opener">.*</p><h2 id="${id}">`), `${id} sits under its label`);
  }
  assert.ok(lead.indexOf('id="leadership-title"') < lead.indexOf('class="leadership"'), 'the title comes before the photo and the text');
  assert.doesNotMatch(lead, /kw-aside|One race car/, 'no aside: the sentence and the figure already say 30');
  assert.match(strip(lead.match(/<figcaption>([\s\S]*?)<\/figcaption>/)[1]), /^Olin Electric Motorsports · Mk\.7$/);
  assert.deepEqual([...lead.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]), ['https://olinelectricmotorsports.com/'], 'the team link, once');
});

test('Approach is one picture and three steps: a title, a sentence, the tools and one link each (whole-loop-20270207)', () => {
  const approach = html.slice(html.indexOf('<section id="approach"'), html.indexOf('<section id="contact"')), section = approach.slice(0, approach.indexOf('</section>'));
  const units = [...section.matchAll(/<article>([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  assert.equal(units.length, 3);
  ['brakeSim', 'steering', 'materialTest'].forEach((key, i) => {
    assert.deepEqual([...units[i].matchAll(/<(figure|h3|p|a)[ >]/g)].map((m) => m[1]), ['h3', 'p', 'p', 'a'], `step ${i + 1}`);
    assert.match(units[i], new RegExp(`<a class="text-link" href="case-study\\.html\\?project=${key}">`), `step ${i + 1}: its link`);
  });
  assert.doesNotMatch(section, /kw-tag|method-number|method-evidence/, 'no tags, no second row of pictures, no 01 to 03');
  // The photograph is what the section is without script; it is the one picture with words for it, and nothing of the section is loaded early.
  const images = [...section.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  assert.equal(images.length, 2); for (const i of images) assert.match(i, / width="\d+" height="\d+" loading="lazy" decoding="async">$/);
  assert.match(images[0], /src="assets\/whole-loop-20270207\/photo\.webp" alt="[^"]{40,}"/); assert.match(images[1], /src="assets\/whole-loop-20270207\/first\.webp" alt=""/);
  assert.match(section, /<picture class="loop-first" aria-hidden="true">/); assert.match(section, /<canvas class="loop-canvas" aria-hidden="true"/); assert.doesNotMatch(section, /data-loop/, 'the film is the script\'s doing');
  const boot = approach.match(/<script id="kw-loop">([\s\S]*?)<\/script>/)[1];
  for (const part of ['saveData', 'effectiveType', 'prefers-reduced-motion: reduce', 'kw-loop', 'rootMargin:"150% 0px"', 'j.src="whole-loop-20270207.js"', 'j.onerror']) assert.ok(boot.includes(part), part);
  assert.ok(boot.length < 1500); assert.equal(html.split('whole-loop-20270207.js').length, 2, 'asked for in one place only');
});

test('The film of the Approach section: one file of pictures per size, inside its budget, cached for good (whole-loop-20270207)', () => {
  const dir = new URL('../../assets/whole-loop-20270207/', import.meta.url), bytes = (f) => readFileSync(new URL(f, dir)), film = JSON.parse(bytes('film.json')), record = JSON.parse(bytes('provenance.json'));
  const files = ['film-d.bin', 'film-m.bin', 'film.json', 'first-m.webp', 'first.webp', 'photo-m.webp', 'photo.webp'];
  assert.deepEqual(readdirSync(dir).sort(), [...files, 'provenance.json'].sort(), 'nothing else');
  for (const f of files) { assert.equal(createHash('sha256').update(bytes(f)).digest('hex'), record.files[f].sha256, f); if (f.endsWith('.webp')) assert.doesNotMatch(bytes(f).toString('latin1'), /EXIF|XMP |ICCP/, `${f}: no metadata`); }
  for (const [set, fps, most] of [['d', 60, 3.5e6], ['m', 30, 1.5e6]]) {
    const s = film.sets[set], pack = bytes(`film-${set}.bin`), phone = set === 'm';
    assert.deepEqual([s.fps, s.at.length, s.at.at(-1)], [fps, s.count + 4, pack.length], set);
    for (let k = 0; k < s.at.length - 1; k++) assert.equal(pack.toString('latin1', s.at[k], s.at[k] + 4) + pack.toString('latin1', s.at[k] + 8, s.at[k] + 12), 'RIFFWEBP', `${set} ${k}`);
    const all = ['film.json', `film-${set}.bin`, phone ? 'first-m.webp' : 'first.webp', phone ? 'photo-m.webp' : 'photo.webp'].reduce((n, f) => n + bytes(f).length, 0); assert.ok(all < most, `${set}: ${all} bytes`);
  }
  for (const f of ['first.webp', 'first-m.webp']) assert.ok(bytes(f).length < 60e3, `${f} stands there at once`);
  const js = readFileSync(new URL('../../whole-loop-20270207.js', import.meta.url), 'utf8'), rules = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).headers;
  assert.match(js, /done: 8\.6 \}/, 'about 8 to 9 seconds, once'); assert.doesNotMatch(js, /addEventListener\('(?:wheel|touch|scroll)/, 'the page scrolls as it likes');
  assert.match(js, /if \(state !== 'wait'\) return; state = 'photo'; impatient\(false\); stop\.abort\(\);/, 'once the photograph is chosen, no film starts'); assert.match(js, /else impatient\(false\);/, 'the 8 seconds count only while the picture is looked at');
  for (const source of ['/assets/whole-loop-20270207/:path*', '/whole-loop-20270207.js']) assert.match(rules.find((r) => r.source === source)?.headers[0].value ?? '', /immutable/, source);
});

for (const folder of ['home-20261222', 'home-20270107']) test(`The homepage pictures in ${folder} are the files their record describes, cached for good (guides-20261222, rotor-v3-20270107)`, () => {
  const dir = new URL(`../../assets/${folder}/`, import.meta.url);
  const record = JSON.parse(readFileSync(new URL('provenance.json', dir), 'utf8'));
  const variants = Object.values(record.files).flatMap((f) => f.variants);
  assert.deepEqual(readdirSync(dir).sort(), [...variants.map((v) => v.src.split('/').pop()), 'provenance.json'].sort(), 'nothing unrecorded');
  for (const v of variants) {
    const bytes = readFileSync(new URL(`../../${v.src}`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), v.sha256, v.src);
    assert.doesNotMatch(bytes.toString('latin1'), /EXIF|XMP |ICCP/, `${v.src}: no metadata`);
    // (the pictures of the rotor stay published; since whole-loop-20270207 the page shows neither)
    if (!v.src.includes('brake-rotor')) assert.ok(html.includes(`${v.src} ${v.width}w`), `${v.src} is offered at its true width`);
  }
  assert.ok(html.includes('assets/fsae-mk7-shop.webp 1467w'), 'the published photo is one of the steps');
  const rules = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).headers;
  const rule = rules.find((r) => r.source === `/assets/${folder}/:path*`);
  assert.match(rule?.headers.find((h) => h.key.toLowerCase() === 'cache-control')?.value ?? '', /immutable/);
});

test('A tag is a few words in the text face, not mono capitals (guides-20261222)', () => {
  const tokens = readFileSync(new URL('../../site-tokens-20261120.css', import.meta.url), 'utf8');
  const tag = tokens.match(/\.kw-tag \{([^}]*)\}/)[1];
  assert.match(tag, /color: var\(--kw-muted\); font: 500 15px\/20px var\(--kw-f-text\);/);
  assert.doesNotMatch(tag, /uppercase|letter-spacing|--kw-f-index/);
  assert.equal(html.match(/class="kw-tag"/g).length, 1, 'Javelin\'s status is the only one');
});

test('First screen: imprint under the name, projects first, no bottom row', () => {
  const hero = html.slice(html.indexOf('<section class="hero cinematic-hero"'), html.indexOf('<section id="work"'));
  assert.ok(hero.indexOf('id="hero-title"') < hero.indexOf('class="hero-imprint"'), 'imprint after the name');
  assert.match(hero, /<strong>Leading 30<br class="imprint-turn"> mechanical engineers<\/strong><span><span class="nowrap">Mechanical Lead<\/span>&nbsp;· <span class="nowrap">Olin Electric Motorsports<\/span><\/span>/);
  assert.match(hero, /<a class="button primary hero-projects" href="#project-directory">See the 15 projects/);
  assert.match(hero, /<a class="button secondary studio-secondary" href="experience\.html">Enter Project Arcade/);
  assert.doesNotMatch(hero, /hero-baseline|hero-scroll|hero-location|FROM THE WORKSHOP|Explore the work/);
  assert.doesNotMatch(html, /↗|class="kw-arrow[ "]|M3\.5 8\.5 8\.5 3\.5/, 'no north-east arrow mark, glyph or drawn (owner, 2026-11-25)');
  // the scrolling skills strip above the name is gone (the owner asked to remove the scrolling bar on the homepage),
  // and so is its hover-card script: no strip markup, no hero-skill hook and no skills-card request anywhere on the page
  assert.doesNotMatch(html, /hero-skill|skill-strip|skills-card|Engineering tools and skills/);
  assert.doesNotMatch(html, /<script[^>]+src="skills-card-20261012\.js/);
});

test('Cache labels: the homepage requests each changed file with its release label', () => {
  // refresh-20261120 (B1/B2/B4); hover-20261203: the cards play on a rest or a press-and-hold (exploded.js, home-20261120.css);
  // hold-20261203: a hold that plays survives a drifting finger (exploded.js); motion-20261203: 60 fps card sets
  // with even cadence (exploded.js, manifest-white-20261203.json); tour4-20261206: the photo moves up with the copy once the
  // skills strip is gone (home-20261120.css); polish-20261222: phone rows, studio tile and hero fade (home-20261120.css, script.js);
  // guides-20261222: section openings, methods, card text, larger models (both sheets), the card end of a page transition;
  // assembly-20261223: steering's line drawing with its bearings and cross screws (card-drawing-20261027.js);
  // jacket-20261224: the seventeenth card, its drawing and the studio's one cell (home-20261120.css, script.js, card-drawing-20261027.js).
  for (const ref of ['site-tokens-20261120.css?v=guides-20261222', 'home-20261120.css?v=loop-20270206', 'page-transitions-20261027.js?v=flight-20270205', 'script.js?v=design-20261231',
    'card-drawing-20261027.js?v=cage-20270207', 'exploded.js?v=motion-20261203']) {
    assert.ok(html.includes(ref), ref);
  }
  // exploded.js is shared with the case page, which must request the same build.
  assert.ok(readFileSync(new URL('../../case-study.html', import.meta.url), 'utf8').includes('exploded.js?v=motion-20261203'), 'case-study.html exploded.js');
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  assert.deepEqual(links.slice(-3), ['white-home-20261011.css', 'site-tokens-20261120.css', 'home-20261120.css'], 'the overlays load after the white homepage sheet');
  const cardDrawing = readFileSync(new URL('../../card-drawing-20261027.js', import.meta.url), 'utf8');
  assert.match(cardDrawing, /const PENCIL = 0\.45;/, 'B4: the waiting pencil drawing at 45 %');
});

// A file changed again by a later release asks by that release's label.
test('Every page asks for each file a release changed by one label, the newest (guides-20261222; tours-20261224; home-20261224; notes-20261225; tours-20261227; years-20261228; tours-20261229; tours-20261230; and on, to cage-20270207)', () => {
  const pair = ['case-study.html', 'project-3d.html'], guides = {
    'home-20261120.css': ['index.html'], 'site-tokens-20261120.css': ['index.html', '404.html'], 'experience.css': ['experience.html'],
    'page-transitions-20261027.js': ['index.html', 'case-study.html', 'project-3d.html'],
    ...Object.fromEntries(['case-study.css', 'white-case-20261011.css', 'project-motion-story.css', 'project-motion-story.js'].map((f) => [f, pair])),
  };
  // 2026-12-24, three tours, the seventeenth project and AURA's new card in one release (tours-20261224): one label for every file it changed.
  const tours = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-media.js', 'case-study-supplements.js', 'project-case-3d.js', 'project-motion-story.js', 'project-model-tour-20261221.css'].map((f) => [f, pair])),
    'studio-inspector.js': ['project-3d.html'], 'home-20261120.css': ['index.html'], 'script.js': ['index.html'], 'card-drawing-20261027.js': ['index.html'],
    'project-data.js': [...pair, 'experience.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'] };
  // 2026-12-24, the second joint release of the day, five tours with their cards and exhibits (home-20261224).
  const home = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-case-3d.js', 'project-model-tour-20261221.css'].map((f) => [f, pair])),
    'studio-inspector.js': ['project-3d.html'], 'home-20261120.css': ['index.html'], 'card-drawing-20261027.js': ['index.html'],
    'project-data.js': [...pair, 'experience.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // The owner's notes on the live pages (notes-20261225): sixteen cards in a new order, the brake's black caliper and its scale from ambient, the scanner's two weeks, the propeller comparison, the carbon seat's cloth, layup and status.
  const notes = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'project-case-3d.js'].map((f) => [f, pair])), 'home-20261120.css': ['index.html'], 'script.js': ['index.html'],
    'studio-inspector.js': ['project-3d.html'], 'project-data.js': [...pair, 'experience.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // The material tests' and the line follower's guided tours, their cards, covers and exhibits, and the course in the brake tour (tours-20261227).
  const tests = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-case-3d.js', 'project-model-tour-20261221.css'].map((f) => [f, pair])),
    'studio-inspector.js': ['project-3d.html'], 'project-data.js': [...pair, 'experience.html'], 'home-20261120.css': ['index.html'], 'card-drawing-20261027.js': ['index.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // Smelly off the homepage, a year on every card and the kit as a team project (years-20261228).
  const years = { 'case-study-data.js': pair, 'project-data.js': [...pair, 'experience.html'], 'home-20261120.css': ['index.html'], 'script.js': ['index.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'] };
  // Pool Sniper's and the guitar's guided tours, their cards, covers and exhibits (tours-20261229).
  const both = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-case-3d.js'].map((f) => [f, pair])),
    'project-data.js': [...pair, 'experience.html'], 'home-20261120.css': ['index.html'], 'card-drawing-20261027.js': ['index.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // The owner's corrections of those two tours (tours-20261230).
  const fixes = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-case-3d.js', 'project-model-tour-20261221.css'].map((f) => [f, pair])), 'project-data.js': [...pair, 'experience.html'] };
  const design = { 'experience.css': ['experience.html'], ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study.css'].map(f => [f, pair])),
    'project-data.js': [...pair, 'experience.html'], ...Object.fromEntries(['styles.css', 'editorial.css', 'white-home-20261011.css', 'home-20261120.css', 'script.js', 'card-drawing-20261027.js'].map(f => [f, ['index.html']])) };
  const poolTests = { 'project-data.js': [...pair, 'experience.html'], 'case-study-data.js': pair };
  const ftc = Object.fromEntries(['case-study-supplements.js','case-study.js','case-study-data.js','project-case-3d.js','project-model-tour-20261221.css'].map(f=>[f,pair]));
  for (const name of ['home-20261120.css', 'card-drawing-20261027.js']) ftc[name]=['index.html'];
  for (const name of ['experience-entry.js', 'experience.js', 'experience-exhibits.js']) ftc[name]=['experience.html'];
  ftc["project-data.js"]=poolTests["project-data.js"];
  // The robot rebuilt to its measured size, with its card, cover, drawing and exhibit (tours-20270103).
  const robot = { ...Object.fromEntries(['case-study-supplements.js', 'case-study.js', 'project-case-3d.js'].map((f) => [f, pair])), 'home-20261120.css': ['index.html'], 'card-drawing-20261027.js': ['index.html'],
    'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // The guitar kit's two trials told in order (tours-20270105).
  const trials = { 'project-data.js': [...pair, 'experience.html'], 'case-study-supplements.js': pair };
  // No line from a caption to its part (tours-20270106).
  const lines = { 'project-model-tour-20261221.css': pair };
  // The brake rotor's V3 in every model and picture (rotor-v3-20270107).
  const rotorV3 = { ...Object.fromEntries(['case-study-data.js', 'case-study-supplements.js', 'case-study.js', 'project-case-3d.js', 'project-motion-story.js', 'detail-layout-20261222.css'].map((f) => [f, pair])), 'card-drawing-20261027.js': ['index.html'],
    'project-data.js': [...pair, 'experience.html'], 'experience-data.js': ['experience.html'], 'experience-entry.js': ['experience.html'], 'experience.js': ['experience.html'], 'experience-exhibits.js': ['experience.html'] };
  // One worst-case fatigue life, and the strength results named by what they are based on (rotor-v3-20270108).
  const oneFatigue = { ...Object.fromEntries(['case-study-data.js', 'case-study-supplements.js', 'case-study.js', 'detail-layout-20261222.css'].map((f) => [f, pair])), 'project-data.js': [...pair, 'experience.html'] };
  // The page copy as a short design review, and the steering tour's free play and sheared screws (copy-20270109).
  const copy = Object.fromEntries(['case-study-data.js', 'case-study-supplements.js', 'case-study.js', 'project-model-tour-steering-20261221.js'].map((f) => [f, pair]));
  // The Mk.7 steering in those two beats, and the steering page's subtitle (mk7-20270110).
  const mk7 = Object.fromEntries(['case-study-data.js', 'project-model-tour-steering-20261221.js', 'project-model-tour-toolkit-20261223.js'].map((f) => [f, pair]));
  // The steering tour's reading pace (pace-20270111).
  const pace = { 'project-model-tour-steering-20261221.js': pair };
  // The other tours' (the clock is the engine's) with shorter captions, and the 40 km (pace-20270112).
  const everyPace = Object.fromEntries(['case-study-data.js', 'project-model-tour-20261221.js', 'project-model-tour-brake-heat-20261223.js', 'project-model-tour-brakeSim-20261223.js', 'project-model-tour-carbonSeat-20261223.js', 'project-model-tour-education-20270103.js', 'project-model-tour-javelin-20261223.js', 'project-model-tour-lineFollower-20261227.js', 'project-model-tour-materialTest-20261227.js', 'project-model-tour-pool-20261229.js', 'project-model-tour-scanner-20261223.js', 'project-model-tour-scanner-circuit-beat-20261224.js', 'project-model-tour-seat-20261223.js', 'project-model-tour-steering-20261221.js', 'project-model-tour-telecaster-20261229.js', 'project-model-tour-vine-gasket-20261223.js', 'project-model-tour-vineRobot-20261223.js'].map((f) => [f, pair]));
  // jA/Cket as a whole in its tour (jacket-20270113).
  const whole = Object.fromEntries(['case-study.js', 'project-case-3d.js', 'project-model-tour-20261221.js'].map((f) => [f, pair]));
  // AURA's whole robot at the start of its tour, and shorter words (aura-20270113).
  const aura = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-model-tour-aura-20261223.js'].map((f) => [f, pair])), 'project-data.js': [...pair, 'experience.html'] };
  // The files two of these three changed (the reading pace, jA/Cket, AURA), released together (whole-20270113).
  const together = Object.fromEntries(['case-study.js', 'case-study-data.js'].map((f) => [f, pair]));
  // The résumé's AURA line in the PDF and on the studio's desk (resume-20270114).
  const resume = Object.fromEntries(['experience-data.js', 'experience-resume.js', 'experience-resume-assets.js', 'experience-resume-content.js', 'experience.js', 'experience-entry.js'].map((f) => [f, ['experience.html']]));
  // jA/Cket's card with the whole product, and the brake page's next picture (jacket-card-20270115).
  const jacketCard = { 'case-study.js': pair, 'home-20261120.css': ['index.html'], 'card-drawing-20261027.js': ['index.html'] };
  // Steering's and jA/Cket's tours told in a clearer order, and the steering page's chapters with them (order-20270115).
  // Tolerances on the brake, scanner and pool pages (their data with the two above), the same label.
  const order = Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-supplements.js', 'project-model-tour-20261221.css', 'project-model-tour-steering-20261221.js', 'project-model-tour-jacket-20270113.js', 'project-model-tour-brake-making-20261223.js', 'project-model-tour-clock-20270112.js', 'project-model-tour-pool-20261229.js', 'project-model-tour-scanner-20261223.js'].map((f) => [f, pair]));
  // The steering tour's opening, the Javelin's first prototype, the material tests' changes of scene and jA/Cket's corrected model (fixes-20270116).
  const last = { ...Object.fromEntries(['case-study.js', 'case-study-data.js', 'case-study-media.js', 'case-study-supplements.js', 'project-model-tour-20261221.js', 'project-model-tour-jacket-20270113.js', 'project-model-tour-jacket-data-20261224.js', 'project-model-tour-jacket-tools-20261224.js', 'project-model-tour-javelin-20261223.js', 'project-model-tour-javelin-prototype-20270116.js', 'project-model-tour-materialTest-20261227.js', 'project-model-tour-materialTest-chart-20261227.js', 'project-model-tour-materialTest-rig-20261227.js', 'project-model-tour-pace-20270111.js', 'project-model-tour-steering-20261221.js'].map((f) => [f, pair])), 'project-data.js': [...pair, 'experience.html'] };
  // The Mk.7 seat's side-load step, and the steering tour's opening without the Mk.7 (seat-20270117).
  const side = Object.fromEntries(['case-study-data.js', 'case-study-supplements.js', 'case-study.js', 'project-model-tour-render-20261221.js', 'project-model-tour-seat-20261223.js', 'project-model-tour-steering-20261221.js'].map((f) => [f, pair]));
  // The realism release: the list its label tool wrote (tools/release-20270118/labels.py), every file changed since 6c2c4ad7.
  const real = JSON.parse(readFileSync(new URL('../release-20270118/labels.json', import.meta.url), 'utf8')).files;
  // The guitar's switch the common way round (switch-20270119): its tour, rig and live pictures are new files; no page asks for the three before them any more.
  const switched = Object.fromEntries(['case-study.js', 'project-model-tour-20261221.js', 'project-model-tour-clock-20270112.js', 'project-model-tour-telecaster-20270119.js', 'project-model-tour-tele-rig-20270119.js', 'project-model-tour-tele-live-20270119.js'].map((f) => [f, pair]));
  for (const old of ['telecaster', 'tele-rig', 'tele-live']) for (const list of [everyPace, real]) delete list[`project-model-tour-${old}-20261229.js`];
  // The guitar's pickguard follows the body's waist (guard-20270120): its numbers, the page's list of packages, and the files that name the new cover, line drawing and studio exhibit.
  const guard = { ...Object.fromEntries(['telecaster-frame-20261229.js', 'project-case-3d.js', 'case-study.js'].map((f) => [f, pair])), 'card-drawing-20261027.js': ['index.html'], ...Object.fromEntries(['experience-entry.js', 'experience.js', 'experience-exhibits.js'].map((f) => [f, ['experience.html']])) };
  // The studio's exhibits open plays (play-20270119).
  const play = Object.fromEntries(['experience.js', 'experience-entry.js', 'experience.css'].map((f) => [f, ['experience.html']]));
  // The room has become Project Arcade: its name in the case pages (arcade-20270202); then the CFD project and Smelly left the site (arcade-20270203).
  const arcade = { 'case-study.js': pair };
  // The card's cover flies into its project page in laptop windows too, and the page's model waits for the landing (flight-20270205).
  const flight = { 'page-transitions-20261027.js': ['index.html', ...pair], 'project-case-3d.js': pair, 'project-model-tour-20261221.css': pair };
  // One picture and three steps in the Approach section (loop-20270206).
  const loop = { 'home-20261120.css': ['index.html'] };
  // The steering's lower bearing cage as it is on the car, printed and black: its line, its package, its pictures and the files that name them (cage-20270207).
  const cage = { ...Object.fromEntries(['case-study-supplements.js', 'case-study.js', 'project-case-3d.js', 'project-model-tour-steering-20261221.js'].map((f) => [f, pair])), 'studio-inspector.js': ['project-3d.html'], 'card-drawing-20261027.js': ['index.html'] };
  const newest = (file, label) => (file in cage ? 'cage-20270207' : file in loop ? 'loop-20270206' : file in flight ? 'flight-20270205' : file in arcade ? 'arcade-20270203' : file in play ? 'play-20270119' : file in guard ? 'guard-20270120' : file in switched ? 'switch-20270119' : file in real ? 'real-20270118' : file in side ? 'seat-20270117' : file in last ? 'fixes-20270116' : file in order ? 'order-20270115' : file in jacketCard ? 'jacket-card-20270115' : file in resume ? 'resume-20270114' : file in together ? 'whole-20270113' : file in aura ? 'aura-20270113' : file in whole ? 'jacket-20270113' : file in everyPace ? 'pace-20270112' : file in pace ? 'pace-20270111' : file in mk7 ? 'mk7-20270110' : file in copy ? 'copy-20270109' : file in oneFatigue ? 'rotor-v3-20270108' : file in rotorV3 ? 'rotor-v3-20270107' : file in lines ? 'tours-20270106' : file in trials ? 'tours-20270105' : file in robot ? 'tours-20270103' : file in ftc ? 'tours-20270102' : file in poolTests ? 'pool-20270101' : file in design ? 'design-20261231' : file in fixes ? 'tours-20261230' : file in both ? 'tours-20261229' : file in years ? 'years-20261228' : file in tests ? 'tours-20261227' : file in notes ? 'notes-20261225' : file in home ? 'home-20261224' : file in tours ? 'tours-20261224' : label);
  const text = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), pages = Object.fromEntries(['index.html', '404.html', 'case-study.html', 'project-3d.html'].map((f) => [f, text(f)]));
  // Project Arcade (2026-12-29) asks for the site's files from its own script and from the modules that script brings; the old room's own files are gone, and with them their labels.
  pages['experience.html'] = ['experience.html', 'arcade-20270122.js', 'arcade-resume-20270122.js', 'experience-resume.js', 'play/20270204/models.js'].map(text).join('\n');
  for (const list of [guides, tours, home, notes, tests, years, both, design, ftc, robot, rotorV3, resume, real, guard, play, arcade]) for (const f of ['experience.js', 'experience.css', 'experience-entry.js', 'experience-data.js']) delete list[f];
  for (const [label, changed] of [['guides-20261222', guides], ['tours-20261224', tours], ['home-20261224', home], ['notes-20261225', notes], ['tours-20261227', tests], ['years-20261228', years], ['tours-20261229', both], ['tours-20261230', fixes], ['design-20261231', design], ['pool-20270101', poolTests], ['tours-20270102',ftc], ['tours-20270103', robot], ['tours-20270105', trials], ['tours-20270106', lines], ['rotor-v3-20270107', rotorV3], ['rotor-v3-20270108', oneFatigue], ['copy-20270109', copy], ['mk7-20270110', mk7], ['pace-20270111', pace], ['pace-20270112', everyPace], ['jacket-20270113', whole], ['aura-20270113', aura], ['whole-20270113', together], ['resume-20270114', resume], ['jacket-card-20270115', jacketCard], ['order-20270115', order], ['fixes-20270116', last], ['seat-20270117', side], ['real-20270118', real], ['switch-20270119', switched], ['guard-20270120', guard], ['play-20270119', play], ['flight-20270205', flight], ['loop-20270206', loop], ['cage-20270207', cage]]) for (const [file, where] of Object.entries(changed)) for (const [page, source] of Object.entries(pages)) {
    const labels = source.split(/["'/\s]/).filter((part) => part === file || part.startsWith(`${file}?`));
    assert.deepEqual([...new Set(labels.filter((part) => part !== file))], where.includes(page) ? [`${file}?v=${newest(file, label)}`] : [], `${page}: ${file}`);
  }
});

test('One 1px line is the rule under a picture and its slider\'s track; a figure in a sentence keeps a plain hyphen', () => {
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const phone = css.slice(css.indexOf('phones: the projects as compact rows')).match(/@media \(max-width: 600px\) \{\n([\s\S]*?)\n\}/)[1];
  assert.match(phone, /\.project-card:not\(\.project-card--studio\)::before \{ position: absolute; inset: auto 0 0;/, 'the rule runs across the whole row');
  // the track adds no line of its own at rest: only what the card has played is inked over the rule
  // (guides-20261222: the cards above 600px have it too, so the rule left the phones' block; still one of each)
  assert.match(css, /\n\.white-home \.card-explode-controls input::-webkit-slider-runnable-track \{\n  position: relative; top: var\(--drop\); height: 1px; border-radius: 0;\n  background: linear-gradient\(to right, #6b7782 0 var\(--explode-progress, 0%\), #0000 var\(--explode-progress, 0%\) 100%\);/);
  assert.match(css, /\n\.white-home \.card-explode-controls input::-moz-range-track \{ height: 1px; background: none; \}/);
  assert.equal((css.match(/slider-runnable-track|moz-range-track/g) || []).length, 2, 'no other rule for the track');
  // Inter's tabular figures widen the hyphen: "2,206 - point"
  assert.match(css, /\.project-body \.fig \{ white-space: nowrap; font-variant-numeric: normal; \}/);
});

test('No north-east arrow marks anywhere on the site (owner, 2026-11-25)', () => {
  const read = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  const NE = /[↖-↙⇖-⇙⬈-⬋]|&#8599;|&#x2197;|&nearr;|\2197|\u2197|class="kw-arrow[ "]|M3\.5 8\.5 8\.5 3\.5/i;
  for (const f of ['index.html', '404.html', 'case-study.html', 'project-3d.html', 'experience.html', 'case-study.js', 'project-case-3d.js',
    'project-motion-story.js', 'project-motion-arrival.js', 'script.js', 'arcade-20270122.js', 'arcade-resume-20270122.js', 'experience-resume.js', 'studio-navigation.js',
    'case-study-data.js', 'case-study-supplements.js', 'project-data.js', 'site-tokens-20261120.css', 'home-20261120.css',
    'case-study.css', 'white-case-20261011.css', 'arcade-20270122.css', 'arcade-resume-20270122.css']) {
    assert.doesNotMatch(read(f), NE, f);
  }
  assert.doesNotMatch(read('case-study.js'), /next-arrow/, 'the next-case link has no arrow');
  // the same-tab studio invitation keeps its plain right arrow (case-study.css draws it)
  assert.match(read('case-study.js'), /Project Arcade`\)\} <span aria-hidden="true">→<\/span><\/a>/);
  // the new-tab hints stay for screen readers
  for (const f of ['case-study.html', 'project-3d.html']) assert.match(read(f), /Resume<span class="sr-only"> \(PDF, opens in a new tab\)<\/span>/, f);
  assert.match(read('experience-resume.js'), /aria-label="Open résumé PDF in a new tab"/);
});

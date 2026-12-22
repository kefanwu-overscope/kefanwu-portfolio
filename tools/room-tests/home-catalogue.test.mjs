// Homepage catalogue pins (site refresh batch 1, refresh-20261120; plan B2):
// card order, hanging case numbers 01-16, the inked-figure allowlist (real measured, built,
// calculated or design-review results only; targets stay in body weight), Javelin's status tag,
// the filter counts, and the first-screen and catalogue apparatus that replaced the old notes.
// Run: node --test tools/room-tests/home-catalogue.test.mjs (no browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const ORDER = ['steering', 'vineRobot', 'brakeSim', 'scanner', 'javelin', 'materialTest', 'aura', 'carbonSeat', 'seat', 'ansysCfd', 'pool', 'lineFollower', 'formlabs', 'telecaster', 'education', 'ftc'];
// Each inked figure is checked against the project's verification basis (case-study-data.js):
// steering 0.9 kg bearing-cage mass (built revision), brakeSim -23 % mass and -19 % inertia (design
// review), scanner 2,206 readings (measured scan), aura 300 lb carried (measured), lineFollower
// 428 g -> 284 g, -33.6 % (measured).
const ALLOW = { steering: ['0.9 kg'], brakeSim: ['23%', '19%'], scanner: ['2,206-point'], aura: ['300 lb'], lineFollower: ['33.6%'] };
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const cards = [...html.matchAll(/<article class="project-card"[^>]*data-category="([^"]+)"[^>]*data-project="([^"]+)">([\s\S]*?)<\/article>/g)]
  .map(([, cat, key, body]) => ({ key, cat: cat.split(/\s+/), body }));

test('16 cards in the project order, each with its hanging case number', () => {
  assert.deepEqual(cards.map((c) => c.key), ORDER);
  cards.forEach((c, i) => {
    const no = c.body.match(/<span class="card-no" aria-hidden="true">(\d+)<\/span>/);
    assert.ok(no, `${c.key} has a case number`);
    assert.equal(no[1], String(i + 1).padStart(2, '0'), `${c.key} is ${i + 1}`);
    // number outside .project-body, so the search (script.js reads .project-body) never matches it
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

test('Javelin carries its In progress tag; the CFD workflow download is a text link in the meta line', () => {
  const jav = cards.find((c) => c.key === 'javelin').body;
  assert.match(jav, /<p class="project-status"><span class="kw-tag">In progress<\/span><\/p>/);
  assert.match(strip(jav.match(/<p class="project-sub">([\s\S]*?)<\/p>/)[1]), /300 km\/h target/, 'the target stays in the body text');
  const cfd = cards.find((c) => c.key === 'ansysCfd').body;
  assert.match(cfd, /<p class="project-meta">[\s\S]*?<a class="project-download-text" href="assets\/claude_ansys_cfd\.zip" download>Workflow \(\.zip\)<\/a><\/span><\/p>/);
  assert.doesNotMatch(cfd, /project-download--icon|title-row/);
});

test('Filter tabs show the number of cards carrying each tag', () => {
  const tally = {};
  for (const c of cards) for (const t of c.cat) tally[t] = (tally[t] || 0) + 1;
  const tabs = [...html.matchAll(/data-filter="(\w+)" aria-pressed="(?:true|false)">(\w+)<span class="filter-count"><span class="sr-only">, <\/span>(\d+)<span class="sr-only"> projects<\/span><\/span><\/button>/g)];
  assert.equal(tabs.length, 6);
  for (const [, f, , n] of tabs) assert.equal(+n, f === 'all' ? cards.length : tally[f], `${f} count`);
});

test('The studio closes the grid after project 16 without being a project (polish-20261222)', () => {
  const from = html.indexOf('id="project-cards"'), end = html.indexOf('</section>', from);
  const at = html.indexOf('<a class="studio-tile" href="experience.html">');
  assert.ok(at > html.indexOf('data-project="ftc"') && at < end, 'after the 16th card, inside the grid');
  assert.equal(html.match(/class="studio-tile"/g).length, 1);
  const tile = html.slice(at, html.indexOf('</a>', at));
  assert.doesNotMatch(tile, /project-card|data-project|data-category|card-no|project-body|<p[ >]/, 'no number, no count, no search text, no note');
  assert.match(tile, /<h2 id="studio-tile-title">Step inside my workshop\.<\/h2>\s*<span class="studio-entry-cta">Enter the 3D Studio<\/span>/);
  assert.match(tile, /<img src="assets\/studio-teaser-20261022\/studio-1600\.webp"[^>]* loading="lazy"/, 'the picture already on the site, not loaded early');
  // its own section stays in the page for a filter, a search and fewer columns; the style sheet and script.js show one of the two
  assert.match(html, /<section id="studio" class="studio-entry section-shell" aria-labelledby="studio-entry-title">/);
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../../script.js', import.meta.url), 'utf8');
  assert.match(css, /\.white-home \.studio-tile \{ display: none; \}\r?\n@media \(min-width: 1001px\) \{\r?\n  \.white-home \.studio-entry:not\(\.is-shown\) \{ display: none; \}/);
  assert.match(js, /studioTile\?\.classList\.toggle\("is-hidden", narrowed\);\s+studioSection\?\.classList\.toggle\("is-shown", narrowed\);/);
  assert.match(js, /const threeColumns = window\.matchMedia\("\(min-width: 1001px\)"\);/, 'the same width as the style sheet');
});

test('Phone rows: every card has its own crop, and its cover asks for the size it is drawn at (polish-20261222)', () => {
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8');
  const crops = [...css.matchAll(/\.project-card\[data-project="(\w+)"\] \{ --zoom: ([\d.]+); --cx: ([\d.]+); --cy: ([\d.]+); \}/g)];
  assert.deepEqual(crops.map((m) => m[1]), ORDER);
  // the enlarged plate always covers the square from side to side
  for (const [, key, zoom, cx] of crops) assert.ok(cx * zoom >= 0.5 && (1 - cx) * zoom >= 0.5, `${key}: no bare edge`);
  for (const c of cards) assert.match(c.body, /<img [^>]*sizes="\(max-width: 600px\) min\(64vw, 308px\),/, `${c.key} cover sizes`);
  // a row's crop is not the detail page's stage: at these widths a return crossfades instead of morphing onto it
  assert.match(css, /@media \(max-width: 600px\) \{\r?\n  \.white-home \.project-grid \{ --pic:/);
  assert.match(readFileSync(new URL('../../page-transitions-20261027.js', import.meta.url), 'utf8'), /const ROWS = 600;\r?\n\s+const landscape = \(\) => innerWidth > ROWS && /);
});

test('Section openers, no notes under headings, and the leadership spread after the grid', () => {
  for (const [num, label] of [['01', 'Projects'], ['02', 'Leadership'], ['03', 'How I work'], ['04', 'Let’s build something']]) {
    assert.match(html, new RegExp(`<p class="kw-opener"><span class="kw-num">${num}</span><span class="kw-label">${label}</span>`), `${num} ${label}`);
  }
  assert.doesNotMatch(html, /class="section-note|class="cover-note|class="studio-entry-note|data-reveal/);
  const grid = html.indexOf('id="project-cards"'), lead = html.indexOf('<section id="leadership"'), studio = html.indexOf('<section id="studio"');
  assert.ok(grid > 0 && lead > grid && studio > lead, 'leadership is its own section between the grid and the studio teaser');
  assert.ok(html.indexOf('class="leadership"', grid) > html.indexOf('</section>', grid), 'never inside the grid section');
  assert.match(html, /<img src="assets\/fsae-mk7-shop\.webp" alt="[^"]+" width="1467" height="1100"/, 'the already-public Mk.7 photo, not the hero car or the team photo');
  assert.equal((html.match(/Summer 2027/g) || []).length, 1, 'no new availability text');
});

test('First screen: imprint under the name, projects first, no bottom row', () => {
  const hero = html.slice(html.indexOf('<section class="hero cinematic-hero"'), html.indexOf('<section id="work"'));
  assert.ok(hero.indexOf('id="hero-title"') < hero.indexOf('class="hero-imprint"'), 'imprint after the name');
  assert.match(hero, /<strong>Leading 30<br class="imprint-turn"> mechanical engineers<\/strong><span><span class="nowrap">Mechanical Lead<\/span>&nbsp;· <span class="nowrap">Olin Electric Motorsports<\/span><\/span>/);
  assert.match(hero, /<a class="button primary hero-projects" href="#project-directory">See the 16 projects/);
  assert.match(hero, /<a class="button secondary studio-secondary" href="experience\.html">Enter the 3D Studio/);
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
  // skills strip is gone (home-20261120.css); polish-20261222: phone rows, studio tile and hero fade (home-20261120.css, script.js).
  for (const ref of ['site-tokens-20261120.css?v=refresh-20261120', 'home-20261120.css?v=polish-20261222', 'script.js?v=polish-20261222',
    'card-drawing-20261027.js?v=refresh-20261120', 'exploded.js?v=motion-20261203']) {
    assert.ok(html.includes(ref), ref);
  }
  // exploded.js is shared with the case page, which must request the same build.
  assert.ok(readFileSync(new URL('../../case-study.html', import.meta.url), 'utf8').includes('exploded.js?v=motion-20261203'), 'case-study.html exploded.js');
  const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  assert.deepEqual(links.slice(-3), ['white-home-20261011.css', 'site-tokens-20261120.css', 'home-20261120.css'], 'the overlays load after the white homepage sheet');
  const cardDrawing = readFileSync(new URL('../../card-drawing-20261027.js', import.meta.url), 'utf8');
  assert.match(cardDrawing, /const PENCIL = 0\.45;/, 'B4: the waiting pencil drawing at 45 %');
});

test('Phone rows: one 1px line is the row\'s rule and its slider\'s track; a figure in a sentence keeps a plain hyphen', () => {
  const css = readFileSync(new URL('../../home-20261120.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const phone = css.slice(css.indexOf('phones: the projects as compact rows')).match(/@media \(max-width: 600px\) \{\n([\s\S]*?)\n\}/)[1];
  assert.match(phone, /\.project-card:not\(\.project-card--studio\)::before \{ position: absolute; inset: auto 0 0;/, 'the rule runs across the whole row');
  // the track adds no line of its own at rest: only what the card has played is inked over the rule
  assert.match(phone, /::-webkit-slider-runnable-track \{\n    height: 1px; border-radius: 0; background: linear-gradient\(to right, #6b7782 0 var\(--explode-progress, 0%\), #0000 var\(--explode-progress, 0%\) 100%\);/);
  assert.match(phone, /::-moz-range-track \{ height: 1px; background: none; \}/);
  // Inter's tabular figures widen the hyphen: "2,206 - point"
  assert.match(css, /\.project-body \.fig \{ white-space: nowrap; font-variant-numeric: normal; \}/);
});

test('No north-east arrow marks anywhere on the site (owner, 2026-11-25)', () => {
  const read = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  const NE = /[↖-↙⇖-⇙⬈-⬋]|&#8599;|&#x2197;|&nearr;|\2197|\u2197|class="kw-arrow[ "]|M3\.5 8\.5 8\.5 3\.5/i;
  for (const f of ['index.html', '404.html', 'case-study.html', 'project-3d.html', 'experience.html', 'case-study.js', 'project-case-3d.js',
    'project-motion-story.js', 'project-motion-arrival.js', 'script.js', 'experience.js', 'experience-resume.js', 'studio-navigation.js',
    'case-study-data.js', 'case-study-supplements.js', 'project-data.js', 'experience-data.js', 'site-tokens-20261120.css', 'home-20261120.css',
    'case-study.css', 'white-case-20261011.css', 'experience.css']) {
    assert.doesNotMatch(read(f), NE, f);
  }
  assert.doesNotMatch(read('case-study.js'), /next-arrow/, 'the next-case link has no arrow');
  // the same-tab studio invitation keeps its plain right arrow (case-study.css draws it)
  assert.match(read('case-study.js'), /3D Studio <span aria-hidden="true">→<\/span><\/a>/);
  // the new-tab hints stay for screen readers
  for (const f of ['case-study.html', 'project-3d.html']) assert.match(read(f), /Resume<span class="sr-only"> \(PDF, opens in a new tab\)<\/span>/, f);
  assert.match(read('experience-resume.js'), /aria-label="Open résumé PDF in a new tab"/);
});

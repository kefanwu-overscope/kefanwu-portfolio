// The project pages' small labels, links and result figures (guides-20261222; case-study.html, project-3d.html):
// - every small label has the homepage's look: Inter 500, 15/20 px, sentence case, no extra spacing, #4b535b. One rule
//   sets it. Mono is for numbers that stand alone; the kind of evidence is ink; blue is for links and the current chapter.
// - a link's line is a real underline under its words only.
// - five results open with their figure, set large. Number and sentence stay one text: a screen reader hears it once.
// - in the three facts a number never leaves its unit, pair or range at the end of a line, no line starts
//   on a dash, and the last word stands with the one before it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const text = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = text('case-study.css'), white = text('white-case-20261011.css'), renderer = text('case-study.js');
const SHEETS = ['case-study.css', 'white-case-20261011.css', 'detail-layout-20261222.css', 'project-motion-story.css', 'project-model-tour-20261221.css'];
const rules = SHEETS.flatMap((file) => [...text(file).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ file, selector: selector.trim(), body })));
const data = vm.createContext({ window: {} });
vm.runInContext(text('case-study-data.js'), data);
const pages = data.window.caseStudyData;

test('One rule gives every small label the homepage\'s look', () => {
  const [, selectors, body] = /\n(\.eyebrow, [^{]*)\{([^}]*)\}/.exec(css);
  for (const label of ['.eyebrow', '.case-summary dt', '.verification-table thead th', '.verification-cell-label', '.evidence-type', '.evidence-basis', '.source-spec dt', '.documented-specs dt', '.bom-table thead th']) {
    assert.ok(selectors.split(/,\s*/).map((s) => s.trim()).includes(label), label);
  }
  assert.match(body, /color: var\(--label\); font: 500 15px\/20px "Inter", "Inter Fallback", sans-serif;/);
  assert.match(text('home-20261120.css'), /\.hero \.eyebrow \{[^}]*font: 500 15px\/20px/, 'the homepage label it follows');
  assert.match(white, /--label: #4b535b;/); assert.match(text('site-tokens-20261120.css'), /#4b535b/);
  // Nothing sets a label back to small spaced capitals, or a colour, size or family of its own (the step count is a number).
  for (const { file, selector, body: own } of rules) {
    assert.doesNotMatch(own, /text-transform: *uppercase/, `${file} ${selector}`);
    if (/\.(eyebrow|evidence-type|evidence-basis|verification-cell-label|tour-eyebrow|tour-evidence)\b|\.case-summary dt|\.case-tour-facts dt/.test(selector) && !/^\.eyebrow, /.test(selector)) {
      assert.doesNotMatch(own, /letter-spacing|font-family|--font-mono|--accent/, `${file} ${selector}`);
    }
  }
});

test('The kind of evidence is ink, chapter numbers are grey, mono is for numbers', () => {
  assert.match(css, /\n\.evidence-type, \.evidence-basis \{[^}]*color: var\(--ink\); \}/);
  assert.match(text('project-model-tour-20261221.css'), /\.case-tour \.tour-evidence:not\(:empty\) \{[^}]*font-weight: 500;[^}]*color: #111316; \}/);
  assert.match(css, /\n\.mono \{ color: var\(--muted\); font: 13px\/20px var\(--font-mono\);/);
  for (const { selector, body } of rules) if (/chapter-nav \.mono/.test(selector)) assert.doesNotMatch(body, /color|font/, 'the chapter bar\'s numbers take the grey of .mono');
  // What the renderer marks as mono holds a number and nothing else.
  for (const [, inner] of renderer.matchAll(/class="mono"[^>]*>([^<]*)</g)) assert.match(inner, /^\$\{number\(index \+ 1\)\}$/, inner);
});

test('A link\'s line is an underline under its words, not under its arrow or its 44px box', () => {
  assert.match(css, /\n\.link-text \{ text-decoration: underline 1px #8a9299; text-underline-offset: 4px; \}/);
  assert.match(css, /\n:is\(\.reading-primary, \.chapter-detail-link, a:hover, button:hover\) > \.link-text \{ text-decoration-color: currentColor; \}/, 'blue under blue');
  for (const { file, selector, body } of rules) {
    if (/\.(text-link|case-reading-actions a|reading-primary|chapter-detail-link|gallery-browse|case-contact a|tour-explore|motion-skip)\b/.test(selector)) assert.doesNotMatch(body, /border-bottom/, `${file} ${selector}`);
  }
  assert.match(renderer, /const linkText = \(words\) => `<span class="link-text">\$\{words\}<\/span>`;/);
  for (const [tag] of renderer.matchAll(/<(?:a|button) class="(?:text-link|chapter-detail-link|motion-skip)[^`]*?<\/(?:a|button)>/g)) assert.match(tag, />(?:\$\{linkText\(|<span class="link-text">)/, tag.slice(0, 90));
  // Over a live model the story's button changes its words, and one of the two has an arrow.
  assert.match(text('project-motion-story.js'), /mode\.innerHTML = free \? '<span class="link-text">Back to the story<\/span> <span aria-hidden="true">↓<\/span>' : '<span class="link-text">Explore freely<\/span>';/);
  // The story's own links stand over the line drawing, whose white starts at the underline.
  const over = +/\n\.motion-story-heading \{[^}]*z-index:(\d+)/.exec(text('project-motion-story.css'))[1];
  assert.ok(over > +/drawing\.style\.cssText = '[^']*z-index:(\d+)/.exec(text('project-motion-arrival.js'))[1]);
  // The lightbox's and the tour's are words only and take the line themselves.
  assert.match(css, /\n\.lightbox-actions a \{[^}]*text-decoration: underline 1px #8a9299; text-underline-offset: 4px; \}/);
  assert.match(text('project-model-tour-20261221.css'), /\n\.tour-explore \{[^}]*text-decoration: underline 1px #8a9299; text-underline-offset: 4px; \}/);
  const contact = /<p class="case-contact">.*?<\/p>/.exec(renderer)[0];
  assert.equal(contact.split('<a ').length, contact.split('${linkText(').length, 'each contact link');
  assert.match(renderer, /const jumpLabel = \(full, short\) => linkText\(/, 'the three first links');
});

// The renderer's own lines, run on a page's data.
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const source = /\n  const VALUE = [\s\S]*?\n  const summaryRows = editorial\.summary\.map\([\s\S]*?\n  \}\)\.join\(''\);/.exec(renderer)[0];
const summary = (editorial) => vm.runInNewContext(`${source}\nsummaryRows`, { editorial, escape });

test('Six results open with their figure; the other eleven keep their sentence', () => {
  const FIGURES = { steering: '0.9 kg', brakeSim: '23%', jacket: '17°C', scanner: '2,206', aura: '300 lb', lineFollower: '33.6%' };
  assert.equal(Object.keys(pages).length, 17);
  for (const [key, editorial] of Object.entries(pages)) {
    assert.deepEqual([...editorial.summary].map(([label]) => label), ['My role', 'Result', 'Status'], key);
    assert.deepEqual([...editorial.summary].map((row) => row[2]), [undefined, FIGURES[key], undefined], key);
    const html = summary(editorial), figures = [...html.matchAll(/<dd><span class="result-figure">([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(figures, key in FIGURES ? [`${FIGURES[key]} `] : [], key);
    // The page's text is the stored sentence, once and unbroken (copied too: the space after the figure is kept with it).
    assert.deepEqual([...html.matchAll(/<dd>(.*?)<\/dd>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')), [...editorial.summary].map((row) => escape(row[1])), key);
    if (key in FIGURES) assert.match(editorial.summary[1][1].slice(FIGURES[key].length), /^ [a-z]/, `${key}: the words run on`);
  }
  // The figure fills a line of its own as an inline block: still one sentence to a screen reader, and no forced break,
  // which would switch off the balance of the words after it.
  assert.match(css, /\n\.result-figure \{ display: inline-block; width: 100%;[^}]*white-space: pre; \}/);
  assert.doesNotMatch(css, /\.result-figure::after/);
  assert.match(css, /\n\.case-summary dd \{[^}]*text-wrap: balance; \}/);
  assert.match(css.slice(css.indexOf('--gutter: 20px;')), /\n  \.case-summary dd \{ text-wrap: pretty; \}/, 'on phones the lines fill the narrow column');
});

test('In the three facts a number stays with its unit, pair and range, a dash with the word before it, and the last word with its neighbour', () => {
  const KEPT = {
    steering: ['Mechanical Lead.', '3.5 in', 'the driver.', 'model predictions.'],
    vineRobot: ['45-run experiment.', '45 runs', '1.2 psi', 'was reinforced.', '5 psi', '1.5 psi', '5 psi.'],
    javelin: ['project —', '26-item', 'requirements matrix.', '23 of 26 requirements', 'April 2026', '300 km/h', 'next steps.'],
    // (its role ends in a name: read from the page's data, not written out here)
    scanner: [pages.scanner.summary[0][1].split(' ').slice(-2).join(' '), '140 × 165 mm.', 'sensor range.'],
    brakeSim: ['project —', 'fatigue analysis.', '350–450°C', '(target 80%).', 'vehicle data.'],
    jacket: ['four —', 'control design.', '6 minutes,', '96 W.', 'was seen.', 'was measured.'],
    aura: ['Engineer —', 'fabricated mounts.', '200 lb', 'payload target.', 'identified redesign.'],
    carbonSeat: ['project —', 'service access.', '20 main', '5–10', 'patch plies.', 'on Mk.8.'],
    seat: ['driver seat.', '5052-H32', 'car’s seat.', 'a failure.'],
    materialTest: ['cross-section model.', '30 membrane', '11 bamboo', 'EI =', '0.672 ± 0.063 N·m².'],
    ansysCfd: ['project —', '11 observed', 'surface fidelity.'],
    pool: ['launcher project.', 'shot strength.', 'separate checks.'],
    lineFollower: ['project —', 'controller tuning.', '428 g', '284 g,', '4 to 8 mm.', '18 s,', 'both changes.', 'under-15-second', 'not reached.'],
    formlabs: ['2.5 days;', 'lead-screw actuator.', 'repeat run.'],
    telecaster: ['project —', 'after CNC.', 'output jack.'],
    education: ['project —', 'education kit.', '80 prototype', '100 goal;', '15-year-olds', '45 minutes.', 'repeatable timing.'],
    ftc: ['2022–2023', 'and drive.', '2022–2023', 'May 2022', 'May 2023.'],
  };
  for (const [key, editorial] of Object.entries(pages)) {
    assert.deepEqual([...summary(editorial).matchAll(/<span class="nowrap">([^<]*)<\/span>/g)].map((m) => m[1]), KEPT[key], key);
  }
  assert.match(css, /\n\.case-summary \.nowrap \{ white-space: nowrap; \}/);
  assert.doesNotMatch(renderer, /\(\?<[=!]/, 'a lookbehind stops the whole script in an older Safari');
});

test('On a short window the space above the title gives way first', () => {
  const rule = /\n\.case-hero \{ padding-top: clamp\(32px, min\(4\.5vw, 10vh - 26px\), 64px\); \}/;
  assert.match(css, rule);
  const top = (w, h) => Math.min(64, Math.max(32, Math.min(.045 * w, .1 * h - 26)));
  assert.equal(top(1440, 900), 64); assert.equal(top(2000, 1000), 64); assert.equal(top(1366, 1024), .045 * 1366);
  assert.ok(top(1366, 657) < 40 && top(1486, 750) === 49 && top(1280, 649) < 39 && top(390, 844) === 32);
});

test('Beside the words, a tour\'s views keep the room they were framed in where the page\'s margin is 36 px', () => {
  const render = text('project-model-tour-render-20261221.js');
  // Up to 1100 px wide the margin went from 56 to 36 px. Without this the views grew by the difference and came up to 6 px nearer the words,
  // in windows (900 to 1000 px wide) where the mill's vise and the tailstock already stand 0 to 15 px from them.
  assert.match(render, /const room = Math\.max\(56, gutter\);\n\s*return \{ x: room, [^}]*width: width - 2 \* room, [^}]*caption: caption \+ Math\.max\(0, room - captionX\), [^}]*gutter: room, captionX \};/);
  // On the released margin (56 px) and on the wide one (64 px) it changes nothing: the words' place and the room are the margin's own.
  const available = (width, gutter, caption, gap) => { const room = Math.max(56, gutter); return width - gutter - room - (caption + Math.max(0, room - gutter)) - gap; };
  assert.equal(available(960, 36, 250, 40), 960 - 2 * 56 - 250 - 40, 'the room of the released page');
  assert.equal(available(1280, 64, 330, 51), 1280 - 2 * 64 - 330 - 51);
});

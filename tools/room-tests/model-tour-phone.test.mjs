// The tours on phones (guides-20261222): one name for a step (in the control row), a 20 px title over a 15 px sentence, the leader from the
// title. Here the source: the stylesheet's phone block, the leader's start and the words' wrapping. In Chrome, with every
// caption of both tours: tools/hero-tests/model-tour-phone.test.cjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { keepTogether } from '../../project-model-tour-20261221.js';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const css = await read('project-model-tour-20261221.css'), START = css.indexOf('/* ---- phones (guides-20261222');

test('The phone block stands alone: every rule in it is inside a query of the page\'s phone width or narrower', async () => {
  assert.ok(START > 0);
  const phones = css.slice(START).replace(/\/\*[\s\S]*?\*\//g, ''), widths = [...phones.matchAll(/@media \(max-width: (\d+)px\) \{/g)].map((m) => Number(m[1]));
  let rest = phones, at;
  while ((at = rest.indexOf('@media')) >= 0) { // each block out, whole: nothing may be left
    let depth = 0, end = rest.indexOf('{', at);
    do { depth += rest[end] === '{' ? 1 : rest[end] === '}' ? -1 : 0; end += 1; } while (depth);
    rest = rest.slice(0, at) + rest.slice(end);
  }
  assert.equal(rest.trim(), '');
  // (and after them the heights of ten tours' own caption boxes: the AURA module's, the cooling module's, the scanner's, the material tests', the brake's, the Javelin's, the Mk.7 seat's, the guitar's and the FTC robot's; and, of fourteen steps like the vine's, jA/Cket's, and steering's; last, layout-20261228, more room for the brake's)
  assert.deepEqual(widths, [700, 367, 359, 330, 350, 700, 367, 700, 404, 700, 367, 700, 389, 367, 700, 379, 385, 700, 359, 700, 359, 359, 700, 359, 389, 479, 339]);
  assert.match(await read('case-study.css'), /@media \(max-width: 700px\) \{\s*(?:\/\*[^*]*\*\/\s*)?:root \{ --gutter: 20px;/, 'the page\'s own phone width');
  assert.match(await read('project-model-tour-20261221.js'), /const onPhone = \(\) => phone\(\) && window\.innerWidth <= 700;/, 'and the engine\'s');
});

test('The phone block: the label over the title goes, the title is 20 px and the sentence 15 px, and the kind of evidence stays', () => {
  const phones = css.slice(START);
  assert.match(phones, /\.case-tour \.tour-eyebrow \{ display: none; \}/);
  assert.match(phones, /\.case-tour \.tour-title \{ font-size: 20px;/); assert.match(phones, /\.case-tour \.tour-line \{ [^}]*font-size: 15px;/);
  assert.equal([...phones.matchAll(/\.tour-title \{[^}]*font-size/g)].length, 1, 'no narrower width sets a smaller title');
  assert.equal([...phones.matchAll(/\.tour-line \{[^}]*font-size/g)].length, 1, 'nor a smaller sentence');
  assert.doesNotMatch(phones, /tour-evidence|#[0-9a-f]{3,6}\b|rgb|shadow|gradient|radius/i, 'no colour or ornament of its own; the word for the evidence as everywhere');
});

// The renderer's own measureCaption over boxes given by hand (`rise`: how far below its place each of the words still is, as the engine moves them).
const measured = async (boxes, rest, rise = {}) => {
  const source = await read('project-model-tour-render-20261221.js');
  const start = source.indexOf('  function measureCaption() {'), body = source.slice(start, source.indexOf('\n  }', start) + 4);
  const rect = ([left, top, width, height]) => ({ left, top, width, height, right: left + width, bottom: top + height });
  const node = (box, more, risen = 0) => ({ getBoundingClientRect: () => rect([box[0], box[1] + risen, box[2], box[3]]), firstChild: {}, style: { transform: risen ? `translateY(${risen.toFixed(2)}px)` : '' }, ...more });
  const parts = { '.tour-title': node(boxes.title, { offsetTop: rest }, rise.title), '.tour-line': node(boxes.line, {}, rise.line), '.tour-eyebrow': node(boxes.label, {}, rise.label) };
  const caption = { ...node(boxes.caption), querySelector: (name) => parts[name] }, section = { querySelector: () => node([0, 100, 390, 581]) };
  const document = { createRange: () => { let of = null; return { selectNodeContents: (n) => { of = n; }, getClientRects: () => [of.getBoundingClientRect()] }; } };
  return new Function('section', 'tour', 'document', `${body}\nreturn measureCaption();`)(section, { caption }, document);
};
test('A leader starts from the label where it is drawn, and from the title\'s place at rest where it is not', async () => {
  const wide = await measured({ caption: [0, 585, 768, 108], label: [50, 596.4, 90, 20], title: [20, 617, 300, 21], line: [20, 643, 340, 40] }, 32);
  assert.ok(Math.abs(wide.textTop - 496.4) < 1e-9, 'a tablet: from the label, as measured');
  // display: none has an empty box at 0, 0; the title is 7 px below its place, still rising.
  const phone = await measured({ caption: [0, 585, 390, 96], label: [0, 0, 0, 0], title: [20, 600, 300, 24], line: [20, 630, 340, 44] }, 8);
  assert.equal(phone.textTop, 493);
  assert.equal(phone.right, 360);
});
test('A leader asked for while the words are still rising starts where it does once they rest (it is measured once a beat)', async () => {
  for (const boxes of [{ caption: [80, 240, 330, 200], label: [80, 240, 90, 14], title: [80, 264, 300, 28], line: [80, 304, 320, 46] }, { caption: [0, 585, 768, 108], label: [50, 596.4, 90, 20], title: [20, 617, 300, 21], line: [20, 643, 340, 40] }]) {
    const still = await measured(boxes, 24), rising = await measured(boxes, 24, { label: 6.12, title: 7.61, line: 8 });
    for (const key of ['titleMid', 'textTop', 'right', 'left']) assert.ok(Math.abs(still[key] - rising[key]) < 1e-9, `${key}: ${rising[key]}, at rest ${still[key]}`);
    assert.ok(Math.abs(still.titleMid - (boxes.title[1] + boxes.title[3] / 2 - 100)) < 1e-9);
  }
});

test('On phones a pressure keeps its unit when a caption wraps; elsewhere captions wrap as before', () => {
  assert.equal(keepTogether('119.5 MPa peak stress; 5 psi, 9 lines, 27 mm', true), '119.5\u00a0MPa peak stress; 5\u00a0psi, 9 lines, 27\u00a0mm');
  assert.equal(keepTogether('119.5 MPa peak stress; 5 psi, 27 mm'), '119.5 MPa peak stress; 5 psi, 27\u00a0mm');
  for (const phone of [false, true]) assert.equal(keepTogether('a 140 × 165 mm region, 3.3× the pressure', phone), 'a 140\u00a0×\u00a0165\u00a0mm region, 3.3× the pressure');
});

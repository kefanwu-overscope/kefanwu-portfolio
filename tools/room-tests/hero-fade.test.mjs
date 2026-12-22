// The hero's fade (home-20261120.css, "2026-12-22: hero fade"): the photo gives way to the page
// through its own masks. Chrome measures the result (tools/hero-tests/hero-halo-20261024.cjs); this
// keeps the parts that a later edit could break without anyone looking at the page.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const css = (await read('home-20261120.css')).replaceAll('\r\n', '\n');
const block = css.split('2026-12-22: hero fade (start)')[1]?.split('2026-12-22: hero fade (end)')[0] ?? '';
const rules = block.replace(/\/\*[\s\S]*?\*\//g, '');

test('The hero fade is one block that paints nothing over the photo', () => {
  assert.equal(css.split('hero fade (start)').length, 2, 'one block');
  assert.match(rules, /@supports \(\(mask-image: linear-gradient[^{]*\(height: 100svh\) \{/, 'browsers without masks keep the old shade');
  assert.match(rules, /\.white-home \.hero-copy::before \{ content: none; \}/, 'no white plate behind the copy');
  assert.match(rules, /\.white-home \.hero-copy \{ text-shadow: none; \}/, 'no white outline on the letters');
  assert.doesNotMatch(rules, /background(?:-color)?:|box-shadow|backdrop-filter|filter: (?!none)/, 'only masks on the photo');
  assert.match(rules, /\.hero-photo-background \{\s*opacity: 1; filter: none;/, 'the photo keeps its own pixels where it shows');
});

test('The car keeps the outline recorded for this photo, and its mask comes with the stylesheet', async () => {
  const { masks } = JSON.parse(await read('assets/hero-fsae-context-20261022/provenance.json'));
  const hull = masks.find((mask) => mask.hull).hull.map((point) => point.join(' '));
  const uris = [...rules.matchAll(/--fade-car: url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((match) => match[1]);
  assert.equal(uris.length, 2, 'inline, so the first paint of the photo waits for no other file; upright tablets have a softer one');
  const x = hull.map((point) => Number(point.split(' ')[0])), y = hull.map((point) => Number(point.split(' ')[1])), size = (list) => Math.max(...list) - Math.min(...list);
  for (const svg of uris.map(decodeURIComponent)) {
    assert.match(svg, /width='2200' height='1238'/);
    assert.equal(svg.match(/ d='M([^']+)Z'/)[1], hull.join(' '));
    // The blur must start outside the outline: half the stroke is at least three standard deviations.
    const [blur, stroke] = [/stdDeviation='([\d.]+)'/, /stroke-width='([\d.]+)'/].map((re) => Number(svg.match(re)[1]));
    assert.ok(stroke / 2 >= 3 * blur, `${stroke / 2} >= 3 x ${blur}`);
    // It must also end inside the filter's region (percentages of the outline's box), or it is cut to a straight edge.
    const [left, top] = svg.match(/<filter id='f' x='-(\d+)%' y='-(\d+)%'/).slice(1).map((v) => Number(v) / 100);
    assert.ok(left * size(x) >= stroke / 2 + 2.5 * blur && top * size(y) >= stroke / 2 + 2.5 * blur, `room for the blur: ${left * size(x)}, ${top * size(y)}`);
  }
  assert.doesNotMatch(await read('index.html'), /context-mask/, 'no preload of a mask no page draws');
});

test('Every ramp of the fade runs one way', () => {
  const alphas = (name) => {
    const list = rules.match(new RegExp(`--fade-${name}: ([\\s\\S]*?);\\n`))[1].match(/#0000|#000\b|rgb\(0 0 0\/([\d.]+)\)/g);
    return list.map((stop) => (stop === '#0000' ? 0 : stop === '#000' ? 1 : Number(stop.match(/\/([\d.]+)/)[1])));
  };
  const rises = (list) => list.every((v, i) => !i || v >= list[i - 1]);
  for (const name of ['top', 'sweep', 'sky']) { const list = alphas(name); assert.equal(list[0], 0); assert.equal(list.at(-1), 1); assert.ok(list.length > 10 && rises(list), name); }
  const foot = alphas('level'); assert.equal(foot[0], 1); assert.equal(foot.at(-1), 0); assert.ok(foot.length > 10 && rises(foot.reverse()), 'level');
});

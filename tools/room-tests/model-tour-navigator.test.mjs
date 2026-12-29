// The tours' timeline navigator (navigator-20261215; project-model-tour-20261221.js and .css): the numbered step marks
// became one segmented timeline, a segment per beat as long as its beat, filled as it plays, with the section names
// under it (adjacent beats with the same eyebrow share one). The behaviour in Chrome (click, drag and keyboard seeks,
// a vertical swipe on the track, labels at six widths, the page height, the caption's one anchor, the leaders' shape)
// is tools/hero-tests/model-tour-navigator.test.cjs; this file checks the layout math and the source.
//
//   node --test tools/room-tests/model-tour-navigator.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { buildTimeline, beatIndexAt, trackLayout, trackTime, trackTimeAt, LABEL_GAP, LABEL_STRETCH } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR } from '../../project-model-tour-steering-20261221.js';
import { TOUR as VINE_TOUR } from '../../project-model-tour-vineRobot-20261221.js';

const root = new URL('../../', import.meta.url);
const read = (name) => fs.readFile(new URL(name, root), 'utf8');
const near = (a, b, eps, message) => assert(Math.abs(a - b) <= eps, `${message}: ${a} vs ${b}`);
const steering = buildTimeline(STEERING_TOUR), vine = buildTimeline(VINE_TOUR);

test('One group per chapter (steering: Design and Fabrication); one group for a tour without chapters (vineRobot)', () => {
  const s = trackLayout(steering), v = trackLayout(vine);
  // (machining-20261216: four Design beats removed; Design 55.2 s, the tour 110.4 s with the shaft's lathe 12.6 s)
  assert.deepEqual(s.map((g) => [g.label, g.first, g.last]), [['Design', 0, 7], ['Fabrication', 8, 14]]);
  // (wow-20261221: the validation beat closes Fabrication)
  near(s[0].span, 76.556, 1e-9, 'Design'); near(s[1].span, steering.duration - 76.556, 1e-9, 'Fabrication'); // (steering-goals-20261227: the free-play and the screws beats; was 50.2; steering-mk7-20270110: 1.25 s more each)
  assert.deepEqual(v.map((g) => [g.label, g.first, g.last]), [[null, 0, 8]]);
  near(v[0].span, 83.3, 1e-9, 'vineRobot');
});

test('Each segment is as long as its beat: its share of the group is the beat\'s duration over the group\'s', () => {
  for (const timeline of [steering, vine]) for (const group of trackLayout(timeline)) {
    assert.equal(group.beats.length, group.last - group.first + 1);
    near(group.beats[0].from, 0, 1e-12, 'starts at 0'); near(group.beats.at(-1).to, 1, 1e-12, 'ends at 1');
    group.beats.forEach((segment, k) => {
      const beat = timeline.beats[segment.index];
      near(segment.to - segment.from, beat.duration / group.span, 1e-12, `${beat.id}: length`);
      if (k) near(segment.from, group.beats[k - 1].to, 1e-12, `${beat.id}: no gap`);
    });
  }
  // The cage on the lathe (14.1 s) and the bends (7.59 s of 76.81 s).
  const [design, fabrication] = trackLayout(steering);
  near(fabrication.beats[2].to - fabrication.beats[2].from, 14.1 / (steering.duration - 76.556), 1e-12, 'the cage');
  near(design.beats[6].to - design.beats[6].from, 7.59 / 76.556, 1e-12, 'the bends');
});

test('Section names: adjacent beats with the same eyebrow share one label', () => {
  const names = (group) => group.sections.map((s) => [s.label, s.first, s.last]);
  const [design, fabrication] = trackLayout(steering);
  assert.deepEqual(names(design), [['Result', 0, 0], ['Goal', 1, 1], ['Sheared screws', 2, 2], ['Three fixes', 3, 3], ['Screw life', 4, 4], ['Shaft strength', 5, 5], ['Linear output', 6, 7]]);
  assert.deepEqual(names(fabrication), [['Lathe', 8, 8], ['Mill', 9, 9], ['Bearing cage', 10, 10], ['Welding jig', 11, 11], ['TIG', 12, 13], ['Outcome', 14, 14]]);
  assert.deepEqual(names(trackLayout(vine)[0]).map(([label]) => label), ['Result', 'Goal', 'Requirements', 'Build', 'Iteration', 'Analysis', 'Decisions', 'Validation', 'Status']);
  for (const group of [design, fabrication, trackLayout(vine)[0]]) for (const section of group.sections) {
    near(section.from, group.beats[section.first - group.first].from, 1e-12, `${section.label}: from`);
    near(section.to, group.beats[section.last - group.first].to, 1e-12, `${section.label}: to`);
  }
});

test('A point on the timeline is a time in its group; every segment\'s middle is in its own beat; the end stays in the group', () => {
  for (const timeline of [steering, vine]) for (const group of trackLayout(timeline)) {
    assert.equal(trackTime(group, 0), group.start);
    assert.equal(trackTime(group, -0.2), group.start, 'left of the track: the start');
    assert(trackTime(group, 1) < group.end && trackTime(group, 1) > group.end - 1e-5, 'the end: just inside');
    assert.equal(beatIndexAt(timeline, trackTime(group, 1.3)), group.last, 'right of the track: the last beat, never the next chapter');
    let previous = -Infinity;
    for (let f = 0; f <= 1; f += 0.01) { const t = trackTime(group, f); assert(t >= previous, 'monotonic'); previous = t; }
    for (const segment of group.beats) assert.equal(beatIndexAt(timeline, trackTime(group, (segment.from + segment.to) / 2)), segment.index);
  }
});

// Verifier (navigator-20261215): a section too short for its name is widened (fitSections), so the segments as drawn
// are not always exactly as long as their beats; the pointer reads the segments as drawn (trackTimeAt).
test('A point on the timeline as drawn: with every segment as long as its beat it is trackTime; with one widened, each drawn segment still maps onto its own beat, in order, end to end', () => {
  const draw = (group, width, minWidth = {}) => {
    // the flex layout of the segments (flex-basis 0, grow = share): a min-width holds a segment, the rest share what is left
    const shares = group.beats.map((s) => s.to - s.from), held = new Set();
    let widths;
    for (;;) {
      const fixed = [...held].reduce((a, k) => a + minWidth[k], 0), rest = shares.reduce((a, s, k) => held.has(k) ? a : a + s, 0);
      widths = shares.map((s, k) => held.has(k) ? minWidth[k] : s * (width - fixed) / rest);
      const next = widths.findIndex((w, k) => !held.has(k) && minWidth[k] > w);
      if (next < 0) break;
      held.add(next);
    }
    let x = 100;
    return widths.map((w) => [x, x += w]);
  };
  for (const timeline of [steering, vine]) for (const group of trackLayout(timeline)) {
    const plain = draw(group, 1000);
    for (let f = 0; f <= 1; f += 0.01) near(trackTimeAt(timeline, group, plain, 100 + f * 1000), trackTime(group, f), 1e-6, `proportional at ${f}`);
    assert.equal(trackTimeAt(timeline, group, plain, 50), group.start, 'left of the track: the start');
    assert.equal(trackTimeAt(timeline, group, plain, 1300), trackTime(group, 1), 'right of the track: the end, inside the group');
  }
  // Design at 1440 px (the track 1000.9 px): the free play (step 2, 9.1 s) held wider than its share, at 160 px.
  const [design] = trackLayout(steering), edges = draw(design, 1000.9, { 1: 160 });
  near(edges[1][1] - edges[1][0], 160, 1e-9, 'held');
  assert(edges[0][1] - edges[0][0] < 1000.9 * 10.6 / 76.556, 'the others give the room');
  let previous = -Infinity;
  for (let x = 99; x <= 1102; x += 0.5) { const t = trackTimeAt(steering, design, edges, x); assert(t >= previous, 'monotonic'); previous = t; }
  edges.forEach(([left, right], k) => {
    const beat = steering.beats[design.first + k];
    assert.equal(beatIndexAt(steering, trackTimeAt(steering, design, edges, (left + right) / 2)), beat.index, `${beat.id}: its middle`);
    near(trackTimeAt(steering, design, edges, left + 1e-9), beat.start, 1e-6, `${beat.id}: its left edge is its start`);
    near(trackTimeAt(steering, design, edges, left + 0.25 * (right - left)), beat.start + 0.25 * beat.duration, 1e-9, `${beat.id}: a quarter along is a quarter in`);
  });
  // The widening's bounds (fitSections): a 6 px gap after a name; at most 1.75 times a section's share (1.4 until the names grew to 13 px, 2027-01-18).
  assert.equal(LABEL_GAP, 6); assert.equal(LABEL_STRETCH, 1.75);
});

test('The markup: the segments are buttons in a group (no slider role), each named by its full step; the phone gets prev, next and a list', async () => {
  const engine = await read('project-model-tour-20261221.js');
  assert.doesNotMatch(engine, /role="slider"|tour-marker/, 'not both a slider and buttons; no numbered marks');
  assert.match(engine, /<div class="tour-track" role="group" aria-label="Timeline"/);
  assert.match(engine, /<li style="flex-grow: \$\{\(segment\.to - segment\.from\)\.toFixed\(6\)\}"><button type="button" class="tour-segment" data-beat="\$\{segment\.index\}" tabindex="-1" disabled aria-label="\$\{escapeHTML\(stepLabel\(timeline\.beats\[segment\.index\]\)\)\}">/);
  assert.match(engine, /class="tour-step tour-prev" aria-label="Previous step"/);
  assert.match(engine, /class="tour-step tour-next" aria-label="Next step"/);
  assert.match(engine, /class="tour-current" aria-expanded="false" aria-controls="\$\{listId\}"/);
  assert.match(engine, /`Step \$\{beat\.local \+ 1\} of \$\{chapters\[beat\.chapter\]\.count\} in \$\{chapters\[beat\.chapter\]\.label\}: \$\{beat\.eyebrow\}\. \$\{beat\.title\.text\}`/);
  assert.match(engine, /`Step \$\{beat\.index \+ 1\} of \$\{timeline\.beats\.length\}: \$\{beat\.eyebrow\}\. \$\{beat\.title\.text\}`/);
  // The text steps (no WebGL) stay.
  assert.match(engine, /section\.querySelector\('\.tour-beats'\)/);
  assert.match(await read('case-study.js'), /<ol class="tour-beats" aria-label="The tour, step by step"><\/ol>/);
  // A scrub holds the clock ('scrub') and pauses; the release resumes only a tour that was playing when pressed.
  assert.match(engine, /holds\.add\('scrub'\)/);
  assert.match(engine, /if \(wasPlaying && !cancelled && !ended\) holds\.delete\('user'\); else holds\.add\('user'\);/);
});

test('The look: a 2 px track, the existing greys and ink only, pan-y on the track, 44 px targets, the caption at one fixed top', async () => {
  const css = await read('project-model-tour-20261221.css'), published = await read('project-model-tour-20261216.css');
  const nav = css.split(/\r?\n/).filter((line) => /tour-(nav|track|segments?|sections?|tip|step|current|list)\b/.test(line));
  assert(nav.length > 30, 'the navigator rules');
  const colours = new Set(nav.flatMap((line) => line.match(/#[0-9a-f]{3,6}\b/gi) || []));
  assert.deepEqual([...colours].sort(), ['#15232f', '#4b535b', '#5c6670', '#68747f', '#b9c2ca', '#d3d9de', '#dfe4e8', '#fff'], 'the navigator\'s colours (#4b535b: the site\'s label grey, on the phone list\'s chapter names)');
  // Greys and the site's near-black ink (#15232f) only: no channel more than 26 levels from another (no blue, no purple).
  for (const colour of colours) {
    const hex = colour.length === 4 ? colour.slice(1).split('').map((c) => c + c).join('') : colour.slice(1);
    const [r, g, b] = [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
    assert(Math.max(r, g, b) - Math.min(r, g, b) <= 26, `${colour} is a grey`);
  }
  assert(!published.includes('#b9c2ca') && published.includes('#15232f') && published.includes('#dfe4e8'), 'one new grey, #b9c2ca (hover and a step at the end)');
  for (const line of nav) assert.doesNotMatch(line, /box-shadow: 0 |text-shadow|filter:|blur\(|rgba\(|gradient/, `no glow: ${line}`);
  assert.match(css, /\.tour-segment-bar \{ position: absolute; left: 1px; right: 1px; top: 13px; height: 2px;/);
  assert.match(css, /\.case-tour \.tour-track \{[^}]*touch-action: pan-y;/);
  assert.match(css, /\.case-tour \.tour-controls \.tour-segment \{[^}]*height: 44px;[^}]*touch-action: pan-y;/);
  assert.match(css, /\.case-tour \.tour-step \{ display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px;/);
  assert.match(css, /\.case-tour \.tour-controls \.tour-list-item \{[^}]*min-height: 44px;/);
  assert.doesNotMatch(css, /\.tour-section[^{]*\{[^}]*text-overflow: ellipsis/, 'a name that does not fit is never cut with an ellipsis');
  // Verifier: never a step number among the names either (it read as "03" between words at 1440 px): a name that still
  // does not fit once its section is widened (fitSections) is left out.
  assert.doesNotMatch(css, /data-short/);
  const engine = await read('project-model-tour-20261221.js');
  assert.doesNotMatch(engine, /data-number|dataset\.number|dataset\.short/, 'no number for a name');
  assert.match(engine, /if \(need\[k\] > b\.right - a\.left \+ 0\.1\) \{ label\.firstElementChild\.textContent = ''; label\.dataset\.blank = ''; \}/, 'left out, and marked');
  assert.match(engine, /return trackTimeAt\(timeline, shownGroup\(\), /, 'the pointer reads the segments as drawn');
  assert.match(css, /\.case-tour \.tour-controls button:focus-visible \{ outline: 2px solid #15232f; outline-offset: -4px; \}/);
  // One caption anchor on wide stages: the caption's place is the sheet's, never moved per beat by the renderer.
  assert.match(css, /\.case-tour \.tour-caption \{ position: absolute; z-index: 3; left: max\(var\(--gutter\), calc\(\(100% - 400px - 1\.4 \* var\(--tour-stage-h\)\) \/ 2\)\); top: max\(76px, calc\(50% - 112px\)\); width: min\(330px, 26vw\); transform: none;/);
  const render = await read('project-model-tour-render-20261221.js');
  assert.doesNotMatch(render, /tour\.caption\.style\.(left|top|transform)\s*=/, 'the renderer never moves the caption');
});

test('A field\'s layers are drawn once, unseen, when they are built, and that frame is then drawn as usual', async () => {
  // The first frame that drew a field's layers came out a few pixels different from every later frame of the same
  // pose (tools/hero-tests/tour-fea.test.cjs, seek-exact, caught it with the closer 07/08 framing); the renderer now
  // spends that first draw where nobody sees it.
  const render = await read('project-model-tour-render-20261221.js');
  assert.match(render, /buildSkins\(part\);[\s\S]{0,120}unwarmed\.push\(\[field\.mesh, part\], \.\.\.field\.skins\.map\(\(skin\) => \[skin\.mesh, skin\.part\]\)\);/, 'the shaft\'s FE surface and skins, once built');
  assert.match(render, /part\.object\.parent\.add\(screws\.mesh\);\r?\n\s*unwarmed\.push\(\[screws\.mesh, part\]\);/, 'the screws\' field, once built');
  const warm = render.slice(render.indexOf('function warmLayers('), render.indexOf('// The cross screws\' field (2026-12-15): attached'));
  assert(warm.length > 200, 'warmLayers');
  assert.match(warm, /mesh\.visible = true; mesh\.frustumCulled = false;/, 'every layer is drawn, on stage or not');
  assert.match(warm, /renderer\.shadowMap\.needsUpdate = false;[\s\S]*renderer\.render\(scene, camera\);[\s\S]*renderer\.shadowMap\.needsUpdate = shadows;/, 'without spending the shadow update');
  assert.match(warm, /for \(const part of parts\) part\.object\.visible = false;[\s\S]*renderer\.render\(scene, camera\);[\s\S]*for \(const part of parts\) part\.object\.visible = true;/, 'the layers alone (drawn before the first shadow map, the parts were refused with a warning each)');
  assert.match(warm, /mesh\.visible = was\.visible; mesh\.frustumCulled = was\.culled; mesh\.matrix\.copy\(was\.matrix\);/, 'and put back as it was');
  assert.match(warm, /director\.invalidate\(\);/, 'the frame is then drawn as usual (the inspector clears the canvas for it), so the warm draw is never shown');
  assert.match(render, /applyCamera\(camera, controls, [^\n]*\r?\n\s*if \(unwarmed\.length\) warmLayers\(renderer, scene, camera\);/, 'in the frame\'s own camera, before its draw');
  const inspector = await read('studio-inspector.js');
  assert.match(inspector, /function invalidate\(\) \{\r?\n\s*dirty = true;/, 'invalidate inside a frame marks it dirty');
  assert.match(inspector, /const directive = beforeRender[^\n]*\r?\n[^\n]*\r?\n\s*if \(dirty \|\| moving \|\| playing \|\| directed\) \{/, 'and a dirty frame is drawn right after beforeRender');
});

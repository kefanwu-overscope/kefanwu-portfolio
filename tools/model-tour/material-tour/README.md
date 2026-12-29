# The material tests' tour (2026-12-27)

`project-model-tour-materialTest-20261227.js` (beats) with `-rig-`, `-shapes-`, `-chart-`, `-setup-` and `-data-20261227.js`; the shared engine is unchanged.
Tension: result, directions, cut, gauge, md, three, angle, film. Bending: setup, stiffness, failure, inputs.

**One number behind each test.** The channel `lift` (the crosshead's place, mm) shapes the specimen and moves the point on the curve; `strip`, `film`, `rod`
say which specimen is in. The chart draws the machine's record up to that travel. Stress is load over the width times thickness measured on that specimen;
strain is crosshead travel over its measured gauge length.

**Recorded**: all 30 tensile and 11 bending curves (bold: MD-1, TD-1, 45-1, LDPE-1, rod 4; thin: the rest of the group). The dashed lines have the published
mean moduli as slope and run through the middle of their group's points in its fit window. 

**The polar figure** (step `angle`) is the owner's own, `assets/material-modulus-polar.webp`, asked for on 2026-12-25 in these words: 「Md td 45强度我有一张很帅的360度图，用那张」.
It is drawn live, not pasted: their circle, rings (20 to 80 MPa) and open circles; the strip on the cloth points at the angle, the ray goes on from its end and
the curve is what it has passed. The curve is the plane-stress relation through the three measured means; it lies on the blue line of their picture to 0.32 MPa all the way round.
MD, 45° and TD are measured, their mirrored marks are the same directions half a turn on.

**From step to step** (last-fixes-20261228: the owner found several changes sudden). Six steps used to open on a cut. Now the camera travels all the way and
what the two steps share goes with it: the MD strip slides out of the jaws and lies down where it was cut from (result to directions); the strip just cut
stands up into the grips (cut to gauge); the 45 degree strip lies down on the cloth at its own angle and leaves its outline, which turns back to zero (three to
angle); the outline stands up between the grips and the film slides into it (angle to film); the crosshead drives down from where the film left it, with the
nose on it (film to setup); whole rods come in as the broken one goes, and the tube closes round them (failure to inputs). Channels `lay`, `piece`, `rest`,
`swing` in the rig. These ways between steps are drawn for the picture: nobody recorded how a specimen was handled.

**Reconstruction** (not measured; not said on the page as measured):
- how much a fabric strip narrows (3 percent, 8 at 45 degrees);
- the film's neck: its place (the middle), its width, how its shoulders run. It starts where the curve bends over (12 mm), its lengths always add up to the
  crosshead's travel, and the film keeps its volume. That it necks and stays clear is the owner's own word;
- the rod's break: under the nose, as deep as the share of the peak load it no longer carries; its bow is load over stiffness, the rest is the fold;
  the torn strands and the long slivers under it are after the photograph of a broken rod, their number, places and lengths drawn (realism-20261228);
- time: the pulls are far quicker than they were; between two specimens the crosshead returns empty;
- the weave is drawn about four times coarser than it is; the letters on the strips and the outlines on the cloth are drawn for the picture;
- the vine robot's bamboo body in the last step is that project's own model, not to the scale of the machine.

Checks: `clearance.mjs`, `tools/room-tests/model-tour-materialTest.test.mjs`, `tools/hero-tests/model-tour-materialTest.test.cjs`, `tools/material-test-20261227/check.mjs`.

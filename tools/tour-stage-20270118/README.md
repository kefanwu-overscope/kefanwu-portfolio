# The stage of a model tour: light, metal, shade in gaps, soft edge

One entry a project in `project-tour-stage-20270118.js` (its header explains every field). The tour's own files and the engine need no edit. A project
without an entry is drawn as before; `?stage=off`, or `no-light`, `no-occlusion`, `no-edge` with commas, switches it off in the address.
Two worked entries: `telecaster` (small mirror chrome, white lacquer, red plastic) and `ftc` (large bare aluminium, red and black plastic).
AURA and Javelin are left alone by the owner: `light` and `occlusion` written for them are ignored.

## Ten minutes for your project

1. **Photograph.** Which metal is mirror, which is brushed, which is matt? Trust it over any plan.
2. **Where do the flat faces look?** `node mirror.cjs <root> <key> "<part>" ...` prints, for each beat, the direction (right, up, toward the eye) that
   a large flat face mirrors. Note the arc they all lie on.
3. **Copy the nearer entry's `light`** (chrome: `telecaster`; large bare metal: `ftc`). Keep every strip 20 to 40 degrees beside that arc. A strip on
   it turns the whole plate white, and red plastic pink. `level` starts at softbox 0.9, environment 1.1, key 0.9 to 1, fill 0.8, sky 0.8.
4. **Finishes** by material name. Good here: chrome 0.06, knurled chrome 0.22, screws 0.14, brass and strings 0.2, steel 0.25, aluminium extrusion 0.32,
   metalness 0.95 to 1. A name that matches nothing is printed by `shots.cjs` as NO SUCH MATERIAL OR PART.
5. **Occlusion**: radius 25 to 30 mm in the model's own units for a machine, about 15 mm for something as flat as a guitar; strength 0.75 for metal
   full of holes, 0.5 for white lacquer; gain 3.5, bias 0.14; shadow 2.5 to 3. In `beats`, 0 where a part is drawn cut open or a coat runs over it.
   Coloured results, films, acrylic, glass and lines leave themselves out; `skip` names any other part. A film, a fixture or a coloured part still hides the shade of what is behind it; a milky wall that is drawn see-through (the vine robot's pail, the jacket's shell) must be named in `covers` for that.
6. **Try variants without editing**: write `{"a": {"<key>": {"occlusion": {...}}}, "b": ...}` to a file, then
   `node shots.cjs <root> <out> 1440x900@1.5 try=<file> <key>:<beat>:0.6 ...`. A field given there replaces that field of the entry.
7. **Edge**: `node edges.cjs <root> 1440x900 <key>` and `390x844`; join the two printed lines. Leave out beats with a coloured result near the edge.
   Run it again whenever a camera changes.
8. **Look** at one sheet against the photograph, 1440 and 390: is white still white, red still red, any dark halo, any speck beside a part?
   A beat that gets worse goes into `light.rest` (it keeps the page's own light).
9. **Cost**: `node frames.cjs <root> <key> 390x844@2 4 10`, once more with `stage=no-occlusion`, with nothing else running.

The first and the last picture always stay the page's cover, to the pixel: the stage comes in after 0.35 s and is gone 0.15 s before the end.

## Values that went wrong

| Value | What happened |
| --- | --- |
| strip at [-.45, .8, .5], over the plates | chrome plates white, pickguard pink |
| back strip at [0, .5, -.86] on FTC | red tray pink in the last beats |
| back strip at [0, .12, -.99], 60 degrees long | red end panel pink |
| surround .15/.65 on FTC | red panels too dark; .3/.9 there |
| surround .15/.65 on bare walnut | wood darker than the photographs; those beats are in `rest` |
| softbox .85 with environment 1.7 | chrome and red washed out |
| occlusion radius .14, gain 5 | blotches on flat faces; .25 far too wide |
| strength .7, radius .05 on the guitar | dark halos round the plates |
| gain 2.4 | hardly visible |
| strength .85, radius .1, bias .08 on FTC | dirty stripes along the extrusions; now .75, .08, .14 |
| shade laid without looking at the picture's depth | grey specks on the white page beside the parts |
| edge from 6% covered | a wheel that only touched the edge melted; now 15% |

## Limits

- The shade puts itself out over 0.7 s of played time when the median wait of the last pictures is over 27 ms, and stays out until the page is left. A screen that only
  runs at 30 Hz does that too.
- Mirror chrome on a white page has little to mirror: flat plates read as darker, cleaner grey with lit bevels, not as the photograph's warm room.
- The fade works on the top and bottom edge. A cut at the window's own left and right edge stays.
- `shots.cjs ... exact canvas` is for proofs: the viewport is pinned, every beat is reached from the start, and only the canvas is drawn.

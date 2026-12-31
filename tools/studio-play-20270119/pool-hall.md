# The hall round the pool table

`assets/play/20270204/pool/` holds three pictures of the arcade's own hall, seen from the table's place. `play/20270204/pool-hall.js` shows them.

| file | what | size |
|---|---|---|
| `hall-4096.webp` | all directions from 1.45 m over the floor in the middle of the table, without the table | 260 KB |
| `hall-2048.webp` | the same, for phones | 122 KB |
| `floor.webp` | left half: the floor from above with its light. Right half: how much of the first picture stands there instead (round the feet of the machines, along the walls) | 22 KB |

Source: the hall's scene, `hall-v10.blend` (2026-12-31, with LAST CONE STANDING on the back wall; opened, never saved). The table's middle is x -4, y 16.95 there; three's axes: x + 4, 16.95 - y.

```sh
blender -b --factory-startup -P tools/studio-play-20270119/pool-hall-render.py -- <hall.blend> <folder/hall-> both 6144 192     # Cycles, OptiX, about 3 minutes
python tools/studio-play-20270119/pool-hall-pack.py <folder/hall-pano.png> <folder/hall-plan.png> <assets folder>
```

`list` for `both` names what is left out near the table without rendering. When the hall changes (a new form of the sign over the table, other machines beside it), render again into a **new dated folder** and change `HOME` in `pool-hall.js`; published
pictures are never overwritten. The renderer uses the scene's own view transform, so the picture has the colours of the approved pictures; the game shows it as it is, without tone mapping it again, only darker (`DIM` in `pool-hall.js`, dark things more than bright ones, the floor near the table most), so that the table stands out.

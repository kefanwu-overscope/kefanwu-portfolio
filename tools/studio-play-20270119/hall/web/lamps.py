# The lamps of the hall's scene that something smooth can mirror. Their light is in the maps; this says where they hang and how bright they look.
# LAMPS: the small white ones over the exhibits, for the glints on lacquer, film and steel (GLINT in hall-materials.js).
# PANES: the wide ones and the strips, bright rectangles in the floor's picture and in the cube (hall-panes.js). Run again when the scene has other lamps:
#   blender -b <hall.blend> --python-exit-code 1 -P tools/studio-play-20270119/hall/web/lamps.py -- play/20270204/hall/hall-lamps.js
import json, math, os, sys

import bpy

out = sys.argv[sys.argv.index('--') + 1]
rows = []
panes = []
for found in bpy.context.evaluated_depsgraph_get().object_instances:
    thing = found.object
    if thing.type != 'LIGHT' or thing.data.type != 'AREA' or thing.hide_render or not thing.visible_glossy:      # what mirrors do not see stays out
        continue
    lamp, place = thing.data, found.matrix_world
    way = -place.to_3x3().col[2].normalized()
    long = lamp.size_y if lamp.shape in {'RECTANGLE', 'ELLIPSE'} else lamp.size
    white = min(lamp.color) >= 0.6
    # The washers under the ceiling look up: neither floor nor machine sees them. A narrow small lamp is a glint, and a point in a picture.
    if way.z < 0.3 and (not white or max(lamp.size, long) >= 0.7) and lamp.spread > 1.5:
        a, b = (place.to_3x3().col[k].normalized() * size / 2 for k, size in ((0, lamp.size), (1, long)))
        glow = lamp.energy / (math.pi * lamp.size * long)      # radiance as a mirror sees it, measured in Blender 4.5: watts / (pi x area), times what the spread gathers
        panes.append([round(v, 3) for v in (place.translation.x, place.translation.z, -place.translation.y, a.x, a.z, -a.y, b.x, b.z, -b.y, *(glow * c for c in lamp.color), lamp.spread)])
    if not white:      # a coloured strip hangs beside a tube of its colour
        continue
    # three.js' axes: x, z, -y
    rows.append([round(v, 2) for v in (place.translation.x, place.translation.z, -place.translation.y, way.x, way.z, -way.y, (lamp.size * long) ** 0.5, lamp.energy, lamp.spread, *lamp.color)])
if not rows:
    sys.exit('No lamps in this scene')
text, wide = (',\n  '.join(json.dumps(row, separators=(', ', ': ')) for row in part) for part in (rows, panes))
with open(out, 'w', encoding='utf8', newline='\n') as file:
    file.write(f'// The lamps of the hall, written by tools/studio-play-20270119/hall/web/lamps.py from {os.path.basename(bpy.data.filepath)}.\n'
               '// The small ones over the exhibits: x, y, z, where it looks x, y, z, width in metres, watts, spread in radians, colour r, g, b.\n'
               f'export const LAMPS = [\n  {text},\n];\n'
               '// The wide ones and the strips: x, y, z, half its width x, y, z, half its height x, y, z, brightness r, g, b, spread in radians.\n'
               f'export const PANES = [\n  {wide},\n];\n')
print('LAMPS', len(rows), 'PANES', len(panes), out)

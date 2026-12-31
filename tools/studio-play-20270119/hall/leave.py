"""blender -b --factory-startup -P leave.py -- <hall.blend> <new hall.blend> <item,item>   the drawn hall without some of its machines (2026-12-30: hall-v9 is hall-v8 without cfd,smelly). The older file is only read."""
import bpy, os, sys
source, target, items = sys.argv[sys.argv.index('--') + 1:][:3]; bpy.ops.wm.open_mainfile(filepath=source)
for name in items.split(','):
    group = bpy.data.collections[name]
    for o in list(group.all_objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(group)
bpy.ops.wm.save_as_mainfile(filepath=target, relative_remap=True, compress=True); bpy.ops.wm.open_mainfile(filepath=target)
print('missing pictures', [i.filepath for i in bpy.data.images if i.source == 'FILE' and not i.packed_file and i.users and not os.path.exists(bpy.path.abspath(i.filepath))], 'objects', len(bpy.data.objects))

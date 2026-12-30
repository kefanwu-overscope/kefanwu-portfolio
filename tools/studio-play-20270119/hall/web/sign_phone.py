"""blender -b <hall-vN.blend> -t 8 -P sign_phone.py -- <out.blend>
The sign of an upright window (two lines, layout.json phone.sign) is built by the phone view and is not in the saved scene. This writes a
scratch copy of the scene with it in a collection of its own, `sign-upright` > `sign-phone`, in place of the wide one: export.py and bake.py take it from there."""
import bpy, sys, os
out = sys.argv[sys.argv.index('--') + 1]; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import hall_gc as G
before = {o.name for o in bpy.data.objects}
for o in list(bpy.data.collections['sign'].all_objects): bpy.data.objects.remove(o)
G.T.clear(); G.T.update(k='B', hall=True, wash=1.0, spot=1.0, screens=1.1); G.theme('aura'); G.sort('sign-upright', lambda: G.sign_('phone'), 'sign-phone')
c = bpy.data.collections['sign-upright']; print('SIGN', [o.name for o in c.all_objects], 'exposure', bpy.context.scene.view_settings.exposure); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=out, copy=True, compress=False)

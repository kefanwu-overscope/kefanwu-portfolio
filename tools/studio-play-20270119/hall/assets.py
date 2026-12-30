"""blender -b --factory-startup -P assets.py -- <folder of full GLBs> <out.blend>
Imports the 16 exhibits, joins each to one object in true metres (the packages' own
unitsPerMm), foot at Z=0, centred, `front` = the turn about Z that shows its front to -Y, with Cycles finishes."""
import bpy, sys, os, math, json, gzip
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import finish

# units per millimetre from the source packages; formlabs and ansysCfd state none (ours).
UNITS = dict(steering=.006125, vineRobot=.006609, brakeSim=.0146981627, scanner=.00564567, javelin=.00514990, aura=.00833333,
             carbonSeat=.00460889, seat=.00386066, materialTest=.002, pool=.00604230, lineFollower=.01458427, telecaster=.0028,
             education=.0028, ftc=.0031, formlabs=.0070, ansysCfd=.0028)
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
cat = json.load(open(os.path.join(src, 'yaw.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)
report = {}
for key, u in UNITS.items():
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, key, key + '.glb'), import_shading='NORMALS')
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH' and len(o.data.polygons)]
    for o in meshes:
        m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
    # one name for the vertex colour of every part (white where a part has none)
    colored = False
    for o in meshes:
        ca = o.data.color_attributes
        if len(ca): ca[0].name = 'Tint'; colored = True
    if colored:
        for o in meshes:
            if 'Tint' not in o.data.color_attributes:
                a = o.data.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [1.0] * (4 * len(a.data)))
    done = set()
    for o in meshes:
        for sl in o.material_slots:
            if sl.material and sl.material.name not in done:
                done.add(sl.material.name); finish.exhibit_material(sl.material, key, 'Tint' if colored else None)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join(); ob = bpy.context.object
    for o in new:
        try:
            if o != ob and o.name in bpy.data.objects: bpy.data.objects.remove(o)
        except ReferenceError: pass
    ob.name = ob.data.name = 'ex_' + key
    ob.data.transform(Matrix.Scale(1 / (u * 1000), 4) @ ob.matrix_world); ob.matrix_world = Matrix()
    vs = [v.co for v in ob.data.vertices]
    lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)])
    ob.data.transform(Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    ob.rotation_mode = 'XYZ'; ob['front'] = cat[key]
    report[key] = dict(size_mm=[round(1000 * q) for q in hi - lo], tris=sum(len(p.vertices) - 2 for p in ob.data.polygons), colored=colored)
    print(key, report[key])
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
json.dump(report, open(out.replace('.blend', '.json'), 'w'), indent=1)

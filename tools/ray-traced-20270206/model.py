"""Reads what export.cjs wrote (pkg/<key>/<set>/model.glb and model.json) into Blender, to the last digit.

The points of a part stay in the part's own coordinates, so a finish lies where the site draws it; the part's place is its matrix. The file is
read here and not with Blender's own importer, which would turn the axes of every part. three.js has y up, Blender z up: one turn, UP, for
parts and camera alike. Nothing is modified, subdivided or merged."""
import bpy, json, struct
import numpy as np
from mathutils import Matrix
UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
matrix = lambda flat: Matrix([[flat[4 * c + r] for c in range(4)] for r in range(4)])   # three writes columns

def grain(points, normals, faces):
    """How a part was most likely cut, from its own shape: the axis it turns about (the line that its surface normals all meet, as for any
    turned part), and for every corner the way the tool's marks run and a coordinate across them, for brushed light and for the marks.
    Returns (axis, centre, share of its area that is turned, along [faces, 3, 3], across [faces, 3], turned [faces, 3])."""
    a, b, c = (points[faces[:, k]] for k in range(3)); cross = np.cross(b - a, c - a); area = np.linalg.norm(cross, axis=1); ok = area > 0
    n = np.where(ok[:, None], cross / np.maximum(area, 1e-30)[:, None], 0); p = (a + b + c) / 3
    middle = (p * area[:, None]).sum(0) / max(area.sum(), 1e-30); size = np.sqrt((area * ((p - middle) ** 2).sum(1)).sum() / max(area.sum(), 1e-30)) or 1.0
    q = (p - middle) / size; rows = np.hstack([np.cross(q, n), n]); weight = area.copy(); axis = np.array([0, 0, 1.0]); centre = middle
    for _ in range(25):   # the motion (a turn and a slide) that slides the surface over itself best; faces that do not fit count less and less
        M = (rows * weight[:, None]).T @ rows; A, B, D = M[:3, :3], M[:3, 3:], M[3:, 3:]
        Di = np.linalg.pinv(D + 1e-9 * np.trace(D) * np.eye(3)); S = A - B @ Di @ B.T; w, v = np.linalg.eigh((S + S.T) / 2)
        axis = v[:, 0]; slide = -Di @ B.T @ axis; slide = slide - axis * (slide @ axis); at = np.cross(axis, slide); miss = np.abs(rows @ np.r_[axis, slide])
        weight = area / (1 + (miss / 0.05) ** 2); centre = middle + at * size
    # the triangles of one plane stay together, so that no diagonal shows in it. A plane has somewhere a corner whose normal is its own; a facet of a round
    # part has none
    own = ((normals[faces] * n[:, None, :]).sum(2) > 0.99997).any(1); d = (n * p).sum(1) / size; plane = np.full(len(faces), -1); k = 0
    for i in np.argsort(-area * own)[:4000]:
        if k >= 600 or not own[i] or not ok[i]: break
        if plane[i] < 0: same = (plane < 0) & (n @ n[i] > 0.99999) & (np.abs(d - d[i]) < 2e-3); plane[same] = k; k += 1
    alone = plane < 0; plane[alone] = k + np.arange(alone.sum()); full = np.bincount(plane, area); level = (np.bincount(plane, area * own) > 0.3 * full)[plane]
    def turns(axis, centre):   # the faces that are turned about this line (a plane only when it looks along it)
        r = p - centre; r = r - np.outer(r @ axis, axis); round_ = np.cross(axis, r / np.maximum(np.linalg.norm(r, axis=1), 1e-12)[:, None])
        t = (np.abs((n * round_).sum(1)) < 0.12) & ok & (~level | (np.abs(n @ axis) > 0.99)); return t, float(area[t].sum() / max(area.sum(), 1e-30)), float(area[t & ~level].sum())
    turned, share, bent = turns(axis, centre)
    # a block with a bore can pull that line askew: also try the way each of its largest planes looks, and keep it if more of the round faces agree
    for k in np.argsort(-full)[:12]:
        d = n[np.argmax(plane == k)]; d = d / max(np.linalg.norm(d), 1e-12); weight = area * ~level
        if weight.sum() <= 0 or not d.any(): break
        for _ in range(15):
            M = (n * weight[:, None]).T @ n; slide = -np.linalg.pinv(M + 1e-9 * np.trace(M) * np.eye(3)) @ ((n * weight[:, None]).T @ (rows[:, :3] @ d)); slide = slide - d * (slide @ d); miss = np.abs(rows @ np.r_[d, slide]); weight = area * ~level / (1 + (miss / 0.05) ** 2)
        at = middle + np.cross(d, slide) * size; t = turns(d, at)
        if t[2] > 1.05 * bent: axis, centre, (turned, share, bent) = d, at, t
    corners = points[faces]; rc = corners - centre; s = rc @ axis; rc = rc - s[..., None] * axis; rr = np.linalg.norm(rc, axis=2)
    along = np.cross(axis, rc / np.maximum(rr, 1e-12)[..., None]); across = s + rr
    # a disc face counts as turned only on a part that is mostly round; on a plate it was milled. A milled plane's marks run its long way
    if bent < 0.3 * area.sum(): turned = turned & ~level
    count = len(full); gone = np.stack([np.bincount(plane, area * p[:, i]) for i in range(3)], 1) / np.maximum(full, 1e-30)[:, None]; off = corners - gone[plane][:, None, :]
    spread = np.stack([np.stack([np.bincount(plane, area * (off[:, :, i] * off[:, :, j]).sum(1), minlength=count) for j in range(3)], 1) for i in range(3)], 1) / np.maximum(full, 1e-30)[:, None, None]
    way = np.linalg.eigh(spread)[1][plane, :, 2]; way = way - n * (way * n).sum(1)[:, None]; length = np.linalg.norm(way, axis=1); other = np.cross(n, np.eye(3)[np.argmin(np.abs(axis))]); way = np.where((length > 0.3)[:, None], way, other)
    way /= np.maximum(np.linalg.norm(way, axis=1), 1e-12)[:, None]; over = np.cross(n, way)
    along = np.where(turned[:, None, None], along, way[:, None, :]); across = np.where(turned[:, None], across, (corners * over[:, None, :]).sum(2))
    return axis, centre, share, along, across, np.repeat(turned[:, None], 3, 1)

class Model:
    def __init__(self, folder):
        self.table = json.load(open(folder + '/model.json', encoding='utf8')); data = open(folder + '/model.glb', 'rb').read()
        size = struct.unpack_from('<I', data, 12)[0]; self.gltf = json.loads(data[20:20 + size]); self.bin = memoryview(data)[28 + size:]
        self.meshes, self.cuts, self.objects = {}, {}, {}
        self.frames, self.looks = self.table['frames'], self.table['materials']
    def read(self, k):
        a = self.gltf['accessors'][k]; v = self.gltf['bufferViews'][a['bufferView']]; width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        x = np.frombuffer(self.bin, np.float32 if a['componentType'] == 5126 else np.uint32, a['count'] * width, v.get('byteOffset', 0)); return x.reshape(-1, width) if width > 1 else x
    def mesh(self, k):
        if k in self.meshes: return self.meshes[k]
        primitives = self.gltf['meshes'][k]['primitives']; own = primitives[0]['attributes']; points = self.read(own['POSITION']).astype(np.float64)
        faces = np.concatenate([self.read(p['indices']).reshape(-1, 3) for p in primitives]).astype(np.int64); slots = np.concatenate([np.full(self.gltf['accessors'][p['indices']]['count'] // 3, p['extras']['slot']) for p in primitives])
        keep = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2]); faces, slots = faces[keep], slots[keep]
        normals = self.read(own['NORMAL']).astype(np.float64); normals /= np.maximum(np.linalg.norm(normals, axis=1), 1e-12)[:, None]
        # the site draws both sides and goes by the normal; here the winding has to agree with it
        flat = np.cross(points[faces[:, 1]] - points[faces[:, 0]], points[faces[:, 2]] - points[faces[:, 0]]); wrong = (flat * normals[faces].sum(1)).sum(1) < 0; faces[wrong] = faces[wrong][:, ::-1]
        me = bpy.data.meshes.new(f'mesh_{k}'); me.vertices.add(len(points)); me.vertices.foreach_set('co', points.astype(np.float32).ravel()); me.loops.add(faces.size); me.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32))
        me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start', np.arange(0, faces.size, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', slots.astype(np.int32)); me.update(calc_edges=True)
        def put(name, kind, domain, values, field): a = me.attributes.new(name, kind, domain); a.data.foreach_set(field, np.asarray(values, np.float32).ravel())
        if 'TEXCOORD_0' in own: me.uv_layers.new(name='weave').data.foreach_set('uv', self.read(own['TEXCOORD_0'])[faces.ravel()].ravel())
        if 'COLOR_0' in own: c = self.read(own['COLOR_0']); put('tint', 'FLOAT_COLOR', 'POINT', np.hstack([c[:, :3], np.ones((len(c), 1))]), 'color')
        for name in ('_ATTRIBUTEOPACITY', '_ATTRIBUTEROUGHNESS'):
            if name in own: put(name[1:].lower(), 'FLOAT', 'POINT', self.read(own[name]), 'value')
        axis, centre, share, along, across, turned = grain(points, normals, faces); put('turned', 'FLOAT', 'CORNER', turned, 'value'); put('along', 'FLOAT_VECTOR', 'CORNER', along, 'vector'); put('across', 'FLOAT', 'CORNER', across, 'value')
        me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool)); me.normals_split_custom_set_from_vertices(normals.astype(np.float32))
        self.meshes[k] = me; self.cuts[k] = (axis, centre, share); return me
    def pose(self, at, material):
        """Shows frame `at`. `material(look, part, mesh number)` gives the Blender material for a finish of the table."""
        frame = self.frames[at]; used = set(); scene = bpy.context.scene
        for part in frame['parts']:
            me = self.mesh(part['mesh']); key = (part['name'], part['mesh'], tuple(part['looks']))
            while key in used: key = (*key, 'again')
            used.add(key); ob = self.objects.get(key)
            if ob is None:
                # (one mesh may wear different finishes in different parts: the finish goes on the object, not on the mesh)
                ob = bpy.data.objects.new(part['name'], me); scene.collection.objects.link(ob)
                while len(me.materials) < len(part['looks']): me.materials.append(None)
                for slot, look in enumerate(part['looks']): ob.material_slots[slot].link = 'OBJECT'; ob.material_slots[slot].material = material(look, part, part['mesh'])
                ob.shadow_terminator_normal_offset = 0.05; ob.shadow_terminator_geometry_offset = 0.1; self.objects[key] = ob
            ob.hide_render = False; ob.matrix_world = UP @ matrix(part['matrix'])
        for key, ob in self.objects.items():
            if key not in used: ob.hide_render = True
        return frame
    def bounds(self, at):
        low, high = np.full(3, np.inf), np.full(3, -np.inf)
        for part in self.frames[at]['parts']:
            a = self.gltf['accessors'][self.gltf['meshes'][part['mesh']]['primitives'][0]['attributes']['POSITION']]; m = np.array(UP @ matrix(part['matrix']))
            box = np.array([[x, y, z, 1] for x in (a['min'][0], a['max'][0]) for y in (a['min'][1], a['max'][1]) for z in (a['min'][2], a['max'][2])]) @ m.T; low = np.minimum(low, box[:, :3].min(0)); high = np.maximum(high, box[:, :3].max(0))
        return low, high

def camera(view, width, height, crop=None):
    """Blender's camera from three's own projection matrix, so that a point falls on the same place of the picture."""
    scene = bpy.context.scene; ob = bpy.data.objects.get('eye')
    if ob is None: ob = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); scene.collection.objects.link(ob); scene.camera = ob
    cam, P = ob.data, view['projection']; p = lambda r, c: P[4 * c + r]
    ob.matrix_world = UP @ matrix(view['matrix']); cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; aspect = height / width
    if abs(p(3, 2)) > 0.5: cam.type = 'PERSP'; cam.lens = p(0, 0) * 18; cam.shift_x, cam.shift_y = p(0, 2) / 2, p(1, 2) / 2 * aspect; stretch = p(1, 1) / p(0, 0) * aspect
    else: cam.type = 'ORTHO'; cam.ortho_scale = 2 / p(0, 0); cam.shift_x, cam.shift_y = -p(0, 3) / 2, -p(1, 3) / 2 * aspect; stretch = p(1, 1) / p(0, 0) * aspect
    if abs(stretch - 1) > 2e-3: print(f'note: the picture is {stretch:.4f} times as tall as the view')
    scene.render.pixel_aspect_x = max(1, stretch); scene.render.pixel_aspect_y = max(1, 1 / stretch)
    cam.clip_start, cam.clip_end = 1e-4, 1e5; scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.use_border = bool(crop)
    if crop: x0, y0, x1, y1 = crop; r = scene.render; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / width, x1 / width, 1 - y1 / height, 1 - y0 / height; r.use_crop_to_border = True
    return ob

import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/small'); import common as C
# The wheels race: each picture takes in the turn of most of one 60th of a second, as a camera does. Without it the tread's grooves flash from one frame to the next.
WHEELS = ('tyre_', 'hub_', 'wheel_screws_'); pose = C.M.Model.pose
def turning(self, at, material):
    frame = pose(self, at, material); scene = C.bpy.context.scene
    if len(self.frames) < 2: return frame
    scene.render.use_motion_blur = True; scene.render.motion_blur_shutter = 0.8; scene.render.motion_blur_position = 'CENTER'
    for key, ob in self.objects.items():
        if not key[0].startswith(WHEELS): continue
        ob.animation_data_clear(); ob.rotation_mode = 'QUATERNION'; last = None
        for t, n in enumerate((max(0, at - 1), at, min(len(self.frames) - 1, at + 1))):
            m = C.M.UP @ C.M.matrix(next(p['matrix'] for p in self.frames[n]['parts'] if p['name'] == key[0])); place, turn, size = m.decompose()
            if last is not None and last.dot(turn) < 0: turn = -turn
            last = turn; ob.location, ob.rotation_quaternion, ob.scale = place, turn, size
            for what in ('location', 'rotation_quaternion', 'scale'): ob.keyframe_insert(what, frame=t)
        for curve in ob.animation_data.action.fcurves:
            for k in curve.keyframe_points: k.interpolation = 'LINEAR'
    scene.frame_set(1); return frame
C.M.Model.pose = turning
C.run('lineFollower', {'mm': 0.014584273, 'finishes': {
    'Orange printed tyre': dict(kind='printed', rough=0.5, layer=0.3, specular=0.3, edge=0.4), 'Nickel hub': dict(kind='turned', rough=0.24), 'Bright steel': dict(kind='turned', rough=0.2, marks=0.4), 'Brass gears': dict(kind='turned', rough=0.26), 'Motor can': dict(kind='turned', rough=0.25),
    'Black moulded plastic': dict(kind='plastic', rough=0.38, light=1.4, edge=0.25), 'Black printed mounts': dict(kind='printed', rough=0.5, layer=0.4, light=1.5), 'Teal circuit board': dict(kind='lacquer', rough=0.4, coat=0.6, coat_rough=0.2, edge=0.2), 'Copper tracks under the teal': dict(kind='lacquer', rough=0.4, coat=0.6, coat_rough=0.2), 'Green circuit board': dict(kind='lacquer', rough=0.4, coat=0.6, coat_rough=0.2, edge=0.2),
    'Solder and pins': dict(kind='turned', rough=0.26, marks=0), 'White print': dict(kind='plastic', rough=0.6), 'Small capacitors': dict(kind='plastic'), 'White plastic': dict(kind='lit', rough=0.45, glow=0.25, edge=0.5), 'Black sensor board': dict(kind='plastic', rough=0.35),
    'Black printed chassis': dict(kind='printed', rough=0.5, layer=0.4, edge=0.5), 'Black printed ballast wing': dict(kind='printed', rough=0.45, layer=0.4, axis='X', edge=0.5), 'Silver foil battery': dict(kind='creased', rough=0.34, depth=0.7, colour=(0.84, 0.85, 0.86)), 'Breadboard holes': dict(kind='plastic', rough=0.8),
    'Green screw terminal': dict(kind='plastic', rough=0.35), 'Yellow connector': dict(kind='plastic', rough=0.35), 'Red switch body': dict(kind='plastic', rough=0.35), 'Jumper wire': dict(kind='lit', rough=0.36, edge=0, glow=0.45), 'Red line': dict(kind='plastic', rough=0.6), 'Blue line': dict(kind='plastic', rough=0.6)}}, {'lights': {'over': dict(power=4.5, wide=3.0), 'back': dict(turn=180, rise=45, far=3.0, wide=3.6, tall=1.6, power=1.0, soft=0.8)}, 'sky': dict(up=1.0, level=0.75, down=0.45, behind=0.35)})

# The one place for sizes of the rider and the bike. Metres; X right, Y forward, Z up (Blender's own axes, seen by the rider).
# In the game: x = -X, y = Z, z = Y. All of it is ours, a plain bike and a grown person of about 1.8 m; the jacket's own numbers are the
# published model's (worn.mjs, project-model-tour-jacket-whole-20270113.js).
import math
import numpy as np
from mathutils import Vector as V, Matrix

AXLE_R, AXLE_F = V((0, -.725, .315)), V((0, .735, .300))
R_REAR, W_REAR, R_FRONT, W_FRONT = .315, .180, .300, .120
RAKE = math.radians(24.5); STEER = V((0, math.sin(-RAKE), math.cos(RAKE)))   # the steering axis, upwards
STEER_AT = V((0, .835, 0))                                                    # where it meets the road
def on_steer(z, off=0.0):                                                     # a point of the steering axis at height z, `off` ahead of it
    p = STEER_AT + STEER * (z / STEER.z); return p + V((0, math.cos(RAKE), math.sin(RAKE))) * off
PIVOT = V((0, -.155, .400))                                                   # swingarm
SPROCKET = V((-.107, -.070, .415))

# ---- the rider
LEAN = math.radians(20)
HIP = V((0, -.345, .915))                                                     # middle between the hip joints
HIP_IN_MODULE = V((0, .168, -.285))                                           # the same point in the jacket's own axes
TILT = Matrix.Translation(HIP) @ Matrix.Rotation(-LEAN, 4, 'X') @ Matrix.Translation(-HIP_IN_MODULE)   # jacket's axes -> the bike's
def worn(p): return TILT @ V(p)
def side(s, p): return V((s * p[0], p[1], p[2]))
def two_bones(a, b, l1, l2, pole):                                            # the joint between a and b, on the side of `pole`
    d = b - a; c = min(d.length, (l1 + l2) * .999); d.normalize(); x = (l1 * l1 - l2 * l2 + c * c) / (2 * c); h = math.sqrt(max(1e-8, l1 * l1 - x * x))
    n = pole - d * pole.dot(d); n.normalize(); return a + d * x + n * h
SHOULDER = {s: worn((s * .165, .172, .236)) for s in (-1, 1)}
GRIP = {s: V((s * .335, .306, 1.047)) for s in (-1, 1)}; GRIP_WAY = {s: V((s * .150, -.050, -.012)).normalized() for s in (-1, 1)}
WRIST = {s: GRIP[s] + V((-s * .012, -.082, .028)) for s in (-1, 1)}
UPPER, FORE, THIGH, SHIN = .300, .272, .435, .412
ELBOW = {s: two_bones(SHOULDER[s], WRIST[s], UPPER, FORE, V((s * .75, -.10, -.70))) for s in (-1, 1)}
HIPS = {s: HIP + V((s * .092, 0, 0)) for s in (-1, 1)}
PEG = {s: V((s * .215, -.262, .345)) for s in (-1, 1)}
ANKLE = {s: V((s * .182, -.325, .452)) for s in (-1, 1)}
KNEE = {s: two_bones(HIPS[s], ANKLE[s], THIGH, SHIN, V((s * .20, 1, .12))) for s in (-1, 1)}
NECK, HEAD = worn((0, .176, .335)), V((0, -.045, 1.662))                       # base of the neck, middle of the helmet

if __name__ == '__main__':
    for n in ('SHOULDER', 'ELBOW', 'WRIST', 'GRIP', 'HIPS', 'KNEE', 'ANKLE', 'PEG'): print(n, [round(c, 3) for c in globals()[n][1]])
    print('neck', NECK, 'head', HEAD, 'bag foot', worn((0, -.186, -.168)), 'bag top', worn((0, -.01, .311)), 'axis at bars', on_steer(1.047))

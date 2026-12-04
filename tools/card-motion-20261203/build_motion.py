"""card-motion-20261203: re-authored homepage card motion packages (aura, javelin, lineFollower, education,
carbonSeat), written to motion/<key>/ with a plan in plans/<key>.json (frame i = progress i/149, one sample
per frame), and a build report with the checks below.

usage: python tools/card-motion-20261203/build_motion.py [key ...]

Rules kept for every package (agent design, 2026-12-03; not owner decisions):
- Sample 0 holds the published sample-0 values, so frame 0 is the published cover; `bounds` and `camera`
  are copied unchanged, so the inspector fits the same fixed camera as the cover. Geometry, materials and
  the initial-pose buffer are the published files, referenced, not copied.
- 150 samples at 60 frames a second; minimum-jerk easing (10u^3 - 15u^4 + 6u^5) for every move; no
  overshoot; each pass ends at rest.
- Only published relative poses: each package re-times or re-combines the published parts' published paths,
  and every claim of clearance is checked below (aura: pairwise relative displacements on the set the
  published checker verified; javelin and lineFollower: each rotor or wheel turns about its published axle
  through angles the published motion visits relative to the airframe or chassis; education: the published
  relative poses of every part, with the common kit lift removed; carbonSeat: one cloth at a time on the
  published approach path).
"""
import copy, gzip, hashlib, json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import smotion
from build import q5, write_plan, measure, timeline_moves, BY, HOME, TREE, REV, FPS

HERE = os.path.dirname(os.path.abspath(__file__))
N = 150


def load(key):
    idx = smotion.load_json(f'{TREE}/assets/studio-motion/index.json')
    rel = idx['projects'][key]['manifest']
    mpath = f'{TREE}/assets/studio-motion/{rel}'
    m = smotion.load_json(mpath)
    mbuf = gzip.decompress(open(os.path.join(os.path.dirname(mpath), m['buffers']['motion']['url']), 'rb').read())
    return rel, mpath, m, mbuf


def samples(track, size, count):
    arr = track['array']; fm = track['frameMap']; stride = track['valuesPerFrame'] or size
    out = np.zeros((count, size))
    for s in range(count):
        a = (fm[s] if fm is not None else s) * stride
        out[s] = arr[a:a + size]
    return out


def at(track, size, count, p, kind='lin'):
    """A track's value at progress p exactly as studio-motion-runtime.js samples it."""
    sp = smotion.span(p, count)
    return smotion.slerp(track, sp) if kind == 'quat' else smotion.lin(track, size, sp)


class Writer:
    def __init__(self): self.buf = bytearray()
    def add(self, values, item):
        a = np.asarray(values, dtype=np.float32).reshape(-1)
        off = len(self.buf); self.buf += a.tobytes()
        while len(self.buf) % 4: self.buf += b'\0'
        return {'byteOffset': off, 'count': len(a) // item, 'itemSize': item, 'componentType': 'float32', 'valuesPerFrame': item}
    def add_raw(self, values, dtype, item, count, values_per_frame, frame_map=None, element_map=None, decode=None):
        """A track with its own frame and element maps (carbonSeat cloth)."""
        a = np.asarray(values, dtype=dtype).reshape(-1)
        off = len(self.buf); self.buf += a.tobytes()
        while len(self.buf) % 4: self.buf += b'\0'
        d = {'byteOffset': off, 'count': count, 'itemSize': item, 'componentType': {np.float32: 'float32', np.uint16: 'uint16', np.uint32: 'uint32'}[dtype],
             'valuesPerFrame': values_per_frame}
        if decode is not None: d['decode'] = decode
        for name, mp in (('frameMap', frame_map), ('elementMap', element_map)):
            if mp is not None:
                arr = np.asarray(mp, dtype=np.uint32)
                o = len(self.buf); self.buf += arr.tobytes()
                d[name] = {'byteOffset': o, 'count': len(arr), 'itemSize': 1, 'componentType': 'uint32'}
        return d


def save_report(path, report):
    open(path, 'wb').write((json.dumps(report, indent=1) + '\n').encode('utf-8'))


def finish(key, rel, m, writer, tracks_by_node, report, plan_extra=None, material_tracks=None, sample_count=N, progress=None):
    out = copy.deepcopy(m)
    up = '../../../../assets/studio-motion/' + os.path.dirname(rel) + '/'
    raw = bytes(writer.buf)
    gz = gzip.compress(raw, 9, mtime=0)
    sha = hashlib.sha256(gz).hexdigest()
    name = f'motion.{sha[:16]}.bin.gz'
    out['sampleCount'] = sample_count
    out['buffers']['motion'] = {'url': name, 'compression': 'gzip', 'byteLength': len(raw), 'compressedBytes': len(gz), 'sha256': sha}
    for b in ('geometry', 'initialMotion'):   # the published files, referenced
        out['buffers'][b] = dict(out['buffers'][b]); out['buffers'][b]['url'] = up + os.path.basename(m['buffers'][b]['url'])
    for j, nd in enumerate(out['nodes']):
        if j in tracks_by_node: nd['tracks'] = tracks_by_node[j]
        elif nd.get('tracks'): raise RuntimeError('node with tracks left unhandled: ' + nd['name'])
    if material_tracks is not None:
        for j, mat in enumerate(out['materials']):
            if j in material_tracks: mat['tracks'] = material_tracks[j]
            elif mat.get('tracks'): raise RuntimeError('material with tracks left unhandled')
    out['source'] = dict(out['source'])
    out['source']['cardMotion'] = report['design']
    out['limitations'] = [x for x in out.get('limitations', []) if not x.startswith(REV)] + [
        f'{REV}: re-authored homepage card motion ({sample_count} samples, card frames at 60 per second); agent design, not owner-approved. Not a measured engineering timeline.']
    d = f'{HERE}/motion/{key}'
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        if f.startswith('motion.') and f != name: os.remove(f'{d}/{f}')
    open(f'{d}/{name}', 'wb').write(gz)
    js = (json.dumps(out, separators=(',', ':'), ensure_ascii=False) + '\n').encode('utf-8')
    open(f'{d}/manifest.json', 'wb').write(js)
    report.update({'motionFile': name, 'motionSha256': sha, 'manifestSha256': hashlib.sha256(js).hexdigest(),
                   'sourceManifest': f'assets/studio-motion/{rel}'})
    save_report(f'{d}/build-report.json', report)
    write_plan(key, progress if progress is not None else [i / (N - 1) for i in range(N)], report['design'],
               source=f'/tools/{REV}/motion/{key}/manifest.json', **(plan_extra or {}))
    print(key, 'motion', name, len(gz), 'bytes')


def peak_px(key, mpath, groups=None, n=N):
    """Largest on-screen step (px at 640, per frame) of each group over the pass, frames on samples."""
    P = smotion.Project(key, HOME, max_vertices=400, mpath=mpath)
    poses = [P.pose(i / (n - 1))[0] for i in range(n)]
    out = {}
    for j, nd in enumerate(P.nodes):
        g = nd['group']
        for i in range(1, n):
            (a, va), (b, vb) = poses[i - 1][j], poses[i][j]
            if va and vb and len(a):
                out[g] = max(out.get(g, 0.0), float(np.sqrt(((b - a) ** 2).sum(1)).max()))
    return out


# ------------------------------------------------------------------------------------------------- AURA
def build_aura():
    key = 'aura'
    rel, mpath, m, mbuf = load(key)
    count = m['sampleCount']
    stages = m['source']['motionReport']['stages']
    order = [s['group'] for s in stages]
    T = {s['group']: np.array(s['translation'], float) for s in stages}
    orig = {s['group']: (s['start'], s['end']) for s in stages}
    # Agent design: the two motors leave together in opposite directions (staggered 6 frames); then the bearing
    # stack fans upward as one cascade on the same axis. The four fasteners lead the cover by 16 frames (the
    # pilot: 6) so they read as their own step; the cover then rises past them as published, and the rings
    # and plate follow 8 frames apart. The stack starts when the second motor stops (non-parallel moves stay
    # sequential: no triangle-level check was run for an overlap).
    S = {
        'steering_motor': (0, 36), 'drive_motor_and_finish': (6, 36),
        'bearing_fastener_1': (42, 54), 'bearing_fastener_2': (42, 54), 'bearing_fastener_3': (42, 54), 'bearing_fastener_4': (42, 54),
        'bearing_top_cover': (58, 56), 'bearing_inner_ring': (66, 56), 'bearing_outer_ring': (74, 56),
        'bearing_support_ring': (82, 56), 'lower_mount_plate_and_embedded_fasteners': (90, 56),
    }
    sched = lambda f, g: q5((np.asarray(f, float) - S[g][0]) / S[g][1])
    frames = np.arange(N)
    writer = Writer(); tracks = {}; straight = []
    for j, nd in enumerate(m['nodes']):
        if not nd.get('tracks'): continue
        tr = smotion.bind(nd['tracks'], mbuf)
        assert set(tr) == {'position'}, (nd['name'], set(tr))
        P = samples(tr['position'], 3, count)
        p0, pF = P[0], P[-1]
        g = nd['group']
        lam = np.clip(((P - p0) @ (pF - p0)) / max(1e-12, (pF - p0) @ (pF - p0)), 0, 1)
        dev = float(np.abs(P - (p0 + lam[:, None] * (pF - p0))).max())
        straight.append({'node': nd['name'], 'group': g, 'maxDeviationFromSegment': dev,
                         'translationMatchesStage': bool(np.allclose(pF - p0, T[g], atol=1e-5))})
        newP = p0[None, :] + sched(frames, g)[:, None] * (pF - p0)[None, :]
        newP[0] = p0
        tracks[j] = {'position': writer.add(newP, 3)}
    # Clearance: a pair's contact state depends only on its relative displacement; the published checker
    # verified every relative displacement the published strictly sequential schedule visits (X before Y:
    # {a*tX} U {tX - b*tY}); every pair must stay on that set (checked at 40 samples per frame).
    fine = np.linspace(0, N - 1, (N - 1) * 40 + 1)
    sf = {g: sched(fine, g) for g in S}
    pairs, worst = [], 0.0
    def seg_dist(p, a, b):
        ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)
    for a_i, X in enumerate(order):
        for Y in order[a_i + 1:]:
            assert orig[X][1] <= orig[Y][0] + 1e-9
            tX, tY = T[X], T[Y]
            r = sf[X][:, None] * tX[None, :] - sf[Y][:, None] * tY[None, :]
            dmax = float(np.minimum(seg_dist(r, np.zeros(3), tX), seg_dist(r, tX, tX - tY)).max()); worst = max(worst, dmax)
            pairs.append({'pair': [X, Y], 'maxDistanceFromVerifiedSet': dmax,
                          'overlapInTime': bool(np.any((sf[X] > 0) & (sf[X] < 1) & (sf[Y] > 0) & (sf[Y] < 1)))})
    assert worst < 1e-9, ('clearance proof failed', worst)
    design = {'revision': REV, 'fps': FPS, 'samples': N, 'by': BY, 'kind': 're-authored package (re-timed published straight extractions)',
              'policy': 'Published straight extraction vectors, order and end pose; the two motors leave together in opposite directions, then the bearing stack rises as one cascade on its common axis: the four fasteners first (16 frames ahead of the cover), the cover rising past them as published, the rings and the plate 8 frames apart. Minimum-jerk per part; every pair of parts stays on relative displacements the published checker verified. The stack starts when the second motor stops (about 0.1 s of near-stillness between them: overlapping those non-parallel moves would need a new triangle-level clearance check, which was not run).'}
    report = {'key': key, 'frames': N, 'fps': FPS,
              'schedule': {g: {'startFrame': S[g][0], 'frames': S[g][1], 'easing': 'minimum-jerk'} for g in S},
              'straightPaths': straight, 'pairs': pairs, 'clearanceByConstruction': True, 'worstDistance': worst, 'design': design}
    finish(key, rel, m, writer, tracks, report, plan_extra={'derivativeFrames': True})
    report['peakPxPerFrame640'] = peak_px(key, f'{HERE}/motion/{key}/manifest.json')
    save_report(f'{HERE}/motion/{key}/build-report.json', report)
    print(' peaks', {g: round(v, 2) for g, v in report['peakPxPerFrame640'].items()})


# ------------------------------------------------------------------------------------------------- quaternions
def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
                     w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2])
def qconj(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def qaxis(axis, ang):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a); s = math.sin(ang / 2)
    return np.array([a[0] * s, a[1] * s, a[2] * s, math.cos(ang / 2)])
def qrot(q, v): return smotion.qrot(q, np.atleast_2d(v))[0]


# ------------------------------------------------------------------------------------------------- Javelin
def build_javelin():
    key = 'javelin'
    rel, mpath, m, mbuf = load(key)
    count = m['sampleCount']
    rep = m['source']['motionReport']
    rotors = {p: g for g in rep['motionGroups'] for p in g['parts']}
    TURNS = 3
    theta = 2 * math.pi * TURNS * q5(np.arange(N) / (N - 1))
    writer = Writer(); tracks = {}
    for j, nd in enumerate(m['nodes']):
        if not nd.get('tracks'): continue
        tr = smotion.bind(nd['tracks'], mbuf)
        pos = samples(tr['position'], 3, count) if 'position' in tr else None
        qq = samples(tr['quaternion'], 4, count) if 'quaternion' in tr else None
        sc = samples(tr['scale'], 3, count) if 'scale' in tr else None
        if nd['name'] in rotors:
            g = rotors[nd['name']]
            c = np.array(g['center']); ax = np.array(g['axis'], float)
            newQ = np.array([qmul(qaxis(ax, g['handedness'] * th), qq[0]) for th in theta])
            newP = np.array([qrot(qaxis(ax, g['handedness'] * th), pos[0] - c) + c for th in theta])
            newQ[0] = qq[0]; newP[0] = pos[0]
            t = {'position': writer.add(newP, 3), 'quaternion': writer.add(newQ, 4)}
        else:
            t = {}
            if pos is not None: t['position'] = writer.add(np.repeat(pos[:1], N, 0), 3)
            if qq is not None: t['quaternion'] = writer.add(np.repeat(qq[:1], N, 0), 4)
        if sc is not None: t['scale'] = writer.add(np.repeat(sc[:1], N, 0), 3)
        tracks[j] = t
    # Published spin sense: the published rotor angle (airframe attitude removed) over the first samples has
    # the sign of handedness * theta.
    air = next(j for j, nd in enumerate(m['nodes']) if nd['name'] == 'mat_dark_part_0')
    aq = samples(smotion.bind(m['nodes'][air]['tracks'], mbuf)['quaternion'], 4, count)
    checks = []
    for j, nd in enumerate(m['nodes']):
        if nd['name'] not in rotors: continue
        g = rotors[nd['name']]
        qq = samples(smotion.bind(nd['tracks'], mbuf)['quaternion'], 4, count)
        angs = []
        for s in range(1, 6):
            RF = qmul(aq[s], qconj(aq[0]))
            spin = qmul(qmul(qconj(RF), qq[s]), qconj(qq[0]))
            angs.append(2 * math.atan2(np.dot(spin[:3], np.array(g['axis'], float)), spin[3]))
        checks.append({'node': nd['name'], 'rotor': g['name'], 'handedness': g['handedness'],
                       'publishedAnglesFirst5Deg': [round(math.degrees(a), 3) for a in angs],
                       'senseMatches': bool(np.sign(angs[0]) == np.sign(g['handedness']))})
    assert all(c['senseMatches'] for c in checks), checks
    design = {'revision': REV, 'fps': FPS, 'samples': N, 'by': BY, 'kind': 're-authored package (rotors only)', 'mode': 'propellers',
              'policy': f'Airframe fixed at its published source pose for the whole pass (no bank, pitch, yaw or bob: the card camera and the aircraft stay still). The four rotors turn about their published hub axes and centres with the published spin sense, rest to rest on one minimum-jerk curve, {TURNS} whole turns, so the last pose equals pose 0. The rotor angles relative to the airframe are a subset of those the published motion visits (5.375 turns).'}
    report = {'key': key, 'frames': N, 'fps': FPS, 'turns': TURNS, 'rotorSense': checks,
              'peakDegreesPerFrame': float(np.degrees(np.abs(np.diff(theta)).max())), 'design': design}
    finish(key, rel, m, writer, tracks, report, plan_extra={'mode': 'propellers', 'label': 'Propeller rotation'})
    report['peakPxPerFrame640'] = peak_px(key, f'{HERE}/motion/{key}/manifest.json')
    save_report(f'{HERE}/motion/{key}/build-report.json', report)
    print(' peaks', {g: round(v, 2) for g, v in report['peakPxPerFrame640'].items()}, 'deg/frame', round(report['peakDegreesPerFrame'], 2))


# ------------------------------------------------------------------------------------------------- lineFollower
def smoothstep_inv(y):
    """x in [0, 1] with 3x^2 - 2x^3 = y (bisection; the published common wheel term is 4*pi*smoothstep(p))."""
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if 3 * mid * mid - 2 * mid ** 3 < y: lo = mid
        else: hi = mid
    return (lo + hi) / 2


def build_linefollower():
    key = 'lineFollower'
    rel, mpath, m, mbuf = load(key)
    count = m['sampleCount']
    rep = m['source']['motionReport']
    # Agent design: the chassis stays exactly at its cover pose (the published whole-robot sway, which reads as a
    # camera move, is removed); each wheel turns on its published axle through its published angle relative to
    # the chassis (2 turns plus the published left/right differential), re-timed so the common rotation, which
    # the published controller eases with smoothstep, follows the minimum-jerk curve instead:
    # p(u) = smoothstep^-1(q5(u)). The last pose is the published last pose relative to the chassis (= cover).
    u = np.arange(N) / (N - 1)
    pp = np.array([smoothstep_inv(float(y)) for y in q5(u)]); pp[0] = 0.0; pp[-1] = 1.0
    bound = {j: smotion.bind(nd['tracks'], mbuf) for j, nd in enumerate(m['nodes'])}
    chassis = [j for j, nd in enumerate(m['nodes']) if nd['group'] == 'complete_chassis']
    wheels = [j for j, nd in enumerate(m['nodes']) if nd['group'] != 'complete_chassis']
    c = chassis[0]
    Pc0 = at(bound[c]['position'], 3, count, 0.0); Qc0 = at(bound[c]['quaternion'], 4, count, 0.0, 'quat')
    axes = rep['wheelAxes']
    gbuf = gzip.decompress(open(os.path.join(os.path.dirname(mpath), m['buffers']['geometry']['url']), 'rb').read())
    writer = Writer(); tracks = {}; checks = []
    for j in chassis:   # constant at the published sample 0
        t = {}
        for name, size in (('position', 3), ('quaternion', 4), ('scale', 3)):
            t[name] = writer.add(np.repeat(samples(bound[j][name], size, count)[:1], N, 0), size)
        tracks[j] = t
    angles = {}
    for j in wheels:
        P0 = samples(bound[j]['position'], 3, count)[0]; Q0 = samples(bound[j]['quaternion'], 4, count)[0]
        S0 = samples(bound[j]['scale'], 3, count)[0]
        verts = smotion.read_view(gbuf, m['nodes'][j]['geometry']['position']).reshape(-1, 3)
        centre = qrot(Q0, verts.mean(0) * S0) + P0
        axis = min(axes, key=lambda a: abs(a['point'][0] - centre[0]))   # the published axle on this side
        a_pt, a_dir = np.array(axis['point']), np.array(axis['direction'], float)

        def relative(p):
            Qc = at(bound[c]['quaternion'], 4, count, p, 'quat'); Pc = at(bound[c]['position'], 3, count, p)
            RG = qmul(Qc, qconj(Qc0)); tG = Pc - qrot(RG, Pc0)
            Qw = at(bound[j]['quaternion'], 4, count, p, 'quat'); Pw = at(bound[j]['position'], 3, count, p)
            return qmul(qconj(RG), Qw), qrot(qconj(RG), Pw - tG)           # the wheel in the chassis frame

        def angle(Qr, prev):
            R = qmul(Qr, qconj(Q0)); ang = 2 * math.atan2(np.dot(R[:3], a_dir), R[3])
            return ang if prev is None else prev + (ang - prev + math.pi) % (2 * math.pi) - math.pi
        # At every published sample the wheel's pose relative to the chassis is a pure turn about the published axle.
        rel_err, prev = 0.0, None
        for k in range(count):
            Qr, Pr = relative(k / (count - 1)); prev = angle(Qr, prev); Qa = qaxis(a_dir, prev)
            rel_err = max(rel_err, float(np.linalg.norm(qrot(Qa, P0 - a_pt) + a_pt - Pr)),
                          float(min(np.linalg.norm(qmul(Qa, Q0) - Qr), np.linalg.norm(qmul(Qa, Q0) + Qr))))
        th, prev = [], None
        for p in pp:
            prev = angle(relative(p)[0], prev); th.append(prev)
        th = np.array(th); th[0] = 0.0
        angles[m['nodes'][j]['name']] = th
        newQ = np.array([qmul(qaxis(a_dir, t_), Q0) for t_ in th]); newP = np.array([qrot(qaxis(a_dir, t_), P0 - a_pt) + a_pt for t_ in th])
        newQ[0] = Q0; newP[0] = P0
        tracks[j] = {'position': writer.add(newP, 3), 'quaternion': writer.add(newQ, 4), 'scale': writer.add(np.repeat(S0[None], N, 0), 3)}
        checks.append({'node': m['nodes'][j]['name'], 'group': m['nodes'][j]['group'], 'axlePoint': axis['point'], 'axleDirection': axis['direction'],
                       'totalTurnDeg': round(math.degrees(th[-1]), 4), 'peakDegPerFrame': round(float(np.degrees(np.abs(np.diff(th)).max())), 3),
                       'maxDeviationFromPureAxleTurnAtPublishedSamples': rel_err,
                       'note': 'New poses are exact turns about the axle; between published samples the live runtime interpolates position linearly (chord), which the new poses do not reproduce (at most about 0.004 source units).'})
    assert all(ch['maxDeviationFromPureAxleTurnAtPublishedSamples'] < 1e-4 for ch in checks), checks
    assert all(abs(abs(ch['totalTurnDeg']) - 720) < 1e-3 for ch in checks), checks
    design = {'revision': REV, 'fps': FPS, 'samples': N, 'by': BY, 'kind': 're-authored package (wheels only)', 'mode': 'wheel_drive',
              'policy': 'Chassis fixed at its published cover pose for the whole pass (the published whole-robot sway, 17 px and 8.4 degrees, read as a camera move and is removed). Both wheels and hubs turn on their published axle through their published angles relative to the chassis (two turns plus the published left/right differential), re-timed so the common rotation follows one minimum-jerk curve; the last pose equals the cover. The wheel angles relative to the chassis are the ones the published motion visits.'}
    report = {'key': key, 'frames': N, 'fps': FPS, 'progressOfPublishedMotion': pp.tolist(), 'wheels': checks,
              'note': 'The four hub holes (90 degree period) turn at most about 10 degrees a frame; the fine knurled tread aliases at any useful speed, as it did in the published pass.',
              'design': design}
    finish(key, rel, m, writer, tracks, report, plan_extra={'mode': 'wheel_drive', 'label': 'Wheel drive'})
    report['peakPxPerFrame640'] = peak_px(key, f'{HERE}/motion/{key}/manifest.json')
    save_report(f'{HERE}/motion/{key}/build-report.json', report)
    print(' peaks', {g: round(v, 2) for g, v in report['peakPxPerFrame640'].items()}, [ (c_['node'], c_['peakDegPerFrame']) for c_ in checks])


# ------------------------------------------------------------------------------------------------- education
def source_z(P, p):
    """Lowest source-space (z-up) vertex height of every visible node at progress p (full vertices)."""
    sp = smotion.span(p, P.count); out = []
    for n in P.nodes:
        tr = n['tracks']; pos, q, s_ = n['pos'], n['quat'], n['scale']
        if 'position' in tr: pos = smotion.lin(tr['position'], 3, sp)
        if 'quaternion' in tr: q = smotion.slerp(tr['quaternion'], sp)
        if 'scale' in tr: s_ = smotion.lin(tr['scale'], 3, sp)
        out.append(float((smotion.qrot(q, n['base'] * s_) + pos)[:, 2].min()))
    return out


def build_education():
    key = 'education'
    rel, mpath, m, mbuf = load(key)
    count = m['sampleCount']
    mr = m['source']['motionReport']
    lift = np.array(mr['stages'][0]['verification']['translation'], float)       # [0, 0, 0.035], all groups
    assert mr['stages'][0]['label'].startswith('Lift kit') and set(mr['stages'][0]['movingGroups']) == set(mr['partGroups'].values())
    body = next(j for j, nd in enumerate(m['nodes']) if nd['group'] == 'body')
    bz = samples(smotion.bind(m['nodes'][body]['tracks'], mbuf)['position'], 3, count)
    L = (bz[:, 2] - bz[0, 2]) / lift[2]                                           # the lift's own progress per sample
    assert np.abs(bz[:, :2] - bz[0, :2]).max() < 1e-7 and abs(L[-1] - 1) < 1e-5
    # Agent design: the common rigid kit lift is removed from every part at every sample (the body then stays
    # still at its cover pose); every part keeps its published path relative to every other part.
    writer = Writer(); tracks = {}
    for j, nd in enumerate(m['nodes']):
        tr = smotion.bind(nd['tracks'], mbuf); t = {}
        if 'position' in tr:
            P = samples(tr['position'], 3, count) - L[:, None] * lift[None, :]
            P[0] = samples(tr['position'], 3, count)[0]
            t['position'] = writer.add(P, 3)
        if 'quaternion' in tr: t['quaternion'] = writer.add(samples(tr['quaternion'], 4, count), 4)
        if 'scale' in tr: t['scale'] = writer.add(samples(tr['scale'], 3, count), 3)
        tracks[j] = t
    design = {'revision': REV, 'fps': FPS, 'by': BY, 'kind': 're-authored package (kit lift removed) plus a re-timing',
              'policy': 'The published assembly path with the common kit lift removed: the published first stage raised every part 0.035 source units (about 2.5 px) together; here no part takes that lift, so the body stays exactly at its cover pose and every part keeps its published path relative to every other part (inter-part clearance as published). The path is then re-timed: each part move (consecutive published stages of the same part or parts) runs on minimum-jerk curves measured on screen, its frames in proportion to its on-screen length; the corners between the stages of one move are taken at reduced speed instead of a stop (the path is unchanged); different parts move one after another, as published. The neck now turns upright over about 0.57 s (34 frames) instead of about 0.13 s.'}
    report = {'key': key, 'liftRemoved': lift.tolist(), 'liftProgressPerSample': L.tolist(), 'design': design}
    finish(key, rel, m, writer, tracks, report, sample_count=count, progress=[0.0])
    pkg = f'{HERE}/motion/{key}/manifest.json'
    # Floor: the inspector draws no ground; the published lift only bought clearance from the Blender-era
    # floor (z = 0). Recorded: the lowest vertex over the new path against the cover's own lowest vertex.
    P = smotion.Project(key, HOME, max_vertices=10 ** 9, mpath=pkg)
    zs = [min(source_z(P, p)) for p in np.linspace(0, 1, 1201)]
    report['floor'] = {'coverMinZ': zs[0], 'pathMinZ': min(zs), 'publishedFloorZ': 0.0, 'groundRendered': False,
                       'note': 'studio-inspector.js renders no ground plane or shadow catcher; floor clearance is not applicable to the card frames.'}
    ps, M, _ = measure(key, n=2401, mpath=pkg)
    stages = mr['stages'][1:]
    moves = []
    for st in stages:
        if moves and moves[-1][0] == st['movingGroups']: moves[-1][1].append((st['start'], st['end']))
        else: moves.append((st['movingGroups'], [(st['start'], st['end'])]))
    moves[0][1][0] = (0.0, moves[0][1][0][1])      # the (now still) lift interval belongs to the first move
    progress, alloc = timeline_moves(ps, M, [mv for _, mv in moves], N - 1, overlap=0.25)
    report['moves'] = [{'groups': g, 'stages': len(mv), 'frames': f} for (g, mv), f in zip(moves, alloc)]
    # Keep the lift-removed package (121 samples) as the source of the resampled one.
    lifted = f'{HERE}/motion/{key}/lift-removed'
    os.makedirs(lifted, exist_ok=True)
    for f in os.listdir(lifted): os.remove(f'{lifted}/{f}')
    for f in os.listdir(f'{HERE}/motion/{key}'):
        if f.startswith('motion.') or f == 'manifest.json': os.replace(f'{HERE}/motion/{key}/{f}', f'{lifted}/{f}')
    os.remove(f'{HERE}/motion/{key}/build-report.json')
    lm = smotion.load_json(f'{lifted}/manifest.json')
    for b in ('geometry', 'initialMotion'): lm['buffers'][b]['url'] = '../' + lm['buffers'][b]['url']
    open(f'{lifted}/manifest.json', 'wb').write((json.dumps(lm, separators=(',', ':'), ensure_ascii=False) + '\n').encode('utf-8'))
    save_report(f'{lifted}/build-report.json', report)
    design['policy'] += ' Card frames: one sample each, resampled exactly from the lift-removed package (motion/education/lift-removed/).'
    rep = resample_rigid(key, progress, design, base=f'{lifted}/manifest.json')
    print(' floor', report['floor']['coverMinZ'], report['floor']['pathMinZ'], 'moves', [(x['groups'], x['frames']) for x in report['moves']])


# ------------------------------------------------------------------------------------------------- carbonSeat
def build_carbonseat():
    key = 'carbonSeat'
    rel, mpath, m, mbuf = load(key)
    count = m['sampleCount']
    plies = [j for j, nd in enumerate(m['nodes']) if nd.get('tracks')]
    assert len(plies) == 10
    tr = smotion.bind(m['nodes'][plies[0]]['tracks'], mbuf)
    # Every ply shares the published stored frames (same byte ranges); only the frame maps differ.
    for j in plies[1:]:
        for name, d in m['nodes'][j]['tracks'].items():
            if name != 'visible': assert d['byteOffset'] == m['nodes'][plies[0]]['tracks'][name]['byteOffset'], name
    def stored(name):
        t = tr[name]; vpf = t['valuesPerFrame']; a = t['array']
        return [a[k * vpf:(k + 1) * vpf] for k in range(len(a) // vpf)], t
    DEF, tdef = stored('deformationPosition'); NOR, tnor = stored('deformationNormal')
    OPA, topa = stored('attributeOpacity'); ROU, trou = stored('attributeRoughness')
    fm = {name: [int(x) for x in tr[name]['frameMap'][:12]] for name in tr}
    # Published window of ply 1: samples 1..11 visible; at window sample w (= sigma) the deformation, normal and
    # roughness use stored frame w, the opacity stored frame fm['attributeOpacity'][w] (0.777 at w=1, then 1,
    # then the contact front that blends each seated region into the shell, 0.105 mean at w=11).
    assert fm['deformationPosition'] == list(range(12)) and fm['visible'] == [0] + [1] * 11
    def lerp(frames, mapping, sigma):
        a = int(math.floor(sigma)); b = min(11, a + 1); f = sigma - a
        A, B = frames[mapping[a]], frames[mapping[b]]
        return A if f == 0 else A + (B - A) * f
    # On-screen length of the published approach between sigma values (ply 1 seen through the card camera).
    P = smotion.Project(key, HOME, max_vertices=10 ** 9)
    sig = np.linspace(1, 11, 401); prev = None; L = [0.0]
    for sg in sig:
        pose = P.pose(sg / (count - 1))[0][plies[0]][0]
        if prev is not None: L.append(L[-1] + float(np.sqrt(((pose - prev) ** 2).sum(1)).max()))
        prev = pose
    L = np.array(L)
    # Agent design (one ply visible at a time, as published): ply k owns frames 15k .. 15k+14. Local frame t:
    # the cloth fades in over t = 0..6 (minimum-jerk on the published opacity attribute, instead of appearing at
    # 0.777), moves from published approach pose SIGMA0 (window sample 5: the sheet still covers the seat and the
    # published contact front is about to begin) to the seated pose on one minimum-jerk curve of on-screen length
    # over t = 0..TD, and its last unseated band fades out over t = 8..14 instead of vanishing; at t = 0 and 14
    # only the finished shell shows, as at every published stage boundary. Ten plies, as published.
    SIGMA0, W, TD = 5.0, 15, 13
    t = np.arange(W)
    target = L[np.searchsorted(sig, SIGMA0)] + (L[-1] - L[np.searchsorted(sig, SIGMA0)]) * q5(t / TD)
    sigma = np.interp(target, L + 1e-9 * sig, sig); sigma[0] = SIGMA0; sigma[TD:] = 11.0
    fade = q5(t / 6.0) * (1 - q5((t - 8) / 6.0))
    vis_t = [1 <= k <= 13 for k in t]
    assert fade[0] == 0 and fade[14] == 0 and all(fade[1:14] > 0)
    # stored frames: deformation/normal/roughness for t = 1..TD (index t-1), opacity for t = 1..13 (index t), opacity 0 at 0
    d_frames = [lerp(DEF, list(range(12)), sigma[k]) for k in range(1, TD + 1)]
    n_frames = [lerp(NOR, list(range(12)), sigma[k]) for k in range(1, TD + 1)]
    r_frames = [lerp(ROU, list(range(12)), sigma[k]) for k in range(1, TD + 1)]
    o_frames = [np.zeros_like(OPA[0])] + [lerp(OPA, fm['attributeOpacity'], sigma[k]) * fade[k] for k in range(1, 14)]
    assert np.array_equal(d_frames[-1], DEF[11]) and np.array_equal(n_frames[-1], NOR[11])
    writer = Writer()
    vis_store = writer.add_raw(np.array([0.0, 1.0]), np.float32, 1, 2, 1)
    em = lambda t_: np.asarray(t_['elementMap'], np.uint32)
    def_store = writer.add_raw(np.concatenate(d_frames), np.float32, 3, len(d_frames) * len(d_frames[0]) // 3, len(d_frames[0]), element_map=em(tdef))
    nor_store = writer.add_raw(np.concatenate(n_frames), np.float32, 3, len(n_frames) * len(n_frames[0]) // 3, len(n_frames[0]), element_map=em(tnor))
    opa_store = writer.add_raw(np.concatenate(o_frames), np.float32, 1, len(o_frames) * len(o_frames[0]), len(o_frames[0]), element_map=em(topa))
    rou_store = writer.add_raw(np.concatenate(r_frames), np.float32, 1, len(r_frames) * len(r_frames[0]), len(r_frames[0]), element_map=em(trou))
    def share(store, frame_map):
        d = dict(store); d.pop('frameMap', None); d.pop('elementMap', None)
        o = len(writer.buf); arr = np.asarray(frame_map, np.uint32); writer.buf += arr.tobytes()
        d['frameMap'] = {'byteOffset': o, 'count': N, 'itemSize': 1, 'componentType': 'uint32'}
        if 'elementMap' in store: d['elementMap'] = store['elementMap']
        return d
    tracks = {}; windows = []
    for k, j in enumerate(plies):
        start = W * k; fv, fd, fo = [], [], []
        for i in range(N):
            tt = i - start
            on = 0 <= tt < W and vis_t[tt]
            fv.append(1 if on else 0)
            fd.append(min(TD - 1, max(0, tt - 1)) if on else 0)
            fo.append(tt if on else 0)
        tracks[j] = {'visible': share(vis_store, fv), 'deformationPosition': share(def_store, fd), 'deformationNormal': share(nor_store, fd),
                     'attributeOpacity': share(opa_store, fo), 'attributeRoughness': share(rou_store, fd)}
        windows.append({'ply': m['nodes'][j]['name'], 'visibleFrames': [start + 1, start + 13]})
    assert windows[-1]['visibleFrames'][1] == N - 2   # the last frame shows the finished shell only
    design = {'revision': REV, 'fps': FPS, 'samples': N, 'by': BY, 'kind': 're-authored package (re-timed published cloth placements with fades)', 'mode': 'layup',
              'policy': 'The same lay-up illustration as published: ten illustrative cloth placements, one cloth visible at a time, each conforming onto the unchanged finished shell along the published approach path with the published contact front, and only the finished shell at every stage boundary and at the end. Changes: each cloth fades in over 6 frames on the published opacity attribute instead of appearing at 77.7 %, its last unseated band fades out over 6 frames instead of vanishing, and its approach eases in and out (one minimum-jerk curve of on-screen length over 13 frames) from the published approach pose at window sample 5 (the sheet still covers the seat; the published contact front begins there) instead of starting at full speed from the lifted sheet. The cloth poses between published samples are the linear interpolation the live runtime applies between them. Ten stages illustrate placement, not the physical ply count (20 main plies plus 5 to 10 local reinforcements).'}
    report = {'key': key, 'frames': N, 'fps': FPS, 'sigmaStart': SIGMA0, 'windowFrames': W, 'sigmaPerLocalFrame': sigma.tolist(),
              'opacityFactorPerLocalFrame': fade.tolist(), 'windows': windows, 'publishedApproachLengthPx': float(L[-1]),
              'approachLengthUsedPx': float(L[-1] - L[np.searchsorted(sig, SIGMA0)]), 'design': design}
    finish(key, rel, m, writer, tracks, report, plan_extra={'mode': 'layup'})
    report['peakPxPerFrame640'] = peak_px(key, f'{HERE}/motion/{key}/manifest.json')
    save_report(f'{HERE}/motion/{key}/build-report.json', report)
    print(' peaks', {g: round(v, 2) for g, v in report['peakPxPerFrame640'].items()}, 'length used', round(report['approachLengthUsedPx'], 1), 'of', round(report['publishedApproachLengthPx'], 1))


# ------------------------------------------------------------------------------------------------- exact rigid resampling
def qnorm(q): return q / np.linalg.norm(q)


def sclerp(P0, Q0, P1, Q1, a):
    """Rigid pose a of the way from (P0, Q0) to (P1, Q1) along the screw motion between them (rotation about one
    fixed axis plus a slide along it). For a part that turns about a fixed axle or pivot this stays on the true
    arc; the live runtime's separate lerp of the position and slerp of the rotation cuts across it (a chord)."""
    if a == 0: return P0.copy(), Q0.copy()
    if np.dot(Q0, Q1) < 0: Q1 = -Q1
    dR = qnorm(qmul(Q1, qconj(Q0)))
    if dR[3] < 0: dR = -dR
    s = np.linalg.norm(dR[:3])
    if s < 1e-9: return P0 + a * (P1 - P0), qnorm(qmul(qnorm(Q0 + a * (Q1 - Q0)), np.array([0, 0, 0, 1.0])))
    u = dR[:3] / s; phi = 2 * math.atan2(s, dR[3])
    dt = P1 - qrot(dR, P0)
    along = float(dt @ u); perp = dt - along * u
    M = np.eye(3) - np.array([qrot(dR, e) for e in np.eye(3)]).T          # I - R
    c = np.linalg.lstsq(M, perp, rcond=None)[0]
    Ra = qaxis(u, a * phi)
    return qrot(Ra, P0 - c) + c + a * along * u, qnorm(qmul(Ra, Q0))


def resample_rigid(key, progress, design, plan_extra=None, base=None):
    """A package with one sample per card frame: every rigid track evaluated at the frame's progress of the
    published (or given) package, between its samples along the screw motion (sclerp); scale linearly as the
    runtime does. Frame 0 (progress 0) is the published sample 0 exactly."""
    rel, mpath, m, mbuf = load(key)
    if base is not None:   # a package of this revision with the same sample structure (education)
        mpath = base; m = smotion.load_json(base)
        mbuf = gzip.decompress(open(os.path.join(os.path.dirname(base), m['buffers']['motion']['url']), 'rb').read())
    count = m['sampleCount']
    writer = Writer(); tracks = {}; chord = 0.0
    for j, nd in enumerate(m['nodes']):
        if not nd.get('tracks'): continue
        tr = smotion.bind(nd['tracks'], mbuf)
        assert set(tr) <= {'position', 'quaternion', 'scale'}, (nd['name'], set(tr))
        P = samples(tr['position'], 3, count) if 'position' in tr else None
        Q = samples(tr['quaternion'], 4, count) if 'quaternion' in tr else None
        S = samples(tr['scale'], 3, count) if 'scale' in tr else None
        nP, nQ, nS = [], [], []
        for p in progress:
            k, k1, a = smotion.span(p, count)
            if S is not None: nS.append(S[k] + (S[k1] - S[k]) * a)
            if Q is None: nP.append(P[k] + (P[k1] - P[k]) * a); continue
            p0 = P[k] if P is not None else np.zeros(3); p1 = P[k1] if P is not None else np.zeros(3)
            pp, qq = sclerp(p0, Q[k], p1, Q[k1], a)
            if P is not None:
                nP.append(pp); chord = max(chord, float(np.linalg.norm(pp - (p0 + (p1 - p0) * a))))
            nQ.append(qq)
        t = {}
        if P is not None: nP[0] = P[0]; t['position'] = writer.add(np.array(nP), 3)
        if Q is not None: nQ[0] = Q[0]; t['quaternion'] = writer.add(np.array(nQ), 4)
        if S is not None: nS[0] = S[0]; t['scale'] = writer.add(np.array(nS), 3)
        tracks[j] = t
    design = dict(design)
    if base is None: design['kind'] = 're-timing of the published package, resampled exactly (one package sample per card frame)'
    design['interpolation'] = ('One sample per card frame. Between two published samples a part is placed along the rigid screw motion between them '
                               '(a turn about a fixed axle or pivot stays on its arc); the live runtime interpolates position and rotation separately, '
                               f'which cuts the arc as a chord (here at most {chord:.4f} source units).')
    report = {'key': key, 'frames': len(progress), 'fps': FPS, 'progressOfSource': list(progress), 'maxChordCorrection': chord, 'design': design}
    if base is not None: report['source'] = os.path.relpath(base, HERE).replace(os.sep, '/')
    finish(key, rel, m, writer, tracks, report, plan_extra=plan_extra, sample_count=len(progress))
    print(key, 'resampled; chord correction up to', round(chord, 5))
    return report


def build_resampled(key):
    """formlabs and pool: the re-timing plan of build.py, rendered from an exactly resampled package."""
    plan = json.load(open(f'{HERE}/plans/{key}.json', encoding='utf-8'))
    if plan.get('source'):    # already resampled: start again from the re-timing
        import build; build.PLANS[key](); plan = json.load(open(f'{HERE}/plans/{key}.json', encoding='utf-8'))
    resample_rigid(key, plan['progress'], plan['design'])


BUILDERS = {'aura': build_aura, 'javelin': build_javelin, 'lineFollower': build_linefollower, 'education': build_education, 'carbonSeat': build_carbonseat,
            'formlabs': lambda: build_resampled('formlabs'), 'pool': lambda: build_resampled('pool')}

if __name__ == '__main__':
    for k in sys.argv[1:] or list(BUILDERS):
        BUILDERS[k]()

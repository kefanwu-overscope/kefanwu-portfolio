"""Builds the carbon seat's two packages into assets/studio-motion/carbon-seat-20261223/:

  <Python with numpy and scipy> tools/carbon-seat-20261223/build.py            writes them (an existing file must be identical; older ones stay)
  ... build.py --check                                                          writes nothing; compares with the files in the tree
  ... build.py --out <folder>                                                   a trial copy somewhere else

manifest.<sha16>.json  the finished shell and its twenty layers, in the published frame, pose and camera: takes the published package's place
making.<sha16>.json  what the making is shown with (mould, putty, cloth, laminate, offcuts, bag film, brush), in the same frame; loaded by
                     the tour only. Kept apart because a page frames everything a package holds, hidden parts too."""
import json, shutil, sys
import moves
import patches
import poses
from package import *
from parts import *
from drape import MAIN, MESH

ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); STUDIO = os.path.join(ROOT, 'assets', 'studio-motion'); FOLDER = 'carbon-seat-20261223'
PUBLISHED = json.load(open(os.path.join(STUDIO, 'carbonSeat', 'manifest.0bf7f9454f6e0f98.json'), encoding='utf8'))
GAPS = [96, 78, 62, 48, 38, 31, 26, 23, 21, 20, 19, 18, 18, 17, 17, 16, 16, 15, 15]          # mm between two layers when the shell is opened: the first few stand clear, the rest close up
SAMPLES = 121


def slot(name, colour, roughness, finish=None, **more): return dict(name=name, baseColor=[*colour, 1], metalness=0, roughness=roughness, opacity=1, colorSpace='linear', **({'finish': finish} if finish else {}), **more)


CLOTH = [0.0082, 0.0086, 0.0094]
EDGE = slot('Cut laminate', [0.044, 0.043, 0.043], 0.8, dict(plies=dict(count=PLIES, wall=WALL)))
PATCH_EDGE = {**EDGE, 'name': 'Cut laminate, patch', 'baseColor': [0.105, 0.102, 0.1, 1]}          # (a little lighter than the plies beside it)


def base(more): return dict(schema='studio-motion-v1', project='carbonSeat', coordinates='blender-z-up', quaternionOrder='xyzw', colorSpace='linear', **more)


def opened():
    """Two seconds of the shell parting into its layers, a pause, and back: the position of each layer at every sample."""
    t = np.linspace(0, 1, SAMPLES); return np.minimum(step_up(0.06, 0.42, t), 1 - step_up(0.62, 0.96, t))


def way(node, t, **more): node.update(apart=[round(float(x), 5) for x in t[0]], **more)          # the checked direction in which the part leaves (length 1, the package's axes)


def seat():
    pack = Pack(UNITS); parts = shell(); box = (np.min([m['p'].min(0) for m in parts], 0), np.max([m['p'].max(0) for m in parts], 0)); motion = Pack(1)
    slots = [slot('Carbon twill, cured', CLOTH, 0.42, dict(twill=dict(tow=TOW))), EDGE, slot('Carbon twill, one layer', CLOTH, 0.42, dict(twill=dict(tow=TOW, rim=dict(width=1.3, colour=[0.2, 0.205, 0.215]))), doubleSide=True), PATCH_EDGE]
    a = opened(); apart = a > 1e-4; shown = np.where(apart, 0, 1); raw = []
    def track(values, size):
        b = np.asarray(values, '<f4').tobytes(); at = sum(map(len, raw)); raw.append(b); return dict(byteOffset=at, itemSize=size, componentType='float32', valuesPerFrame=size, count=SAMPLES)
    see = lambda on: track(on, 1); out = 0.5 * sum(GAPS) - np.r_[0, np.cumsum(GAPS)]
    whole, layers = see(shown), see(1 - shown)
    for name, m in zip(('Shell, lower part', 'Shell, upper part'), parts): pack.node(name, 'shell', pack.geometry(m, box), [0, 1, 3]); pack.nodes[-1]['tracks'] = dict(visible=whole)
    way(pack.nodes[-1], moves.upper_half()); one = ply(); sheet = pack.geometry(one, extra=True)
    for k in range(PLIES):                 # layer 1 lies against the mould and leaves first
        rest = -RELEASE * k * WALL / PLIES * UNITS; path = rest + np.outer(a, RELEASE) * out[k] * UNITS; pack.node('Layer %02d of %d' % (k + 1, PLIES), 'layers', sheet, [2], visible=False, position=rest); pack.nodes[-1]['tracks'] = dict(position=track(path, 3), visible=layers)
    # the patches, each half way between its ply and the next, open or closed
    count = len(patches.PIECES)
    for j, ((after, *_), (cut, _)) in enumerate(zip(patches.PIECES, patches.pieces(S, one))): path = -RELEASE * (after - 1) * WALL / PLIES * UNITS + np.outer(a, RELEASE) * 0.5 * (out[after - 1] + out[after]) * UNITS; pack.node('Patch %02d of %d' % (j + 1, count), 'patches', pack.geometry(cut, extra=True), [2], visible=False, position=path[0]); pack.nodes[-1].update(tracks=dict(position=track(path, 3), visible=layers), after=after)
    more = {k: PUBLISHED[k] for k in ('bounds', 'camera')}; return pack, base(dict(sampleCount=SAMPLES, duration=8, materials=slots, **more)), b''.join(raw)


def print_slot(name, colour, line, band=None, gloss=0.35): return slot(name, colour, 0.42, dict(layers=dict(pitch=0.9, width=0.34, line=line, **({'band': band} if band else {}))), clearcoat=gloss, clearcoatRoughness=0.2)


PIECES = dict(right=('Cloth, right side pieces', MESH['right']), left=('Cloth, left side pieces', MESH['left']), main=('Cloth, main sheet', MESH['main']), film=('Bag film, over the back', 15.5), under=('Bag film, under the mould', 28.0))
WEAVE = dict(right=dict(turn=-10, lap=[1, 0, MAIN, 7]), left=dict(turn=10, lap=[-1, 0, MAIN, 7]), main=dict(comb=True))          # (the left one's turn is read from a photograph, the right one mirrors it)


class Posed:
    """A stored piece in its last pose, asked like the sheet it was cut from."""

    def __init__(self, net, low, step, nu, nv): self.net, self.grid = net, (low, step, nu, nv)
    def off(self, uv, w): B = lambda du, dv: poses.rows(uv, *self.grid, du, dv) @ self.net; n = np.cross(B(1, 0), B(0, 1)); n /= np.linalg.norm(n, axis=1)[:, None]; return B(0, 0) - n * w, n


def stored(pack, use):
    """The cloth and the bag: ordinary parts in their resting place, and the poses that bring them there."""
    P = np.load(os.path.join(HERE, 'source', 'poses.npz')); raw, pieces = [], {}
    def whole(a, stride):
        a = np.asarray(a, np.int64).reshape(-1, stride); d = a.copy(); d[1:] -= a[:-1]; d = (d & 0xffff).ravel(); at = sum(map(len, raw)); raw.append((d & 255).astype('u1').tobytes() + (d >> 8).astype('u1').tobytes()); return at
    for name, (label, h) in PIECES.items():
        g = {k: P['%s_%s' % (name, k)] for k in ('low', 'step', 'size', 'times', 'steps', 'keys', 'outline', 'parts')}
        if name == 'film': g['keys'], g['steps'] = patches.lift(S, g['keys'], g['steps'])
        at = [whole(k, 3) for k in g['keys']][0]; m = Mesh(); nu, nv = [int(x) for x in g['size']]; bag = name in ('film', 'under')
        sheet = Posed((g['keys'] * np.asarray(g['steps'])[:, None, None]).sum(0), g['low'], float(g['step']), nu, nv); out = name == 'film'                    # (this one shows its outside: seen from the back)
        for loop in np.split(g['outline'], np.cumsum(g['parts'])[:-1]):
            r = Region(loop, (), h); p, n = sheet.off(r.uv, 0); m.add(p, -n if out else n, r.uv, r.tri[:, ::-1] if out else r.tri, 0, distance(r.uv, loop))
            if not bag: [stray(m, sheet, 0.0, *t, 0) for t in strays(RAW) if (abs(t[0][0]) < MAIN + 1 if name == 'main' else abs(t[0][0]) >= MAIN + 1 and distance(t[0][None], loop)[0] < 1.5)]          # (the laminate's own)
        pieces[name] = dict(node=label, low=[round(float(x), 6) for x in g['low']], step=float(g['step']), size=[nu, nv], times=[round(float(t), 4) for t in g['times']], steps=[round(float(x), 6) for x in g['steps']], byteOffset=at, **(dict(side=-1) if out else {}))
        if out: h_ = P['film_relief']; d = h_.astype(np.int64).copy(); d[1:] -= h_[:-1]; folds = dict(size=[h_.shape[1], h_.shape[0]], low=[round(float(x), 6) for x in P['film_relief_low']], step=float(P['film_relief_step']), unit=float(P['film_relief_height']), byteOffset=sum(map(len, raw))); raw.append((d & 255).astype('u1').tobytes())
        if bag: pieces[name]['relief'] = folds          # (one relief for both skins)
        cloth = lambda: slot('Carbon twill, dry: ' + label.lower(), CLOTH, 0.5, dict(twill=dict(tow=TOW, dry=True, fringe=FRINGE, **WEAVE[name])), doubleSide=True)
        film = lambda: slot('Clear film: ' + label[10:], [0.8, 0.84, 0.86], 0.27, dict(film=dict(tint='#97aab5', edge='#6f8591', wall=0.10, most=0.66, shade=0.10, gloss=1.0), creases=dict(hem=7, **({} if out else dict(turned=True)))))
        pack.node(label, 'bag film' if bag else 'cloth', pack.geometry(m.done(), extra=True, turns=126), [use(film() if bag else cloth())], visible=False)
    return b''.join(raw), pieces


def making():
    pack = Pack(UNITS); S_ = {}; slots = []
    def use(s):
        if s['name'] not in S_: S_[s['name']] = len(slots); slots.append(s)
        return S_[s['name']]
    prints = dict(grey=print_slot('Printed block, grey', [0.2, 0.198, 0.188], [0.166, 0.165, 0.156]), dark=print_slot('Printed block, dark grey', [0.062, 0.063, 0.063], [0.05, 0.051, 0.052]), black=print_slot('Printed block, black', [0.022, 0.0225, 0.024], [0.0165, 0.0168, 0.018], gloss=0.7),
                  blue=print_slot('Printed block, black with a blue band', [0.022, 0.0225, 0.024], [0.0165, 0.0168, 0.018], dict(start=206, end=400, colour=[0.016, 0.034, 0.25], line=[0.013, 0.028, 0.205]), gloss=0.7))
    ways, made = moves.block_ways(), blocks()
    for i, name in enumerate(moves.ORDER): colour, m = made[name]; pack.node('Block, ' + name, 'mould blocks', pack.geometry(m), [use(prints[colour])]); way(pack.nodes[-1], ways[name], order=i + 1)
    fill, dark = putty(); lengths, rims = [round(l, 1) for _, l, _ in fill.values()], [e for *_, e in fill.values()]; pack.node('Open seams', 'mould seams', pack.geometry(dark, uv=False, turns=62), [use(slot('Seam shadow', [0.02, 0.02, 0.02], 0.95))])
    for k, (name, (m, *_)) in enumerate(fill.items()): m['uv'] = m['uv'] + [k, 0]; pack.node('Putty, ' + name, 'mould putty', pack.geometry(m, turns=254), [use(slot('Putty', [0.44, 0.365, 0.26], 0.82, dict(run=dict(count=len(fill), half=SMEAR, lengths=lengths, rims=rims)), doubleSide=True))])
    wet = dict(tow=TOW, cure=0); laid = use(slot('Carbon twill, laminate', CLOTH, 0.4, dict(twill=wet))); loose = use(slot('Carbon twill, loose threads', CLOTH, 0.4, dict(twill=dict(wet, fringe=FRINGE)), doubleSide=True)); edge = use(EDGE); ragged = use(slot('Raw edge', [0.012, 0.012, 0.013], 0.5))
    m = laminate(); pack.node('Laminate, untrimmed', 'laminate', pack.geometry(m, extra=True), [laid, edge, ragged, loose], visible=False)
    down = laid_ply(); sheet = pack.geometry(down, extra=True); one = [use(slot(name, CLOTH, 0.4, dict(twill=dict(wet, fringe=FRINGE)), doubleSide=True)) for name in ('Carbon twill, one wet layer', 'Carbon twill, the next wet layer')]          # (in turn, so that a layer can come down dry on to one that is wet)
    for k in range(PLIES): pack.node('Laid layer %02d of %d' % (k + 1, PLIES), 'laid layers', sheet, [one[k % 2]], visible=False, position=-RELEASE * k * WALL / PLIES * UNITS)
    dry, count = use(slot('Carbon twill, one patch', CLOTH, 0.5, dict(twill=dict(tow=TOW, dry=True, fringe=patches.FRAY)), doubleSide=True)), len(patches.PIECES)          # (the same pieces for the layup: dry, with their frayed sides; a tour wets each and lays the next ply over it)
    for j, ((after, *_), (_, laid_)) in enumerate(zip(patches.PIECES, patches.pieces(S, down))): pack.node('Laid patch %02d of %d' % (j + 1, count), 'laid patches', pack.geometry(laid_, extra=True), [dry], visible=False, position=-RELEASE * (after - 1) * WALL / PLIES * UNITS); pack.nodes[-1].update(after=after, order=j + 1)
    ways, made = moves.offcut_ways(), offcuts()
    for i, name in enumerate(moves.OFFCUTS): m = made[name]; pack.node('Offcut, ' + name, 'offcuts', pack.geometry(m, extra=True), [laid, edge, ragged, loose], visible=False); way(pack.nodes[-1], ways[name], order=i + 1)
    for k, (name, m) in enumerate(trim_lines().items()): m['uv'] = m['uv'] + [k, 0]; pack.node('Trim line, ' + name, 'trim line', pack.geometry(m), [use(slot('Trim line', [0.9, 0.93, 0.95], 0.6, dict(run=3), doubleSide=True, emissive=[0.75, 0.86, 1.0], emissiveIntensity=0.55))], visible=False)
    pack.node('Flat brush', 'brush', pack.geometry(brush()), [use(slot('Bristles', [0.4, 0.27, 0.135], 0.62, dict(bristles=True), doubleSide=True)), use(slot('Brush band', [0.4, 0.4, 0.39], 0.42, metalness_=1)), use(slot('Pale wood', [0.62, 0.42, 0.235], 0.55, dict(wood=True)))], visible=False)
    raw_poses, pieces = stored(pack, use)
    for s in slots:
        if 'metalness_' in s: s['metalness'] = s.pop('metalness_')
    more = {k: PUBLISHED[k] for k in ('bounds', 'camera')}; return pack, base(dict(sampleCount=2, duration=1, materials=slots, storedPoses=dict(unitsPerMillimetre=UNITS, pieces=pieces), _poses=raw_poses, **more)), b'\0\0\0\0'


def package(which, folder):
    """The shell's package keeps the name every published package has; the making's manifest is called making.<sha16>.json."""
    pack, manifest, motion = {'seat': seat, 'making': making}[which](); return pack.write(folder, manifest, motion, 'manifest' if which == 'seat' else which), len(pack.nodes)


if __name__ == '__main__':
    check = '--check' in sys.argv; there = os.path.join(STUDIO, FOLDER); out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else (os.path.join(HERE, 'out-check') if check else there); made = {}
    if out != there: shutil.rmtree(out, ignore_errors=True)
    for which in ('seat', 'making'): files, parts = package(which, out); made.update(files); print(which, {k.split('.')[0]: len(v) for k, v in files.items()}, parts, 'parts')
    if check: shutil.rmtree(out, ignore_errors=True)
    if check or out == there:
        # (the folder also keeps the making published on 2026-12-24, its cloth still falling: open pages may ask for it)
        old = {f: open(os.path.join(there, f), 'rb').read() for f in made if os.path.exists(os.path.join(there, f))}; same = old == made; print('%s: %d files, %d bytes' % ('the same as in the tree' if same else 'DIFFERENT from the tree', len(made), sum(map(len, made.values())))); sys.exit(not same)

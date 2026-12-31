"""python hall_layout.py <layout.json> <layout.png>: the game center as data. Metres; x across, y into the hall, z up; the entrance is at y = 0.
turn: degrees counterclockwise seen from above; at turn 0 a machine's front looks to -y (towards the entrance). Read by the Blender scene and by the walking code."""
import math, json, sys
VERSION, NOTE = 6, '2026-12-31: seventeen games. The glass cases of AURA, the FTC robot and the Mk.7 seat are gone, their projects have machines: HEAVY DUTY where the case of AURA stood, HOT SEAT on the right wall between BEAT THE CURE and GROWTH SPURT, LAST CONE STANDING on the back wall beside the cue rack; nothing else moved. 2026-12-30: the stands of CFD and SMELLY are gone. Version 6 against 5: fourteen games. New: FULL THROTTLE (the real car on a motion platform, on the axis of the entrance), STRAIGHT UP, KEEP YOUR COOL with the jA/Cket turntable beside it. CONE RUSH and HOT LAP stand side by side as open cockpits. The room is 1.6 m longer; everything from the pool on has moved back by 1.6 m. Version 6 is frozen'
ROOM = dict(x=(-8.5, 8.5), y=(0., 22.1), height=4.5); EYE, FOV = 1.65, 68

# id, project key, form, at, turn, width (local x), depth from local y0 (front) to y1 (back), height, sign, play, zone. A front that is negative reaches towards the player.
def I(id, key, form, at, turn, w, y0, y1, h, sign, zone, play=True, stand=None, look=None, scale=1., **k):
    stand = stand or (0, y0 - .55); look = look or (0, 0, 1.2); return dict(id=id, key=key, form=form, at=at, turn=turn, w=w, y0=y0, y1=y1, h=h, sign=sign, zone=zone, play=play, stand=stand, look=look, scale=scale, **k)


# hands: where the control is; screen: middle, width, height, both in the machine's own frame. eye: the player's eye if it is not that of somebody standing at `stand`
ITEMS = [
    I('cone-rush', 'steering', 'racer', (-3.68, 7.44), 4, 1.70, -2.30, .46, 2.16, ['CONE RUSH'], 'racing', stand=(0, -1.90), look=(0, .0, 1.08), scale=1.0, sub='AUTOCROSS', shape='peak', seated=1.00, board=(-1.20, -1.65), hands=(0, -1.28, .81), screen=((0, -.06, 1.10), 1.50, .80)),
    I('hot-lap', 'brakeSim', 'racer', (-1.94, 7.56), 4, 1.70, -2.30, .46, 2.16, ['HOT LAP'], 'racing', stand=(0, -1.90), look=(0, .0, 1.08), scale=1.0, shape='disc', seated=1.00, board=(1.20, -1.65), hands=(0, -1.20, .80), feet=(0, -.60, .45), screen=((0, -.06, 1.10), 1.50, .80)),
    I('full-throttle', 'drive', 'drive', (.10, 10.95), 0, 1.90, -2.06, .98, 1.62, ['FULL THROTTLE'], 'showpiece', stand=(0, -.86), look=(0, 1.72, 1.10), scale=1.0, shape='slant', seated=.98, board=(-1.40, -.70), hands=(0, -.31, .78), screen=((0, 1.72, 1.36), 3.65, 1.36)),
    I('full-throttle-screen', None, 'part', (.10, 12.60), 0, 3.60, -.65, .34, 2.80, [], 'showpiece', None, of='full-throttle'),
    I('keep-your-cool', 'ride', 'ride', (3.55, 7.20), -6, 1.52, -1.16, 1.66, 2.62, ['KEEP YOUR COOL'], 'center', stand=(0, -.22), look=(0, 1.36, 1.50), scale=1.0, sub='jA/Cket', shape='pill', seated=1.60, board=(1.15, -.30), hands=(-.33, .28, 1.12), screen=((0, 1.36, 1.50), 1.40, .90)),
    I('fret-not', 'telecaster', 'guitar', (-7.55, 6.55), 78, 1.56, -.74, .58, 2.86, ['FRET NOT'], 'music', scale=1.28, shape='slant', stand=(.20, -.50), look=(-.20, .32, 1.52), onto=1.99, board=(.10, -1.24), hands=(.37, -.02, 1.20), screen=((-.355, .32, 1.52), .66, 1.18)),
    I('string-theory', 'education', 'guitar', (-7.55, 9.05), 90, 1.56, -.74, .58, 2.92, ['STRING', 'THEORY'], 'music', scale=1.28, shape='pill', stand=(.20, -.50), look=(-.20, .32, 1.52), onto=1.99, board=(.10, -1.24), hands=(.37, -.02, 1.20), screen=((-.355, .32, 1.52), .66, 1.18)),
    I('straight-up', 'javelin', 'jet', (-7.86, 12.55), 90, 1.72, -.86, .62, 4.05, ['STRAIGHT', 'UP'], 'music', stand=(0, -1.22), look=(0, .16, 1.62), scale=2.1, shape='slant', hands=(0, -.60, 1.06), screen=((0, .16, 1.70), 1.16, 1.02)),
    I('tig-master', 'weld', 'booth', (7.62, 6.45), -78, 1.72, -.62, .58, 3.0, ['TIG', 'MASTER'], 'workshop', shape='coin', stand=(0, -1.02), hands=(0, -.25, 1.00), screen=((.43, .24, 1.45), .62, .40)),
    I('beat-the-cure', 'carbonSeat', 'layup', (7.52, 9.15), -90, 1.86, -.66, .74, 2.5, ['BEAT THE CURE'], 'workshop', look=(0, 0, .85), scale=1.12, shape='chevron', stand=(0, -1.02), hands=(.10, -.30, .90)),
    I('pool-sniper', 'pool', 'pool', (-4.0, 16.95), 0, 2.31, -.68, .68, 2.32, ['POOL SNIPER'], 'pool', look=(.2, 0, .8), stand=(-1.62, 0), hands=(-1.02, 0, .88), fields=['8-BALL', '9-BALL'], shape='box'),
    I('hold-the-line', 'lineFollower', 'race', (3.40, 16.35), -38, 2.62, -1.22, .90, 2.98, ['HOLD THE LINE'], 'robots', look=(0, .3, 1.30), scale=1.0, shape='flag', field=(2.5, 1.5), top=.86, stand=(.25, -1.66), hands=(.10, -1.02, .98), screen=((0, .75, 1.97), 1.92, .86)),
    I('growth-spurt', 'vineRobot', 'duct', (8.02, 16.75), -90, 3.50, -.56, .44, 2.72, ['GROWTH SPURT'], 'robots', stand=(-1.20, -1.02), hands=(-1.38, -.44, .91), screen=((-.50, .32, 1.87), 2.30, .66), look=(-.45, 0, 1.40), scale=1.25, shape='pill'),
    I('stretch-goal', 'materialTest', 'striker', (7.15, 21.40), 0, 1.90, -.78, .62, 3.95, ['STRETCH', 'GOAL'], 'robots', look=(0, 0, 1.4), scale=1.55, shape='arch', stand=(-.55, -1.16), hands=(-.74, -.64, .93)),
    I('point-cloud-nine', 'scanner', 'scan', (0, 21.20), 0, 3.0, -.95, .70, 3.6, ['POINT', 'CLOUD NINE'], 'robots', look=(0, .4, 1.6), scale=1.6, shape='cloud', stand=(.25, -1.42), hands=(.38, -.75, 1.00), screen=((0, .58, 1.78), 2.70, 1.70)),
    I('jacket', 'jacket', 'turntable', (1.72, 6.85), 0, 1.16, -.58, .58, 1.72, ['jA/Cket'], 'center', False, radius=.58, look=(0, 0, 1.25), scale=1.2, shape='pill'),
    I('hot-seat', 'seat', 'works', (7.75, 12.55), -90, 2.20, -.86, .74, 2.94, ['HOT SEAT'], 'workshop', look=(0, .56, 1.42), scale=1.22, shape='notch', stand=(0, -1.50), hands=(0, -.66, .95), screen=((0, .56, 1.86), 1.50, .84)),
    I('last-cone-standing', 'ftc', 'works', (-4.45, 21.30), 0, 2.30, -.92, .74, 3.02, ['LAST CONE', 'STANDING'], 'pool', look=(0, .56, 1.42), scale=1.00, shape='peg', stand=(0, -1.52), hands=(0, -.72, .95), screen=((0, .56, 1.90), 1.50, .84)),
    I('heavy-duty', 'aura', 'works', (6.85, 3.15), -48, 2.20, -.88, .74, 2.94, ['HEAVY DUTY'], 'entrance', look=(0, .56, 1.42), scale=1.00, shape='haul', stand=(0, -1.50), hands=(.50, -.68, .95), screen=((0, .56, 1.84), 1.50, .84)),
    I('resume', 'resume', 'counter', (-6.45, 2.36), 52, 2.60, -.42, .42, 2.6, ['RESUME'], 'entrance', False, look=(0, 0, 1.1)),
    I('javelin-air', 'javelin', 'air', (0, 10.6), 0, 2.2, -.55, .55, 3.95, [], 'showpiece', None, scale=4.0),
    I('stage', None, 'platform', (-7.55, 7.8), 90, 5.0, -.92, .92, .10, [], 'music', None),
    I('bench-left', None, 'bench', (-8.18, 16.95), 90, 3.6, -.30, .30, .80, [], 'pool', None), I('cue-rack', None, 'rack', (-7.2, 21.92), 0, 1.2, -.12, .16, 2.1, [], 'pool', None)]
ZONES = [dict(id='entrance', name='Entrance and resume', box=(-8.5, 0, 8.5, 4.2)), dict(id='racing', name='Racing pair', box=(-4.6, 4.2, .6, 9.4)), dict(id='center', name='jA/Cket', box=(.6, 4.2, 4.6, 9.4)), dict(id='showpiece', name='FULL THROTTLE', box=(-4.6, 9.4, 4.6, 14.3)), dict(id='music', name='Music and flight', box=(-8.5, 4.2, -4.6, 14.3)), dict(id='workshop', name='Workshop corner', box=(4.6, 4.2, 8.5, 14.3)),
         dict(id='pool', name='Pool lounge', box=(-8.5, 14.3, -2.0, 22.1)), dict(id='robots', name='Robots and test', box=(-2.0, 14.3, 8.5, 22.1))]
LOOP = [(0, 1.4), (-3.5, 3.45), (-5.16, 4.34), (-5.65, 5.38), (-5.62, 9.8), (-5.2, 12.2), (-3.9, 14.0), (-1.6, 14.9), (-.65, 16.4), (0, 18.8), (5.3, 19.3), (6.22, 17.2), (6.18, 15.6), (5.6, 13.0), (5.66, 9.9), (5.65, 6.27), (4.61, 3.96), (0, 1.4)]
ENTRANCE = dict(door=dict(x0=-1.6, x1=1.6, y=0., height=2.6), spot=(0., .8), direction=(-.02, 1.), turn=1.1)
SIGN = dict(at=(0, 7.35, 3.62), size=(5.6, .78), turn=0, lines=['PROJECT ARCADE'])
PHONE = dict(sign=dict(at=(.45, 6.6, 3.50), size=(3.0, 1.20), turn=-4, lines=['PROJECT', 'ARCADE']))
VIEWS = {'wide': ((0, .8), (-.16, 9, 2.0)), 'phone': ((.20, 1.1), (.80, 9, 1.90)), 'racing': ((.50, 3.65), (-1.62, 9.2, 1.35)), 'cone': ((-5.75, 5.05), (-3.60, 6.60, 1.03)), 'hot': ((.42, 4.85), (-1.82, 6.75, .92)), 'send': ((-3.05, 9.32), (.46, 11.35, 1.32)), 'lever': ((3.15, 6.55), (3.35, 7.45, 1.0)), 'ride': ((.55, 3.25), (2.75, 7.3, 1.20)), 'jet': ((-3.15, 10.15), (-7.70, 12.50, 2.08)), 'music': ((-4.75, 4.5), (-7.75, 9.6, 1.50)), 'back': ((-2.3, 17.0), (-.60, 8.5, 1.80)),
         'robots': ((-.4, 14.1), (4.6, 17.2, 1.22)), 'pool': ((-1.35, 13.8), (-5.6, 18.0, 1.15)), 'lay': ((5.95, 8.35), (7.5, 9.2, .90)), 'vine': ((6.1, 15.2), (7.9, 16.9, 1.15)), 'hold': ((1.90, 14.25), (3.45, 16.45, 1.20)), 'stretch': ((5.2, 18.2), (6.9, 21.3, 1.95)), 'cloud': ((.95, 17.3), (-.1, 21.2, 1.80))}


# the track of HOLD THE LINE: centre line in metres on its table, a closed curve; the road is 0.27 m wide
TRACK = [(-.70, -.52), (0, -.53), (.68, -.52), (1.00, -.30), (1.02, .16), (.80, .50), (.46, .46), (.30, .14), (.08, -.10), (-.14, .08), (-.24, .40), (-.52, .54), (-.86, .48), (-1.01, .24), (-.76, .03), (-.78, -.12), (-1.02, -.28)]
ROAD = .27


def track_points(n=24):
    m, out = len(TRACK), []
    for i in range(m):
        a, b, c, d = [TRACK[(i + k) % m] for k in (-1, 0, 1, 2)]
        for j in range(n): t = j / n; out.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    return out


def world(i, u, v): t = math.radians(i['turn']); return (round(i['at'][0] + u * math.cos(t) - v * math.sin(t), 3), round(i['at'][1] + u * math.sin(t) + v * math.cos(t), 3))
def corners(i, m=0): a = i['w'] / 2 + m; return [world(i, u, v) for u, v in ((-a, i['y0'] - m), (a, i['y0'] - m), (a, i['y1'] + m), (-a, i['y1'] + m))]


def cameras():
    """the camera of every picture: position, target, the angle across and down (three.js wants the one down), for the size it was made in"""
    out = {}
    for k, (eye, to) in VIEWS.items():
        if k == 'lever': continue
        w, h = (1170, 2532) if k == 'phone' else (2400, 1500); down = 76. if k == 'phone' else 2 * math.degrees(math.atan(math.tan(math.radians(FOV / 2)) * h / w)); across = 2 * math.degrees(math.atan(math.tan(math.radians(down / 2)) * w / h))
        out[k] = dict(position=[*eye, EYE], target=list(to), across=round(across, 2), down=round(down, 2), picture='v2-B-%s.jpg' % k, size=[w, h])
    out['plan'] = dict(orthographic=True, position=[0, ROOM['y'][1] / 2, 40], target=[0, ROOM['y'][1] / 2, 0], metresDown=ROOM['y'][1] + 1.2, picture='v2-B-plan.jpg'); return out


def data():
    out = []
    for i in ITEMS:
        cx, cy = world(i, 0, (i['y0'] + i['y1']) / 2); d = dict(id=i['id'], project=i['key'], kind={True: 'game', False: 'display', None: 'furniture'}[i['play']], form=i['form'], sign=' '.join(i['sign']), zone=i['zone'], position=list(i['at']), turn=i['turn'], footprint=corners(i), box=dict(center=[cx, cy], width=i['w'], depth=round(i['y1'] - i['y0'], 3), turn=i['turn']), height=i['h'], solid=i['form'] not in ('platform', 'air'))
        if i.get('of'): d['of'] = i['of']
        if i['play']: d['game'] = {'ride': 'jacket'}.get(i['key'], i['key']); d.update({'weld': dict(prop='weldingCart'), 'drive': dict(prop='raceCar')}.get(i['key'], {}))      # the key in the games' own list (shell.js)
        if i['form'] == 'counter': d['kind'] = 'resume'
        if 'radius' in i: d['radius'] = i['radius']      # round: the circle counts, the footprint is only its square
        if i['form'] == 'platform': d['step'] = i['h']
        if i['form'] == 'air': d['kind'] = 'display'; d['clearBelow'] = 2.9
        if i['play'] is not None:
            d['play' if i['play'] else 'look'] = dict(stand=list(world(i, *i['stand'])), look=[*world(i, *i['look'][:2]), i['look'][2]], eye=i.get('seated') or i.get('onto') or EYE)
            if i.get('seated') or i.get('onto'): d['play'].update({'seated' if i.get('seated') else 'stepUp': True}, board=list(world(i, *i['board'])))
            if i.get('hands'): d['play']['hands'] = [*world(i, *i['hands'][:2]), i['hands'][2]]
            if i.get('feet'): d['play']['feet'] = [*world(i, *i['feet'][:2]), i['feet'][2]]
            if i.get('screen'): (sx, sy, sz), sw, sh = i['screen']; d['play']['screen'] = dict(center=[*world(i, sx, sy), sz], width=sw, height=sh)
            if i['id'] == 'pool-sniper': d['play'].update(walkAround=True, fields=i['fields'])
            if i.get('field'): d['field'] = dict(size=list(i['field']), top=i['top'])
        out.append(d)
    (x0, x1), (y0, y1) = ROOM['x'], ROOM['y']
    return dict(name='Project Arcade, game center', version=VERSION, date='2026-12-28', note=NOTE, units='m', axes='x across, y into the hall, z up; turn in degrees counterclockwise from above, turn 0 = front looks to -y; for three.js use (x, z, -y)', room=dict(x=[x0, x1], y=[y0, y1], height=ROOM['height']),
                floor=dict(outline=[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], note='walkable = outline minus the footprints of all items with solid: true, each kept at a body radius of 0.30'), entrance=dict(door=ENTRANCE['door'], spot=list(ENTRANCE['spot']), direction=list(ENTRANCE['direction']), eye=EYE, fovAcross=FOV), sign=dict(position=list(SIGN['at']), size=list(SIGN['size'])), phone=dict(sign=dict(position=list(PHONE['sign']['at']), size=list(PHONE['sign']['size']), turn=PHONE['sign']['turn'], lines=PHONE['sign']['lines']), first=dict(spot=list(VIEWS['phone'][0]), target=list(VIEWS['phone'][1]), eye=EYE, fovDown=76)),
                zones=[dict(id=z['id'], name=z['name'], box=list(z['box'])) for z in ZONES], loop=[list(q) for q in LOOP], cameras=cameras(), items=out)


def check(d, cell=.05, body=.30):
    """is every place reachable, is the loop 2.2 m wide, how long is the walk"""
    import numpy as np; import heapq
    (x0, x1), (y0, y1) = d['room']['x'], d['room']['y']; W, H = round((x1 - x0) / cell), round((y1 - y0) / cell); X, Y = np.meshgrid(x0 + (np.arange(W) + .5) * cell, y0 + (np.arange(H) + .5) * cell)

    def far(poly):      # distance of every cell to a polygon, 0 inside
        e, inside = np.full(X.shape, 1e9), np.ones(X.shape, bool)
        for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]): ux, uy = bx - ax, by - ay; t = np.clip(((X - ax) * ux + (Y - ay) * uy) / (ux * ux + uy * uy), 0, 1); e = np.minimum(e, np.hypot(X - ax - t * ux, Y - ay - t * uy)); inside &= (ux * (Y - ay) - uy * (X - ax)) >= 0
        return np.where(inside, 0, e)

    def regions(m):
        lab, n = np.zeros(m.shape, int), 0
        for s in zip(*np.nonzero(m)):
            if lab[s]: continue
            n += 1; lab[s] = n; q = [s]
            while q:
                r, c = q.pop()
                for r2, c2 in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= r2 < H and 0 <= c2 < W and m[r2, c2] and not lab[r2, c2]: lab[r2, c2] = n; q.append((r2, c2))
        return lab, n
    away = {i['id']: far([tuple(q) for q in i['footprint']]) for i in d['items'] if i['solid']}; dist = np.minimum.reduce([X - x0, x1 - X, Y - y0, y1 - Y, *away.values()]); at = lambda q: (min(H - 1, max(0, int((q[1] - y0) / cell))), min(W - 1, max(0, int((q[0] - x0) / cell)))); free = dist >= body; wide = dist >= 1.10 - cell
    lab, n = regions(wide); main = lab[at(d['entrance']['spot'])]; print('2.2 m wide floor: regions', n, 'sizes', [int((lab == k).sum() * cell * cell * 10) / 10 for k in range(1, n + 1)][:8], 'entrance region', main)
    loop = d['loop']; least = min((min(dist[at((p[0] + (q[0] - p[0]) * t / 60, p[1] + (q[1] - p[1]) * t / 60))] for t in range(61)), p, q) for p, q in zip(loop, loop[1:])); print('loop: narrowest half width %.2f between %s and %s; length %.1f m' % (least[0], least[1], least[2], sum(math.dist(p, q) for p, q in zip(loop, loop[1:]))))
    D = np.full((H, W), 1e9); s = at(d['entrance']['spot']); D[s] = 0; h = [(0, s)]; nb = [(a_, b_, math.hypot(a_, b_) * cell) for a_ in (-1, 0, 1) for b_ in (-1, 0, 1) if a_ or b_]
    while h:
        k, (r, c) = heapq.heappop(h)
        if k > D[r, c]: continue
        for a_, b_, l in nb:
            r2, c2 = r + a_, c + b_
            if 0 <= r2 < H and 0 <= c2 < W and free[r2, c2] and k + l < D[r2, c2]: D[r2, c2] = k + l; heapq.heappush(h, (k + l, (r2, c2)))
    bad = []
    for i in d['items']:
        p = i.get('play') or i.get('look')
        if not p: continue
        q = p.get('board') or p['stand']; v = D[at(q)]; near = float(np.min(np.hypot(X - q[0], Y - q[1])[lab == main])); i['walk'] = None if v > 1e8 else round(float(v), 1); print('%-17s stand %-16s free %.2f  walk %5.1f m  %4.1f s at 2 m/s  to the wide floor %.2f' % (i['id'], tuple(q), dist[at(q)], v, v / 2, near)); bad += [i['id']] * int(v > 1e8)
    for m, a_ in enumerate(d['items']):
        for b_ in d['items'][m + 1:]:
            if not (a_['solid'] and b_['solid']): continue
            A, B = away[a_['id']] == 0, away[b_['id']] == 0
            if (A & B).sum() > 6: print('OVERLAP', a_['id'], b_['id'], round(float((A & B).sum()) * cell * cell, 3), 'm2')
        for x, y in a_['footprint']:
            if not (x0 - .001 <= x <= x1 + .001 and y0 - .001 <= y <= y1 + .001): print('THROUGH THE WALL', a_['id'], x, y)
    print('unreachable:', bad or 'none'); return wide, lab == main


def draw(d, out, wide=None, s=62):
    from PIL import Image, ImageDraw, ImageFont; (x0, x1), (y0, y1) = d['room']['x'], d['room']['y']; m = 1.0; W, H = int((x1 - x0 + 2 * m) * s), int((y1 - y0 + 2 * m) * s); im = Image.new('RGB', (W, H), (255, 255, 255)); g = ImageDraw.Draw(im); P = lambda q: ((q[0] - x0 + m) * s, H - (q[1] - y0 + m) * s)
    f = lambda k: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', k); tint = dict(entrance=(232, 240, 250), showpiece=(252, 226, 222), racing=(255, 232, 214), music=(222, 242, 250), workshop=(255, 246, 208), pool=(224, 244, 222), robots=(238, 240, 244), center=(226, 244, 250)); col = dict(game=(24, 60, 130), display=(224, 120, 20), furniture=(150, 154, 162), resume=(196, 24, 40))
    for z in d['zones']: a, b, c, e = z['box']; g.rectangle([*P((a, e)), *P((c, b))], fill=tint[z['id']]); g.text((P((a, e))[0] + 8, P((a, e))[1] + 5), z['name'], font=f(17), fill=(110, 116, 126))
    g.rectangle([*P((x0, y1)), *P((x1, y0))], outline=(20, 22, 28), width=6); q = d['entrance']['door']; g.line([P((q['x0'], 0)), P((q['x1'], 0))], fill=(0, 160, 220), width=14); g.line([P(q) for q in d['loop']], fill=(0, 170, 120), width=3)
    for i in sorted(d['items'], key=lambda i: i['solid']):
        c = col[i['kind']] if i['solid'] else (206, 226, 236) if i['form'] == 'platform' else (250, 214, 176); g.polygon([P(q) for q in i['footprint']], fill=c, outline=(255, 255, 255)); a, b = i['footprint'][:2]; g.line([P(a), P(b)], fill=(255, 210, 40), width=5) if i.get('play') or i.get('look') else None
        p = i.get('play') or i.get('look')
        if p: u, v = P(p['stand']); g.ellipse([u - 7, v - 7, u + 7, v + 7], fill=(0, 150, 90)); r = math.atan2(p['look'][1] - p['stand'][1], p['look'][0] - p['stand'][0]); g.line([(u, v), (u + 22 * math.cos(r), v - 22 * math.sin(r))], fill=(0, 150, 90), width=4)
    for i in d['items']:
        if not i['sign']: continue
        u, v = P(i['box']['center']); t = i['sign']; k = f(17); w = g.textlength(t, font=k); u = min(W - w / 2 - 6, max(w / 2 + 6, u)); g.rectangle([u - w / 2 - 5, v - 13, u + w / 2 + 5, v + 12], fill=(255, 255, 255)); g.text((u, v), t, font=k, fill=(16, 20, 30), anchor='mm')
    u, v = P(d['entrance']['spot']); g.ellipse([u - 11, v - 11, u + 11, v + 11], fill=(0, 160, 220)); g.line([(u, v), (u, v - 40)], fill=(0, 160, 220), width=6); g.text((W / 2, 24), 'Project Arcade, game center, layout version %d: %.0f x %.1f m' % (d['version'], x1 - x0, y1 - y0), font=f(22), fill=(16, 20, 30), anchor='mm')
    a = P((x0, y0)); g.line([(a[0], a[1] + 26), (a[0] + 5 * s, a[1] + 26)], fill=(16, 20, 30), width=5); g.text((a[0] + 5 * s + 8, a[1] + 14), '5 m', font=f(17), fill=(16, 20, 30)); g.text((W - 12, a[1] + 14), 'yellow edge = front, green = where one stands and looks, green line = loop', font=f(15), fill=(60, 66, 76), anchor='ra'); im.save(out)


if __name__ == '__main__': d = data(); check(d); json.dump(d, open(sys.argv[1], 'w'), indent=1); draw(d, sys.argv[2])

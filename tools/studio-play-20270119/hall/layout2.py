"""Project Arcade, second hall: one layout, three looks (A eighties, B game center, C seventies). Metres; x across, y into the hall; a machine's
front looks to -y before it is turned (degrees, + = counterclockwise from above)."""
# the winding line of DRAW THE LINE, a closed curve through these points (0..1 across, 0..1 along the table), shared by the print and by the car's place on it
LINE = [(.22, .90), (.20, .70), (.42, .60), (.70, .64), (.80, .50), (.62, .40), (.30, .44), (.18, .30), (.30, .12), (.56, .10), (.74, .20), (.86, .34), (.86, .74), (.74, .90), (.48, .93)]


def line_points(n=30):
    m, out = len(LINE), []
    for i in range(m):
        a, b, c, d = [LINE[(i + k) % m] for k in (-1, 0, 1, 2)]
        for j in range(n): t = j / n; out.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    return out


# sign: the lines of the name; shape: outline of the sign; form: type of machine
def S(key, form, at, turn=0, sign=(), shape='box', **k): return dict(key=key, form=form, at=at, turn=turn, sign=sign, shape=shape, **k)


STATIONS = [
    S('steering', 'racer', (-3.70, 1.9), 32, ('CONE RUSH',), 'peak', sub='AUTOCROSS', scale=1.42), S('brakeSim', 'racer', (3.70, 1.9), -32, ('HOT LAP',), 'disc', scale=2.9),
    S('lineFollower', 'track', (-3.05, 4.75), 20, ('DRAW THE LINE',), 'flag', scale=1.75), S('carbonSeat', 'layup', (3.05, 4.75), -20, ('BEAT THE CURE',), 'chevron', scale=1.12),
    S('telecaster', 'guitar', (-3.45, 7.35), 24, ('FRET NOT',), 'slant', scale=1.28), S('weld', 'booth', (3.45, 7.35), -24, ('TIG', 'MASTER'), 'coin', w=1.60),
    S('education', 'guitar', (-2.45, 9.55), 16, ('STRING', 'THEORY'), 'pill', scale=1.28), S('scanner', 'scan', (2.55, 9.75), -16, ('POINT CLOUD', 'NINE'), 'cloud', scale=1.5),
    S('vineRobot', 'vine', (0, 8.35), 0, ('GROWTH SPURT',), 'pill', scale=1.15), S('materialTest', 'tall', (1.18, 11.3), -5, ('STRETCH', 'GOAL'), 'arch', w=1.0, scale=1.),
    S('pool', 'pool', (0, 4.65), 0, ('POOL SNIPER',), 'box', scale=1.),
    S('aura', 'case', (-3.22, -1.45), 36, ('AURA',), scale=1.95), S('javelin', 'case', (3.22, -1.45), -36, ('JAVELIN',), scale=1.42),
    S('ftc', 'case', (-2.02, 11.55), 6, ('FTC',), scale=.92), S('ansysCfd', 'case', (-.98, 11.62), 0, ('CFD',), scale=.45), S('formlabs', 'case', (.06, 11.62), 0, ('SMELLY',), scale=1.6)]
ROOM = dict(x=(-5.4, 5.4), y=(-8.4, 12.5), height=4.1, sign=(0, -.55, 3.24), resume=(1.22, -1.75))
CAMERAS = dict(wide=dict(at=(0, -7.5, 1.80), look=(0, 4, 1.62), fov=40), phone=dict(at=(1.75, -6.9, 1.72), look=(-1.45, 4, 2.02), fov=62),
               over=dict(at=(-5.5, -15.0, 15.0), look=(.2, 2.4, .2), fov=42), left=dict(at=(-.6, -2.6, 1.7), look=(-3.2, 3.6, 1.15), fov=48), right=dict(at=(.6, -2.6, 1.7), look=(3.2, 3.6, 1.15), fov=48),
               back=dict(at=(0, 1.2, 1.7), look=(0, 9, 1.35), fov=50))

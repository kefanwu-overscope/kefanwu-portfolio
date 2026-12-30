"""Project Arcade, the hall. Where everything stands, in metres: one source for the Blender scene and for the floor plan.
x across, y into the hall, a machine's front looks to -y before it is turned (degrees, + = counterclockwise seen from above).
scale = display scale against the real part. play = one of the eleven games. form = which arcade type of the machine family."""

SIGN = dict(steering='SLALOM', brakeSim='BRAKE', pool='POOL', weld='WELD', carbonSeat='LAYUP', telecaster='GUITAR', education='KIT', scanner='SCAN',
            lineFollower='LINE', vineRobot='VINE', materialTest='STRETCH', javelin='JAVELIN', aura='AURA', seat='MK.7 SEAT', ftc='FTC', ansysCfd='CFD', formlabs='SMELLY')

# real size of each exhibit in mm (width, depth, height as the model stands), from the packages' own unitsPerMm; formlabs and ansysCfd carry none: ours
REAL = dict(steering=(457, 458, 428), vineRobot=(405, 298, 424), brakeSim=(68, 206, 190), scanner=(514, 237, 352), javelin=(544, 251, 292),
            aura=(313, 318, 200), carbonSeat=(551, 606, 607), seat=(754, 557, 525), materialTest=(382, 494, 1358), pool=(506, 195, 119),
            lineFollower=(168, 234, 50), telecaster=(1000, 327, 74), education=(869, 173, 73), ftc=(872, 467, 540), formlabs=(400, 249, 258), ansysCfd=(1782, 601, 545))


def S(key, at, turn=0, w=1.3, d=1.12, scale=1., play=True, form='upright', **k):
    return dict(key=key, at=at, turn=turn, w=w, d=d, scale=scale, play=play, form=form, **k)


CASE = {'aura': 1.7, 'javelin': 1.7, 'ftc': 1.08, 'ansysCfd': .52, 'formlabs': 1.9}
CALM = [S(k, at, t, w=1.05, d=.80, scale=CASE[k], play=False, form='case') for k, at, t in
        (('aura', (-4.16, 3.86), 34), ('javelin', (4.16, 3.86), -34), ('ftc', (-3.98, 6.62), 34), ('ansysCfd', (3.98, 6.62), -34), ('formlabs', (-3.10, 9.75), 26))]

ROW = dict(
    title='Funnel row', x=(-5.0, 5.0), y=(-7.0, 18.0), height=3.6, screen=(.30, 17.93, 1.92, 6.6, 1.90), sign=(0, 1.0, 2.90), sign2=(-1.10, .70, 2.93, 27),
    stations=[
        S('steering', (-3.66, 2.0), 30, w=1.55, scale=1.3, form='race'), S('telecaster', (-2.90, 4.7), 30, w=1.72, d=1.25, scale=1.28, form='stage', also='education'), S('carbonSeat', (-2.12, 7.5), 28, scale=1.05),
        S('vineRobot', (-1.10, 10.2), 8, w=1.05, d=1.0, scale=1.5, form='glass', lane=5.2),
        S('brakeSim', (3.66, 2.0), -30, w=1.55, scale=2.7, form='race'), S('weld', (2.90, 4.7), -30, w=1.60, form='booth'), S('lineFollower', (2.21, 7.5), -28, scale=2.6),
        S('materialTest', (1.37, 10.3), -12, w=1.0, form='tall'),
        S('pool', (.30, 13.0), 0, w=2.31, d=1.35, form='table'), S('scanner', (.30, 15.5), 0, w=1.34, d=1.34, scale=1.6, form='island'),
        S('seat', (-2.85, .597), 30, w=.70, d=1.0, scale=1., play=False, form='seat'), *CALM],
    case_stops=((-2.1, 2.5), (2.1, 2.5), (-1.9, 5.5), (2.1, 5.5), (-2.1, 8.5)), resume=(1.00, -.42), line=(.12, -7.0, 8.9),
    cameras=dict(wide=dict(at=(-.18, -5.6, 1.66), look=(.05, 6, 1.92), fov=42), phone=dict(at=(2.20, -5.80, 1.66), look=(-3.81, 6, 1.80), fov=70),
                 machine=dict(at=(-.62, -2.15, 1.72), look=(-2.86, 1.45, 1.06), fov=46), pool=dict(at=(-1.46, 11.22, 1.45), look=(.42, 13.35, 1.07), fov=52),
                 case=dict(at=(1.88, 2.16, 1.60), look=(4.02, 3.92, 1.18), fov=50),
                 booth=dict(at=(1.22, 2.30, 1.62), look=(2.96, 4.80, 1.42), fov=46),
                 deck=dict(at=(-1.72, -.35, 1.72), look=(-3.20, 1.52, 1.17), fov=34),
                 over=dict(at=(-3.6, -14.5, 17.0), look=(.35, 4.0, .2), fov=39)))

SHOE = dict(ROW, title='Horseshoe', x=(-7.6, 7.6), y=(-6.0, 11.0), screen=(0, 10.93, 1.92, 6.6, 1.90), sign=(0, 1.0, 2.90),
    stations=[
        S('steering', (-6.0, 1.6), 78, w=1.55, scale=1.3, form='race'), S('telecaster', (-5.75, 4.3), 62, w=1.72, d=1.25, scale=1.28, form='stage', also='education'), S('carbonSeat', (-4.45, 6.7), 40, scale=1.05),
        S('vineRobot', (-2.35, 8.0), 14, w=1.05, d=1.0, scale=1.5, form='glass', lane=6.2),
        S('brakeSim', (6.0, 1.6), -78, w=1.55, scale=2.7, form='race'), S('weld', (5.75, 4.3), -62, w=1.60, form='booth'), S('lineFollower', (4.45, 6.7), -40, scale=2.6),
        S('materialTest', (2.35, 8.0), -14, w=1.0, form='tall'),
        S('pool', (.0, 4.4), 0, w=2.31, d=1.35, form='table'), S('scanner', (.0, 7.6), 0, w=1.34, d=1.34, scale=1.6, form='island'),
        S('seat', (-4.415, 1.263), 78, w=.70, d=1.0, scale=1., play=False, form='seat'), *[dict(c, at=a, turn=t) for c, a, t in zip(CALM, ((-6.9, 3.0), (6.9, 3.0), (-6.2, 6.6), (6.2, 6.6), (-4.0, 9.3)), (74, -74, 52, -52, 30))]],
    resume=(1.25, -2.0), line=(.35, -6.0, 3.0),
    cameras=dict(wide=dict(at=(-.3, -5.4, 1.66), look=(.05, 6, 1.94), fov=42), phone=dict(at=(0.0, -5.7, 1.66), look=(.03, 6, 1.95), fov=70), over=dict(at=(-9.5, -10.5, 14.5), look=(.1, 2.4, .2), fov=42)))

# the machine family side by side, for the build plan's picture only
FAMILY = dict(title='Machine family', bare=True, x=(-9.6, 9.6), y=(-19.0, 1.9), height=3.6, sign=(0, 0, 3), stations=[
    S('brakeSim', (-7.3, 0), 0, w=1.55, scale=2.7, form='race'), S('weld', (-5.0, 0), 0, w=1.60, form='booth'), S('telecaster', (-2.95, 0), 0, w=1.72, d=1.25, scale=1.28, form='stage', also='education'), S('materialTest', (-1.05, 0), 0, w=1.0, form='tall'),
    S('vineRobot', (.95, 0), 0, w=1.05, d=1.0, scale=1.5, form='glass', lane=1.6), S('scanner', (2.75, 0), 0, w=1.34, d=1.34, scale=1.6, form='island'), S('pool', (5.05, 0), 0, w=2.31, d=1.35, form='table'), S('aura', (7.45, .1), 0, w=1.15, d=.80, scale=1.7, play=False, form='case')],
    line=(0, 0, 0), cameras=dict(family=dict(at=(0, -18.2, 1.70), look=(-.18, 0, 1.18), fov=15.5)))

HALLS = dict(row=ROW, shoe=SHOE, family=FAMILY)

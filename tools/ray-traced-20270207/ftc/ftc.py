"""The FTC robot's card. blender -b -P ftc/ftc.py -- <cover|card> --out <folder> ... (jacket/common.py has the switches). Colours are the site's; the metal's behaviour follows the photographs on the project's page."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'jacket'))
import common
ABOUT = {'mm': 0.00312, 'exposure': 1.12, 'finishes': {
    'FTC alloy': {'kind': 'sheet', 'rough': 0.30, 'marks': 0.2, 'lean': 0.3, 'edge': 0.6, 'colour': (.47, .465, .455)}, 'FTC edge': {'kind': 'blasted', 'rough': .45, 'grit': 0, 'colour': (.20, .20, .205)},
    'FTC steel': {'kind': 'sheet', 'rough': 0.28, 'marks': 0.2, 'lean': 0.2, 'edge': 0.5, 'light': .85}, 'FTC slide': {'kind': 'sheet', 'rough': 0.27, 'marks': 0.3, 'lean': 0.45, 'edge': 0.5, 'colour': (.45, .445, .435)},
    'FTC groove': {'kind': 'blasted', 'rough': .5, 'grit': 0}, 'FTC cut': {'kind': 'blasted', 'rough': .5, 'grit': 0}, 'FTC can': {'kind': 'turned', 'rough': .34, 'marks': .3}, 'FTC gear': {'kind': 'turned', 'rough': .28, 'marks': .4}, 'FTC brass': {'kind': 'turned', 'rough': .32, 'marks': .3, 'metal': .9},
    'FTC black': {'kind': 'plastic', 'rough': .36, 'edge': .8, 'specular': .35}, 'FTC dark': {'kind': 'anodised', 'rough': .36, 'grit': 0}, 'FTC tape': {'kind': 'plastic', 'rough': .34, 'specular': .2}, 'FTC rubber': {'kind': 'rubber', 'grit': 0}, 'FTC roller': {'kind': 'rubber', 'grit': 0, 'rough': .58}, 'FTC carrier': {'kind': 'plastic', 'rough': .42, 'edge': .6, 'specular': .3, 'light': 1.25},
    'FTC red': {'kind': 'powder', 'rough': .42, 'peel': .2, 'edge': .8, 'specular': .09, 'colour': (.40, .002, .004)}, 'FTC cover': {'kind': 'powder', 'rough': .42, 'peel': .2, 'edge': .8, 'light': 1.12}, 'FTC tag': {'kind': 'plastic', 'specular': .08}, 'FTC white': {'kind': 'plastic', 'rough': .48, 'edge': .6}, 'FTC wire': {'kind': 'rubber', 'grit': 0}, 'FTC servo': {'kind': 'plastic', 'rough': .4},
    'FTC label': {'kind': 'plastic'}, 'FTC fork': {'kind': 'plastic'}, 'FTC orange': {'kind': 'plastic'}, 'FTC green': {'kind': 'plastic'}, 'FTC lead': {'kind': 'plastic'}},
  'studio': {'lights': {'over': dict(power=3.9), 'left': dict(power=5, wide=1.4), 'right': dict(power=4.5, wide=.9), 'front': dict(turn=-18, rise=28, far=3.2, wide=2.8, tall=2.0, power=2.6, soft=0.8)}, 'sky': dict(down=0.46, level=0.60, up=0.90, behind=0.45)}}
common.main('ftc', {'about': ABOUT})

# The three pictures that line-tiles.cjs took of HOLD THE LINE's courses -> the tiles of its start screen, under names that change with what is in them.
#   python -X utf8 tools/studio-play-20270119/line-tiles.py <folder>      the names it prints go into TILES of play/20270119/line-stage.js; delete the old files
import hashlib, io, os, sys
from PIL import Image
for mode in ('loop', 'ribbon', 'switchback'):
    box = io.BytesIO(); Image.open(os.path.join(sys.argv[1], mode + '.png')).convert('RGB').resize((480, 300), Image.LANCZOS).save(box, 'WEBP', quality=84, method=6); data = box.getvalue(); name = f'tile-{mode}.{hashlib.sha256(data).hexdigest()[:16]}'
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/play/20270119/line', name + '.webp'), 'wb').write(data); print(mode, name, len(data), 'bytes')

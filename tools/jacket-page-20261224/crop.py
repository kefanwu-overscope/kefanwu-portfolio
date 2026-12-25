# The gallery's first picture: the cover's own render, cut close round the module so that its parts can be told apart at the gallery's size.
#   python tools/jacket-page-20261224/crop.py
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
render = Image.open(root / 'assets/editorial/jacket-20261223/jacket-wide-1800.webp').convert('RGB')
render.crop((420, 200, 1380, 1000)).save(root / 'assets/jacket-20261224/module-close.webp', quality=92, method=6)

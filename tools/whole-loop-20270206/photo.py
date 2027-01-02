"""The photograph as the page needs it: python photo.py <photograph> -> pkg/photo.png (1600 x 1200 and 2212 x 1659), sRGB, no metadata.
The file is in Display P3: its colours are converted, nothing else is touched. Only crop and scale."""
import io, sys
from PIL import Image, ImageCms
im = Image.open(sys.argv[1]); p3 = ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile']))
im = ImageCms.profileToProfile(im.convert('RGB'), p3, ImageCms.createProfile('sRGB'), renderingIntent=ImageCms.Intent.RELATIVE_COLORIMETRIC)
clean = Image.frombytes('RGB', im.size, im.tobytes()); clean.save('pkg/photo-full.png'); clean.resize((1600, 1200), Image.LANCZOS).save('pkg/photo.png'); print(clean.size)

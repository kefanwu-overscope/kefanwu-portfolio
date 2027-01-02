"""From Cycles' light to the page's colours. `site` is the very curve the live model is drawn with (three.js ACESFilmicToneMapping, exposure 1.05,
studio-inspector.js), so a ray traced picture and the live model differ by their light alone. `standard`, `agx`, `agx-high` are Blender's own."""
import numpy as np, struct, zlib
IN = np.array([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]]); OUT = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]])
def aces(x, exposure=1.05):
    v = (x * (exposure / 0.6)) @ IN.T; v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); return np.clip(v @ OUT.T, 0, 1)
srgb = lambda x: np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.maximum(x, 0.0031308) ** (1 / 2.4) - 0.055)
def page(x, name='site', exposure=1.0):
    """x: premultiplied linear RGBA. Returns 8 bit RGBA, not premultiplied, as a PNG holds it."""
    a = np.clip(x[..., 3:], 0, 1); colour = x[..., :3] / np.maximum(a, 1e-4) * exposure
    if name == 'site': shown = srgb(aces(colour))
    elif name == 'standard': shown = srgb(np.clip(colour, 0, 1))
    else: shown = blender(colour, 'AgX', 'AgX - Medium High Contrast' if name == 'agx-high' else 'None')
    return (np.concatenate([np.clip(shown, 0, 1), a], axis=-1) * 255 + 0.5).astype(np.uint8)
def blender(colour, view, look):
    import bpy, os
    h, w = colour.shape[:2]; scene = bpy.context.scene; image = bpy.data.images.new('tone', w, h, float_buffer=True, alpha=False); image.colorspace_settings.name = 'Linear Rec.709'
    image.pixels.foreach_set(np.concatenate([colour, np.ones((h, w, 1))], -1)[::-1].astype(np.float32).ravel()); scene.view_settings.view_transform = view; scene.view_settings.look = look
    path = os.environ['TEMP'] + f'/tone-{os.getpid()}.png'; s = scene.render.image_settings; old = (s.file_format, s.color_mode, s.color_depth); s.file_format, s.color_mode, s.color_depth = 'PNG', 'RGB', '16'; image.save_render(path, scene=scene); s.file_format, s.color_mode, s.color_depth = old
    bpy.data.images.remove(image); back = bpy.data.images.load(path); back.colorspace_settings.name = 'Non-Color'; y = np.empty(w * h * 4, np.float32); back.pixels.foreach_get(y); bpy.data.images.remove(back); os.remove(path); return y.reshape(h, w, 4)[::-1, :, :3]
def write(path, rgba):
    h, w = rgba.shape[:2]; raw = np.hstack([np.zeros((h, 1), np.uint8), rgba.reshape(h, -1)]).tobytes(); part = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + part(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + part(b'sRGB', b'\0') + part(b'IDAT', zlib.compress(raw, 6)) + part(b'IEND', b''))

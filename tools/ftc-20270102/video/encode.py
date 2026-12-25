"""Rebuild approved media from an explicitly supplied owner source.

Usage: python encode.py --source SOURCE --ffmpeg FFMPEG --ffprobe FFPROBE
                         [--busy-file LOCKFILE]
Private source locations are arguments, never written into the output report.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import tempfile

parser = argparse.ArgumentParser()
for name in ('source', 'ffmpeg', 'ffprobe'):
    parser.add_argument('--' + name, required=True)
parser.add_argument('--busy-file')
args = parser.parse_args()
source = Path(args.source)
root = Path(__file__).resolve().parents[3]
out = root / 'assets' / 'ftc-practice-20270102'
out.mkdir(parents=True, exist_ok=True)
expected = json.loads(Path(__file__).with_name('provenance.json').read_text())['source']['sha256']
assert hashlib.sha256(source.read_bytes()).hexdigest() == expected, 'Unreviewed source'

def run(options):
    if args.busy_file and Path(args.busy_file).exists():
        raise SystemExit('Performance run is active; encoding deferred.')
    subprocess.run([args.ffmpeg, '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', *options], check=True)

base = ['-i', str(source), '-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1',
        '-vf', 'fps=30,scale=1280:-2', '-pix_fmt', 'yuv420p']
run(base + ['-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', '850k', '-bufsize', '1700k', '-threads', '2',
            '-movflags', '+faststart', str(out / 'practice.mp4')])
assert (out / 'practice.mp4').stat().st_size <= 3_000_000, 'H.264 exceeds the 3 MB budget'
# A VP9 alternative is retained only if it saves at least 15 percent.
with tempfile.TemporaryDirectory(prefix='ftc-encode-') as scratch:
    candidate = Path(scratch) / 'practice.webm'
    run(base + ['-c:v', 'libvpx-vp9', '-crf', '35', '-b:v', '0', '-deadline', 'good',
                '-cpu-used', '3', '-row-mt', '1', '-threads', '2', str(candidate)])
    vp9_bytes = candidate.stat().st_size
    retained = vp9_bytes <= (out / 'practice.mp4').stat().st_size * .85
    if retained:
        (out / 'practice.webm').write_bytes(candidate.read_bytes())
run(['-ss', '7.75', '-i', str(source), '-map', '0:v:0', '-frames:v', '1', '-an',
     '-map_metadata', '-1', '-c:v', 'libwebp', '-quality', '82', str(out / 'poster.webp')])

assets = {}
for file in sorted(out.iterdir()):
    if file.suffix not in ('.mp4', '.webm', '.webp'):
        continue
    data = file.read_bytes()
    probe = json.loads(subprocess.check_output([args.ffprobe, '-v', 'error', '-show_entries',
        'stream=codec_name,codec_type,width,height,r_frame_rate,avg_frame_rate,nb_frames,duration:format=duration',
        '-of', 'json', str(file)]))
    assert all(s['codec_type'] == 'video' for s in probe['streams']), 'Unexpected audio stream'
    assets[file.name] = {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), **probe}
    if file.suffix == '.mp4':
        offset, atoms = 0, []
        while offset + 8 <= len(data):
            size, kind = struct.unpack_from('>I4s', data, offset)
            atoms.append(kind.decode('ascii'))
            if size < 8:
                break
            offset += size
        assets[file.name]['faststart'] = atoms.index('moov') < atoms.index('mdat')
        assert assets[file.name]['faststart'], 'MP4 metadata is not at the front'
report = {'assets': assets, 'vp9CandidateBytes': vp9_bytes, 'vp9Retained': retained,
          'vp9MinimumSavingsPercent': 15, 'posterSourceSeconds': 7.75}
Path(__file__).with_name('media-checks.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))

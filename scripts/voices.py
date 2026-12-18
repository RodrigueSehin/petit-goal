"""Rebuild individual Petit Goal calls from the four original local MP3 takes.

Use Python 3 and FFmpeg with libmp3lame. No API key or network connection needed.
Usage: python3 scripts/voices.py "/path/to/four/ElevenLabs/exports"
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'public' / 'voices'
TARGET, MAX_PEAK = -18.5, -2.2
# Cuts in decoded seconds. The input fingerprints prevent accidental reuse of
# these edits after someone replaces a recording or changes the source order.
TAKES = {
    'Abi': ('e7da36e683bd3f39595f29fdd268f1b0e7818043742669979697fd77a71e0715', 92, [
        ('donne', 0.027, 1.143),
        ('bien', 1.387, 2.244),
        ('presse', 2.909, 4.317),
        ('but', 4.599, 5.344),
    ]),
    'Tchala': ('8d8092ea901af2935ccfcf7e2cdf8b7dcbe08380604e5d40927f65c4de95f241', 79, [
        ('depart', 0.056, 1.655),
        ('tourne', 2.310, 3.499),
        ('vas', 3.741, 5.165),
        ('pont', 5.593, 6.854),
    ]),
    'Steve': ('f589ba199db86a64c9c65d9cde69693c0ab5fb7edb4a6cbe7ce9ee76635d3c57', 131, [
        ('derriere', 0.563, 1.230),
        ('ici', 2.062, 2.573),
        ('deux', 2.945, 4.222),
        ('dedans', 5.249, 5.839),
        ('repart', 6.067, 6.768),
        ('sante', 7.013, 7.658),
    ]),
    'Steve2': ('f7d5b260b65f7ca4a9edc789f85aa55ce18d94f77f04f7e5d33af6fa778fc11d', 131, [
        ('tire', 0.005, 0.749),
        ('poteau', 0.889, 1.670),
        ('attention', 2.065, 2.89),
        ('frappe', 3.55, 4.31),
        ('gagne', 4.858, 5.705),
        ('fini', 6.074, 6.903),
    ]),
}

def resolve(folder, name, sha):
    name = name.rstrip('2')
    matches = folder.glob(f'ElevenLabs_*_{name} - *.mp3')
    for file in matches:
        if hashlib.sha256(file.read_bytes()).hexdigest() == sha:
            return file
    raise SystemExit(f'Prise originale absente ou différente pour {name}, vérifier les coupes et l’empreinte.')

def ffmpeg(source, filters, *args):
    cmd = ['ffmpeg', '-nostdin', '-hide_banner', '-y', '-i', str(source),
           '-map', '0:a:0', '-vn', '-map_metadata', '-1', '-af', filters, *args]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(result.stderr)
    return result.stderr

def meter(source, chain='anull'):
    # Add silence in the meter only to cover the 400 ms integration window.
    log = ffmpeg(source, chain+',apad=pad_dur=0.3,loudnorm=print_format=json', '-f', 'null', '-')
    levels = json.loads(log[log.rindex('{'):log.rindex('}')+1])
    return float(levels['input_i']), float(levels['input_tp'])

def encode(source, path, start, end, hp):
    filt = f'highpass=f={hp}'
    if hp > 120:
        filt += f',highpass=f={hp}'  # remove low-frequency wind on the third take
    chain = (f'{filt},atrim=start={start}:end={end},asetpts=PTS-STARTPTS,'
             f'afade=t=in:d=0.010,afade=t=out:st={end-start-.029:.4f}:d=0.029')
    loudness, peak = meter(source, chain)
    if not math.isfinite(loudness):
        raise ValueError(f'Empty section for {path.name}')
    gain = TARGET-loudness
    for _ in range(2):
        ffmpeg(source, chain+f',volume={gain:.3f}dB,alimiter=limit=0.755:attack=3:release=50:level=false:latency=true', '-c:a', 'libmp3lame', '-b:a', '112k',
               '-ar', '44100', '-ac', '1', '-id3v2_version', '0', str(path))
        loudness, peak = meter(path)
        if peak <= -1.5 and abs(loudness-TARGET)<.3:
            break
        gain += (TARGET-loudness) if peak <= -1.5 else MAX_PEAK-peak
    if not math.isfinite(loudness) or peak > -1:
        raise ValueError(f'Verify levels for {path.name}')
    print(f'{path.name:16s} {end-start:6.3f}s {loudness:6.2f} LUFS {peak:6.2f} dBTP')

def run():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('sources', type=Path, help='Directory of the four original takes')
    args = ap.parse_args()
    if not shutil.which('ffmpeg'):
        raise SystemExit('FFmpeg with libmp3lame is required.')
    inputs = {name: resolve(args.sources, name, take[0]) for name,take in TAKES.items()}
    DEST.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=DEST) as folder:
        for name, (_, hp, cuts) in TAKES.items():
            for filename, start, end in cuts:
                encode(inputs[name], Path(folder)/(filename+'.mp3'), start, end, hp)
        for path in Path(folder).glob('*.mp3'):
            path.replace(DEST/path.name)

if __name__ == '__main__':
    run()

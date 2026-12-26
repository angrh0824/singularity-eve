"""Colab で生成した BGM / ボイス ZIP を自動検出し、public/audio/ へ展開して manifest を更新する。

使い方（リポジトリの一番上で）:
    python tools/import_colab_audio.py
    python tools/import_colab_audio.py --bgm-zip path/to/bgm.zip --voice-zip path/to/voices.zip
"""
import argparse
import glob
import os
import subprocess
import zipfile

SEARCH_DIRS = [
    os.path.expanduser('~/Downloads'),
    '.',
]


def find_zips(pattern):
    found = []
    for d in SEARCH_DIRS:
        if not os.path.isdir(d):
            continue
        found.extend(sorted(glob.glob(os.path.join(d, pattern)), key=os.path.getmtime, reverse=True))
    return found


def extract_mp3s(zip_path, dest_dir):
    os.makedirs(dest_dir, exist_ok=True)
    count = 0
    with zipfile.ZipFile(zip_path, 'r') as zf:
        for info in zf.infolist():
            if info.is_dir() or not info.filename.lower().endswith('.mp3'):
                continue
            base = os.path.basename(info.filename)
            out_path = os.path.join(dest_dir, base)
            with zf.open(info) as src, open(out_path, 'wb') as dst:
                dst.write(src.read())
            count += 1
    print(f'Extracted {count} MP3s from {zip_path} -> {dest_dir}')
    return count


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--bgm-zip', default=None, help='Explicit path to BGM ZIP')
    ap.add_argument('--voice-zip', default=None, help='Explicit path to voices ZIP')
    args = ap.parse_args()

    bgm_zips = [args.bgm_zip] if args.bgm_zip else find_zips('singularity_eve_bgm*.zip')
    voice_zips = [args.voice_zip] if args.voice_zip else find_zips('singularity_eve_voices*.zip')
    total = 0

    if bgm_zips and bgm_zips[0] and os.path.exists(bgm_zips[0]):
        total += extract_mp3s(bgm_zips[0], os.path.join('public', 'audio', 'bgm'))
    else:
        print('No singularity_eve_bgm*.zip found.')

    if voice_zips and voice_zips[0] and os.path.exists(voice_zips[0]):
        total += extract_mp3s(voice_zips[0], os.path.join('public', 'audio', 'voice'))
    else:
        print('No singularity_eve_voices*.zip found.')

    if total > 0:
        subprocess.run(['node', 'tools/update_bgm_manifest.mjs'], check=True)
        subprocess.run(['node', 'tools/update_voice_manifest.mjs'], check=True)
        print('Manifests updated! Run: npm run build')
    else:
        print('Nothing extracted. Download ZIP(s) from Google Colab first.')


if __name__ == '__main__':
    main()

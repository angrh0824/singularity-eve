"""Google Flow (Veo 3.1) または Colab LTX-Video からダウンロードした .mp4 を一括最適化し public/art/ に反映する。

使い方（リポジトリの一番上で）:
    python tools/import_videos.py
    python tools/import_videos.py --crf 28
"""
import argparse
import glob
import os
import subprocess
import zipfile

SEARCH_DIRS = [
    os.path.expanduser('~/Downloads'),
    'art-src/videos-in',
    '.',
]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--crf', type=int, default=28)
    args = ap.parse_args()

    os.makedirs('art-src/videos-in', exist_ok=True)
    # Colab の singularity_eve_videos*.zip があれば先に展開
    zips = []
    for d in SEARCH_DIRS:
        if os.path.isdir(d):
            zips.extend(glob.glob(os.path.join(d, 'singularity_eve_videos*.zip')))
    zips = sorted(set(zips), key=os.path.getmtime, reverse=True)
    extracted = 0
    for zp in zips:
        with zipfile.ZipFile(zp, 'r') as zf:
            for info in zf.infolist():
                if info.is_dir() or not info.filename.lower().endswith('.mp4'):
                    continue
                base = os.path.basename(info.filename)
                out = os.path.join('art-src', base)
                with zf.open(info) as src, open(out, 'wb') as dst:
                    dst.write(src.read())
                extracted += 1
        print(f'Extracted {extracted} MP4s from {zp} -> art-src/')

    # art-src/videos-in/*.mp4 も art-src/ へ集約して変換対象を作成
    for p in sorted(glob.glob(os.path.join('art-src', 'videos-in', '*.mp4'))):
        dst = os.path.join('art-src', os.path.basename(p))
        if not os.path.exists(dst) or os.path.getmtime(p) > os.path.getmtime(dst):
            with open(p, 'rb') as sf, open(dst, 'wb') as df:
                df.write(sf.read())

    # public/art/<key>.webp が存在し、art-src/<key>.mp4 が存在し、まだ public/art/<key>.mp4 がない（または古い）ものを変換
    picks = []
    for wp in sorted(glob.glob(os.path.join('public', 'art', '*.webp'))):
        key = os.path.splitext(os.path.basename(wp))[0]
        if key.startswith('face-'):
            continue
        src_mp4 = os.path.join('art-src', f'{key}.mp4')
        dst_mp4 = os.path.join('public', 'art', f'{key}.mp4')
        if os.path.exists(src_mp4):
            if not os.path.exists(dst_mp4) or os.path.getmtime(src_mp4) > os.path.getmtime(dst_mp4):
                picks.append(f'{key}={key}')

    if not picks:
        print('No new art-src/<key>.mp4 videos to import.')
        return

    print(f'Converting {len(picks)} videos via tools/art_video.py (crf={args.crf})...')
    # Windowsコマンド長制限を避けるため12本ずつバッチ変換
    for i in range(0, len(picks), 12):
        batch = picks[i:i+12]
        subprocess.run(['python', 'tools/art_video.py', *batch, '--crf', str(args.crf)], check=True)
    print(f'DONE! Imported {len(picks)} videos into public/art/. Run: npm run build')

if __name__ == '__main__':
    main()

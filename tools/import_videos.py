"""STAGE 3 で生成したリップシンク口パク動画・16:9シネマ動画を一括最適化し public/art/ に反映する。

対応入力（--talk-zip / --cinema-zip、または ~/Downloads・カレント・art-src/ 配下を自動検出）:
  1) singularity_eve_talk_videos*.zip または art-src/talk-in/*.mp4
     -> public/art/talk/<voice_id>.mp4  (400x480 / 24fps / 無音 / faststart)
  2) singularity_eve_cinema_videos*.zip / singularity_eve_videos*.zip または art-src/videos-in/*.mp4
     -> public/art/<artKey>.mp4         (1280x720 / 24fps / 無音 / faststart via tools/art_video.py)

使い方:
    python tools/import_videos.py
    python tools/import_videos.py --talk-zip path/to/talk.zip --cinema-zip path/to/cinema.zip
"""
import argparse
import glob
import os
import subprocess
import zipfile

import imageio_ffmpeg

SEARCH_DIRS = [
    os.path.expanduser('~/Downloads'),
    'art-src/videos-in',
    'art-src/talk-in',
    '.',
]


def extract_zip_list(zips, dest_dir):
    os.makedirs(dest_dir, exist_ok=True)
    total = 0
    for zp in zips:
        if not zp or not os.path.exists(zp):
            continue
        n = 0
        with zipfile.ZipFile(zp, 'r') as zf:
            for info in zf.infolist():
                if info.is_dir() or not info.filename.lower().endswith('.mp4'):
                    continue
                base = os.path.basename(info.filename)
                out = os.path.join(dest_dir, base)
                with zf.open(info) as src, open(out, 'wb') as dst:
                    dst.write(src.read())
                n += 1
        print(f'Extracted {n} MP4s from {zp} -> {dest_dir}/')
        total += n
    return total


def find_matching_zips(patterns):
    zips = []
    for d in SEARCH_DIRS:
        if not os.path.isdir(d):
            continue
        for pat in patterns:
            zips.extend(glob.glob(os.path.join(d, pat)))
    return sorted(set(zips), key=os.path.getmtime, reverse=True)


def import_talk_videos(crf, explicit_zip=None):
    zips = [explicit_zip] if explicit_zip else find_matching_zips(['singularity_eve_talk_videos*.zip'])
    extract_zip_list(zips, 'art-src/talk-in')
    src_files = sorted(glob.glob(os.path.join('art-src', 'talk-in', '*.mp4')))
    if not src_files:
        print('No talking videos (singularity_eve_talk_videos*.zip or art-src/talk-in/*.mp4) found.')
        return 0
    out_dir = os.path.join('public', 'art', 'talk')
    os.makedirs(out_dir, exist_ok=True)
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    count = 0
    for src in src_files:
        base = os.path.basename(src)
        out = os.path.join(out_dir, base)
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
            continue
        subprocess.run([
            exe, '-y', '-loglevel', 'error', '-i', src, '-an',
            '-vf', 'scale=400:480:force_original_aspect_ratio=increase,crop=400:480,fps=24',
            '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', str(crf),
            '-preset', 'slow', '-movflags', '+faststart', out,
        ], check=True)
        count += 1
    print(f'Imported {count} lip-sync talking videos -> public/art/talk/')
    return count


def import_cinema_videos(crf, explicit_zip=None):
    zips = [explicit_zip] if explicit_zip else find_matching_zips(['singularity_eve_cinema_videos*.zip', 'singularity_eve_videos*.zip'])
    extract_zip_list(zips, 'art-src/videos-in')
    os.makedirs('art-src/videos-in', exist_ok=True)
    for p in sorted(glob.glob(os.path.join('art-src', 'videos-in', '*.mp4'))):
        dst = os.path.join('art-src', os.path.basename(p))
        if not os.path.exists(dst) or os.path.getmtime(p) > os.path.getmtime(dst):
            with open(p, 'rb') as sf, open(dst, 'wb') as df:
                df.write(sf.read())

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
        print('No new cinema videos (singularity_eve_cinema_videos*.zip or art-src/videos-in/*.mp4) found.')
        return 0

    print(f'Converting {len(picks)} cinema videos via tools/art_video.py (crf={crf})...')
    for i in range(0, len(picks), 12):
        batch = picks[i:i+12]
        subprocess.run(['python', 'tools/art_video.py', *batch, '--crf', str(crf)], check=True)
    print(f'Imported {len(picks)} cinema videos -> public/art/')
    return len(picks)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--crf', type=int, default=28)
    ap.add_argument('--talk-zip', default=None, help='Explicit path to talk videos ZIP')
    ap.add_argument('--cinema-zip', default=None, help='Explicit path to cinema videos ZIP')
    args = ap.parse_args()

    n_talk = import_talk_videos(args.crf, args.talk_zip)
    n_cin = import_cinema_videos(args.crf, args.cinema_zip)
    if n_talk > 0 or n_cin > 0:
        subprocess.run(['node', 'tools/update_art_manifest.mjs'], check=True)
        print(f'ALL DONE! talk={n_talk}, cinema={n_cin}. Run: npm run build')
    else:
        print('Nothing new to import.')


if __name__ == '__main__':
    main()

"""Antigravity が作った動画を、ゲーム用に軽くして public/art/ に置く。

使い方（リポジトリの一番上で）:
    python tools/art_video.py eve-skyline=eve-skyline
    python tools/art_video.py dawn-highway=dawn-highway-2 --crf 30

    キー=元のファイル名   art-src/<元のファイル名>.mp4 を public/art/<キー>.mp4 にする
                          横1280×縦720・音なし・24コマ・8秒まで。1本1〜2MBほどになる
    --crf 数              画質（小さいほどきれいで重い。ふつうは28）

ゲームでは、art.js で video を決めた場面だけ、静止画の代わりにこの動画を流す。
必要なもの: imageio-ffmpeg（pip install imageio-ffmpeg。中に ffmpeg が入っている）
"""
import argparse
import os
import subprocess
import sys

import imageio_ffmpeg

MAX_SECONDS = 8


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('picks', nargs='+', help='キー=元のファイル名')
    ap.add_argument('--crf', type=int, default=28)
    args = ap.parse_args()

    exe = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs('public/art', exist_ok=True)
    for pick in args.picks:
        key, src = pick.split('=')
        path = os.path.join('art-src', src + '.mp4')
        if not os.path.exists(path):
            sys.exit(f'見つからない: {path}')
        if not os.path.exists(os.path.join('public/art', key + '.webp')):
            print(f'注意: public/art/{key}.webp がない。動画は静止画の代わりに流れるので、先に静止画を置く')
        out = os.path.join('public/art', key + '.mp4')
        subprocess.run([
            exe, '-y', '-loglevel', 'error', '-i', path, '-t', str(MAX_SECONDS), '-an',
            '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24',
            '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', str(args.crf),
            '-preset', 'slow', '-movflags', '+faststart', out,
        ], check=True)
        print(f'{path} -> {out}  {os.path.getsize(out) // 1024} KB')
    if os.path.exists(os.path.join('tools', 'update_art_manifest.mjs')):
        subprocess.run(['node', 'tools/update_art_manifest.mjs'], check=False)


if __name__ == '__main__':
    main()

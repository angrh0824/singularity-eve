"""選んだ一枚絵を、ゲーム用の軽い WebP にして public/art/ に置く。

使い方（リポジトリの一番上で）:
    python tools/art_webp.py eve-skyline=eve-skyline-2 leak-news=leak-news-1
    python tools/art_webp.py leak-news=leak-news-1 --blur leak-news:1000,440,1600,548

    キー=元のファイル名      art-src/<元のファイル名>.png を public/art/<キー>.webp にする
    --blur キー:x0,y0,x1,y1  元の絵（1920x1080）のその四角をぼかす。読める文字を消すのに使う
                             小さいロゴは、ロゴの周りに20px以上の余白をとる（四角の縁10pxは、元の絵に戻していくため）

ゲーム用の WebP のほかに、ぼかしを入れた元の大きさの絵を art-src/<キー>.png にも保存する（動画のもとになる）。

顔の絵（キーが face- で始まるもの）は、会話の窓の顔の枠（縦長 5:6）に合わせて、少し上寄りに切り抜き、400x480 にする。
動画にはしないので、art-src/<キー>.png は作らない。
    python tools/art_webp.py face-voss=face-voss-2

必要なもの: Pillow（pip install pillow）
"""
import argparse
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

SIZE = (1600, 900)   # ゲームでは最大 640px 幅で表示する。高解像度の画面でもぼやけない大きさ
QUALITY = 82
FACE_SIZE = (400, 480)   # 会話の窓の顔。窓では最大 60x72 で表示するので、高解像度の画面でも足りる


def face_crop(im):
    """縦長 5:6 に切り抜く。頭の上が切れないよう、上下は上寄り（余りの3割を上から削る）"""
    w, h = im.size
    ratio = FACE_SIZE[0] / FACE_SIZE[1]
    if w / h > ratio:
        nw = round(h * ratio)
        x0 = (w - nw) // 2
        return im.crop((x0, 0, x0 + nw, h))
    nh = round(w / ratio)
    y0 = round((h - nh) * 0.3)
    return im.crop((0, y0, w, y0 + nh))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('picks', nargs='+', help='キー=元のファイル名')
    ap.add_argument('--blur', action='append', default=[], help='キー:x0,y0,x1,y1')
    args = ap.parse_args()

    blurs = {}
    for b in args.blur:
        key, box = b.split(':')
        blurs.setdefault(key, []).append(tuple(int(v) for v in box.split(',')))

    os.makedirs('public/art', exist_ok=True)
    for pick in args.picks:
        key, src = pick.split('=')
        path = os.path.join('art-src', src + '.png')
        if not os.path.exists(path):
            sys.exit(f'見つからない: {path}')
        im = Image.open(path).convert('RGB')
        for box in blurs.get(key, []):
            # 四角の縁が目立たないよう、外側に向かって少しずつ元の絵に戻す
            blurred = im.filter(ImageFilter.GaussianBlur(14)).crop(box)
            w, h = box[2] - box[0], box[3] - box[1]
            mask = Image.new('L', (w, h), 0)
            ImageDraw.Draw(mask).rectangle((10, 10, w - 10, h - 10), fill=255)
            im.paste(blurred, box[:2], mask.filter(ImageFilter.GaussianBlur(6)))
        if key.startswith('face-'):
            im = face_crop(im).resize(FACE_SIZE, Image.LANCZOS)
            out = os.path.join('public/art', key + '.webp')
            im.save(out, 'WEBP', quality=85, method=6)
            print(f'{path} -> {out}  {os.path.getsize(out) // 1024} KB')
    if os.path.exists(os.path.join('tools', 'update_art_manifest.mjs')):
        subprocess.run(['node', 'tools/update_art_manifest.mjs'], check=False)
            continue
        # 動画のもとにする絵：文字やロゴを消した、元の大きさのまま。Antigravity が art-src/<キー>.png から動画を作る
        im.save(os.path.join('art-src', key + '.png'))
        im = im.resize(SIZE, Image.LANCZOS)
        out = os.path.join('public/art', key + '.webp')
        im.save(out, 'WEBP', quality=QUALITY, method=6)
        print(f'{path} -> {out}  {os.path.getsize(out) // 1024} KB')
    if os.path.exists(os.path.join('tools', 'update_art_manifest.mjs')):
        subprocess.run(['node', 'tools/update_art_manifest.mjs'], check=False)


if __name__ == '__main__':
    main()

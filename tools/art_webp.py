"""選んだ一枚絵を、ゲーム用の軽い WebP にして public/art/ に置く。

使い方（リポジトリの一番上で）:
    python tools/art_webp.py eve-skyline=eve-skyline-2 leak-news=leak-news-1
    python tools/art_webp.py leak-news=leak-news-1 --blur leak-news:1000,440,1600,548

    キー=元のファイル名      art-src/<元のファイル名>.png を public/art/<キー>.webp にする
    --blur キー:x0,y0,x1,y1  元の絵（1920x1080）のその四角をぼかす。読める文字を消すのに使う
                             小さいロゴは、ロゴの周りに20px以上の余白をとる（四角の縁10pxは、元の絵に戻していくため）

ゲーム用の WebP のほかに、ぼかしを入れた元の大きさの絵を art-src/<キー>.png にも保存する（動画のもとになる）。

必要なもの: Pillow（pip install pillow）
"""
import argparse
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

SIZE = (1600, 900)   # ゲームでは最大 640px 幅で表示する。高解像度の画面でもぼやけない大きさ
QUALITY = 82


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
        # 動画のもとにする絵：文字やロゴを消した、元の大きさのまま。Antigravity が art-src/<キー>.png から動画を作る
        im.save(os.path.join('art-src', key + '.png'))
        im = im.resize(SIZE, Image.LANCZOS)
        out = os.path.join('public/art', key + '.webp')
        im.save(out, 'WEBP', quality=QUALITY, method=6)
        print(f'{path} -> {out}  {os.path.getsize(out) // 1024} KB')


if __name__ == '__main__':
    main()

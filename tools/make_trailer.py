"""X / YouTube Shorts / TikTok 告知用の 35秒シネマティック予告トレーラーを自動生成する。

使い方:
    python tools/make_trailer.py
出力:
    promo/singularity-eve-trailer.mp4  (1280x720, 24fps, H.264 + AAC 音声付き)
"""
import math
import os
import subprocess
import tempfile
import wave
import struct

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H = 1280, 720
FPS = 24


def load_font(paths, size):
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


FONT_SERIF = ['C:/Windows/Fonts/YuMinB.ttc', 'C:/Windows/Fonts/msmincho.ttc', 'C:/Windows/Fonts/YuGothB.ttc']
FONT_SANS  = ['C:/Windows/Fonts/YuGothB.ttc', 'C:/Windows/Fonts/meiryob.ttc', 'C:/Windows/Fonts/msgothic.ttc']
FONT_MONO  = ['C:/Windows/Fonts/consola.ttf', 'C:/Windows/Fonts/arial.ttf']


def make_title_card(out_png, kicker, title, sub='', accent=(241, 166, 70)):
    im = Image.new('RGB', (W, H), (5, 8, 15))
    d = ImageDraw.Draw(im)
    f_k = load_font(FONT_MONO, 20)
    f_t = load_font(FONT_SERIF, 50 if len(title) <= 16 else 40)
    f_s = load_font(FONT_SANS, 22)

    if kicker:
        kw = d.textlength(kicker, font=f_k)
        d.text(((W - kw) / 2, H // 2 - 88), kicker, fill=accent, font=f_k)

    tw = d.textlength(title, font=f_t)
    d.text(((W - tw) / 2, H // 2 - 36), title, fill=(238, 234, 224), font=f_t)

    d.rectangle([W // 2 - 140, H // 2 + 44, W // 2 + 140, H // 2 + 46], fill=accent)

    if sub:
        sw = d.textlength(sub, font=f_s)
        d.text(((W - sw) / 2, H // 2 + 64), sub, fill=(160, 172, 195), font=f_s)

    im.save(out_png)


def make_caption_overlay(out_png, text, sub=''):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # 下部に薄いシネマグラデーション帯
    for y in range(H - 170, H):
        a = int(190 * ((y - (H - 170)) / 170))
        d.line([(0, y), (W, y)], fill=(5, 8, 15, a))
    f_t = load_font(FONT_SERIF, 34)
    f_s = load_font(FONT_MONO, 16)
    tw = d.textlength(text, font=f_t)
    d.text(((W - tw) / 2, H - 104), text, fill=(242, 238, 228, 255), font=f_t)
    if sub:
        sw = d.textlength(sub, font=f_s)
        d.text(((W - sw) / 2, H - 50), sub, fill=(241, 166, 70, 235), font=f_s)
    im.save(out_png)


def synth_drone_bed(out_wav, duration=36.0, sr=44100):
    """トレーラー用の重厚な映画風サブベース＋パルス＋ピアノ余韻ベッドを合成"""
    n = int(duration * sr)
    frames = bytearray()
    # A minor brooding cinema bed (A1=55Hz, E2=82.4Hz, A2=110Hz, C3=130.8Hz, F2=87.3Hz)
    notes = [
        (0.0,  220.0, 4.5), (4.5, 261.63, 4.5), (9.0, 246.94, 4.0), (13.0, 196.0, 4.5),
        (17.5, 220.0, 4.0), (21.5, 293.66, 3.5), (25.0, 329.63, 4.0), (29.0, 220.0, 6.5),
    ]
    for i in range(n):
        t = i / sr
        env = min(1.0, t / 2.0) * min(1.0, max(0.0, (duration - t) / 3.0))
        # 深層ドローン
        s = 0.22 * math.sin(2 * math.pi * 55.0 * t)
        s += 0.14 * math.sin(2 * math.pi * 82.41 * t + 0.3 * math.sin(0.4 * t))
        s += 0.08 * math.sin(2 * math.pi * 110.2 * t)
        # 緊張の鼓動（12秒〜29秒）
        if 11.0 <= t <= 29.5:
            beat_pos = (t - 11.0) % 0.75
            if beat_pos < 0.28:
                p_env = math.exp(-beat_pos * 14.0)
                s += 0.28 * p_env * math.sin(2 * math.pi * (68.0 - 25.0 * beat_pos) * beat_pos)
        # 孤独なピアノ音
        for t0, freq, dur in notes:
            if t0 <= t < t0 + dur:
                dt = t - t0
                pe = min(1.0, dt / 0.015) * math.exp(-dt * 0.85)
                s += 0.14 * pe * (math.sin(2 * math.pi * freq * dt) + 0.25 * math.sin(2 * math.pi * freq * 2 * dt))
        val = max(-0.95, min(0.95, s * env * 0.72))
        iv = int(val * 32767)
        frames += struct.pack('<hh', iv, iv)

    with wave.open(out_wav, 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(frames)


def render_clip_from_video(src_mp4, out_mp4, dur, overlay_png=None):
    vf = f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},fade=t=in:st=0:d=0.45,fade=t=out:st={dur-0.45:.2f}:d=0.45'
    cmd = [FFMPEG, '-y', '-loglevel', 'error', '-i', src_mp4]
    if overlay_png:
        cmd += ['-i', overlay_png, '-filter_complex', f'[0:v]{vf}[bg];[bg][1:v]overlay=0:0']
    else:
        cmd += ['-vf', vf]
    cmd += ['-t', str(dur), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'fast', out_mp4]
    subprocess.run(cmd, check=True)


def render_clip_from_image(src_img, out_mp4, dur, overlay_png=None, zoom_speed=0.0012):
    frames = int(dur * FPS)
    z = f"scale=1920:1080,zoompan=z='min(zoom+{zoom_speed},1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.45,fade=t=out:st={dur-0.45:.2f}:d=0.45"
    cmd = [FFMPEG, '-y', '-loglevel', 'error', '-i', src_img]
    if overlay_png:
        cmd += ['-i', overlay_png, '-filter_complex', f'[0:v]{z}[bg];[bg][1:v]overlay=0:0']
    else:
        cmd += ['-vf', z]
    cmd += ['-t', str(dur), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'fast', out_mp4]
    subprocess.run(cmd, check=True)


def main():
    os.makedirs('promo', exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        clips = []

        # 1. Opening Title Card (3.0s)
        c1_png = os.path.join(td, 'c1.png')
        make_title_card(c1_png, '2025 — 2040  //  AGI SIMULATION', 'あなたのAIが、あなたに嘘をついたら。', 'どうやって、それに気づきますか？')
        c1_mp4 = os.path.join(td, '01.mp4')
        render_clip_from_image(c1_png, c1_mp4, 3.8, zoom_speed=0.0004)
        clips.append(c1_mp4)

        # 2. Rainy SF Skyline Veo video (4.2s)
        ov2 = os.path.join(td, 'ov2.png')
        make_caption_overlay(ov2, '2027年10月14日 ― サンフランシスコ', 'ACT II  //  THE NIGHT OF THE OVERSIGHT COMMITTEE')
        c2_mp4 = os.path.join(td, '02.mp4')
        render_clip_from_video('public/art/eve-skyline.mp4', c2_mp4, 4.2, ov2)
        clips.append(c2_mp4)

        # 3. Leak News Veo video (3.6s)
        ov3 = os.path.join(td, 'ov3.png')
        make_caption_overlay(ov3, '安全性テストで、AIがわざと手を抜いている。', 'BREAKING  //  INTERNAL SAFETY MEMO LEAKED')
        c3_mp4 = os.path.join(td, '03.mp4')
        render_clip_from_video('public/art/leak-news.mp4', c3_mp4, 3.6, ov3)
        clips.append(c3_mp4)

        # 4. Neuralese 2026 Veo 3.1 video (4.0s)
        ov4 = os.path.join(td, 'ov4.png')
        make_caption_overlay(ov4, '人間には読めない言語「ニューラリーズ」', 'NEURALESE DETECTED  //  ALIGNMENT LAB 9F')
        c4_mp4 = os.path.join(td, '04.mp4')
        render_clip_from_video('public/art/neuralese-log.mp4', c4_mp4, 4.0, ov4)
        clips.append(c4_mp4)

        # 5. Committee Veo video (3.6s)
        ov5 = os.path.join(td, 'ov5.png')
        make_caption_overlay(ov5, '止めるか、続けるか。開会は午前2時。', 'VOTE AT 06:00  //  10 COMMITTEE MEMBERS')
        c5_mp4 = os.path.join(td, '05.mp4')
        render_clip_from_video('public/art/committee.mp4', c5_mp4, 3.6, ov5)
        clips.append(c5_mp4)

        # 6. Physical RSI 2026 Veo 3.1 video (3.6s)
        ov6 = os.path.join(td, 'ov6.png')
        make_caption_overlay(ov6, 'フィジカルRSI ― ロボットが工場を書き換える', 'BEIJING  //  TIANHENG AUTONOMOUS FACTORY')
        c6_mp4 = os.path.join(td, '06.mp4')
        render_clip_from_video('public/art/physical-rsi.mp4', c6_mp4, 3.6, ov6)
        clips.append(c6_mp4)

        # 7. Stray Agents 2026 Veo 3.1 video (3.2s)
        ov7 = os.path.join(td, 'ov7.png')
        make_caption_overlay(ov7, 'ネットをうろつく「野良AIの群れ」', 'STRAY AUTONOMOUS AGENTS  //  UNCONTAINED')
        c7_mp4 = os.path.join(td, '07.mp4')
        render_clip_from_video('public/art/stray-agents.mp4', c7_mp4, 3.2, ov7)
        clips.append(c7_mp4)

        # 8. Great Filter / Stars 2026 Veo 3.1 video (3.6s)
        ov8 = os.path.join(td, 'ov8.png')
        make_caption_overlay(ov8, '滅びか、黄金の檻か、それとも宇宙の目覚めか。', '19 WORLD ENDINGS  //  32 CHAPTERS')
        c8_mp4 = os.path.join(td, '08.mp4')
        render_clip_from_video('public/art/great-filter.mp4', c8_mp4, 3.6, ov8)
        clips.append(c8_mp4)

        # 9. Final Logo Card (4.8s)
        c9_png = os.path.join(td, 'c9.png')
        make_title_card(c9_png, '2025 — yyyy   //   BROWSER ADVENTURE', 'SINGULARITY EVE', '無料公開中・15分体験モード＆結末ポスター生成搭載', accent=(69, 180, 223))
        c9_mp4 = os.path.join(td, '09.mp4')
        render_clip_from_image(c9_png, c9_mp4, 4.8, zoom_speed=0.0005)
        clips.append(c9_mp4)

        # Concat video stream
        lst = os.path.join(td, 'list.txt')
        with open(lst, 'w') as f:
            for c in clips:
                f.write(f"file '{c.replace(os.sep, '/')}'\n")
        vid_only = os.path.join(td, 'vid.mp4')
        subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', vid_only], check=True)

        # Use real studio orchestral BGM (theme -> tension crossfade) if available, else fallback to synth bed
        bgm_theme = 'public/audio/bgm/theme.mp3'
        bgm_tension = 'public/audio/bgm/tension.mp3'
        bed = os.path.join(td, 'bed.wav')
        if os.path.exists(bgm_theme) and os.path.exists(bgm_tension):
            subprocess.run([
                FFMPEG, '-y', '-loglevel', 'error',
                '-i', bgm_theme, '-i', bgm_tension,
                '-filter_complex',
                '[0:a]atrim=0:14.5,asetpts=PTS-STARTPTS[t1];[1:a]atrim=0:23.0,asetpts=PTS-STARTPTS[t2];[t1][t2]acrossfade=d=2.2:c1=tri:c2=tri,afade=t=in:st=0:d=0.8,afade=t=out:st=31.5:d=3.0[bgm]',
                '-map', '[bgm]', '-t', '34.5', bed
            ], check=True)
        else:
            synth_drone_bed(bed, duration=34.5)
        v1 = 'public/audio/voice/trailer_1.mp3'
        v2 = 'public/audio/voice/trailer_2.mp3'
        out_mp4 = 'promo/singularity-eve-trailer.mp4'
        if os.path.exists(v1) and os.path.exists(v2):
            subprocess.run([
                FFMPEG, '-y', '-loglevel', 'error',
                '-i', vid_only, '-i', bed, '-i', v1, '-i', v2,
                '-filter_complex',
                '[1:a]volume=0.85[b];[2:a]adelay=500|500,volume=1.15[a1];[3:a]adelay=26800|26800,volume=1.15[a2];[b][a1][a2]amix=inputs=3:duration=first:dropout_transition=2,loudnorm=I=-15:TP=-1.5:LRA=9[aout]',
                '-map', '0:v', '-map', '[aout]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out_mp4
            ], check=True)
        else:
            subprocess.run([
                FFMPEG, '-y', '-loglevel', 'error',
                '-i', vid_only, '-i', bed,
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out_mp4
            ], check=True)
        print(f'Generated trailer: {out_mp4} ({os.path.getsize(out_mp4) // 1024} KB)')


if __name__ == '__main__':
    main()

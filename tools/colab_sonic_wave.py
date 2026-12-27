# tools/colab_sonic_wave.py
# SINGULARITY EVE (v9.1) — Checkpointed Sonic Lip-Sync Wave Runner on Colab A100
# Generates lip-synced 400x480 24fps H.264 talking portrait MP4s from:
#   - NEW emotional voice MP3s (/content/voices_v91/v_<id>.mp3)
#   - Locked photorealistic face PNG masters (/content/masters/faces/face-*.png)
#
import argparse
import json
import os
import shutil
import subprocess
import sys
import time
import traceback
import zipfile
from pathlib import Path

os.environ["TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD"] = "1"
if "/content/sonic_pkgs" not in sys.path:
    sys.path.insert(0, "/content/sonic_pkgs")
if "/content/Sonic" not in sys.path:
    sys.path.insert(0, "/content/Sonic")

MAIN_CAST = {"レオ", "オカフォー", "陳", "ケイン", "ギデオン"}


def ensure_masters():
    from PIL import Image
    face_dir = Path("/content/masters/faces")
    face_dir.mkdir(parents=True, exist_ok=True)
    art_dir = Path("/content/repo/public/art")
    if len(list(face_dir.glob("face-*.png"))) >= 39:
        return
    for fn in sorted(os.listdir(art_dir)):
        if fn.startswith("face-") and fn.endswith(".webp"):
            k = fn[:-5]
            Image.open(art_dir / fn).convert("RGB").resize((512, 640), Image.LANCZOS).save(face_dir / f"{k}.png")


def load_pairs(script_path: Path):
    vs = json.loads(script_path.read_text(encoding="utf-8"))
    pairs = []
    for x in vs:
        if x.get("kind") in ("s", "you") and x.get("faceKey"):
            pairs.append({
                "id": x["id"],
                "speaker": x["speaker"],
                "faceKey": x["faceKey"],
                "ch": x.get("ch", ""),
                "sceneKey": x.get("sceneKey"),
                "isMainCast": x["speaker"] in MAIN_CAST,
            })
    pairs.sort(key=lambda a: (
        -((2 if a["sceneKey"] else 0) + (1 if a["isMainCast"] else 0)),
        a["ch"],
        a["id"],
    ))
    return pairs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio-dir", default="/content/voices_v91")
    ap.add_argument("--out-dir", default="/content/talk_out_v91")
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--end", type=int, default=0, help="0 means all remaining")
    ap.add_argument("--out-zip", required=True)
    ap.add_argument("--wipe", action="store_true", help="Clear out-dir before starting")
    ap.add_argument("--script", default="/content/repo/tools/voice_script.json")
    args = ap.parse_args()

    ensure_masters()
    pairs = load_pairs(Path(args.script))
    end = args.end if args.end > 0 else len(pairs)
    wave = pairs[args.start:end]

    audio_dir = Path(args.audio_dir)
    out_dir = Path(args.out_dir)
    if args.wipe and out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"Sonic wave [{args.start}:{end}] ({len(wave)} clips) | audio={audio_dir} -> out={out_dir}", flush=True)
    from sonic import Sonic
    pipe = Sonic(0, enable_interpolate_frame=False)
    pipe.config.decode_chunk_size = 25
    pipe.config.frame_num = 200

    wave_files = []
    ok = 0
    t0 = time.time()
    for i, p in enumerate(wave, 1):
        vid = p["id"]
        out_mp4 = out_dir / f"{vid}.mp4"
        if out_mp4.exists() and out_mp4.stat().st_size > 4000:
            wave_files.append(out_mp4)
            ok += 1
            continue
        audio_p = audio_dir / f"{vid}.mp3"
        face_p = Path("/content/masters/faces") / f"{p['faceKey']}.png"
        if not audio_p.exists() or not face_p.exists():
            print(f"SKIP [{i}/{len(wave)}] missing input for {vid} ({p['faceKey']})", flush=True)
            continue
        tmp_wav = out_dir / f"_tmp_{vid}.wav"
        raw_mp4 = out_dir / f"_raw_{vid}.mp4"
        try:
            subprocess.run([
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(audio_p),
                "-ar", "16000", "-ac", "1", str(tmp_wav),
            ], check=True)
            pipe.process(str(face_p), str(tmp_wav), str(raw_mp4), min_resolution=256, inference_steps=10, dynamic_scale=1.0)
            subprocess.run([
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(raw_mp4), "-an",
                "-vf", "scale=400:480:force_original_aspect_ratio=increase,crop=400:480,fps=24",
                "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-crf", "26",
                "-movflags", "+faststart", str(out_mp4),
            ], check=True)
            wave_files.append(out_mp4)
            ok += 1
            if i % 10 == 0 or i == len(wave):
                elapsed = time.time() - t0
                print(f"TALK [{i}/{len(wave)}] ok={ok} last={vid} ({p['speaker']}) elapsed={elapsed:.0f}s", flush=True)
        except Exception as e:
            print(f"TALK ERR [{i}/{len(wave)}] {vid}: {e}", flush=True)
        finally:
            tmp_wav.unlink(missing_ok=True)
            raw_mp4.unlink(missing_ok=True)

    zp = Path(args.out_zip)
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(wave_files, key=lambda x: x.name):
            zf.write(f, f.name)
    print(f"WAVE_DONE | {zp} | {zp.stat().st_size / 1e6:.2f} MB | {len(wave_files)} MP4s", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        err = traceback.format_exc()
        print(err, flush=True)
        Path("/content/sonic_err.txt").write_text(err, encoding="utf-8")
        sys.exit(1)

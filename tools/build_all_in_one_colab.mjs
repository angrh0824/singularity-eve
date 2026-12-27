// SINGULARITY EVE (v9.0) — GitHub直結・アップロードゼロ・サブプロセス完全分離型
// Google Colab Ultra オールインワン実行ノートブック (tools/colab_ultra_all_in_one.ipynb) を生成する。
//
// URL: https://colab.research.google.com/github/angrh0824/singularity-eve/blob/main/tools/colab_ultra_all_in_one.ipynb
import fs from 'node:fs';
import path from 'node:path';

// 既存のビルド元ノートブックから実績済みプロンプト＆配役をそのまま再利用（二重管理ゼロ）
const audioNb = JSON.parse(fs.readFileSync('tools/colab_ultra_audio.ipynb', 'utf8'));
const videoNb = JSON.parse(fs.readFileSync('tools/colab_ultra_video.ipynb', 'utf8'));

const cellText = (nb, id) => nb.cells.find(c => c.id === id).source.join('');

const bgmSrc = cellText(audioNb, 'cell_bgm18');
const bgmPromptsMatch = bgmSrc.match(/BGM_PROMPTS = (\{[\s\S]*?\n\})/);
if (!bgmPromptsMatch) throw new Error('Could not extract BGM_PROMPTS');
const bgmPromptsPy = bgmPromptsMatch[1];

const voiceSrc = cellText(audioNb, 'cell_voices453');
const castMatch = voiceSrc.match(/CAST_PREFS = (\{[\s\S]*?\n\})/);
if (!castMatch) throw new Error('Could not extract CAST_PREFS');
const castPrefsPy = castMatch[1];

const cinSrc = cellText(videoNb, 'cell_v90_cinema');
const cinMatch = cinSrc.match(/CINEMA_ITEMS = json\.loads\(r'''([\s\S]*?)'''\)/);
if (!cinMatch) throw new Error('Could not extract CINEMA_ITEMS');
const cinemaItemsJson = cinMatch[1];

const talkSrc = cellText(videoNb, 'cell_v90_talk');
const talkMatch = talkSrc.match(/TALK_PAIRS = json\.loads\(r'''([\s\S]*?)'''\)/);
if (!talkMatch) throw new Error('Could not extract TALK_PAIRS');
const talkPairsRaw = JSON.parse(talkMatch[1]);
// 主要キャスト＆シネマ登場セリフを優先順に並べる（途中ZIP化しても核心シーンから先に揃う）
talkPairsRaw.sort((a, b) => {
  const sa = (a.sceneKey ? 2 : 0) + (a.isMainCast ? 1 : 0);
  const sb = (b.sceneKey ? 2 : 0) + (b.isMainCast ? 1 : 0);
  return sb - sa || a.ch.localeCompare(b.ch);
});
const talkPairsJson = JSON.stringify(talkPairsRaw);

const lines = s => s.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l));
const md = (id, s) => ({ cell_type: 'markdown', id, metadata: {}, source: lines(s) });
const code = (id, s) => ({ cell_type: 'code', id, metadata: {}, execution_count: null, outputs: [], source: lines(s) });

const cell1 = `# Cell 1: GPU確認 & GitHub から全ビジュアルマスター(128 WebP)と台本(706行)を自動取得（アップロードゼロ！）
import json, os, shutil, subprocess, sys
import torch
from PIL import Image

print("Python:", sys.version.split()[0])
print("CUDA:", torch.cuda.is_available())
if torch.cuda.is_available():
    p = torch.cuda.get_device_properties(0)
    print(f"GPU: {p.name} | VRAM: {p.total_memory/1e9:.1f} GB")
else:
    print("WARNING: CPU runtime detected! Switch to A100 or L4 GPU via Runtime -> Change runtime type.")
print(f"Free disk: {shutil.disk_usage('/').free/1e9:.1f} GB")

if not shutil.which("ffmpeg"):
    subprocess.run(["apt-get", "-qq", "update"], check=True)
    subprocess.run(["apt-get", "-qq", "install", "-y", "ffmpeg"], check=True)
print("ffmpeg:", shutil.which("ffmpeg"))

if not os.path.isdir("/content/repo"):
    subprocess.run(["git", "clone", "--depth", "1", "https://github.com/angrh0824/singularity-eve.git", "/content/repo"], check=True)
else:
    subprocess.run(["git", "-C", "/content/repo", "pull", "--ff-only"], check=False)

os.makedirs("/content/masters/faces", exist_ok=True)
os.makedirs("/content/masters/cinema", exist_ok=True)
face_n = 0
cin_n = 0
art_dir = "/content/repo/public/art"
for fn in sorted(os.listdir(art_dir)):
    if not fn.endswith(".webp"):
        continue
    k = fn[:-5]
    im = Image.open(os.path.join(art_dir, fn)).convert("RGB")
    if k.startswith("face-"):
        im.resize((512, 640), Image.LANCZOS).save(f"/content/masters/faces/{k}.png")
        face_n += 1
    else:
        im.resize((1280, 720), Image.LANCZOS).save(f"/content/masters/cinema/{k}.png")
        cin_n += 1

vs = json.load(open("/content/repo/tools/voice_script.json", encoding="utf-8"))
print(f"MASTERS_READY | voices={len(vs)} | faces={face_n} | cinema_and_fates={cin_n}")`;

const cell2 = `# Cell 2: STAGE 2A — 全706ボイス + voice_durations.json (VOICEVOX Core 0.16.0 / 子プロセス実行)
import concurrent.futures, glob, io, os, subprocess, sys, tarfile, urllib.request, zipfile
from pathlib import Path
import torch

VOICE_OUT = Path("/content/voices_v90")
VOICE_OUT.mkdir(exist_ok=True)

if not glob.glob("/content/vv_core/**/open_jtalk_dic_utf_8*", recursive=True):
    print("Downloading VOICEVOX ONNX Runtime 1.17.3, OpenJTalk dict, and 24 VVM models directly...")
    os.makedirs("/content/vv_core/vvms", exist_ok=True)
    for u in [
        "https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-linux-x64-1.17.3.tgz",
        "https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz",
    ]:
        with tarfile.open(fileobj=io.BytesIO(urllib.request.urlopen(u).read()), mode="r:gz") as tf:
            tf.extractall("/content/vv_core")
    def dl_vvm(i):
        p = f"/content/vv_core/vvms/{i}.vvm"
        if not os.path.exists(p):
            urllib.request.urlretrieve(f"https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.16.3/{i}.vvm", p)
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        list(ex.map(dl_vvm, range(24)))
    open("/content/vv_core/download", "a").close()

subprocess.run([sys.executable, "-m", "pip", "install", "-q", "https://github.com/VOICEVOX/voicevox_core/releases/download/0.16.0/voicevox_core-0.16.0-cp310-abi3-manylinux_2_34_x86_64.whl"], check=True)

synth_py = r'''
import glob, json, os, subprocess, zipfile
from pathlib import Path
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile

vv_root = Path("/content/vv_core")
out_dir = Path("/content/voices_v90")
out_dir.mkdir(exist_ok=True)

ort_path = sorted(glob.glob(str(vv_root / "**" / "libvoicevox_onnxruntime.so*"), recursive=True))[0]
dict_path = sorted(glob.glob(str(vv_root / "**" / "open_jtalk_dic_utf_8*"), recursive=True))[0]
synth = Synthesizer(Onnxruntime.load_once(filename=ort_path), OpenJtalk(dict_path))

for vf in sorted(glob.glob(str(vv_root / "**" / "*.vvm"), recursive=True)):
    try:
        with VoiceModelFile.open(vf) as m:
            synth.load_voice_model(m)
    except Exception as e:
        print("Warn vvm:", vf, e)

style_by_name, all_styles = {}, []
for meta in synth.metas():
    for st in meta.styles:
        key = f"{meta.name}:{st.name}"
        style_by_name[key] = st.id
        all_styles.append((key, st.id))

def pick_style(candidates, fallback_idx=0):
    for c in candidates:
        if c in style_by_name:
            return style_by_name[c], c
    for c in candidates:
        pref = c.split(":")[0]
        for k, sid in style_by_name.items():
            if k.startswith(pref + ":"):
                return sid, k
    return all_styles[fallback_idx % len(all_styles)][1], all_styles[fallback_idx % len(all_styles)][0]

CAST_PREFS = ${castPrefsPy}
cast_resolved = {}
for idx, (sp, (prefs, spd, pitch, into)) in enumerate(CAST_PREFS.items()):
    sid, label = pick_style(prefs, idx)
    cast_resolved[sp] = (sid, spd, pitch, into, label)

lines = json.load(open("/content/repo/tools/voice_script.json", encoding="utf-8"))
ok = 0
for i, item in enumerate(lines, 1):
    vid = item["id"]
    mp3_path = out_dir / f"{vid}.mp3"
    if mp3_path.exists() and mp3_path.stat().st_size > 400:
        ok += 1
        continue
    sp = item.get("speaker", "レオ")
    sid, spd, pitch, into, _ = cast_resolved.get(sp, cast_resolved["レオ"])
    emo = item.get("emo")
    if emo == "tense":
        spd *= 0.96; into *= 1.08
    elif emo == "shock":
        spd *= 1.05; into *= 1.18
    try:
        aq = synth.create_audio_query(item["text"], sid)
        aq.speed_scale = float(spd)
        aq.pitch_scale = float(pitch)
        aq.intonation_scale = float(into)
        aq.pre_phoneme_length = 0.05
        aq.post_phoneme_length = 0.12
        wav_path = out_dir / f"{vid}.wav"
        wav_path.write_bytes(synth.synthesis(aq, sid))
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "56k", str(mp3_path)
        ], check=True)
        wav_path.unlink(missing_ok=True)
        ok += 1
    except Exception as e:
        print(f"ERR [{i}/{len(lines)}] {vid} ({sp}): {e}", flush=True)
    if i % 100 == 0 or i == len(lines):
        print(f"VOICE PROGRESS: {i}/{len(lines)} (ok={ok})", flush=True)

durations = {}
for fn in sorted(os.listdir(out_dir)):
    if not fn.endswith(".mp3"):
        continue
    vid = fn[:-4]
    p = out_dir / fn
    try:
        out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(p)], text=True).strip()
        durations[vid] = round(float(out), 3)
    except Exception:
        durations[vid] = 3.0
(out_dir / "voice_durations.json").write_text(json.dumps(durations, indent=2), encoding="utf-8")

zip_v = "/content/singularity_eve_voices_v90.zip"
mp3s = sorted(f for f in os.listdir(out_dir) if f.endswith(".mp3"))
with zipfile.ZipFile(zip_v, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in mp3s:
        zf.write(out_dir / fn, fn)
    zf.write(out_dir / "voice_durations.json", "voice_durations.json")
print(f"STAGE2A_DONE | {zip_v} | {os.path.getsize(zip_v)/1e6:.2f} MB | {len(mp3s)} MP3s", flush=True)
'''
Path("/content/run_voices.py").write_text(synth_py, encoding="utf-8")

lib_dirs = []
for root, _, files_list in os.walk("/content/vv_core"):
    if any(fn.endswith(".so") or ".so." in fn for fn in files_list):
        lib_dirs.append(os.path.abspath(root))
env = os.environ.copy()
env["LD_LIBRARY_PATH"] = ":".join(sorted(set(lib_dirs))) + ":" + env.get("LD_LIBRARY_PATH", "")
subprocess.run([sys.executable, "/content/run_voices.py"], env=env, check=True)

from google.colab import files
files.download("/content/singularity_eve_voices_v90.zip")`;

const cell3 = `# Cell 3: STAGE 2B — スタジオBGM 全26曲 (MusicGen Stereo Medium / 子プロセス実行・VRAM完全解放)
import os, subprocess, sys
from pathlib import Path
import torch
assert torch.cuda.is_available(), "GPUランタイムに切り替えてから実行してください！"

subprocess.run([sys.executable, "-m", "pip", "install", "-q", "transformers", "accelerate", "scipy", "soundfile"], check=True)

bgm_py = r'''
import os, subprocess, zipfile
import numpy as np
import scipy.io.wavfile as wavfile
import soundfile as sf
import torch
from transformers import AutoProcessor, MusicgenForConditionalGeneration

OUT_DIR = "/content/bgm_all26"
os.makedirs(OUT_DIR, exist_ok=True)
BGM_PROMPTS = ${bgmPromptsPy}

def crossfade_and_encode(wav_in, mp3_out, xfade=3.0):
    data, sr = sf.read(wav_in)
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    n_xf = min(int(xfade * sr), len(data) // 4)
    if n_xf > 0:
        t = np.linspace(0, np.pi / 2, n_xf, dtype=np.float32)[:, None]
        head = data[:n_xf] * np.sin(t) + data[-n_xf:] * np.cos(t)
        looped = np.concatenate([head, data[n_xf:-n_xf]], axis=0)
    else:
        looped = data
    tmp_wav = wav_in + ".loop.wav"
    sf.write(tmp_wav, np.clip(looped, -1.0, 1.0), sr)
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", tmp_wav,
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", mp3_out
    ], check=True)
    os.remove(tmp_wav)

MODEL_ID = "facebook/musicgen-stereo-medium"
processor = AutoProcessor.from_pretrained(MODEL_ID)
model = MusicgenForConditionalGeneration.from_pretrained(MODEL_ID, torch_dtype=torch.float16).to("cuda")
sr = model.config.audio_encoder.sampling_rate

items = list(BGM_PROMPTS.items())
for i, (cue, prompt) in enumerate(items, 1):
    mp3_out = os.path.join(OUT_DIR, f"{cue}.mp3")
    if os.path.exists(mp3_out) and os.path.getsize(mp3_out) > 20000:
        continue
    inputs = processor(text=[prompt], padding=True, return_tensors="pt").to("cuda")
    with torch.inference_mode():
        audio_values = model.generate(**inputs, max_new_tokens=1400, do_sample=True, guidance_scale=3.2)
    arr = audio_values[0].float().cpu().numpy()
    if arr.ndim == 2:
        arr = arr.T
    arr = arr / (float(np.max(np.abs(arr))) or 1.0) * 0.92
    tmp = os.path.join(OUT_DIR, f"{cue}.raw.wav")
    wavfile.write(tmp, sr, (arr * 32767).astype(np.int16))
    crossfade_and_encode(tmp, mp3_out, xfade=3.0)
    os.remove(tmp)
    print(f"BGM [{i}/{len(items)}] {cue}.mp3 ({os.path.getsize(mp3_out)//1024} KB)", flush=True)

zip_bgm = "/content/singularity_eve_bgm_all26.zip"
done = sorted(f for f in os.listdir(OUT_DIR) if f.endswith(".mp3"))
with zipfile.ZipFile(zip_bgm, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in done:
        zf.write(os.path.join(OUT_DIR, fn), fn)
print(f"STAGE2B_DONE | {zip_bgm} | {os.path.getsize(zip_bgm)/1e6:.2f} MB | {len(done)} tracks", flush=True)
'''
Path("/content/run_bgm.py").write_text(bgm_py, encoding="utf-8")
subprocess.run([sys.executable, "/content/run_bgm.py"], check=True)

from google.colab import files
files.download("/content/singularity_eve_bgm_all26.zip")`;

const cell4 = `# Cell 4: STAGE 3A — 音声尺同期 16:9 シネマカット全77本 (LTX-Video I2V / 子プロセス実行・VRAM完全解放)
import json, os, subprocess, sys
from pathlib import Path
import torch
assert torch.cuda.is_available(), "GPUランタイムに切り替えてから実行してください！"

subprocess.run([sys.executable, "-m", "pip", "install", "-q", "-U", "diffusers>=0.32.0", "transformers", "accelerate", "sentencepiece", "imageio", "imageio-ffmpeg"], check=True)
if not os.path.isdir("/content/ltx_pkgs/google/protobuf"):
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--target", "/content/ltx_pkgs", "--no-deps", "protobuf>=7.36.1"], check=True)
Path("/content/cinema_items.json").write_text(r'''${cinemaItemsJson}''', encoding="utf-8")

cin_py = r'''
import sys
sys.path.insert(0, "/content/ltx_pkgs")
import google
google.__path__.insert(0, "/content/ltx_pkgs/google")
import json, os, zipfile, torch
from diffusers import LTXImageToVideoPipeline
from diffusers.utils import export_to_video, load_image

ITEMS = json.load(open("/content/cinema_items.json", encoding="utf-8"))
DUR_PATH = "/content/voices_v90/voice_durations.json"
DUR_MAP = json.load(open(DUR_PATH, encoding="utf-8")) if os.path.exists(DUR_PATH) else {}
OUT_DIR = "/content/cinema_out"
os.makedirs(OUT_DIR, exist_ok=True)

pipe = LTXImageToVideoPipeline.from_pretrained(
    "Lightricks/LTX-Video",
    torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
).to("cuda")
pipe.vae.enable_tiling()

NEG = "worst quality, inconsistent motion, blurry, jittery, distorted, text, letters, numbers, watermark, logo, black bars, letterbox, sudden cut, camera flip, floating code, morphing faces"

def frames_for(voice_ids):
    total_sec = sum(float(DUR_MAP.get(vid, 0.0)) for vid in voice_ids)
    target_sec = max(5.0, min(8.0, total_sec if total_sec > 0 else 5.0))
    return max(121, min(193, ((int(round(target_sec * 24)) - 1) // 8) * 8 + 1))

def save_zip():
    zp = "/content/singularity_eve_cinema_videos.zip"
    mp4s = sorted(f for f in os.listdir(OUT_DIR) if f.endswith(".mp4"))
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in mp4s:
            zf.write(os.path.join(OUT_DIR, fn), fn)
    return zp, len(mp4s)

for i, it in enumerate(ITEMS, 1):
    k = it["key"]
    out_mp4 = os.path.join(OUT_DIR, f"{k}.mp4")
    if os.path.exists(out_mp4) and os.path.getsize(out_mp4) > 50000:
        continue
    kf = os.path.join("/content/masters/cinema", f"{k}.png")
    if not os.path.exists(kf):
        continue
    n_frames = frames_for(it.get("voiceIds", []))
    img = load_image(kf).resize((768, 448))
    video = pipe(
        image=img, prompt=it["prompt"], negative_prompt=NEG,
        width=768, height=448, num_frames=n_frames,
        num_inference_steps=32, guidance_scale=3.0,
    ).frames[0]
    export_to_video(video, out_mp4, fps=24)
    if i % 5 == 0 or i == len(ITEMS):
        print(f"CINEMA [{i}/{len(ITEMS)}] {k}.mp4 ({n_frames}f, {os.path.getsize(out_mp4)//1024} KB)", flush=True)
    if i % 20 == 0:
        save_zip()

zp, cnt = save_zip()
print(f"STAGE3A_DONE | {zp} | {os.path.getsize(zp)/1e6:.1f} MB | {cnt} videos", flush=True)
'''
Path("/content/run_cinema.py").write_text(cin_py, encoding="utf-8")
subprocess.run([sys.executable, "/content/run_cinema.py"], check=True)

from google.colab import files
files.download("/content/singularity_eve_cinema_videos.zip")`;

const cell5 = `# Cell 5: STAGE 3B — 音声＋顔画像 → リップシンク口パク動画全416本 (Sonic / 隔離環境 / 子プロセス実行)
# BATCH_SCOPE = "main_cast" で主要キャストのみ、"all_416" で全人間セリフ416本をフル生成
BATCH_SCOPE = "all_416"
MAX_CLIPS   = 0   # 0 = 無制限

import json, os, subprocess, sys
from pathlib import Path
import torch
assert torch.cuda.is_available(), "GPUランタイムに切り替えてから実行してください！"

pairs = json.loads(r'''${talkPairsJson}''')
if BATCH_SCOPE == "main_cast":
    pairs = [p for p in pairs if p["isMainCast"]]
if MAX_CLIPS > 0:
    pairs = pairs[:MAX_CLIPS]
Path("/content/talk_pairs.json").write_text(json.dumps(pairs, ensure_ascii=False), encoding="utf-8")

if not os.path.isdir("/content/Sonic"):
    subprocess.run(["git", "clone", "--depth", "1", "-q", "https://github.com/jixiaozhong/Sonic.git", "/content/Sonic"], check=True)
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "omegaconf", "librosa", "einops", "soundfile", "imageio", "imageio-ffmpeg", "huggingface_hub[cli]", "opencv-python-headless"], check=True)
if not os.path.isdir("/content/sonic_pkgs/diffusers"):
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--target", "/content/sonic_pkgs", "--no-deps", "diffusers==0.29.2", "transformers==4.45.2", "huggingface_hub==0.25.2", "tokenizers==0.20.3"], check=True)

from huggingface_hub import snapshot_download
ckpt = Path("/content/Sonic/checkpoints")
if not (ckpt / "Sonic").exists():
    snapshot_download(repo_id="LeonJoe13/Sonic", local_dir=str(ckpt))
if not (ckpt / "stable-video-diffusion-img2vid-xt").exists():
    snapshot_download(repo_id="stabilityai/stable-video-diffusion-img2vid-xt", local_dir=str(ckpt / "stable-video-diffusion-img2vid-xt"))
if not (ckpt / "whisper-tiny").exists():
    snapshot_download(repo_id="openai/whisper-tiny", local_dir=str(ckpt / "whisper-tiny"))

sonic_py = r'''
import os
os.environ["TORCH_FORCE_NO_WEIGHTS_ONLY_LOAD"] = "1"
import json, subprocess, sys, zipfile
from pathlib import Path
sys.path.insert(0, "/content/sonic_pkgs")
sys.path.insert(0, "/content/Sonic")
from sonic import Sonic

pairs = json.loads(Path("/content/talk_pairs.json").read_text(encoding="utf-8"))
out_dir = Path("/content/talk_out")
out_dir.mkdir(exist_ok=True)
pipe = Sonic(0, enable_interpolate_frame=False)
pipe.config.decode_chunk_size = 25
pipe.config.frame_num = 200

def save_zip():
    zp = "/content/singularity_eve_talk_videos.zip"
    done = sorted(f for f in os.listdir(out_dir) if f.endswith(".mp4") and not f.startswith("_"))
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in done:
            zf.write(out_dir / fn, fn)
    return zp, len(done)

ok = 0
for i, p in enumerate(pairs, 1):
    vid = p["id"]
    out_mp4 = out_dir / f"{vid}.mp4"
    if out_mp4.exists() and out_mp4.stat().st_size > 4000:
        ok += 1
        continue
    audio_p = Path("/content/voices_v90") / f"{vid}.mp3"
    face_p = Path("/content/masters/faces") / f"{p['faceKey']}.png"
    if not audio_p.exists() or not face_p.exists():
        continue
    tmp_wav = out_dir / f"_tmp_{vid}.wav"
    raw_mp4 = out_dir / f"_raw_{vid}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(audio_p), "-ar", "16000", "-ac", "1", str(tmp_wav)], check=True)
    try:
        pipe.process(str(face_p), str(tmp_wav), str(raw_mp4), min_resolution=256, inference_steps=10, dynamic_scale=1.0)
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(raw_mp4), "-an",
            "-vf", "scale=400:480:force_original_aspect_ratio=increase,crop=400:480,fps=24",
            "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-crf", "26",
            "-movflags", "+faststart", str(out_mp4),
        ], check=True)
        ok += 1
        if i % 10 == 0 or i == len(pairs):
            print(f"TALK [{i}/{len(pairs)}] OK ({ok} done) -> {vid} ({p['speaker']} / {p['faceKey']})", flush=True)
        if ok % 50 == 0:
            save_zip()
    except Exception as e:
        print(f"TALK ERR [{i}/{len(pairs)}] {vid}: {e}", flush=True)
    finally:
        tmp_wav.unlink(missing_ok=True)
        raw_mp4.unlink(missing_ok=True)

zp, cnt = save_zip()
print(f"STAGE3B_DONE | {zp} | {os.path.getsize(zp)/1e6:.1f} MB | {cnt} videos", flush=True)
'''
Path("/content/run_sonic.py").write_text(sonic_py, encoding="utf-8")
env = os.environ.copy()
env["PYTHONPATH"] = "/content/sonic_pkgs:/content/Sonic:" + env.get("PYTHONPATH", "")
subprocess.run([sys.executable, "/content/run_sonic.py"], env=env, check=True)

from google.colab import files
files.download("/content/singularity_eve_talk_videos.zip")`;

const nb = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.10.12' },
    accelerator: 'GPU',
  },
  cells: [
    md('md_all_intro', `# SINGULARITY EVE (v9.0) — 全自動オールインワン Colab Ultra スタジオ\n**アップロード一切ゼロ・GCP月\`$40\`クレジット消費ゼロ**（GitHub から全128枚の画像マスターと全706行台本を自動取得し、A100/L4 GPU上で **音声 → BGM → 77シネマ動画 → 416口パク動画** まで一気通貫で生成します）。\n\n1. **ランタイム → ランタイムのタイプを変更 → A100 GPU（または L4 GPU）→ 保存**\n2. Cell 1 → Cell 2（全706ボイス）→ Cell 3（全26曲BGM）→ Cell 4（77シネマ動画）→ Cell 5（416 \`Sonic\` 口パク動画）を上から順に実行\n   - 各セルは**完全サブプロセス分離**のため、GPUメモリ解放と \`diffusers\` バージョン互換性を両立します。`),
    code('cell_all_1_setup', cell1),
    code('cell_all_2_voices', cell2),
    code('cell_all_3_bgm', cell3),
    code('cell_all_4_cinema', cell4),
    code('cell_all_5_sonic', cell5),
  ],
};

const outPath = path.resolve('tools/colab_ultra_all_in_one.ipynb');
fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log(`Generated ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB, ${talkPairsRaw.length} talk pairs, 77 cinema items, 26 BGM cues)`);

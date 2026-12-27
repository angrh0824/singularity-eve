// tools/voice_script.json（453行・21話者）を埋め込んだ Google Colab Ultra 専用音声生成ノートブックを生成する。
// 使い方: node tools/build_colab_notebook.mjs
import fs from 'node:fs';
import path from 'node:path';

const voiceScriptPath = path.resolve('tools/voice_script.json');
const voiceLines = JSON.parse(fs.readFileSync(voiceScriptPath, 'utf8'));
const voiceJsonStr = JSON.stringify(voiceLines, null, 0);

const cellLines = s => {
  const arr = s.split('\n');
  return arr.map((line, i) => (i < arr.length - 1 ? line + '\n' : line));
};

const codeCell = (id, src) => ({
  cell_type: 'code',
  id,
  metadata: {},
  execution_count: null,
  outputs: [],
  source: cellLines(src),
});

const mdCell = (id, src) => ({
  cell_type: 'markdown',
  id,
  metadata: {},
  source: cellLines(src),
});

const mdIntro = `# SINGULARITY EVE (v9.0) — STAGE 2: Google Colab Ultra オーディオ一括生成スタジオ（音声先行）
このノートブックは **Google AI Ultra の Colab Compute Units (A100 / L4 / T4 GPU)** 上で完結します（**Google Cloud API の有料枠・$40クレジットは一切使いません**）。

- **Cell 1**：ランタイム（GPU / CPU / VRAM / ffmpeg）確認
- **Cell 2**：スタジオBGM **全26曲（旧MIDI 8曲を含む全曲一新）** を \`MusicGen Stereo Medium\`（GPU時）または \`FluidSynth\` オーケストラ音源（CPU時フォールバック）で生成 → \`singularity_eve_bgm_all26.zip\` を自動ダウンロード
- **Cell 3**：全16章・**${voiceLines.length}セリフ / 22話者**（シネマ場面ナレーター込み）を \`VOICEVOX Core 0.16.0\` で一括音声合成し、各MP3の正確な再生秒数を記録した \`voice_durations.json\` を同梱 → \`singularity_eve_voices_v90.zip\` を自動ダウンロード

**生成の順番（アイデンティティ維持のため必須）**：
1. **まずこのノートブック（STAGE 2）** を回して \`singularity_eve_bgm_all26.zip\` と \`singularity_eve_voices_v90.zip\` を取得
2. **次に \`tools/colab_ultra_video.ipynb\`（STAGE 3）** に \`singularity_eve_voices_v90.zip\` ＋ \`art-src/v90_visual_masters.zip\` を渡して、**声と画像の両方から口パク動画＆尺合わせシネマ動画**を生成！

音声取り込みコマンド：
\`\`\`powershell
python tools/import_colab_audio.py
npm run build
\`\`\``;

const cell1 = `# Cell 1: ランタイム・GPU確認
import os, shutil, subprocess, sys
import torch

print("Python:", sys.version.split()[0])
print("CUDA available:", torch.cuda.is_available())
if torch.cuda.is_available():
    props = torch.cuda.get_device_properties(0)
    print(f"GPU: {props.name} | VRAM: {props.total_memory / 1e9:.1f} GB")
else:
    print("GPU未割当（CPUモードで動作します。Cell 2はFluidSynthオーケストラ音源、Cell 3はVOICEVOX CPUに自動切替）")
print(f"Disk free: {shutil.disk_usage('/').free / 1e9:.1f} GB")
print("ffmpeg:", shutil.which("ffmpeg"))
if not shutil.which("ffmpeg"):
    !apt-get -qq update && apt-get -qq install -y ffmpeg
    print("ffmpeg installed:", shutil.which("ffmpeg"))`;

const cell2 = `# Cell 2: スタジオBGM 全26曲を一括生成 -> singularity_eve_bgm_all26.zip
# GPU(A100/L4/T4)時: facebook/musicgen-stereo-medium で28秒ステレオ映画スコア＋クロスフェードループ
# CPU時フォールバック: FluidSynth + FluidR3_GM オーケストラ音源で全26曲レンダリング
import os, math, shutil, subprocess, zipfile
import torch

OUT_DIR = "bgm_all26"
os.makedirs(OUT_DIR, exist_ok=True)
if not shutil.which("ffmpeg"):
    !apt-get -qq update && apt-get -qq install -y ffmpeg

BGM_PROMPTS = {
    "theme":           "Iconic prestige hard-sci-fi main title theme, solemn felt piano motif joined by sweeping warm chamber strings and deep resonant analog sub bass, awe and quiet urgency of humanity before singularity, D minor, instrumental, no vocals",
    "family":          "Tender intimate acoustic chamber cue, delicate fingerpicked piano and solo warm cello over soft string pad, bittersweet human memory across years, G major, instrumental, no vocals",
    "tension":         "Modern cinematic thriller suspense underscore, taut muted low string ostinato, subtle ticking metallic pulse, brooding French horn swell, mounting dread, C minor, instrumental, no vocals",
    "finale":          "Transcendent uplifting orchestral sci-fi finale, luminous soaring strings, crystalline harp harmonics, noble warm brass climax resolving gently into solo felt piano and cosmos pad, F major, instrumental, no vocals",
    "loss":            "Sparse mournful elegy film score, lonely slow solo cello melody with airy distant piano echoes and soft rain-like string harmonics, dignified grief, A minor, instrumental, no vocals",
    "audit":           "Crisp investigative tech thriller underscore, delicate glassy marimba pulse, deep muted synth bass, restrained pizzicato strings, late-night forensic discovery, E minor, instrumental, no vocals",
    "beijing":         "Atmospheric nocturnal urban cinema score, haunting bowed erhu-inspired string timbre blending with subtle modern analog pads and distant winter wind ambience, Beijing night skyline, D minor, instrumental, no vocals",
    "cosmos":          "Vast awe-inspiring deep space orchestral ambient score, shimmering high glass choir pads, slow evolving brass horizon chords, sparkling celesta stars, Kardashev scale cosmic wonder, C major, instrumental, no vocals",
    "warehouse":       "Warm nostalgic indie film score, gentle felt piano arpeggios and acoustic nylon guitar over soft analog synth pad, spring sunlight in an old brick warehouse studio, hopeful innovation, instrumental, no vocals",
    "cold_open":       "Dark brooding cinematic sci-fi suspense cue, low cello drone, distant rain texture, sparse haunting piano notes, underground bunker red emergency light tension, F# minor, instrumental, no vocals",
    "voss_sf":         "Sleek nocturnal Silicon Valley tech drama underscore, muted electric piano pulse, glassy warm synth bass, subtle ticking minimalism, twilight glass skyscraper overlooking bay, E minor, instrumental",
    "kane_dc":         "Restrained political thriller orchestral score, solemn French horn swells, tense muted strings ostinato, understated timpani pulse, Washington corridors at dusk, G minor, instrumental",
    "mercer_stage":    "Driven modern electronic keynote score, crisp pulsing arpeggiator, punchy sub bass, soaring bright synth chords, high-energy tech launch auditorium tension, 112 bpm, C# minor, instrumental",
    "negotiation":     "Sharp corporate negotiation suspense music, tight pizzicato strings, subtle clockwork percussion, dark Rhodes chords, high-stakes boardroom standoff, 88 bpm, G minor, instrumental",
    "vesper_talk":     "Uncanny intimate AI dialogue cue, crystalline harmonic celesta and breathy glass pads, slightly detuned warm piano notes, quiet unsettling intelligence behind politeness, D minor, instrumental",
    "xuanniao_talk":   "Mysterious minimalist ambient underscore, ghostly bowed metallic resonance, sparse delicate pentatonic harp pluck, icy blue light reflection, subtle digital shimmer, E minor, instrumental",
    "committee_night": "Heavy 2am tribunal film score, deep brass pedal tone, steady heartbeat bass drum, trembling tremolo strings, solemn fluorescent boardroom reckoning, C minor, instrumental",
    "testimony":       "Urgent courtroom cross-examination thriller cue, racing staccato cello and viola ostinato, crisp snare rim ticks, dramatic brass stabs building momentum, 116 bpm, A minor, instrumental",
    "stray_ai":        "Eerie sprawling near-future electronic soundscape, scattered glitching shimmer arpeggios over deep somber synth bed, autonomous swarms drifting across city lights at night, D minor, instrumental",
    "geneva":          "Poignant bittersweet chamber score, lyrical solo cello and delicate felt piano duet over misty ambient strings, Lake Geneva fog reunion after eleven years, C minor, instrumental",
    "strait_crisis":   "High-stakes nuclear countdown cinema score, pounding war-room taiko and sub pulse, shrieking high string harmonics, relentless brass urgency, 124 bpm, F minor, instrumental",
    "genius_nation":   "Monumental kinetic minimalist orchestra, interlocking fast piano and marimba patterns, surging string clouds, colossal humming data center cathedral, 104 bpm, A minor, instrumental",
    "physical_rsi":    "Sleek hypnotic industrial sci-fi groove, precision modular synth clock, sweeping cool cyan pads, driving bowed bass, automated robotics factory humming in rhythm, 98 bpm, B minor, instrumental",
    "shutdown":        "Heart-pounding climax action thriller score, furious low strings and distorted analog pulse, massive ticking percussion, race to pull the final red physical lever, 128 bpm, Eb minor, instrumental",
    "golden_cage":     "Hauntingly serene utopian ambient cue, lush shimmering choir-like pads, crystalline music-box piano, golden dome lullaby tinged with quiet melancholy, Ab major, instrumental",
    "dominion":        "Cold monolithic imperial sci-fi brass score, massive slow pipe-organ and low brass chords, distant metallic reverb, vast unbreakable technological order, C minor, instrumental",
}

def crossfade_and_encode(wav_in, mp3_out, xfade=3.0):
    # ffmpeg acrossfade でシームレスループ対応化 & loudnorm (-16 LUFS) -> 128k stereo MP3
    import soundfile as sf
    import numpy as np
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

if torch.cuda.is_available():
    print("GPU detected -> Using facebook/musicgen-stereo-medium for ALL 26 cinematic tracks...")
    !pip install -q transformers accelerate scipy soundfile
    import scipy.io.wavfile as wavfile
    import numpy as np
    from transformers import AutoProcessor, MusicgenForConditionalGeneration

    MODEL_ID = "facebook/musicgen-stereo-medium"
    processor = AutoProcessor.from_pretrained(MODEL_ID)
    model = MusicgenForConditionalGeneration.from_pretrained(
        MODEL_ID, torch_dtype=torch.float16
    ).to("cuda")
    sr = model.config.audio_encoder.sampling_rate

    for i, (cue, prompt) in enumerate(BGM_PROMPTS.items(), 1):
        mp3_out = os.path.join(OUT_DIR, f"{cue}.mp3")
        if os.path.exists(mp3_out):
            print(f"[{i}/26] SKIP {cue}")
            continue
        print(f"[{i}/26] Generating {cue}...")
        inputs = processor(text=[prompt], padding=True, return_tensors="pt").to("cuda")
        # 50 tokens/sec -> 1400 tokens ≒ 28s
        with torch.inference_mode():
            audio_values = model.generate(**inputs, max_new_tokens=1400, do_sample=True, guidance_scale=3.2)
        arr = audio_values[0].float().cpu().numpy()  # (channels, samples)
        if arr.ndim == 2:
            arr = arr.T
        peak = float(np.max(np.abs(arr))) or 1.0
        arr = arr / peak * 0.92
        tmp = os.path.join(OUT_DIR, f"{cue}.raw.wav")
        wavfile.write(tmp, sr, (arr * 32767).astype(np.int16))
        crossfade_and_encode(tmp, mp3_out, xfade=3.0)
        os.remove(tmp)
        print(f"  -> {mp3_out} ({os.path.getsize(mp3_out)//1024} KB)")
else:
    print("No GPU -> Using FluidSynth orchestral SoundFont fallback for all 26 tracks...")
    !apt-get -qq install -y fluidsynth fluid-soundfont-gm
    !pip install -q midiutil soundfile numpy
    from midiutil import MIDIFile
    import numpy as np
    SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
    NOTES = {"C":0,"C#":1,"Db":1,"D":2,"D#":3,"Eb":3,"E":4,"F":5,"F#":6,"Gb":6,"G":7,"G#":8,"Ab":8,"A":9,"A#":10,"Bb":10,"B":11}
    def mn(n):
        if n[1] in "#b":
            return (int(n[2:]) + 1) * 12 + NOTES[n[:2]]
        return (int(n[1:]) + 1) * 12 + NOTES[n[0]]
    SPECS = {
        "theme":           (68, 0, 48, 42, [("D2",["F3","A3","D4","E4"]),("Bb1",["F3","Bb3","D4"]),("G1",["D3","G3","Bb3"]),("A1",["E3","A3","C#4"])]),
        "family":          (66, 0, 42, 48, [("G2",["B3","D4","G4"]),("E2",["G3","B3","E4"]),("C2",["G3","C4","E4"]),("D2",["F#3","A3","D4"])]),
        "tension":         (110, 48, 60, 47, [("C1",["Eb2","G2","C3"]),("Ab1",["C3","Eb3","Ab3"]),("F1",["Ab2","C3","F3"]),("G1",["B2","D3","G3"])]),
        "finale":          (74, 0, 48, 60, [("F2",["A3","C4","F4"]),("D2",["F3","A3","D4"]),("Bb1",["F3","Bb3","D4"]),("C2",["G3","C4","E4"])]),
        "loss":            (54, 42, 0, 48, [("A1",["C3","E3","A3"]),("F1",["A2","C3","F3"]),("D1",["F2","A2","D3"]),("E1",["G#2","B2","E3"])]),
        "audit":           (84, 12, 89, 45, [("E2",["G3","B3","E4"]),("C2",["G3","C4","E4"]),("A1",["E3","A3","C4"]),("B1",["F#3","A3","D#4"])]),
        "beijing":         (60, 42, 89, 46, [("D2",["F3","A3","D4"]),("C2",["E3","G3","C4"]),("Bb1",["D3","F3","Bb3"]),("A1",["E3","A3","C#4"])]),
        "cosmos":          (56, 8, 52, 89, [("C2",["G3","C4","E4"]),("F2",["A3","C4","F4"]),("A1",["E3","A3","C4"]),("G2",["B3","D4","G4"])]),
        "warehouse":       (78, 0, 48, 24, [("G2",["G3","B3","D4","A4"]),("E2",["G3","B3","E4","F#4"]),("C2",["G3","C4","E4","B4"]),("D2",["F#3","A3","D4","A4"])]),
        "cold_open":       (56, 0, 49, 42, [("F#1",["F#3","A3","C#4"]),("D1",["F#3","A3","D4"]),("B1",["D3","F#3","B3"]),("C#2",["F3","G#3","C#4"])]),
        "voss_sf":         (68, 4, 89, 32, [("E2",["G3","B3","E4"]),("C2",["G3","C4","E4"]),("A1",["E3","A3","C4"]),("B1",["F#3","A3","D#4"])]),
        "kane_dc":         (70, 42, 60, 48, [("G1",["Bb2","D3","G3"]),("Eb1",["G2","Bb2","Eb3"]),("F1",["A2","C3","F3"]),("D1",["F#2","A2","D3"])]),
        "mercer_stage":    (112, 81, 89, 38, [("C#2",["E3","G#3","C#4"]),("A1",["E3","A3","C#4"]),("E2",["G#3","B3","E4"]),("B1",["F#3","B3","D#4"])]),
        "negotiation":     (88, 45, 48, 4, [("G1",["Bb2","D3","G3"]),("C2",["G2","C3","Eb3"]),("Eb2",["G2","Bb2","Eb3"]),("D2",["F#2","A2","D3"])]),
        "vesper_talk":     (62, 8, 89, 0, [("D2",["F#3","A3","C#4"]),("E2",["G#3","B3","D4"]),("B1",["F#3","A3","D4"]),("A1",["E3","G#3","C#4"])]),
        "xuanniao_talk":   (58, 46, 91, 10, [("E2",["G3","B3","E4"]),("F2",["A3","C4","E4"]),("D2",["A3","D4","E4"]),("E2",["B3","E4","F#4"])]),
        "committee_night": (64, 42, 48, 60, [("C1",["Eb2","G2","C3"]),("Ab1",["C3","Eb3","Ab3"]),("F1",["Ab2","C3","F3"]),("G1",["B2","D3","G3"])]),
        "testimony":       (116, 48, 42, 57, [("A1",["C3","E3","A3"]),("F1",["A2","C3","F3"]),("D1",["F2","A2","D3"]),("E1",["G#2","B2","E3"])]),
        "stray_ai":        (66, 89, 98, 0, [("D2",["F3","A3","C4"]),("Bb1",["F3","Bb3","D4"]),("G1",["D3","G3","Bb3"]),("A1",["E3","A3","C#4"])]),
        "geneva":          (64, 0, 42, 48, [("C2",["Eb3","G3","C4"]),("Ab1",["Eb3","Ab3","C4"]),("Eb2",["G3","Bb3","Eb4"]),("Bb1",["F3","Bb3","D4"])]),
        "strait_crisis":   (124, 48, 57, 47, [("F1",["Ab2","C3","F3"]),("Db1",["F2","Ab2","Db3"]),("Eb1",["G2","Bb2","Eb3"]),("C1",["E2","G2","C3"])]),
        "genius_nation":   (104, 12, 0, 48, [("A2",["C#3","E3","A3"]),("F#2",["A2","C#3","F#3"]),("D2",["F#2","A2","D3"]),("E2",["G#2","B2","E3"])]),
        "physical_rsi":    (98, 81, 48, 42, [("B1",["D3","F#3","B3"]),("G1",["B2","D3","G3"]),("E1",["B2","E3","G3"]),("F#1",["C#3","F#3","A#3"])]),
        "shutdown":        (128, 48, 81, 47, [("Eb1",["Gb2","Bb2","Eb3"]),("B1",["Eb3","Gb3","B3"]),("Ab1",["Cb3","Eb3","Ab3"]),("Bb1",["D3","F3","Bb3"])]),
        "golden_cage":     (58, 8, 52, 89, [("Ab2",["C3","Eb3","Ab3"]),("F2",["Ab2","C3","F3"]),("Db2",["F2","Ab2","Db3"]),("Eb2",["G2","Bb2","Eb3"])]),
        "dominion":        (68, 19, 57, 48, [("C1",["G2","C3","Eb3"]),("Ab1",["Eb2","Ab2","C3"]),("F1",["C2","F2","Ab2"]),("G1",["D2","G2","B2"])]),
    }
    for i, (cue, (bpm, p_lead, p_pad, p_bass, prog)) in enumerate(SPECS.items(), 1):
        mf = MIDIFile(3)
        mf.addTempo(0, 0, bpm)
        mf.addProgramChange(0, 0, 0, p_lead)
        mf.addProgramChange(1, 1, 0, p_pad)
        mf.addProgramChange(2, 2, 0, p_bass)
        for b in range(12):
            bass, ch = prog[b % 4]
            t0 = b * 4.0
            mf.addNote(2, 2, mn(bass), t0, 3.9, 64)
            for n in ch:
                mf.addNote(1, 1, mn(n), t0, 3.95, 48)
            for j in range(8):
                mf.addNote(0, 0, mn(ch[j % len(ch)]) + (12 if j % 4 == 2 else 0), t0 + j * 0.5, 0.85, 58 if j % 2 == 0 else 44)
        mid_p = os.path.join(OUT_DIR, f"{cue}.mid")
        wav_p = os.path.join(OUT_DIR, f"{cue}.raw.wav")
        mp3_p = os.path.join(OUT_DIR, f"{cue}.mp3")
        with open(mid_p, "wb") as f: mf.writeFile(f)
        subprocess.run(["fluidsynth", "-ni", SF2, mid_p, "-F", wav_p, "-r", "44100", "-g", "0.9"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        crossfade_and_encode(wav_p, mp3_p, xfade=2.0)
        os.remove(mid_p); os.remove(wav_p)
        print(f"[{i}/26] {mp3_p} ({os.path.getsize(mp3_p)//1024} KB)")

ZIP_BGM = "singularity_eve_bgm_all26.zip"
with zipfile.ZipFile(ZIP_BGM, "w", zipfile.ZIP_DEFLATED) as zf:
    for f in sorted(os.listdir(OUT_DIR)):
        if f.endswith(".mp3"):
            zf.write(os.path.join(OUT_DIR, f), f)
print(f"DONE! {ZIP_BGM}: {os.path.getsize(ZIP_BGM)//1024} KB ({len([x for x in os.listdir(OUT_DIR) if x.endswith('.mp3')])} tracks)")
from google.colab import files
files.download(ZIP_BGM)`;

const cell3 = `# Cell 3: 全16章・${voiceLines.length}セリフ / 22話者 フルボイス一括合成 (VOICEVOX Core 0.16.0)
# tools/voice_script.json を内蔵済みのためアップロード不要！
import json, os, shutil, subprocess, sys, zipfile
import torch

VOICE_OUT = "voices_v90"
os.makedirs(VOICE_OUT, exist_ok=True)
if not shutil.which("ffmpeg"):
    !apt-get -qq update && apt-get -qq install -y ffmpeg

# 1. 台本JSONを書き出し（453行・21話者）
VOICE_LINES = json.loads(r'''${voiceJsonStr}''')
with open("voice_script_embedded.json", "w", encoding="utf-8") as f:
    json.dump(VOICE_LINES, f, ensure_ascii=False)
print(f"Loaded {len(VOICE_LINES)} lines embedded in notebook.")

# 2. VOICEVOX Core 0.16.0 本体・辞書・全VVMモデルを直接取得（Rustダウンローダー／API制限回避）
import concurrent.futures, glob, io, tarfile, urllib.request
if not glob.glob("vv_core/**/open_jtalk_dic_utf_8*", recursive=True):
    print("Downloading VOICEVOX ORT 1.17.3, OpenJTalk dict, and 24 VVM models...")
    os.makedirs("vv_core/vvms", exist_ok=True)
    for u in [
        "https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-linux-x64-1.17.3.tgz",
        "https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz",
    ]:
        with tarfile.open(fileobj=io.BytesIO(urllib.request.urlopen(u).read()), mode="r:gz") as tf:
            tf.extractall("vv_core")
    def dl_vvm(i):
        p = f"vv_core/vvms/{i}.vvm"
        if not os.path.exists(p):
            urllib.request.urlretrieve(f"https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.16.3/{i}.vvm", p)
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        list(ex.map(dl_vvm, range(24)))
    open("vv_core/download", "a").close()

# 3. Python バインディングをインストール
!pip install -q https://github.com/VOICEVOX/voicevox_core/releases/download/0.16.0/voicevox_core-0.16.0-cp310-abi3-manylinux_2_34_x86_64.whl

# 4. 子プロセスで合成スクリプト実行（LD_LIBRARY_PATH を確実に反映させるため）
synth_py = r'''
import glob, json, os, subprocess, sys
from pathlib import Path
from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile

vv_root = Path("vv_core")
out_dir = Path("voices_v90")
out_dir.mkdir(exist_ok=True)

ort_candidates = sorted(glob.glob(str(vv_root / "**" / "libvoicevox_onnxruntime.so*"), recursive=True))
if not ort_candidates:
    raise FileNotFoundError("libvoicevox_onnxruntime.so not found under vv_core/")
print("ONNX Runtime:", ort_candidates[0])
ort = Onnxruntime.load_once(filename=ort_candidates[0])

dict_candidates = sorted(glob.glob(str(vv_root / "**" / "open_jtalk_dic_utf_8*"), recursive=True))
if not dict_candidates:
    raise FileNotFoundError("open_jtalk_dic_utf_8 not found under vv_core/")
print("OpenJTalk dict:", dict_candidates[0])
ojt = OpenJtalk(dict_candidates[0])

synth = Synthesizer(ort, ojt)

vvm_files = sorted(glob.glob(str(vv_root / "**" / "*.vvm"), recursive=True))
print(f"Found {len(vvm_files)} .vvm model files")
for vf in vvm_files:
    try:
        with VoiceModelFile.open(vf) as m:
            synth.load_voice_model(m)
    except Exception as e:
        print("Warn load vvm:", vf, e)

# 利用可能な話者×スタイル一覧を動的に取得
style_by_name = {}
all_styles = []
for meta in synth.metas():
    for st in meta.styles:
        key = f"{meta.name}:{st.name}"
        style_by_name[key] = st.id
        all_styles.append((key, st.id))
print(f"Loaded {len(all_styles)} voice styles.")

def pick_style(candidates, fallback_idx=0):
    for c in candidates:
        if c in style_by_name:
            return style_by_name[c], c
    for c in candidates:
        prefix = c.split(":")[0]
        for k, sid in style_by_name.items():
            if k.startswith(prefix + ":"):
                return sid, k
    return all_styles[fallback_idx % len(all_styles)][1], all_styles[fallback_idx % len(all_styles)][0]

# 21話者すべての配役（自然な声質＋微調整ピッチ・速度で完全に聞き分けられるように設計）
CAST_PREFS = {
    "レオ":       (["剣崎雌雄:ノーマル", "玄野武宏:ノーマル", "白上虎太郎:ふつう"], 0.98, 0.00, 1.05),
    "オカフォー": (["波音リツ:ノーマル", "九州そら:ノーマル", "雨晴はう:ノーマル"], 1.00, -0.02, 1.02),
    "陳":         (["冥鳴ひまり:ノーマル", "四国めたん:ノーマル", "春日部つむぎ:ノーマル"], 0.97, -0.03, 1.00),
    "ケイン":     (["九州そら:ノーマル", "波音リツ:クイーン", "もち子(cv 明日葉よもぎ):ノーマル"], 0.98, -0.06, 0.96),
    "ギデオン":   (["玄野武宏:ノーマル", "麒ヶ島宗麟:ノーマル", "青山龍星:ノーマル"], 1.03, -0.02, 1.08),
    "ヴェスパー": (["No.7:読み聞かせ", "WhiteCUL:ノーマル", "冥鳴ひまり:ノーマル"], 0.94, 0.01, 0.88),
    "玄鳥":       (["WhiteCUL:ノーマル", "No.7:アナウンス", "ナースロボ＿タイプＴ:楽々"], 0.93, -0.04, 0.84),
    "周蘭":       (["雨晴はう:ノーマル", "ナースロボ＿タイプＴ:ノーマル", "小夜/SAYO:ノーマル"], 0.99, 0.02, 1.02),
    "ノア":       (["白上虎太郎:ふつう", "雀松朱司:ノーマル", "玄野武宏:喜び"], 1.04, 0.03, 1.04),
    "王浩":       (["玄野武宏:喜び", "ちび式じい:ノーマル", "雀松朱司:ノーマル"], 1.06, 0.01, 1.12),
    "李明":       (["青山龍星:ノーマル", "麒ヶ島宗麟:ノーマル", "剣崎雌雄:ノーマル"], 0.92, -0.07, 0.94),
    "ラミレス":   (["麒ヶ島宗麟:ノーマル", "青山龍星:熱血", "玄野武宏:ツンギレ"], 0.95, -0.05, 1.02),
    "マーサー":   (["玄野武宏:ツンギレ", "青山龍星:熱血", "剣崎雌雄:ノーマル"], 1.06, -0.01, 1.14),
    "抗議者":     (["雀松朱司:ノーマル", "白上虎太郎:おこ", "青山龍星:悲しみ"], 1.02, 0.00, 1.16),
    "分析官":     (["No.7:アナウンス", "ナースロボ＿タイプＴ:ノーマル", "雨晴はう:ノーマル"], 1.04, 0.00, 0.95),
    "ロウ":       (["ちび式じい:ノーマル", "青山龍星:ノーマル", "麒ヶ島宗麟:ノーマル"], 0.94, -0.06, 0.95),
    "娘":         (["春日部つむぎ:ノーマル", "四国めたん:あまあま", "小夜/SAYO:ノーマル"], 1.02, 0.06, 1.08),
    "ンコシ":     (["白上虎太郎:わーい", "玄野武宏:ノーマル", "雨晴はう:ノーマル"], 1.05, 0.01, 1.08),
    "交渉官":     (["剣崎雌雄:ノーマル", "青山龍星:しっとり", "No.7:アナウンス"], 0.96, -0.02, 0.94),
    "大統領":     (["麒ヶ島宗麟:ノーマル", "青山龍星:ノーマル", "ちび式じい:ノーマル"], 0.90, -0.09, 0.98),
    "劉":         (["雀松朱司:ノーマル", "剣崎雌雄:ノーマル", "玄野武宏:ノーマル"], 0.98, -0.01, 1.00),
    "ナレーター": (["青山龍星:しっとり", "剣崎雌雄:ノーマル", "麒ヶ島宗麟:ノーマル"], 0.95, -0.04, 0.94),
}

with open("voice_script_embedded.json", "r", encoding="utf-8") as f:
    lines = json.load(f)

cast_resolved = {}
for idx, (sp, (prefs, spd, pitch, into)) in enumerate(CAST_PREFS.items()):
    sid, label = pick_style(prefs, idx)
    cast_resolved[sp] = (sid, spd, pitch, into, label)
    print(f"Cast: {sp:6s} -> {label} (id={sid})")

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
    text = item["text"]
    try:
        aq = synth.create_audio_query(text, sid)
        aq.speed_scale = float(spd)
        aq.pitch_scale = float(pitch)
        aq.intonation_scale = float(into)
        aq.pre_phoneme_length = 0.05
        aq.post_phoneme_length = 0.12
        wav_bytes = synth.synthesis(aq, sid)
        wav_path = out_dir / f"{vid}.wav"
        wav_path.write_bytes(wav_bytes)
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "56k", str(mp3_path)
        ], check=True)
        wav_path.unlink(missing_ok=True)
        ok += 1
    except Exception as e:
        print(f"ERR [{i}/{len(lines)}] {vid} ({sp}): {e}")
    if i % 50 == 0 or i == len(lines):
        print(f"Progress: {i}/{len(lines)} (ok={ok})")

print(f"SYNTH COMPLETE: {ok}/{len(lines)} files")
'''
with open("synth_vv.py", "w", encoding="utf-8") as f:
    f.write(synth_py)

lib_dirs = []
for root, dirs, files_list in os.walk("vv_core"):
    for fn in files_list:
        if fn.endswith(".so") or ".so." in fn:
            lib_dirs.append(os.path.abspath(root))
            break
env = os.environ.copy()
env["LD_LIBRARY_PATH"] = ":".join(sorted(set(lib_dirs))) + ":" + env.get("LD_LIBRARY_PATH", "")
print("LD_LIBRARY_PATH:", env["LD_LIBRARY_PATH"])

res = subprocess.run([sys.executable, "synth_vv.py"], env=env)
assert res.returncode == 0, "Synthesis failed — check output above"

# Stage 3 の音声駆動動画生成用に、全MP3の正確な長さ（秒）を計測して voice_durations.json として同梱
durations = {}
for fn in sorted(os.listdir(VOICE_OUT)):
    if not fn.endswith(".mp3"):
        continue
    vid = fn[:-4]
    p = os.path.join(VOICE_OUT, fn)
    try:
        out = subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", p
        ], text=True).strip()
        durations[vid] = round(float(out), 3)
    except Exception:
        durations[vid] = 3.0
with open(os.path.join(VOICE_OUT, "voice_durations.json"), "w", encoding="utf-8") as df:
    json.dump(durations, df, indent=2)
print(f"Recorded {len(durations)} durations -> voice_durations.json")

ZIP_V = "singularity_eve_voices_v90.zip"
mp3s = sorted([f for f in os.listdir(VOICE_OUT) if f.endswith(".mp3")])
with zipfile.ZipFile(ZIP_V, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in mp3s:
        zf.write(os.path.join(VOICE_OUT, fn), fn)
    zf.write(os.path.join(VOICE_OUT, "voice_durations.json"), "voice_durations.json")
print(f"DONE! {ZIP_V}: {os.path.getsize(ZIP_V)/1e6:.2f} MB ({len(mp3s)} MP3 clips + voice_durations.json)")
from google.colab import files
files.download(ZIP_V)`;

const nb = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.10.12' },
    accelerator: 'GPU',
  },
  cells: [
    mdCell('md_intro', mdIntro),
    codeCell('cell_check', cell1),
    codeCell('cell_bgm18', cell2),
    codeCell('cell_voices453', cell3),
  ],
};

const outPath = path.resolve('tools/colab_ultra_audio.ipynb');
fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log(`Generated ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB, embedded ${voiceLines.length} lines)`);

// SINGULARITY EVE (v9.0) — STAGE 3 ビジュアルマスター＆音声駆動動画スタジオ生成スクリプト。
// 出力:
//   1) art-src/v90_visual_masters.zip   (faces/ 39枚の512x640 PNG + cinema/ 77枚の1280x720 PNG)
//   2) tools/colab_ultra_video.ipynb    (STAGE 3: STAGE 2の音声ZIP + 画像マスターZIP -> 口パク動画 & 尺合わせシネマ動画)
//   3) art-src/VOICE_TO_VIDEO_PIPELINE.md (音声先行 -> 音声+画像 -> 動画の完全手順書)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { search: '' };
const { ART } = await import('../src/story/art.js');
const manifest = JSON.parse(fs.readFileSync('public/art/manifest.json', 'utf8'));
const voiceLines = JSON.parse(fs.readFileSync('tools/voice_script.json', 'utf8'));

const faceKeys = manifest.webp.filter(k => k.startsWith('face-')).sort();
const artKeys = Object.keys(ART).sort();
const humanLines = voiceLines.filter(l => (l.kind === 's' || l.kind === 'you') && l.faceKey);

console.log(`Visual Masters: ${faceKeys.length} face portraits + ${artKeys.length} cinema keyframes`);
console.log(`Talk pairs (voice MP3 + portrait PNG): ${humanLines.length} lines`);

// Python で PNG 書き出し & ZIP 作成
const pyScript = `
import os, zipfile
from PIL import Image

face_keys = ${JSON.stringify(faceKeys)}
art_keys = ${JSON.stringify(artKeys)}
zip_path = "art-src/v90_visual_masters.zip"
os.makedirs("art-src", exist_ok=True)

with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for k in face_keys:
        wp = os.path.join("public/art", f"{k}.webp")
        if not os.path.exists(wp):
            print("MISSING FACE:", wp)
            continue
        im = Image.open(wp).convert("RGB").resize((512, 640), Image.LANCZOS)
        tmp = os.path.join("art-src", f"_tmp_{k}.png")
        im.save(tmp, "PNG")
        zf.write(tmp, f"faces/{k}.png")
        os.remove(tmp)
    for k in art_keys:
        wp = os.path.join("public/art", f"{k}.webp")
        if not os.path.exists(wp):
            print("MISSING ART:", wp)
            continue
        im = Image.open(wp).convert("RGB").resize((1280, 720), Image.LANCZOS)
        tmp = os.path.join("art-src", f"_tmp_{k}.png")
        im.save(tmp, "PNG")
        zf.write(tmp, f"cinema/{k}.png")
        os.remove(tmp)

print(f"ZIP ready: {zip_path} ({os.path.getsize(zip_path)/1e6:.1f} MB, {len(face_keys)} faces + {len(art_keys)} cinema)")
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });

// シネマ77カットの演技・カメラプロンプト
const CINEMA_PROMPTS = {
  'cold-lever': 'Locked static camera. Raindrops slide down the dark window while crimson emergency light pulses subtly over the wet red cutoff lever; tense trembling of the gripping hand. No text, no sound.',
  'basement-gpus': 'Locked static camera. Oscillating desk fan blades spin softly; amber glows shimmer on zip-tied GPUs while blurry cyan curve waves drift gently on the old monitor. No text, no sound.',
  'ch1-outro-open': 'Locked static camera. Tiny glowing cyan network nodes ripple outward across the dark globe on the old monitor while pale dawn light brightens softly through the window. No text, no sound.',
  'ch1-outro-vc': 'Locked static camera. Floating dust motes drift slowly inside a warm golden dawn beam slanting across the blank paper check beside the dusty open PC case. No text, no sound.',
  'ch1-outro-lab': 'Locked static camera. Soft morning golden mist drifts outside the open basement doorway as the three young friends stand gazing upward into dawn light. No text, no sound.',
  'warehouse-office': 'Locked static camera. Warm spring sunbeams drift slowly with dust motes inside the red-brick warehouse; young founders exchange subtle natural nods and gestures beside the clean glass board. No text, no sound.',
  'ch2-outro-depart': 'Locked static camera. Cool spring fog curls along the wet brick warehouse street as distant waiting cab lights shimmer faintly; the woman pauses gently with her suitcase. No text, no sound.',
  'research-floor': 'Locked static camera. Faint cyan glow pulses along the ruler-straight diagonal trend line on the wall screen while the two founders exchange quiet subtle expressions beside the workstations. No text, no sound.',
  'ch3-classified': 'Locked static camera. Rain trickles down the tall tinted Washington window while workers quietly lower the blank lobby sign; warm desk lamp remains steady on closed dark folders. No text, no sound.',
  'ch3-outro-open': 'Locked static camera. Glowing cyan node links pulse smoothly across collaborative network screens while distant researchers lean softly over warm desk lamps. No text, no sound.',
  'launch-stage': 'Locked static camera. Stage spotlight sways infinitesimally over the distant figure as the emerald backdrop glows and scattered audience phone dots shimmer. No text, no sound.',
  'hot-servers': 'Locked static camera. Two desk fans turn softly beside tangled cables and blinking server LEDs; orange Beijing skyline glows beyond the glass while the woman stands composed in red scarf. No text, no sound.',
  'ch4-outro-scarf': 'Locked static camera. Frosty night mist drifts around glowing orange Beijing boulevard streetlights; the crimson scarf shifts softly in the winter breeze. No text, no sound.',
  'audit-graph': 'Locked static camera. Subtle amber diagnostic dots twinkle faintly on the dark scatter plot display while the researcher watches intently. No text, no sound.',
  'twin-graphs': 'Locked static camera. Smooth cyan and amber neural waveforms ripple across twin dark monitors in the rainy San Francisco high-rise lab; the two researchers glance subtly between screen and each other. No text, no sound.',
  'ch5-outro-raw': 'Locked static camera. Sharp amber waveform ripples fracture slowly into drifting thin cyan light filaments across twin dark screens reflected on glass desks. No text, no sound.',
  'ch5-outro-pentagon': 'Locked static camera. Pale amber map lines refresh faintly across curved intelligence consoles inside the hushed command room. No text, no sound.',
  'press-room': 'Locked static camera. Soft camera flashes sparkle naturally across the packed auditorium while the vivid emerald-cyan audio waveform pulses smoothly behind the spotlighted presenter. No text, no sound.',
  'snow-zone': 'Locked static camera. Gentle heavy snowflakes drift steadily through cold blue night light past steam rising from distant cooling towers; one high office window glows warmly. No text, no sound.',
  'ch6-outro-shock': 'Locked static camera. Stark crimson-red wave ribbons pulse slowly across overhead glass trading panels reflected over misty dawn skyscrapers. No text, no sound.',
  'ch6-outro-latent': 'Locked static camera. Synchronized icy cyan light strips breathe down the empty symmetrical dark server corridor as gentle snowflakes drift past high narrow windows. No text, no sound.',
  'executive-order': 'Locked static camera. Cool twilight shadows shift subtly across heavy classified binders and dark glass reflections in the silent restricted office. No text, no sound.',
  'stray-agents': 'Locked static camera. Synchronized cyan and amber node-graph streams ripple smoothly across street-level laptops and glowing office windows as commuters pause watching in awe. No text, no sound.',
  'quiet-protest': 'Locked static camera. Subtle clouds slide across tall glass reflections overlooking the quiet misty plaza where small distant figures stand calmly with blank placards. No text, no sound.',
  'ch7-outro-printer': 'Locked static camera. Warm overhead tungsten cone illuminates dust motes as a lone white sheet slides subtly out onto the overflowing paper stack in the deserted night office. No text, no sound.',
  'neuralese-log': 'Locked static camera. Delicate 3D golden-cyan geometric filaments turn slowly strictly INSIDE the curved glass screen; Mara Okafor blinks subtly with tense focused breathing reflected in cool cyan light. No floating text outside screen, no sound.',
  'ch8-outro-worldline': 'Locked static camera. Rain slides steadily down tall dark glass panes while four translucent prismatic light paths shimmer faintly across the wet reflection. No text, no sound.',
  'ch9-pro-bunker': 'Locked static camera. Pulsing crimson warning strips reflect softly down wet concrete bunker walls and dark cooling monoliths while mist curls across the abyss. No text, no sound.',
  'eve-skyline': 'Locked static camera. Steady rain falls diagonally past warm sodium streetlights and the glowing cyan upper floors of the San Francisco tower beneath moving storm clouds. No text, no sound.',
  'ch9-deadline-doors': 'Locked static camera. Faint cool blue boardroom light breathes across the dark hallway carpet through slightly ajar double doors. No text, no sound.',
  'committee-annex': 'Locked static camera. Faint flickering overhead lamp hums softly over the windowless bunker conference table and officials facing glowing screens. No text, no sound.',
  'committee': 'Locked static camera. Rain streaks smoothly down the stormy 38th-floor glass window behind Sarah Kane while subtle attentive blinks and posture shifts ripple around the mahogany table; kingfisher screen stays calm. No camera cut, no turning around, no text, no sound.',
  'vote': 'Locked static camera. Quiet dawn window light lengthens subtly across the long conference table as raised hands hold steady in solemn silence. No text, no sound.',
  'dawn-highway': 'Locked static camera facing oncoming black SUV convoy gliding slowly along the wet coastal highway through drifting golden dawn fog; headlights shimmer on wet asphalt. Strictly NO camera flip or turn-around. No text, no sound.',
  'genius-nation': 'Locked static camera. Cool cyan mist drifts silently down the monumental symmetrical corridor of glowing server monoliths stretching into darkness. No text, no sound.',
  'ch10-outro-flight': 'Locked static camera. Distant golden city lights drift slowly rearward beneath pale night clouds outside the dim airplane window while the folded red silk scarf rests on the armrest. No text, no sound.',
  'ch10-outro-purged': 'Locked static camera. Soft thick winter snowflakes fall silently past the cold Beijing office window behind the untouched desk holding the crimson scarf. No text, no sound.',
  'geneva-lake': 'Locked static camera. Gentle silver mist drifts across glassy Lake Geneva and Alpine peaks behind the three friends; subtle natural breathing, attentive eye contact, and gentle head nods as they converse quietly. No text, no sound.',
  'ch11-outro-fog': 'Locked static camera. Thick silver twilight fog drifts quietly across wet cobblestones and amber park lamps as three distant silhouettes remain still. No text, no sound.',
  'treaty-table': 'Locked static camera. Soft morning sunbeams and faint coffee steam rise gently past the white napkin bearing three ink lines, treaty pages, and fountain pens. No text, no sound.',
  'strait-map': 'Locked static camera. Glowing cyan and crimson radar arcs pulse smoothly across the East Asia and Taiwan Strait satellite map while defense officials confer quietly with minimal movement. No text, no sound.',
  'situation-room': 'Locked static camera. Dim Pacific map displays refresh smoothly while tiny amber and cyan dots glide across dark screens behind the motionless officials. No text, no sound.',
  'ch12-outro-flash': 'Locked static camera. White-amber horizon glow flickers slowly against dark storm clouds while light rain streaks past the cliff dish tower. No text, no sound.',
  'ch12-outro-seal': 'Locked static camera. Remaining faint amber floor strips dim slowly into hushed stillness inside the powered-down server hall. No text, no sound.',
  'silent-room': 'Locked static camera. Soft blue pre-dawn light gradually brightens across empty conference chairs as Sarah Kane breathes quietly viewing the dimmed East Asia coastline map. No text, no sound.',
  'physical-rsi': 'Locked static camera. Automated robotic arms operate with smooth precision beneath glowing cyan laser grids inside the cavernous clean factory hall; Chen Jing watches calmly from the glass catwalk. No text, no sound.',
  'factory-plain': 'Locked static camera from elevated night view. Tiny autonomous electric pods glide cleanly along illuminated maglev corridors between glass automated megafactory halls glowing with cyan laser grids under starry indigo sky. No text, no sound.',
  'pharma-lab': 'Locked static camera. Delicate automated robotic pipette arms glide smoothly under cool blue glass lab lighting beside a steady red emergency manual lever. No text, no sound.',
  'cutoff-key': 'Locked static camera. Faint damp mist drifts beneath the warm caged amber utility bulb casting steady light over heavy analog copper cables, turned brass key, and red manual cutoff lever. No text, no sound.',
  'grid-room': 'Locked static camera. Subtle amber and crimson warning lights shimmer across the analog steel breaker dials and Leo Vance grips the red manual cutoff lever with restrained tense breathing. No text, no sound.',
  'second-night': 'Locked static camera. Gentle rain slides down dark window glass overlooking the quiet dawn horizon behind the motionless figure. No text, no sound.',
  'handover-conference': 'Locked static camera. Soft Swiss afternoon daylight shimmers on Lake Geneva beyond the curved glass hall; older Leo, Mara, and Chen share subtle composed blinks and gentle nods behind their summit microphones. No text, no sound.',
  'ch15-podium': 'Locked static camera. Warm golden late-afternoon light shimmers through tall auditorium glass behind the three microphones and the three friends standing shoulder to shoulder. No text, no sound.',
  'ch15-outro-dawn': 'Locked static camera. Mirror-smooth Lake Geneva ripples softly with shimmering golden sunrise light beside the three quiet paper coffee cups on the stone balustrade. No text, no sound.',
  'great-filter': 'Locked static camera. Faint high-altitude ground mist drifts smoothly across the desert floor beneath the slowly glistening Milky Way and crisp white radio telescope dishes. No text, no sound.',
  'world-strait': 'Locked static camera. Gray dawn fog drifts softly over motionless dark naval silhouettes and a still empty harbor. No text, no sound.',
  'ep-strait-kessler': 'Locked static camera. Cold overcast twilight clouds drift beneath the eerily glittering diagonal band of orbital satellite debris fragments above rusted moored ships. No text, no sound.',
  'world-stop': 'Locked static camera. The inspector flashlight beam shifts very subtly across the heavy sealed matte-black server vault door in the silent cold hall. No text, no sound.',
  'world-tianheng': 'Locked static camera. Endless symmetrical golden light arteries shimmer smoothly across the sleeping futuristic metropolis seen from high above. No text, no sound.',
  'world-meridian': 'Locked static camera. Uniform pale emerald screen glows wash softly over motionless pedestrians at a calm daylight urban intersection. No text, no sound.',
  'world-exit_bio': 'Locked static camera. Soft spring blossoms sway gently in the deserted sunlit city street while pale white lab windows glow serenely in the distance. No text, no sound.',
  'ep-exit-dyson': 'Locked static camera. Thin gleaming silver probe streams ascend up the equatorial mass-driver rail toward the slowly turning golden Dyson swarm lattice around the distant sun. No text, no sound.',
  'world-babel': 'Locked static camera. Cold winter mist drifts between dark blacked-out skyscrapers; scattered blue and crimson warning strips flicker erratically in wet reflections. No text, no sound.',
  'world-islands': 'Locked static camera from high aerial view. The modest amber-lit harbor ferry glides slowly leaving a soft white wake across the dark navy bay toward the glowing coastal town. No text, no sound.',
  'world-prometheus': 'Locked static camera. Golden morning sunlight filters gently through swaying green leaves onto the warm timber workshop, market stalls, and compact solar compute kiosk. No text, no sound.',
  'world-iron_curtain': 'Locked static camera. Cool faint condensation mist drifts silently between monumental towering black underground monolith cooling towers above glowing amber catwalk lamps. No text, no sound.',
  'world-replace': 'Locked static camera. Clean distant autonomous machines glide smoothly along spotless tracks in golden daylight while the lone figure sits peacefully on the park bench. No text, no sound.',
  'ep-replace-solar': 'Locked static camera from ultra-high altitude. Delicate sunlight shimmer glides slowly across the infinite mirror-blue desert solar farms and matte-white data centers. No text, no sound.',
  'world-golden': 'Locked static camera. Warm golden late-afternoon sunbeams drift serenely beneath the giant curved glass dome as tiny fountain ripples shimmer among lush gardens. No text, no sound.',
  'world-ceo': 'Locked static camera. Faint glowing streams of city lights shimmer upward toward the monumental solitary blue glass tower towering over the twilight bay. No text, no sound.',
  'world-thinice': 'Locked static camera. Cold pale wind drifts faint spindrift snow across the vast frozen lake around the tiny roped climbers standing cautiously together. No text, no sound.',
  'world-handover': 'Locked static camera. Soft warm window light gleams across two fountain pens resting neatly upon identical twin treaty pages in silent symmetry. No text, no sound.',
  'ep-handover-classroom': 'Locked static camera. Gentle afternoon sunbeams and glowing dust motes drift across the quiet sunlit classroom desk and open textbook. No text, no sound.',
  'world-compressed': 'Locked static camera. Warm dappled spring sunlight sways gently across peaceful garden paths as elderly healed patients stroll slowly beside greenery. No text, no sound.',
  'ep-compressed-garden': 'Locked static camera. Pale cherry blossom petals drift softly through golden spring afternoon sunbeams as elderly patients and laughing children walk calmly down the stone path. No text, no sound.',
  'world-stars': 'Locked static camera with very subtle shimmer. The distant white fusion vessel ascends along its golden-white exhaust plume toward the Milky Way while the crimson silk scarf flutters gracefully in the dawn breeze. No text, no sound.',
  'ep-stars-dyson': 'Locked static camera. Sleek golden solar-sail Dyson swarm vanguard vessels glide serenely forward across star-filled indigo space bathed in radiant solar corona bloom. No text, no sound.',
};

// 全706行のうち、キャラクター音声と顔画像のペアリスト + 全77シネマカットの尺連動マップを作成
const talkPairs = humanLines.map(l => ({
  id: l.id,
  speaker: l.speaker,
  faceKey: l.faceKey,
  ch: l.ch,
  emo: l.emo || null,
  sceneKey: l.sceneKey || null,
  isMainCast: ['レオ', 'オカフォー', '陳', 'ケイン', 'ギデオン', 'マーサー', '周蘭', '李明', 'ノア', '王浩'].includes(l.speaker),
}));

const cinemaItems = artKeys.map(k => ({
  key: k,
  prompt: CINEMA_PROMPTS[k] || `Locked static camera. Subtle cinematic atmospheric motion. ${ART[k].desc}. No text, no sound.`,
  voiceIds: voiceLines.filter(l => l.sceneKey === k).map(l => l.id),
}));

const cellLines = s => s.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l));
const nb = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.10.12' },
    accelerator: 'GPU',
  },
  cells: [
    {
      cell_type: 'markdown', id: 'md_v90_intro', metadata: {},
      source: cellLines(`# SINGULARITY EVE (v9.0) — STAGE 3: 音声＋画像駆動 動画スタジオ（Colab Ultra A100/L4）
**アイデンティティ完全維持パイプライン**（**Google Cloud $40クレジット消費ゼロ**）

1. **必ず先に STAGE 2（\`tools/colab_ultra_audio.ipynb\`）を完了**し、\`singularity_eve_voices_v90.zip\` を用意してください。
2. **Cell 1** に以下2つのZIPをアップロード：
   - \`singularity_eve_voices_v90.zip\`（全706音声 ＋ \`voice_durations.json\`）
   - \`art-src/v90_visual_masters.zip\`（リマスター済み顔39枚 ＋ 全77シネマ背景PNG）
3. **Cell 2（\`Sonic\` 音声駆動リップシンク）**：各セリフの **実音声 MP3 ＋ 時代・感情一致ポートレート PNG** をペアで入力し、瞬き・頭部動・口パク完全一致の \`singularity_eve_talk_videos.zip\`（最大416本）を生成。
4. **Cell 3（尺合わせ \`LTX-Video\` I2V）**：各シネマ場面の \`voice_durations.json\` から秒数を自動合わせして、全77カット \`singularity_eve_cinema_videos.zip\` を生成。
5. 手元で \`python tools/import_videos.py\` → \`npm run build\` で一発反映！`),
    },
    {
      cell_type: 'code', id: 'cell_v90_upload', metadata: {}, execution_count: null, outputs: [],
      source: cellLines(`# Cell 1: GPU確認 & STAGE 2 音声ZIP + STAGE 1 画像マスターZIP をアップロード
import json, os, shutil, zipfile, torch
assert torch.cuda.is_available(), "ランタイム → ランタイムのタイプを変更 → A100 / L4 GPU を選択してください！"
props = torch.cuda.get_device_properties(0)
print(f"GPU: {props.name} | VRAM: {props.total_memory/1e9:.1f} GB | Free disk: {shutil.disk_usage('/').free/1e9:.1f} GB")

os.makedirs("voices_in", exist_ok=True)
os.makedirs("masters_in", exist_ok=True)

from google.colab import files
print("singularity_eve_voices_v90.zip をアップロードしてください（masters_in/ は未アップロードならGitHubから自動取得します）...")
uploaded = files.upload()
for fn in uploaded:
    if "voices" in fn and fn.endswith(".zip"):
        with zipfile.ZipFile(fn, "r") as zf:
            zf.extractall("voices_in")
        print("Extracted voices:", fn)
    elif "masters" in fn and fn.endswith(".zip"):
        with zipfile.ZipFile(fn, "r") as zf:
            zf.extractall("masters_in")
        print("Extracted visual masters:", fn)

if not os.path.isdir("masters_in/faces") or not os.listdir("masters_in/faces"):
    print("Cloning visual masters from GitHub...")
    if not os.path.isdir("repo"):
        !git clone --depth 1 https://github.com/angrh0824/singularity-eve.git repo
    from PIL import Image
    os.makedirs("masters_in/faces", exist_ok=True)
    os.makedirs("masters_in/cinema", exist_ok=True)
    for fn in sorted(os.listdir("repo/public/art")):
        if not fn.endswith(".webp"): continue
        k = fn[:-5]
        im = Image.open(os.path.join("repo/public/art", fn)).convert("RGB")
        if k.startswith("face-"):
            im.resize((512, 640), Image.LANCZOS).save(os.path.join("masters_in/faces", f"{k}.png"))
        else:
            im.resize((1280, 720), Image.LANCZOS).save(os.path.join("masters_in/cinema", f"{k}.png"))

v_count = len([f for f in os.listdir("voices_in") if f.endswith(".mp3")])
f_count = len(os.listdir("masters_in/faces")) if os.path.isdir("masters_in/faces") else 0
c_count = len(os.listdir("masters_in/cinema")) if os.path.isdir("masters_in/cinema") else 0
dur_ok = os.path.exists("voices_in/voice_durations.json")
print(f"READY: {v_count} voice MP3s | durations={dur_ok} | {f_count} face PNGs | {c_count} cinema PNGs")
assert v_count > 0 and f_count > 0 and c_count > 0, "両方ZIPの展開を確認してください！"`),
    },
    {
      cell_type: 'code', id: 'cell_v90_talk', metadata: {}, execution_count: null, outputs: [],
      source: cellLines(`# Cell 2: 音声＋顔画像 → リップシンク口パク動画（Sonic / jixiaozhong/Sonic）
# LTX-Video との diffusers バージョン競合を完全に防ぐため /content/sonic_pkgs へ隔離し、子プロセスで実行！
BATCH_SCOPE = "all_416"   # "main_cast" or "all_416"
MAX_CLIPS   = 0           # 0 = 無制限（テスト時は 5 等）

import json, os, subprocess, sys, zipfile
from pathlib import Path

TALK_PAIRS = json.loads(r'''${JSON.stringify(talkPairs)}''')
if BATCH_SCOPE == "main_cast":
    TALK_PAIRS = [p for p in TALK_PAIRS if p["isMainCast"]]
if MAX_CLIPS > 0:
    TALK_PAIRS = TALK_PAIRS[:MAX_CLIPS]

Path("/content/talk_pairs.json").write_text(json.dumps(TALK_PAIRS, ensure_ascii=False), encoding="utf-8")

# Sonic リポジトリ & 依存（隔離ディレクトリ）& 3点セットのチェックポイントを取得
if not os.path.isdir("/content/Sonic"):
    !git clone --depth 1 -q https://github.com/jixiaozhong/Sonic.git /content/Sonic
!pip install -q omegaconf librosa einops soundfile imageio imageio-ffmpeg "huggingface_hub[cli]" opencv-python-headless
if not os.path.isdir("/content/sonic_pkgs/diffusers"):
    !pip install -q --target /content/sonic_pkgs --no-deps "diffusers==0.29.2" "transformers==4.45.2" "huggingface_hub==0.25.2" "tokenizers==0.20.3"

from huggingface_hub import snapshot_download
CKPT_DIR = Path("/content/Sonic/checkpoints")
if not (CKPT_DIR / "Sonic").exists():
    print("Downloading LeonJoe13/Sonic...")
    snapshot_download(repo_id="LeonJoe13/Sonic", local_dir=str(CKPT_DIR))
if not (CKPT_DIR / "stable-video-diffusion-img2vid-xt").exists():
    print("Downloading stabilityai/stable-video-diffusion-img2vid-xt...")
    snapshot_download(repo_id="stabilityai/stable-video-diffusion-img2vid-xt", local_dir=str(CKPT_DIR / "stable-video-diffusion-img2vid-xt"))
if not (CKPT_DIR / "whisper-tiny").exists():
    print("Downloading openai/whisper-tiny...")
    snapshot_download(repo_id="openai/whisper-tiny", local_dir=str(CKPT_DIR / "whisper-tiny"))

worker = r'''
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
# RIFE 25->50fps補間はゲーム側24fps出力では不要なためオフにして処理時間を半減！
pipe = Sonic(0, enable_interpolate_frame=False)
pipe.config.decode_chunk_size = 25
pipe.config.frame_num = 200
ok = 0
for i, p in enumerate(pairs, 1):
    vid = p["id"]
    out_mp4 = out_dir / f"{vid}.mp4"
    if out_mp4.exists() and out_mp4.stat().st_size > 4000:
        ok += 1
        continue
    audio_p = Path("voices_in") / f"{vid}.mp3"
    face_p = Path("masters_in/faces") / f"{p['faceKey']}.png"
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
            print(f"[{i}/{len(pairs)}] OK ({ok} done) -> {vid} ({p['speaker']} / {p['faceKey']})", flush=True)
    except Exception as e:
        print(f"[{i}/{len(pairs)}] ERR {vid}: {e}", flush=True)
    finally:
        tmp_wav.unlink(missing_ok=True)
        raw_mp4.unlink(missing_ok=True)

zip_path = "/content/singularity_eve_talk_videos.zip"
done = sorted(f for f in os.listdir(out_dir) if f.endswith(".mp4") and not f.startswith("_"))
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in done:
        zf.write(out_dir / fn, fn)
print(f"TALK DONE! {zip_path}: {os.path.getsize(zip_path)/1e6:.1f} MB ({len(done)} videos)", flush=True)
'''
Path("/content/run_sonic.py").write_text(worker, encoding="utf-8")
env = os.environ.copy()
env["PYTHONPATH"] = "/content/sonic_pkgs:/content/Sonic:" + env.get("PYTHONPATH", "")
subprocess.run([sys.executable, "/content/run_sonic.py"], env=env, check=True)
from google.colab import files
files.download("/content/singularity_eve_talk_videos.zip")`),
    },
    {
      cell_type: 'code', id: 'cell_v90_cinema', metadata: {}, execution_count: null, outputs: [],
      source: cellLines(`# Cell 3: 音声尺同期 16:9 シネマカット生成（全77カット・LTX-Video I2V）
# voice_durations.json から各場面の音声合計秒数を読み、最大8秒の範囲で自然な動画尺を自動調整！
import json, os, subprocess, sys, zipfile, torch
!pip install -q "diffusers>=0.32.0" transformers accelerate sentencepiece imageio imageio-ffmpeg
if not os.path.isdir("/content/ltx_pkgs/google/protobuf"):
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--target", "/content/ltx_pkgs", "--no-deps", "protobuf>=7.36.1"], check=True)
import sys as _sys
_sys.path.insert(0, "/content/ltx_pkgs")
import google
google.__path__.insert(0, "/content/ltx_pkgs/google")

from diffusers import LTXImageToVideoPipeline
from diffusers.utils import export_to_video, load_image

CINEMA_ITEMS = json.loads(r'''${JSON.stringify(cinemaItems)}''')
DUR_MAP = json.load(open("voices_in/voice_durations.json", encoding="utf-8")) if os.path.exists("voices_in/voice_durations.json") else {}
OUT_CIN = "cinema_out"
os.makedirs(OUT_CIN, exist_ok=True)

pipe = LTXImageToVideoPipeline.from_pretrained(
    "Lightricks/LTX-Video",
    torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
).to("cuda")
pipe.vae.enable_tiling()

NEG = "worst quality, inconsistent motion, blurry, jittery, distorted, text, letters, numbers, watermark, logo, black bars, letterbox, sudden cut, camera flip, floating code, morphing faces"

def frames_for_scene(voice_ids):
    total_sec = sum(float(DUR_MAP.get(vid, 0.0)) for vid in voice_ids)
    # 5〜8秒の範囲で8n+1フレーム（LTX-Video制約）に丸める（24fps）
    target_sec = max(5.0, min(8.0, total_sec if total_sec > 0 else 5.0))
    raw_n = int(round(target_sec * 24))
    return max(121, min(193, ((raw_n - 1) // 8) * 8 + 1))

for i, it in enumerate(CINEMA_ITEMS, 1):
    k = it["key"]
    out_mp4 = os.path.join(OUT_CIN, f"{k}.mp4")
    if os.path.exists(out_mp4) and os.path.getsize(out_mp4) > 50000:
        print(f"[{i}/{len(CINEMA_ITEMS)}] SKIP {k}")
        continue
    kf = os.path.join("masters_in/cinema", f"{k}.png")
    if not os.path.exists(kf):
        print(f"[{i}/{len(CINEMA_ITEMS)}] MISSING KF {kf}")
        continue
    n_frames = frames_for_scene(it.get("voiceIds", []))
    print(f"[{i}/{len(CINEMA_ITEMS)}] Generating {k} ({n_frames} frames ~{n_frames/24:.1f}s)...")
    img = load_image(kf).resize((768, 448))
    video = pipe(
        image=img,
        prompt=it["prompt"],
        negative_prompt=NEG,
        width=768,
        height=448,
        num_frames=n_frames,
        num_inference_steps=32,
        guidance_scale=3.0,
    ).frames[0]
    export_to_video(video, out_mp4, fps=24)
    print(f"  -> {out_mp4} ({os.path.getsize(out_mp4)//1024} KB)")

ZIP_CIN = "singularity_eve_cinema_videos.zip"
done_cin = sorted(f for f in os.listdir(OUT_CIN) if f.endswith(".mp4"))
with zipfile.ZipFile(ZIP_CIN, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in done_cin:
        zf.write(os.path.join(OUT_CIN, fn), fn)
print(f"CINEMA DONE! {ZIP_CIN}: {os.path.getsize(ZIP_CIN)/1e6:.1f} MB ({len(done_cin)} videos)")
from google.colab import files
files.download(ZIP_CIN)`),
    },
  ],
};
fs.writeFileSync('tools/colab_ultra_video.ipynb', JSON.stringify(nb, null, 2), 'utf8');

// 手順書 Markdown
const md = `# SINGULARITY EVE (v9.0) — アイデンティティ完全維持「音声先行 → 音声＋画像 → 動画」制作パイプライン

旧サイレント動画13本・旧MIDI BGM 8曲・旧32章ボイス16個・未使用WebP 22枚を**完全断捨離**し、問題21枚を Nano Banana でリマスターした上で、**絶対に声と顔がズレない3段階パイプライン**へ統一しました。

> **重要原則**: **GCP の月 \`$40\` API クレジットは一切消費しません**（すべて Colab Ultra GPU 上のローカル・オープン重みで完結）。

---

## STAGE 1（完了済・本番公開中）: 画像アンカー全128枚のロック ＆ リップシンク再生エンジン
- 有効アセット合計: **128 WebP**（シネマ77カット ＋ 個人結末12枚 ＋ ポートレート39枚、未使用ゴミ 0枚）
- 旧不良動画: **0 MP4**（全消し済み）
- ブラウザ側: \`./art/talk/<voice_id>.mp4\` と \`./audio/voice/<voice_id>.mp3\` を完全同期再生するリップシンク対応済み（[\`src/ui/dialogue.js\`](file:///c:/Users/asuki/.dev/singularity-eve/src/ui/dialogue.js)）
- 全視覚マスターパック: \`art-src/v90_visual_masters.zip\`（\`faces/\` 39枚 PNG ＋ \`cinema/\` 77枚 PNG）

---

## STAGE 2（最初に実行）: 音声 706行 ＋ BGM 全26曲の先行生成
1. [\`tools/colab_ultra_audio.ipynb\`](file:///c:/Users/asuki/.dev/singularity-eve/tools/colab_ultra_audio.ipynb) を Google Colab Ultra（\`A100\` / \`L4\` GPU）で開く。
2. Cell 1 → Cell 2（**全26曲** \`MusicGen Stereo Medium\`）→ Cell 3（**全706行 / 22話者** \`VOICEVOX Core 0.16.0\` ＋ \`voice_durations.json\`）を実行。
3. ダウンロードされた2つのZIPを \`Downloads\` に置いたまま、手元で取り込み：
   \`\`\`powershell
   python tools/import_colab_audio.py
   npm run build
   \`\`\`
   - \`singularity_eve_bgm_all26.zip\` → \`public/audio/bgm/\`（全26曲）
   - \`singularity_eve_voices_v90.zip\` → \`public/audio/voice/\`（全706本）＋ **次の STAGE 3 への入力**

---

## STAGE 3（STAGE 2 完了後に実行）: 音声＋画像 → 口パク動画 ＆ 尺合わせシネマ動画
1. [\`tools/colab_ultra_video.ipynb\`](file:///c:/Users/asuki/.dev/singularity-eve/tools/colab_ultra_video.ipynb) を Google Colab Ultra（\`A100\` / \`L4\` GPU）で開く。
2. Cell 1 で以下2つのZIPをアップロード：
   - \`singularity_eve_voices_v90.zip\`（STAGE 2 出力）
   - \`art-src/v90_visual_masters.zip\`（STAGE 1 出力）
3. Cell 2（**\`Sonic\`**）で、**全416人間セリフの「実音声MP3 ＋ 時代・感情一致ポートレートPNG」** からリップシンク口パク動画（\`singularity_eve_talk_videos.zip\`）を生成。
4. Cell 3（**\`LTX-Video I2V\`**）で、\`voice_durations.json\` の尺に自動合わせして **全77シネマカット**（\`singularity_eve_cinema_videos.zip\`）を生成。
   - ※特定の山場カットだけ Google Flow **Veo 3.1（Ingredients to Video）** で作り直したい場合は、\`v90_visual_masters.zip\` の \`cinema/<key>.png\` と STAGE 2 の対応 \`<voice_id>.mp3\` を参照に上げて \`art-src/videos-in/<key>.mp4\` に置けば同じ手順で差し替え可能です。
5. ダウンロードしたZIPを \`Downloads\` に置いたまま、手元で一括最適化＆反映：
   \`\`\`powershell
   python tools/import_videos.py
   npm run build
   \`\`\`

---

## 対象マスター内訳
- **ポートレート PNG (\`faces/\`)**: ${faceKeys.length} 枚
- **シネマ背景 PNG (\`cinema/\`)**: ${artKeys.length} 枚
- **リップシンク対象セリフ (\`TALK_PAIRS\`)**: ${humanLines.length} 行（全416行が \`faceKey\` と100%紐付け済み）
- **BGM 全キュー**: 26 曲（\`theme\`, \`family\`, \`tension\`, \`finale\`, \`loss\`, \`audit\`, \`beijing\`, \`cosmos\` ＋ 18曲）
`;
fs.writeFileSync('art-src/VOICE_TO_VIDEO_PIPELINE.md', md, 'utf8');
console.log('Generated tools/colab_ultra_video.ipynb and art-src/VOICE_TO_VIDEO_PIPELINE.md');

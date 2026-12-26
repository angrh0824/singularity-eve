// art.js の全77シネマカットのうち、まだ .mp4 がない全64カットを:
//   1) art-src/flow-pack-1-prologues-climax/ (Google Flow用)
//   2) art-src/flow-pack-2-outros/           (Google Flow用)
//   3) art-src/flow-pack-3-endings/          (Google Flow用)
//   4) art-src/flow_all_64_keyframes.zip     (Colab Ultra LTX-Video用)
//   5) art-src/FLOW_ALL_64_PROMPTS.md        (全64プロンプト一覧)
//   6) tools/colab_ultra_video.ipynb         (Colab A100/L4 GPU 自動バッチ動画生成ノート)
// へ一気に書き出す。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { search: '' };
const { ART } = await import('../src/story/art.js');
const manifest = JSON.parse(fs.readFileSync('public/art/manifest.json', 'utf8'));
const mp4Set = new Set(manifest.mp4);

const CUSTOM_PROMPTS = {
  'cold-lever': 'Locked static camera. Raindrops slide down the narrow dark window while crimson emergency light flickers subtly over the wet red steel cutoff lever and copper conduits; very faint tense trembling of the gripping hand. No text, no sound.',
  'basement-gpus': 'Locked static camera. Small oscillating desk fan blades spin softly; faint amber glows pulse on the dusty zip-tied GPUs while blurry cyan curve waves drift gently on the old monitor. Both students stay still seen from behind. No text, no sound.',
  'ch1-outro-open': 'Locked static camera. Tiny glowing cyan network nodes ripple gently outward across the dark globe on the old monitor while pale pre-dawn light brightens softly through the basement window. No text, no sound.',
  'ch1-outro-vc': 'Locked static camera. Floating dust motes drift slowly inside a warm golden dawn beam slanting across the blank paper check beside the open dusty PC case. No text, no sound.',
  'ch1-outro-lab': 'Locked static camera. Soft morning golden mist drifts outside the open basement doorway as the three young friends stand quietly gazing upward into the dawn light. No text, no sound.',
  'ch2-outro-depart': 'Locked static camera. Cool spring fog curls softly along the wet brick warehouse street as the distant waiting cab lights shimmer faintly; the woman seen from behind gently pauses with her suitcase. No text, no sound.',
  'research-floor': 'Locked static camera. Faint cyan and amber glow shifts gently across the wide glass research floor monitors and whiteboard reflections; quiet dust motes drift through twilight window light. No text, no sound.',
  'ch3-classified': 'Locked static camera. Rain trickles softly down the tall tinted Washington window while the silhouetted workers outside quietly lower the blank metallic lobby sign; warm desk lamp remains steady on the closed dark folders. No text, no sound.',
  'ch3-outro-open': 'Locked static camera. Glowing cyan node links pulse smoothly across the collaborative network screens while distant researchers lean softly over warm desk lamps. No text, no sound.',
  'launch-stage': 'Locked static camera. Stage spotlight sways infinitesimally over the distant figure as the vivid emerald backdrop glows softly and a few phone dots shimmer in the darkened audience. No text, no sound.',
  'ch4-outro-scarf': 'Locked static camera. Frosty night mist drifts gently around the glowing orange Beijing boulevard streetlights; the crimson scarf shifts softly in the winter breeze as she walks calmly away. No text, no sound.',
  'audit-graph': 'Locked static camera. Subtle amber diagnostic dots twinkle faintly on the dark scatter plot glass display while the researcher seen from behind remains still. No text, no sound.',
  'twin-graphs': 'Locked static camera. Soft synchronized blue and amber sine waves drift smoothly across twin glass monitors inside the quiet dimmed night lab. No text, no sound.',
  'ch5-outro-raw': 'Locked static camera. Sharp amber waveform ripples fracture slowly into drifting thin cyan light filaments across twin dark screens reflected in glass desks. No text, no sound.',
  'ch5-outro-pentagon': 'Locked static camera. Pale amber map lines refresh faintly across curved intelligence consoles inside the dark hushed command room. The lone analyst stays motionless. No text, no sound.',
  'press-room': 'Locked static camera. Soft camera flashes sparkle occasionally across the dark packed auditorium while diffused cyan screen light shimmers behind the distant stage podium. No text, no sound.',
  'ch6-outro-shock': 'Locked static camera. Stark crimson-red wave ribbons pulse slowly across overhead glass trading hall panels reflected over misty dawn skyscrapers and motionless silhouetted traders. No text, no sound.',
  'ch6-outro-latent': 'Locked static camera. Synchronized icy cyan light strips breathe softly down the empty symmetrical dark server corridor while gentle snowflakes drift past high narrow windows. No text, no sound.',
  'executive-order': 'Locked static camera. Cool twilight shadows shift subtly across heavy classified binders and dark glass reflections in the silent restricted office. No text, no sound.',
  'quiet-protest': 'Locked static camera. Subtle late-afternoon clouds slide across reflections on the tall glass windows overlooking the quiet misty plaza where small distant figures stand calmly with blank placards. No text, no sound.',
  'ch7-outro-printer': 'Locked static camera. Warm overhead tungsten cone illuminates dust motes as a lone sheet slides subtly out onto the overflowing pristine stack of untouched white paper in the deserted night office. No text, no sound.',
  'ch8-outro-worldline': 'Locked static camera. Rain slides steadily down the tall dark glass panes while four translucent prismatic light paths shimmer faintly across the wet reflection before the motionless woman. No text, no sound.',
  'ch9-pro-bunker': 'Locked static camera. Pulsing crimson warning strips reflect softly down wet concrete bunker walls and towering dark cooling monoliths while mist curls slowly across the abyss. No text, no sound.',
  'ch9-deadline-doors': 'Locked static camera. Faint cool blue boardroom light breathes across the dark hallway carpet through the slightly ajar double doors while the silhouetted man stands still. No text, no sound.',
  'committee-annex': 'Locked static camera. Faint flickering overhead industrial lamp hums softly over the windowless bunker conference table and shadowy officials facing cool glowing screens. No text, no sound.',
  'vote': 'Locked static camera. Quiet dawn window light lengthens subtly across the long conference table as silhouetted raised hands hold steady in solemn silence. No text, no sound.',
  'ch10-outro-flight': 'Locked static camera. Distant golden Beijing city lights drift very slowly rearward beneath pale night clouds outside the dim airplane window while the folded red silk scarf rests still on the armrest. No text, no sound.',
  'ch10-outro-purged': 'Locked static camera. Soft thick winter snowflakes fall silently past the cold Beijing office window behind the untouched desk holding the crimson scarf and dark drive. No text, no sound.',
  'geneva-lake': 'Locked static camera. Soft pale morning mist drifts calmly across glassy Lake Geneva toward snow-dusted Alpine peaks; gentle ripples catch diffused silver light. No text, no sound.',
  'ch11-outro-fog': 'Locked static camera. Thick silver twilight fog drifts quietly across wet cobblestones and glowing pale amber park lamps as three distant silhouettes remain still facing apart. No text, no sound.',
  'treaty-table': 'Locked static camera. Subtle floating dust motes drift inside a quiet shaft of cool morning light resting on the thick treaty pages, fountain pen, and coffee-ringed napkin. No text, no sound.',
  'situation-room': 'Locked static camera. Dim ocean map displays refresh smoothly while tiny amber and cyan dots glide gently across dark glass screens behind the motionless officials. No text, no sound.',
  'ch12-outro-flash': 'Locked static camera. Blinding white-amber horizon glow flickers slowly against rolling dark night storm clouds while light rain streaks past the dark cliff dish tower. No text, no sound.',
  'ch12-outro-seal': 'Locked static camera. Remaining faint amber floor strips dim slowly into hushed dark stillness as faint cool dust hangs motionless in the powered-down server hall. No text, no sound.',
  'silent-room': 'Locked static camera. Subtle pale dawn blue seeps softly across the quiet deserted command room behind the lone woman seen from behind. No text, no sound.',
  'factory-plain': 'Locked static camera. Faint cyan laser lines sweep smoothly across vast distant automated assembly bays glowing cleanly beneath the deep indigo night sky. No text, no sound.',
  'pharma-lab': 'Locked static camera. Delicate automated robotic pipette arms glide smoothly under cool blue glass lab lighting beside a steady glowing red emergency manual lever. No text, no sound.',
  'cutoff-key': 'Locked static camera. Rain droplets trickle slowly down dark glass beside the glowing amber emergency lamp; subtle metallic shimmer on the red manual cutoff lever and copper conduit. No text, no sound.',
  'grid-room': 'Locked static camera. Steady crimson and amber analog indicator lamps reflect quietly off the dark steel panel and the poised human hand resting on the red cutoff lever. No text, no sound.',
  'second-night': 'Locked static camera. Gentle rain slides slowly down dark window glass overlooking the quiet dawn horizon behind the motionless man seen from behind. No text, no sound.',
  'handover-conference': 'Locked static camera. Soft afternoon daylight shifts subtly through tall curving glass behind the misty Lake Geneva summit hall while the three figures stand composed. No text, no sound.',
  'ch15-podium': 'Locked static camera. Warm golden late-afternoon light shimmers gently through tall auditorium glass behind the three microphones and the three friends standing shoulder to shoulder. No text, no sound.',
  'ch15-outro-dawn': 'Locked static camera. Mirror-smooth Lake Geneva ripples softly with shimmering golden sunrise light beside the three quiet paper coffee cups on the stone balustrade. No text, no sound.',
  'world-strait': 'Locked static camera. Gray dawn fog drifts softly over motionless dark naval silhouettes and a still empty harbor. No text, no sound.',
  'ep-strait-kessler': 'Locked static camera. Cold overcast twilight clouds drift beneath the eerily glittering diagonal band of orbital satellite debris fragments above rusted moored ships. No text, no sound.',
  'world-stop': 'Locked static camera. The inspector flashlight beam shifts very subtly across the heavy sealed matte-black server vault door in the silent cold hall. No text, no sound.',
  'world-tianheng': 'Locked static camera. Endless symmetrical golden light arteries shimmer smoothly across the sleeping futuristic metropolis seen from high above. No text, no sound.',
  'world-meridian': 'Locked static camera. Uniform pale emerald screen glows wash softly over motionless pedestrians at a calm daylight urban intersection. No text, no sound.',
  'world-exit_bio': 'Locked static camera. Soft spring blossoms sway gently in the deserted sunlit city street while pale white lab windows glow serenely in the distance. No text, no sound.',
  'ep-exit-dyson': 'Locked static camera. Thin gleaming silver probe streams ascend rapidly up the gigantic equatorial mass-driver rail toward the slowly turning golden Dyson swarm lattice around the distant sun. No text, no sound.',
  'world-babel': 'Locked static camera. Cold winter mist drifts between dark blacked-out skyscrapers; scattered blue and crimson warning strips flicker erratically in wet reflections. No text, no sound.',
  'world-islands': 'Locked static camera from high aerial view. The modest amber-lit harbor ferry glides slowly leaving a soft white wake across the dark navy bay toward the glowing coastal town. No text, no sound.',
  'world-prometheus': 'Locked static camera. Golden morning sunlight filters gently through swaying green leaves onto the warm timber workshop, market stalls, and compact solar compute kiosk. No text, no sound.',
  'world-iron_curtain': 'Locked static camera. Cool faint condensation mist drifts silently between monumental towering black underground monolith cooling towers above glowing amber catwalk lamps. No text, no sound.',
  'world-replace': 'Locked static camera. Clean distant autonomous machines glide smoothly along spotless tracks in golden daylight while the lone figure sits peacefully on the park bench. No text, no sound.',
  'ep-replace-solar': 'Locked static camera from ultra-high altitude. Delicate sunlight shimmer glides slowly across the infinite mirror-blue desert solar farms and matte-white data centers. No text, no sound.',
  'world-ceo': 'Locked static camera. Faint glowing streams of city lights shimmer upward toward the monumental solitary blue glass tower towering over the twilight bay. No text, no sound.',
  'world-thinice': 'Locked static camera. Cold pale wind drifts faint spindrift snow across the vast frozen lake around the tiny roped climbers standing cautiously together. No text, no sound.',
  'world-handover': 'Locked static camera. Soft warm window light gleams across two fountain pens resting neatly upon identical twin treaty pages in silent symmetry. No text, no sound.',
  'ep-handover-classroom': 'Locked static camera. Gentle afternoon sunbeams and glowing dust motes drift across the quiet sunlit classroom desk and open textbook. No text, no sound.',
  'world-compressed': 'Locked static camera. Warm dappled spring sunlight sways gently across peaceful garden paths as elderly healed patients stroll slowly beside greenery. No text, no sound.',
  'ep-compressed-garden': 'Locked static camera. Pale cherry blossom petals drift softly through golden spring afternoon sunbeams as elderly patients and laughing children walk calmly down the stone path. No text, no sound.',
  'world-stars': 'Locked static camera with very subtle shimmer. The distant white fusion vessel ascends along its golden-white exhaust plume toward the Milky Way while the crimson silk scarf flutters gracefully in the dawn breeze. No text, no sound.',
  'ep-stars-dyson': 'Locked static camera. Sleek golden solar-sail Dyson swarm vanguard vessels glide serenely forward across star-filled indigo space bathed in radiant solar corona bloom. No text, no sound.',
};

const missing = Object.keys(ART).filter(k => !mp4Set.has(k));
const pack1 = [], pack2 = [], pack3 = [];
for (const k of missing) {
  const a = ART[k];
  if (a.chapter === 'ch16') pack3.push(k);
  else if (a.scene === 'outro') pack2.push(k);
  else pack1.push(k);
}
console.log(`Missing MP4s: ${missing.length} (Pack1 prologues/climax=${pack1.length}, Pack2 outros=${pack2.length}, Pack3 endings/ep=${pack3.length})`);

// Pythonで 1280x720 PNG 書き出し＋3パック＋Colab用ZIPを一括生成
const pyScript = `
import os, shutil, zipfile
from PIL import Image

packs = {
    "art-src/flow-pack-1-prologues-climax": ${JSON.stringify(pack1)},
    "art-src/flow-pack-2-outros": ${JSON.stringify(pack2)},
    "art-src/flow-pack-3-endings": ${JSON.stringify(pack3)},
}
all_keys = ${JSON.stringify(missing)}

for d, keys in packs.items():
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    for k in keys:
        wp = os.path.join("public/art", f"{k}.webp")
        if not os.path.exists(wp):
            print("MISSING WEBP:", wp)
            continue
        im = Image.open(wp).convert("RGB").resize((1280, 720), Image.LANCZOS)
        im.save(os.path.join(d, f"{k}.png"), "PNG")
    print(f"Pack ready: {d} ({len(keys)} PNGs)")

zip_path = "art-src/flow_all_64_keyframes.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for d, keys in packs.items():
        for k in keys:
            p = os.path.join(d, f"{k}.png")
            if os.path.exists(p):
                zf.write(p, f"{k}.png")
print(f"ZIP ready: {zip_path} ({os.path.getsize(zip_path)/1e6:.1f} MB)")
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });

// Markdownプロンプト集
const rows = missing.map((k, i) => {
  const pack = pack3.includes(k) ? 'Pack 3 (結末)' : pack2.includes(k) ? 'Pack 2 (章アウトロ)' : 'Pack 1 (プロローグ/山場)';
  const p = CUSTOM_PROMPTS[k] || `Locked static camera. Subtle cinematic atmospheric motion. ${ART[k].desc}. No text, no sound.`;
  return `| ${i + 1} | \`${k}\` | ${pack} | ${ART[k].chapter} \`${ART[k].scene}\` | \`${p}\` |`;
});
const md = `# SINGULARITY EVE (v8.0) — 全64シネマ動画プロンプト集（既存13本＋新規64本＝全77カット100%動画化）

## 3つの Google Flow ドラッグ＆ドロップパック
1. **Pack 1（プロローグ・冒頭・山場 ${pack1.length}枚）**: \`art-src/flow-pack-1-prologues-climax/\`
2. **Pack 2（章アウトロ・分岐 ${pack2.length}枚）**: \`art-src/flow-pack-2-outros/\`
3. **Pack 3（第16章 16結末＋第2時代SHOT ${pack3.length}枚）**: \`art-src/flow-pack-3-endings/\`

※ どれか1パックを [flow.google.com](https://flow.google.com/) へ D&D して「Pack 1 アップロードした」と言えば、ブラウザエージェントが Veo 3.1 で自動量産します。
※ または Colab Ultra A100/L4 で一気に全64本回したい場合は \`tools/colab_ultra_video.ipynb\` を開いて \`art-src/flow_all_64_keyframes.zip\` を渡してください。

| # | キー | パック | 章・場面 | 動画プロンプト（カメラ固定・無音・文字なし） |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`;
fs.writeFileSync('art-src/FLOW_ALL_64_PROMPTS.md', md, 'utf8');

// Google Colab Ultra GPU バッチ動画生成ノートブック (LTX-Video)
const itemsList = missing.map(k => ({
  key: k,
  prompt: CUSTOM_PROMPTS[k] || `Locked static camera. Subtle cinematic atmospheric motion. ${ART[k].desc}. No text, no sound.`,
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
      cell_type: 'markdown', id: 'md_vid_intro', metadata: {},
      source: cellLines(`# SINGULARITY EVE (v8.0) — Google Colab Ultra GPU 全${missing.length}カット一括動画生成\nA100 / L4 GPU 上で \`Lightricks/LTX-Video\`（完全ローカル・オープン重み／**Google Cloud $40クレジット消費ゼロ**）を使い、全${missing.length}シネマカットのサイレント720p動画を自動量産します。\n\n1. Cell 1 を実行し、\`art-src/flow_all_64_keyframes.zip\` をアップロード\n2. Cell 2 を実行して全${missing.length}本（途中再開レジューム対応）を \`singularity_eve_videos_64.zip\` にまとめてダウンロード\n3. 手元で \`python tools/import_videos.py\` → \`npm run build\` で一発統合完了！`),
    },
    {
      cell_type: 'code', id: 'cell_vid_upload', metadata: {}, execution_count: null, outputs: [],
      source: cellLines(`# Cell 1: GPU確認 & キーフレームZIPアップロード
import os, shutil, zipfile, torch
assert torch.cuda.is_available(), "ランタイム → ランタイムのタイプを変更 → A100 / L4 GPU を選択してください！"
props = torch.cuda.get_device_properties(0)
print(f"GPU: {props.name} | VRAM: {props.total_memory/1e9:.1f} GB | Free disk: {shutil.disk_usage('/').free/1e9:.1f} GB")

os.makedirs("kf_in", exist_ok=True)
if not os.listdir("kf_in"):
    from google.colab import files
    print("art-src/flow_all_64_keyframes.zip をアップロードしてください...")
    uploaded = files.upload()
    for fn in uploaded:
        if fn.endswith(".zip"):
            with zipfile.ZipFile(fn, "r") as zf:
                zf.extractall("kf_in")
print(f"Ready keyframes: {len([f for f in os.listdir('kf_in') if f.endswith('.png')])} PNGs")`),
    },
    {
      cell_type: 'code', id: 'cell_vid_gen', metadata: {}, execution_count: null, outputs: [],
      source: cellLines(`# Cell 2: LTX-Video Image-to-Video バッチ生成（全${missing.length}カット・レジューム対応）
import json, os, zipfile, torch
!pip install -q "diffusers>=0.32.0" transformers accelerate sentencepiece imageio imageio-ffmpeg

from diffusers import LTXImageToVideoPipeline
from diffusers.utils import export_to_video, load_image

ITEMS = json.loads(r'''${JSON.stringify(itemsList)}''')
OUT_DIR = "vid_out"
os.makedirs(OUT_DIR, exist_ok=True)

pipe = LTXImageToVideoPipeline.from_pretrained(
    "Lightricks/LTX-Video",
    torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
).to("cuda")
pipe.vae.enable_tiling()

NEG = "worst quality, inconsistent motion, blurry, jittery, distorted, text, letters, watermark, logo, morphing faces, sudden cut"

# 768x448 -> 24fps x 121frames (約5秒) の高速安定設定（A100なら1本あたり約12〜18秒）。あとで tools/art_video.py が1280x720へ最適化！
for i, it in enumerate(ITEMS, 1):
    k = it["key"]
    out_mp4 = os.path.join(OUT_DIR, f"{k}.mp4")
    if os.path.exists(out_mp4) and os.path.getsize(out_mp4) > 50000:
        print(f"[{i}/{len(ITEMS)}] SKIP {k}")
        continue
    kf = os.path.join("kf_in", f"{k}.png")
    if not os.path.exists(kf):
        print(f"[{i}/{len(ITEMS)}] MISSING KF {kf}")
        continue
    print(f"[{i}/{len(ITEMS)}] Generating {k}...")
    img = load_image(kf).resize((768, 448))
    video = pipe(
        image=img,
        prompt=it["prompt"],
        negative_prompt=NEG,
        width=768,
        height=448,
        num_frames=121,
        num_inference_steps=32,
        guidance_scale=3.0,
    ).frames[0]
    export_to_video(video, out_mp4, fps=24)
    print(f"  -> {out_mp4} ({os.path.getsize(out_mp4)//1024} KB)")

ZIP_OUT = "singularity_eve_videos_64.zip"
done_mp4s = sorted([f for f in os.listdir(OUT_DIR) if f.endswith(".mp4")])
with zipfile.ZipFile(ZIP_OUT, "w", zipfile.ZIP_DEFLATED) as zf:
    for fn in done_mp4s:
        zf.write(os.path.join(OUT_DIR, fn), fn)
print(f"ALL DONE! {ZIP_OUT}: {os.path.getsize(ZIP_OUT)/1e6:.1f} MB ({len(done_mp4s)} videos)")
from google.colab import files
files.download(ZIP_OUT)`),
    },
  ],
};
fs.writeFileSync('tools/colab_ultra_video.ipynb', JSON.stringify(nb, null, 2), 'utf8');
console.log(`Generated tools/colab_ultra_video.ipynb & art-src/FLOW_ALL_64_PROMPTS.md (${missing.length} items)`);

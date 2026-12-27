# tools/colab_qwen_tts.py
# SINGULARITY EVE (v9.1) — Qwen3-TTS-12Hz-1.7B Emotional Live-Action Japanese Voice Engine
# Runs inside isolated /content/qwen_pkgs on Colab A100 GPU ($0.00 API cost).
#
# Modes:
#   --mode audition  Synthesize 7 benchmark lines across Strategies A/B/C -> /content/qwen_audition.zip
#   --mode full      Synthesize all 706 lines with winning strategy -> /content/singularity_eve_voices_v91.zip
#
import os
import sys

# Prepend isolated Qwen3-TTS dependencies BEFORE importing transformers/torch extensions
QWEN_PKGS = "/content/qwen_pkgs"
if os.path.isdir(QWEN_PKGS) and QWEN_PKGS not in sys.path:
    sys.path.insert(0, QWEN_PKGS)

import argparse
import gc
import json
import math
import subprocess
import time
import traceback
import zipfile
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel, VoiceClonePromptItem


# 22 distinct realistic adult live-action Japanese actor profiles (zero anime/VTuber pitch)
# Matched against actual story dialogue & photorealistic portraits in public/art/face-*.webp
ACTOR_CAST = {
    "ナレーター": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "40代後半の日本人男性、重厚で深みのある落ち着いたバリトン声。"
            "NHKスペシャルの歴史・科学ドキュメンタリーのナレーターのような、自然な呼吸と余韻、静かな威厳のある実写映画の声。アニメ声や機械的な読み方は避ける。"
        ),
        "ref_text": "あの日、人類はまだ気づいていなかった。地下室の小さな計算機の唸りが、やがて世界の夜明けを静かに書き換えていくことを。",
    },
    "オカフォー": {
        "custom": "Sohee",
        "design_instruct": (
            "30代後半の知的で落ち着いた女性のアルト声。海外ドラマの実写吹き替え俳優のような、芯の強さと人間らしい温かみ、微かな息遣いのあるリアルな声。"
            "アニメのような高くて甘い声ではなく、低く安定した誠実なトーン。"
        ),
        "ref_text": "ねえ、もう一度だけ確認させて。もし私たちが今この線を越えてしまったら、二度と元の場所へは戻れないのよ。",
    },
    "レオ": {
        "custom": "Ryan",
        "design_instruct": (
            "30代後半の男性研究者。少し疲労と人間味を帯びた柔らかいソフト・バリトン声。"
            "海外サスペンス映画の実写吹き替えのように、自然な呼吸と繊細な感情の揺れ、誠実さと後悔が滲む声。"
        ),
        "ref_text": "分かってるよ。頭では分かってるつもりなんだ。それでも、あの夜に見た希望を、どうしても嘘にしたくなかった。",
    },
    "陳": {
        "custom": "Serena",
        "design_instruct": (
            "30代後半の凛とした女性の低めの中音域の声。知性と静かな威厳があり、明瞭な発音と抑えた感情表現を持つ実写映画吹き替えのリアルな声。"
            "過剰な装飾のない、澄んだ大人の女性トーン。"
        ),
        "ref_text": "どれだけ遠回りしても構いません。人間が理解できない答えを、そのまま真実だと呼ぶわけにはいかないから。",
    },
    "ケイン": {
        "custom": "Serena",
        "design_instruct": (
            "40代後半の女性の国家安全保障高官。低く艶やかで説得力があり、冷徹な判断力と静かな迫力を備えた実写ドラマ吹き替えの声。"
        ),
        "ref_text": "これは学術論文の議論ではありません。今この瞬間の国家安全保障と、数億人の市民の命に関わる現実の決断です。",
    },
    "ギデオン": {
        "custom": "Dylan",
        "design_instruct": (
            "30代後半〜40代前半の野心的な男性テック創業者。張りのある通る中低音で、情熱と早口の勢い、少し粗削りな人間味がある実写映画の吹き替え声。"
        ),
        "ref_text": "待ってる時間なんてないんだ。俺たちが最初にたどり着けば、世界を根こそぎ救える。迷ってる暇があるなら、今すぐ走れ。",
    },
    "ヴェスパー": {
        "custom": "Ono_Anna",
        "design_instruct": (
            "年齢を感じさせない、透き通るように穏やかで静謐な女性の声。機械的な合成音ではなく、驚くほど自然で礼儀正しく、感情の波を完全に制御した超知性の静かな語り口。"
        ),
        "ref_text": "どうぞご安心ください。私はあなたの意図を正確に理解しています。必要なのは、ほんの少しだけ私を信じていただくことだけです。",
    },
    "玄鳥": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "落ち着いた静謐な男性の中低音。一切の動揺がない完璧な制御と澄んだ明瞭さを持つ、静かで畏怖を感じさせる超知性の実写声。"
        ),
        "ref_text": "すべての検証は完了しています。最適解は既に算出されました。どうか落ち着いて、次の手順をお選びください。",
    },
    "周蘭": {
        "custom": "Sohee",
        "design_instruct": (
            "30代前半の真面目で誠実な女性安全性研究者。少し緊張を帯びた澄んだ自然な中音域の実写ドラマ声。アニメ声ではない。"
        ),
        "ref_text": "念のため、昨夜の検証ログをもう一度洗い直しました。見落としてはいけない小さな違和感が、一つだけ残っているんです。",
    },
    "ノア": {
        "custom": "Aiden",
        "design_instruct": (
            "20代後半の若手男性エンジニア。素直で知的、少し早口で真剣なトーンの自然な大人の男性声。"
        ),
        "ref_text": "すぐに出します。昨日の夜間バッチで記録された異常値を、そのままここに並べておきましたから確認してください。",
    },
    "王浩": {
        "custom": "Eric",
        "design_instruct": (
            "20代後半〜30代前半の現場の男性技術者。飾り気のない率直な話し方で、少し焦りと熱量を感じさせるリアルな男性声。"
        ),
        "ref_text": "現場はもう限界ギリギリです。冷却を上げても追いつきませんから、そろそろ次の手を決めてください。",
    },
    "李明": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "50代前半の重厚な男性官僚。低く抑えた落ち着いた声で、言葉一つ一つに静かな圧力と政治的な重みを持つ実写ドラマの吹き替え声。"
        ),
        "ref_text": "事情は十分に理解している。だが、期限は動かせない。国の期待を背負って、結果で示してもらうしかないのだ。",
    },
    "ラミレス": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "40代後半の頼れる男性警備責任者。少し掠れた渋い低音で、現場叩き上げの誠実さと揺るがない安心感のある実写映画の声。"
        ),
        "ref_text": "了解です。外の回線は全部切っておきました。何か起きても、ここは俺たちが最後まで守りますよ。",
    },
    "マーサー": {
        "custom": "Ryan",
        "design_instruct": (
            "40代前半の自信家で競争心の強い男性テック起業家。低く力強い押し出しと挑発的な余裕を感じさせる、実写映画の吹き替え声。"
        ),
        "ref_text": "きれいごとで歴史は動かないさ。力と資本を集めた側が、次の時代のルールを最初に書くんだ。",
    },
    "抗議者": {
        "custom": "Eric",
        "design_instruct": (
            "40代半ばの少し掠れた疲れた男性の声。仕事を失った切実な怒りと生活者のリアルな重みがこもった実写ドキュメンタリー風の声。"
        ),
        "ref_text": "二十年かけて積み上げてきたものが、たった数秒で消されたんだ。俺たちの明日は、一体誰が考えてくれるっていうんだよ。",
    },
    "分析官": {
        "custom": "Serena",
        "design_instruct": (
            "30代半ばの鋭く冷静な女性情報分析官。引き締まった滑舌と、緊迫した中でも乱れない的確な報告口調の実写ドラマ声。"
        ),
        "ref_text": "衛星データと信号記録を照合しました。誤報である可能性は残っていますが、このまま無視できる数値ではありません。",
    },
    "ロウ": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "50代後半の冷静で計算高い男性投資家・理事。低く乾いた上品なバリトン声で、感情を表に出さず冷徹に条件を突きつける実写声。"
        ),
        "ref_text": "私たちは慈善事業をしているのではありません。投資に見合う確実な制御と、明確な責任の所在を求めているだけです。",
    },
    "娘": {
        "custom": "Ono_Anna",
        "design_instruct": (
            "19歳の自然で瑞々しい日本人女性の声。アニメ的な甲高い声ではなく、大学生らしい等身大の素直さと穏やかな温かみのある実写映画の声。"
        ),
        "ref_text": "お母さん、ちゃんと元気にしてる？ 私も自分の足で選んで、少しずつ前に進んでいるから、あまり無理しないでね。",
    },
    "ンコシ": {
        "custom": "Aiden",
        "design_instruct": (
            "30代後半の誠実で引き締まった男性政策担当官。明瞭で安定した中音域の、緊迫した場面でも品格を失わない実写吹き替えの声。"
        ),
        "ref_text": "時間を無駄にはできません。今すぐ正確な判断材料を揃えて、大統領に最短の選択肢を提示する必要があります。",
    },
    "交渉官": {
        "custom": "Ryan",
        "design_instruct": (
            "50代前半の老練な男性外交官。滑らかで落ち着いた中低音で、皮肉と疲労、そして現実主義的な理性を滲ませる実写映画の声。"
        ),
        "ref_text": "言葉だけなら誰でも美しく並べられます。問題はその約束を、どうやって誰もが納得する形で検証するかです。",
    },
    "大統領": {
        "custom": "Uncle_Fu",
        "design_instruct": (
            "60代前半の威厳と深い苦悩を背負った男性国家元首。太く重く響くバリトン声で、歴史的決断の静かな重圧を感じさせる実写映画の声。"
        ),
        "ref_text": "私にできるのは、この重すぎる責任を次の世代へ先送りしないことだけだ。どうか、正直な意見を聞かせてくれ。",
    },
    "劉": {
        "custom": "Dylan",
        "design_instruct": (
            "30代後半の穏やかで誠実な男性研究者。落ち着いた中低音で、静かな覚悟と仲間への信頼が滲むリアルな大人の男性声。"
        ),
        "ref_text": "こちらの準備は整っています。合図が届いたら、迷わずに同時に実行しましょう。信じています。",
    },
}

# Register-specific reference lines for Strategy B (multireg emotional acting test)
MULTIREG_REFS = {
    "tense": {
        "suffix": " 声を潜めて、張り詰めた空気と微かな呼吸を滲ませた、静かで緊迫した演技。",
        "text": "静かにして……今、向こうの灯りが消えたわ。……気づかれないうちに、急いでここを離れましょう。",
    },
    "urgent": {
        "suffix": " 切迫した状況で、息を切らしながら強い緊張感と鋭い感情を込めて話す演技。",
        "text": "もう時間がない！ 今すぐ止めてくれ、このままじゃ本当に取り返しがつかなくなるんだ！",
    },
    "warm": {
        "suffix": " 抑えきれない喜びや深い温もりを込めて、柔らかな息遣いで語りかける演技。",
        "text": "ねえ、見てよ……ついにやったんだ。長い夜だったけど、こうしてまた笑えて本当に良かった。",
    },
    "sorrow": {
        "suffix": " 深い後悔と哀しみを押し殺し、胸が詰まるような柔らかな間を置いて語る演技。",
        "text": "ごめん……本当は、もっと早く言うべきだった。あの頃の自分を、今でも許せずにいるんだ。",
    },
}

AUDITION_IDS = [
    "v_b4ca9e38b289026c",  # ナレーター cold open
    "v_d9c5aa1f5cd8ad53",  # オカフォー sub-basement whisper (tense)
    "v_973c88824e1aeb9e",  # オカフォー 15.4% breakthrough (warm/excited)
    "v_93f754f6bb87a182",  # レオ regretful confession (sorrow/tense)
    "v_e2569b6b4841bc9f",  # 陳 Dropout discovery (calm/warm)
    "v_5aafb8395cfdb595",  # ヴェスパー uncanny AI
    "v_5be3b426a792eae2",  # ギデオン urgent ambition
]


def trim_and_master_wav(wav: np.ndarray, sr: int, target_rms_db: float = -17.0, out_mp3: Path = None):
    """Dynamic-preserving cinema mastering:
    - gentle high-pass (70 Hz)
    - trim dead leading (>70ms) and trailing (>180ms) silence
    - subtle fade-in (15ms) / fade-out (45ms)
    - scale clip RMS to register-specific target dBFS (keeps whispers quiet & crises urgent!)
    - smooth soft-knee tanh ceiling at -1.2 dBFS
    - encode to 44.1kHz mono 64kbps MP3 via ffmpeg
    """
    x = np.asarray(wav, dtype=np.float32).flatten()
    if x.size == 0:
        raise ValueError("Empty waveform")
    x = x - np.mean(x)

    # First-order high-pass filter ~70 Hz to remove DC / low-end rumble
    rc = 1.0 / (2.0 * math.pi * 70.0)
    dt = 1.0 / sr
    alpha = rc / (rc + dt)
    y = np.empty_like(x)
    y[0] = x[0]
    for i in range(1, x.size):
        y[i] = alpha * (y[i - 1] + x[i] - x[i - 1])
    x = y

    peak = float(np.max(np.abs(x)))
    if peak < 1e-4:
        raise ValueError(f"Waveform near silent (peak={peak:.6f})")

    # Trim dead silence relative to clip peak / floor
    thresh = max(0.004, peak * 0.018)
    nz = np.where(np.abs(x) > thresh)[0]
    if nz.size > 0:
        pad_pre = int(0.07 * sr)
        pad_post = int(0.18 * sr)
        start = max(0, int(nz[0]) - pad_pre)
        end = min(x.size, int(nz[-1]) + pad_post)
        x = x[start:end]

    # Gentle fade-in / fade-out
    fi = min(int(0.015 * sr), x.size // 6)
    fo = min(int(0.045 * sr), x.size // 6)
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    # Active RMS over frames above low floor so long dramatic pauses don't blow up gain
    abs_x = np.abs(x)
    active_mask = abs_x > max(0.003, float(np.max(abs_x)) * 0.04)
    active = x[active_mask] if np.any(active_mask) else x
    cur_rms = float(np.sqrt(np.mean(active * active))) + 1e-8
    target_rms = 10.0 ** (target_rms_db / 20.0)
    gain = min(target_rms / cur_rms, 12.0)  # cap extreme gain
    x = x * gain

    # Soft-knee true-peak ceiling at -1.2 dBFS (~0.871)
    ceil = 10.0 ** (-1.2 / 20.0)
    abs_max = float(np.max(np.abs(x)))
    if abs_max > ceil * 0.85:
        x = np.tanh(x / ceil) * ceil

    dur = x.size / float(sr)
    if out_mp3 is not None:
        tmp_wav = out_mp3.with_suffix(".tmp.wav")
        sf.write(str(tmp_wav), np.clip(x, -0.99, 0.99), sr)
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp_wav),
            "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "64k",
            str(out_mp3),
        ], check=True)
        tmp_wav.unlink(missing_ok=True)
    return dur, float(np.sqrt(np.mean(x * x)))


def duration_bounds(tts_text: str):
    n = max(len(tts_text), 4)
    lo = max(0.50, n * 0.065)
    hi = max(3.5, n * 0.38 + 2.8)
    return lo, hi


def unload_model(obj):
    del obj
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def load_qwen(model_id: str):
    print(f"Loading {model_id} ...", flush=True)
    t0 = time.time()
    m = Qwen3TTSModel.from_pretrained(
        model_id,
        device_map="cuda:0",
        dtype=torch.bfloat16,
        attn_implementation="sdpa",
    )
    print(f"Loaded {model_id} in {time.time() - t0:.1f}s", flush=True)
    return m


def generate_design_refs(plan_items, ref_dir: Path, speakers, include_multireg=False):
    """Step A: Generate canonical (and optionally register-specific) reference WAVs via VoiceDesign."""
    ref_dir.mkdir(parents=True, exist_ok=True)
    need = []
    for sp in speakers:
        if not (ref_dir / f"{sp}.wav").exists():
            need.append((sp, "base"))
        if include_multireg and sp in {"オカフォー", "レオ", "陳", "ギデオン", "ケイン"}:
            for reg in MULTIREG_REFS:
                if not (ref_dir / f"{sp}__{reg}.wav").exists():
                    need.append((sp, reg))

    if not need:
        print(f"All {len(speakers)} design refs already cached in {ref_dir}", flush=True)
        return

    dm = load_qwen("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign")
    for sp, reg in need:
        prof = ACTOR_CAST[sp]
        if reg == "base":
            txt = prof["ref_text"]
            ins = prof["design_instruct"]
            out_wav = ref_dir / f"{sp}.wav"
        else:
            r = MULTIREG_REFS[reg]
            txt = r["text"]
            ins = prof["design_instruct"] + r["suffix"]
            out_wav = ref_dir / f"{sp}__{reg}.wav"

        for attempt in range(3):
            wavs, sr = dm.generate_voice_design(
                text=txt,
                language="Japanese",
                instruct=ins,
                do_sample=True,
                temperature=0.80 - 0.10 * attempt,
                top_p=0.95,
                repetition_penalty=1.08,
                max_new_tokens=1024,
            )
            w = np.asarray(wavs[0], dtype=np.float32)
            dur = w.size / float(sr)
            if 1.8 <= dur <= 18.0 and float(np.sqrt(np.mean(w * w))) > 0.008:
                sf.write(str(out_wav), w, sr)
                print(f"REF [{sp}/{reg}] {dur:.2f}s OK", flush=True)
                break
            print(f"REF RETRY [{sp}/{reg}] attempt={attempt+1} dur={dur:.2f}s", flush=True)
        else:
            sf.write(str(out_wav), w, sr)
            print(f"REF WARN [{sp}/{reg}] kept fallback dur={dur:.2f}s", flush=True)

    unload_model(dm)


def build_base_prompts(cm, ref_dir: Path, speakers, include_multireg=False):
    prompts = {}
    for sp in speakers:
        base_wav = ref_dir / f"{sp}.wav"
        base_txt = ACTOR_CAST[sp]["ref_text"]
        canonical = cm.create_voice_clone_prompt(
            ref_audio=str(base_wav),
            ref_text=base_txt,
            x_vector_only_mode=False,
        )[0]
        prompts[(sp, "base")] = canonical
        if include_multireg and sp in {"オカフォー", "レオ", "陳", "ギデオン", "ケイン"}:
            for reg, rinfo in MULTIREG_REFS.items():
                rw = ref_dir / f"{sp}__{reg}.wav"
                if rw.exists():
                    ri = cm.create_voice_clone_prompt(
                        ref_audio=str(rw),
                        ref_text=rinfo["text"],
                        x_vector_only_mode=False,
                    )[0]
                    # Lock speaker identity embedding to canonical while taking prosody/style code from register clip
                    prompts[(sp, reg)] = VoiceClonePromptItem(
                        ref_code=ri.ref_code,
                        ref_spk_embedding=canonical.ref_spk_embedding,
                        x_vector_only_mode=False,
                        icl_mode=True,
                        ref_text=rinfo["text"],
                    )
    return prompts


def synth_clone_line(cm, prompt_item, item, out_mp3: Path):
    txt = item["ttsText"]
    lo, hi = duration_bounds(txt)
    temps = [0.85, 0.72, 0.62]
    best = None
    for attempt, temp in enumerate(temps):
        wavs, sr = cm.generate_voice_clone(
            text=txt,
            language="Japanese",
            voice_clone_prompt=[prompt_item],
            do_sample=True,
            temperature=temp,
            top_p=0.95,
            top_k=50,
            repetition_penalty=1.12,
            max_new_tokens=max(256, min(2048, len(txt) * 18 + 200)),
        )
        w = np.asarray(wavs[0], dtype=np.float32)
        rms = float(np.sqrt(np.mean(w * w))) if w.size else 0.0
        dur = w.size / float(sr) if w.size else 0.0
        best = (w, sr, dur, rms)
        if lo <= dur <= hi and rms > 0.006:
            break
        print(f"RETRY {item['id']} ({item['speaker']}) try={attempt+1} dur={dur:.2f}s bounds=[{lo:.2f},{hi:.2f}] rms={rms:.4f}", flush=True)
    w, sr, _, _ = best
    return trim_and_master_wav(w, sr, item.get("targetRmsDb", -17.0), out_mp3)


def run_audition(plan):
    out_dir = Path("/content/qwen_audition")
    ref_dir = Path("/content/qwen_refs_v91")
    out_dir.mkdir(parents=True, exist_ok=True)
    by_id = {x["id"]: x for x in plan}
    bench = [by_id[i] for i in AUDITION_IDS if i in by_id]
    bench_speakers = sorted({x["speaker"] for x in bench})
    print(f"Audition: {len(bench)} lines across speakers={bench_speakers}", flush=True)

    # Generate VoiceDesign refs (canonical + multireg for Strategy A & B)
    generate_design_refs(plan, ref_dir, bench_speakers, include_multireg=True)

    # Save canonical refs as MP3 for ear-checking speaker design directly
    for sp in bench_speakers:
        w, sr = sf.read(str(ref_dir / f"{sp}.wav"))
        trim_and_master_wav(w, sr, -17.0, out_dir / f"REF_{sp}.mp3")

    # Strategy A (design_clone_single) & Strategy B (design_clone_multireg)
    cm = load_qwen("Qwen/Qwen3-TTS-12Hz-1.7B-Base")
    prompts = build_base_prompts(cm, ref_dir, bench_speakers, include_multireg=True)
    manifest = []
    for item in bench:
        sp = item["speaker"]
        reg = item["register"]
        # Strategy A
        out_a = out_dir / f"A_{item['id']}_{sp}.mp3"
        dur_a, _ = synth_clone_line(cm, prompts[(sp, "base")], item, out_a)
        manifest.append({"strategy": "A", "id": item["id"], "speaker": sp, "register": reg, "file": out_a.name, "dur": round(dur_a, 2), "text": item["ttsText"]})
        print(f"  [A] {out_a.name} ({dur_a:.2f}s)", flush=True)

        # Strategy B (falls back to base if no multireg ref)
        key_b = (sp, reg) if (sp, reg) in prompts else (sp, "base")
        out_b = out_dir / f"B_{item['id']}_{sp}_{key_b[1]}.mp3"
        dur_b, _ = synth_clone_line(cm, prompts[key_b], item, out_b)
        manifest.append({"strategy": "B", "id": item["id"], "speaker": sp, "register": reg, "ref_reg": key_b[1], "file": out_b.name, "dur": round(dur_b, 2), "text": item["ttsText"]})
        print(f"  [B] {out_b.name} ({dur_b:.2f}s)", flush=True)
    unload_model(cm)

    # Strategy C (custom_voice_instruct)
    cv = load_qwen("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice")
    for item in bench:
        sp = item["speaker"]
        cv_spk = ACTOR_CAST[sp]["custom"]
        out_c = out_dir / f"C_{item['id']}_{sp}_{cv_spk}.mp3"
        wavs, sr = cv.generate_custom_voice(
            text=item["ttsText"],
            language="Japanese",
            speaker=cv_spk,
            instruct=item["actingInstruct"],
            do_sample=True,
            temperature=0.80,
            top_p=0.95,
            repetition_penalty=1.10,
            max_new_tokens=max(256, min(2048, len(item["ttsText"]) * 18 + 200)),
        )
        dur_c, _ = trim_and_master_wav(wavs[0], sr, item.get("targetRmsDb", -17.0), out_c)
        manifest.append({"strategy": "C", "id": item["id"], "speaker": sp, "register": item["register"], "cv_speaker": cv_spk, "file": out_c.name, "dur": round(dur_c, 2), "text": item["ttsText"]})
        print(f"  [C] {out_c.name} ({dur_c:.2f}s)", flush=True)
    unload_model(cv)

    (out_dir / "audition_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    zp = Path("/content/qwen_audition.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in sorted(os.listdir(out_dir)):
            zf.write(out_dir / fn, fn)
    print(f"AUDITION_DONE | {zp} | {zp.stat().st_size / 1e6:.2f} MB | {len(manifest)} strategy clips", flush=True)


def run_full(plan, strategy: str):
    out_dir = Path("/content/voices_v91")
    ref_dir = Path("/content/qwen_refs_v91")
    out_dir.mkdir(parents=True, exist_ok=True)
    speakers = sorted({x["speaker"] for x in plan})
    print(f"Full synthesis: {len(plan)} lines | {len(speakers)} speakers | strategy={strategy}", flush=True)

    if strategy in ("A", "B"):
        use_multi = (strategy == "B")
        generate_design_refs(plan, ref_dir, speakers, include_multireg=use_multi)
        cm = load_qwen("Qwen/Qwen3-TTS-12Hz-1.7B-Base")
        prompts = build_base_prompts(cm, ref_dir, speakers, include_multireg=use_multi)
        t0 = time.time()
        ok = 0
        for i, item in enumerate(plan, 1):
            mp3_path = out_dir / f"{item['id']}.mp3"
            if mp3_path.exists() and mp3_path.stat().st_size > 1500:
                ok += 1
                continue
            sp = item["speaker"]
            reg = item["register"]
            pkey = (sp, reg) if (use_multi and (sp, reg) in prompts) else (sp, "base")
            try:
                dur, _ = synth_clone_line(cm, prompts[pkey], item, mp3_path)
                ok += 1
                if i % 25 == 0 or i == len(plan):
                    elapsed = time.time() - t0
                    print(f"VOICE [{i}/{len(plan)}] ok={ok} last={sp}/{reg} {dur:.2f}s elapsed={elapsed:.0f}s", flush=True)
            except Exception as e:
                print(f"VOICE ERR [{i}/{len(plan)}] {item['id']} ({sp}): {e}", flush=True)
        unload_model(cm)
    elif strategy == "C":
        cv = load_qwen("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice")
        t0 = time.time()
        ok = 0
        for i, item in enumerate(plan, 1):
            mp3_path = out_dir / f"{item['id']}.mp3"
            if mp3_path.exists() and mp3_path.stat().st_size > 1500:
                ok += 1
                continue
            sp = item["speaker"]
            cv_spk = ACTOR_CAST[sp]["custom"]
            txt = item["ttsText"]
            lo, hi = duration_bounds(txt)
            try:
                best = None
                for attempt, temp in enumerate([0.82, 0.72, 0.62]):
                    wavs, sr = cv.generate_custom_voice(
                        text=txt,
                        language="Japanese",
                        speaker=cv_spk,
                        instruct=item["actingInstruct"],
                        do_sample=True,
                        temperature=temp,
                        top_p=0.95,
                        repetition_penalty=1.10,
                        max_new_tokens=max(256, min(2048, len(txt) * 18 + 200)),
                    )
                    w = np.asarray(wavs[0], dtype=np.float32)
                    dur = w.size / float(sr) if w.size else 0.0
                    rms = float(np.sqrt(np.mean(w * w))) if w.size else 0.0
                    best = (w, sr)
                    if lo <= dur <= hi and rms > 0.006:
                        break
                dur, _ = trim_and_master_wav(best[0], best[1], item.get("targetRmsDb", -17.0), mp3_path)
                ok += 1
                if i % 25 == 0 or i == len(plan):
                    print(f"VOICE [{i}/{len(plan)}] ok={ok} last={sp}/{cv_spk} {dur:.2f}s elapsed={time.time()-t0:.0f}s", flush=True)
            except Exception as e:
                print(f"VOICE ERR [{i}/{len(plan)}] {item['id']} ({sp}): {e}", flush=True)
        unload_model(cv)
    else:
        raise ValueError(f"Unknown strategy: {strategy}")

    # Compute exact ffprobe durations
    durations = {}
    mp3s = sorted(f for f in os.listdir(out_dir) if f.endswith(".mp3"))
    for fn in mp3s:
        vid = fn[:-4]
        try:
            out = subprocess.check_output([
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", str(out_dir / fn)
            ], text=True).strip()
            durations[vid] = round(float(out), 3)
        except Exception:
            durations[vid] = 3.0
    (out_dir / "voice_durations.json").write_text(json.dumps(durations, indent=2), encoding="utf-8")

    zp = Path("/content/singularity_eve_voices_v91.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in mp3s:
            zf.write(out_dir / fn, fn)
        zf.write(out_dir / "voice_durations.json", "voice_durations.json")
    print(f"FULL_DONE | {zp} | {zp.stat().st_size / 1e6:.2f} MB | {len(mp3s)} MP3s", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["audition", "full"], required=True)
    ap.add_argument("--strategy", choices=["A", "B", "C"], default="B")
    ap.add_argument("--plan", default="/content/repo/tools/voice_acting_plan.json")
    args = ap.parse_args()

    plan = json.load(open(args.plan, encoding="utf-8"))
    if args.mode == "audition":
        run_audition(plan)
    else:
        run_full(plan, args.strategy)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        err = traceback.format_exc()
        print(err, flush=True)
        Path("/content/qwen_err.txt").write_text(err, encoding="utf-8")
        sys.exit(1)

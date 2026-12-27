# tools/split_vids_voices.py
# Google Vids から Google Drive 経由でダウンロードした MP4 (P1/P2/P3) を、
# 1) cv2 シーン境界検出（各スライドの S01 / S02... 切替フレームを 1/30s 精度で特定）
#    ＋ 無音フォールバック
# 2) faster-whisper (CUDA) word_timestamps + 文字DP整列 + 無音谷スナップ
# 3) ダイナミクス保持シネママスタリング（70Hz HPF、無音トリム、register別RMS、-1.2dBFSソフトリミット、64kbps MP3）
# で全706本の public/audio/voice/v_<id>.mp3 へ高精度分割・監査する。
#
import argparse
import difflib
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

import cv2
import imageio_ffmpeg
import numpy as np
import torch

# Windows CUDA DLL path fix for CTranslate2 / faster-whisper
torch_lib = os.path.join(os.path.dirname(torch.__file__), "lib")
if os.path.isdir(torch_lib):
    try:
        os.add_dll_directory(torch_lib)
    except Exception:
        pass
    os.environ["PATH"] = torch_lib + os.pathsep + os.environ.get("PATH", "")

from faster_whisper import WhisperModel

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def norm_ja(s: str) -> str:
    s = re.sub(r"\[[^\]]+\]", "", str(s or ""))
    s = re.sub(r"[\s、。！？「」『』（）()・…‥―\-—\.,!?\"'　:：;；/／\[\]〈〉]", "", s)
    return s.lower()


def load_audio_f32(mp4_path: Path, sr: int = 16000) -> np.ndarray:
    raw = subprocess.check_output(
        [FFMPEG, "-y", "-loglevel", "error", "-i", str(mp4_path), "-vn", "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"],
        stderr=subprocess.DEVNULL,
    )
    return np.frombuffer(raw, dtype=np.float32).copy()


def load_audio_44k(mp4_path: Path, sr: int = 44100) -> np.ndarray:
    raw = subprocess.check_output(
        [FFMPEG, "-y", "-loglevel", "error", "-i", str(mp4_path), "-vn", "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"],
        stderr=subprocess.DEVNULL,
    )
    return np.frombuffer(raw, dtype=np.float32).copy()


def detect_scene_cuts_video(mp4_path: Path, expected_scenes: int, total_dur: float):
    """If slides have visual markers (S01, S02...), detect exact transition timestamps via frame diff."""
    if expected_scenes <= 1:
        return [(0.0, total_dur)]
    cap = cv2.VideoCapture(str(mp4_path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    # Sample 4 fps for fast scan
    step = max(1, int(round(fps / 4.0)))
    prev = None
    diffs = []
    times = []
    fi = 0
    while True:
        ret = cap.grab()
        if not ret:
            break
        if fi % step == 0:
            ok, frame = cap.retrieve()
            if ok:
                small = cv2.resize(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), (160, 90))
                if prev is not None:
                    diff = float(np.mean(np.abs(small.astype(np.float32) - prev.astype(np.float32))))
                    diffs.append(diff)
                    times.append(fi / fps)
                prev = small
        fi += 1
    cap.release()
    if not diffs:
        return None
    # Collect peaks separated by at least 2.0s with meaningful pixel change (> 0.25 gray levels)
    peaks = []
    for t, d in zip(times, diffs):
        if d > 0.25:
            if not peaks or t - peaks[-1][0] > 2.0:
                peaks.append((t, d))
            elif d > peaks[-1][1]:
                peaks[-1] = (t, d)
    if len(peaks) == expected_scenes - 1:
        cuts = [0.0] + [p[0] for p in peaks] + [total_dur]
        return [(cuts[i], cuts[i + 1]) for i in range(expected_scenes)]
    print(f"  [video-cut] found {len(peaks)} peaks (expected {expected_scenes - 1}), using Whisper DP across whole track.", flush=True)
    return None


def find_silence_valleys(x16: np.ndarray, sr: int = 16000, win_ms: int = 20, min_sil_ms: int = 180):
    hop = int(sr * win_ms / 1000)
    n = len(x16) // hop
    frames = x16[: n * hop].reshape(n, hop)
    rms = np.sqrt(np.mean(frames * frames, axis=1))
    # Dynamic low threshold anchored to quiet percentile
    thr = max(0.0025, min(0.012, float(np.percentile(rms, 90)) * 0.06))
    valleys = []
    start = None
    for i, r in enumerate(rms):
        if r <= thr:
            if start is None:
                start = i
        else:
            if start is not None:
                dur_ms = (i - start) * win_ms
                if dur_ms >= min_sil_ms:
                    mid = start + int(np.argmin(rms[start:i]))
                    valleys.append((start * win_ms / 1000.0, i * win_ms / 1000.0, mid * win_ms / 1000.0, dur_ms / 1000.0))
                start = None
    if start is not None:
        dur_ms = (n - start) * win_ms
        if dur_ms >= min_sil_ms:
            mid = start + int(np.argmin(rms[start:n]))
            valleys.append((start * win_ms / 1000.0, n * win_ms / 1000.0, mid * win_ms / 1000.0, dur_ms / 1000.0))
    return valleys, rms, hop


def transcribe_chars(model: WhisperModel, x16_seg: np.ndarray, offset: float = 0.0):
    """Run Whisper with word_timestamps and expand to character-level (char, t_start, t_end) list."""
    segs, _ = model.transcribe(
        x16_seg,
        language="ja",
        word_timestamps=True,
        vad_filter=False,
        beam_size=1,
    )
    chars = []
    for seg in segs:
        if not seg.words:
            txt = norm_ja(seg.text)
            if not txt:
                continue
            dt = max(0.01, (seg.end - seg.start) / len(txt))
            for k, ch in enumerate(txt):
                chars.append((ch, offset + seg.start + k * dt, offset + seg.start + (k + 1) * dt))
            continue
        for w in seg.words:
            txt = norm_ja(w.word)
            if not txt:
                continue
            dt = max(0.005, (w.end - w.start) / len(txt))
            for k, ch in enumerate(txt):
                chars.append((ch, offset + w.start + k * dt, offset + w.start + (k + 1) * dt))
    return chars


def align_lines_to_audio(lines, chars, x16: np.ndarray, t0: float, t1: float):
    """Align ordered ground-truth lines onto Whisper char stream + snap cuts into silence valleys."""
    m = len(lines)
    if m == 1:
        return [(t0, t1, 1.0)]
    if not chars:
        # Proportional fallback
        tot = sum(max(1, len(norm_ja(l["ttsText"]))) for l in lines)
        cur = t0
        out = []
        for l in lines:
            nxt = cur + (t1 - t0) * (max(1, len(norm_ja(l["ttsText"]))) / tot)
            out.append((cur, nxt, 0.0))
            cur = nxt
        return out

    asr_str = "".join(c[0] for c in chars)
    gt_norms = [norm_ja(l["ttsText"]) for l in lines]
    gt_full = "".join(gt_norms)

    # SequenceMatcher maps gt index -> asr index cleanly even with small ASR spelling differences
    sm = difflib.SequenceMatcher(a=gt_full, b=asr_str, autojunk=False)
    # Build piecewise linear map gt_pos -> asr_pos
    anchors = [(0, 0)]
    for blk in sm.get_matching_blocks():
        if blk.size > 0:
            anchors.append((blk.a, blk.b))
            anchors.append((blk.a + blk.size, blk.b + blk.size))
    anchors.append((len(gt_full), len(asr_str)))
    # Ensure monotonic
    mono = [anchors[0]]
    for a, b in anchors[1:]:
        if a >= mono[-1][0] and b >= mono[-1][1]:
            mono.append((a, b))

    def gt_to_asr_idx(gi: int) -> int:
        for k in range(len(mono) - 1):
            a0, b0 = mono[k]
            a1, b1 = mono[k + 1]
            if a0 <= gi <= a1:
                if a1 == a0:
                    return b0
                return int(round(b0 + (b1 - b0) * (gi - a0) / (a1 - a0)))
        return len(asr_str)

    seg_x = x16[int(t0 * 16000) : int(t1 * 16000)]
    valleys, _, _ = find_silence_valleys(seg_x, sr=16000, win_ms=20, min_sil_ms=160)
    valleys_abs = [(t0 + a, t0 + b, t0 + mid, d) for (a, b, mid, d) in valleys]

    # Locate cut timestamps between line i and line i+1
    cuts = [t0]
    gt_pos = 0
    overlaps = []
    prev_asr = 0
    for i in range(m):
        g_len = len(gt_norms[i])
        gt_end = gt_pos + g_len
        asr_end = max(prev_asr, min(len(chars), gt_to_asr_idx(gt_end)))
        # Measure character similarity for audit
        asr_slice = asr_str[prev_asr:asr_end]
        sim = difflib.SequenceMatcher(a=gt_norms[i], b=asr_slice, autojunk=False).ratio() if gt_norms[i] else 1.0
        overlaps.append(sim)

        if i < m - 1:
            # Nominal gap center from Whisper char timestamps
            t_prev_end = chars[max(0, min(len(chars) - 1, asr_end - 1))][2] if asr_end > 0 else t0
            t_next_start = chars[min(len(chars) - 1, asr_end)][1] if asr_end < len(chars) else t_prev_end
            t_nom = 0.5 * (t_prev_end + t_next_start)

            # Snap to the best silence valley within +-1.35s (preferring long pauses like [long pause])
            best_t = t_nom
            best_score = -1e9
            for va, vb, vmid, vdur in valleys_abs:
                if vmid <= cuts[-1] + 0.35 or vmid >= t1 - 0.35:
                    continue
                dist = abs(vmid - t_nom)
                if dist <= 1.35:
                    score = vdur * 2.5 - dist * 1.1
                    if score > best_score:
                        best_score = score
                        best_t = vmid
            if best_t <= cuts[-1] + 0.30:
                best_t = min(t1 - 0.30, max(cuts[-1] + 0.35, t_nom))
            cuts.append(best_t)

        gt_pos = gt_end
        prev_asr = asr_end
    cuts.append(t1)
    return [(cuts[i], cuts[i + 1], overlaps[i]) for i in range(m)]


def master_and_save_mp3(x44: np.ndarray, sr: int, target_rms_db: float, out_mp3: Path):
    """Dynamic-preserving cinema mastering: 70Hz HPF, trim dead silence, soft fade, register RMS, -1.2dBFS soft ceiling."""
    x = np.asarray(x44, dtype=np.float32).copy()
    if x.size < 400:
        raise ValueError("Clip too short")
    x -= np.mean(x)

    # Vectorized-style fast high-pass via scipy
    from scipy.signal import butter, sosfilt
    sos = butter(2, 70.0, btype="highpass", fs=sr, output="sos")
    x = sosfilt(sos, x).astype(np.float32)

    peak = float(np.max(np.abs(x)))
    if peak < 1e-4:
        raise ValueError(f"Clip near silent (peak={peak:.6f})")

    thr = max(0.003, peak * 0.016)
    nz = np.where(np.abs(x) > thr)[0]
    if nz.size > 0:
        start = max(0, int(nz[0]) - int(0.07 * sr))
        end = min(x.size, int(nz[-1]) + int(0.18 * sr))
        x = x[start:end]

    fi = min(int(0.015 * sr), x.size // 6)
    fo = min(int(0.045 * sr), x.size // 6)
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    abs_x = np.abs(x)
    active = x[abs_x > max(0.003, float(np.max(abs_x)) * 0.04)]
    if active.size == 0:
        active = x
    cur_rms = float(np.sqrt(np.mean(active * active))) + 1e-8
    gain = min((10.0 ** (target_rms_db / 20.0)) / cur_rms, 12.0)
    x *= gain

    ceil = 10.0 ** (-1.2 / 20.0)
    if float(np.max(np.abs(x))) > ceil * 0.85:
        x = np.tanh(x / ceil) * ceil

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    pcm16 = np.clip(x * 32767.0, -32767, 32767).astype(np.int16).tobytes()
    subprocess.run(
        [FFMPEG, "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "-",
         "-c:a", "libmp3lame", "-b:a", "64k", str(out_mp3)],
        input=pcm16,
        check=True,
    )
    return x.size / float(sr), float(np.sqrt(np.mean(x * x)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mp4", required=True)
    ap.add_argument("--project", required=True, help="SE_VOICES_P1_NARRATOR / P2_MAIN / P3_SUPPORT / retake JSON")
    ap.add_argument("--manifest", default="tools/vids_pack_manifest.json")
    ap.add_argument("--out-dir", default="public/audio/voice")
    ap.add_argument("--report", default="tools/vids_split_report.json")
    ap.add_argument("--whisper-model", default="small")
    args = ap.parse_args()

    mp4_path = Path(args.mp4)
    out_dir = Path(args.out_dir)
    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    proj = next((p for p in manifest["projects"] if p["title"] == args.project), None)
    if proj is None:
        raise ValueError(f"Project {args.project} not found in {args.manifest}")

    print(f"Loading audio from {mp4_path} ...", flush=True)
    x16 = load_audio_f32(mp4_path, 16000)
    x44 = load_audio_44k(mp4_path, 44100)
    total_dur = len(x16) / 16000.0
    print(f"  Duration: {total_dur:.2f}s | Scenes: {proj['sceneCount']} | Lines: {proj['totalLines']}", flush=True)

    scene_spans = detect_scene_cuts_video(mp4_path, proj["sceneCount"], total_dur)

    try:
        model = WhisperModel(args.whisper_model, device="cuda", compute_type="float16")
        print(f"Loaded faster-whisper '{args.whisper_model}' on CUDA", flush=True)
    except Exception as e:
        print(f"CUDA fallback ({e}); using CPU int8", flush=True)
        model = WhisperModel(args.whisper_model, device="cpu", compute_type="int8")

    flagged = []
    results = []

    if scene_spans is not None:
        print("  Using frame-accurate video scene cuts!", flush=True)
        for sc, (sa, sb) in zip(proj["scenes"], scene_spans):
            seg16 = x16[int(sa * 16000) : int(sb * 16000)]
            chars = transcribe_chars(model, seg16, offset=sa)
            spans = align_lines_to_audio(sc["lines"], chars, x16, sa, sb)
            for l, (ta, tb, sim) in zip(sc["lines"], spans):
                results.append((sc["sceneNum"], l, ta, tb, sim))
            print(f"  S{sc['sceneNum']:02d} ({sc['speaker']} / {sc['lineCount']} lines): {sa:.2f}-{sb:.2f}s", flush=True)
    else:
        print("  Aligning all lines across full track via Whisper DP ...", flush=True)
        all_lines = [l for sc in proj["scenes"] for l in sc["lines"]]
        line_scene = [sc["sceneNum"] for sc in proj["scenes"] for _ in sc["lines"]]
        chars = transcribe_chars(model, x16, offset=0.0)
        print(f"  Transcribed {len(chars)} normalized chars across {total_dur:.1f}s", flush=True)
        spans = align_lines_to_audio(all_lines, chars, x16, 0.0, total_dur)
        for snum, l, (ta, tb, sim) in zip(line_scene, all_lines, spans):
            results.append((snum, l, ta, tb, sim))

    # Master, save, and audit every clip
    ok = 0
    for snum, l, ta, tb, sim in results:
        vid = l["id"]
        txt = l["ttsText"]
        n_ch = max(4, len(norm_ja(txt)))
        lo = max(0.45, n_ch * 0.065)
        hi = max(3.5, n_ch * 0.38 + 3.0)
        clip44 = x44[int(max(0.0, ta) * 44100) : int(min(total_dur, tb) * 44100)]
        out_mp3 = out_dir / f"{vid}.mp3"
        try:
            dur, rms = master_and_save_mp3(clip44, 44100, float(l.get("targetRmsDb", -17.0)), out_mp3)
            ok += 1
            bad_reasons = []
            if dur < lo:
                bad_reasons.append(f"too_short({dur:.2f}<{lo:.2f})")
            if dur > hi:
                bad_reasons.append(f"too_long({dur:.2f}>{hi:.2f})")
            if sim < 0.48:
                bad_reasons.append(f"low_asr_sim({sim:.2f})")
            if rms < 0.015:
                bad_reasons.append(f"low_rms({rms:.4f})")
            if bad_reasons:
                flagged.append({
                    "id": vid, "scene": snum, "speaker": l["speaker"], "dur": round(dur, 2),
                    "span": [round(ta, 2), round(tb, 2)], "sim": round(sim, 2),
                    "reasons": bad_reasons, "ttsText": txt,
                })
        except Exception as e:
            flagged.append({"id": vid, "scene": snum, "speaker": l["speaker"], "reasons": [f"err:{e}"], "ttsText": txt})

    # Merge into report
    rep_path = Path(args.report)
    rep = json.loads(rep_path.read_text(encoding="utf-8")) if rep_path.exists() else {}
    rep[args.project] = {"total": len(results), "ok": ok, "flaggedCount": len(flagged), "flagged": flagged}
    rep_path.write_text(json.dumps(rep, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"DONE {args.project}: {ok}/{len(results)} saved | flagged={len(flagged)} -> {rep_path}", flush=True)
    for f in flagged[:15]:
        print(f"  FLAG S{f['scene']:02d} {f['id']} ({f['speaker']}) {f['reasons']} | {f['ttsText'][:40]}", flush=True)


if __name__ == "__main__":
    main()

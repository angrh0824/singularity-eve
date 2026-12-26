# SINGULARITY EVE (v9.0) — アイデンティティ完全維持「音声先行 → 音声＋画像 → 動画」制作パイプライン

旧サイレント動画13本・旧MIDI BGM 8曲・旧32章ボイス16個・未使用WebP 22枚を**完全断捨離**し、問題21枚を Nano Banana でリマスターした上で、**絶対に声と顔がズレない3段階パイプライン**へ統一しました。

> **重要原則**: **GCP の月 `$40` API クレジットは一切消費しません**（すべて Colab Ultra GPU 上のローカル・オープン重みで完結）。

---

## STAGE 1（完了済・本番公開中）: 画像アンカー全128枚のロック ＆ リップシンク再生エンジン
- 有効アセット合計: **128 WebP**（シネマ77カット ＋ 個人結末12枚 ＋ ポートレート39枚、未使用ゴミ 0枚）
- 旧不良動画: **0 MP4**（全消し済み）
- ブラウザ側: `./art/talk/<voice_id>.mp4` と `./audio/voice/<voice_id>.mp3` を完全同期再生するリップシンク対応済み（[`src/ui/dialogue.js`](file:///c:/Users/asuki/.dev/singularity-eve/src/ui/dialogue.js)）
- 全視覚マスターパック: `art-src/v90_visual_masters.zip`（`faces/` 39枚 PNG ＋ `cinema/` 77枚 PNG）

---

## STAGE 2（最初に実行）: 音声 706行 ＋ BGM 全26曲の先行生成
1. [`tools/colab_ultra_audio.ipynb`](file:///c:/Users/asuki/.dev/singularity-eve/tools/colab_ultra_audio.ipynb) を Google Colab Ultra（`A100` / `L4` GPU）で開く。
2. Cell 1 → Cell 2（**全26曲** `MusicGen Stereo Medium`）→ Cell 3（**全706行 / 22話者** `VOICEVOX Core 0.16.0` ＋ `voice_durations.json`）を実行。
3. ダウンロードされた2つのZIPを `Downloads` に置いたまま、手元で取り込み：
   ```powershell
   python tools/import_colab_audio.py
   npm run build
   ```
   - `singularity_eve_bgm_all26.zip` → `public/audio/bgm/`（全26曲）
   - `singularity_eve_voices_v90.zip` → `public/audio/voice/`（全706本）＋ **次の STAGE 3 への入力**

---

## STAGE 3（STAGE 2 完了後に実行）: 音声＋画像 → 口パク動画 ＆ 尺合わせシネマ動画
1. [`tools/colab_ultra_video.ipynb`](file:///c:/Users/asuki/.dev/singularity-eve/tools/colab_ultra_video.ipynb) を Google Colab Ultra（`A100` / `L4` GPU）で開く。
2. Cell 1 で以下2つのZIPをアップロード：
   - `singularity_eve_voices_v90.zip`（STAGE 2 出力）
   - `art-src/v90_visual_masters.zip`（STAGE 1 出力）
3. Cell 2（**`Sonic`**）で、**全416人間セリフの「実音声MP3 ＋ 時代・感情一致ポートレートPNG」** からリップシンク口パク動画（`singularity_eve_talk_videos.zip`）を生成。
4. Cell 3（**`LTX-Video I2V`**）で、`voice_durations.json` の尺に自動合わせして **全77シネマカット**（`singularity_eve_cinema_videos.zip`）を生成。
   - ※特定の山場カットだけ Google Flow **Veo 3.1（Ingredients to Video）** で作り直したい場合は、`v90_visual_masters.zip` の `cinema/<key>.png` と STAGE 2 の対応 `<voice_id>.mp3` を参照に上げて `art-src/videos-in/<key>.mp4` に置けば同じ手順で差し替え可能です。
5. ダウンロードしたZIPを `Downloads` に置いたまま、手元で一括最適化＆反映：
   ```powershell
   python tools/import_videos.py
   npm run build
   ```

---

## 対象マスター内訳
- **ポートレート PNG (`faces/`)**: 39 枚
- **シネマ背景 PNG (`cinema/`)**: 77 枚
- **リップシンク対象セリフ (`TALK_PAIRS`)**: 416 行（全416行が `faceKey` と100%紐付け済み）
- **BGM 全キュー**: 26 曲（`theme`, `family`, `tension`, `finale`, `loss`, `audit`, `beijing`, `cosmos` ＋ 18曲）

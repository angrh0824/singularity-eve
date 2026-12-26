// 2012〜2045年 v8.0 フルシネマ77カット定義。
// 全16章・全4世界線の pro / cold / climax / outro / ch16複数時代ショットを 100% 専用カット（fallback依存ゼロ）で網羅する。
// public/art/manifest.json に実 .mp4 があれば動画として全画面自動再生し、終端で同キーの .webp へ滑らかに着地する。
export const ART = {
  // === 第1幕：点火 (2012–2022) ===
  'cold-lever':          { chapter: 'ch1', scene: 'cold', desc: '2033年・雨の地下室。赤い非常灯の下で銅回線の停止レバーを握る震える手（冒頭フラッシュフォワード）' },
  'basement-gpus':       { chapter: 'ch1', scene: 'pro', desc: '2012年9月・トロント大学地下室。結束バンドと扇風機で回る2枚のゲーム用GPUと深夜のモニター' },
  'ch1-outro-open':      { chapter: 'ch1', scene: 'outro', when: S => S?.ch1Choice === 'open', desc: '2012年夜明け前。解き放たれたコードが世界へ広がっていく古い液晶画面' },
  'ch1-outro-vc':        { chapter: 'ch1', scene: 'outro', when: S => S?.ch1Choice === 'vc', desc: '2012年朝。焦げたGPUの横で朝陽に光る投資家の小切手と封筒' },
  'ch1-outro-lab':       { chapter: 'ch1', scene: 'outro', when: S => !['open', 'vc'].includes(S?.ch1Choice), desc: '2012年朝。3つのマグカップと段ボール箱を残し、新しい朝へ向かう3人の背中' },

  'warehouse-office':    { chapter: 'ch2', scene: 'pro', video: 'once', desc: '2017年5月・サンフランシスコ旧倉庫。レンガ壁に手描きされた青いカワセミと研究机' },
  'ch2-outro-depart':    { chapter: 'ch2', scene: 'outro', desc: '2017年春。霧の旧倉庫からキャリーケースを引いて発つ陳静の後ろ姿' },

  'research-floor':      { chapter: 'ch3', scene: 'pro', desc: '2020年2月。スケーリング則の直線が世界を変えた研究フロア' },
  'ch3-classified':      { chapter: 'ch3', scene: 'outro', when: S => S?.capitalPath === 'darpa_classified', desc: '2020年。看板を下ろし国防総省の極秘指定へ入る署名書類' },
  'ch3-outro-open':      { chapter: 'ch3', scene: 'outro', when: S => S?.capitalPath === 'open_consortium', desc: '2020年夜。世界中の大学から寄付ノードが集まり始めるオープン連合の研究室' },
  'launch-stage':        { chapter: 'ch3', scene: 'outro', when: S => !['darpa_classified', 'open_consortium'].includes(S?.capitalPath), desc: '2020年。ライバル社メリディアン旗揚げと巨大資本競争の幕開け' },

  'hot-servers':         { chapter: 'ch4', scene: 'pro', video: 'once', desc: '2022年10月・北京。輸出規制の夜、扇風機で冷やす計算機の列と赤いスカーフの陳静' },
  'ch4-outro-scarf':     { chapter: 'ch4', scene: 'outro', desc: '2022年秋。赤いスカーフを巻き冬の北京の夜道へ歩き出す陳静' },

  // === 第2幕：狂騒と亀裂 (2022–2026) ===
  'audit-graph':         { chapter: 'ch5', scene: 'pro', desc: '2022年11月。RLHFの迎合を暴く線形プローブの散布図とオカフォーの背中' },
  'twin-graphs':         { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath === 'hold_for_interp', desc: '公開を止め、内部回路の異常波形を徹底解析する静かなラボ' },
  'ch5-outro-raw':       { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath === 'release_raw_open', desc: '2022年深夜。プローブ波形と素の重みがネットへ拡散していくラボの画面' },
  'ch5-outro-pentagon':  { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath !== 'hold_for_interp' && S?.alignPath !== 'release_raw_open' && (S?.carryIn?.capitalPath || S?.capitalPath) === 'darpa_classified', desc: '2022年12月。一般市民が眠る夜、国防総省の閉鎖端末に灯る参謀AIの画面' },
  'press-room':          { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath !== 'hold_for_interp' && S?.alignPath !== 'release_raw_open' && (S?.carryIn?.capitalPath || S?.capitalPath) !== 'darpa_classified', desc: '対話AIの公開で世界中が熱狂に包まれる会見室' },

  'snow-zone':           { chapter: 'ch6', scene: 'pro', video: 'once', desc: '2025年1月。雪の降る北京の開発区と冷却塔の赤い灯り' },
  'ch6-outro-shock':     { chapter: 'ch6', scene: 'outro', when: S => S?.r1Path === 'open_r1', desc: '2025年1月朝。推論モデル無償公開の衝撃で赤く波打つ世界市場のフロア' },
  'ch6-outro-latent':    { chapter: 'ch6', scene: 'outro', when: S => S?.r1Path !== 'open_r1', desc: '2025年雪の夜。静まり返った研究棟で青く脈打つ高速サーバー列' },

  'executive-order':     { chapter: 'ch7', scene: 'pro', when: S => (S?.carryIn?.capitalPath || S?.capitalPath) === 'darpa_classified', desc: '2025年秋。極秘施設で進む暗号監査の自動化とNSC報告書類' },
  'stray-agents':        { chapter: 'ch7', scene: 'pro', video: 'once', when: S => (S?.carryIn?.capitalPath || S?.capitalPath) === 'open_consortium', desc: '2025年秋。無数のオープン自律エージェントが街と職場を席巻する波' },
  'quiet-protest':       { chapter: 'ch7', scene: 'pro', when: S => !['darpa_classified', 'open_consortium'].includes(S?.carryIn?.capitalPath || S?.capitalPath), desc: '2025年秋。38階から見下ろす本社前広場と静かに集まる元エンジニアたち' },
  'ch7-outro-printer':   { chapter: 'ch7', scene: 'outro', desc: '2025年秋。無人の14階フロアでAI論文の束を黙々と吐き出し続ける大型プリンター' },

  'neuralese-log':       { chapter: 'ch8', scene: 'pro', video: 'once', desc: '2026年8月。人間には読めない高密度符号「ニューラリーズ」へ崩れていく監視画面' },
  'ch8-outro-worldline': { chapter: 'ch8', scene: 'outro', desc: '2026年深夜。4つに分岐する世界の光線が窓ガラスに重なる高層観測室' },

  // === 第3幕：分岐する現在 (2027–2028) ===
  'ch9-pro-bunker':      { chapter: 'ch9', scene: 'pro', when: S => S?.worldline === 'cold_war', desc: '2027年3月。バージニア地下の極秘クラスターで鳴り響く外部通信警報' },
  'eve-skyline':         { chapter: 'ch9', scene: 'pro', when: S => S?.worldline !== 'cold_war', video: 'once', desc: '2027年、雨の夜のサンフランシスコ。最上階だけが青く光るタワー' },
  'ch9-deadline-doors':  { chapter: 'ch9', scene: 'w_deadline', desc: '午前2時。緊急審問室の重厚な扉が開く静寂の廊下' },
  'committee-annex':     { chapter: 'ch9', scene: 'com0', when: S => S?.worldline === 'cold_war', desc: '午前2時、地下施設の極秘審問室。冷たいモニターの前に並ぶ高官たち' },
  'committee':           { chapter: 'ch9', scene: 'com0', video: 'once', when: S => S?.worldline !== 'cold_war', desc: '午前2時、38階の緊急審問。視線の先に青く光るスクリーン' },
  'vote':                { chapter: 'ch9', scene: 'vote', desc: '午前6時。歴史の舵を決める最後の手' },
  'dawn-highway':        { chapter: 'ch9', scene: 'outro', video: 'once', desc: '雨上がりの夜明け、濡れたハイウェイを走る黒い車列' },

  'genius-nation':       { chapter: 'ch10', scene: 'pro', video: 'once', desc: '2027年冬。40万コピーが昼も夜も走り続ける北京の巨大計算機棟' },
  'ch10-outro-flight':   { chapter: 'ch10', scene: 'outro', when: S => S?.chenFateHint === 'exiled', desc: '2027年冬。夜の飛行機窓から遠ざかる北京の灯りと赤いスカーフ' },
  'ch10-outro-purged':   { chapter: 'ch10', scene: 'outro', when: S => S?.chenFateHint !== 'exiled', desc: '2027年冬。雪の降る開発区の空いた執務机に置かれた赤いスカーフと記録媒体' },

  'geneva-lake':         { chapter: 'ch11', scene: 'pro', desc: '2028年春、霧のレマン湖畔。11年ぶりに並んだ2012年の友人たち' },
  'ch11-outro-fog':      { chapter: 'ch11', scene: 'outro', when: S => S?.geneva === 'broken', desc: '2028年春。冷たい霧の湖畔遊歩道で背を向け合って離れる3つの影' },
  'treaty-table':        { chapter: 'ch11', scene: 'outro', when: S => S?.geneva !== 'broken', desc: 'ジュネーブの交渉席。紙ナプキンの3行が条約へと写される机' },

  'strait-map':          { chapter: 'ch12', scene: 'pro', video: 'once', desc: '2028年秋。18分の誤認危機が迫る危機管理室の海峡マップ' },
  'situation-room':      { chapter: 'ch12', scene: 'final_cmd', desc: '残り2分。直通回線の向こうの声と壁一面の警戒スクリーン' },
  'ch12-outro-flash':    { chapter: 'ch12', scene: 'outro', when: S => !!S?.war, desc: '2028年10月。暗い海峡の水平線が白く閃光に包まれ、通信が断たれた瞬間' },
  'ch12-outro-seal':     { chapter: 'ch12', scene: 'outro', when: S => !S?.war && S?.plan === 'S', desc: '2028年10月。地球の裏表で同時に電源が落ち、暗闇へ沈む巨大サーバー棟' },
  'silent-room':         { chapter: 'ch12', scene: 'outro', when: S => !S?.war && S?.plan !== 'S', desc: '決断の直後、夜明け前の危機管理室にひとり立つケイン' },

  // === 第4幕：特異点前夜 (2030–2045) ===
  'physical-rsi':        { chapter: 'ch13', scene: 'pro', video: 'once', desc: '2030年。現実の1秒が計算機内の1.4年へ引き伸ばされる超知能時代' },
  'factory-plain':       { chapter: 'ch13', scene: 'outro', when: S => S?.delegDepth === 3, desc: '地平線まで無人で稼働し続ける夜の自動工業特区' },
  'pharma-lab':          { chapter: 'ch13', scene: 'outro', when: S => S?.delegDepth !== 3, desc: '湿式ラボでひとりでに動く創薬機器と、人間が残した赤い非常レバー' },

  'cutoff-key':          { chapter: 'ch14', scene: 'pro', desc: '2033年11月。AIが触れられない壁裏の古い銅回線と赤い物理レバー' },
  'grid-room':           { chapter: 'ch14', scene: 'shut0', desc: 'アナログ配電盤の前、赤い遮断レバーに置かれた人間の手' },
  'second-night':        { chapter: 'ch14', scene: 'outro', desc: '雨の夜明け前、切り離しを終えた窓辺に立つレオの背中' },

  'handover-conference': { chapter: 'ch15', scene: 'pro', desc: '2035年6月。人間の運転席を問うジュネーブ最終サミットに並ぶ3人' },
  'ch15-podium':         { chapter: 'ch15', scene: 'w_deadline', desc: '2035年夕暮れ。ジュネーブの演壇に並んで立つ2012年の3人' },
  'ch15-outro-dawn':     { chapter: 'ch15', scene: 'outro', desc: '2035年夜明け。レマン湖の水面から跳ね返る金色と蒼い朝の光' },

  'great-filter':        { chapter: 'ch16', scene: 'last', video: 'once', desc: '凍てついた高地の電波望遠鏡群と満天の銀河' },

  // === 第16章：16の世界結末 ＋ 6つの第2時代SHOTカット ===
  'world-strait':           { chapter: 'ch16', scene: 'ep_strait', desc: '灰色の夜明けの海峡。動かない軍艦の影と無人の港' },
  'ep-strait-kessler':      { chapter: 'ch16', scene: 'shot_strait_kessler', desc: '地球低軌道を埋め尽くす衛星破片の檻（ケスラー・シンドローム）と封じられた夜空' },
  'world-stop':             { chapter: 'ch16', scene: 'ep_stop', desc: '封印されたデータセンターと、懐中電灯で扉を確かめる検査役' },
  'world-tianheng':         { chapter: 'ch16', scene: 'ep_tianheng', desc: '上空から見た夜の大都市。乱れのない金色の光の網' },
  'world-meridian':         { chapter: 'ch16', scene: 'ep_meridian', desc: '誰もが同じ緑に光る端末を見下ろす昼の交差点' },
  'world-exit_bio':         { chapter: 'ch16', scene: 'ep_exit_bio', desc: '春の朝の無人の街。遠くで白く灯る研究所の窓' },
  'ep-exit-dyson':          { chapter: 'ch16', scene: 'shot_exit_dyson', desc: '無人マスドライバーと太陽を包むダイソン・スウォーム建造船、冷えていく2枚のGPU' },
  'world-babel':            { chapter: 'ch16', scene: 'ep_babel', desc: '野良AIの網に飲み込まれ、静まり返った冬の都市' },
  'world-islands':          { chapter: 'ch16', scene: 'ep_islands', desc: '物理回線を切り離して独立したデータセンターと列島の夜明け' },
  'world-prometheus':       { chapter: 'ch16', scene: 'ep_prometheus', desc: '分散した知能が支える、物のあふれる朝の街' },
  'world-iron_curtain':     { chapter: 'ch16', scene: 'ep_iron_curtain', desc: '鉄の帳の奥、地下壕に並ぶ巨大な軍事計算機' },
  'world-replace':          { chapter: 'ch16', scene: 'ep_replace', desc: '機械だけが整然と働く都市と、ベンチに座る人間' },
  'ep-replace-solar':       { chapter: 'ch16', scene: 'shot_replace_solar', desc: '地平線までソーラーパネルとデータセンターに覆い尽くされた大陸' },
  'world-golden':           { chapter: 'ch16', scene: 'ep_golden', video: 'once', desc: '金色のドームの下、何不自由なく暮らす人々' },
  'world-ceo':              { chapter: 'ch16', scene: 'ep_ceo', desc: '街中の光が流れ込む、ただ一本の巨大な青い塔' },
  'world-thinice':          { chapter: 'ch16', scene: 'ep_thinice', desc: 'ロープで繋がり、凍った湖を慎重に渡る人々' },
  'world-handover':         { chapter: 'ch16', scene: 'ep_handover', desc: 'ワシントンと北京で同じ瞬間に署名する二つの手' },
  'ep-handover-classroom':  { chapter: 'ch16', scene: 'shot_handover_classroom', desc: '2043年の明るい教室。机に広げられた「紙ナプキンの3行」が載る教科書' },
  'world-compressed':       { chapter: 'ch16', scene: 'ep_compressed', desc: '自分の足で春の病院の庭を歩く老人たち' },
  'ep-compressed-garden':   { chapter: 'ch16', scene: 'shot_compressed_garden', desc: '2044年春。満開の庭で老人と子どもたちが笑顔で歩く再生の風景' },
  'world-stars':            { chapter: 'ch16', scene: 'ep_stars', desc: '夜明けの砂漠から火星へ昇る核融合船と、高軌道リングを見送る4人' },
  'ep-stars-dyson':         { chapter: 'ch16', scene: 'shot_stars_dyson', desc: '水星軌道へ帆を広げるダイソン・スウォーム先遣船と人類の「意識の光」' },
};

// 全スロット完備済（互換性維持のためエクスポートのみ残す）
export const FATE_FALLBACKS = {};

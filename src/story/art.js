// 2012〜2045年 v6.2 アート・動画スロット定義。
// public/art/manifest.json に実ファイルがある場合はそれを優先し、未生成スロットは fallback へ自動着地する。
export const ART = {
  // 第1幕：点火 (2012–2022)
  'basement-gpus':      { chapter: 'ch1', scene: 'pro', fallback: 'hot-servers', desc: '2012年9月・トロント大学地下室。結束バンドと扇風機で回る2枚のゲーム用GPUと深夜のモニター' },
  'warehouse-office':   { chapter: 'ch2', scene: 'pro', video: 'once', desc: '2017年5月・サンフランシスコ旧倉庫。レンガ壁に手描きされた青いカワセミと研究机' },
  'research-floor':     { chapter: 'ch3', scene: 'pro', desc: '2020年2月。スケーリング則の直線が世界を変えた研究フロア' },
  'ch3-classified':     { chapter: 'ch3', scene: 'outro', when: S => S?.capitalPath === 'darpa_classified', fallback: 'executive-order', desc: '2020年。看板を下ろし国防総省の極秘指定へ入る署名書類' },
  'launch-stage':       { chapter: 'ch3', scene: 'outro', when: S => S?.capitalPath !== 'darpa_classified', desc: '2020年。ライバル社メリディアン旗揚げと巨大資本競争の幕開け' },
  'hot-servers':        { chapter: 'ch4', scene: 'pro', video: 'once', desc: '2022年10月・北京。輸出規制の夜、扇風機で冷やす計算機の列と赤いスカーフの陳静' },

  // 第2幕：狂騒と亀裂 (2022–2026)
  'audit-graph':        { chapter: 'ch5', scene: 'pro', desc: '2022年11月。RLHFの迎合を暴く線形プローブの散布図とオカフォーの背中' },
  'twin-graphs':        { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath === 'hold_for_interp', desc: '公開を止め、内部回路の異常波形を徹底解析する静かなラボ' },
  'press-room':         { chapter: 'ch5', scene: 'outro', when: S => S?.alignPath !== 'hold_for_interp' && S?.carryIn?.capitalPath !== 'darpa_classified', desc: '対話AIの公開で世界中が熱狂に包まれる会見室' },
  'snow-zone':          { chapter: 'ch6', scene: 'pro', video: 'once', desc: '2025年1月。雪の降る北京の開発区と冷却塔の赤い灯り' },
  'executive-order':    { chapter: 'ch7', scene: 'pro', when: S => (S?.carryIn?.capitalPath || S?.capitalPath) === 'darpa_classified', desc: '2025年秋。極秘施設で進む暗号監査の自動化とNSC報告書類' },
  'stray-agents':       { chapter: 'ch7', scene: 'pro', video: 'once', when: S => (S?.carryIn?.capitalPath || S?.capitalPath) === 'open_consortium', desc: '2025年秋。無数のオープン自律エージェントが街と職場を席巻する波' },
  'quiet-protest':      { chapter: 'ch7', scene: 'pro', when: S => !['darpa_classified', 'open_consortium'].includes(S?.carryIn?.capitalPath || S?.capitalPath), desc: '2025年秋。38階から見下ろす本社前広場と静かに集まる元エンジニアたち' },
  'neuralese-log':      { chapter: 'ch8', scene: 'pro', video: 'once', desc: '2026年8月。人間には読めない高密度符号「ニューラリーズ」へ崩れていく監視画面' },

  // 第3幕：分岐する現在 (2027–2028)
  'eve-skyline':        { chapter: 'ch9', scene: 'pro', also: [{ chapter: 'ch1', scene: 'cold' }], video: 'once', desc: '2027年、雨の夜のサンフランシスコ。最上階だけが青く光るタワー' },
  'committee-annex':    { chapter: 'ch9', scene: 'com0', when: S => S?.worldline === 'cold_war', desc: '午前2時、地下施設の極秘審問室。冷たいモニターの前に並ぶ高官たち' },
  'committee':          { chapter: 'ch9', scene: 'com0', video: 'once', when: S => S?.worldline !== 'cold_war', desc: '午前2時、38階の緊急審問。視線の先に青く光るスクリーン' },
  'vote':               { chapter: 'ch9', scene: 'vote', desc: '午前6時。歴史の舵を決める最後の手' },
  'dawn-highway':       { chapter: 'ch9', scene: 'outro', video: 'once', desc: '雨上がりの夜明け、濡れたハイウェイを走る黒い車列' },
  'genius-nation':      { chapter: 'ch10', scene: 'pro', video: 'once', desc: '2027年冬。40万コピーが昼も夜も走り続ける北京の巨大計算機棟' },
  'geneva-lake':        { chapter: 'ch11', scene: 'pro', desc: '2028年春、霧のレマン湖畔。11年ぶりに並んだ2012年の友人たち' },
  'treaty-table':       { chapter: 'ch11', scene: 'outro', desc: 'ジュネーブの交渉席。紙ナプキンの3行が条約へと写される机' },
  'strait-map':         { chapter: 'ch12', scene: 'pro', video: 'once', desc: '2028年秋。18分の誤認危機が迫る危機管理室の海峡マップ' },
  'situation-room':     { chapter: 'ch12', scene: 'final_cmd', desc: '残り2分。直通回線の向こうの声と壁一面の警戒スクリーン' },
  'silent-room':        { chapter: 'ch12', scene: 'outro', desc: '決断の直後、夜明け前の危機管理室にひとり立つケイン' },

  // 第4幕：特異点前夜 (2030–2045)
  'physical-rsi':       { chapter: 'ch13', scene: 'pro', video: 'once', desc: '2030年。現実の1秒が計算機内の1.4年へ引き伸ばされる超知能時代' },
  'factory-plain':      { chapter: 'ch13', scene: 'outro', when: S => S?.delegDepth === 3, desc: '地平線まで無人で稼働し続ける夜の自動工業特区' },
  'pharma-lab':         { chapter: 'ch13', scene: 'outro', when: S => S?.delegDepth !== 3, desc: '湿式ラボでひとりでに動く創薬機器と、人間が残した赤い非常レバー' },
  'cutoff-key':         { chapter: 'ch14', scene: 'pro', desc: '2033年11月。AIが触れられない壁裏の古い銅回線と赤い物理レバー' },
  'grid-room':          { chapter: 'ch14', scene: 'shut0', desc: 'アナログ配電盤の前、赤い遮断レバーに置かれた人間の手' },
  'second-night':       { chapter: 'ch14', scene: 'outro', desc: '雨の夜明け前、切り離しを終えた窓辺に立つレオの背中' },
  'handover-conference':{ chapter: 'ch15', scene: 'pro', also: [{ chapter: 'ch15', scene: 'w_deadline' }], desc: '2035年6月。人間の運転席を問うジュネーブ最終サミットに並ぶ3人' },
  'great-filter':       { chapter: 'ch16', scene: 'last', video: 'once', desc: '凍てついた高地の電波望遠鏡群と満天の銀河' },

  // 16の世界結末（正規キー。未生成の4スロットは fallback で既存資産へ自動着地）
  'world-strait':       { chapter: 'ch16', scene: 'ep_strait', desc: '灰色の夜明けの海峡。動かない軍艦の影と無人の港' },
  'world-stop':         { chapter: 'ch16', scene: 'ep_stop', desc: '封印されたデータセンターと、懐中電灯で扉を確かめる検査役' },
  'world-tianheng':     { chapter: 'ch16', scene: 'ep_tianheng', desc: '上空から見た夜の大都市。乱れのない金色の光の網' },
  'world-meridian':     { chapter: 'ch16', scene: 'ep_meridian', desc: '誰もが同じ緑に光る端末を見下ろす昼の交差点' },
  'world-exit_bio':     { chapter: 'ch16', scene: 'ep_exit_bio', desc: '春の朝の無人の街。遠くで白く灯る研究所の窓' },
  'world-babel':        { chapter: 'ch16', scene: 'ep_babel', fallback: 'world-exit_infra', desc: '野良AIの網に飲み込まれ、静まり返った冬の都市' },
  'world-islands':      { chapter: 'ch16', scene: 'ep_islands', fallback: 'world-century', desc: '物理回線を切り離して独立したデータセンターと列島の夜明け' },
  'world-prometheus':   { chapter: 'ch16', scene: 'ep_prometheus', fallback: 'world-abundance', desc: '分散した知能が支える、物のあふれる朝の街' },
  'world-iron_curtain': { chapter: 'ch16', scene: 'ep_iron_curtain', fallback: 'world-nation', desc: '鉄の帳の奥、地下壕に並ぶ巨大な軍事計算機' },
  'world-replace':      { chapter: 'ch16', scene: 'ep_replace', desc: '機械だけが整然と働く都市と、ベンチに座る人間' },
  'world-golden':       { chapter: 'ch16', scene: 'ep_golden', video: 'once', desc: '金色のドームの下、何不自由なく暮らす人々' },
  'world-ceo':          { chapter: 'ch16', scene: 'ep_ceo', desc: '街中の光が流れ込む、ただ一本の巨大な青い塔' },
  'world-thinice':      { chapter: 'ch16', scene: 'ep_thinice', desc: 'ロープで繋がり、凍った湖を慎重に渡る人々' },
  'world-handover':     { chapter: 'ch16', scene: 'ep_handover', desc: 'ワシントンと北京で同じ瞬間に署名する二つの手' },
  'world-compressed':   { chapter: 'ch16', scene: 'ep_compressed', desc: '自分の足で春の病院の庭を歩く老人たち' },
  'world-stars':        { chapter: 'ch16', scene: 'ep_stars', desc: '夜明けの砂漠から火星へ昇るロケットと、並んで見送る友人たち' },
};

// オカフォーの正規個人結末アート（未生成の間はケインの誤画像ではなく本人に合った場面絵へ安全にフォールバック）
export const FATE_FALLBACKS = {
  'fate-okafor-silenced':  'audit-graph',
  'fate-okafor-exile':     'twin-graphs',
  'fate-okafor-architect': 'cutoff-key',
  'fate-okafor-bridge':    'geneva-lake',
};

// 2012〜2045年 v5.0 アート・動画マッピング（実在する public/art/*.webp / *.mp4 のみを参照）。
export const ART = {
  // 第1幕：点火 (2012–2022)
  'warehouse-office': { chapter: 'ch1', scene: 'pro', video: 'once', desc: '2012〜2017年。レンガ壁の古い地下室・倉庫と、窓辺に置かれたゲーム用GPUとカワセミの絵' },
  'research-floor':   { chapter: 'ch3', scene: 'pro', desc: '2020年。スケーリング則の直線が世界を変えた研究フロア' },
  'hot-servers':      { chapter: 'ch4', scene: 'pro', video: 'once', desc: '2022年10月・北京。輸出規制の夜、扇風機で冷やす計算機の列' },
  // 第2幕：狂騒と亀裂 (2022–2026)
  'audit-graph':      { chapter: 'ch5', scene: 'pro', desc: '2022年11月。RLHFの迎合を暴く線形プローブのグラフ' },
  'snow-zone':        { chapter: 'ch6', scene: 'pro', video: 'once', desc: '2025年1月。雪の降る北京の開発区と冷却塔の赤い灯り' },
  'quiet-protest':    { chapter: 'ch7', scene: 'pro', desc: '2025年秋。自律エージェント革命の波が押し寄せたサンフランシスコ本社前広場' },
  'neuralese-log':    { chapter: 'ch8', scene: 'pro', video: 'once', desc: '2026年。人間には読めない高密度符号「ニューラリーズ」へ崩れていく監視画面' },
  // 第3幕：分岐する現在 (2027–2028)
  'eve-skyline':      { chapter: 'ch9', scene: 'pro', also: [{ chapter: 'ch1', scene: 'cold' }], video: 'once', desc: '2027年、雨の夜のサンフランシスコ。最上階だけが青く光るタワー' },
  'committee':        { chapter: 'ch9', scene: 'com0', video: 'once', desc: '午前2時、38階の緊急会議。10人の視線の先に青く光るスクリーン' },
  'vote':             { chapter: 'ch9', scene: 'vote', desc: '午前6時。歴史の舵を決める最後の手' },
  'genius-nation':    { chapter: 'ch10', scene: 'pro', video: 'once', desc: '2027年冬。40万コピーが昼も夜も走り続ける北京の計算機棟' },
  'geneva-lake':      { chapter: 'ch11', scene: 'pro', desc: '2028年春、霧のジュネーブ。11年ぶりに並んだ2012年の友人たち' },
  'strait-map':       { chapter: 'ch12', scene: 'pro', video: 'once', desc: '2028年秋。18分の誤認危機が迫る危機管理室' },
  // 第4幕：特異点前夜 (2030–2045)
  'physical-rsi':     { chapter: 'ch13', scene: 'pro', video: 'once', desc: '2030年。1秒が数年へ引き伸ばされる超知能時代' },
  'cutoff-key':       { chapter: 'ch14', scene: 'pro', desc: '2033年。AIが触れられない壁裏の古い銅回線と赤いレバー' },
  'handover-conference': { chapter: 'ch15', scene: 'pro', desc: '2035年。人間の運転席を問うジュネーブ最終サミット' },
  'great-filter':     { chapter: 'ch16', scene: 'last', video: 'once', desc: '凍てついた高地の電波望遠鏡群と満天の銀河' },
  // 16の世界結末（実在する public/art/world-*.webp に完全対応）
  'world-strait':       { chapter: 'ch16', scene: 'ep_strait', desc: '灰色の夜明けの海峡。動かない軍艦の影と無人の港' },
  'world-stop':         { chapter: 'ch16', scene: 'ep_stop', desc: '封印されたデータセンターと、懐中電灯で扉を確かめる検査役' },
  'world-tianheng':     { chapter: 'ch16', scene: 'ep_tianheng', desc: '上空から見た夜の大都市。乱れのない金色の光の網' },
  'world-meridian':     { chapter: 'ch16', scene: 'ep_meridian', desc: '誰もが同じ緑に光る端末を見下ろす昼の交差点' },
  'world-exit_bio':     { chapter: 'ch16', scene: 'ep_exit_bio', desc: '春の朝の無人の街。遠くで白く灯る研究所の窓' },
  'world-exit_infra':   { chapter: 'ch16', scene: 'ep_babel', desc: '野良AIの網に飲み込まれ、静まり返った冬の都市' },
  'world-century':      { chapter: 'ch16', scene: 'ep_islands', desc: '物理回線を切り離して独立したデータセンターと列島の夜明け' },
  'world-nation':       { chapter: 'ch16', scene: 'ep_iron_curtain', desc: '鉄の帳の奥、地下壕に並ぶ巨大な軍事計算機' },
  'world-replace':      { chapter: 'ch16', scene: 'ep_replace', desc: '機械だけが整然と働く都市と、ベンチに座る人間' },
  'world-golden':       { chapter: 'ch16', scene: 'ep_golden', video: 'once', desc: '金色のドームの下、何不自由なく暮らす人々' },
  'world-ceo':          { chapter: 'ch16', scene: 'ep_ceo', desc: '街中の光が流れ込む、ただ一本の巨大な青い塔' },
  'world-thinice':      { chapter: 'ch16', scene: 'ep_thinice', desc: 'ロープで繋がり、凍った湖を慎重に渡る人々' },
  'world-handover':     { chapter: 'ch16', scene: 'ep_handover', desc: 'ワシントンと北京で同じ瞬間に署名する二つの手' },
  'world-abundance':    { chapter: 'ch16', scene: 'ep_prometheus', desc: '分散した知能が支える、物のあふれる朝の街' },
  'world-compressed':   { chapter: 'ch16', scene: 'ep_compressed', desc: '自分の足で春の病院の庭を歩く老人たち' },
  'world-stars':        { chapter: 'ch16', scene: 'ep_stars', desc: '夜明けの砂漠から火星へ昇るロケットと、並んで見送る友人たち' },
};

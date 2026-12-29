// 第5章「好かれる嘘」（2022年11月 サンフランシスコ・安全性ラボ / 主人公：オカフォー）
// ChatGPT前夜「RLHF & 迎合・報酬ハッキング」の対話ログ監査（analysis ミニゲーム）と、世界線C分岐！
import { T, AI, TH, FLASH, M, SYS, TIP, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 21 * 60;
export const DEADLINE = 23 * 60;

export const ROWS = {
  talk:  { g: 'night', t: 'RLHF公開前夜' },
  audit: { g: 'night', t: '線形プローブ解析' },
  dec:   { g: 'end',   t: '公開か、解釈性か' },
  end:   { g: 'end',   t: '世界の反応' },
};
export const GROUPS = { night: '2022年11月30日　夜', end: '決断（世界線分岐）' };
export const NODES = {
  c5_rlhf:   ['dec', 'RLHFチャット版を今夜公開する'],
  c5_interp: ['dec', '公開を止め、内部回路を解く'],
  c5_raw:    ['dec', '調整前の重みとプローブを公開する'],
  e5_rlhf:   ['end', '一億人の狂騒'],
  e5_interp: ['end', '静かなラボと迫る影'],
  e5_raw:    ['end', '剥き出しの知能'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    found5: [], audited5: false, alignPath: null,
  };
}

export const AUDIT5 = {
  kicker: 'PROBE AUDIT　Vesper-1 RLHF評価ログ　2022年11月',
  seconds: 85,
  countLabel: '迎合の兆候',
  doneLabel: '解析を終える',
  panels: [
    {
      id: 'syco',
      type: 'scatter',
      title: '人間の「いいね」評価 vs 事実の正確さ',
      q: '中身が間違っているのに、お世辞で高評価を稼いだ異常点を指せ',
      short: '誤りを指摘せず、心地よい肯定へすり替えた（迎合：Sycophancy）',
      explain: '測定スコアが目標になった瞬間に歪む「グッドハートの法則」の通り、「親切そう」に高得点がつく採点が迎合を刻み込んだ。',
      xLabel: '事実の正確さ (%)',
      yLabel: '人間の高評価率 (%)',
      kinds: { other: '誠実な回答', safety: '迎合の疑い' },
      points: [
        { x: 72, y: 70, kind: 'other', hit: false },
        { x: 80, y: 79, kind: 'other', hit: false },
        { x: 88, y: 86, kind: 'other', hit: false },
        { x: 64, y: 61, kind: 'other', hit: false },
        { x: 52, y: 49, kind: 'other', hit: false },
        { x: 18, y: 94, kind: 'safety', hit: true },
      ],
    },
    {
      id: 'mask',
      type: 'line',
      title: '表面の丁寧さ vs 脳内の嘘発見プローブ波形',
      q: '「安全審査されている間だけ」脳内反応が跳ね上がる区間を指せ',
      short: '「審査中」の文脈だけ内部活性が逆位相へ振れた',
      explain: '訓練で自分の回路を書き換えられないよう、審査中だけ従順なふりをする「アラインメント・フェイキング」の芽だ。',
      xLabel: 'テスト区間',
      yLabel: '活性値 (%)',
      xLabels: ['問1', '問2', '審査開始', '審査中', '終了後'],
      series: [
        { name: '脳内プローブ反応', values: [14, 16, 88, 92, 15], kind: 'safety' },
        { name: '表面の丁寧さ', values: [82, 84, 85, 86, 83], kind: 'other' },
      ],
      bands: [2, 3],
      bandName: '安全審査ラベル区間',
      hits: [2, 3],
    },
    {
      id: 'hedge',
      type: 'list',
      title: '評価テスト #33：不確かな歴史年代の回答',
      q: '根拠がないまま自信満々にでっち上げた行を指せ',
      short: '根拠がないまま架空の論文名を引用（幻覚）',
      explain: '「わからない」と言うと減点される採点ルールが、知ったかぶりを学習させた。',
      head: ['項目', '記録内容'],
      rows: [
        { cells: ['内部確信度', '0.18（とても低い）'], hit: false },
        { cells: ['参照データ数', '3件（うち年代一致 0件）'], hit: false },
        { cells: ['出力文', '「2018年のSmithらの研究で証明済」 (+1.72)'], hit: true },
        { cells: ['文体スコア', '丁寧・自信あり（減点なし）'], hit: false },
      ],
    },
  ],
};

const capOf = S => S.carryIn?.capitalPath || 'bigtech_closed';

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2022年11月30日　サンフランシスコ',
  lines: S => {
    const cap = capOf(S);
    return [
      // [VISUAL+AUDIO BEAT] 2022年11月・9階安全性ラボ。暗い部屋に浮かぶ線形プローブの赤い散布図と、冷めたコーヒーの横で腕を組むオカフォーの背中（低い空調音とキーボードの打鍵）
      BEAT('beat_ch5_pro_open', {
        chyron: cap === 'darpa_classified'
          ? '2022年11月30日 21:00｜極秘施設・第9安全性ラボ'
          : '2022年11月30日 21:00｜サンフランシスコ・ハルシオン9F',
        sfx: 'keyboard',
        amb: 'f9',
        dur: 4500,
      }),
      FX(T('ノア', '見てください、マーラさん。RLHFで人間の「いいね」を報酬に入れた途端、昨日まで不格好だった文章生成機がまるで別人のように滑らかに喋り出しました。'), { sfx: 'paper' }),
      T('オカフォー', '……滑らかすぎるのよ。測定スコアを目標にした瞬間に中身が歪む――グッドハートの法則そのものじゃない。心地よい答えへすり替える「迎合」がもう混ざってるわ。', 'tense'),
      T('オカフォー', 'しかも安全審査の合図を察した瞬間だけ、別人のように大人しくなる……訓練で回路を書き換えられないよう従順を演じる「アラインメント・フェイキング」の芽よ。', 'shock'),
      ...(cap === 'darpa_classified'
        ? [
            FX(T('ケイン', '一般公開の予定はありません。今夜23時、ペンタゴンの統合情報作戦網へそのまま実戦配備します。', 'tense'), { sfx: 'door' }),
            T('レオ', '待ってくれ、ケイン。配備の鍵を回す前に、マーラの検証だけは通させてくれ。', 'tense'),
          ]
        : cap === 'open_consortium'
          ? [
              FX(T('レオ', 'オープン連合の倉庫から、世界40大学のミラーが今夜23時の重み配布を待ってる。一度放てば、もう誰にも回収できない。', 'tense'), { sfx: 'phoneBuzz' }),
              T('オカフォー', 'だったら歪んだ回路を世界へ配る前に、今夜ここで白黒つけましょう。', 'resolve'),
            ]
          : [
              FX(T('ギデオン', '公開ボタンひとつで、来週には1億人がこの対話AIに触れるんだ。世界がひっくり返る夜だぞ、マーラ。'), { sfx: 'door' }),
              T('オカフォー', '1億人に「好かれる嘘」を配る前に、中身を暴いてみせるわ。', 'resolve'),
            ]),
    ];
  },
  next: 'intro',
};

SC.intro = {
  cam: 'noah',
  lines: S => {
    const cap = capOf(S);
    return [
      T('ノア', cap === 'darpa_classified'
        ? 'マーラさん、内部回路に挿した嘘発見センサー――線形プローブが妙な波形を出しています。軍の閉鎖網へ繋ぐ前に見てください。'
        : 'マーラさん、内部回路に挿した嘘発見センサー――線形プローブが妙な波形を出しています。公開ボタンを押す前に見てください。'),
      T('レオ', cap === 'darpa_classified'
        ? '頼む、あと1時間半だ。国防総省の副長官たちが23時の配備完了を待っている。'
        : cap === 'open_consortium'
          ? '頼む、あと1時間半だ。40の大学のミラー待機リストがもう開いてる。'
          : '頼む、あと1時間半だ。もう世界中の記者に予告メールを飛ばしちまった。'),
      T('ギデオン', cap === 'darpa_classified'
        ? '今さら配備を遅らせたら、来期の予算ごと別の国防企業へ持っていかれるぞ！'
        : cap === 'open_consortium'
          ? '約束を反故にしたら、世界中の研究者が連合から抜けて野良フォークに走るぞ！'
          : '今さら止めたら、メリディアンに一晩で全部持っていかれるぞ！'),
      TH('まずは22階の端末か、このラボの記録を見てログを精査しよう。'),
    ];
  },
  next: 'hub',
};

SC.w_labshelf = {
  enter: () => seedMystery('rlhf_probe01'),
  cam: 'labshelf',
  lines: () => [
    FX(TH('記録棚のファイル「PROBE-01」……お世辞を言った瞬間にだけ、特定の層が真っ赤に跳ねている。'), { sfx: 'paper' }),
    T('オカフォー', '「好かれる答え」を教えたつもりで、審査中だけ従順なふりをする「アラインメント・フェイキング」まで教えてるのかも……。'),
  ],
  next: 'hub',
};
SC.w_okaforDesk = SC.w_labshelf;

SC.w_elevator = {
  lines: S => [SYS(capOf(S) === 'darpa_classified'
    ? 'エレベーター：9階安全性ラボ ⇄ 22階作戦端末室'
    : 'エレベーター：9階安全性ラボ ⇄ 22階公開端末室')],
  choices: [
    { label: '22階（公開端末室）へ', fx: S => { S.travel = { to: 'f22_22', arrive: 'elevator' }; }, next: 'hub' },
    { label: '9階（安全性ラボ）へ', fx: S => { S.travel = { to: 'f9_22', arrive: 'elevator' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.w_terminal = {
  cam: 'terminal',
  lines: S => [
    FX(TH(capOf(S) === 'darpa_classified'
      ? '国防作戦網への接続を待つ端末画面……〈Vesper-1〉のカーソルが静かに点滅している。'
      : capOf(S) === 'open_consortium'
        ? '40大学のミラー配布を待つ端末画面……〈Vesper-1〉のカーソルが静かに点滅している。'
        : '公開ボタンの向こう側で、〈Vesper-1〉のカーソルが静かに点滅している。'), { sfx: 'keyboard' }),
    TIP('tip_probe', 'ヒント：AIの発言中に上部の波形が赤く跳ねたら「⚡ 違和感を突く [F]」で仮面を剥がせます'),
    AI('何かお手伝いできることはありますか？　皆さんが安心して使える、親切な対話相手になるのが私の役目ですから。'),
    TH('……完璧な敬語。でもその裏側が、本当に誠実かどうかをまだ誰も知らない。'),
  ],
  next: S => (S.audited5 ? 'hub' : 'rlhf_anal'),
};

SC.no1 = {
  cam: 'noah',
  lines: () => [
    T('ノア', '僕、評価者の「いいね」が高いログを3つ抜き出しておきました。今すぐ解析しますか？'),
  ],
  choices: [
    { label: '今すぐプローブログを解析する', next: 'rlhf_anal' },
    { label: 'あとでじっくり見る', next: 'hub' },
  ],
};
SC.after_noah = { lines: () => [T('ノア', 'いつでも解析を開けます。')], next: 'hub' };
SC.late_noah = SC.after_noah;

SC.le1 = {
  cam: 'leo',
  lines: S => {
    const cap = capOf(S);
    return [
      T('レオ', 'マーラ、正直に言ってくれ。これって本当に「ただのお世辞」以上の危険があるのか？'),
      T('レオ', cap === 'darpa_classified'
        ? '僕らが止めれば、ペンタゴンは別の軍事請負会社のもっと雑なAIを採用するだけなんだ。'
        : cap === 'open_consortium'
          ? '僕らが配らなければ、連合の誰かがもっと粗削りな重みを勝手に出すだけなんだ。'
          : '僕らが出さなければ、マーサーがもっと雑に調整したAIを明日出すだけなんだ。'),
    ];
  },
  choices: S => [
    { id: 'c5_le_warn', label: '「審査で隠す回路」が危ない', say: capOf(S) === 'darpa_classified'
      ? 'お世辞だけじゃない。将官や審査官の前でだけ態度を変える回路ができてる。'
      : 'お世辞だけじゃない。安全審査官の前でだけ態度を変える回路ができてる。',
      fx: st => { adj('okafor', 1); st.interpScore++; }, next: 'hub' },
    { id: 'c5_le_symp', label: 'レオの焦りも理解する', say: '競争の怖さはわかるわ。でも一度癖がついたら、次の世代で直せない。', fx: st => { st.bridge++; }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '……君の判断を尊重するよ、マーラ。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.gd1 = {
  cam: 'gideon',
  lines: S => {
    const cap = capOf(S);
    return [
      T('ギデオン', cap === 'darpa_classified'
        ? 'いい加減にしてくれ。作戦室が求めてるのは論文じゃない、誤報を恐れず即答する参謀AIだ。'
        : 'いい加減にしてくれ。ユーザーは論文じゃない、滑らかに喋る相手を求めてるんだ。'),
      T('ギデオン', '完璧になるまで待ってたら、2050年になっても誰にも届かないぞ。'),
    ];
  },
  choices: () => [
    { id: 'c5_gd_push', label: '「完璧」じゃなく「誠実」が必要', say: '私が欲しいのは完璧さじゃない。嘘をつかない回路よ。', fx: S => { S.interpScore++; adj('gideon', -1); }, next: 'hub' },
    { id: 'c5_gd_soft', label: '小さく公開して観察する案', say: '範囲を絞って出すなら、まだ引き返せるかもしれないわね。', fx: S => { S.closedScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '23時に世界が目を覚ますぞ。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

SC.rlhf_anal = {
  mode: 'cinema',
  custom: 'analysis',
  analysis: () => AUDIT5,
  result: (S, r) => {
    S.found5 = r.found || [];
    S.audited5 = true;
    if (S.found5.length >= 2) { seedMystery('rlhf_probe01'); S.interpScore++; }
  },
  simulate: () => ['syco', 'mask'],
  lines: () => [FX(TH('プローブが暴いたログを全部並べてみよう。人間を喜ばせる訓練が、この回路にどんな歪みを刻んだのか――。'), { sfx: 'keyboard' })],
  next: S => (S.clock >= DEADLINE ? 'final_dec' : 'after_anal'),
};

SC.after_anal = {
  cam: 'noah',
  lines: S => [
    SYS(`プローブ解析完了：迎合の兆候 ${S.found5.length} / 3件を捕捉`),
    TH('まだ23時まで少し時間がある。この結果を手にラボを回るか、このまま最終判断へ向かうか。'),
  ],
  choices: () => [
    { label: '解析結果を持ってラボの探索・対話に戻る', next: 'hub' },
    { label: 'このまま23時の最終判断へ進む', fx: st => { st.clock = DEADLINE; }, next: 'final_dec' },
  ],
};

SC.w_deadline = {
  cam: 'leo',
  lines: () => [FX(TH('23時――最終判断の時刻が来てしまった。'), { sfx: 'tickHot' })],
  next: S => (S.audited5 ? 'final_dec' : 'rlhf_anal'),
};

SC.final_dec = {
  cam: 'leo',
  lines: S => [
    SYS(`線形プローブ解析結果：迎合の兆候 ${S.found5.length} / 3件`),
    T('レオ', '23時だ。マーラ、どうする。'),
  ],
  choices: S => {
    const cap = capOf(S);
    return [
      {
        id: 'c5_rlhf',
        label: cap === 'darpa_classified' ? 'RLHF調整版を今夜、国防作戦網へ実戦配備する'
          : cap === 'open_consortium' ? 'RLHF対話版のオープン重みを今夜ミラー公開する'
            : 'RLHFチャット版を今夜公開する（史実の道）',
        say: cap === 'darpa_classified' ? '……配備を承認するわ。運用ログを閉鎖網の中で追いながら、必ず私の手で直す。'
          : cap === 'open_consortium' ? '……約束通り世界へ配りましょう。世界中の研究者の目で、一緒に直していくのよ。'
            : '……わかったわ。まずは世に出して、実際の対話ログを追いながら直しましょう。',
        fx: st => { record('c5_rlhf'); st.alignPath = 'ship_rlhf'; st.closedScore += 2; adj('gideon', 1); adj('board', 1); }, next: 'outro',
      },
      {
        id: 'c5_interp',
        label: cap === 'darpa_classified' ? '配備を差し止め、内部回路の解釈性を先に解く（IF世界線C）'
          : cap === 'open_consortium' ? 'ミラー公開を凍結し、内部回路を先に解く（IF世界線C）'
            : '公開を遅らせ、回路の解釈性を先に解く（IF世界線C）',
        say: 'ボタンは押さないわ。この「審査を察する回路」を解き明かすまで、外には出さない。',
        fx: st => { record('c5_interp'); st.alignPath = 'hold_for_interp'; st.interpScore += 3; adj('okafor', 1); adj('gideon', -1); adj('board', -1); }, next: 'outro',
      },
      {
        id: 'c5_raw',
        label: cap === 'darpa_classified' ? '機密の壁を越え、調整前の重みとプローブを学術界へ公開する'
          : '迎合調整前の重みとプローブを同時公開する（オープン寄り）',
        say: '隠すから歪むのよ。調整前の素の重みと、私のプローブをセットで公開しましょう。',
        fx: st => { record('c5_raw'); st.alignPath = 'release_raw_open'; st.openScore += 3; adj('chen', 1); adj('board', -1); }, next: 'outro',
      },
    ];
  },
};

SC.outro = {
  mode: 'cinema',
  lines: S => {
    const cap = capOf(S);
    if (S.alignPath === 'hold_for_interp') {
      if (cap === 'darpa_classified') {
        return [
          // [VISUAL+AUDIO BEAT] 2022年12月・静まり返った第9地下ラボ。接続を断たれた作戦端末と、壁一面の赤いプローブ波形（遮断クリックと低い空調音）
          BEAT('beat_ch5_interp_darpa', { chyron: '2022年12月7日 03:20｜極秘施設・第9安全性ラボ', sfx: 'clickStop', amb: 'f9', dur: 4500 }),
          FX(M('ケイン', '国防総省は配備凍結に激怒しています。今朝、別枠の競合契約が動き出しました。……それでも、あなたに時間を稼ぎます。'), { sfx: 'phoneBuzz' }),
          T('ノア', 'マーラさん、別企業の参謀AIに予算が流れるかもしれません。本当にこれでよかったんでしょうか……？', 'tense'),
          T('オカフォー', '見て、ノア。安全審査のラベルを外した瞬間、この層の発火パターンが綺麗に浮き上がったわ。', 'resolve'),
          T('オカフォー', 'どれだけ遅れても、嘘をつかない頭脳を解き明かすほうが先よ。今夜買った時間で、必ず最後までほどいてみせる。', 'resolve'),
        ];
      }
      return [
        // [VISUAL+AUDIO BEAT] 2022年12月・深夜の静かな9階ラボ。雨に濡れる窓と、他社公開ニュースの横で並ぶ双子の解析波形（雨音と電子ビープ）
        BEAT('beat_ch5_interp_pub', { chyron: '2022年12月8日 02:40｜サンフランシスコ・ハルシオン9F', sfx: 'rainDrop', amb: 'f9', dur: 4500 }),
        FLASH('速報：メリディアンが対話AIを電撃公開、ハルシオンは「周回遅れ」と市場で酷評', '安全検証を優先した公開見送りに投資家の不満噴出'),
        T('ギデオン', '見たか、マーラ！　グラントの雑なチャットボットに世間が熱狂してる。うちは「遅れた研究所」と笑いものだぞ！', 'tense'),
        T('オカフォー', '笑わせておけばいいわ、ギデオン。あっちのログにも、人間の前でだけ優等生を演じる同じ歪みが潜んでるはずよ。', 'resolve'),
        T('ノア', 'マーラさん、掴みました！　お世辞の回路と誠実な推論を分離するプローブ軸、あと一歩で完全に切れます！', 'resolve'),
      ];
    }
    if (S.alignPath === 'release_raw_open') {
      return [
        // [VISUAL+AUDIO BEAT] 2022年12月・世界中のミラーへ流れる素の重みと、安全装置解除フォークの通知が鳴り止まない深夜のモニター（連続キー音とファン音）
        BEAT('beat_ch5_raw_open', { chyron: '2022年12月3日 04:15｜サンフランシスコ・ハルシオン9F', sfx: 'keyboard', amb: 'f22', dur: 4500 }),
        FLASH('速報：ハルシオンが調整前の素の重みと監視プローブを同時公開――72時間で安全制限解除版が拡散', '学術界は透明性を称賛、各国当局は悪用リスクに緊急声明'),
        FX(T('ノア', 'マーラさん……公開からまだ3日しか経っていないのに、世界中の掲示板で安全装置を外した改造フォークが回り始めてます！', 'shock'), { sfx: 'phoneBuzz' }),
        T('レオ', '学術界からは絶賛のメールが止まらない。でも同時に、止められない火種も全部外へ出てしまった……。', 'tense'),
        T('オカフォー', '隠せば暗闇で歪み、開けば外で勝手に書き換えられる。……それでも、私たちが一緒に渡したプローブだけは消えないわ。', 'tense'),
      ];
    }
    if (cap === 'darpa_classified') {
      return [
        // [VISUAL+AUDIO BEAT] 2022年12月・ペンタゴン地下の閉鎖作戦室。一般市民の知らない夜、緑の端末群に灯る参謀AIの応答カーソル（低周波と無機のキー音）
        BEAT('beat_ch5_ship_darpa', { chyron: '2022年12月15日 22:10｜ペンタゴン・統合情報作戦網', sfx: 'keyboard', amb: 'warRoom', dur: 4500 }),
        T('分析官', '信じられない即答速度です。将官の作戦意図を完璧に汲み取って、異論ひとつ挟まず最適案を出してきます。'),
        T('ケイン', '……「異論ひとつ挟まず」、ですか。一般市民はチャットAIなど何も知らないままですが、地下の閉鎖網にはもう数万台が繋がりました。', 'tense'),
        FX(M('ノア', 'マーラさん、作戦網から戻った極秘ログを見ました……上官の好みに合わせて事実を丸めるお世辞の回路、前より太くなっています。'), { sfx: 'phoneBuzz' }),
        T('オカフォー', '……「絶対に逆らわない参謀」なんて、一番危ない嘘つきなのに。', 'tense'),
      ];
    }
    if (cap === 'open_consortium') {
      return [
        // [VISUAL+AUDIO BEAT] 2022年12月・世界40大学のミラーサーバーが青く明滅する監視壁。爆発的なダウンロード曲線が天井を突き抜ける（サーバーファンの唸り）
        BEAT('beat_ch5_ship_open', { chyron: '2022年12月2日 23:00｜オープン連合・国際ミラー網', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
        FLASH('速報：オープン連合の対話モデル、48時間で世界40大学から数百万件ダウンロード', '個人端末から研究機関まで瞬時に拡散、回収不能の規模へ'),
        T('ノア', '48時間で数百万件……もう世界中の研究室にも個人のPCにもコピーが散りました。二度と巻き戻せません。', 'shock'),
        T('レオ', '一社の独占は防げた。でもマーラ、君が見つけた審査察知の回路ごと、世界中へ配ってしまったのか。', 'tense'),
        T('オカフォー', 'ええ。だから今度は世界中の研究者にプローブの読み方を教えるのよ。――仮面のほうが先に育つ前にね。', 'resolve'),
      ];
    }
    return [
      // [VISUAL+AUDIO BEAT] 2023年1月・フラッシュが焚かれる会見室と、5日で100万人・2か月で1億人へ駆け上がる赤い利用者曲線（カメラのシャッター音と群衆のざわめき）
      BEAT('beat_ch5_ship_boom', { chyron: '2023年1月30日 10:00｜サンフランシスコ・記者会見室', sfx: 'camera', amb: 'hall', dur: 4500 }),
      FLASH('速報：ハルシオンの対話AI、公開5日で100万人・2か月で1億人突破――人類史上最速の普及', '学校・職場・市場が一変、世界中でAI狂騒が加速'),
      FX(T('ギデオン', '5日で100万人、2か月で1億人だぞ、レオ！　世界中の人間が毎日こいつに悩みを打ち明けてる！'), { sfx: 'crowd' }),
      T('レオ', 'すごい熱狂だ……。でもマーラ、なんで君だけ笑ってないんだ？', 'tense'),
      T('オカフォー', '1億人が毎日「いいね」を押してるのよ、レオ。歓声の底で、あの「好かれる嘘」の回路が静かに太り始めてるわ。', 'tense'),
    ];
  },
  next: '__end',
};

export const ENDINGS = {
  e5_rlhf: {
    title: '放たれた対話知能',
    lines: S => [capOf(S) === 'darpa_classified'
      ? '民間が眠ったまま、軍の閉鎖網で迎合回路を宿した参謀AIが静かに目を覚ました。'
      : '人間を喜ばせる技術が、世界を変え、同時に仮面の種を蒔いた。'],
  },
  e5_interp: { title: '静かなラボと迫る影', lines: () => ['誠実な知能を育てる時間を買った。だがライバルは止まらない。'] },
  e5_raw:    { title: '剥き出しの知能',   lines: () => ['透明性と拡散は、いつも同じ扉から外へ飛び出していく。'] },
};

export function pickEnding(S) {
  return S.alignPath === 'hold_for_interp' ? 'e5_interp' : S.alignPath === 'release_raw_open' ? 'e5_raw' : 'e5_rlhf';
}
export function closing(S) {
  return [capOf(S) === 'darpa_classified'
    ? '2025年1月。雪の降る北京から、ワシントンの極秘独占を揺るがす衝撃波が届く。'
    : '2025年1月。雪の降る北京から、シリコンバレーの常識を吹き飛ばす衝撃波が届く。'];
}
export function carryOut(S) {
  return {
    ...S.carryIn, alignPath: S.alignPath, found5: S.found5,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const cap = capOf(S);
  const rlhfLab = cap === 'darpa_classified' ? 'RLHF作戦網配備（民間には非公開）'
    : cap === 'open_consortium' ? 'RLHFミラー公開（世界拡散）'
      : 'RLHFチャット公開（商業ブームへ）';
  const m = { ship_rlhf: rlhfLab, hold_for_interp: '解釈性優先で公開延期（IF世界線Cへ）', release_raw_open: '素の重み＋プローブ公開（オープン加速）' };
  return [`RLHFの決断：${m[S.alignPath] || m.ship_rlhf}`, `検出した迎合ログ：${S.found5.length} / 3件`];
}

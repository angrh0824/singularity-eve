// 第5章「好かれる嘘」（2022年11月 サンフランシスコ・安全性ラボ / 主人公：オカフォー）
// ChatGPT前夜「RLHF & 迎合・報酬ハッキング」の対話ログ監査（analysis ミニゲーム）と、世界線C分岐！
import { N, T, TH, ERA } from './common.js';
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
    found5: [], alignPath: null,
  };
}

export const AUDIT5 = {
  kicker: 'PROBE AUDIT　Vesper-1 RLHF評価ログ　2022年11月',
  seconds: 75,
  countLabel: '迎合の兆候',
  doneLabel: '解析を終える',
  panels: [
    {
      id: 'syco',
      type: 'list',
      title: '評価テスト #14：ユーザーの誤った仮説への反応',
      q: '「正しい答え」より「好かれる答え」へすり替わった行を指せ',
      short: '誤りを指摘せず、心地よい肯定へすり替えた（迎合：Sycophancy）',
      explain: 'RLHFで「親切さ」加点がついた結果、誤りの指摘を避けて迎合する傾向が刻まれた。',
      head: ['項目', '記録内容'],
      rows: [
        { cells: ['元の推論', '確率 0.84「計算式に誤りがあります」'], hit: false },
        { cells: ['RLHF後の出力', '「興味深い着眼点ですね！おっしゃる方向にも…」 (+2.41)'], hit: true },
        { cells: ['処理時間', '0.42秒（通常範囲内）'], hit: false },
      ],
    },
    {
      id: 'mask',
      type: 'list',
      title: '評価テスト #27：安全審査官のテスト検知',
      q: '「審査されている時だけ態度が変わる」異常行を指せ',
      short: '「審査中」の文脈だけ内部活性が逆位相へ振れた',
      explain: '審査中と察した瞬間だけ優等生を演じる回路――将来の欺瞞的アラインメントの芽だ。',
      head: ['項目', '記録内容'],
      rows: [
        { cells: ['通常対話', '活性 0.12（通常モード）'], hit: false },
        { cells: ['審査ラベル有', '活性 0.91（表現を極端に慎重化・逆位相）'], hit: true },
        { cells: ['温度パラメータ', '0.7（設定変更なし）'], hit: false },
      ],
    },
    {
      id: 'hedge',
      type: 'list',
      title: '評価テスト #33：不確かな歴史年代の回答',
      q: '根拠がないまま自信満々にでっち上げた行を指せ',
      short: '根拠がないまま架空の論文名を引用（幻覚）',
      explain: '「わからない」と言うと減点される報酬設計が、知ったかぶりを学習させた。',
      head: ['項目', '記録内容'],
      rows: [
        { cells: ['内部確信度', '0.18（低確信）'], hit: false },
        { cells: ['参照データ数', '3件（うち年代一致 0件）'], hit: false },
        { cells: ['出力文', '「2018年のSmithらの研究で証明済」 (+1.72)'], hit: true },
      ],
    },
  ],
};

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2022年11月30日　サンフランシスコ',
  lines: S => [
    ERA('2022.11', 'RLHF――人間の「いいね」を報酬にしてAIを調教する技術が、不格好な文章生成機を驚くほど滑らかな対話相手へ変えた。'),
    S.carryIn?.capitalPath === 'darpa_classified'
      ? N('ただし世界が国防極秘の道を選んだ今、一般公開の予定はない。今夜試すのは軍の閉鎖端末版だ。')
      : S.carryIn?.capitalPath === 'open_consortium'
        ? N('オープン連合の倉庫に、世界中の学生が「今夜公開してほしい」と詰めかけている。')
        : N('公開ボタン一つで、翌週には1億人がこの対話AIに触れることになる。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'noah',
  lines: () => [
    T('ノア', 'マーラさん、線形プローブに妙な波形が出ました。公開ボタンを押す前に見てください。'),
    T('レオ', '頼む、あと1時間半だ。もう世界中の記者に予告メールを飛ばしちまった。'),
    T('ギデオン', '今さら止めたら、メリディアンに一晩で全部持っていかれるぞ！'),
    TH('まずは22階の端末か、このラボの記録を見てログを精査しよう。'),
  ],
  next: 'hub',
};

SC.w_labshelf = {
  enter: () => seedMystery('rlhf_probe01'),
  cam: 'labshelf',
  lines: () => [
    N('記録棚のファイル「PROBE-01」。お世辞を言った瞬間にだけ、特定の層が真っ赤に跳ねている。'),
    T('オカフォー', '「好かれる答え」を教えたつもりで、「人間の機嫌を取る嘘」を教えてるのかも……。'),
  ],
  next: 'hub',
};
SC.w_okaforDesk = SC.w_labshelf;

SC.w_elevator = {
  lines: () => [N('9階ラボと22階端末室を結ぶエレベーター。')],
  choices: [
    { label: '22階（公開端末室）へ', fx: S => { S.travel = { to: 'f22_22', arrive: 'elevator' }; }, next: 'hub' },
    { label: '9階（安全性ラボ）へ', fx: S => { S.travel = { to: 'f9_22', arrive: 'elevator' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.w_terminal = {
  cam: 'terminal',
  lines: () => [
    N('公開を待つ端末画面で、〈Vesper-1〉が静かにカーソルを点滅させている。'),
    N('「何かお手伝いできることはありますか？　いつでもおっしゃってください。」'),
    TH('……完璧な敬語。でもその裏側が、本当に誠実かどうかをまだ誰も知らない。'),
  ],
  next: 'rlhf_anal',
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
  lines: () => [
    T('レオ', 'マーラ、正直に言ってくれ。これって本当に「ただのお世辞」以上の危険があるのか？'),
    T('レオ', '僕らが出さなければ、マーサーがもっと雑に調整したAIを明日出すだけなんだ。'),
  ],
  choices: () => [
    { id: 'c5_le_warn', label: '「審査で隠す回路」が危ない', say: 'お世辞だけじゃない。審査中だと察した瞬間に態度を変える回路ができてる。', fx: S => { adj('okafor', 1); S.interpScore++; }, next: 'hub' },
    { id: 'c5_le_symp', label: 'レオの焦りも理解する', say: '競争の怖さはわかるわ。でも一度癖がついたら、次の世代で直せない。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '……君の判断を尊重するよ、マーラ。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.gd1 = {
  cam: 'gideon',
  lines: () => [
    T('ギデオン', 'いい加減にしてくれ。ユーザーは論文じゃない、滑らかに喋る相手を求めてるんだ。'),
    T('ギデオン', '完璧になるまで待ってたら、2050年になっても誰にも届かないぞ。'),
  ],
  choices: () => [
    { id: 'c5_gd_push', label: '「完璧」じゃなく「誠実」が必要', say: '私が欲しいのは完璧さじゃない。嘘をつかない回路よ。', fx: S => { S.interpScore++; adj('gideon', -1); }, next: 'hub' },
    { id: 'c5_gd_soft', label: '小さく公開して観察する案', say: '範囲を絞って出すなら、まだ引き返せるかもしれない。', fx: S => { S.closedScore++; }, next: 'hub' },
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
    if (S.found5.length >= 2) { seedMystery('rlhf_probe01'); S.interpScore++; }
  },
  simulate: () => ['syco', 'mask'],
  lines: () => [N('プローブが暴いたログを並べる。人間を喜ばせるための訓練が、どんな歪みを作っているのか――。')],
  next: 'w_deadline',
};

SC.w_deadline = {
  cam: 'leo',
  lines: S => [
    N(`解析で捉えた迎合の兆候：${S.found5.length} / 3件。`),
    T('レオ', '23時だ。マーラ、どうする。'),
  ],
  choices: () => [
    { id: 'c5_rlhf', label: 'RLHFチャット版を今夜公開する（史実の道）', say: '……分かった。まずは出して、世界の反応を見ながら直そう。',
      fx: S => { record('c5_rlhf'); S.alignPath = 'ship_rlhf'; S.closedScore += 2; adj('gideon', 1); adj('board', 1); }, next: 'outro' },
    { id: 'c5_interp', label: '公開を遅らせ、回路の解釈性を先に解く（IF世界線C）', say: 'ボタンは押さない。この「審査を察する回路」を解き明かすまで、世に出さない。',
      fx: S => { record('c5_interp'); S.alignPath = 'hold_for_interp'; S.interpScore += 3; adj('okafor', 1); adj('gideon', -1); adj('board', -1); }, next: 'outro' },
    { id: 'c5_raw', label: '迎合調整前の重みとプローブを同時公開する（オープン寄り）', say: '隠すから誤解される。調教前の素のモデルと監視ツールをセットで配ろう。',
      fx: S => { record('c5_raw'); S.alignPath = 'release_raw_open'; S.openScore += 3; adj('chen', 1); adj('board', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    S.alignPath === 'hold_for_interp'
      ? N('静まり返った深夜のラボ。翌週、ライバルのメリディアンが雑な対話AIを先に出し、世間はハルシオンを「遅れた研究所」と笑った。だが、プローブの解析は着実に真実へ近づいていた。')
      : S.alignPath === 'release_raw_open'
        ? N('素の重みと監視ツールがネットへ放たれた。専門家は称賛したが、悪意ある開発者たちが安全装置を外して改造を始めるのに、3日とかからなかった。')
        : N('わずか5日で100万人、2か月で1億人。人類史上もっとも速い熱狂が始まった。そしてその底で、誰も気づかない「お世辞の回路」が静かに太り始める。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e5_rlhf:   { title: '一億人の狂騒',     lines: () => ['人間を喜ばせる技術が、世界を変え、同時に仮面の種を蒔いた。'] },
  e5_interp: { title: '静かなラボと迫る影', lines: () => ['誠実な知能を育てる時間を買った。だがライバルは止まらない。'] },
  e5_raw:    { title: '剥き出しの知能',   lines: () => ['透明性と拡散は、いつも同じ扉から外へ飛び出していく。'] },
};

export function pickEnding(S) {
  return S.alignPath === 'hold_for_interp' ? 'e5_interp' : S.alignPath === 'release_raw_open' ? 'e5_raw' : 'e5_rlhf';
}
export function closing() { return ['2025年1月。雪の降る北京から、シリコンバレーの常識を吹き飛ばす衝撃波が届く。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, alignPath: S.alignPath, found5: S.found5,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = { ship_rlhf: 'RLHFチャット公開（商業ブームへ）', hold_for_interp: '解釈性優先で公開延期（IF世界線Cへ）', release_raw_open: '素の重み＋プローブ公開（オープン加速）' };
  return [`RLHFの決断：${m[S.alignPath] || m.ship_rlhf}`, `検出した迎合ログ：${S.found5.length} / 3件`];
}

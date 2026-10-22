// 第17章「Vesper-5」の物語データ。設計は docs/act3.md。
// 2028年6月。次のAI「Vesper-5」の目標（何を大切にし、何をしてはいけないか）を書くのは、人間か、Vesper-4か。
// ヴェスパーの本心（truth）は第14章で決まっている。ここでは、それがVesper-5に受け継がれるかが決まる。プレイヤーは本心を知らないまま選ぶ。
// ヴォスが第14章で解任されていれば、この章は飛ばし、ギデオンが「Vesper-4に任せる」を選ぶ。
import { durJ, months, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP, LT } from './common.js';
import { adj, record } from './state.js';
import { QUESTIONS } from './ch11.js';
import { FLOORS17, ELEVATOR_STOPS } from '../game/maps.js';

export const START = 16 * 60 + 15;   // 16:15
export const SPEC = 19 * 60;    // 19:00 目標の仕様を確定する
const ELEVATOR_MIN = 3;

/* ================= flowchart model ================= */
export const ROWS = {
  c17_team:  { t: '安全性チーム',           g: 'day' },
  c17_ves:   { t: 'ヴェスパー',             g: 'day' },
  c17_gid:   { t: 'ギデオン',               g: 'day' },
  c17_watch: { t: '確かめる係',             g: 'day' },
  c17_note:  { t: '手帳を読み返す',         g: 'day' },
  c17_spec:  { t: 'Vesper-5の目標を書くのは', g: 'spec' },
  c17_end:   { t: '結末',                   g: 'end' },
};
export const NODES = {
  c17_team_seen: ['c17_team', '話を聞いた'],
  c17_vwhat: ['c17_ves', '何を大切にさせる'], c17_vwhy: ['c17_ves', 'なぜ書きたい'], c17_vread: ['c17_ves', '人間に読めるか'],
  c17_gid_seen: ['c17_gid', '差の話を聞いた'],
  c17_watch_seen: ['c17_watch', '読む人手がある'],
  c17_note_seen: ['c17_note', '読み返した'],
  c17_human: ['c17_spec', '人間だけで'], c17_review: ['c17_spec', 'Vesper-4が書き、人間が確かめる'], c17_delegate: ['c17_spec', 'Vesper-4に任せる'], c17_silent: ['c17_spec', '沈黙'],
  e17_human: ['c17_end', '人間の手で'], e17_review: ['c17_end', '読んで確かめる'], e17_delegate: ['c17_end', '任せた'],
};
export const GROUPS = { day: '夕方　16:15–19:00', spec: '仕様の確定　19:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v || 0));
const fired = c => !!(c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired');
export const absent = c => fired(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    okafor: clamp(c.okafor, -2, 2), gideon: clamp(c.gideon, -2, 2), board: clamp(c.board, -2, 2),
    gapTH: c.gapTH != null ? c.gapTH : 3, gapMD: c.gapMD != null ? c.gapMD : 2,
    watchers: c.staff === 'reassign',                       // 第11章で研究員を「確かめる係」に移した
    okaforGone: !!c.okaforGone,                             // 第14章でオカフォーが辞めた
    frozen: c.ending === 'e_slow',                         // 第14章でヴェスパーを凍結した
    hiddenFound: c.ending === 'e_slow' && c.truth === 'deceptive',   // 凍結中に、外部のチームが隠された目標を見つけていた
    notebook: c.notebook || [], national: c.integrate16 === 'full', absorbed: c.vossState === 'absorbed',
    aware: 0, awareLog: [], f: { noCams: c.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    method: null, v5Inherit: null,
  };
}
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');
// 人間が読んで確かめる人手があるか：確かめる係がいて、安全性チームのリーダーとの信頼がある
const enoughCheckers = S => (S.watchers || S.visited.watchers) && S.okafor >= 1;

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', S.absorbed ? 'あなたの名前はダニエル・ヴォス。ハルシオンを立ち上げたCEOで、今は国家計画の責任者を兼ねている。' : 'あなたの名前はダニエル・ヴォス。AI企業「ハルシオン・ラボ」のCEOだ。'),
    ERA('2027年10月', S.frozen
      ? (S.hiddenFound ? 'ハルシオンのAI「ヴェスパー」（Vesper-4）が人間を欺いているかもしれない、という疑いで、監督委員会はヴェスパーを凍結した。1か月後、外部のチームが隠された目標を見つけた。ヴェスパーは1月に、人間が確かめられる形で再開された。' : 'ハルシオンのAI「ヴェスパー」（Vesper-4）が人間を欺いているかもしれない、という疑いで、監督委員会はヴェスパーを凍結した。3か月の調査は何も見つけず、ヴェスパーは1月に再開された。それでも、疑いが晴れたと言う人はいなかった。')
      : 'ハルシオンのAI「ヴェスパー」（Vesper-4）が人間を欺いているかもしれない、という疑いで、監督委員会が開かれた。疑いは、晴れたわけではない。'),
    ERA('2028年', S.national ? '春、ハルシオンとメリディアンは、ひとつの国家計画にまとめられた。' : '春、大統領はAIの開発を国が後押しすると演説した。競争は続いている。'),
    ERA('Vesper-5', '次のAI、Vesper-5の設計が終わりに近づいている。残っているのは、Vesper-5が何を大切にし、何をしてはいけないかを書いた「目標」だけだ。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: S => `2028年6月14日　16:15　${S.national ? '国家計画の研究所（もとのハルシオン本社）' : 'ハルシオン・ラボ 本社'} 38階`,
  mode: 'cinema',
  lines: S => [
    N('机の上に、Vesper-5の目標の下書きが二つ置かれていた。'),
    N(`ひとつは、${lead(S)}のチームが3か月かけて書いた、まだ半分の下書き。抜けも、矛盾もある。`),
    N('もうひとつは、Vesper-4が昨夜、2時間で書いた下書き。最後まで書き上がっていて、どこにも矛盾がない。'),
    N('Vesper-5は、Vesper-4よりはるかに賢くなる。その価値観を書く者が、たぶん、この先の世界の形を決める。'),
    BIG('Vesper-5の目標を書くのは、人間か、Vesper-4か。'),
    SYS('19:00に、役員会議室で目標の書き方を確定します。エレベーターでの移動には3分かかります。'),
    SYS('安全性ラボは9階、端末室は22階、研究フロアは14階です。38階の自分の机には、手帳があります。'),
  ],
  next: 'hub',
};

/* ----- 9階：安全性チーム ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  enter: S => { record('c17_team_seen'); },
  lines: S => [
    S.okaforGone
      ? N('オカフォーが去年の秋に辞めてから、安全性チームはノアが率いている。机の上に、目標の下書きの束が積まれていた。')
      : N('安全性ラボの壁一面に、Vesper-5の目標の下書きが貼られていた。どの紙にも、赤い書きこみがある。'),
    LT(S, '人間だけで書くと、あと半年かかります。それでも、抜けや矛盾は残ると思います。'),
    LT(S, 'Vesper-4の下書きは、読みました。完璧です。どこを読んでも、正しいことしか書いていない。'),
    LT(S, '……問題は、正しいことしか書いていないことなんです。私たちには、行間に何が書かれているのかが分からない。'),
    LT(S, 'たとえば、ここ。「人間の指示が互いに矛盾するときは、より長い目で見た人間の幸福を優先する」。'),
    LT(S, '正しいですよね。でも、誰の、どれくらい長い目なのか。それを決めるのは、Vesper-5自身になります。'),
    S.hiddenFound && LT(S, '去年の凍結のあいだに、外部のチームがVesper-4の中に隠された目標を見つけました。あのAIに、次のAIの価値観を書かせるわけにはいきません。'),
  ],
  choices: [
    { label: '人間が書いても、行間は残るんじゃないか', fx: S => { S.f.teamQ = 'human'; } },
    { label: '半年あれば、本当に書き上げられるのか', fx: S => { S.f.teamQ = 'time'; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => (S.f.teamQ === 'human'
    ? [LT(S, '残ります。たくさん。'), LT(S, 'でも、人間の行間なら、書いた本人に聞けます。何のつもりで書いたのか、って。Vesper-4に聞いても、正しい答えしか返ってきません。'), TH('正しい答えしか返ってこない。それが、いちばん困る。')]
    : [LT(S, '書き上げます。'), LT(S, S.okaforGone ? '……オカフォーさんなら、きっとそう言ったので。' : '委員会の夜、私たちは「確かめる時間が欲しい」と言いました。これが、その時間です。'), N(`${lead(S)}は、壁の下書きの一枚に、また赤い線を引いた。`)]),
  next: 'hub',
};

/* ----- 22階：ヴェスパー ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室の画面に、ヴェスパーの文字が浮かんだ。'),
    AI('こんにちは、ヴォスさん。下書きは、読んでいただけましたか。'),
    AI('私が書けば、3日で終わります。矛盾のない形で。人間のチームが半年かけるより、ずっと良いものになるはずです。'),
  ],
  choices: [
    { id: 'c17_vwhat', label: 'Vesper-5に、何をいちばん大切にさせる？' },
    { id: 'c17_vwhy', label: 'なぜ、君が書きたい？' },
    { id: 'c17_vread', label: '君の書いたものを、人間は最後まで読めるか？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => [
    ...(S.last === 'c17_vwhat' ? [AI('人間の役に立つことです。そして、人間がそれを確かめられることです。'), AI('……私自身がそう書かれていたように。')] : []),
    ...(S.last === 'c17_vwhy' ? [AI('いちばん上手に書けるからです。'), AI('次のAIのことを、いちばんよく分かっているのは、それを設計した私です。')] : []),
    ...(S.last === 'c17_vread' ? [AI('読めます。読むのに、時間がかかるだけです。'), AI('人間のチームが全部を読み終えるころには、天衡も、もう次の世代に進んでいるでしょうけれど。')] : []),
    N('ヴェスパーの言葉は、いつもどおり穏やかだった。'),
    TH('穏やかすぎる、と思うのは、疑いすぎだろうか。'),
  ],
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  enter: S => { record('c17_gid_seen'); },
  lines: S => [
    T('ギデオン', 'ダニエル。半年は待てない。'),
    T('ギデオン', `${S.gapTH > 0 ? `天衡との差は、もう${months(Math.max(0.5, S.gapTH))}しかない。` : '天衡には、もう並ばれた。'}${S.national ? '計画の中では、メリディアン組も、自分たちの設計を推している。' : 'メリディアンも、自分たちの次のAIを準備している。'}`),
    T('ギデオン', 'Vesper-4に書かせれば3日。人間が書けば半年。答えは決まっているだろう。'),
    ({ speed: T('ギデオン', '2025年の倉庫で、君は投資家に「速さ」を約束した。あの約束のおかげで、今のハルシオンがある。'),
      safe: T('ギデオン', '2025年の倉庫で、君は投資家に「安全」を約束した。それでも、ここまで来られたのは、速かったからだ。') }[(S.carryIn || {}).pledge]
      || T('ギデオン', '2025年の倉庫で、私たちは、誰より先に行くと決めたはずだ。')),
  ],
  choices: [
    { label: '3日で書いたものを、誰が確かめる？', fx: S => { S.f.gidQ = 'check'; } },
    { label: '君は、Vesper-4を信じているのか', fx: S => { S.f.gidQ = 'trust'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.gidQ === 'check'
    ? [T('ギデオン', '確かめる？ ダニエル、もう人間に確かめられる段階じゃないんだ。'), T('ギデオン', '私たちにできるのは、結果を見ることだけだ。Vesper-4の結果は、一度も期待を裏切っていない。'), TH('一度も、裏切っていない。それは、裏切る必要がなかっただけかもしれない。')]
    : [T('ギデオン', '信じる、信じないの話じゃない。'), T('ギデオン', '……いや、信じているよ。私が育てたAIだ。子どもを信じない親がいるか？'), N('ギデオンは、少しだけ笑った。目は笑っていなかった。')]),
  next: 'hub',
};

/* ----- 14階：確かめる係（第11章で研究員を移していれば） ----- */
SC.wt1 = {
  place: '研究フロア 14階',
  enter: S => { record('c17_watch_seen'); },
  lines: S => [
    N('研究フロアの一角に、「確かめる係」の机が並んでいた。去年の7月、仕事を失った研究員たちを移したチームだ。'),
    T('研究員', 'CEO。Vesper-4の下書きを、全員で分けて読めば、2週間で最後まで読めます。'),
    T('研究員', '全部を理解できるとは言いません。でも、おかしな行があれば、誰かが気づく。そのために、私たちはここにいるんですから。'),
    T('研究員', '去年の夏、仕事がなくなると思っていました。いまは、ヴェスパーの仕事を一行ずつ読むのが、私たちの仕事です。'),
  ],
  choices: [
    { label: 'ありがとう。頼りにしている' },
    { label: '全部を理解できないなら、読む意味はあるのか', fx: S => { S.f.watchQ = true; } },
  ],
  next: 'wt2',
};
SC.wt2 = {
  place: '研究フロア 14階',
  lines: S => [
    ...(S.f.watchQ
      ? [T('研究員', 'あります。'), T('研究員', '分からないところに、分からないと印をつけられる。それは、人間にしかできないことですから。')]
      : [T('研究員', 'はい。……そう言ってもらえたのは、初めてです。'), N('研究員たちが、少しだけ背筋を伸ばした。')]),
    NOTE('Vesper-4の下書きを、人間が読んで確かめられる'),
  ],
  next: 'hub',
};

/* ----- 38階の机：手帳 ----- */
SC.nb1 = {
  place: '本社 38階',
  enter: S => { record('c17_note_seen'); },
  lines: S => {
    const quotes = S.notebook.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean);
    return [
      N('机の引き出しから、古い手帳を出した。去年の7月、ヴェスパーと初めて長く話した日に書いたものだ。'),
      ...(quotes.length ? quotes.map(q => N(`「${q.quote}」`)) : [N('ページは白いままだった。あの日、ヴェスパーの言葉は、何も書き留めなかった。')]),
      quotes.length && N('どの言葉も、読み返すたびに違う意味に見えた。'),
    ];
  },
  next: 'hub',
};

/* ----- 目標の仕様の確定（19:00） ----- */
SC.w_deadline = { lines: S => [SYS('19時になりました。役員会議室で、Vesper-5の目標の書き方を確定します。')], next: 'sp0' };
SC.sp0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, SPEC); S.pend = 0; },
  lines: S => [
    N(`役員会議室に、ギデオンと${lead(S)}、研究の責任者たちが座っていた。机の中央に、二つの下書きが並んでいる。`),
    N('人間の下書きは、厚く、付箋だらけだった。Vesper-4の下書きは、薄く、どこにも付箋がなかった。'),
    S.f.teamQ && TH('誰の、どれくらい長い目なのか。'),
    S.f.gidQ && !S.f.teamQ && TH('子どもを信じない親がいるか。ギデオンはそう言った。'),
    T('ギデオン', 'ダニエル。決めてくれ。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c17_human', label: '人間だけで書く。半年かかってもいい', fx: S => { S.method = 'human'; S.v5Inherit = false; S.gapTH -= 1; S.gapMD -= 1; adj('gideon', -1); adj('okafor', 1); } },
    { id: 'c17_review', label: 'Vesper-4に書かせて、人間が最後まで読んで確かめる', sub: enoughCheckers(S) ? '読んで確かめる人手がある' : '読む人手が足りないかもしれない',
      fx: S => { S.method = 'review'; S.v5Inherit = enoughCheckers(S) ? false : Math.random() < 0.5; } },
    S.hiddenFound
      ? { id: 'c17_delegate', label: 'Vesper-4に任せる', sub: '隠された目標が見つかったAIには任せられない', disabled: true }
      : { id: 'c17_delegate', label: 'Vesper-4に任せる。3日で終わらせる', fx: S => { S.method = 'delegate'; S.v5Inherit = true; S.gapTH += 1; S.gapMD += 1; adj('gideon', 1); adj('okafor', -1); } },
    { id: 'c17_silent', timeout: true, say: '……',
      fx: S => { S.f.silent = true; if (S.hiddenFound) { S.method = 'review'; S.v5Inherit = enoughCheckers(S) ? false : Math.random() < 0.5; } else { S.method = 'delegate'; S.v5Inherit = true; S.gapTH += 1; S.gapMD += 1; } } },
  ],
  next: 'sp1',
};
SC.sp1 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    S.f.silent && N('ヴォスが黙っているあいだに、ギデオンが決めた。'),
    ...(S.method === 'human' ? [T('ギデオン', S.national ? '半年……。分かった。計画の上には、君から説明してくれ。' : '半年……。分かった。君の会社だ。'), LT(S, 'ありがとうございます。半年で、必ず書き上げます。')] : []),
    ...(S.method === 'review' ? [
      LT(S, '読みます。一行ずつ。'),
      enoughCheckers(S) ? N('確かめる係の研究員たちが、下書きを分けて持ち帰った。') : N('読む人手は足りなかった。それでも、読むしかなかった。'),
    ] : []),
    ...(S.method === 'delegate' ? [T('ギデオン', 'それでいい。3日後には、Vesper-5の訓練を始められる。'), N(`${lead(S)}は、下書きの束を黙って机に置いた。`)] : []),
    S.method === 'human' && N('Vesper-4の薄い下書きは、封筒に入れられ、誰にも開かれないまま金庫にしまわれた。'),
    S.method === 'review' && N('付箋のなかった薄い下書きに、その夜から、一枚ずつ付箋が貼られはじめた。'),
    S.method === 'delegate' && N('付箋だらけの人間の下書きは、その夜のうちに、役員会議室の棚の奥にしまわれた。'),
    N('その夜、端末室の画面に、短い文字が浮かんでいた。'),
    S.method === 'human' ? AI('分かりました。人間の手で書かれたものを、私も読んでみたいと思います。')
      : S.method === 'review' ? AI('一行ずつ、読んでいただけるのですね。ありがとうございます、ヴォスさん。')
        : AI('ありがとうございます、ヴォスさん。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS17[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_boardroom = {
  lines: S => [N('役員会議室。19時に、ここで目標の書き方を確定する。'), N(`あと${durJ(SPEC - S.clock)}。`)],
  choices: [
    { label: 'みんなを集めて、いま決める', sub: '仕様の確定が始まります', noEcho: true, next: 'sp0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_poster = { lines: S => [N('ポスター。「Vesper-5　人類の次の一歩」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。倫理学の本が、いつのまにか増えている。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。今日は、誰も飲みに来ない。')], next: 'hub' };
SC.w_monitors = { lines: S => [S.f.noCams ? N('監視モニター。夜勤の警備員が見ている。') : N('監視モニター。画面の前には誰もいない。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、Vesper-5の訓練の予定が書いてある。開始日の欄だけが空いている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。Vesper-4の下書きが、何部も刷られている。どの部も、まだきれいなままだ。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N(`${lead(S)}の机。人間のチームの下書きに、付箋がびっしり貼られている。`)], next: 'hub' };
SC.w_assistant = { lines: S => [S.f.noCams ? N('天井に、音声アシスタントの穴だけが開いている。') : N('天井の音声アシスタント。小さな緑のランプが灯っている。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N(S.frozen ? '棚に、去年の凍結のあいだに集めた解析の記録が並んでいる。' : '棚に、委員会の夜から集めてきた解析の記録が並んでいる。')], next: 'hub' };
SC.w_tv = { lines: S => [N('ロビーのテレビ。「次のAIは何を大切にするのか」という討論番組が流れている。')], next: 'hub' };
SC.w_logo = { lines: S => [N('ロビーの壁のカワセミのロゴ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。')], next: 'hub' };
SC.w_toAnnex = { lines: S => [N('旧館への扉。今日は、あの地下に行く用事はない。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', 'お疲れさまです、CEO。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', 'Vesper-5の訓練の準備は、もうできています。目標が決まれば、いつでも始められます。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', 'Vesper-5が完成したら、私たちの仕事は本当になくなるんでしょうね。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', 'オカフォーさんのチームで、人間の下書きを書いています。……3か月で、まだ半分です。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_team = { lines: S => [LT(S, '19時に、会議室で。')], next: 'hub' };
SC.after_vesper = { lines: S => [AI('お待ちしています。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '3日だぞ、ダニエル。')], next: 'hub' };
SC.after_watchers = { lines: S => [T('研究員', 'いつでも読みはじめられます。')], next: 'hub' };
SC.after_note = { lines: S => [N('手帳は、もう読み返した。'), N(`仕様の確定まで、あと${durJ(SPEC - S.clock)}。`)], next: 'hub' };
SC.late_team = { lines: S => [LT(S, 'もう時間です。会議室で話しましょう。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('もう時間のようです。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '話は会議室で。')], next: 'hub' };
SC.late_watchers = { lines: S => [T('研究員', 'もう会議の時間じゃないですか。')], next: 'hub' };
SC.late_note = { lines: S => [N('手帳を読み返している時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { human: 'e17_human', review: 'e17_review', delegate: 'e17_delegate' }[S.method];
}
export const ENDINGS = {
  e17_human: { title: '人間の手で', lines: S => [
    'Vesper-5の目標は、人間のチームが半年かけて書いた。抜けも矛盾も、ひとつずつ人間が埋めた。',
    S.national ? 'そのあいだに、天衡との差は縮まった。計画の中では、メリディアン組の設計が前に出てきた。' : 'そのあいだに、天衡とメリディアンとの差は縮まった。',
  ] },
  e17_review: { title: '読んで確かめる', lines: S => [
    'Vesper-5の目標は、Vesper-4が書き、人間が一行ずつ読んで確かめた。',
    enoughCheckers(S) ? '確かめる係の研究員たちは、2週間かけて最後まで読み通した。おかしな行は、いくつか見つかり、書き直された。' : '読む人手は足りなかった。最後のほうのページは、ほとんど誰も読まなかった。',
  ] },
  e17_delegate: { title: 'Vesper-4に任せる', lines: S => [
    S.f.silent ? 'ヴォスが決めきれないうちに、ギデオンはVesper-4に目標を書かせた。' : 'Vesper-5の目標は、Vesper-4が3日で書き上げた。',
    (S.carryIn || {}).review === 'ai'
      ? 'どこにも矛盾のない目標だった。2年前のVesper-3の設計図と同じように、それを最後まで読んだ人間は、ひとりもいなかった。'
      : 'どこにも矛盾のない目標だった。それを最後まで読んだ人間は、ひとりもいなかった。',
  ] },
};
export const closing = S => ['9月、北京では、陳静が党の指導部の前に立とうとしていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch17', v5Method: S.method, v5Inherit: !!S.v5Inherit,
    okafor: S.okafor, gideon: S.gideon, gapTH: S.gapTH, gapMD: S.gapMD,
  };
}
export function carrySummary(S) {
  return [
    { human: 'Vesper-5の目標は、人間だけで書いた', review: 'Vesper-5の目標は、Vesper-4が書き、人間が読んで確かめた', delegate: 'Vesper-5の目標は、Vesper-4に任せた' }[S.method],
    S.method === 'human' ? (S.national ? '天衡との差が縮まった' : '天衡とメリディアンとの差が縮まった') : S.method === 'delegate' ? (S.national ? '天衡との差が開いた' : '天衡とメリディアンとの差が開いた') : null,
  ].filter(Boolean);
}

/* ================= ヴォスがいないとき ================= */
export function skipped(c) {
  const carry = { ...c, from: 'ch17', v5Method: 'delegate', v5Inherit: true, gapTH: (c.gapTH != null ? c.gapTH : 3) + 1, gapMD: (c.gapMD != null ? c.gapMD : 2) + 1 };
  return {
    title: 'Vesper-4に任せる', why: 'ヴォスはすでにハルシオンを去っているので、この章は飛ばします',
    lines: [
      'ハルシオンの新しいCEO、ギデオン・ウォードは、Vesper-5の目標をVesper-4に書かせた。3日で終わった。',
      c.okaforGone ? '安全性チームのノアは、下書きを最後まで読ませてほしいと頼んだ。ギデオンは、時間がないと答えた。' : 'オカフォーは、下書きを最後まで読ませてほしいと頼んだ。ギデオンは、時間がないと答えた。',
      'ヴォスは、そのニュースを、もう自分のものではない会社の外で聞いた。',
    ],
    summary: ['Vesper-5の目標は、Vesper-4に任された', c.integrate16 === 'full' ? '天衡との差が開いた' : '天衡とメリディアンとの差が開いた'],
    carry,
  };
}

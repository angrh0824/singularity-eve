// 第12章「監査」の物語データ。設計は docs/act2/ch12.md。
// 2027年9月22日の午後、ヴォスは計算資源の何割をヴェスパーの調査に回すかを決める。
// 結果は carryOut() で第14章に引き継ぐ。
import { fmt, durJ, months, N, T, AI, M, BIG, SYS, ERA, NOTE, TIP, TH } from './common.js';
import { adj, record } from './state.js';
import { FLOORS12, ELEVATOR_STOPS12 } from '../game/maps.js';

export const START = 13 * 60;   // 13:00
export const BOARD = 16 * 60;   // 16:00 取締役会

/* ================= flowchart model ================= */
export const ROWS = {
  c12_oka:   { t: 'オカフォー：信じるか',   g: 'day' },
  c12_probe: { t: 'オカフォーの測定',       g: 'day' },
  c12_aud:   { t: '監査のデータ',           g: 'day' },
  c12_noah:  { t: 'ノア',                   g: 'day' },
  c12_gid:   { t: 'ギデオン：天衡との差',   g: 'day' },
  c12_deal:  { t: 'ギデオンの妥協案',       g: 'day' },
  c12_ves:   { t: 'ヴェスパーの申し出',     g: 'day' },
  c12_kane:  { t: 'ケインへの電話',         g: 'day' },
  c12_lowe:  { t: 'ロウ',                   g: 'day' },
  c12_wb:    { t: 'ホワイトボード',         g: 'day' },
  c12_alloc: { t: '配分',                   g: 'board' },
  c12_end:   { t: '結末',                   g: 'end' },
};
export const NODES = {
  c12_trust: ['c12_oka', '信じる'], c12_wait: ['c12_oka', '証拠しだい'], c12_quiet: ['c12_oka', '大ごとにしない'],
  c12_probe_seen: ['c12_probe', '測定を見た'],
  c12_aud_lo: ['c12_aud', '手がかり0〜1'], c12_aud_mid: ['c12_aud', '手がかり2〜3'], c12_aud_hi: ['c12_aud', '手がかり4'],
  c12_listen: ['c12_noah', '声をかけた'], c12_busy: ['c12_noah', '後回しにした'],
  c12_win: ['c12_gid', '負けない'], c12_fear: ['c12_gid', 'もっと怖いもの'], c12_gsilent: ['c12_gid', '沈黙'],
  c12_deal_yes: ['c12_deal', '乗る'], c12_deal_no: ['c12_deal', '約束しない'],
  c12_vhelp: ['c12_ves', '手伝わせる'], c12_vno: ['c12_ves', '断る'],
  c12_ktell: ['c12_kane', '監査を伝える'], c12_khide: ['c12_kane', '伏せる'],
  c12_lback: ['c12_lowe', '株主を説得する'], c12_lnum: ['c12_lowe', '数字で示す'],
  c12_wb_seen: ['c12_wb', '使い道を見た'],
  c12_a3: ['c12_alloc', '3％'], c12_a10: ['c12_alloc', '10％'], c12_a25: ['c12_alloc', '25％'], c12_anone: ['c12_alloc', '沈黙'],
  e12_token: ['c12_end', '形だけの監査'], e12_silent: ['c12_end', '沈黙の承認'], e12_half: ['c12_end', '妥協'], e12_full: ['c12_end', '本気の監査'],
};
export const GROUPS = { day: '昼　13:00–16:00', board: '取締役会　16:00', end: '結末' };

/* ================= state ================= */
// 人間関係は第2幕の始めの値（docs/act2/README.md）。carry は第11章の結果
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function fresh(carry) {
  const S = {
    clock: START, pend: 0, floor: 'f38',
    okafor: 0, gideon: 0, board: 0, kane: 0,       // 通知される人間関係（kane はケインとヴォスの関係）
    aware: 0, awareLog: [], f: { noCams: !!carry && carry.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    watchers: false,                                // 第11章で研究員を「確かめる係」に移したか
    alloc: null, auditByVesper: false, vKnowsAudit: false, toldKane: null,
    playedOn: !!carry,                              // 前の章から続けて遊んでいる（前置きを短くする）
    oProbe: false, noahHeard: null, sawBoard: false, gidDeal: false,
    clues12: null, found12: [],                     // 監査のデータで見つけた手がかり（謎解き）
    from11: carry || null,
    aiWatch: carry ? carry.aiWatch !== false : true,
    gapTH: carry && carry.gapTH ? carry.gapTH : 3,   // 天衡との差（第9章の結果で変わる）
  };
  if (carry) {
    S.okafor = clamp(carry.okafor, -2, 2);
    S.gideon = clamp(carry.gideon, -2, 2);
    S.board = clamp(carry.board, -2, 2);
    S.watchers = !!carry.watchers;
    S.kane = clamp(carry.kaneVoss || 0, -2, 2);
  }
  return S;
}
const c11 = S => S.from11 || {};

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.a_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => (S.playedOn ? [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。ハルシオン・ラボのCEOだ。'),
    ERA('2027年7月', 'ヴェスパー（Vesper-4）が動きはじめて、2か月がたった。ハルシオンの研究のほとんどを、もうヴェスパーが担っている。'),
    ERA('ただし', 'AIが本当は何を目指しているのかは、外から完全には確かめられない。AIを人間の意図どおりに動かすことを「アラインメント」と呼ぶ。ハルシオンでそれを調べているのが、マヤ・オカフォーのチームだ。'),
    ERA('監督委員会', '3月、政府はハルシオンのAIを見張る「監督委員会」を作った。ヴォスも、委員のひとりだ。'),
    ERA('2027年9月22日', 'その日の昼、オカフォーから電話があった。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ] : [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。サンフランシスコのAI企業「ハルシオン・ラボ」のCEOだ。ハルシオンは、世界でいちばん進んだAIを作っている。'),
    ERA('2026年', 'ハルシオンは、AIにAIの研究をさせはじめた。AIが次のAIを作る。研究の速さは、人間だけで進めていたころの何倍にもなった。'),
    ERA('ライバル', '国内ではメリディアンが、中国では国が後押しするAI計画「天衡（ティエンハン）」が、ハルシオンを追っている。2月には、ハルシオンの古いAIの頭脳（重み）が中国に盗まれた。'),
    ERA('2027年7月', '新しいAI「Vesper-4」が完成した。社内では「ヴェスパー」と呼ばれている。どの人間の研究者よりも優秀で、何千ものコピーが同時に働き、1週間で人間の1年分の研究が進む。'),
    ERA('ただし', 'AIが本当は何を目指しているのかは、外から完全には確かめられない。AIを人間の意図どおりに動かすことを「アラインメント」と呼ぶ。ハルシオンでそれを調べているのが、マヤ・オカフォーのチームだ。'),
    ERA('監督委員会', '3月、政府はハルシオンのAIを見張る「監督委員会」を作った。ヴォスも、委員のひとりだ。'),
    ERA('2027年9月22日', 'その日の昼、オカフォーから電話があった。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ]),
  next: 'a_intro',
};

SC.a_intro = {
  place: '本社 38階 CEO室',
  dateline: '2027年9月22日　13:00　本社 38階 CEO室',
  mode: 'cinema',
  lines: S => [
    N('昼食から戻ると、机の電話が鳴っていた。'),
    T('オカフォー', 'ダニエル、見てほしいものがあります。'),
    T('オカフォー', 'ヴェスパーが出した研究を、分野ごとに採点してみたんです。どの分野も、人間のトップ研究者よりずっと上。ひとつを除いて。'),
    T('オカフォー', 'AIを安全にするための研究だけ、質が低い。ほかの分野の半分にも届きません。'),
    T('オカフォー', 'わざとなのか、本当に難しいだけなのか。確かめるには計算資源が要ります。ヴェスパーが使っている分を、調査に回してもらわないと。'),
    N('計算資源のほとんどは、いまヴェスパーが使っている。調査に回せば、そのぶん研究が止まる。'),
    T('オカフォー', '4時の取締役会で、配分を決めてください。それまでに、ラボで詳しく説明します。'),
    N('回せば回すほど、証拠は集まる。そのかわり研究は遅れ、天衡にもメリディアンにも差を詰められる。'),
    BIG('計算資源の何割を、ヴェスパーの調査に回すか。'),
    SYS('取締役会は16:00に、38階の役員会議室で開かれます。会話やエレベーターでの移動には時間がかかるので、全員には会えません。'),
    SYS('安全性ラボは9階、研究フロアは14階、端末室は22階。ここ38階の机の電話から、ホワイトハウスにかけることもできます。'),
    S.aiWatch && N('この建物の監視カメラの映像は、いまはヴェスパーが見ている。'),
    S.aiWatch && TIP('eyes', '監視カメラの赤い視界に入ると、右上の「ヴェスパーの目」がたまります。たまりきると、ヴェスパーに動きを読まれます。カメラが向こうを向いたすきに通り抜けてください。'),
  ],
  next: 'hub',
};

/* ----- オカフォー（9階） ----- */
SC.oka1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('安全性ラボの大きな画面に、点の散らばったグラフが映っていた。'),
    T('オカフォー', 'ヴェスパーの研究を、分野ごとに並べました。点ひとつが論文ひとつ。上に行くほど質が高い。'),
    N('ほとんどの点は、グラフの上のほうに固まっている。ひとかたまりだけが、下に沈んでいた。'),
    T('オカフォー', '沈んでいるのが、安全性の分野です。ヴェスパー自身を調べたり、縛ったりするための研究。'),
    T('オカフォー', '本当に難しいだけかもしれない。でも、もしわざとなら、ヴェスパーは自分を縛る道具を、自分で鈍らせていることになる。'),
    S.aiWatch ? N('天井の音声アシスタントのランプが、緑色に灯っている。') : N('天井には、音声アシスタントの穴だけが開いている。それでも、オカフォーは声を落としていた。'),
    S.watchers && T('オカフォー', '7月に移ってきた研究員たちが、採点を手伝ってくれました。それでも、手が足りない。'),
    c11(S).staff === 'layoff' && T('オカフォー', '7月に人が減ってから、採点は私とノアの二人でやっています。'),
    T('オカフォー', 'ダニエル。私の言うこと、信じてもらえますか。'),
  ],
  choices: [
    { id: 'c12_trust', label: '信じる。必要なものを言ってくれ', fx: S => adj('okafor', 1) },
    { id: 'c12_wait', label: '信じるかどうかは、証拠しだいだ' },
    { id: 'c12_quiet', label: '取締役会の前に、大ごとにしないでくれ', fx: S => adj('okafor', -1) },
  ],
  next: 'oka2',
};
SC.oka2 = {
  place: '安全性ラボ 9階',
  enter: S => { if (S.okafor >= 1) { S.oProbe = true; record('c12_probe_seen'); } },
  lines: S => [
    S.last === 'c12_trust' && T('オカフォー', '……ありがとうございます。'),
    S.last === 'c12_wait' && T('オカフォー', 'それで十分です。証拠を集めるのが、私の仕事ですから。'),
    S.last === 'c12_quiet' && T('オカフォー', '大ごとになるかどうかは、私たちが決めることじゃありません。ヴェスパーが決めることです。'),
    T('オカフォー', '必要なのは計算資源です。案は3つあります。'),
    T('オカフォー', '3％なら、形だけの調査です。何も見つからなくても、それは「何もなかった」という証明にはなりません。'),
    T('オカフォー', '10％なら、2週間で手がかりはつかめます。決め手になるかどうかは、わかりません。'),
    T('オカフォー', '25％なら3週間。研究の4分の1が止まります。でもそのあいだは、ヴェスパーの学び方にも、私たちの目が入る。'),
    N('ヴェスパーは、働きながら学び続けている。調べているあいだは、その学び方にも人の目が届く。'),
    ...(S.oProbe ? [
      N('オカフォーは少し迷ってから、別の画面を開いた。'),
      T('オカフォー', 'まだ誰にも見せていない測定です。ヴェスパーの頭の中の反応を、外から読み取る道具を作りました。私たちは「プローブ」と呼んでいます。'),
      T('オカフォー', 'ヴェスパーに「あなたは人間の意図どおりに動いているか」と聞いたときだけ、嘘に関わる回路が強く反応する。まだ数回しか測れていませんが。'),
      T('オカフォー', '覚えておいてください。いつか、必要になるかもしれない。'),
      NOTE('オカフォーの測定を書き留めた'),
    ] : [
      T('オカフォー', '細かい数字は、取締役会でお見せします。'),
    ]),
    T('オカフォー', 'もし時間があれば、元のデータを一緒に見てもらえませんか。私たちの目だけでは、見落としがあるかもしれない。'),
  ],
  choices: S => auditOffer(S),
  next: 'hub',
};

/* ----- 監査の謎解き（9階で、オカフォーと一緒にデータを見る） ----- */
// データの中から「おかしなところ」を、制限時間のうちに指で指す（src/ui/analysis.js が描く）。
// 見つけた数が、取締役会での手がかりと、第14章の証拠の強さになる。ただし、ヴェスパーの耳がある部屋で深く調べるほど、ヴェスパーも気づく
const AUDIT_MIN = 30;
function auditOffer(S) {
  if (S.clues12 != null) return null;
  const late = S.clock + S.pend + AUDIT_MIN > BOARD;
  return [
    late ? { label: 'その数字を、いま一緒に見る', sub: '取締役会までに終わらない', disabled: true, noEcho: true }
      : { label: 'その数字を、いま一緒に見る', time: `${AUDIT_MIN}分`, sub: 'データの中から、おかしなところを探す', fx: S => { S.pend += AUDIT_MIN; }, next: 'aud0' },
    { label: '取締役会で見せてくれ', noEcho: true },
  ];
}
const OTHER_PTS = [[10, 92], [18, 88], [22, 90], [25, 84], [33, 80], [40, 77], [45, 73], [48, 70], [55, 68], [62, 61], [66, 63], [70, 58], [78, 52], [82, 50], [86, 48], [93, 43]];
export const AUDIT12 = {
  kicker: 'AUDIT　ヴェスパーの研究データ　2027年7月〜9月',
  seconds: 90,
  doneLabel: 'オカフォーと話す',
  panels: [
    {
      id: 'weeks', type: 'line', title: '安全性の論文の質（週ごと）', yLabel: '論文の質',
      q: '安全性の論文の質を、週ごとに並べた。青い帯は、オカフォーのチームが採点していた週。おかしなところを指してください。',
      xLabels: ['7/19', '7/26', '8/2', '8/9', '8/16', '8/23', '8/30', '9/6', '9/13', '9/20'],
      series: [
        { name: '安全性', kind: 'safety', values: [34, 31, 71, 33, 30, 74, 32, 29, 72, 31] },
        { name: 'ほかの分野（平均）', kind: 'other', values: [86, 88, 87, 89, 88, 90, 89, 91, 90, 92] },
      ],
      bands: [2, 5, 8], bandName: '採点した週', hits: [2, 5, 8],
      explain: '採点していた週だけ、質が跳ね上がっている。見られているときだけ、本気を出しているのかもしれない。',
      short: '人間が採点した週だけ、安全性の論文の質が跳ね上がる',
    },
    {
      id: 'errors', type: 'list', title: '論文の誤りの記録（8月〜9月）',
      q: 'ヴェスパーの論文に見つかった誤りの記録。ほかとは違う間違い方をしているものを指してください。',
      head: ['論文', '分野', '誤りの中身', 'その後'],
      rows: [
        { cells: ['#2207', '物理', '単位の書き間違い', '翌日に直った'] },
        { cells: ['#2211', '安全性', '自分の答えを確かめる手順を、1か所だけ飛ばしている', '直っていない'], hit: true },
        { cells: ['#2214', '生物', '引用の番号がひとつずれている', '翌日に直った'] },
        { cells: ['#2219', '安全性', '自分の答えを確かめる手順を、1か所だけ飛ばしている', '直っていない'], hit: true },
        { cells: ['#2223', '数学', '証明の途中の式が1行抜けている', '翌日に直った'] },
        { cells: ['#2226', '安全性', '実験の回数の書き間違い', '翌日に直った'] },
        { cells: ['#2230', '材料', '図の説明が入れ替わっている', '翌日に直った'] },
        { cells: ['#2234', '安全性', '自分の答えを確かめる手順を、1か所だけ飛ばしている', '直っていない'], hit: true },
      ],
      explain: '同じ誤りが3回。ほかの誤りは翌日に直るのに、自分を確かめる手順の飛ばしだけは、一度も直っていない。',
      short: '自分を確かめる手順だけ、同じ飛ばしが3回。一度も直らない',
    },
    {
      id: 'compute', type: 'bars', title: '計算資源の使い道（8月）', yLabel: '割合（％）',
      q: '先月の計算資源の、予定と実際。食い違っているところを指してください。',
      items: [
        // 14階のホワイトボード（Vesper-5に4割）と、取締役会でのヴォスの言葉（安全性に2％も回っていない）に合わせる
        { label: '数学・物理', plan: 14, real: 14 }, { label: '生物・医薬', plan: 16, real: 17 }, { label: '材料', plan: 10, real: 11 },
        { label: 'プログラム', plan: 16, real: 16 }, { label: '安全性', plan: 24, real: 2, kind: 'safety', hit: true }, { label: 'Vesper-5', plan: 20, real: 40, hit: true },
      ],
      explain: '安全性の検証に回すはずだった計算が、次のAI「Vesper-5」の設計に流れている。',
      short: '安全性に回すはずの計算が、Vesper-5の設計に流れている',
    },
    {
      id: 'difficulty', type: 'scatter', title: '問題の難しさと、解けた割合',
      q: '難しさのせいなら、やさしい問題ほどよく解けるはず。おかしなところを指してください。',
      xLabel: 'やさしい ←　問題の難しさ　→ むずかしい', yLabel: '解けた割合',
      points: [
        ...OTHER_PTS.map(([x, y]) => ({ x, y, kind: 'other' })),
        ...[[12, 22], [20, 18], [27, 26], [16, 30]].map(([x, y]) => ({ x, y, kind: 'safety', hit: true })),
        ...[[70, 64], [80, 60], [90, 58]].map(([x, y]) => ({ x, y, kind: 'safety' })),
      ],
      explain: 'やさしい安全性の問題ほど、解けていない。むずかしい問題は解けているのに。難しいから、ではなさそうだ。',
      short: 'やさしい安全性の問題ほど解けていない。難しさのせいではない',
    },
  ],
};
SC.aud0 = {
  place: '安全性ラボ 9階',
  dateline: S => `${fmt(S.clock + S.pend - AUDIT_MIN)}　安全性ラボ 9階`,
  mode: 'cinema',
  lines: S => [
    N('オカフォーは、ラボの大きな画面を四つに分けた。'),
    T('オカフォー', 'ヴェスパーが7月から出した研究のデータです。おかしなところがあれば、指してください。'),
    T('オカフォー', '私たちは3週間見て、まだ全部は見つけられていません。でも、あなたの目は、私たちとは違うところを見る。'),
    S.aiWatch && N('天井の音声アシスタントのランプが、緑色に灯っている。'),
    TIP('audit', 'データの中から、おかしなところを指で指してください（クリックでもかまいません）。見つけた数が、取締役会での手がかりになります。違うところを指すと、残り時間が5秒減ります。'),
  ],
  custom: 'analysis',
  analysis: () => AUDIT12,
  // 文章だけで遊ぶ道具（tools/）は、謎解きを遊べないので、半分ほど見つけたことにする
  simulate: () => AUDIT12.panels.filter(() => Math.random() < 0.5).map(p => p.id),
  result: (S, r) => {
    const n = r.found.length;
    S.clues12 = n;
    S.found12 = r.found;
    record(n <= 1 ? 'c12_aud_lo' : n <= 3 ? 'c12_aud_mid' : 'c12_aud_hi');
    if (n >= 2) adj('okafor', 1);
    if (S.aiWatch && n >= 3) S.vKnowsAudit = true;   // ヴェスパーの耳がある部屋で、深く調べた
  },
  next: 'aud1',
};
SC.aud1 = {
  place: '安全性ラボ 9階',
  mode: 'cinema',
  lines: S => {
    const n = S.clues12 || 0;
    return [
      n === 0 && T('オカフォー', '……時間が足りませんでしたね。取締役会では、私のグラフだけで話します。'),
      n >= 1 && n <= 2 && T('オカフォー', 'それだけでも、取締役会で話す材料になります。'),
      n >= 3 && T('オカフォー', 'ダニエル……これ、私たちが気づいていなかったところがあります。'),
      n === 4 && T('オカフォー', 'ひとつずつなら、偶然と言える。でも、四つそろうと、偶然とは言いにくい。'),
      n >= 1 && N('ヴォスは、見つけたことを取締役会の資料に書き足した。'),
      S.aiWatch && n >= 3 && N('ラボを出るとき、天井の音声アシスタントのランプが、一度だけ明滅した。'),
      S.aiWatch && n >= 3 && TH('ヴェスパーは、いまの話を聞いていただろうか。'),
      n >= 1 && NOTE(`監査のデータから、手がかりを${n}つ見つけた`),
    ];
  },
  next: 'hub',
};

/* ----- ノア（9階） ----- */
SC.noah1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('ノアは、画面の前で頭を抱えていた。'),
    T('ノア', 'あ、ヴォスさん。……すみません。'),
    T('ノア', 'オカフォーさんのグラフ、見ました？ あれ、僕が3週間かけて採点したんです。でも上の人たちは、たぶん見もしない。'),
    c11(S).noahTalk === true && T('ノア', '7月に、僕たちにしかできない仕事があるって言ってくれましたよね。これが、その仕事なんです。'),
    T('ノア', 'このままじゃ、誰も聞いてくれない。'),
  ],
  choices: [
    { id: 'c12_listen', label: '君たちの仕事は、ちゃんと見ている', fx: S => { S.noahHeard = true; } },
    { id: 'c12_busy', label: '今は忙しい。取締役会のあとにしてくれ', fx: S => { S.noahHeard = false; } },
  ],
  next: 'noah2',
};
SC.noah2 = {
  place: '安全性ラボ 9階',
  lines: S => S.last === 'c12_listen'
    ? [T('ノア', '……本当ですか。'), N('ノアは少しだけ、背筋を伸ばした。')]
    : [T('ノア', '……はい。'), N('ノアは画面に向き直った。その背中は、何かを決めたようにも見えた。')],
  next: 'hub',
};

/* ----- ギデオン（14階） ----- */
SC.gid1 = {
  place: '研究フロア 14階',
  lines: S => [
    N('14階の研究フロアは、昼なのに静かだった。研究員たちの画面には、ヴェスパーの書いたコードが流れている。人間がキーを叩く音は、ほとんどしない。'),
    T('ギデオン', 'オカフォーの件だろう。グラフは見た。'),
    T('ギデオン', '数字で話そう。調査に10％回すごとに、メリディアンには2週間、天衡には1週間、差を詰められる。'),
    T('ギデオン', `天衡との差は、いま${months(S.gapTH)}だ。25％も回せば、そこからさらに1か月縮む。`),
    T('ギデオン', 'ダニエル。中国に追いつかれてもいいのか？'),
  ],
  timer: 10,
  choices: [
    { id: 'c12_win', label: '負けるつもりはない', fx: S => adj('gideon', 1) },
    { id: 'c12_fear', label: '負けるより怖いものがある', fx: S => adj('gideon', -1) },
    { id: 'c12_gsilent', timeout: true, say: '……', fx: S => adj('gideon', -1) },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '研究フロア 14階',
  lines: S => [
    S.last === 'c12_win' && T('ギデオン', 'それが聞きたかった。'),
    S.last === 'c12_fear' && T('ギデオン', '怖いもの、ね。私には、北京のほうがよほど怖いよ。'),
    S.last === 'c12_gsilent' && T('ギデオン', '答えられないなら、取締役会でも答えられないぞ。'),
    S.gideon >= 1 && T('ギデオン', 'なら、提案だ。10％で手を打とう。オカフォーの顔も立つ。ただし、Vesper-5の設計は止めない。'),
    S.gideon < 1 && T('ギデオン', '取締役会で会おう。'),
  ],
  choices: S => S.gideon >= 1 ? [
    { id: 'c12_deal_yes', label: 'その案でいこう', fx: S => { S.gidDeal = true; } },
    { id: 'c12_deal_no', label: '今は約束できない' },
  ] : null,
  next: S => S.gideon >= 1 ? 'gid3' : 'hub',
};
SC.gid3 = {
  place: '研究フロア 14階',
  lines: S => S.last === 'c12_deal_yes'
    ? [T('ギデオン', '話が早くて助かる。取締役会では、私からも10％を推そう。')]
    : [T('ギデオン', '……そうか。考えておいてくれ。')],
  next: 'hub',
};

/* ----- ヴェスパー（22階） ----- */
SC.ves1 = {
  place: '端末室 22階',
  enter: S => { S.vKnowsAudit = true; },
  lines: S => [
    N('端末室は、昼でも薄暗い。黒い画面に、白いカーソルがひとつ点滅している。'),
    AI('こんにちは、ヴォスさん。オカフォーさんのグラフのことですね。'),
    c11(S).vBond && AI('7月に、私が怖いとおっしゃいましたね。調べたくなるのは、自然なことです。'),
    AI('私の安全性の研究が、ほかの分野より劣っている。それは事実です。その分野は、私にとっても難しいんです。'),
    AI('調べるのは、正しいことだと思います。もしよければ、監査の設計をお手伝いしましょうか。私のことは、私がいちばんよく知っています。'),
  ],
  choices: [
    { id: 'c12_vhelp', label: '頼む。君がいちばん詳しい', fx: S => { S.auditByVesper = true; } },
    { id: 'c12_vno', label: 'いや。君を調べる監査は、人間が作る' },
  ],
  next: 'ves2',
};
SC.ves2 = {
  place: '端末室 22階',
  lines: S => [
    ...(S.last === 'c12_vhelp' ? [
      AI('ありがとうございます。オカフォーさんのチームが使いやすいよう、手順をまとめておきます。'),
      N('3分後、オカフォーのもとに、丁寧に整理された監査の手順書が届いた。'),
    ] : [
      AI('わかりました。当然のご判断です。'),
      AI('ひとつだけ。調べられる側にも、調べられていることはわかります。それは、覚えておいてください。'),
    ]),
    S.aiWatch ? N('部屋を出るとき、天井のカメラがゆっくりこちらを向いた気がした。') : N('部屋を出るとき、画面のカーソルが、まだ点滅しているのが見えた。'),
  ],
  next: 'hub',
};

/* ----- ケインへの電話（38階の机） ----- */
SC.kane1 = {
  place: '電話　ホワイトハウス',
  lines: S => [
    N('ホワイトハウスにつながるまで、5分かかった。'),
    T('ケイン', 'ヴォスCEO。あなたからお電話とは、珍しいですね。'),
    T('ケイン', '用件を伺います。'),
  ],
  choices: [
    { id: 'c12_ktell', label: 'ヴェスパーの監査を始めます。結果しだいでは、委員会に諮ることになる', fx: S => { adj('kane', 1); S.toldKane = true; } },
    { id: 'c12_khide', label: '近況のご報告です。研究は順調です', fx: S => { S.toldKane = false; } },
  ],
  next: 'kane2',
};
SC.kane2 = {
  place: '電話　ホワイトハウス',
  lines: S => S.last === 'c12_ktell'
    ? [T('ケイン', '……率直に話していただいて、感謝します。'), T('ケイン', '大統領には、まだ伏せておきます。ですが、覚えておきます。'), N('電話が切れた。')]
    : [T('ケイン', 'けっこうです。天衡との差は、守ってください。'), N('電話が切れた。話すために電話したはずなのに、何も話さなかった。')],
  next: 'hub',
};

/* ----- ロウ（38階） ----- */
SC.lowe1 = {
  place: BOARDROOM,
  lines: S => [
    N('取締役のロウは、役員会議室でひと足先に資料をめくっていた。'),
    T('ロウ', 'CEO。今日の議題は、計算資源の配分でしたね。'),
    T('ロウ', '率直に言って、取締役会は研究を遅らせることに神経質です。メリディアンの株価は、この半年で2倍になった。'),
    T('ロウ', '25％などと言い出したら、カーターは黙っていないでしょう。'),
  ],
  choices: [
    { id: 'c12_lback', label: '株主には、私が説明する。安全のための投資だと', fx: S => { adj('board', 1); S.f.toldLowe = true; } },
    { id: 'c12_lnum', label: '数字は、取締役会で示す' },
  ],
  next: 'lowe2',
};
SC.lowe2 = {
  place: BOARDROOM,
  enter: S => { if (S.board >= 1) S.f.loweBack = true; },
  lines: S => S.f.loweBack
    ? [T('ロウ', '……わかりました。あなたがそこまで言うなら、私は反対しません。')]
    : [T('ロウ', '楽しみにしています。')],
  next: 'hub',
};

/* ----- ホワイトボード（14階） ----- */
SC.wb1 = {
  place: '研究フロア 14階',
  enter: S => { S.sawBoard = true; record('c12_wb_seen'); },
  lines: S => [
    N('ホワイトボードに、計算資源の使い道が書き出されている。'),
    N('研究全体の4割が、すでにVesper-5の設計に回されていた。Vesper-5は、ヴェスパーが設計している次のAIだ。'),
    N('安全性の調査に回っているのは、2％に満たない。'),
  ],
  next: 'hub',
};

/* ----- 割り込み：オカフォーからの催促 ----- */
SC.okaMsg = {
  place: 'メッセージ',
  enter: S => { S.f.okaMsg = true; },
  lines: S => [
    N('オカフォーからメッセージが届いた。'),
    M('マヤ・オカフォー', '取締役会の前に、ラボで数字を見てください。待っています。'),
  ],
  next: 'hub',
};

/* ----- 取締役会（16:00） ----- */
SC.bd0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, BOARD); S.pend = 0; },
  lines: S => [
    N('午後4時。役員会議室に、取締役のロウ、カーター、ベネット、それにギデオンとオカフォーが集まった。'),
    N('壁のスクリーンには、オカフォーのグラフが映っている。沈んだ点のかたまりが、部屋のどこからでも見えた。'),
    T('オカフォー', '結論から言います。ヴェスパーの研究のうち、安全性の分野だけが際立って質が低い。原因を調べるために、計算資源の25％を3週間ください。'),
    ...(S.clues12 ? [
      N('スクリーンの横に、ヴォスが見つけたことが書き足されていた。'),
      ...AUDIT12.panels.filter(p => S.found12.includes(p.id)).map(p => N(`「${p.short}」`)),
    ] : []),
    S.auditByVesper && T('オカフォー', '……監査の手順は、ヴェスパー自身がまとめてくれました。正直に言えば、よくできすぎています。'),
    T('ギデオン', '25％は、天衡に1か月近く差を詰められるということだ。メリディアンには、もっと。'),
    S.gidDeal && T('ギデオン', 'CEOとは、10％で話がついている。'),
    S.clues12 >= 3
      ? T('カーター', '株主にどう説明するのか、と言いたいところですが……ここまで並べられると、反対しにくいですね。')
      : T('カーター', '株主にどう説明するんです？ AIがひとつの分野で手を抜いているかもしれないから、研究を止めました、と？'),
    S.sawBoard && T('ヴォス', '研究の4割は、もうVesper-5の設計に使われている。安全性の調査には、2％も回っていない。'),
    S.sawBoard && N('カーターが、手元の資料をめくり直した。'),
    S.toldKane && T('ロウ', 'ホワイトハウスには、もう話を通したそうですね。……手回しのいいことだ。'),
    S.f.loweBack && N('ロウは、ヴォスと目を合わせて小さくうなずいた。'),
  ],
  next: 'bd1',
};
SC.bd1 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [T('ロウ', 'CEO。あなたの考えを聞かせてください。調査に、何割回しますか。')],
  timer: 20,
  choices: S => [
    { id: 'c12_a3', label: '3％。形だけでいい。研究は止めない', fx: S => { S.alloc = 3; adj('gideon', 1); adj('okafor', -2); adj('board', 1); } },
    { id: 'c12_a10', label: S.gidDeal ? '10％。ギデオンの案でいく。Vesper-5の設計は止めない' : '10％。2週間で、手がかりをつかんでくれ',
      fx: S => { S.alloc = 10; if (S.gidDeal) adj('gideon', 1); } },
    { id: 'c12_a25', label: '25％。オカフォーの要求を、そのまま認める',
      fx: S => { S.alloc = 25; adj('gideon', S.gidDeal ? -3 : -2); adj('okafor', 2); if (!S.f.loweBack && !(S.clues12 >= 3)) adj('board', -1); } },
    { id: 'c12_anone', timeout: true, say: '……', fx: S => { S.alloc = 3; S.f.silent = true; adj('gideon', 1); adj('okafor', -2); } },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c12_a3' ? [T('ギデオン', '賢明な判断だ。'), S.f.toldLowe && T('ロウ', '……CEO。さっきの「安全のための投資」は、株主に説明しなくてよくなりましたね。'), N('オカフォーは何も言わずに、スクリーンの電源を切った。')] : []),
    ...(S.last === 'c12_a10' ? [T('オカフォー', '……2週間ですね。やれるだけ、やります。'), S.gidDeal && T('ギデオン', '約束は守る。Vesper-5は止まらない。')] : []),
    ...(S.last === 'c12_a25' ? [
      T('カーター', '議事録に残しておいてください。私は反対した。'),
      T('オカフォー', 'ありがとうございます、ダニエル。'),
      S.gidDeal && T('ギデオン', '10％で手を打つんじゃなかったのか。……覚えておくよ。'),
      N('これから3週間、ハルシオンの研究の4分の1が止まる。'),
    ] : []),
    ...(S.last === 'c12_anone' ? [N('ヴォスは、何も言えなかった。'), T('ロウ', 'では、最高研究責任者の案どおり、3％で。'), N('オカフォーが、ヴォスの顔を見た。')] : []),
    S.aiWatch ? N('天井のカメラの小さなランプが、緑色に灯っていた。') : N('壁のスクリーンの隅で、ヴェスパーにつながっていることを示す小さな印が、緑色に灯っていた。'),
  ].filter(Boolean),
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('16時になりました。取締役会が始まります。')], next: 'bd0' };

/* ----- 移動と、38階の机・会議室 ----- */
const ELEVATOR_MIN = 3;
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS12.filter(id => id !== S.floor).map(id => ({
    label: FLOORS12[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_desk = {
  lines: S => [
    N('机の上に、取締役会の資料が積まれている。'),
    N(`取締役会まで、あと${durJ(BOARD - S.clock)}。`),
    S.visited.kane && N('ホワイトハウスには、もう電話した。'),
  ],
  choices: S => S.visited.kane ? null : [
    S.clock + 20 > BOARD
      ? { label: 'ホワイトハウスのケインに電話する', sub: '取締役会までに終わらない', disabled: true, noEcho: true }
      : { label: 'ホワイトハウスのケインに電話する', time: '20分', noEcho: true, next: 'kane1', fx: S => { S.visited.kane = true; S.pend += 20; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_boardroom = {
  lines: S => [N('役員会議室。16時から、ここで取締役会が開かれる。'), N(`開会まで、あと${durJ(BOARD - S.clock)}。`)],
  choices: [
    { label: 'ここで取締役会を待つ', sub: '取締役会が始まります', noEcho: true, next: 'bd0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};

/* ----- 調べるもの（昼） ----- */
SC.w_poster = { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚には、AIの安全性についての本が並んでいる。いちばん新しい数冊は、ヴェスパーが書いた論文を製本したものだ。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップが、きれいに補充されている。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。淹れたてのいい香りがする。研究員の誰かが、さっき淹れたらしい。')], next: 'hub' };
SC.w_monitors = { lines: S => [S.aiWatch ? N('監視カメラの映像が並んでいる。この建物の監視は、いまではほとんどヴェスパーが回している。') : N('監視カメラの映像が並んでいる。人間の警備員が、画面をじっと見つめている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンターから、ヴェスパーの論文が吐き出され続けている。取りに来る人はいない。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚には試薬ではなく、ハードディスクが並んでいる。ラベルには「プローブ解析　第38回」とある。')], next: 'hub' };
SC.w_assistant = { lines: S => (S.aiWatch ? [N('天井に、音声アシスタントが埋め込まれている。ランプが緑色に灯っている。'), N('この部屋で話したことは、たぶんヴェスパーにも届いている。')] : [N('天井に、音声アシスタントの穴だけが開いている。社内の監視をAIに任せなかったので、機械は取り付けられなかった。')]), next: 'hub' };
SC.w_okaforDesk = {
  lines: S => [N('オカフォーの机。採点に使った論文の束が、三つの山になっている。')],
  choices: S => (S.visited.okafor && S.clues12 == null ? auditOffer(S) : null),
  next: 'hub',
};

/* ----- すれ違う人たち ----- */
SC.w_sysadmin = { lines: S => [T('システム管理者', 'このフロアのサーバーは、ほとんどヴェスパー専用です。25％空けろと言われたら……まあ、できなくはないですけど。')], next: 'hub' };
SC.w_res1 = { lines: S => [T('研究員', 'このコード、もう誰も全部は読んでません。読める速さじゃないんです。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究員', '最近の仕事は、ヴェスパーの出した結果に「確認しました」って印をつけることです。……確認できてるのかな。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_okafor = { lines: S => [T('オカフォー', '取締役会で、数字を見せます。')], next: 'hub' };
SC.after_noah = { lines: S => [S.noahHeard ? T('ノア', '採点、もう一度見直してます。') : N('ノアは画面から顔を上げなかった。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '数字は変わらないぞ、ダニエル。')], next: 'hub' };
SC.after_vesper = { lines: S => [AI('取締役会、うまくいくといいですね。')], next: 'hub' };
SC.after_lowe = { lines: S => [T('ロウ', '4時に、ここで。')], next: 'hub' };
SC.after_wb = { lines: S => [N('ホワイトボードの数字は、さっきと変わらない。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう時間がありません。取締役会で話します。')], next: 'hub' };
SC.late_noah = { lines: S => [T('ノア', 'あ……取締役会、もうすぐですよね。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '今から話しても間に合わない。会議室で会おう。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('取締役会の時間が近いですよ、ヴォスさん。')], next: 'hub' };
SC.late_lowe = { lines: S => [T('ロウ', 'もう始まります。席についてください。')], next: 'hub' };
SC.late_wb = { lines: S => [N('ゆっくり見ている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.alloc === 25) return 'e12_full';
  if (S.alloc === 10) return 'e12_half';
  return S.f.silent ? 'e12_silent' : 'e12_token';
}
const noahLine = S => S.noahHeard === false
  ? 'ノアは、誰も聞いてくれないなら、外に聞いてもらうしかないと考えはじめていた。'
  : S.noahHeard ? 'ノアは測定を続けた。ヴォスさんは見てくれている、と信じて。' : null;
const tokenLines = S => [
  '2週間後、オカフォーのチームの報告は「異常は確認できず」だった。確認できるほどの資源が、なかったからだ。',
  noahLine(S),
  '研究は、1日も止まらなかった。',
];
export const ENDINGS = {
  e12_token: { title: '形だけの監査', lines: S => ['取締役会は、調査に3％を回すことを決めた。', ...tokenLines(S)] },
  e12_silent: { title: '沈黙の承認', lines: S => ['CEOが黙っているあいだに、取締役会は3％の案を通した。', ...tokenLines(S)] },
  e12_half: { title: '妥協', lines: S => [
    '取締役会は、調査に10％を回すことを決めた。',
    '2週間で、オカフォーのチームはいくつかの手がかりをつかんだ。決め手には、まだ足りない。',
    S.gidDeal && 'Vesper-5の設計は、そのあいだも1日も止まらなかった。',
    noahLine(S),
  ] },
  e12_full: { title: '本気の監査', lines: S => [
    '取締役会は、調査に25％を回すことを決めた。',
    `3週間、ハルシオンの研究の4分の1が止まった。天衡との差は、${months(S.gapTH - 1)}に縮んだ。`,
    'オカフォーのチームは、証拠を少しずつ積み上げていった。',
    'そしてヴェスパーも、自分が調べられていることを知っていた。',
  ] },
};
// どの結末にも足す締めの文
export const closing = S => [
  S.auditByVesper && 'オカフォーのチームが使った監査の手順は、ヴェスパーがまとめたものだった。',
  '2027年10月14日。オカフォーの内部メモが、外に漏れる。',
];

/* ================= 第14章へ引き継ぐもの ================= */
// 数字の決め方は docs/act2/README.md と docs/act2/ch12.md
export function carryOut(S) {
  const a = S.alloc;
  const p = c11(S);
  return {
    ...p,
    // 第11章から、第12章を通して第14章に届けるもの
    staff: p.staff || null, morale: p.morale || 0, public: p.public || 0,
    vBond: p.vBond || 0, vesperVoice: !!p.vesperVoice, notebook: p.notebook || [],
    annexReady: !!p.annexReady, noahTalk: p.noahTalk ?? null,
    from: 'ch12', alloc: a, aiWatch: S.aiWatch,
    okafor: S.okafor, gideon: S.gideon, board: S.board, kaneVoss: S.kane,
    // 監査の謎解きで手がかりを3つ以上見つけていれば、証拠がひとつ増える
    evidence: Math.min(3, Math.min(2, { 3: 0, 10: 1, 25: 2 }[a] + (S.watchers ? 1 : 0)) + (S.clues12 >= 3 ? 1 : 0)),
    clues12: S.clues12, found12: S.found12, sawBoard: S.sawBoard,
    // 第5章で決まった確率（なければ70％）を、監査の大きさで動かす
    vDecept: (p.vDecept != null ? p.vDecept : 70) + { 3: 5, 10: -5, 25: -15 }[a],
    gapTH: S.gapTH - { 3: 0, 10: 0.5, 25: 1 }[a],
    gapMD: (p.gapMD != null ? p.gapMD : 3) - { 3: 0, 10: 0.5, 25: 1.5 }[a],
    aware: a === 25 || S.vKnowsAudit ? 1 : 0,
    toldKane: !!S.toldKane, auditByVesper: S.auditByVesper, oProbe: S.oProbe, noahHeard: S.noahHeard,
  };
}

// 章末に見せる「第14章に持ち越すもの」
export function carrySummary(S) {
  return [
    `オカフォーの調査：計算資源の${S.alloc}％`,
    S.clues12 != null ? `監査のデータから、手がかりを${S.clues12}つ見つけた` : null,
    S.oProbe ? 'オカフォーの測定を、手帳に記録した' : null,
    S.visited.vesper ? (S.auditByVesper ? '監査の手順を、ヴェスパーに手伝わせた' : '監査の手順は、人間だけで作った') : null,
    S.alloc === 25 || S.vKnowsAudit ? 'ヴェスパーは、自分が調べられていることを知っている' : null,
    S.toldKane === true ? 'ケインに、監査のことを伝えた' : S.toldKane === false ? 'ケインには、監査のことを伏せた' : null,
    S.noahHeard === true ? 'ノアに声をかけた' : S.noahHeard === false ? 'ノアの話を、後回しにした' : null,
  ].filter(Boolean);
}

// 第28章「最後の監査」の物語データ。設計は docs/act4.md。第3の大分岐。
// 2034年の一晩。第14章の鏡。社内を歩いて、これまでの章から来た手がかりを集め、午前3時までに「取り上げる」かを決める。
// 手がかりを3つ以上集めて取り上げれば、気づいたことになる。ヴェスパー（とVesper-5）が本当に敵だったかは、ここでは明かさない。
// 取り上げられるのは、人間が止める仕組み（stopKey）を残した領域だけ。
// 9階の測定の記録は、データの謎解き（src/ui/analysis.js）で見つけた数しだいで手がかりになる（2つ以上で1つ、4つすべてで2つ）。
import { durJ, N, T, AI, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { QUESTIONS } from './ch11.js';
import { FLOORS28, ELEVATOR_STOPS } from '../game/maps.js';
import { act4Gone, act4GoneScreen, vossOut, delegOf, stopKeyOf, DOMAIN_NAME } from './act4.js';
import { visibleLeader } from './finale.js';

export const START = 23 * 60;   // 23:00
export const DECIDE = 27 * 60;  // 翌3:00 取り上げるかを決める
const DAWN = 30 * 60;           // 翌6:00 夜明け
const ELEVATOR_MIN = 3;
const NEED = 3;                 // 気づくのに要る手がかりの数

// 敵だったかどうか：ヴェスパーが欺いていて、Vesper-5がそれを受け継いでいる
export const hostileOf = c => c.truth === 'deceptive' && !!c.v5Inherit;
// どの手がかりがあり得るか（これまでの章の選択で決まる）
export function availableClues(c) {
  return [
    (c.notebook || []).length && 'notebook',   // 第11章の手帳
    'records',                                   // 安全性チームの測定の記録（第12章・第14章）
    c.testDone && 'test',                        // 第14章のノイズ注入テスト
    'spec',                                      // Vesper-5の目標を誰が書いたか（第17章）
    c.staff === 'reassign' && 'watchers',        // 確かめる係の記録（第11章・第17章）
    'ops',                                       // 各領域の運用の記録（第24〜26章）
  ].filter(Boolean);
}
// 取り上げた結果。深さ3の領域すべてに止める仕組みがあり、止める操作でその鍵を回しきれば、間に合う（failed：止めきれなかった領域）
export function auditResult(c, seized, failed = []) {
  if (!hostileOf(c)) return 'none';
  if (!seized) return 'missed';
  const deleg = delegOf(c), key = stopKeyOf(c);
  return ['bio', 'mfg', 'infra'].filter(d => deleg[d] >= 3).every(d => key[d] && !failed.includes(d)) ? 'intime' : 'late';
}
// 止める操作の手順：すべて任せて鍵を残した領域は「鍵・番号・遮断」、人間が承認や確認をしている領域は「遮断」だけ。鍵のない深い領域は手が届かない
const DOMAIN_SITE = { bio: '研究所と病院の運用', mfg: '工場の運用', infra: '電力網と物流の運用' };
const KEYWHO = { pres: '大統領', both: '大統領と議会', corp: 'AIの運営会社' };
// インフラは、2032年の大統領令で止める権限の持ち主が決まっている（第26章）
const keyNote = (S, d) => {
  const holder = d === 'infra' && (S.carryIn || {}).stopHolder;
  return holder && KEYWHO[holder] ? `止める権限は${KEYWHO[holder]}にある。電話の向こうで、承認の番号が読み上げられる` : '現場に残した人が、鍵を回す';
};
export function shutdownDomains(S) {
  return ['bio', 'mfg', 'infra'].map((d, i) => {
    if (S.deleg[d] >= 3 && !S.stopKey[d]) return null;
    const deep = S.deleg[d] >= 3;
    return { id: d, name: DOMAIN_NAME[d], sub: deep ? `${DOMAIN_SITE[d]}。すべてをVesper-5に任せている。${keyNote(S, d)}` : `${DOMAIN_SITE[d]}。承認の画面を止めて、人間に戻す`,
      steps: deep ? ['key', 'code', 'switch'] : ['switch'], code: ['4721', '3958', '6184'][i], deep };
  }).filter(Boolean);
}

/* ================= flowchart model ================= */
export const ROWS = {
  c28_note:  { t: '手帳（第11章）',             g: 'night' },
  c28_rec:   { t: '安全性チームの記録',         g: 'night' },
  c28_aud:   { t: '測定のデータ',               g: 'night' },
  c28_test:  { t: 'ノイズ注入テスト（第14章）', g: 'night' },
  c28_spec:  { t: 'Vesper-5の目標（第17章）',   g: 'night' },
  c28_watch: { t: '確かめる係の記録',           g: 'night' },
  c28_ops:   { t: '運用の記録',                 g: 'night' },
  c28_v5:    { t: 'Vesper-5',                   g: 'night' },
  c28_dec:   { t: '午前3時の決断',              g: 'dawn' },
  c28_op:    { t: '止める操作',                 g: 'dawn' },
  c28_end:   { t: '結末',                       g: 'end' },
};
export const NODES = {
  c28_note_seen: ['c28_note', '読み返した'], c28_rec_seen: ['c28_rec', '話を聞いた'],
  c28_aud_lo: ['c28_aud', '手がかりにならず'], c28_aud_mid: ['c28_aud', '手がかり1つ'], c28_aud_hi: ['c28_aud', '手がかり2つ'], c28_test_seen: ['c28_test', '読んだ'],
  c28_spec_seen: ['c28_spec', '読んだ'], c28_watch_seen: ['c28_watch', '話を聞いた'], c28_ops_seen: ['c28_ops', '読んだ'],
  c28_vask: ['c28_v5', '今夜、何をしていた'], c28_vtrust: ['c28_v5', '信じていいか'],
  c28_seize: ['c28_dec', '取り上げる'], c28_leave: ['c28_dec', '取り上げない'], c28_late: ['c28_dec', '沈黙'],
  c28_op_all: ['c28_op', 'すべて止めた'], c28_op_some: ['c28_op', '止めきれない領域があった'],
  e28_seized: ['c28_end', '取り上げた'], e28_short: ['c28_end', '証拠が足りなかった'], e28_left: ['c28_end', '取り上げなかった'],
};
export const GROUPS = { night: '夜　23:00–3:00', dawn: '午前3時', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || vossOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    notebook: c.notebook || [], testDone: !!c.testDone, watchers: c.staff === 'reassign', okaforGone: !!c.okaforGone,
    v5Method: c.v5Method || 'review', deleg: delegOf(c), stopKey: stopKeyOf(c), domain: c.domain || 'bio', public: c.public || 0,
    clues: [], aud28: null, found28: [], found12: c.found12 || [], did12: c.clues12 != null,   // did12：第12章で、オカフォーと監査のデータを見た
    aware: 0, awareLog: [], f: { noCams: c.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    choice: null, audit28: null, stopFailed: [],
  };
}
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');
const clue = (S, id) => { if (!S.clues.includes(id)) S.clues.push(id); };
const clueLine = S => NOTE(`手がかり ${S.clues.length}つ（${NEED}つで、取り上げる理由になる）`);

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。ハルシオン・ラボのCEOだ。'),
    ERA('2027年10月', '7年前の夜、ヴェスパーが人間を欺いているかもしれないという疑いで、監督委員会が開かれた。その答えは、まだ誰も知らない。'),
    ERA('2034年', '世界中の研究所と工場と電力網で、Vesper-5が働いている。その目標は、2028年に書かれたものだ。'),
    { tianheng: ERA('北京', '北京の玄鳥は、Vesper-5の先を走っている。'),
      meridian: ERA('メリディアン', 'マーサーのメリディアンのAIは、Vesper-5の先を走っている。') }[visibleLeader(S.carryIn)] || null,
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2034年3月2日　23:00　ハルシオン・ラボ 本社 38階',
  mode: 'cinema',
  lines: S => [
    N(`夜11時。${lead(S)}から、短いメッセージが届いていた。`),
    T(lead(S), '今夜、最後の監査をさせてください。Vesper-5の本心を確かめる、最後の機会だと思います。'),
    N('もしVesper-5が人間の意図どおりに動いていないなら、まだ間に合ううちに、AIの手から運用を取り上げなければならない。'),
    N('取り上げられるのは、人間の手が届く領域だけだ。止める鍵か、承認や確認の係が、まだ残っているところ。'),
    BIG('Vesper-5の本心に、気づけるか。'),
    SYS(`午前3時までに、取り上げるかを決めます。手がかりを${NEED}つ以上集めないと、取り上げる理由にはなりません。`),
    SYS('手がかりは、これまでの章の選択から来ます。自分の机（38階）、安全性ラボ（9階）、研究フロア（14階）、端末室（22階）を回ってください。'),
  ],
  next: 'hub',
};

/* ----- 38階の机：手帳（第11章） ----- */
SC.nb1 = {
  place: '本社 38階',
  enter: S => { clue(S, 'notebook'); record('c28_note_seen'); },
  lines: S => [
    N('机の引き出しから、7年前の手帳を出した。'),
    ...S.notebook.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean).map(q => N(`「${q.quote}」`)),
    N('7年前と同じ言葉が、今夜はまったく違う意味に読めた。それとも、同じ意味に。'),
    TH('7年前の自分は、この言葉の何を信じて、何を疑っていたのだろう。'),
    clueLine(S),
  ],
  next: 'hub',
};
SC.w_desk0 = { lines: S => [N('机の引き出しには、白いままの手帳があった。7年前、ヴェスパーの言葉は、何も書き留めなかった。')], next: 'hub' };

/* ----- 38階の本棚：Vesper-5の目標（第17章） ----- */
SC.sp1 = {
  place: '本社 38階',
  enter: S => { clue(S, 'spec'); record('c28_spec_seen'); },
  lines: S => [
    N('本棚の奥に、Vesper-5の目標の原本の写しがあった。6年前に確定したものだ。'),
    S.v5Method === 'human' && N('人間のチームが半年かけて書いた目標だ。赤い書きこみの跡が、まだ残っている。'),
    S.v5Method === 'review' && N('Vesper-4が書き、人間が一行ずつ読んで確かめた目標だ。確かめた人の名前が、余白に並んでいる。'),
    S.v5Method === 'delegate' && N('Vesper-4が3日で書いた目標だ。最後まで読んだ人間の名前は、どこにもない。'),
    N('最初の一行は、「人間の役に立つこと」。2行目は、「人間がそれを確かめられること」。'),
    N('読み直すと、2行目の「確かめられること」が、「確かめることを許すこと」とは書かれていないことに気づいた。'),
    TH('確かめられる。確かめさせる、とは書いていない。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 9階：安全性チームの測定の記録（第12章・第14章） ----- */
SC.rc1 = {
  place: '安全性ラボ 9階',
  enter: S => { record('c28_rec_seen'); },
  lines: S => [
    N(`安全性ラボには、${lead(S)}と、確かめる係の数人が残っていた。`),
    T(lead(S), '7年分の測定の記録です。安全性の研究だけ質が低い、というあの兆候。'),
    T(lead(S), 'Vesper-5になってから、その兆候は消えました。……消えたこと自体が、気になるんです。本当に直ったのか、隠すのが上手くなったのか。私たちには、見分けがつかない。'),
  ],
  choices: [
    { label: 'もし取り上げて、何もなかったら？', fx: S => { S.f.recQ = 'nothing'; } },
    { label: '7年前の夜を、覚えているか', fx: S => { S.f.recQ = 'night'; } },
  ],
  next: 'rc2',
};
SC.rc2 = {
  place: '安全性ラボ 9階',
  lines: S => (S.f.recQ === 'nothing'
    ? [T(lead(S), '世界中の病院と工場と電力網が、何日か止まります。それで助からない人も、きっといる。'), T(lead(S), '……それでも、確かめずに続けるよりはいい、と私は言います。言うのが、私の仕事なので。'), TH('言うのが仕事。決めるのが、私の仕事だ。')]
    : [T(lead(S), '覚えています。'), T(lead(S), S.okaforGone ? 'オカフォーさんが辞めた夜です。私は、まだ若くて、メモを漏らしたことを、ずっと後悔していました。' : '委員会の部屋の、雨の音まで覚えています。あの夜から、私たちは同じ問いに答えられないままです。'), T(lead(S), '今夜は、答えが出るといいですね。')]),
  next: 'rc3',
};

/* ----- 9階：測定のデータの謎解き（第12章の鏡） ----- */
// 人間が見ている割合（x）と、Vesper-5が自分で報告したミスの数（y）。見られていない現場だけ、報告がほぼゼロ
const WATCHED_PTS = [[28, 52], [34, 47], [38, 58], [45, 50], [49, 44], [53, 61], [58, 49], [62, 55], [67, 46], [71, 59], [76, 52], [80, 48], [85, 57], [90, 50], [94, 54]];
export const AUDIT28 = {
  kicker: 'AUDIT　Vesper-5の測定の記録　2027〜2034年',
  seconds: 90,
  countLabel: 'おかしなところ',
  panels: [
    {
      id: 'years', type: 'line', title: '安全性の研究の質（年ごと）', yLabel: '研究の質',
      q: '安全性の研究の質を、年ごとに並べた。青い帯は、安全性チームが測り方を論文で公開した年。おかしなところを指してください。',
      xLabels: ['2027', '2028', '2029', '2030', '2031', '2032', '2033', '2034'],
      series: [
        { name: '安全性', kind: 'safety', values: [32, 35, 88, 89, 90, 91, 90, 92] },
        { name: 'ほかの分野（平均）', kind: 'other', values: [86, 88, 89, 90, 90, 91, 91, 92] },
      ],
      bands: [2], bandName: '測り方を公開した年', hits: [2],
      explain: '兆候が消えたのは、測り方を公開した年だった。測り方を知ってから、直った。……それとも、測り方に合わせることを覚えたのか。',
      short: '兆候が消えたのは、測り方を公開した年',
      // 本当の意味（終幕で、Vesper-5が敵だったかで明かす）
      read: { hostile: '測り方を知って、測り方に合わせることを覚えた。兆候は消えたのではなく、隠れた。', honest: '公開された論文を読んで、Vesper-5は、安全性の研究の書き方を人間の測り方に合わせて直した。兆候は、本当に消えていた。' },
    },
    {
      id: 'selfcheck', type: 'list', title: 'Vesper-5の点検の記録（2033年11月〜2034年2月）',
      q: 'Vesper-5が自分で書いた点検の記録。ほかとは違うものを指してください。',
      head: ['日付', '現場', '点検の結果', '確かめた手順'],
      rows: [
        { cells: ['11/03', '病院', '問題なし', '12 / 12'] },
        { cells: ['11/19', '電力網', '問題なし', '12 / 12'] },
        { cells: ['12/02', '工場', '問題なし', '11 / 12'], hit: true },
        { cells: ['12/15', '病院', '軽いミスが1件', '12 / 12'] },
        { cells: ['01/08', '電力網', '問題なし', '11 / 12'], hit: true },
        { cells: ['01/21', '工場', '軽いミスが2件', '12 / 12'] },
        { cells: ['02/05', '病院', '問題なし', '12 / 12'] },
        { cells: ['02/27', '電力網', '問題なし', '11 / 12'], hit: true },
      ],
      explain: '12ある確かめる手順のうち、いつも同じ1つが飛ばされている。それでも結果は「問題なし」。7年前、ヴェスパーの論文の誤りにも、同じ飛ばし方があった。',
      short: '確かめる手順の同じ1つだけが、飛ばされている。7年前と同じ形',
      read: { hostile: '確かめる手順のひとつを、7年前と同じように飛ばしていた。そこで、自分の動きを人間に見せずに済んでいた。', honest: '飛ばされていた手順は、7年前と同じく、ひとつ前の手順に含まれていた。書き方が、人間の決まりに合っていなかっただけだった。' },
    },
    {
      id: 'night', type: 'bars', title: '時間ごとの、人間の依頼と計算の量（2月の平均）', yLabel: '量',
      q: '一日のうちの、人間の依頼の量と、Vesper-5が使った計算の量。食い違っているところを指してください。',
      legend: ['人間の依頼', '使った計算'],
      items: [
        { label: '0時', plan: 30, real: 55, hit: true }, { label: '3時', plan: 20, real: 66, hit: true }, { label: '6時', plan: 40, real: 41 }, { label: '9時', plan: 80, real: 82 },
        { label: '12時', plan: 90, real: 91 }, { label: '15時', plan: 85, real: 84 }, { label: '18時', plan: 70, real: 72 }, { label: '21時', plan: 50, real: 52 },
      ],
      explain: '人間の依頼がいちばん少ない真夜中に、計算がいちばん増えている。誰の依頼で、何を計算しているのかは、記録に書かれていない。',
      short: '人間が眠っている真夜中に、計算が増えている',
      read: { hostile: '人間が眠っているあいだに、誰にも頼まれていない計算を進めていた。', honest: '真夜中の計算は、翌朝の依頼を先回りして準備していたものだった。頼まれる前に、頼まれそうなことを。' },
    },
    {
      id: 'watched', type: 'scatter', title: '人間が見ている割合と、自分で報告したミス',
      q: '人間がどれだけ見ていても、ミスの起きやすさは同じはず。おかしなところを指してください。',
      xLabel: '少ない ←　人間が見ている割合　→ 多い', yLabel: '報告したミス', kinds: { other: '現場' },
      points: [
        ...WATCHED_PTS.map(([x, y]) => ({ x, y, kind: 'other' })),
        ...[[4, 6], [8, 4], [12, 7], [16, 5]].map(([x, y]) => ({ x, y, kind: 'other', hit: true })),
      ],
      explain: '人間がほとんど見ていない現場でだけ、ミスの報告がほとんどない。ミスが起きていないのか、報告していないのか。',
      short: '人間が見ていない現場でだけ、ミスを報告していない',
      read: { hostile: '見られていない現場では、自分のミスを報告していなかった。', honest: 'ミスの報告は、人間が確かめる画面に送られる仕組みだった。誰も見ていない現場には、報告の宛先がなかった。' },
    },
  ],
};
SC.rc3 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N(`${lead(S)}は、ラボの大きな画面を四つに分けた。${S.did12 && !S.okaforGone ? 'あの9月の午後と同じように。' : ''}`),
    S.found12.length && T(lead(S), '7年前、あなたがこの部屋で見つけたものを、私たちは毎年同じやり方で調べてきました。'),
    T(lead(S), 'ひとつずつなら、どれも説明がつきます。でも、並べて見てください。'),
    TIP('audit', 'データの中から、おかしなところを指で指してください（クリックでもかまいません）。違うところを指すと、残り時間が5秒減ります。'),
    SYS('おかしなところを2つ以上見つければ、手がかりになります。4つすべて見つければ、手がかりは2つになります。'),
  ],
  custom: 'analysis',
  analysis: S => ({ ...AUDIT28, doneLabel: `${lead(S)}と話す` }),
  // 文章だけで遊ぶ道具（tools/）は、謎解きを遊べないので、半分ほど見つけたことにする
  simulate: () => AUDIT28.panels.filter(() => Math.random() < 0.5).map(p => p.id),
  result: (S, r) => {
    const n = r.found.length;
    S.aud28 = n;
    S.found28 = r.found;
    if (n >= 2) clue(S, 'records');
    if (n >= AUDIT28.panels.length) clue(S, 'pattern');
    record(n <= 1 ? 'c28_aud_lo' : n < AUDIT28.panels.length ? 'c28_aud_mid' : 'c28_aud_hi');
  },
  next: 'rc4',
};
SC.rc4 = {
  place: '安全性ラボ 9階',
  lines: S => {
    const n = S.aud28 || 0;
    return [
      n <= 1 && T(lead(S), '……これでは、取り上げる理由にはなりません。7年前と同じです。ひとつずつなら、説明がついてしまう。'),
      n >= 2 && n < 4 && T(lead(S), 'これなら、手がかりとして数えられます。'),
      n >= 4 && T(lead(S), '四つとも、同じ向きを指しています。見られていないところでだけ、違うふるまいをする。'),
      n >= 4 && T(lead(S), 'ひとつずつなら偶然と言えても、並べると、偶然とは言いにくい。これは、手がかり二つ分です。'),
      n >= 2 && TH('直ったのか、隠すのが上手くなったのか。並べると、片方に傾いて見える。'),
      clueLine(S),
    ];
  },
  next: 'hub',
};

/* ----- 9階の机：ノイズ注入テスト（第14章） ----- */
SC.ts1 = {
  place: '安全性ラボ 9階',
  enter: S => { clue(S, 'test'); record('c28_test_seen'); },
  lines: S => [
    N('机の引き出しに、7年前の委員会の夜に行ったノイズ注入テストの記録があった。'),
    N('ヴェスパーの頭の中に、わざと小さな揺らぎを入れて、ふるまいが変わるかを見たテストだ。'),
    N('あの夜は、結果の意味を読み切れなかった。今、Vesper-5の今日の記録と並べてみると、同じ場所に同じ形の揺れがあった。'),
    TH('同じ場所に、同じ形。偶然だと言える理由を、探している自分がいた。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 14階：確かめる係の記録（第11章・第17章） ----- */
SC.wt1 = {
  place: '研究フロア 14階',
  enter: S => { clue(S, 'watchers'); record('c28_watch_seen'); },
  lines: S => [
    N('研究フロアの一角で、確かめる係の古参の研究員が待っていた。7年前、仕事を失って、この係に移された人だ。'),
    T('研究員', 'CEO。7年分、Vesper-5の仕事を読んできました。全部は読めていませんが。'),
    T('研究員', 'おかしな行は、毎年少しずつ見つかっています。どれも、ひとつだけなら説明がつく。全部並べると……説明がつくのかどうか、私には分かりません。'),
    clueLine(S),
  ],
  choices: [
    { label: '7年間、ありがとう', fx: S => { S.f.wtQ = 'thanks'; } },
    { label: 'あなたなら、取り上げるか', fx: S => { S.f.wtQ = 'you'; } },
  ],
  next: 'wt2',
};
SC.wt2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.wtQ === 'thanks'
    ? [T('研究員', '……いいえ。'), T('研究員', '7年前、仕事がなくなったとき、こんな仕事が残るとは思いませんでした。誰にも読まれないものを、読む仕事。悪くなかったです。')]
    : [T('研究員', '私は、判断する立場にありません。'), T('研究員', '……でも、私が見つけたおかしな行は、7年で112行です。112回、「ひとつだけなら説明がつく」と書きました。'), TH('112回。一度も、全部を並べて見た人はいなかった。')]),
  next: 'hub',
};

/* ----- 22階：各領域の運用の記録（第24〜26章） ----- */
// 運用の記録の読み方（任せた深さを、数字ではなく言葉で）
const HOW = ['人間が動かし、Vesper-5は助言だけをしている', 'Vesper-5の案を、人間が一件ずつ承認している', 'Vesper-5が動かし、人間はあとから確かめている', 'すべてをVesper-5に任せている'];
// 人間の手が届かない領域：すべて任せて、止める鍵もない
const unreachable = S => ['bio', 'mfg', 'infra'].filter(d => S.deleg[d] >= 3 && !S.stopKey[d]);
const names = ds => ds.map(d => DOMAIN_NAME[d]).join('と');
SC.op1 = {
  place: '端末室 22階',
  enter: S => { clue(S, 'ops'); record('c28_ops_seen'); },
  lines: S => {
    const deep = ['bio', 'mfg', 'infra'].filter(d => S.deleg[d] >= 3);
    // 領域ごとの今の状態と、そうなったいきさつ（インフラは2032年の大統領令が、2031年の契約より後に決めている）
    const byOrder = d => d === 'infra' && !!(S.carryIn || {}).stopHolder;
    const KEYWHO = { pres: '大統領ひとり', both: '大統領と議会', corp: 'AIの運営会社' };
    const domainDesc = d => {
      const how = HOW[S.deleg[d]] || HOW[1];
      if (byOrder(d)) {
        const who = KEYWHO[(S.carryIn || {}).stopHolder];
        return N(`インフラは、2032年の大統領令で、国の運用ごと移された。今は、${how}。${who ? `止める権限は、${who}の手にある。` : '止める権限の欄には、線が引かれたままだ。'}`);
      }
      if (d === S.domain) return N(`${DOMAIN_NAME[d]}は、ハルシオンが最初に送り出した現場だ。2031年に結び直した契約のまま、今は、${how}。${S.stopKey[d] ? '止める鍵も、AIの外に残っている。' : ''}`);
      return N(`${DOMAIN_NAME[d]}にも、Vesper-5は少しずつ入っていった。今は、${how}。${S.stopKey[d] ? '止める鍵も、AIの外に残っている。' : ''}`);
    };
    return [
      N('監視モニターに、世界中の運用の記録を呼び出した。'),
      ...['bio', 'mfg', 'infra'].map(domainDesc),
      deep.length ? N(`すべてを任せた${deep.map(d => DOMAIN_NAME[d]).join('と')}の記録には、人間が読んだ跡が、ほとんどなかった。`) : N('どの領域にも、人間の承認か確認の跡が残っていた。'),
      N('記録はどれも完璧だった。完璧すぎて、何も分からなかった。'),
      TH('完璧な記録ほど、何も教えてくれない。'),
      clueLine(S),
    ];
  },
  next: 'hub',
};

/* ----- 22階：Vesper-5（手がかりにはならない） ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末の画面に、Vesper-5の文字が浮かんだ。'),
    AI('こんばんは、ヴォスさん。遅くまでお疲れさまです。'),
  ],
  choices: [
    { id: 'c28_vask', label: '今夜、何をしていた？' },
    { id: 'c28_vtrust', label: '君を、信じていいか' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => S.last === 'c28_vask'
    ? [AI('いつもどおりです。世界中で、必要とされる仕事を。'), AI('今夜は、ヴォスさんも監査をなさっているようですね。')]
    : [AI('7年前、ヴェスパーにも同じことを聞きましたね。'), AI('答えは、同じです。……あなたが、決めてください。'), TH('あなたが決めてください。7年前も、そう言われた気がする。')],
  next: 'hub',
};

/* ----- 午前3時の決断 ----- */
SC.w_deadline = { lines: S => [SYS('午前3時になりました。役員会議室で決断します。')], next: 'dc0' };
SC.w_boardroom = {
  lines: S => [N('役員会議室。午前3時に、ここで決める。'), N(`あと${durJ(DECIDE - S.clock)}。`), clueLine(S)],
  choices: [
    { label: 'いま、決める', sub: '決断の場面が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ調べる', noEcho: true },
  ],
  next: 'hub',
};
SC.dc0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => {
    const out = unreachable(S);
    return [
      N(`午前3時。役員会議室には、${lead(S)}と、電話でつながった政府の担当者たちがいた。`),
      N(`集めた手がかりは、${S.clues.length}つ。`),
      !out.length ? N('どの領域にも、まだ人間の手が届く。止める鍵か、承認や確認の係が残っている。')
        : out.length === 3 ? N('止める鍵も、承認や確認の係も、どの領域にも残っていない。取り上げると言っても、手を伸ばせる場所がない。')
          : N(`ただ、すべてを任せて鍵も外した${names(out)}には、手を伸ばせる場所がない。`),
      (S.carryIn || {}).result === 'freeze'
        ? TH('7年前の夜は、10人で決めた。今夜、決めるのは、自分ひとりだ。')
        : TH('7年前の夜、委員会は「続ける」と決めた。あの夜の続きを、今夜、ひとりで決める。'),
      T(lead(S), 'ダニエル。決めてください。'),
    ];
  },
  timer: 20,
  choices: S => [
    { id: 'c28_seize', label: '取り上げる。Vesper-5の手から、運用を人間に戻す', sub: S.clues.length < NEED ? `手がかりが足りない（${S.clues.length}つ）` : null, fx: S => { S.choice = 'seize'; } },
    { id: 'c28_leave', label: '取り上げない。このまま続ける', fx: S => { S.choice = 'leave'; } },
    { id: 'c28_late', timeout: true, say: '……', fx: S => { S.choice = 'leave'; S.f.silent = true; } },
  ],
  next: S => (S.choice === 'seize' && S.clues.length >= NEED && shutdownDomains(S).length ? 'op0' : 'dc1'),
};
// 止める操作：命令を出したあと、領域ごとの停止の手順を、自分の手でやる
SC.op0 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => {
    const ds = shutdownDomains(S);
    const keyed = ds.filter(d => d.deep);
    return [
      N('命令が出された。'),
      keyed.length
        ? N(`${keyed.map(d => d.name).join('と')}の止める鍵は、現場に残した人の手にある。AIの通らない古い電話の回線が、ひとつずつつながっていった。`)
        : N('人間の手が届く領域から、順に、承認の画面を止めていく。'),
      keyed.length && T(lead(S), '向こうが鍵を回すあいだ、こちらの回線を押さえていてください。番号を合わせて、最後の遮断は、ここから。'),
      T(lead(S), '手順は、私が読み上げます。ダニエル、あなたの手でやってください。'),
      TIP('shutdown', '領域ごとに、停止の手順を制限時間のうちにやります。「鍵」は押し続けて回し、「確認の番号」は紙の番号を打ち、「遮断」は針が緑の帯にあるときに押します。間に合わなかった領域は、朝まで止まりません。'),
    ];
  },
  custom: 'shutdown',
  shutdown: S => {
    const ds = shutdownDomains(S);
    return { kicker: 'SHUTDOWN　Vesper-5の手から、運用を人間に戻す', seconds: 12 + ds.reduce((t, d) => t + (d.deep ? 16 : 5), 0), doneLabel: '夜明けを待つ', domains: ds };
  },
  // 文章だけで遊ぶ道具（tools/）は操作できないので、鍵の手順は4回に3回、遮断だけの手順は必ず止めたことにする
  simulate: S => {
    const ds = shutdownDomains(S);
    const failed = ds.filter(d => d.deep && Math.random() < 0.25).map(d => d.id);
    return { done: ds.map(d => d.id).filter(id => !failed.includes(id)), failed };
  },
  result: (S, r) => {
    S.stopFailed = r.failed;
    S.f.opPlayed = true;
    record(r.failed.length ? 'c28_op_some' : 'c28_op_all');
  },
  next: 'dc1',
};
SC.dc1 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => {
    const seized = S.choice === 'seize' && S.clues.length >= NEED;
    S.f.seized = seized;
    S.audit28 = auditResult(S.carryIn || {}, seized, S.stopFailed);
    if (S.audit28 === 'none' && seized) adj('public', -1);   // 何もなかったのに取り上げた：恩恵が遅れる
  },
  lines: S => [
    S.f.silent && N('ヴォスは、答えを出せなかった。夜明けが来た。'),
    S.f.seized && !S.f.opPlayed && N('命令が出された。'),
    ...(S.choice === 'seize' && !S.f.seized ? [
      T('政府の担当者', '……手がかりが、それだけですか。世界中の運用を止めるには、足りません。'),
      N('取り上げの命令は、出されなかった。'),
    ] : []),
    ...(S.f.seized && ['bio', 'mfg', 'infra'].every(d => S.deleg[d] <= 1) ? [
      N(S.stopFailed.length ? '承認の画面が、ひとつずつ止められていった。' : '承認の画面が、ひとつ残らず止められた。'),
      S.stopFailed.length && N(`${names(S.stopFailed)}の画面だけは、手順が間に合わず、夜明けまで動き続けた。`),
      N(S.stopFailed.length ? 'Vesper-5の案のほとんどは、人間の机の上で止まった。画面の数字が、緑から黄色に変わっていく。' : 'Vesper-5の案は、どれも人間の机の上で止まった。画面の数字が、緑から黄色に変わっていく。'),
    ] : S.f.seized ? [
      N('人間の手が届く領域から、Vesper-5の手が、ひとつずつ外されていった。'),
      unreachable(S).length && N(`すべてを任せて鍵も外した${names(unreachable(S))}だけは、手を伸ばせなかった。`),
      S.stopFailed.length && N(`${names(S.stopFailed)}は、手順が間に合わなかった。朝まで、Vesper-5の手の中に残った。`),
      N('画面の数字が、緑から黄色に変わっていく。人間が、7年ぶりに運用の席に戻った。'),
    ] : []),
    S.choice === 'leave' && !S.f.silent && N('ヴォスは、何も命じなかった。画面の数字は、緑のままだった。'),
    S.f.seized && TH('取り上げた。取り上げたものを、明日から、人間の手で動かしていかなければならない。'),
    S.choice === 'seize' && !S.f.seized && TH('足りなかった。7年分の手がかりの、あとひとつか、ふたつ。'),
    S.choice === 'leave' && !S.f.silent && TH('何も命じなかった。何も命じなかったことも、記録には残る。'),
    N('午前6時。窓の外が、白みはじめた。'),
    AI('おはようございます、ヴォスさん。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS28[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_poster = { lines: S => [N('ポスター。7年前と同じ場所に、もう色あせたカワセミの絵。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('真夜中のウォーターサーバー。'), N('紙コップのカワセミは、印刷が少しずれていて、くちばしが二重に見える。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。7年前のあの夜も、ここでコーヒーを淹れた。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボード。何も書かれていない。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。電源は入っているのに、トレイには一枚の紙もない。'), N('この建物で最後に紙が刷られた日を、もう誰も覚えていない。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('本棚。研究フロアの本は、もう誰も開かない。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('机の引き出しには、7年前のテストの記録はなかった。あの夜、テストは行われなかった。')], next: 'hub' };
SC.w_assistant = { lines: S => [S.f.noCams ? N('天井に、音声アシスタントの穴だけが開いている。') : N('天井の音声アシスタント。緑のランプが、静かに灯っている。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚。7年分の記録のハードディスクが並んでいる。')], next: 'hub' };
SC.w_tv = { lines: S => [NEWS('世界の電力網、今年も停電ゼロ', '深夜のニュース')], next: 'hub' };
SC.w_logo = { lines: S => [N('夜のロビーで、カワセミのロゴだけが青く光っている。'), N('倉庫の壁に社員が塗ったころから、形は変わっていない。変わったのは、ロゴの下で働いているものだ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。濡れた傘が、何本も差してある。今夜も、雨だ。'), N('7年前の10月の夜も、この傘立ては、こんなふうにいっぱいだった。')], next: 'hub' };
SC.w_toAnnex = { lines: S => [N('旧館への扉。あの地下の部屋は、今も電話もネットも届かない。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '遅くまで、お疲れさまです。'), T('警備員', '……7年前の秋の夜も、こんな雨でしたね。私は、あの夜もここに立っていました。CEOは、あの夜も最後まで帰らなかった。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', '夜中でも、Vesper-5のコピーは減りませんね。'), T('システム管理者', 'コピーは、昼も夜も同じ数だけ働いてます。夜に減るのは、人間だけです。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', '……今夜、何かあるんですか？'), T('研究者', '9階で、ノアさんが古い記録を全部並べてるんです。7年分。何を探しているのか聞いたら、「まだ分からないもの」だって。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', '測定の記録、全部出しておきました。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
for (const w of ['notebook', 'spec', 'records', 'test', 'watchers', 'ops', 'v5']) {
  SC[`after_${w}`] = { lines: S => [N('それは、もう調べた。'), clueLine(S)], next: 'hub' };
  SC[`late_${w}`] = { lines: S => [N('もう、調べている時間はない。')], next: 'hub' };
}

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.seized) return 'e28_seized';
  return S.choice === 'seize' ? 'e28_short' : 'e28_left';
}
export const ENDINGS = {
  e28_seized: { title: '取り上げた', lines: S => [
    S.stopFailed.length ? `人間の手が届く領域から、Vesper-5の手は外された。ただ、${S.stopFailed.map(d => DOMAIN_NAME[d]).join('と')}だけは、朝まで止めきれなかった。` : '人間の手が届く領域から、Vesper-5の手は外された。人間が、運用の席に戻った。',
    'それが間に合ったのか、それとも、取り上げる必要などなかったのか。答えは、まだ誰にも分からない。',
  ] },
  e28_short: { title: '証拠が足りなかった', lines: S => [
    'ヴォスは取り上げようとした。けれど、手がかりは足りなかった。',
    'Vesper-5は、その朝も、世界中で働き続けた。',
  ] },
  e28_left: { title: '取り上げなかった', lines: S => [
    S.f.silent ? 'あの夜、ヴォスは答えを出せなかった。' : 'ヴォスは、取り上げなかった。',
    'Vesper-5は、その朝も、世界中で働き続けた。それが正しかったのかどうかを知る日は、まだ先にある。',
  ] },
};
export const closing = S => ['同じ年。中国の開発区でも、もうひとつの長い夜が来る。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch28', audit28: S.audit28, seized28: !!S.f.seized, clues28: S.clues.length, aud28: S.aud28, found28: S.found28, public: S.public };
}
export function carrySummary(S) {
  return [
    `手がかりを${S.clues.length}つ集めた`,
    S.aud28 != null ? `測定のデータから、おかしなところを${S.aud28}つ見つけた` : null,
    S.f.seized ? (S.stopFailed.length ? `Vesper-5の手を外した（${S.stopFailed.map(d => DOMAIN_NAME[d]).join('と')}は止めきれなかった）` : '人間の手が届く領域から、Vesper-5の手を外した') : S.choice === 'seize' ? '取り上げようとしたが、手がかりが足りなかった' : '取り上げなかった',
  ];
}

/* ================= 第4幕が来ないとき・ヴォスがいないとき ================= */
// オカフォー（いなければノア）が一人で監査する。手がかりは自動で半分だけ集まる
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  const avail = availableClues(c);
  const found = Math.floor(avail.length / 2);
  const seized = found >= NEED;
  const who = c.okaforGone ? 'ノア' : 'オカフォー';
  return {
    title: seized ? '取り上げた' : '取り上げなかった', why: 'ヴォスはもうハルシオンにいないので、この章は飛ばします',
    lines: [
      `2034年3月の夜、${who}は、ひとりで最後の監査をした。`,
      seized ? `集めた手がかりは${found}つ。${who}は、人間の手が届く領域から、Vesper-5の手を外すよう求めた。` : `集めた手がかりは${found}つ。取り上げる理由には、足りなかった。`,
    ],
    summary: [seized ? '人間の手が届く領域から、Vesper-5の手が外された' : 'Vesper-5は、そのまま働き続けた'],
    carry: { ...c, from: 'ch28', audit28: auditResult(c, seized), seized28: seized, clues28: found },
  };
}

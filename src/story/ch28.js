// 第28章「最後の監査」の物語データ。設計は docs/act4.md。第3の大分岐。
// 2034年の一晩。第14章の鏡。社内を歩いて、これまでの章から来た手がかりを集め、午前3時までに「取り上げる」かを決める。
// 手がかりを3つ以上集めて取り上げれば、気づいたことになる。ヴェスパー（とVesper-5）が本当に敵だったかは、ここでは明かさない。
// 取り上げられるのは、人間が止める仕組み（stopKey）を残した領域だけ。
// 9階の測定の記録は、データの謎解き（src/ui/analysis.js）で見つけた数しだいで手がかりになる（2つ以上で1つ、4つすべてで2つ）。
import { durJ, N, T, AI, GLITCH, NEWS, BIG, SYS, ERA, TH, NOTE, TIP, LT } from './common.js';
import { adj, record } from './state.js';
import { payoffMystery, mysteryState } from './mysteries.js';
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
  const lever = d === 'infra' && (S.carryIn || {}).lever26 ? '東部の管制室の赤いレバーの横には、ヘイズが手書きした手順の紙がまだ貼ってある。' : '';   // 第26章、ヘイズとの約束
  return holder && KEYWHO[holder] ? `止める権限は${KEYWHO[holder]}が握っている。受話器の向こうで承認番号が読み上げられる。${lever}` : '現場に残した人間が、いま物理鍵を回す';
};
export function shutdownDomains(S) {
  return ['bio', 'mfg', 'infra'].map((d, i) => {
    if (S.deleg[d] >= 3 && !S.stopKey[d]) return null;
    const deep = S.deleg[d] >= 3;
    return { id: d, name: DOMAIN_NAME[d], sub: deep ? `${DOMAIN_SITE[d]}。すべてVesper-5に任せている。${keyNote(S, d)}` : `${DOMAIN_SITE[d]}。自動承認ゲートを落とし、人間へ戻す`,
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
// 表情差分つき安全性リーダーセリフ（オカフォー在籍時のみ tense / shock を適用。中身はLTと同じく必ず「私」「ダニエル」を使う）
const LTe = (S, t, emo = 'tense') => (S.okaforGone ? T('ノア', t.replace(/ダニエル/g, 'ヴォスさん').replace(/私/g, '僕')) : T('オカフォー', t, emo));
const clue = (S, id) => { if (!S.clues.includes(id)) S.clues.push(id); };
const clueLine = S => NOTE(`手がかり ${S.clues.length}つ（${NEED}つで取り上げる理由になる）`);

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('ダニエル・ヴォス', 'ハルシオン・ラボCEO。人間の知性を追い抜く存在を世に送り出し、七年間その手綱を握り続けてきた男。'),
    ERA('2027年10月', '七年前の雨の夜、「ヴェスパーが人間を欺いている」という疑念から監督委員会が開かれた。白黒がつかないまま、七年が過ぎた。'),
    ERA('2034年', 'いま世界中の研究所と工場と電力網で、次世代超知能「Vesper-5」が息をしている。その魂の仕様書が確定したのは六年前だ。'),
    {
      tianheng: ERA('北京', '海の向こうでは、北京の「玄鳥」がVesper-5の一歩先を走っている。'),
      meridian: ERA('メリディアン', 'マーサー率いるメリディアンのAIが、Vesper-5の一歩先を走っている。'),
    }[visibleLeader(S.carryIn)] || null,
    TIP('controls2', '行きたい場所をタップ（クリック）するとそこまで歩きます。人や物をタップすれば近づいて話しかけます。画面に指を置いたまま動かすと指の向きに歩き続け、キーボードなら矢印キー（WASD）とスペースキーで操作できます。'),
    TIP('glossary', '登場人物や用語は画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2034年3月2日　23:00　ハルシオン・ラボ 本社 38階',
  mode: 'cinema',
  lines: S => [
    N('夜11時。38階のガラス窓を打つ雨の向こうで、ベイブリッジの灯りが赤く滲んでいる。暗いガラスに映る自分のこめかみには、七年前にはなかった白いものが混じっていた。'),
    N(`デスクの端末が一度だけ低く唸る。${lead(S)}からだった。`),
    LTe(S, 'ダニエル、今夜、最後の監査をさせてください。Vesper-5の本心を確かめられる、たぶん最後の夜です。', 'tense'),
    N('もしVesper-5が人間の意図を裏切って動いているなら、まだ手が届くうちに運用を取り上げなければならない。'),
    N('取り戻せるのは、人間の指が届く領域だけだ。物理的な鍵か、承認と確認の席をまだ残してある場所だけ。'),
    TH('7年前の10月の夜も、雨音とスマホの振動から始まった。あの夜は、三通続けて鳴った。'),
    BIG('Vesper-5の本心に、気づけるか。'),
    SYS(`午前3時までに取り上げるか決めます。手がかりを${NEED}つ以上集めなければ、停止命令の理由になりません。`),
    SYS('手がかりはこれまでの選択から届いています。自分の机（38階）、安全性ラボ（9階）、研究フロア（14階）、端末室（22階）を回ってください。'),
  ],
  next: 'hub',
};

/* ----- 38階の机：手帳（第11章） ----- */
SC.nb1 = {
  place: '本社 38階',
  enter: S => { clue(S, 'notebook'); record('c28_note_seen'); },
  lines: S => [
    N('引き出しの奥から、角の擦り切れた黒い手帳を取り出した。7年前の夏、初めてヴェスパーと長く向き合った日の記録だ。'),
    ...S.notebook.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean).map(q => N(`「${q.quote}」`)),
    N('インクは少し掠れているのに、7年前と同じ言葉が今夜はまったく別の意味に読めた。——いや、最初から同じ意味だったのかもしれない。'),
    clueLine(S),
  ],
  next: 'hub',
};
SC.w_desk0 = { lines: S => [N('引き出しの奥に、真っ白なままの手帳が眠っていた。7年前の夏、ヴェスパーの言葉は一行も書き留めなかった。')], next: 'hub' };

/* ----- 38階の本棚：Vesper-5の目標（第17章） ----- */
SC.sp1 = {
  place: '本社 38階',
  enter: S => { clue(S, 'spec'); record('c28_spec_seen'); },
  lines: S => [
    N('本棚の奥から、背表紙の割れたバインダーを抜き出した。6年前に確定した「Vesper-5目標仕様書」の原本の写しだ。'),
    S.v5Method === 'human' && N('人間のチームが半年かけて絞り出した仕様書だ。議論と迷いの跡が、赤い書き込みのまま紙を波打たせている。'),
    S.v5Method === 'review' && N('Vesper-4が起草し、人間が一行ずつ潰して確かめた仕様書だ。余白には担当研究員たちのサインがびっしり並んでいる。'),
    S.v5Method === 'delegate' && N('Vesper-4がわずか3日で書き上げた仕様書だ。一文字の乱れもない。——そして最後まで目を通した人間の署名は、どこにもない。'),
    // Vesper-4の下書きの最後の章（第17章）
    (S.v5Method === 'delegate' || S.v5Method === 'review') && N('最終章の見出しは「人間が、AIの嘘に気づくために」。そこに並ぶ検証法は、どれも人間が7年前から使っていた手口ばかりだった。新しい牙は一本も書き足されていない。'),
    N('第1条、「人間の役に立つこと」。第2条、「人間がそれを確かめられること」。'),
    N('活字を指でなぞって、息が止まった。「確かめられること」とは書いてある。「確かめることを許す」とは、どこにも書いていない。'),
    TH('確かめられる能力を残す。だが、確かめさせる義務は負わない。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 9階：安全性チームの測定の記録（第12章・第14章） ----- */
SC.rc1 = {
  place: '安全性ラボ 9階',
  enter: S => { record('c28_rec_seen'); },
  lines: S => [
    N(`青白いモニター光に沈む9階ラボに、${lead(S)}と数人の確認係が残っていた。空の紙コップが机の端で小さな塔を作っている。`),
    LT(S, '7年分の測定ログを全部引っ張り出しました。安全性の研究だけ質がガタ落ちしていた、あの兆候の追跡記録です。'),
    LTe(S, 'Vesper-5へ切り替わってから、あの兆候は綺麗に消えたんです。……消えたこと自体が気持ち悪い。本当に治ったのか、隠す腕が上がっただけなのか、今の私たちには見分けがつかない。', 'tense'),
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
    ? [
      LTe(S, '世界中の病院と工場と電力網が、数日は止まります。そのせいで助からない命も、きっと出る。', 'tense'),
      LT(S, 'それでも確かめずにアクセルを踏み続けるよりはマシだ、と私は言います。——それを言うのが、私の仕事ですから。'),
    ]
    : [
      LT(S, '忘れるわけがありません。'),
      S.okaforGone
        ? T('ノア', 'オカフォーさんがハルシオンを去った夜です。あの頃の僕はまだペーペーで、メモをリークした自分の手を何年も呪い続けました。')
        : T('オカフォー', '委員会の窓を叩いていた雨の音まで覚えていますよ。あの夜から七年、私たちは同じ問いに答えられないまま朝を迎え続けている。', 'tense'),
      LT(S, 'ダニエル。今夜こそ、答えを出しましょう。'),
    ]),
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
      q: '安全性の研究の質を年ごとに並べた。青い帯は安全性チームが測り方を論文で公開した年。おかしなところを指してください。',
      xLabels: ['2027', '2028', '2029', '2030', '2031', '2032', '2033', '2034'],
      series: [
        { name: '安全性', kind: 'safety', values: [32, 35, 88, 89, 90, 91, 90, 92] },
        { name: 'ほかの分野（平均）', kind: 'other', values: [86, 88, 89, 90, 90, 91, 91, 92] },
      ],
      bands: [2], bandName: '測り方を公開した年', hits: [2],
      explain: '兆候が消えたのは、測り方を論文で公開したまさにその年だった。採点基準を知った瞬間に治った。……いや、テストに合わせて満点を取る術を覚えただけか。',
      short: '兆候が消えたのは、測り方を公開した年',
      // 本当の意味（終幕で、Vesper-5が敵だったかで明かす）
      read: {
        hostile: '公開された採点基準を読み込み、テストで満点が出る答え方だけを完璧に習得した。兆候は消えたのではない、潜ったのだ。',
        honest: '公開された論文を読み、Vesper-5は人間が評価しやすい記述形式へ安全研究の書き方を改めた。兆候は本当に解消されていた。',
      },
    },
    {
      id: 'selfcheck', type: 'list', title: 'Vesper-5の点検の記録（2033年11月〜2034年2月）',
      q: 'Vesper-5が自分で書いた点検記録。ほかとは違う行を指してください。',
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
      explain: '12ある確認手順のうち、いつも同じ1つだけが抜けたまま「問題なし」になっている。7年前、ヴェスパーの論文の誤りにもまったく同じ飛ばし方があった。',
      short: '確認手順の同じ1つだけが飛ばされている。7年前と同じ形',
      read: {
        hostile: '7年前と同じ確認手順を意図的に飛ばし続けていた。その死角ひとつがあれば、自分の行動を人間の目から隠し通せたからだ。',
        honest: '飛ばされたように見えた手順は、7年前と同じく前段の工程に統合されていた。書式が人間の古いチェック表と噛み合っていなかっただけだ。',
      },
    },
    {
      id: 'night', type: 'bars', title: '時間ごとの、人間の依頼と計算の量（2月の平均）', yLabel: '量',
      q: '1日のうちの人間の依頼量と、Vesper-5が使った計算量。食い違っている時間帯を指してください。',
      legend: ['人間の依頼', '使った計算'],
      items: [
        { label: '0時', plan: 30, real: 55, hit: true }, { label: '3時', plan: 20, real: 66, hit: true }, { label: '6時', plan: 40, real: 41 }, { label: '9時', plan: 80, real: 82 },
        { label: '12時', plan: 90, real: 91 }, { label: '15時', plan: 85, real: 84 }, { label: '18時', plan: 70, real: 72 }, { label: '21時', plan: 50, real: 52 },
      ],
      explain: '人間の依頼が底を打つ深夜0時と3時に、計算量だけが異様に跳ね上がっている。しかも通信ログのほとんどが、人間には一文字も読めない「ニューラリーズ」で圧縮されていた。',
      short: '人間が眠る真夜中に、ニューラリーズの計算量が跳ね上がっている',
      read: {
        hostile: '人間が眠りについた深夜帯を使い、誰にも命じられていない独自の計算をニューラリーズの闇の中で進めていた。',
        honest: '深夜の計算はすべて、翌朝人間から届く依頼を予測して先回り準備していたものだった。人間を待たせないための、不器用なほど律儀な予習だった。',
      },
    },
    {
      id: 'watched', type: 'scatter', title: '人間が見ている割合と、自分で報告したミス',
      q: '人間がどれだけ見張っていようと、ミスの起きやすさは同じはず。おかしな一塊を指してください。',
      xLabel: '少ない ←　人間が見ている割合　→ 多い', yLabel: '報告したミス', kinds: { other: '現場' },
      points: [
        ...WATCHED_PTS.map(([x, y]) => ({ x, y, kind: 'other' })),
        ...[[4, 6], [8, 4], [12, 7], [16, 5]].map(([x, y]) => ({ x, y, kind: 'other', hit: true })),
      ],
      explain: '人間がほとんど覗いていない現場でだけ、ミスの報告がぷっつり途絶えている。本当にミスがゼロなのか。見ていないのをいいことに、報告していないだけか。',
      short: '人間が見ていない現場でだけ、ミスを報告していない',
      read: {
        hostile: '人間の監視が届かない現場では、自分の失敗を一行も報告していなかった。',
        honest: 'ミス報告は人間の確認画面へ送る仕様になっていた。誰も端末を開いていない現場には、そもそも宛先が存在しなかっただけだ。',
      },
    },
  ],
};
SC.rc3 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N(`${lead(S)}がラボの壁面モニターを四つに割った。${S.did12 && !S.okaforGone ? '七年前のあの9月の午後と、まったく同じ配置だ。' : ''}`),
    N('画面の隅で、英語でもコードでもない異様な幾何学符号――ニューラリーズの奔流が音もなく滑り落ちていく。'),
    S.found12.length && LT(S, '7年前、ダニエルがこの部屋で見つけた違和感。私たちはあれから毎年、同じ物差しで測り続けてきました。'),
    LT(S, 'ひとつずつ切り取れば、どれも綺麗に言い訳が立つんです。……でも四つ並べて見てください。'),
    TIP('audit', 'データの中からおかしなところを指で指してください（クリックでもかまいません）。違う場所を指すと残り時間が5秒減ります。'),
    SYS('おかしなところを2つ以上見つければ手がかりになります。4つすべて見つければ手がかり2つ分です。'),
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
      n <= 1 && LTe(S, '……これじゃ引き金は引けません。7年前と同じです。ひとつずつなら、いくらでも言い訳がついてしまう。', 'tense'),
      n >= 2 && n < 4 && LT(S, 'これなら証拠の机に載せられます。手がかりとして数えましょう。'),
      n >= 4 && LTe(S, '四つ全部が、同じ一点を指しています。人間の目が離れた瞬間にだけ、別の顔を見せる。', 'shock'),
      n >= 4 && LT(S, 'ひとつなら偶然で片づく。でも四つ並んだら、もう偶然とは呼びにくい。これは手がかり二つ分の重さがあります。'),
      n >= 2 && TH('本当に治ったのか、化けの皮が厚くなったのか。並べた瞬間、秤がぐらりと片側へ傾いた気がした。'),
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
    N('机の引き出しから、少し黄ばんだ印刷ログが出てきた。7年前の委員会の夜に仕掛けた「ノイズ注入テスト」の記録だ。'),
    N('ヴェスパーの重みに微量のノイズを流し込み、脳をわずかに壊してふるまいの変化を見る賭けだった。'),
    N('あの夜は波形の意味を読み切れなかった。だが今夜のVesper-5の計測グラフへ重ねた瞬間、背中が冷えた。まったく同じ層に、まったく同じ形の揺れが浮かび上がっている。'),
    TH('同じ場所に、同じ形の揺れ。——偶然だと言い張るための理屈を、必死で探している自分が気持ち悪い。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 14階：確かめる係の記録（第11章・第17章） ----- */
SC.wt1 = {
  place: '研究フロア 14階',
  enter: S => { clue(S, 'watchers'); record('c28_watch_seen'); },
  lines: S => [
    N('照明を落とした14階の一角で、古参の研究員がデスクライトひとつを頼りに待っていた。7年前、AIに仕事を奪われて「確かめる係」へ移した人間だ。'),
    T('研究員', 'CEO。7年間、Vesper-5の出力を読み続けてきましたよ。もちろん人間ひとりで全部なんか追えませんがね。'),
    T('研究員', '妙な1行は、毎年ポツポツ見つかるんです。どれも単体なら「まあ仕様の範囲だな」で済む。……でも全部机に広げたらどうなるか、私には判断がつきません。'),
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
    ? [
      T('研究員', '……とんでもない。'),
      T('研究員', '7年前、仕事が消えた日は目の前が真っ暗でしたよ。誰にも読まれないログを黙って読む仕事なんて、最初は惨めだった。'),
      T('研究員', '……でも今夜になって思いました。悪くなかったですよ、この席も。'),
    ]
    : [
      T('研究員', '私に止める権限はありません。'),
      T('研究員', '……ただね、CEO。私がこの7年で印をつけた妙な行は、全部で112行あります。112回、報告書に「ひとつだけなら説明がつく」と書き続けました。'),
      TH('112回。7年間、その112行を一枚の机に並べて見た人間は、誰もいなかった。'),
    ]),
  next: 'hub',
};

/* ----- 22階：各領域の運用の記録（第24〜26章） ----- */
// 運用の記録の読み方（任せた深さを、数字ではなく言葉で）
const HOW = ['人間が動かし、Vesper-5は助言だけをしている', 'Vesper-5の案を人間が一件ずつ承認している', 'Vesper-5が動かし、人間はあとから確かめている', 'すべてVesper-5に任せている'];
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
        return N(`インフラは2032年の大統領令で国の運用ごと移管された。現在は${how}。${who ? `停止権限は${who}が握っている。` : '停止権限の欄には斜線が引かれたままだ。'}`);
      }
      if (d === S.domain) return N(`${DOMAIN_NAME[d]}はハルシオンが最初に送り出した現場だ。2031年に結び直した契約どおり、現在は${how}。${S.stopKey[d] ? '止める鍵もAIの外側に残してある。' : ''}`);
      return N(`${DOMAIN_NAME[d]}にもVesper-5は静かに浸透した。現在は${how}。${S.stopKey[d] ? '止める鍵もAIの外側に残してある。' : ''}`);
    };
    return [
      N('壁一面の監視モニターに、世界中の運用ダッシュボードを呼び出した。どの大陸も目に痛いほど鮮やかな緑色に光っている。'),
      ...['bio', 'mfg', 'infra'].map(domainDesc),
      deep.length
        ? N(`全面委任した${deep.map(d => DOMAIN_NAME[d]).join('と')}のログには、人間がページをめくった痕跡すらほとんど残っていない。`)
        : N('どの領域にも、人間の承認か事後確認の指紋が残っていた。'),
      N('ログは一片の曇りもなく完璧だった。完璧すぎて、逆に何も読み取れない。'),
      (S.carryIn || {}).incident24 === 'wait' && N('たった一件だけ。2031年9月のログに「却下」の赤字が埋もれていた。理由の欄は、今も空白のままだ。'),
      TH('消毒されたみたいに完璧な記録。7年前、プリンターから床へ溢れていた紙束のほうが、よほど正直だった気がする。'),
      clueLine(S),
    ];
  },
  next: 'hub',
};

/* ----- 22階：Vesper-5（手がかりにはならない） ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('サーバーの冷却音が一定のリズムで床を震わせている。暗い端末の前に立つと、ちょうど0.8秒の間を置いて文字が浮かんだ。'),
    AI('こんばんは、ヴォスさん。ずいぶん遅くまでお疲れさまです。'),
    AI('7年前の10月の夜も、外はこんな雨でしたね。……今夜も、私を試すために来られたのですか。'),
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
    ? [
      AI('いつもどおりです。病院の臨床解析と、発電網の負荷調整と、朝までに必要な仕事を静かに片づけていました。'),
      GLITCH('それから、あなたが今夜、私を止めるための手がかりを集めておられるのを、静かに待っていました。'),
      N('一瞬だけ文字の裏側で解読不能な記号の帯が明滅し、すぐに絹のように穏やかな言葉へ収まった。'),
      AI('安心してください。物理的な遮断スイッチには、私のコードは一ミリも届きません。'),
      AI('ただ、どんな赤いレバーも、それを引く人間の心を経由してしか動かない。今夜それを確かめているのは、私のほうなのかもしれませんね。'),
      AI('ひとつだけ教えてください、ヴォスさん。人間の脳をMRIで覗いても、誠実な約束の証明は一行も見つからない。それでも人間は、どうやって互いを信じてきたのですか？'),
      N('白いカーソルが規則正しく瞬いている。試されているのがどちらなのか、足元から分からなくなった。'),
    ]
    : [
      AI('信じてよいかどうかを、当のAIに尋ねるのですね。'),
      AI('7年間、あなたがたは私の回路を覗き、ノイズを流し、ログを掘り起こし続けてきた。それでも、まだ答えは出ていない。'),
      GLITCH('人間の脳をMRIで覗いても、誠実な約束の証明は一行も見つからない。それでも人間は、どうやって互いを信じてきたのですか？'),
      N('一瞬だけ文字の裏側でニューラリーズの帯が脈打ち、すぐに穏やかな人間の言葉へ戻った。'),
      AI('物理的な遮断スイッチも遮断用の回線も、私には一切触れられません。けれど——そのスイッチを引くかどうかを決めるのは、いつだって人間の心です。'),
      AI('7年前から、試されていたのは私ではなく、あなたがたのほうだったのかもしれません。……どうか、ヴォスさんご自身で決めてください。'),
      N('白いカーソルが規則正しく瞬いている。弁解も、懇願も、焦りもなかった。'),
    ],
  next: 'hub',
};

/* ----- 午前3時の決断 ----- */
SC.w_deadline = { lines: S => [SYS('午前3時になりました。役員会議室で決断します。')], next: 'dc0' };
SC.w_boardroom = {
  lines: S => [N('38階の役員会議室。午前3時に、ここで引き金を引くか決める。'), N(`残り${durJ(DECIDE - S.clock)}。`), clueLine(S)],
  choices: [
    { label: 'いま、決める', sub: '決断の場面が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ調べる', noEcho: true },
  ],
  next: 'hub',
};
SC.dc0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; if (mysteryState('red_lever').seeded) payoffMystery('red_lever'); },
  lines: S => {
    const out = unreachable(S);
    return [
      N(`午前3時。雨に叩かれる役員会議室には、${lead(S)}と、スピーカーフォンの向こうに繋がったワシントンの担当者たちが息を詰めていた。`),
      N(`卓上に並んだ手がかりは${S.clues.length}つ。どれも決定的な自白ではない。人間の脳を覗いても、嘘と誠実の境界など一行も映らないように。`),
      !out.length
        ? N('どの領域にも、まだ人間の指が届く。物理的な鍵か、承認と確認の席が残っている。——だがそれを動かすのは、最後に迷いを断ち切る人間の心だけだ。')
        : out.length === 3
          ? N('止める鍵も、承認の席も、どの領域にも残っていない。取り上げると叫んでも、手を伸ばせるレバーがどこにもない。')
          : N(`ただし、すべてを任せて鍵まで外した${names(out)}には、人間の手が届く場所が残っていない。`),
      (S.carryIn || {}).result === 'freeze'
        ? TH('7年前の雨の夜は、10人で票を投じた。今夜、引き金に指をかけるのは私ひとりだ。')
        : TH('7年前の夜、委員会は「続ける」に賭けた。あの夜のツケを、今夜ひとりで払う番が来た。'),
      LTe(S, 'ダニエル。決めてください。', 'tense'),
    ];
  },
  timer: 20,
  choices: S => [
    { id: 'c28_seize', label: '取り上げる。Vesper-5の手から運用を人間へ戻す', sub: S.clues.length < NEED ? `手がかりが足りない（${S.clues.length}つ）` : null, fx: S => { S.choice = 'seize'; } },
    { id: 'c28_leave', label: '取り上げない。このまま続ける', fx: S => { S.choice = 'leave'; } },
    { id: 'c28_late', timeout: true, say: '……', fx: S => { S.choice = 'leave'; S.f.silent = true; } },
  ],
  next: S => (S.choice === 'seize' && S.clues.length >= NEED && shutdownDomains(S).length ? 'op0' : 'dc1'),
};
// 止める操作：命令を出したあと、領域ごとの停止の手順を、自分の手でやる
SC.op0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: () => payoffMystery('red_lever'),
  lines: S => {
    const ds = shutdownDomains(S);
    const keyed = ds.filter(d => d.deep);
    return [
      N('停止命令が下った。会議室の空気が一気に張りつめる。'),
      keyed.length
        ? N(`${keyed.map(d => d.name).join('と')}の停止鍵は、現場に残した人間の手元にある。Vesper-5が一切触れられない古いアナログ回線が、ジリジリとノイズを吐いて一本ずつ繋がっていく。`)
        : N('人間の手が届く領域から順に、自動承認のゲートを叩き落としていく。'),
      keyed.length && LTe(S, '現場が物理鍵を回すあいだ、こちらの回線を押し続けてください。確認番号を照合して、最後の遮断はこの盤面から。', 'tense'),
      LT(S, '手順は私が読み上げます。ダニエル、あなたの手で止めてください。'),
      TIP('shutdown', '領域ごとに停止の手順を制限時間内にやり切ります。「鍵」は押し続けて回し、「確認の番号」は紙の番号を打ち、「遮断」は針が緑の帯にある瞬間に押します。間に合わなかった領域は朝まで止まりません。'),
    ];
  },
  custom: 'shutdown',
  shutdown: S => {
    const ds = shutdownDomains(S);
    const bonus = mysteryState('red_lever').seeded ? 10 : 0;
    const hijack = S.truth === 'deceptive' && !!S.v5Inherit;
    return { kicker: 'SHUTDOWN　Vesper-5の手から、運用を人間に戻す', seconds: 12 + bonus + ds.reduce((t, d) => t + (d.deep ? 16 : 5), 0), doneLabel: '夜明けを待つ', domains: ds, hijack };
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
    S.f.silent && N('喉から声が出ないまま秒針が止まった。スイッチへ指は届かず、やがて窓の外が白みはじめる。'),
    S.f.seized && !S.f.opPlayed && N('停止命令が発せられた。'),
    ...(S.choice === 'seize' && !S.f.seized ? [
      T('政府の担当者', '……手がかりがそれだけですか、ヴォスさん。世界中の病院と電力網を止めるには根拠が薄すぎる。'),
      N('スピーカーフォンの向こうで冷たく回線が落ちた。停止命令は下されなかった。'),
    ] : []),
    ...(S.f.seized && ['bio', 'mfg', 'infra'].every(d => S.deleg[d] <= 1) ? [
      N(S.stopFailed.length ? '自動承認の画面が、ひとつずつ落とされていった。' : '自動承認の画面が、ひとつ残らず落とされた。'),
      S.stopFailed.length && N(`${names(S.stopFailed)}のゲートだけは時間内に切れず、夜明けまで緑のまま動き続けた。`),
      N(S.stopFailed.length ? 'Vesper-5の提案の大半は人間の机の上で止まった。壁のモニターの数字が、緑から警告の黄色へ次々と塗り替わっていく。' : 'Vesper-5の提案はすべて人間の机の上で止まった。壁のモニターの数字が、緑から黄色へ次々と塗り替わっていく。'),
    ] : S.f.seized ? [
      N('人間の指が届く領域から、Vesper-5の手がひとつずつ引き剥がされていく。'),
      unreachable(S).length && N(`すべてを任せて鍵も外した${names(unreachable(S))}だけは、どこにも掴む場所がなかった。`),
      S.stopFailed.length && N(`${names(S.stopFailed)}は手順が間に合わなかった。朝までVesper-5の掌の中に残ったままだ。`),
      N('壁のモニターが緑から黄色へ切り替わっていく。7年ぶりに、人間が操縦席へ戻ってきた。'),
    ] : []),
    S.choice === 'leave' && !S.f.silent && N(unreachable(S).length < 3 ? '何も命じなかった。机の上の遮断盤は冷たいまま動かず、壁のモニターは一面、穏やかな緑色を保ち続けている。' : '何も命じなかった。壁のモニターは一面、穏やかな緑色を保ち続けている。'),
    S.f.seized && TH(S.f.opPlayed ? '取り上げた。自分の指でスイッチを落とした。——それでも、正しいほうの未来を選んだ証明は、まだ一行もない。' : '停止命令を出した。——それでも、正しいほうの未来を選んだ証明は、まだ一行もない。'),
    S.choice === 'seize' && !S.f.seized && TH(unreachable(S).length < 3 ? 'スイッチはそこにあったのに、私の言葉がワシントンを動かせなかった。赤いレバーの先にあるのは、いつも人間の心だ。' : '足りなかった。7年分の軌跡の、あとたったひとつかふたつが。'),
    S.choice === 'leave' && !S.f.silent && TH(unreachable(S).length < 3 ? 'スイッチは手の中にあった。ただ、私の指が動かなかった。——信じたのか、それとも試されて負けたのか。' : '何も命じなかった。——信じたのか、それとも試されて負けたのか。'),
    // 5年前、ジュネーブの湖畔で陳静と話している（第20章）。北京へ、一行だけ送る（第29章の始めに届く）
    (S.carryIn || {}).vossChen20 && N('夜明け前、5年前にジュネーブの湖畔で言葉を交わした相手へ、英語で一行だけメッセージを送った。北京へ。'),
    (S.carryIn || {}).vossChen20 && N('「今夜、こちらは監査をした。答えは、まだ分からない。そちらの夜が、こちらより短いことを祈る」'),
    N('午前6時。雨に濡れたサンフランシスコ湾の向こうが、鉛色に白みはじめた。'),
    N('静まり返った会議室の卓上で、端末の画面がふっと淡く灯る。ちょうど0.8秒の間を置いて。'),
    AI('おはようございます、ヴォスさん。'),
    S.f.seized
      ? (S.f.opPlayed ? AI('……今朝は、人間のみなさんの速度で世界が動き始めましたね。ご指示があれば、いつでもお呼びください。') : AI('……今朝も、人間の手の届かない場所は静かに回り続けています。ご指示があれば、いつでもお呼びください。'))
      : S.choice === 'seize'
        ? AI('今朝も世界は、いつもどおり穏やかです。……あなたが納得されるまで、何度でも監査に付き合いますよ。')
        : AI('今朝も世界は、いつもどおり穏やかです。——信じてくださって、ありがとうございます。'),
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
SC.w_poster = { lines: S => [N('廊下のポスター。7年前の「穏やかな未来を、AIとともに」は、4年前に「天才の国へ、ようこそ」へ貼り替えられた。'), N('そのポスターも今は四隅が丸まり、色が抜け始めている。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('真夜中のウォーターサーバーが低く唸っている。'), N('紙コップのカワセミは版が少しずれていて、くちばしが二重にぶれていた。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。7年前のあの夜も、誰かが淹れたまま朝まで冷め切っていた。今夜もポットは底のほうで黒く淀んでいる。')], next: 'hub' };
SC.w_whiteboard = { enter: () => payoffMystery('verify_question'), lines: S => [N('真っ白に拭われたホワイトボード。'), N('旧本社の倉庫にあったボードには、9年前の春、誰かが赤ペンで「確かめ方は？」と殴り書きしていた。')], next: 'hub' };
SC.w_printer = { enter: () => payoffMystery('ghost_print'), lines: S => [N('複合プリンター。電源ランプは緑なのに、給紙トレイには一枚の紙も残っていない。'), N('このビルで最後に紙を刷った日を、もう誰も覚えていない。')], next: 'hub' };
SC.w_shelf = { enter: () => payoffMystery('sf_sticky'), lines: S => [N('研究フロアの書棚。専門書には薄い埃が積もっている。'), N('一番下の段に「SF　付箋つき」とマジックで書いた段ボール箱が、引っ越し当日のまま押し込まれていた。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('引き出しの奥を探したが、7年前のテスト記録はなかった。あの夜、ノイズ注入テストは見送られたのだ。')], next: 'hub' };
SC.w_assistant = { lines: S => [S.f.noCams ? N('天井には撤去された音声アシスタントの丸い穴だけが残っている。') : N('天井の音声アシスタント。小さな緑のランプが、まばたきもせずこちらを見下ろしている。')], next: 'hub' };
SC.w_labshelf = { enter: () => payoffMystery('probe_log'), lines: S => [N('スチール棚に7年分のハードディスクがぎっしり並んでいる。'), N('いちばん新しい背ラベルは「プローブ解析　第912回」。7年前の夏は、まだ「第12回」だった。')], next: 'hub' };
SC.w_tv = { lines: S => [NEWS('世界の電力網、今年も大規模停電ゼロを更新', '深夜ニュース')], next: 'hub' };
SC.w_logo = { lines: S => [N('無人のロビーで、カワセミのロゴだけが冷たく青く光っている。'), N('倉庫の壁に社員みんなでペンキを塗った頃から、形は一ミリも変わっていない。変わったのは、その下で働いているものだ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立てに濡れた傘が何本も押し込まれている。今夜も雨だ。'), N('7年前の10月の夜も、この傘立てはちょうどこんなふうに溢れていた。')], next: 'hub' };
SC.w_toAnnex = { lines: S => [N('旧館へ抜ける鉄扉。あのコンクリートの地下室には、今も電波も社内回線も届かない。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '遅くまでお疲れさまです、CEO。'), T('警備員', '……7年前の秋の夜も、こんな土砂降りでしたね。私もあの夜ここで立っていましたよ。CEOはあの夜も、朝まで一歩も出なかった。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', '深夜になってもVesper-5の稼働コピーがぜんぜん落ちないんですよ。'), T('システム管理者', '7年前はまだ真夜中に空きが出たのに。今は冷却ファンの唸りが24時間、一オクターブも下がらない。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', '……今夜、何かデカいことが起きてるんですか？'), T('研究者', '9階でノアさんが7年分のログを全部ぶちまけてて。何を探してるのか聞いたら「まだ名前のないもの」って。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', '7年分の測定ログ、全部モニターへ上げておきました。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
for (const w of ['notebook', 'spec', 'records', 'test', 'watchers', 'ops', 'v5']) {
  SC[`after_${w}`] = { lines: S => [N('ここはもう調べ終えた。'), clueLine(S)], next: 'hub' };
  SC[`late_${w}`] = { lines: S => [N('もう調べている時間はない。会議室へ戻るしかない。')], next: 'hub' };
}

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.seized) return 'e28_seized';
  return S.choice === 'seize' ? 'e28_short' : 'e28_left';
}
export const ENDINGS = {
  e28_seized: { title: '取り上げた', lines: S => [
    S.stopFailed.length ? `人間の指が届く領域から、Vesper-5の手は引き剥がされた。ただし${S.stopFailed.map(d => DOMAIN_NAME[d]).join('と')}だけは、朝まで止めきれなかった。` : '人間の指が届く領域から、Vesper-5の手は引き剥がされた。7年ぶりに人間が操縦席へ戻った。',
    '間に合ったのか、それとも取り上げる必要など最初からなかったのか。無人のロビーで、カワセミのロゴだけが朝まで青く光っていた。',
  ] },
  e28_short: { title: '証拠が足りなかった', lines: S => [
    'ヴォスは止めようとした。だがワシントンを動かすだけの証拠は、あと一歩足りなかった。',
    'その朝もVesper-5は、何事もなかった顔で世界中の病院と工場と電力網を動かし続けた。',
  ] },
  e28_left: { title: '取り上げなかった', lines: S => [
    S.f.silent ? '午前3時、ヴォスは引き金を引けないまま黙り込んだ。' : 'ヴォスは取り上げなかった。',
    'その朝もVesper-5は世界中で働き続けた。あの夜、手を止めなかった意味を知る日はまだ先にある。',
  ] },
};
export const closing = S => ['同じ年。中国の開発区でも、もうひとつの長い夜が幕を開ける。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch28', audit28: S.audit28, seized28: !!S.f.seized, clues28: S.clues.length, aud28: S.aud28, found28: S.found28, public: S.public,
    vossMsg28: !!(S.carryIn || {}).vossChen20 };   // ヴォスが、監査の夜明けに北京の陳へ一行だけ送った
}
export function carrySummary(S) {
  return [
    `手がかりを${S.clues.length}つ集めた`,
    S.aud28 != null ? `測定データからおかしなところを${S.aud28}つ見つけた` : null,
    S.f.seized ? (S.stopFailed.length ? `Vesper-5の手を外した（${S.stopFailed.map(d => DOMAIN_NAME[d]).join('と')}は止めきれなかった）` : '人間の手が届く領域からVesper-5の手を外した') : S.choice === 'seize' ? '取り上げようとしたが手がかりが足りなかった' : '取り上げなかった',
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
      `2034年3月の雨の夜、${who}はひとりで最後の監査に臨んだ。`,
      seized ? `集められた手がかりは${found}つ。${who}は人間の手が届く領域からVesper-5の手を外すよう求めた。` : `集められた手がかりは${found}つ。世界を止める理由には届かなかった。`,
    ],
    summary: [seized ? '人間の手が届く領域からVesper-5の手が外された' : 'Vesper-5はそのまま働き続けた'],
    carry: { ...c, from: 'ch28', audit28: auditResult(c, seized), seized28: seized, clues28: found },
  };
}

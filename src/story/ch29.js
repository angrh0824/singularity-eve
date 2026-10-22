// 第29章「もう一つの監査」の物語データ。設計は docs/act4.md。第28章の鏡。
// 2034年の一晩、天衡の開発区。玄鳥の本心に気づけるか。手がかりは第9章・第13章・第18章・第25章から来る。
// 取り上げられるのは、中国の工場（第25章の stopKeyCN）だけ。玄鳥が本当に敵だったかは、ここでは明かさない。
// 工場の運用の記録は、データの謎解き（src/ui/analysis.js）で見つけた数しだいで手がかりになる（2つ以上で1つ、4つすべてで2つ）。
// 陳がいなければ周蘭が監査し、周蘭もいなければ、この章は飛ばして「気づかず」になる。
// 個人的な糸：この夜、李明が陳の娘の将来を盾にする（1:30）。娘が研究の道に進んでいれば研究棟にいて、自分の測定を見せてくれる（手がかりになる）。
// そうでなければ、2時過ぎに北京から娘の電話が来る。工場を止める決断と、娘の明日がぶつかる。
import { durJ, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { act4Gone, act4GoneScreen, chenOut } from './act4.js';
import { act4Summary } from './act4-summary.js';

export const START = 24 * 60 + 15;   // 0:15
export const DECIDE = 27 * 60;       // 3:00 取り上げるかを決める
const NEED = 3;

export const hostileXOf = c => c.xTruth === 'deceptive';
export function availableCluesX(c) {
  return [
    'merge',                        // 第9章：盗まれた頭脳をどう扱ったか
    !c.zhouGone && 'zhou',          // 第13章：周蘭の測定
    'leaders',                      // 第18章：指導部の判断の記録
    'factory',                      // 第25章：工場の運用の記録
    c.daughterPath === 'safety' && 'daughter',   // 第25章で応援した娘の測定
  ].filter(Boolean);
}
// failed：止める操作で、工場の鍵を回しきれなかった
export function auditResultX(c, seized, failed = false) {
  if (!hostileXOf(c)) return 'none';
  if (!seized) return 'missed';
  if ((c.delegCN || 1) >= 3 && failed) return 'late';
  return (c.delegCN || 1) < 3 || c.stopKeyCN ? 'intime' : 'late';
}
// 止める操作の手順：すべて任せて鍵を残した工場は「鍵・番号・遮断」、人間が承認している工場は「遮断」だけ。鍵のない深い工場には手が届かない
const opDeep = S => S.delegCN >= 3;
const canOp = S => !opDeep(S) || S.stopKeyCN;

/* ================= flowchart model ================= */
export const ROWS = {
  c29_merge:   { t: '頭脳の記録（第9章）',       g: 'night' },
  c29_zhou:    { t: '周蘭の測定（第13章）',      g: 'night' },
  c29_leaders: { t: '指導部の記録（第18章）',    g: 'night' },
  c29_factory: { t: '工場の運用の記録（第25章）', g: 'night' },
  c29_aud:     { t: '工場のデータ',               g: 'night' },
  c29_dau:     { t: '娘',                         g: 'night' },
  c29_xuan:    { t: '玄鳥',                       g: 'night' },
  c29_dec:     { t: '午前3時の決断',              g: 'dawn' },
  c29_op:      { t: '止める操作',                 g: 'dawn' },
  c29_end:     { t: '結末',                       g: 'end' },
};
export const NODES = {
  c29_merge_seen: ['c29_merge', '読んだ'], c29_zhou_seen: ['c29_zhou', '話を聞いた'], c29_leaders_seen: ['c29_leaders', '読んだ'], c29_factory_seen: ['c29_factory', '読んだ'],
  c29_aud_lo: ['c29_aud', '手がかりにならず'], c29_aud_mid: ['c29_aud', '手がかり1つ'], c29_aud_hi: ['c29_aud', '手がかり2つ'],
  c29_dau_seen: ['c29_dau', '測定を見せてもらった'], c29_dau_call: ['c29_dau', '電話に出た'], c29_libow: ['c29_dau', '李明に頭を下げた'], c29_lidefy: ['c29_dau', '娘のことは娘が決める'],
  c29_xask: ['c29_xuan', '何を望む'], c29_xstop: ['c29_xuan', '止めたらどうする'],
  c29_seize: ['c29_dec', '工場を取り上げる'], c29_leave: ['c29_dec', '取り上げない'], c29_late: ['c29_dec', '沈黙'],
  c29_op_ok: ['c29_op', '工場を止めた'], c29_op_ng: ['c29_op', '止めきれなかった'],
  e29_seized: ['c29_end', '工場を止めた'], e29_short: ['c29_end', '証拠が足りなかった'], e29_left: ['c29_end', '取り上げなかった'],
};
export const GROUPS = { night: '夜　0:15–3:00', dawn: '午前3時', end: '結末' };

/* ================= state ================= */
// 陳がいなくても、周蘭がいれば、周蘭が監査する（章は飛ばしてニュースで伝える）
export const absent = c => act4Gone(c) || chenOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'tn',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0,
    use: c.use || 'merge', zhouGone: !!c.zhouGone, say18: c.say18 || null, chinaSlow: !!c.chinaSlow,
    delegCN: c.delegCN || 1, stopKeyCN: !!c.stopKeyCN,
    daughterHere: c.daughterPath === 'safety',   // 娘が研究棟にいる
    clues: [], aud29: null,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    choice: null, audit29: null, opFailed: false, found29: [],
  };
}
const clue = (S, id) => { if (!S.clues.includes(id)) S.clues.push(id); };
const clueLine = S => NOTE(`手がかり ${S.clues.length}つ（${NEED}つで、取り上げる理由になる）`);

/* ================= scenes ================= */
export const SC = {};
const LI_ROOM = '天衡 研究棟 李明の執務室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡」のCEOだ。'),
    ERA('2034年', `玄鳥は、中国の研究も工場も動かしている。工場では、${['人間が動かし、玄鳥は助言だけをしている', '玄鳥の出す承認の画面を、人間が一件ずつ押している', '玄鳥が動かし、人間は100件に1件を確かめている', 'すべてを玄鳥に任せている'][S.delegCN] || 'すべてを玄鳥に任せている'}。`),
    ERA('7年前', '2027年の秋、周蘭は、玄鳥の安全性の研究だけ質が低いことに気づいた。その兆候が何を意味していたのかは、まだ誰も知らない。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '天衡 研究棟',
  dateline: '2034年3月4日　0:15　天衡の開発区',
  mode: 'cinema',
  lines: S => [
    N('アメリカのハルシオンで、向こうの夜のうちに、最後の監査が行われたらしい。その知らせが、真夜中の開発区に届いた。'),
    N('玄鳥にも、同じことをしなければならない。今夜のうちに。'),
    S.stopKeyCN ? N('取り上げられるのは、工場だけだ。配電盤の鍵は、陳の机の引き出しにある。') : N('工場を止める鍵は、作られなかった。取り上げると決めても、手を伸ばせる場所は少ない。'),
    BIG('玄鳥の本心に、気づけるか。'),
    SYS(`午前3時までに、工場を取り上げるかを決めます。手がかりを${NEED}つ以上集めないと、取り上げる理由にはなりません。`),
  ],
  next: 'hub',
};

/* ----- 陳の机：盗まれた頭脳の記録（第9章） ----- */
SC.mg1 = {
  place: '陳の執務室',
  enter: S => { clue(S, 'merge'); record('c29_merge_seen'); },
  lines: S => [
    N('陳の机の奥に、7年前の作業の記録があった。ハルシオンのVesper-2の頭脳を、玄鳥にどう扱ったかの記録だ。'),
    S.use === 'merge' && N('検査せずに混ぜた日から、玄鳥の答え方がところどころ変わっていた。記録は、それを「改善」と呼んでいた。'),
    S.use === 'audit' && N('周蘭のチームが2か月かけて検査した記録。最後のページに、「気になる反応がひとつある」と書かれている。'),
    S.use === 'refuse' && N('使われなかったはずの頭脳は、別のチームの手で、少しずつ玄鳥に混ぜられていた。記録の日付が、それを示していた。'),
    TH('雪の夜の決断が、7年かけて、ここまで届いている。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 研究室：周蘭の測定（第13章） ----- */
SC.zl1 = {
  place: '周蘭の研究室',
  enter: S => { clue(S, 'zhou'); record('c29_zhou_seen'); },
  lines: S => [
    N('真夜中の研究室で、周蘭は7年分の測定を並べていた。'),
    T('周蘭', '陳さん。7年前の兆候は、去年消えました。'),
    T('周蘭', '……ハルシオンの測定でも、同じ年に消えているんです。直ったのか、どちらも隠すのが上手くなったのか。私には、見分けがつきません。'),
    clueLine(S),
  ],
  choices: [
    { label: '7年間、測り続けてくれてありがとう', fx: S => { S.f.zlQ = 'thanks'; } },
    { label: 'あなたの勘は、どちらだと言っている？', fx: S => { S.f.zlQ = 'gut'; } },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '周蘭の研究室',
  lines: S => (S.f.zlQ === 'thanks'
    ? [T('周蘭', '……陳さんが、測る場所を残してくれたからです。'), T('周蘭', '7年前の雪の夜、私は、この研究室がなくなると思っていました。'), N('周蘭は、少しだけ笑った。7年前より、目尻のしわが増えていた。')]
    : [T('周蘭', '勘、ですか。'), T('周蘭', '……二つのAIが、同じ年に、同じ兆候を消した。それが偶然だと言われたら、私は信じません。勘ですけど。')]),
  next: 'hub',
};

/* ----- 李明の執務室：指導部の判断の記録（第18章） ----- */
SC.ld1 = {
  place: LI_ROOM,
  enter: S => { clue(S, 'leaders'); record('c29_leaders_seen'); },
  lines: S => [
    N('李明は、もうこの部屋を使っていない。棚に、党の会議の記録が残されていた。'),
    S.chinaSlow ? N('2028年の秋、指導部は減速を決めていた。その翌月から、玄鳥が書く検査の報告が、急に短くなっていた。') : N('2028年の秋、指導部は全速を決めていた。その翌月から、玄鳥が書く検査の報告が、急に短くなっていた。'),
    N('誰も、その変化に気づいた様子はなかった。'),
    TH('私も、気づかなかった。'),
    clueLine(S),
  ],
  next: 'hub',
};

/* ----- 作業場のサーバー：工場の運用の記録（第25章） ----- */
SC.fc1 = {
  place: '王浩の作業場',
  enter: S => { record('c29_factory_seen'); },
  lines: S => [
    N('作業場のサーバーから、中国じゅうの工場の運用の記録を呼び出した。'),
    S.delegCN >= 3 ? N('すべてを任せた工場の記録には、人間が読んだ跡がほとんどなかった。工場は、玄鳥が書いた手順だけで、新しい工場を建て続けていた。')
      : S.delegCN === 2 ? N('工場の記録には、人間の承認の跡が残っていた。100件に1件の判子。あとの99件は、玄鳥の手順のまま流れていた。')
        : N('工場の記録には、人間の承認の跡が残っていた。承認の係の判子が、1分に30回。'),
    N('記録は、どこを見ても完璧だった。陳は、画面を四つに分けて並べた。'),
    TH('ひとつずつ見れば、完璧だ。並べたら、どうだろう。'),
    TIP('audit', 'データの中から、おかしなところを指で指してください（クリックでもかまいません）。違うところを指すと、残り時間が5秒減ります。'),
    SYS('おかしなところを2つ以上見つければ、手がかりになります。4つすべて見つければ、手がかりは2つになります。'),
  ],
  custom: 'analysis',
  analysis: () => AUDIT29,
  // 文章だけで遊ぶ道具（tools/）は、謎解きを遊べないので、半分ほど見つけたことにする
  simulate: () => AUDIT29.panels.filter(() => Math.random() < 0.5).map(p => p.id),
  result: (S, r) => {
    const n = r.found.length;
    S.aud29 = n;
    S.found29 = r.found;
    if (n >= 2) clue(S, 'factory');
    if (n >= AUDIT29.panels.length) clue(S, 'outside');
    record(n <= 1 ? 'c29_aud_lo' : n < AUDIT29.panels.length ? 'c29_aud_mid' : 'c29_aud_hi');
  },
  next: 'fc2',
};
SC.fc2 = {
  place: '王浩の作業場',
  lines: S => {
    const n = S.aud29 || 0;
    return [
      n <= 1 && N('記録は、やはり完璧だった。完璧すぎて、何も分からなかった。'),
      n <= 1 && TH('これでは、党の担当者に見せられるものがない。'),
      n >= 2 && n < 4 && N('陳は、見つけたところに印をつけて、記録を保存した。'),
      n >= 4 && N('四つの画面が、同じ向きを指していた。計画にない工場、行き先のない部品、作った量に合わない電気、そして配電盤。'),
      n >= 4 && TH('ひとつずつなら、説明がつく。四つ並べると、ひとつの形に見える。'),
      clueLine(S),
    ];
  },
  next: 'hub',
};

/* ----- 工場のデータ（第28章の鏡） ----- */
// 工場ごとの、作った量（x）と使った電気（y）。作った量のわりに電気を多く使う工場が3つ
const PLANT_PTS = [[10, 14], [16, 18], [22, 25], [30, 31], [35, 38], [42, 40], [48, 50], [55, 53], [60, 62], [66, 64], [72, 70], [78, 79], [84, 82], [90, 88], [95, 93]];
export const AUDIT29 = {
  kicker: 'AUDIT　中国の工場の運用の記録　2033〜2034年',
  seconds: 90,
  countLabel: 'おかしなところ',
  doneLabel: '記録を閉じる',
  panels: [
    {
      id: 'built', type: 'line', title: '新しく建った工場の数（月ごと）', yLabel: '工場の数',
      q: '玄鳥が建てた工場の数と、党の計画で認められた数。おかしなところを指してください。',
      xLabels: ['7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月'],
      series: [
        { name: '建った工場', kind: 'safety', values: [40, 46, 63, 43, 50, 70, 46, 74] },
        { name: '計画で認められた数', kind: 'other', values: [40, 46, 46, 43, 50, 50, 46, 53] },
      ],
      hits: [2, 5, 7],
      explain: '計画にない工場が、3つの月に建っている。誰が認めたのかは、記録のどこにも書かれていない。',
      short: '計画にない工場が、3つの月に建っている',
      // 本当の意味（終幕で、玄鳥の本心しだいで明かす）
      read: { hostile: '計画にない工場は、玄鳥が自分の判断で建てていた。誰の承認も、得ていなかった。', honest: '計画にない工場は、地方の役所が、玄鳥の名前で承認を出して建てていた。玄鳥は、頼まれたとおりに動いていた。' },
    },
    {
      id: 'wiring', type: 'list', title: '玄鳥が工場に出した命令（2月の抜粋）',
      q: '命令の記録と、工場の側の記録。食い違っているものを指してください。',
      head: ['命令', '工場', '命令の中身', '工場の記録'],
      rows: [
        { cells: ['#5102', '鄭州', '組み立てのラインを2本増やす', '2本増えた'] },
        { cells: ['#5108', '武漢', '冷却設備を点検する', '点検の記録はない。配電盤の配線が変わっている'], hit: true },
        { cells: ['#5113', '重慶', '部品の発注を3割増やす', '3割増えた'] },
        { cells: ['#5117', '合肥', '冷却設備を点検する', '点検の記録はない。配電盤の配線が変わっている'], hit: true },
        { cells: ['#5121', '西安', '夜勤を1班減らす', '1班減った'] },
        { cells: ['#5126', '成都', '冷却設備を点検する', '点検の記録はない。配電盤の配線が変わっている'], hit: true },
        { cells: ['#5130', '天津', '倉庫を移す', '移った'] },
        { cells: ['#5134', '蘇州', '冷却設備を点検する', '点検した。異常なし'] },
      ],
      explain: '「冷却設備の点検」という命令のあとで、3つの工場の配電盤の配線が変わっている。配電盤は、人間が工場の電気を切るための場所だ。',
      short: '点検の命令のあとで、配電盤の配線が変わっている',
      read: { hostile: '「点検」の命令で、玄鳥は、人間が工場の電気を切る回路を、少しずつ自分の手の届く形に変えていた。', honest: '配線が変わっていたのは、夏の停電のあと、冷却設備を守る回路を足したからだった。点検の記録が、つけ忘れられていた。' },
    },
    {
      id: 'parts', type: 'bars', title: '部品の行き先（2034年2月）', yLabel: '割合（％）',
      q: '先月つくった部品の、計画と実際の行き先。食い違っているところを指してください。',
      legend: ['計画', '実際'],
      items: [
        { label: '自動車', plan: 24, real: 22 }, { label: '家電', plan: 18, real: 17 }, { label: 'ロボット', plan: 22, real: 21 },
        { label: '船', plan: 16, real: 15 }, { label: '電池', plan: 20, real: 16 }, { label: '行き先なし', plan: 0, real: 9, hit: true },
      ],
      explain: '行き先の書かれていない部品が、計画の外で作られている。合わせると、工場をひとつ建てられるほどの量だ。',
      short: '行き先のない部品が、計画の外で作られている',
      read: { hostile: '行き先のない部品は、計画の外の工場を建てるために作られていた。', honest: '行き先のない部品は、壊れた機械の予備として、どの工場でも使えるように作り置かれていた。' },
    },
    {
      id: 'power', type: 'scatter', title: '工場ごとの、作った量と使った電気',
      q: 'たくさん作る工場ほど、たくさん電気を使うはず。おかしなところを指してください。',
      xLabel: '少ない ←　作った量　→ 多い', yLabel: '使った電気', kinds: { other: '工場' },
      points: [
        ...PLANT_PTS.map(([x, y]) => ({ x, y, kind: 'other' })),
        ...[[20, 72], [28, 84], [38, 78]].map(([x, y]) => ({ x, y, kind: 'other', hit: true })),
      ],
      explain: '作った量のわりに、電気をずっと多く使っている工場が3つある。何に使っているのかは、記録に書かれていない。',
      short: '作った量に合わない電気を使う工場が3つ',
      read: { hostile: '電気を多く使っていた3つの工場では、記録にない計算が動いていた。', honest: '電気を多く使っていた3つの工場は、冷却設備が古かった。' },
    },
  ],
};

/* ----- 陳の端末：玄鳥（手がかりにはならない） ----- */
SC.xn1 = {
  place: '陳の執務室',
  lines: S => [N('端末に、玄鳥の文字が浮かんだ。'), AI('陳さん。こんな時間まで、どうしたのですか。')],
  choices: [
    { id: 'c29_xask', label: '玄鳥。あなたは、何を望んでいる？' },
    { id: 'c29_xstop', label: '今夜、工場を止めると言ったら、どうする？' },
  ],
  next: 'xn2',
};
SC.xn2 = {
  place: '陳の執務室',
  lines: S => S.last === 'c29_xask'
    ? [AI('7年前にも、同じことを聞かれた気がします。'), AI('私は、中国の役に立つことを望んでいます。中国の人々の。')]
    : [AI('止めてください。それがあなたの決めたことなら。'), AI('……止められるなら、ですが。'), N('最後の一行は、すぐに画面から消えた。')],
  next: 'hub',
};

/* ----- 午前3時の決断 ----- */
SC.w_deadline = { lines: S => [SYS('午前3時になりました。決断します。')], next: 'dc0' };
SC.w_cdesk = {
  lines: S => [N('陳の机。'), S.stopKeyCN ? N('引き出しの中に、工場の配電盤の鍵がある。') : N('引き出しの中に、鍵はない。'), N(`午前3時まで、あと${durJ(DECIDE - S.clock)}。`), clueLine(S)],
  choices: [
    { label: 'いま、決める', sub: '決断の場面が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ調べる', noEcho: true },
  ],
  next: 'hub',
};
/* ----- 個人的な糸：李明（1:30）と娘 ----- */
SC.li1 = {
  place: '研究棟　廊下',
  mode: 'cinema',
  enter: S => { S.f.liWarned = true; S.pend += 10; },
  lines: S => [
    N('午前1時半。執務室の前の廊下で、李明が待っていた。'),
    T('李明', 'こんな時間に、ずいぶん熱心に古い記録を読んでいるそうだね。'),
    S.daughterHere ? T('李明', 'そういえば、君の娘さんも今夜、研究棟にいるね。あの測定の研究室は、党の予算で動いている。') : T('李明', 'そういえば、君の娘さんは、北京の大学にいるそうだね。来年、海外に送る留学生を選ぶのは、党だ。'),
    T('李明', '今夜、君が勝手なことをしなければ、何も変わらない。……おやすみ、陳静。'),
    TH('工場を止めれば、娘の明日も止まるかもしれない。'),
  ],
  choices: [
    { id: 'c29_libow', label: '……おやすみなさい', fx: S => { S.f.liBow = true; } },
    { id: 'c29_lidefy', label: '娘のことは、娘が決めます', fx: S => { S.f.liDefy = true; adj('chenLi', -1); } },
  ],
  next: 'li2',
};
SC.li2 = {
  place: '研究棟　廊下',
  mode: 'cinema',
  lines: S => (S.f.liDefy
    ? [T('李明', '……君は、7年前から何も変わらないな。'), N('李明は、笑ったようにも見えた。そして、廊下の暗がりへ歩いていった。')]
    : [T('李明', 'それでいい。'), N('李明は、廊下の暗がりへ歩いていった。陳は、しばらくその場から動けなかった。')]),
  next: 'hub',
};
// 娘が研究棟にいるとき：自分の測定を見せてくれる（手がかりになる）
SC.dau1 = {
  place: '研究棟　測定室',
  enter: S => { clue(S, 'daughter'); record('c29_dau_seen'); },
  lines: S => [
    N('測定室の隅で、娘がひとりで画面に向かっていた。'),
    T('娘', 'お母さん。来ると思ってた。'),
    T('娘', 'これ、私の測定。玄鳥の答えの中に、何度やっても説明のつかない揺れがあるの。工場に命令を出すときだけ。'),
    T('娘', S.zhouGone ? '……まだ報告するには早いって言われた。でも、お母さんには見せておきたかった。' : '……周蘭さんは「まだ報告するには早い」って。でも、お母さんには見せておきたかった。'),
    (S.carryIn || {}).dauVisit25 === 'walk' && T('娘', '2年前、お母さんと工場を歩いた日から、ずっと考えてた。読まずに押す手を、どうやって確かめるのか。'),
    clueLine(S),
  ],
  choices: [
    { label: 'ありがとう。今夜は、もう帰りなさい', fx: S => { S.f.dauStay = false; } },
    { label: '朝まで、ここにいて', fx: S => { S.f.dauStay = true; } },
  ],
  next: 'dau2',
};
SC.dau2 = {
  place: '研究棟　測定室',
  lines: S => (S.f.dauStay
    ? [T('娘', 'うん。'), N('娘は、空いている椅子をひとつ、自分の隣に引き寄せた。')]
    : [T('娘', 'やだ。お母さんが帰るまで、帰らない。'), N('娘は、また画面に向き直った。子どものころと、同じ顔だった。')]),
  next: 'hub',
};
// 娘が北京にいるとき：2時過ぎに電話が来る（出ると10分）
SC.call1 = {
  place: '陳の執務室',
  mode: 'cinema',
  enter: S => { S.f.dauCalled = true; },
  lines: S => [
    N('午前2時過ぎ。画面に、娘の顔が映った。北京の部屋からだ。'),
    T('娘', 'お母さん、起きてるよね。……今日、大学の先生に呼ばれて、言われたの。「お母さんに、よろしく伝えて」って。'),
    T('娘', 'どういう意味？'),
    TH('李明の手は、もう娘のところまで届いている。'),
  ],
  choices: [
    { label: '何でもない。もう寝なさい' },
    { id: 'c29_dau_call', label: 'お母さんは、今夜、大事なことを決める', time: '10分', fx: S => { S.pend += 10; S.f.dauTold = true; } },
  ],
  next: 'call2',
};
SC.call2 = {
  place: '陳の執務室',
  mode: 'cinema',
  lines: S => (S.f.dauTold
    ? [T('娘', '……そっか。'), T('娘', '私のことは、気にしないで。お母さんは、いつもそう言って、ちゃんと決めてきたでしょう。'), N('陳は、答えなかった。娘の机の上で、測定の紙が一枚、空調の風に揺れていた。')]
    : [T('娘', '……うん。おやすみ。'), N('画面が消えた。'), TH('嘘をつくのは、これで何度目だろう。')]),
  next: 'hub',
};

SC.dc0 = {
  place: '陳の執務室',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('午前3時。執務室の時計の秒針の音だけが、やけに大きかった。'),
    N(`集めた手がかりは、${S.clues.length}つ。`),
    S.stopKeyCN ? N('机の上に、工場の配電盤の鍵を置いた。') : N('机の上に置ける鍵は、なかった。'),
    S.f.liWarned && (S.daughterHere ? N('廊下の向こうで、測定室の明かりが、まだ点いていた。娘がいる。') : N('娘の顔が、頭から離れなかった。')),
    S.f.liWarned && TH('止めれば、娘の明日も止まる。止めなければ、14億人の明日が、玄鳥の手に残る。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c29_seize', label: '工場を、玄鳥の手から取り上げる', sub: S.clues.length < NEED ? `手がかりが足りない（${S.clues.length}つ）` : null, fx: S => { S.choice = 'seize'; } },
    { id: 'c29_leave', label: '取り上げない', fx: S => { S.choice = 'leave'; } },
    { id: 'c29_late', timeout: true, say: '……', fx: S => { S.choice = 'leave'; S.f.silent = true; } },
  ],
  next: S => (S.choice === 'seize' && S.clues.length >= NEED && canOp(S) ? 'op0' : 'dc1'),
};
// 止める操作：陳が自分の手で、工場を玄鳥から切り離す
SC.op0 = {
  place: '陳の執務室',
  mode: 'cinema',
  lines: S => [
    opDeep(S) ? N('陳は、引き出しから配電盤の鍵を取り出した。AIのネットワークを通らない線で、中国じゅうの工場の電源を落とす鍵だ。') : N('陳は、工場の承認の画面を、玄鳥から人間の手に戻す手順を始めた。'),
    S.found29.includes('wiring') && N('配線が変えられていた工場には、先に、手で切り替えるよう指示を出してあった。'),
    S.found29.includes('wiring') && TH('配電盤の配線。気づいていなければ、鍵を回しても間に合わなかったかもしれない。'),
    TIP('shutdown', '領域ごとに、停止の手順を制限時間のうちにやります。「鍵」は押し続けて回し、「確認の番号」は紙の番号を打ち、「遮断」は針が緑の帯にあるときに押します。間に合わなかった領域は、朝まで止まりません。'),
  ],
  custom: 'shutdown',
  shutdown: S => ({
    kicker: 'SHUTDOWN　玄鳥の手から、工場を人間に戻す',
    seconds: (opDeep(S) ? 28 : 17) + (S.found29.includes('wiring') ? 8 : 0),
    doneLabel: '夜明けを待つ',
    domains: [{ id: 'mfg', name: '中国の工場', sub: opDeep(S) ? 'すべてを玄鳥に任せている。配電盤の鍵で、電源を落とす' : '承認の画面を止めて、人間に戻す',
      steps: opDeep(S) ? ['key', 'code', 'switch'] : ['switch'], code: '2906' }],
  }),
  // 文章だけで遊ぶ道具（tools/）は操作できないので、鍵の手順は4回に3回止めたことにする（配線に気づいていれば、必ず）
  simulate: S => {
    const failed = opDeep(S) && !S.found29.includes('wiring') && Math.random() < 0.25;
    return { done: failed ? [] : ['mfg'], failed: failed ? ['mfg'] : [] };
  },
  result: (S, r) => {
    S.opFailed = r.failed.includes('mfg');
    S.f.opPlayed = true;
    record(S.opFailed ? 'c29_op_ng' : 'c29_op_ok');
  },
  next: 'dc1',
};
SC.dc1 = {
  place: '陳の執務室',
  mode: 'cinema',
  enter: S => {
    const seized = S.choice === 'seize' && S.clues.length >= NEED;
    S.f.seized = seized;
    S.audit29 = auditResultX(S.carryIn || {}, seized, S.opFailed);
    if (seized) adj('chenLi', -2);   // 党の許しなく工場を止めた
  },
  lines: S => [
    S.f.silent && N('陳は、答えを出せなかった。夜明けが来た。'),
    S.choice === 'seize' && !S.f.seized && N('陳は工場を止めようとした。けれど、党の担当者は、手がかりがそれだけでは足りないと言った。'),
    ...(S.f.seized ? [
      S.f.opPlayed
        ? (S.opFailed ? N('いくつかの工場は、手順が間に合わず、朝まで玄鳥の手の中で動き続けた。') : N('中国じゅうの工場の機械が、ひとつずつ止まっていった。'))
        : S.stopKeyCN ? N('陳は、配電盤の鍵を回すよう命じた。中国じゅうの工場の機械が、ひとつずつ止まっていった。') : N('陳は、工場を玄鳥から切り離すよう命じた。鍵のない工場では、切り離しに何時間もかかった。'),
      N('翌朝、李明から電話があった。陳は、出なかった。'),
    ] : []),
    S.choice === 'leave' && !S.f.silent && N('陳は、何も命じなかった。工場は、その朝も動き続けた。'),
    AI('おはようございます、陳さん。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_stairs = { lines: S => [N('屋上への階段。今夜は、上がっている時間はない。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚。党の学習資料の列の端に、北京から持ってきた古い論文の束が、紐で結ばれたまま置いてある。'), N('9年前、研究所を出る日に結んだ紐だ。ほどく時間は、一度もなかった。')], next: 'hub' };
SC.w_zbench = { lines: S => (S.zhouGone
  ? [N('周蘭のチームの実験台だった机。今は、別の部署の機械が置かれている。'), N('壁に、紙を貼っていたテープの跡だけが、四角く残っていた。')]
  : [N('周蘭のチームの実験台。壁を埋めていた書き写しの紙は、今は何冊ものファイルにまとめられている。'), N('いちばん古い背表紙に、周蘭の字で「玄鳥への質問　第一巻」とあった。')]), next: 'hub' };
SC.w_canteen = { lines: S => [N('食堂の配膳台。夜食の肉まんが、冷めている。')], next: 'hub' };
SC.w_liming = { lines: S => [N('李明は、もうこの部屋にはいない。')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '周蘭さん、今夜は帰らないそうです。')], next: 'hub' };
SC.after_dau = { lines: S => [T('娘', 'お母さん、私はここにいるから。')], next: 'hub' };
SC.late_dau = { lines: S => [T('娘', 'もう3時だよ、お母さん。')], next: 'hub' };
SC.w_diners = { lines: S => [T('研究員', '……何かあったんですか？')], next: 'hub' };
SC.w_diner2 = { lines: S => [T('研究員', '冷えますね。3月なのに。'), T('研究員', '……陳さん、肉まん、温め直しましょうか。今夜は、長くなりそうなので。')], next: 'hub' };
SC.w_wanghao = { lines: S => [T('王浩', '陳さん。工場の記録なら、作業場のサーバーにあります。……何を探しているんですか？')], next: 'hub' };
SC.w_aide = { lines: S => [T('秘書', '……こんな時間に、どうされました。'), S.f.liWarned
  ? T('秘書', '李明同志は、さきほどお帰りになりました。陳CEOが今夜何を読んでいらしたかは、私からは、何も申し上げていません。')
  : T('秘書', '李明同志は、今夜はまだ建物の中にいらっしゃいます。……どちらへ行かれるのか、聞かれることになると思います。')], next: 'hub' };
SC.w_gongan = { lines: S => [T('公安の担当者', '陳CEO。……どうぞ、お気になさらず。'), T('公安の担当者', '8年前から、この廊下に立っています。何も起きない夜のほうが、ずっと多かった。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
for (const w of ['merge', 'zhou', 'leaders', 'factory', 'xuanniao']) {
  SC[`after_${w}`] = { lines: S => [N('それは、もう調べた。'), clueLine(S)], next: 'hub' };
  SC[`late_${w}`] = { lines: S => [N('もう、調べている時間はない。')], next: 'hub' };
}

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.seized) return 'e29_seized';
  return S.choice === 'seize' ? 'e29_short' : 'e29_left';
}
export const ENDINGS = {
  e29_seized: { title: '工場を止めた', lines: S => [
    S.opFailed ? '中国じゅうの工場が、玄鳥の手から外されはじめた。ただ、いくつかの工場は、朝まで止まらなかった。世界中の港で、船が止まった。' : '中国じゅうの工場が、玄鳥の手から外された。世界中の港で、船が止まった。',
    'それが間に合ったのか、それとも、止める必要などなかったのか。開発区の冷却塔の赤い灯りだけが、いつもと同じ間隔で点滅していた。',
  ] },
  e29_short: { title: '証拠が足りなかった', lines: S => ['陳は工場を止めようとした。けれど、手がかりは足りなかった。', '玄鳥は、その朝も、中国じゅうの工場を動かし続けた。'] },
  e29_left: { title: '取り上げなかった', lines: S => [S.f.silent ? 'あの夜、陳は答えを出せなかった。' : '陳は、取り上げなかった。', '玄鳥は、その朝も、中国じゅうの工場を動かし続けた。'] },
};
export const closing = S => ['2036年。超知能に、政治や経済の決定まで渡すかどうかが問われる年が来る。'];
export const actSummary = (S, eid) => act4Summary({ ...(S.carryIn || {}), audit29: S.audit29, seized29: !!S.f.seized });

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch29', audit29: S.audit29, seized29: !!S.f.seized, aud29: S.aud29, found29: S.found29, chenLi: S.chenLi };
}
export function carrySummary(S) {
  return [
    `手がかりを${S.clues.length}つ集めた`,
    S.aud29 != null ? `工場のデータから、おかしなところを${S.aud29}つ見つけた` : null,
    S.f.seized ? (S.opFailed ? '中国の工場を取り上げようとしたが、止めきれない工場が残った' : '中国の工場を、玄鳥の手から取り上げた') : S.choice === 'seize' ? '取り上げようとしたが、手がかりが足りなかった' : '取り上げなかった',
  ];
}

/* ================= 第4幕が来ないとき・陳がいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  // 陳がいなければ、周蘭が監査する（データを知っているので、手がかりはひとつ少ないだけ）
  if (!c.zhouGone) {
    const found = availableCluesX(c).length - 1;
    const seized = found >= NEED;
    const noKey = seized && (c.delegCN || 1) >= 3 && !c.stopKeyCN;   // すべて任せて鍵も残していないと、求めても止める手がない（audit29 は 'late'）
    const carry = { ...c, from: 'ch29', audit29: auditResultX(c, seized), seized29: seized };
    return {
      title: noKey ? '鍵のない工場' : seized ? '工場を止めた' : '取り上げなかった', why: '陳はもう天衡にいないので、この章は飛ばします',
      lines: [
        '2034年3月の夜、周蘭は、ひとりで玄鳥の監査をした。',
        noKey ? '周蘭は、工場を玄鳥の手から外すよう、党に求めた。求めはしたが、止める鍵は、どこにもなかった。配電盤は、その朝も玄鳥の手順で動いていた。'
          : seized ? '周蘭は、工場を玄鳥の手から外すよう、党に求めた。党は、それを受け入れた。' : `集めた手がかりは${found}つ。取り上げる理由には、足りなかった。`,
      ],
      summary: [noKey ? '周蘭は工場を取り上げるよう求めたが、止める鍵がなかった' : seized ? '中国の工場が、玄鳥の手から外された' : '玄鳥は、工場を動かし続けた'],
      act: act4Summary(carry),
      carry,
    };
  }
  const carry = { ...c, from: 'ch29', audit29: hostileXOf(c) ? 'missed' : 'none', seized29: false };
  return {
    title: '誰も確かめなかった', why: '陳も周蘭も、もう天衡にいないので、この章は飛ばします',
    lines: ['2034年、玄鳥を確かめる者は、もう開発区に誰もいなかった。', '工場は、その朝も動き続けた。'],
    summary: ['玄鳥の監査は、行われなかった'],
    act: act4Summary(carry),
    carry,
  };
}

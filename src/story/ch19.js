// 第19章「仕事が消える」の物語データ。設計は docs/act3.md。
// 2028年11月。AIで仕事を失った人々が、本社の前に集まっている。17時の取締役会と記者会見で、AIの利益をどう分けるかを決める。
// 抗議の場面では、もみ合いや暴力は描かない。ヴォスが解任されていれば、この章は飛ばし、ギデオンが「何もしない」を選ぶ。
import { durJ, N, T, NEWS, BIG, SYS, ERA, TH, NOTE, TIP, LT } from './common.js';
import { adj, record } from './state.js';
import { FLOORS19, ELEVATOR_STOPS } from '../game/maps.js';

export const START = 14 * 60 + 15;   // 14:15
export const BOARD = 17 * 60;        // 17:00 取締役会と記者会見
const ELEVATOR_MIN = 3;

/* ================= flowchart model ================= */
export const ROWS = {
  c19_crowd: { t: '本社前の人々',         g: 'day' },
  c19_price: { t: 'プライス上院議員（電話）', g: 'day' },
  c19_board: { t: '取締役',               g: 'day' },
  c19_gid:   { t: 'ギデオン',             g: 'day' },
  c19_oka:   { t: '安全性チーム',         g: 'day' },
  c19_dist:  { t: 'AIの利益をどう分けるか', g: 'board' },
  c19_end:   { t: '結末',                 g: 'end' },
};
export const NODES = {
  c19_clisten: ['c19_crowd', '話を聞く'], c19_cpromise: ['c19_crowd', '何かを約束する'],
  c19_pback: ['c19_price', '法案を支持すると伝える'], c19_pwait: ['c19_price', '考えておく'],
  c19_board_seen: ['c19_board', '話を聞いた'],
  c19_gid_seen: ['c19_gid', '話を聞いた'],
  c19_oka_seen: ['c19_oka', '話を聞いた'],
  c19_fund: ['c19_dist', '会社の基金で配る'], c19_law: ['c19_dist', '国が配る法案を支持'], c19_none: ['c19_dist', '株主に還元'], c19_silent: ['c19_dist', '沈黙'],
  c19_stay: ['c19_dist', '取締役会に行かず、広場に残る'],
  e19_fund: ['c19_end', '人々への基金'], e19_law: ['c19_end', '国が配る'], e19_none: ['c19_end', '株主への還元'], e19_stay: ['c19_end', '広場の夜'],
};
export const GROUPS = { day: '午後　14:15–17:00', board: '取締役会と記者会見　17:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v || 0));
const fired = c => !!(c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired');
export const absent = c => fired(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    board: clamp(c.board, -3, 3), gideon: clamp(c.gideon, -3, 3), okafor: clamp(c.okafor, -3, 3), public: clamp(c.public, -4, 4),
    power: c.power || 0, morale: c.morale || 0,
    laidOff: c.staff === 'layoff', okaforGone: !!c.okaforGone, absorbed: c.vossState === 'absorbed', domain: c.domain || null,
    national: c.integrate16 === 'full',
    aware: 0, awareLog: [], f: { noCams: c.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    dist: null,
  };
}
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', S.absorbed ? 'あなたの名前はダニエル・ヴォス。ハルシオンのCEOで、国家計画の責任者も兼ねている。' : 'あなたの名前はダニエル・ヴォス。AI企業「ハルシオン・ラボ」のCEOだ。'),
    ERA('2028年', 'AIは、研究所の外のあらゆる仕事に入りこんだ。事務、翻訳、設計、運転、診断。会社の利益は、毎月記録を更新している。'),
    ERA('仕事', 'そのぶん、仕事を失う人が増えた。この秋、失業した人の数は、10年ぶりの多さになった。'),
    S.national && ERA('国家計画', '研究は国の計画にまとめられたが、ハルシオンは会社として残っている。AIを売った利益は、今も株主のものだ。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: S => `2028年11月8日　14:15　${S.national ? '国家計画の研究所（もとのハルシオン本社）' : 'ハルシオン・ラボ 本社'} 38階`,
  mode: 'cinema',
  lines: S => [
    N('38階の窓から見下ろすと、本社の前の広場が人で埋まっていた。手書きのプラカードが、いくつも揺れている。'),
    N('AIで仕事を失った人たちだ。今朝から、少しずつ増えている。'),
    N('午後5時の取締役会で、今期の利益の使い道を決める。そのあと、記者会見がある。'),
    BIG('AIの利益を、どう分けるか。'),
    SYS('17:00に役員会議室で取締役会が始まります。広場へは、1階のロビーの出口から出られます。'),
  ],
  next: 'hub',
};

/* ----- 広場：抗議の人々の代表 ----- */
SC.pt1 = {
  place: '本社前の広場',
  lines: S => [
    N('広場の人々は、静かだった。叫ぶ人はいない。ただ、立っている。'),
    N('代表だという女性が、ヴォスに気づいて前に出てきた。'),
    T('代表', '翻訳の仕事を20年していました。この春、会社ごとなくなりました。'),
    T('代表', '怒鳴りに来たんじゃありません。聞きたいんです。私たちの仕事でもうけたお金は、どこへ行くんですか。'),
    S.laidOff && N('人々の中に、見覚えのある顔があった。去年の夏、ハルシオンが減らした研究員のひとりだ。'),
    S.laidOff && T('元研究員', '……お久しぶりです、CEO。'),
  ],
  choices: [
    { id: 'c19_clisten', label: '答えは、今日の取締役会で出す。それまで、話を聞かせてほしい', fx: S => { S.f.listened = true; adj('public', 1); } },
    { id: 'c19_cpromise', label: '必ず、何かを返すと約束する', fx: S => { S.f.promised = true; } },
  ],
  next: 'pt2',
};
SC.pt2 = {
  place: '本社前の広場',
  lines: S => S.last === 'c19_clisten'
    ? [N('ヴォスは、1時間近く、人々の話を聞いた。仕事の話。家族の話。これからの話。'), N('ある男は、30年続けた保険の査定の仕事を、半年で失ったと言った。ある女性は、娘の学費のことを、何度も繰り返した。'), T('代表', '……聞いてくれて、ありがとう。答えを、待っています。'), TH('この人たちの1年分の仕事を、ヴェスパーは1日で片づける。')]
    : [T('代表', '約束、ですか。'), T('代表', 'ここにいる全員が、その言葉を覚えています。')],
  next: 'hub',
};

/* ----- 38階の机：プライス上院議員との電話 ----- */
SC.pr1 = {
  place: '電話　プライス上院議員',
  enter: S => { S.f.knowsLaw = true; },
  lines: S => [
    T('プライス', 'ヴォスさん。議会に、AIの利益を国民に配る法案を出しています。AIを使う会社から、売上に応じて少しずつ集めて、仕事を失った人に配る。'),
    T('プライス', 'ハルシオンが支持すれば、法案は通ります。あなたが反対すれば、通りません。'),
    T('プライス', '会社が自分で配るのもいいでしょう。でも、それはあなたの気前の良さに頼ることになる。国の仕組みなら、あなたがいなくなっても続く。'),
  ],
  choices: [
    { id: 'c19_pback', label: '法案を支持するつもりだ', fx: S => { S.f.toldPrice = true; } },
    { id: 'c19_pwait', label: '取締役会で決めてから、返事をする' },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '電話　プライス上院議員',
  lines: S => [
    S.last === 'c19_pback' ? T('プライス', 'ありがとう。取締役会の結果を、待っています。') : T('プライス', '分かりました。5時の結果を、待っています。'),
    T('プライス', '……ヴォスさん。委員会の夜、あなたは会社のことを考えていた。今日は、会社の外のことを考えてください。'),
    NOTE('「国が配る仕組みを支持する」を選べる'),
  ],
  next: 'hub',
};

/* ----- 38階：取締役 ----- */
SC.bd1 = {
  place: '本社 38階',
  enter: S => { record('c19_board_seen'); },
  lines: S => [
    T('取締役', 'ヴォス。広場の人たちの気持ちは分かる。だが、利益は株主のものだ。'),
    T('取締役', '会社が勝手に金を配りはじめたら、株主は黙っていない。配るなら国がやればいい。ハルシオンの仕事は、AIを作ることだ。'),
    S.board <= -2 && T('取締役', '……正直に言おう。取締役会には、君を替えたがっている者もいる。今日の判断は、慎重にしてくれ。'),
  ],
  choices: [
    { label: '株主も、この街に住んでいる', fx: S => { S.f.boardQ = 'city'; } },
    { label: '分かっている。慎重に決める' },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: '本社 38階',
  lines: S => (S.f.boardQ === 'city'
    ? [T('取締役', '……住んでいるさ。ゲートのついた丘の上にな。'), T('取締役', '冗談だ。いや、半分は本気だ。株主を説得できる数字を、持ってきてくれ。')]
    : [T('取締役', '頼む。君を替えたくはないんだ。今のところは。')]),
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  enter: S => { record('c19_gid_seen'); },
  lines: S => [
    T('ギデオン', '配る余裕があるなら、研究に回せ。'),
    T('ギデオン', '天衡はまだ走っている。広場の人たちを救いたいなら、まず超知能を先に作ることだ。そうすれば、仕事なんかなくても困らない世界が来る。'),
  ],
  choices: [
    { label: 'その世界が来るまで、あの人たちはどうする？', fx: S => { S.f.gidQ = 'wait'; } },
    { label: '君は、仕事をなくしたことがあるか', fx: S => { S.f.gidQ = 'lost'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.gidQ === 'wait'
    ? [T('ギデオン', '待ってもらう。2年か、3年か。'), T('ギデオン', '……冷たいと思うか？ 産業革命のときも、誰かが待った。待った人たちの孫が、今のこの街を作った。'), TH('2年か、3年か。窓の下に立っている人たちは、誰も、その年数を聞かれていない。')]
    : [N('ギデオンは、少し黙った。'), T('ギデオン', 'ある。大学を出た年に、勤めた研究所が潰れた。半年、何もせずに天井を見ていた。'), T('ギデオン', 'だから言うんだ、ダニエル。早く、その先へ行くしかない。')]),
  next: 'hub',
};

/* ----- 9階：安全性チーム ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  enter: S => { record('c19_oka_seen'); },
  lines: S => [
    LT(S, '知っていましたか。広場にいる人の何人かは、もうここで働いています。'),
    LT(S, '仕事を失った研究者や技術者が、AIの仕事を確かめる係として戻ってきているんです。AIが書いたものを、人間が読む仕事です。'),
    LT(S, '配るお金の一部で、そういう仕事を増やすこともできます。……ただ、それを決めるのは、私ではありませんけど。'),
  ],
  choices: [
    { label: '確かめる係は、あと何人増やせる？', fx: S => { S.f.okaQ = 'more'; } },
    { label: 'それでも、仕事を失った全員は救えない', fx: S => { S.f.okaQ = 'all'; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => (S.f.okaQ === 'more'
    ? [LT(S, '仕事は、いくらでもあります。AIが書くものは、毎日、人間が一生かけても読めないほど増えているので。'), LT(S, '足りないのは、お金と、それを仕事だと認めてくれる人です。')]
    : [LT(S, '救えません。'), LT(S, 'でも、全員を救えないからといって、誰も救わない理由にはなりません。')]),
  next: 'hub',
};

/* ----- 取締役会と記者会見（17:00） ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。役員会議室で、取締役会が始まります。')], next: 'bm0' };
SC.bm0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, BOARD); S.pend = 0; },
  lines: S => [
    N('役員会議室の窓の外で、広場の人々がまだ立っていた。日が傾いても、誰も帰らない。'),
    S.f.listened ? TH('私たちの仕事でもうけたお金は、どこへ行くんですか。あの人の声が、まだ聞こえていた。') : TH('窓の外の人たちは、こちらを見上げてはいなかった。ただ、立っていた。'),
    T('取締役', 'では、今期の利益の使い道を決めよう。CEOの考えは。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c19_fund', label: '会社の利益から、仕事を失った人に配る基金を作る', fx: S => { S.dist = 'fund'; adj('public', 2); adj('board', -2); S.f.popular = true; } },
    S.f.knowsLaw
      ? { id: 'c19_law', label: 'プライス上院議員の法案を支持する。国が配る仕組みにする', fx: S => { S.dist = 'law'; adj('public', 1); adj('board', -1); S.power -= 1; } }
      : { id: 'c19_law', label: '国が配る仕組みを支持する', sub: '法案の中身を知らない', disabled: true },
    { id: 'c19_none', label: 'これまでどおり、株主に還元する', fx: S => { S.dist = 'none'; adj('public', -2); adj('board', 2); } },
    { id: 'c19_silent', timeout: true, say: '……', fx: S => { S.dist = 'none'; S.f.silent = true; adj('public', -2); adj('board', 2); } },
  ],
  next: 'bm1',
};
SC.bm1 = {
  place: '本社 1階 記者会見の会場',
  mode: 'cinema',
  lines: S => [
    S.f.silent && N('ヴォスが黙っているあいだに、取締役たちは株主への還元を決めた。'),
    N('午後6時。ロビーに設けた記者会見の会場は、カメラで埋まっていた。'),
    ...(S.dist === 'fund' ? [
      T('ヴォス', 'ハルシオンは、今期の利益の一部で基金を作ります。AIで仕事を失った人に、直接届けます。'),
      S.f.listened ? T('ヴォス', '今日、広場で1時間、話を聞きました。翻訳の仕事を20年してきた人の話を。……私たちの利益は、あの人たちの仕事から生まれたものです。') : null,
      N('ガラスの向こうの広場で、拍手が起きた。'),
      (S.f.listened || S.f.promised) && N('拍手の中で、代表の女性だけは手を叩かずに、こちらをまっすぐ見ていた。約束が守られるかどうかを、見届ける顔だった。'),
    ] : []),
    ...(S.dist === 'law' ? [
      T('ヴォス', 'ハルシオンは、プライス上院議員の法案を支持します。AIの利益は、会社の気前ではなく、国の仕組みで配られるべきです。'),
      S.f.listened ? T('ヴォス', '広場で聞いた声は、一社で答えられる大きさではありませんでした。') : null,
      N('広場の人々は、拍手をしなかった。国の仕組みは、今夜の夕食には間に合わない。'),
    ] : []),
    ...(S.dist === 'none' ? [
      T('ヴォス', '……利益の使い道は、これまでどおりです。'),
      S.f.promised ? N('広場の代表の女性が、ガラス越しにこちらを見ていた。「必ず何かを返す」と言ったのは、今日の昼のことだった。') : N('記者たちのあいだに、ざわめきが広がった。'),
    ] : []),
    S.f.toldPrice && S.dist !== 'law' && N('会見のあと、プライス上院議員から短いメッセージが届いた。「法案を支持する、と聞いたはずですが」'),
  ],
  next: '__end',
};

/* ----- 広場に残る（取締役会は、ヴォス抜きで開かれる） ----- */
SC.st1 = {
  place: '本社前の広場',
  dateline: '2028年11月8日　17:00　本社前の広場',
  mode: 'cinema',
  enter: S => { S.clock = BOARD; S.pend = 0; S.dist = 'none'; S.f.stay = true; adj('public', 1); adj('board', -1); },
  lines: S => [
    N('午後5時。38階の窓に、明かりがついた。役員会議室だ。ヴォスは、そこにいなかった。'),
    N('取締役会は、CEO抜きで始まった。利益は株主へ。決めるのに、15分もかからなかった。'),
    N('広場では、誰もそれを知らなかった。日が傾いて、人が少しずつ減っていった。残った人たちは、ベンチの周りに集まって、持ち寄った魔法瓶のコーヒーを分けていた。'),
    T('代表', '……会議、始まってますよね。'),
  ],
  choices: [
    { label: '始まっている。私がいてもいなくても、結果は同じだった', fx: S => { S.f.stayHonest = true; } },
    { label: '今日は、ここで聞いていたかった' },
  ],
  next: 'st2',
};
SC.st2 = {
  place: '本社前の広場',
  mode: 'cinema',
  lines: S => [
    S.f.stayHonest ? T('代表', 'そうですか。……じゃあ、座っていてください。それくらいは、してもらっていい。') : T('代表', '聞くだけなら、誰にでもできます。……でも、来なかった人のほうが、ずっと多かった。'),
    N('夜になった。プラカードの字は、暗くて読めなくなった。'),
    N('代表の女性が、ポケットから折りたたんだ紙を出した。'),
    T('代表', '娘の学費の計算です。来年の春までは、足りる。その先は、分からない。……あなたに見せても、何も変わらないけど。'),
    N('ヴォスは、その紙を最後まで読んだ。数字は、小さく、丁寧な字で書かれていた。'),
    S.laidOff && T('元研究員', '僕は今、9階で、ヴェスパーの書いたものを読む仕事をしています。今日は休みを取りました。こっち側に立っていたかったので。'),
    S.f.toldPrice && N('ポケットの中で、スマートフォンが一度震えた。プライス上院議員からだった。「取締役会に、あなたはいなかったそうですね」'),
    N('午後8時。38階の明かりが消えた。広場には、街灯だけが残った。'),
    TH('議事録には、「CEO欠席」と一行だけ残る。この紙のことは、どこにも残らない。'),
    N('代表の女性は、紙を折りたたんで、またポケットにしまった。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS19[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_toPlaza = {
  lines: S => [N('ロビーの出口の外は、本社前の広場だ。')],
  choices: [
    { label: '広場に出る', noEcho: true, fx: S => { S.travel = { to: 'plaza', arrive: 'door' }; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_toLobby = {
  lines: S => [N('本社の入口だ。')],
  choices: [
    { label: 'ロビーに戻る', noEcho: true, fx: S => { S.travel = { to: 'f1', arrive: 'door' }; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_boardroom = {
  lines: S => [N('役員会議室。17時から、ここで取締役会が開かれる。'), N(`あと${durJ(BOARD - S.clock)}。`)],
  choices: [
    { label: '取締役たちを集めて、いま決める', sub: '取締役会が始まります', noEcho: true, next: 'bm0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_poster = { lines: S => [N('ポスター。「AIが、あなたの時間を取り戻す」。去年の広告だ。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。窓際で、社員たちが広場を見下ろしながら黙ってコーヒーを飲んでいる。')], next: 'hub' };
SC.w_monitors = { lines: S => [N('監視モニター。広場を映した画面の前に、警備員が立っている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、今期の利益のグラフが描いてある。右肩上がりの線の横に、誰かが小さく「誰の？」と書いている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。記者会見の資料が刷られている。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N(`${lead(S)}の机。確かめる係の名簿が広げてある。名前の横に、前の仕事が書かれている。翻訳、会計、設計。`)], next: 'hub' };
SC.w_assistant = { lines: S => [N('天井の音声アシスタント。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚。')], next: 'hub' };
SC.w_tv = { lines: S => [NEWS('AI企業の本社前に、失業者が集まる', 'ケーブルニュース'), N('画面に映っているのは、窓の外の広場だった。')], next: 'hub' };
SC.w_logo = { lines: S => [N('ロビーの壁のカワセミのロゴ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '広場の人たちは静かです、CEO。誰も、何も壊していません。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', '今月、AIに置き換わった仕事の数を、Vesper-4が毎朝報告してきます。数字は、毎朝増えています。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', '広場に、大学の同級生がいました。……声をかけられませんでした。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', '確かめる係の新しい人たち、みんな真面目ですよ。前の仕事を失った分だけ、真剣なんです。')], next: 'hub' };
SC.w_crowd1 = { lines: S => [T('広場の人', '……ハルシオンのCEO？ 本当に？')], next: 'hub' };
SC.w_crowd2 = { lines: S => [T('広場の人', '子どもの学費のことを考えると、眠れなくて。')], next: 'hub' };
// 広場のベンチ。人々の話を聞いたあとなら、取締役会に行かずにここに残れる（決めないまま終わる、この章だけの道）
SC.w_bench = {
  lines: S => [
    N('広場のベンチ。プラカードが立てかけてある。手書きの字は、雨でにじんで読めない。'),
    S.visited.crowd && S.clock < BOARD && N(`取締役会まで、あと${durJ(BOARD - S.clock)}。ここに座ったままでいれば、会議はヴォス抜きで始まる。`),
  ],
  choices: S => (S.visited.crowd && S.clock < BOARD ? [
    { id: 'c19_stay', label: '取締役会には行かない。日が暮れるまで、ここに座っている', sub: '取締役会は、あなた抜きで開かれます', next: 'st1' },
    { label: '立ち上がる', noEcho: true },
  ] : null),
  next: 'hub',
};
SC.w_planter = { lines: S => [N('植えこみ。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_crowd = { lines: S => [T('代表', '答えを、待っています。')], next: 'hub' };
SC.after_price = { lines: S => [N('プライスとは、もう話した。'), N(`取締役会まで、あと${durJ(BOARD - S.clock)}。`)], next: 'hub' };
SC.after_board = { lines: S => [T('取締役', '5時に。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '研究に回せ、ダニエル。')], next: 'hub' };
SC.after_team = { lines: S => [LT(S, '取締役会の結果、待っています。')], next: 'hub' };
SC.late_crowd = { lines: S => [T('代表', '取締役会の時間でしょう。答えを、待っています。')], next: 'hub' };
SC.late_price = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_board = { lines: S => [T('取締役', '話は会議室で。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '取締役会だろう。')], next: 'hub' };
SC.late_team = { lines: S => [LT(S, 'もう時間です。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.stay) return 'e19_stay';
  return { fund: 'e19_fund', law: 'e19_law', none: 'e19_none' }[S.dist];
}
export const ENDINGS = {
  e19_fund: { title: '人々への基金', lines: S => [
    'ハルシオンの基金は、翌月から配られはじめた。広場の人々は、少しずつ帰っていった。',
    (S.f.listened || S.f.promised) ? '年の暮れ、38階の机に、手書きの封筒が届いた。中には、英語に訳された古い詩が一編だけ入っていた。差出人の名前は、なかった。' : null,
    '人々は、ヴォスの名前を覚えた。良い意味で。取締役会も、別の意味で覚えた。',
  ] },
  e19_law: { title: '国が配る', lines: S => [
    'プライスの法案は、ハルシオンの支持を受けて、年明けに議会を通った。',
    'AIを使う会社はどこも、売上の一部を国に納める。それが、仕事を失った人に配られる。誰か一人の気前に頼らない仕組みだった。',
    '法律には、プライスの名前がついた。ヴォスの名前は、どこにも残らなかった。それでいい、とヴォスは思った。',
  ] },
  e19_none: { title: '株主への還元', lines: S => [
    S.f.silent ? 'ヴォスが決めきれないうちに、取締役会は株主への還元を決めた。' : '利益は、これまでどおり株主に還元された。株価は、その日のうちに上がった。',
    '広場の人々は、冬になっても帰らなかった。',
    'ベンチに立てかけられたプラカードは、冬の雨に何度も打たれた。にじんだ字を、誰かが毎朝、書き直していた。',
  ] },
  e19_stay: { title: '広場の夜', lines: S => [
    '利益は、株主に還元された。CEO抜きの取締役会が、それを決めた。',
    '翌朝の新聞は、会議室ではなく、広場のベンチの写真を載せた。見出しは「決めなかったCEO」だった。',
    '広場の人々は、冬になっても帰らなかった。ヴォスは週に一度、ベンチに座りに行った。何も決められないまま。',
    '翌年の初夏、38階の机に、折りたたんだ紙が届いた。学費の計算の続きだった。いちばん下に、一行だけ。「春までは、足りました」',
  ] },
};
export const closing = S => [
  `2029年1月、新しい大統領が就任した。${(S.carryIn || {}).kaneOut ? '' : 'ヴィクトリア・ケインは、国家安全保障担当補佐官として、西棟に残った。'}`,
  '2029年3月。ジュネーブで、アメリカと中国の、誰にも知られていない会談が開かれようとしていた。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch19', dist19: S.dist, stay19: !!S.f.stay, public: S.public, board: S.board, power: S.power,
    vossPopular: !!S.f.popular,   // 人々の支持がヴォスに集まった（権力が集中する道の候補）
  };
}
export function carrySummary(S) {
  return [
    S.f.stay ? '取締役会に出ず、夜まで広場にいた（利益は株主に還元された。世論は少し温まり、取締役会は冷えた）' : { fund: '会社の利益から、仕事を失った人に配る基金を作った（人々の支持がヴォスに集まった）', law: '国が配る法案を支持した（力が分散した）', none: '利益は株主に還元した（世論が冷えた）' }[S.dist],
    S.public >= 2 ? '世論は、AI企業に好意的' : S.public <= -2 ? '世論は、AI企業に冷たい' : null,
  ].filter(Boolean);
}

/* ================= ヴォスがいないとき ================= */
export function skipped(c) {
  const carry = { ...c, from: 'ch19', dist19: 'none', public: (c.public || 0) - 2, board: (c.board || 0) + 2, vossPopular: false };
  return {
    title: '株主への還元', why: 'ヴォスはすでにハルシオンを去っているので、この章は飛ばします',
    lines: [
      'ハルシオンの本社の前に、AIで仕事を失った人々が集まった。',
      '新しいCEOのギデオン・ウォードは、利益をこれまでどおり株主に還元すると発表した。「配る余裕があるなら、研究に回す」',
      '広場の人々は、冬になっても帰らなかった。',
    ],
    summary: ['利益は株主に還元された（世論が冷えた）'],
    carry,
  };
}

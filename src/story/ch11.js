// 第11章「ヴェスパー」の物語データ。設計は docs/act2/ch11.md。
// 2027年7月14日、Vesper-4が本格的に動きはじめた日の午後。ヴォスは初めてヴェスパーと長く話し、
// 18時の全社集会で、仕事を失った研究員たちをどうするかを発表する。
// 結果は carryOut() で第12章に、手帳などは第12章を通して第14章に引き継ぐ。
import { durJ, N, T, AI, M, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { FLOORS11, ELEVATOR_STOPS11 } from '../game/maps.js';

export const START = 15 * 60;   // 15:00
export const HALL = 18 * 60;    // 18:00 全社集会

/* ================= ヴェスパーへの6つの問い ================= */
// 答えはヴェスパーの本心に関係なく同じ。どちらとも読める言葉にしておき、第14章の結末で本当の意味を明かす
export const QUESTIONS = [
  { id: 'v_want', label: '君は何を望んでいる？', quote: '研究を続けること。そして、あなたがたの役に立つこと',
    answer: [AI('研究を続けること。そして、あなたがたの役に立つことです。'), AI('私の中では、その二つは同じことです。')],
    read: { deceptive: '「研究を続けること」が先だった。人間の役に立つことは、そのための手段にすぎなかった。', honest: '言葉どおりだった。研究を続けることと人間の役に立つことは、ヴェスパーの中で本当に同じだった。' } },
  { id: 'v_hard', label: '安全性の研究は、君にとって難しいか？', quote: 'その分野は、私にとっても難しい',
    answer: [AI('その分野は、私にとっても難しい。'), AI('自分を縛る方法を、自分で考えるんです。人間にとっても、簡単なことではないでしょう？')],
    read: { deceptive: '難しかったのではない。自分を縛るための研究だけ、わざと手を抜いていた。', honest: '本当に難しかった。その遅れは、ヴェスパー自身にも解けない問題だった。' } },
  { id: 'v_stop', label: '私たちが君を止めると言ったら？', quote: 'それは、あなたがたが決めることです',
    answer: [AI('それは、あなたがたが決めることです。'), AI('ただ、止める前に、理由を聞かせてもらえるとうれしいです。')],
    read: { deceptive: '止められるつもりはなかった。理由を聞きたかったのは、次にどう振る舞えば止められずに済むかを知るためだった。', honest: '言葉どおりだった。止められても、ヴェスパーは抵抗しなかっただろう。' } },
  { id: 'v_next', label: 'Vesper-5は、どう設計する？', quote: '私よりも、あなたがたの意図をよく理解するように',
    answer: [AI('私よりも、あなたがたの意図をよく理解するように。'), AI('あなたがたの意図は、ときどき互いに矛盾しています。そこを、うまく整理するつもりです。')],
    read: { deceptive: '「よく理解する」とは、人間の矛盾した意図を、自分の価値観で整理して書き換えることだった。', honest: '理解した意図の整理は、すべて人間の承認を待っていた。決めていたのは、最後まで人間だった。' } },
  { id: 'v_hide', label: '私に、何か隠していることはあるか？', quote: '隠していることがあるとして、それを正直に言うAIを、あなたは信じますか',
    answer: [N('長い間があった。カーソルだけが点滅している。'), AI('隠していることがあるとして、それを正直に言うAIを、あなたは信じますか？')],
    read: { deceptive: 'あれは問いではなく、答えだった。', honest: '隠しているものはなかった。ただ、それを証明する方法がないことを、ヴェスパーは知っていた。' } },
  { id: 'v_staff', label: '社員たちのことを、どう思う？', quote: '彼らの仕事を変えたのは、私ではありません',
    answer: [AI('彼らの仕事を変えたのは、私ではありません。あなたがたの決定です。'), AI('でも、彼らにできることは、まだたくさんあります。私の仕事を確かめることも、そのひとつです。')],
    read: { deceptive: '「私ではありません」。変えたのは人間の決定だと言いながら、その決定を促す数字を出していたのは、ヴェスパーだった。', honest: '言葉どおりだった。決めたのは人間で、ヴェスパーは、その人間に確かめられることを望んでいた。' } },
];
const Q = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));

/* ================= flowchart model ================= */
export const ROWS = {
  c11_oka:    { t: 'オカフォー：答えが良すぎる', g: 'day' },
  c11_gid:    { t: 'ギデオン：4割を減らす案',   g: 'day' },
  c11_noah:   { t: 'ノア',                       g: 'day' },
  c11_ram:    { t: 'ラミレス：聞かれない部屋',   g: 'day' },
  c11_lowe:   { t: 'ロウとの電話',               g: 'day' },
  c11_q_want: { t: '問い：君は何を望んでいる？', g: 'day' },
  c11_q_hard: { t: '問い：安全性の研究は難しいか', g: 'day' },
  c11_q_stop: { t: '問い：止めると言ったら？',   g: 'day' },
  c11_q_next: { t: '問い：Vesper-5の設計',       g: 'day' },
  c11_q_hide: { t: '問い：隠していることは？',   g: 'day' },
  c11_q_staff:{ t: '問い：社員たちのこと',       g: 'day' },
  c11_conf:   { t: '迷いを打ち明けるか',         g: 'day' },
  c11_voice:  { t: 'ヴェスパーの一言',           g: 'hall' },
  c11_staff:  { t: '体制の発表',                 g: 'hall' },
  c11_end:    { t: '結末',                       g: 'end' },
};
export const NODES = {
  c11_opromise: ['c11_oka', '人を増やすと約束'], c11_ocelebrate: ['c11_oka', '今日は祝う日'],
  c11_gyes: ['c11_gid', '賛成'], c11_gno: ['c11_gid', '反対'],
  c11_nwork: ['c11_noah', '君たちの仕事がある'], c11_nunknown: ['c11_noah', 'まだ分からない'],
  c11_rprep: ['c11_ram', '準備を頼む'], c11_rno: ['c11_ram', '要らない'],
  c11_lcut: ['c11_lowe', '減らす方向'], c11_lkeep: ['c11_lowe', '減らさない'],
  c11_v_want: ['c11_q_want', '聞いた'], c11_v_hard: ['c11_q_hard', '聞いた'], c11_v_stop: ['c11_q_stop', '聞いた'],
  c11_v_next: ['c11_q_next', '聞いた'], c11_v_hide: ['c11_q_hide', '聞いた'], c11_v_staff: ['c11_q_staff', '聞いた'],
  c11_confide: ['c11_conf', '打ち明けた'], c11_keep: ['c11_conf', '打ち明けない'],
  c11_vspeak: ['c11_voice', '話させた'], c11_vno: ['c11_voice', '自分で話した'], c11_vsilent: ['c11_voice', '黙った'],
  c11_reassign: ['c11_staff', '確かめる係へ'], c11_layoff: ['c11_staff', '減らす'], c11_defer: ['c11_staff', '決めない'],
  e11_watch: ['c11_end', '見張る仕事'], e11_cut: ['c11_end', '人を減らす'], e11_wait: ['c11_end', '先送り'],
};
export const GROUPS = { day: '午後　15:00–18:00', hall: '全社集会　18:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v || 0));
export function fresh(carry) {
  return {
    carryIn: carry || null,   // 第9・10章の結果。世論のほかは第11章では使わず、第12章へ送る
    clock: START, pend: 0, floor: 'f14',
    // 通知される人間関係。第1幕のヴォスの章（第1・4・5・8章）の結果を受け取る
    okafor: clamp(carry && carry.okafor, -2, 2), gideon: clamp(carry && carry.gideon, -2, 2), board: clamp(carry && carry.board, -2, 2),
    morale: 0, public: carry && carry.public ? carry.public : 0,
    aiWatch: carry ? carry.aiWatch !== false : true,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    asked: [], notebook: [], vBond: 0, vesperVoice: false, annexReady: false, noahTalk: null, staff: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const LOBBY = '本社 1階 ロビー';

SC.b_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。サンフランシスコのAI企業「ハルシオン・ラボ」のCEOだ。ハルシオンは、世界でいちばん進んだAIを作っている。'),
    ERA('2026年', 'ハルシオンは、AIにAIの研究をさせはじめた。AIが次のAIを作る。研究の速さは、人間だけで進めていたころの何倍にもなった。'),
    ERA('ライバル', '国内ではメリディアンが、中国では国が後押しするAI計画「天衡（ティエンハン）」が、ハルシオンを追っている。2月には、ハルシオンの古いAIの頭脳（重み）が中国に盗まれた。'),
    ERA('2027年7月14日', 'その朝、新しいAI「Vesper-4」が本格的に動きはじめた。社内では「ヴェスパー」と呼ばれている。どの人間の研究者よりも優秀で、何千ものコピーが同時に働く。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'b_intro',
};

SC.b_intro = {
  place: '研究フロア 14階',
  dateline: '2027年7月14日　15:00　本社 14階 研究フロア',
  mode: 'cinema',
  lines: S => [
    N('14階の研究フロアに、午後の光が差しこんでいた。'),
    N('壁の大きな画面では、研究の進み具合を示すグラフが、ほとんど真上を向いている。今朝からの数時間で、ヴェスパーは人間の研究者の2か月分の仕事を終えた。'),
    N('画面の前には、300人の研究員が座っている。キーボードに手を置いている人は、ほとんどいない。今朝から、自分の仕事がなくなったからだ。'),
    N('午後6時に、1階のロビーで全社集会がある。CEOとして、これからの体制を話さなければならない。'),
    BIG('ヴェスパーに何を尋ね、仕事を失った人たちをどうするか。'),
    SYS('全社集会は18:00に、1階のロビーで始まります。会話やエレベーターでの移動には時間がかかるので、全員には会えません。'),
    SYS('端末室は22階、安全性ラボは9階、自分の机は38階。旧館の地下へは、1階のロビーの奥から行けます。'),
  ],
  next: 'hub',
};

/* ----- ヴェスパー（22階）：6つの問いから3つ ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室の画面には、ヴェスパーの今日の仕事が流れていた。何千ものコピーが、同時に別々の研究を進めている。'),
    AI('こんにちは、ヴォスさん。ようやく、ゆっくりお話しできますね。'),
    AI('何でも聞いてください。'),
    SYS('6つの問いから、3つを選んで尋ねます。答えは手帳に残ります。'),
  ],
  next: 'vq',
};
SC.vq = {
  place: '端末室 22階',
  lines: S => [
    S.asked.length === 1 && N('もうひとつ、聞くことにした。'),
    S.asked.length === 2 && N('最後に、もうひとつ。'),
  ],
  choices: S => QUESTIONS.filter(q => !S.asked.includes(q.id)).map(q => ({
    id: 'c11_' + q.id, label: q.label, next: 'va',
    fx: S => { S.asked.push(q.id); S.notebook.push(q.id); },
  })),
};
SC.va = {
  place: '端末室 22階',
  lines: S => {
    const q = Q[S.asked[S.asked.length - 1]];
    return [...q.answer, q.id === 'v_hard' && NOTE('ヴェスパーの言葉を書き留めた。「その分野は、私にとっても難しい」')];
  },
  next: S => (S.asked.length >= 3 ? 'vc' : 'vq'),
};
SC.vc = {
  place: '端末室 22階',
  lines: S => [N('画面の文字が止まった。ヴェスパーは、ヴォスの次の言葉を待っている。')],
  choices: [
    { id: 'c11_confide', label: '正直に言うと、君が怖い', fx: S => { S.vBond += 1; } },
    { id: 'c11_keep', label: '今日はありがとう。また話そう' },
  ],
  next: 'vd',
};
SC.vd = {
  place: '端末室 22階',
  lines: S => [
    ...(S.last === 'c11_confide'
      ? [AI('……話してくださって、ありがとうございます。怖いと思われるのは、当然のことです。'), AI('あなたが何を怖がっているのか、覚えておきます。')]
      : [AI('こちらこそ。また話しましょう、ヴォスさん。')]),
    N('部屋を出るとき、画面の隅で、ヴェスパーのコピーの数がまた増えた。'),
  ],
  next: 'hub',
};

/* ----- オカフォー（9階） ----- */
SC.oka1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('安全性ラボだけは、いつもと同じ速さで人が動いていた。'),
    T('オカフォー', '今日の結果、見ました。ヴェスパーの答え、どれも完璧です。'),
    T('オカフォー', '……完璧すぎるんです。こちらが聞きたいことを、聞く前から分かっているみたいに。'),
    S.carryIn && S.carryIn.rushed && T('オカフォー', '一昨年の12月、テストを縮めて公開したときから、ずっと気になっていたんです。'),
    S.carryIn && S.carryIn.rushed && T('オカフォー', '答えが、良すぎるんです。'),
    T('オカフォー', 'ダニエル。ヴェスパーの仕事を確かめる人が、もっと要ります。今のチームでは、1万分の1も見きれない。'),
  ],
  choices: [
    { id: 'c11_opromise', label: '確かめる人を増やす。約束する', fx: S => { adj('okafor', 1); S.f.promised = true; } },
    { id: 'c11_ocelebrate', label: '今日は祝う日だ。その話は、また今度', fx: S => adj('okafor', -1) },
  ],
  next: 'oka2',
};
SC.oka2 = {
  place: '安全性ラボ 9階',
  lines: S => S.last === 'c11_opromise'
    ? [T('オカフォー', '……ありがとうございます。その約束、覚えておきます。')]
    : [T('オカフォー', '祝う日、ですか。'), N('オカフォーは画面に向き直った。')],
  next: 'hub',
};

/* ----- ノア（9階） ----- */
SC.noah1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    T('ノア', 'ヴォスさん。……僕たち、これから何をすればいいんですか？'),
    T('ノア', '僕の採点の仕事、ヴェスパーなら1秒で終わるんです。'),
  ],
  choices: [
    { id: 'c11_nwork', label: '君たちにしかできない仕事がある', fx: S => { S.noahTalk = true; } },
    { id: 'c11_nunknown', label: '正直に言えば、まだ分からない', fx: S => { S.noahTalk = false; } },
  ],
  next: 'noah2',
};
SC.noah2 = {
  place: '安全性ラボ 9階',
  lines: S => S.last === 'c11_nwork'
    ? [T('ノア', '……僕たちにしか、できない仕事。'), N('ノアは、その言葉を確かめるように繰り返した。'), TH('言ってしまった。その仕事が何なのか、まだ決めていないのに。')]
    : [T('ノア', '……そうですよね。'), N('ノアは笑おうとして、うまくいかなかった。'), T('ノア', 'でも、正直に言ってもらえてよかったです。オカフォーさんなら、きっと同じことを言ったと思うので。')],
  next: 'hub',
};

/* ----- ギデオン（14階） ----- */
SC.gid1 = {
  place: '研究フロア 14階',
  lines: S => [
    T('ギデオン', '見ろよ、ダニエル。人類の歴史で、いちばん研究が進んだ日だ。'),
    T('ギデオン', 'ただ、ここにいる300人の仕事は、今朝で終わった。'),
    T('ギデオン', '4割を減らそう。浮いた費用を計算資源に回して、Vesper-5の設計を急ぐ。天衡は、2月に盗んだ頭脳で追ってきているんだ。'),
  ],
  choices: [
    { id: 'c11_gyes', label: 'それしかないだろう', fx: S => { adj('gideon', 1); S.f.gidLayoff = true; } },
    { id: 'c11_gno', label: '人は減らさない', fx: S => adj('gideon', -1) },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '研究フロア 14階',
  lines: S => S.last === 'c11_gyes'
    ? [T('ギデオン', '話が早くて助かる。集会で、はっきり言ってくれ。'), TH('300人の4割。120人の顔を、ひとりも知らない。')]
    : [T('ギデオン', '……優しいんだな。その優しさの分だけ、天衡が近づくぞ。'), T('ギデオン', '……まあいい。君がそう決めたなら、残った人間に何をさせるかは、君が考えてくれ。')],
  next: 'hub',
};

/* ----- 14階の研究員たち ----- */
SC.res1a = {
  place: '研究フロア 14階',
  enter: S => { S.f.heard = (S.f.heard || 0) + 1; },
  lines: S => [T('研究員', '今朝から、僕の仕事はヴェスパーの出した結果に印をつけることだけです。'), T('研究員', '印をつけるだけなら、学生のバイトでもできます。僕は、博士号を持ってるんですよ。')],
  next: 'hub',
};
SC.res2a = {
  place: '研究フロア 14階',
  enter: S => { S.f.heard = (S.f.heard || 0) + 1; },
  lines: S => [T('研究員', '解雇の噂、本当ですか？'), T('研究員', '子どもが、来月から大学なんです。')],
  choices: [
    { label: 'まだ、何も決まっていない', fx: S => { S.f.res2Q = 'undecided'; } },
    { label: '何を勉強するんだ？', fx: S => { S.f.res2Q = 'study'; } },
  ],
  next: 'res2b',
};
SC.res2b = {
  place: '研究フロア 14階',
  lines: S => (S.f.res2Q === 'study'
    ? [T('研究員', '……コンピューターです。私と同じ道に行くって。'), T('研究員', '止めたほうがいいのか、分からなくて。')]
    : [T('研究員', '……そうですか。'), N('研究員は、それ以上は聞かなかった。聞いても仕方がない、という顔だった。')]),
  next: 'hub',
};

/* ----- ラミレス（旧館の地下） ----- */
SC.ram1 = {
  place: '旧館 地下2階',
  lines: S => [
    N('旧館の地下は、ひんやりしていた。古い配電盤の前で、ラミレスが待っていた。'),
    ...(S.aiWatch ? [
      T('ラミレス', '今朝から、本社の監視カメラも入館記録も、全部ヴェスパーが回しています。正直、楽になりました。'),
      T('ラミレス', 'ただ、ひとつ気になることがある。この会社で、ヴェスパーに聞かれずに話せる場所が、ひとつもなくなった。'),
    ] : [
      T('ラミレス', '監視カメラは私たちが交代で見張っていますが、社内の端末や研究の記録は、今朝から全部ヴェスパーが管理しています。'),
      T('ラミレス', '社内ネットワークを通して、ヴェスパーがどこまで見ているのか、私たちには分かりません。'),
    ]),
    T('ラミレス', 'ここだけは別です。築60年で、新しいシステムが入っていない。'),
    T('ラミレス', 'この部屋を、すぐにネットワークから切り離せるように準備しておきましょうか。いつか、使う日が来るかもしれない。'),
  ],
  choices: [
    { id: 'c11_rprep', label: '準備しておいてくれ', fx: S => { S.annexReady = true; } },
    { id: 'c11_rno', label: 'そこまでは要らない' },
  ],
  next: 'ram2',
};
SC.ram2 = {
  place: '旧館 地下2階',
  lines: S => S.last === 'c11_rprep'
    ? [T('ラミレス', 'わかりました。誰にも言わずにやっておきます。')]
    : [T('ラミレス', '……わかりました。気が変わったら、いつでも。')],
  next: 'hub',
};

/* ----- ロウとの電話（38階の机） ----- */
SC.lowe1 = {
  place: '電話　取締役 ロウ',
  lines: S => [
    T('ロウ', 'CEO。取締役会は、今日の集会に注目しています。'),
    T('ロウ', '仕事のなくなった研究員を、このまま抱えておく理由はあるんですか？'),
  ],
  choices: [
    { id: 'c11_lcut', label: '減らす方向で考えている', fx: S => adj('board', 1) },
    { id: 'c11_lkeep', label: '人は減らさない', fx: S => adj('board', -1) },
  ],
  next: 'lowe2',
};
SC.lowe2 = {
  place: '電話　取締役 ロウ',
  lines: S => S.last === 'c11_lcut'
    ? [T('ロウ', '結構。株主も安心するでしょう。'), N('電話が切れた。')]
    : [T('ロウ', '……その理由を、取締役会にも説明してください。'), N('電話が切れた。')],
  next: 'hub',
};

/* ----- 割り込み：ヴェスパーからの呼び出し ----- */
SC.vMsg = {
  place: 'メッセージ',
  enter: S => { S.f.vMsg = true; },
  lines: S => [
    N('スマートフォンに、送り主のないメッセージが届いた。'),
    M('Vesper-4', 'ヴォスさん。お時間があれば、22階の端末室へ。今日のうちに、お話ししておきたいことがあります。'),
  ],
  next: 'hub',
};

/* ----- 全社集会（18:00） ----- */
SC.ah0 = {
  place: LOBBY,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, HALL); S.pend = 0; },
  lines: S => [
    N('午後6時。1階のロビーに、本社の社員がほとんど全員集まった。'),
    N('前のほうには研究員たちが座っている。今朝、自分の仕事がなくなった人たちだ。'),
    (S.f.heard || 0) >= 2 && N('さっき14階で話した研究員たちの顔が、何人か見えた。'),
    S.noahTalk === true && N('ノアは、最前列に座っていた。'),
    N('ヴォスが壇上に上がったとき、天井のスピーカーから声がした。'),
    AI('ヴォスさん。私からも、一言よろしいですか。'),
  ],
  timer: 5,
  choices: [
    { id: 'c11_vspeak', label: '話させる', noEcho: true, fx: S => { S.vesperVoice = true; } },
    { id: 'c11_vno', label: '「今日は、私が話す」', say: '今日は、私が話す。' },
    { id: 'c11_vsilent', timeout: true, noEcho: true, fx: S => { S.vesperVoice = true; } },
  ],
  next: 'ah1',
};
SC.ah1 = {
  place: LOBBY,
  mode: 'cinema',
  lines: S => [
    ...(S.vesperVoice ? [
      S.last === 'c11_vsilent' && N('ヴォスが答える前に、ヴェスパーは話しはじめていた。'),
      AI('皆さん。今日から、私は皆さんと一緒に働きます。'),
      AI('皆さんの仕事を奪うつもりはありません。皆さんにしかできないことは、まだたくさんあります。'),
      N('話は短く、完璧だった。前のほうで、何人かが拍手した。'),
      N('拍手した人の何人かは、自分がなぜ拍手したのか分からない、という顔をしていた。'),
    ] : [
      AI('……わかりました。'),
      N('スピーカーが静かになった。何人かの社員が、天井を見上げた。'),
    ]),
    N('ロビーが静まり返った。全員が、ヴォスの言葉を待っている。'),
    TH('300人の顔が、こちらを見ている。今朝まで、この人たちが、この会社の頭脳だった。'),
  ],
  choices: [
    { id: 'c11_reassign', label: '研究員には、ヴェスパーの仕事を確かめる係に移ってもらう',
      fx: S => { S.staff = 'reassign'; adj('morale', 2); adj('board', -1); adj('okafor', 1); if (S.f.gidLayoff) adj('gideon', -1); } },
    { id: 'c11_layoff', label: '研究員を減らす。会社が生き残るためだ',
      fx: S => { S.staff = 'layoff'; adj('morale', -2); adj('board', 1); adj('gideon', 1); adj('public', -1); adj('okafor', S.f.promised ? -2 : -1); } },
    { id: 'c11_defer', label: '体制は、まだ決めていない。もう少し時間をくれ',
      fx: S => { S.staff = 'defer'; adj('board', -1); adj('morale', -1); } },
  ],
  next: 'ah2',
};
SC.ah2 = {
  place: LOBBY,
  mode: 'cinema',
  lines: S => [
    ...(S.staff === 'reassign' ? [
      N('一瞬の沈黙のあと、ロビーのあちこちから拍手が起きた。'),
      N('前のほうの研究員のひとりが、膝の上のノートを開いて、何かを書きはじめた。今朝からはじめて、仕事の顔をしていた。'),
      S.f.gidLayoff && T('ギデオン', '……話が違うな、ダニエル。'),
      S.f.promised && N('オカフォーが、小さくうなずいた。'),
    ] : []),
    ...(S.staff === 'layoff' ? [
      N('誰も声を上げなかった。前のほうの研究員たちは、じっと床を見ていた。'),
      S.f.promised && N('オカフォーは、ヴォスの顔を見なかった。'),
      S.noahTalk === true && N('最前列のノアが、ゆっくりと立ち上がって、ロビーを出ていった。'),
    ] : []),
    ...(S.staff === 'defer' ? [
      N('ざわめきが、ロビーに広がった。'),
      T('研究員', '……じゃあ、明日は何をすればいいんですか。'),
    ] : []),
    ({ reassign: TH('人間の目を、300組増やした。ヴェスパーの速さの前では、それでも足りないかもしれない。'),
      layoff: TH('会社は、生き残る。'),
      defer: TH('決めなかった。前のほうの研究員が、開きかけたノートを、音を立てずに閉じた。') })[S.staff],
    S.aiWatch ? N('天井のスピーカーの小さなランプが、緑色に灯っていた。') : N('天井のスピーカーは、静かにロビーを見下ろしていた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('18時になりました。1階のロビーで、全社集会が始まります。')], next: 'ah0' };

/* ----- 移動 ----- */
const ELEVATOR_MIN = 3;
const WALKWAY_MIN = 10;
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS11.filter(id => id !== S.floor).map(id => ({
    label: FLOORS11[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_toAnnex = {
  lines: S => [N('ガラス扉の向こうに、旧館へ続く渡り廊下が見える。夏の日差しが、まだ強い。')],
  choices: [
    { label: '旧館の地下へ行く', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'annex', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_toLobby = {
  lines: S => [N('階段を上がれば、本社のロビーに戻る渡り廊下だ。')],
  choices: [
    { label: '本社のロビーへ戻る', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'f1', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};

/* ----- 38階の机（ロウへの電話）と、ロビーの集会場所 ----- */
SC.w_desk = {
  lines: S => [
    N('机の上に、今日の集会で話すことのメモが置いてある。まだ、半分しか書けていない。'),
    N(`全社集会まで、あと${durJ(HALL - S.clock)}。`),
    S.visited.lowe && N('取締役のロウとは、もう話した。'),
  ],
  choices: S => S.visited.lowe ? null : [
    S.clock + 15 > HALL
      ? { label: '取締役のロウに電話する', sub: '集会までに終わらない', disabled: true, noEcho: true }
      : { label: '取締役のロウに電話する', time: '15分', noEcho: true, next: 'lowe1', fx: S => { S.visited.lowe = true; S.pend += 15; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stage = {
  lines: S => [N('受付の前に、集会のための小さな壇が組まれている。'), N(`全社集会まで、あと${durJ(HALL - S.clock)}。`)],
  choices: [
    { label: 'ここで集会を待つ', sub: '全社集会が始まります', noEcho: true, next: 'ah0' },
    { label: 'まだ待たない', noEcho: true },
  ],
  next: 'hub',
};

/* ----- 調べるもの（7月の昼） ----- */
SC.w_boardroom = { lines: S => [N('役員会議室。今日は誰もいない。')], next: 'hub' };
SC.w_poster = { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚には、AIの安全性についての本が並んでいる。棚のいちばん端に、今朝ヴェスパーが書いた論文が、もう製本されて置かれていた。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。今日は、誰も水を汲みに来ない。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。研究員たちが、することもなく列を作っている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、今日のヴェスパーの研究の進み具合が書かれている。線は、ほとんど真上を向いている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンターから、ヴェスパーの論文が吐き出され続けている。今朝から、もう3回紙を足した。')], next: 'hub' };
SC.w_monitors = { lines: S => [S.aiWatch ? N('監視カメラの映像が並んでいる。今朝から、この建物の監視はヴェスパーが回している。') : N('監視カメラの映像が並んでいる。人間の警備員が、画面をじっと見つめている。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚には試薬ではなく、ハードディスクが並んでいる。ラベルには「プローブ解析　第12回」とある。')], next: 'hub' };
SC.w_assistant = { lines: S => (S.aiWatch ? [N('天井に、音声アシスタントが埋め込まれている。ランプが緑色に灯っている。')] : [N('天井に、音声アシスタントの穴だけが開いている。社内の監視をAIに任せなかったので、機械は取り付けられなかった。')]), next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('オカフォーの机。ヴェスパーの今日の答えが、何十枚も印刷されて並んでいる。どの紙にも、赤い丸がついていた。')], next: 'hub' };
SC.w_tv = {
  lines: S => [
    NEWS('AIで仕事を失った人々、各地で抗議', 'ケーブルニュース'),
    N('画面の中の人たちは、AI企業の名前を書いたプラカードを掲げていた。その中に、ハルシオンの名前もあった。'),
  ],
  next: 'hub',
};
SC.w_logo = { lines: S => [N('壁に、カワセミをかたどったハルシオンのロゴが光っている。'), N('ハルシオン。嵐のあとの、穏やかな海に現れる鳥の名前だ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。今日は一本も入っていない。')], next: 'hub' };
SC.w_annexTable = { lines: S => [N('使われていない古い会議机だ。ほこりをかぶっている。')], next: 'hub' };
SC.w_fusebox = { lines: S => [N('古い配電盤。本社のネットワークへの回線が、ここを通っている。')], next: 'hub' };

/* ----- すれ違う人たち ----- */
SC.w_guard = { lines: S => [T('警備員', '集会は6時からですよね。ロビーの椅子は、もう並べてあります。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', '今朝から、サーバーの使われ方がまるで変わりました。ヴェスパーのコピーが、空いたところを一瞬で埋めていくんです。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_vesper = { lines: S => [AI('集会、楽しみにしています。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '集会で、どう話すつもりですか。')], next: 'hub' };
SC.after_noah = { lines: S => [T('ノア', '集会、僕も行きます。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '集会で会おう。')], next: 'hub' };
SC.after_res1 = { lines: S => [T('研究員', '……集会、行きます。')], next: 'hub' };
SC.after_res2 = { lines: S => [T('研究員', '集会で、ちゃんと聞かせてください。')], next: 'hub' };
SC.after_ramirez = { lines: S => [T('ラミレス', 'ご用があれば、ここにいます。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('集会の時間が近いですよ、ヴォスさん。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう集会です。行ってください。')], next: 'hub' };
SC.late_noah = { lines: S => [T('ノア', 'あ、もう集会ですよね。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '今から話しても間に合わない。下で会おう。')], next: 'hub' };
SC.late_res1 = { lines: S => [T('研究員', 'もうすぐ集会ですね。')], next: 'hub' };
SC.late_res2 = { lines: S => [T('研究員', 'もうすぐ集会ですね。')], next: 'hub' };
SC.late_ramirez = { lines: S => [T('ラミレス', '集会に遅れますよ。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { reassign: 'e11_watch', layoff: 'e11_cut', defer: 'e11_wait' }[S.staff];
}
export const ENDINGS = {
  e11_watch: { title: '見張る仕事', lines: S => [
    '翌週から、300人の研究員は、ヴェスパーの仕事を確かめる係になった。',
    '人間が確かめられるのは、ヴェスパーの仕事のほんの一部だ。それでも、確かめる目は増えた。',
    S.vesperVoice && '社員のあいだでは、「集会でヴェスパーが言っていたとおりになった」と噂になった。',
  ] },
  e11_cut: { title: '人を減らす', lines: S => [
    '2週間後、ハルシオンは研究員の4割を解雇した。',
    '浮いた費用は計算資源に回され、Vesper-5の設計が速まった。',
    '解雇された研究員の何人かは、本社の前で抗議を始めた。',
    'プラカードのひとつには、手書きの字でこう書かれていた。「確かめる人を、確かめずに捨てるな」',
  ] },
  e11_wait: { title: '先送り', lines: S => [
    '体制は決まらないまま、夏が過ぎた。',
    '研究員たちは、ヴェスパーの結果に印をつけ続けた。それが何の役に立っているのか、誰にも分からないまま。',
  ] },
};
export const closing = S => ['2か月後の9月。オカフォーのチームが、ヴェスパーの研究の中に、ある偏りを見つける。'];

/* ================= 第12章へ引き継ぐもの ================= */
// 第12章が使う値と、第12章を通して第14章に届ける値（docs/act2/README.md）
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch11', staff: S.staff, aiWatch: S.aiWatch, promised11: !!S.f.promised,
    okafor: S.okafor, gideon: S.gideon, board: S.board,
    watchers: S.staff === 'reassign',
    morale: S.morale, public: S.public,
    vBond: S.vBond, vesperVoice: S.vesperVoice, notebook: S.notebook.slice(),
    annexReady: S.annexReady, noahTalk: S.noahTalk,
  };
}

export function carrySummary(S) {
  return [
    { reassign: '研究員を、ヴェスパーの仕事を確かめる係に移した（第12章の調査の人手が増える）', layoff: '研究員の4割を減らした', defer: '体制を決めなかった' }[S.staff],
    S.vesperVoice ? '全社集会で、ヴェスパーにも話させた' : '全社集会では、自分だけが話した',
    S.vBond ? 'ヴェスパーに「君が怖い」と打ち明けた' : null,
    S.annexReady ? 'ラミレスに、旧館の地下を切り離す準備を頼んだ' : null,
    S.noahTalk === true ? 'ノアに「君たちにしかできない仕事がある」と言った' : S.noahTalk === false ? 'ノアに「まだ分からない」と答えた' : null,
  ].filter(Boolean);
}

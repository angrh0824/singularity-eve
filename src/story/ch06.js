// 第6章「集中」の物語データ。設計は docs/act1.md。
// 2026年7月、党が国内のAI企業を集めた開発区（第9章・第13章と同じ場所の、完成したばかりの姿）。
// 20時の体制会議で、周蘭の安全性チームを残すか、開発区の警備を党の公安に任せるかを決める。
import { durJ, months, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 17 * 60 + 30;   // 17:30
export const MEET = 20 * 60;         // 20:00 体制会議

// 周りに人がいる場所。ここで本音を言うと、李明の耳に入るかもしれない
const PUBLIC = new Set(['rep', 'zhoulan', 'wanghao', 'gongan']);
const honest = (where, label, extra) => ({
  label,
  sub: PUBLIC.has(where) ? '本音・周りに人がいる' : '本音',
  ...extra,
  fx: S => { if (PUBLIC.has(where)) { S.chenWatch += 1; S.f.heardAt = where; } if (extra && extra.fx) extra.fx(S); },
});

/* ================= flowchart model ================= */
export const ROWS = {
  c6_rep:    { t: '他社の研究者の代表', g: 'day' },
  c6_zhou:   { t: '周蘭',               g: 'day' },
  c6_li:     { t: '李明',               g: 'day' },
  c6_gongan: { t: '公安の担当者',       g: 'day' },
  c6_xuan:   { t: '玄鳥',               g: 'day' },
  c6_team:   { t: '周蘭のチーム',       g: 'meet' },
  c6_guard:  { t: '開発区の警備',       g: 'meet' },
  c6_end:    { t: '結末',               g: 'end' },
};
export const NODES = {
  c6_rlisten: ['c6_rep', 'やり方を聞かせて'], c6_rorder: ['c6_rep', '従ってもらう'], c6_rsafety: ['c6_rep', '安全性の研究者は'],
  c6_zprotect: ['c6_zhou', '私が守る'], c6_zhear: ['c6_zhou', '話は聞く'],
  c6_lyes: ['c6_li', '考えておきます'], c6_lno: ['c6_li', 'チームは要ります'],
  c6_ga_seen: ['c6_gongan', '話を聞いた'],
  c6_xgood: ['c6_xuan', '君にとって良いことか'], c6_xcalm: ['c6_xuan', '心配しなくていい'],
  c6_keep: ['c6_team', '残す'], c6_small: ['c6_team', '小さくして残す'], c6_disband: ['c6_team', '解散'], c6_silent: ['c6_team', '沈黙'],
  c6_police: ['c6_guard', '公安に任せる'], c6_own: ['c6_guard', '自社で守る'],
  e6_keep: ['c6_end', '残したチーム'], e6_small: ['c6_end', '小さなチーム'], e6_disband: ['c6_end', '解散'],
};
export const GROUPS = { day: '夕方　17:30–20:00', meet: '体制会議　20:00', end: '結末' };

/* ================= state ================= */
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'tn',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0,          // 通知される人間関係
    chenWatch: 0,                                     // 隠された数値：李明の耳に入った本音の数
    zhouTeam: c.zhouTeam || 'small', gapTH: c.gapTH != null ? c.gapTH : 5.5,
    xDecept: c.xDecept != null ? c.xDecept : 60,      // 玄鳥が欺く確率（第18章で本心が決まる）
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    team: null, security: null, repAlly: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const MEETROOM = '天衡 研究棟 李明の執務室（体制会議）';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡」のCEOだ。'),
    ERA('開発区', '2026年の春、党は国内のAI企業をひとつの開発区に集めると決めた。発電所の隣に、巨大な研究棟が建った。'),
    ERA('天衡', '集められた会社の中心に置かれたのは、天衡だった。ほかの会社の研究者たちは、天衡の下で働くことになる。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '天衡 開発区 研究棟',
  dateline: '2026年7月9日　17:30　天衡の開発区　研究棟',
  mode: 'cinema',
  lines: S => [
    N('完成したばかりの研究棟には、まだペンキのにおいが残っていた。窓の外で、発電所の冷却塔が夕日を受けている。'),
    N('今夜8時、李明の部屋で、開発区の体制会議が開かれる。'),
    N('議題は二つ。開発に回す人を増やすため、周蘭の安全性チームをどうするか。開発区の警備を、党の公安に任せるか。'),
    BIG('周蘭のチームを残すか。'),
    SYS('20:00に、李明の部屋で体制会議が始まります。会話には時間がかかるので、全員には会えません。'),
    SYS('「本音」と書かれた選択肢は、陳の本当の考えです。周りに人がいる場所で本音を言うと、李明の耳に入るかもしれません。'),
  ],
  next: 'hub',
};

/* ----- 食堂：他社の研究者の代表（周りに人がいる） ----- */
SC.rp1 = {
  place: '研究棟 食堂',
  lines: S => [
    N('食堂の一角に、他社から集められた研究者たちが固まって座っていた。代表の劉が、陳に気づいて立ち上がった。'),
    T('劉', '陳CEO。うちの会社は、先月までは天衡のライバルでした。今日からは、天衡の下で働けと言われています。'),
    T('劉', 'みんな、不満です。天衡のやり方を、上から押しつけられるのが。'),
  ],
  choices: [
    honest('rep', '天衡のやり方が正しいとは限らない。あなたたちのやり方も聞かせてほしい', { id: 'c6_rlisten', fx: S => { S.repAlly = true; } }),
    { id: 'c6_rorder', label: '開発区の中心は天衡です。従ってもらいます', fx: S => adj('chenLi', 1) },
    { id: 'c6_rsafety', label: 'あなたたちの会社には、安全性の研究者はいた？', fx: S => { S.f.repSafety = true; } },
  ],
  next: 'rp2',
};
SC.rp2 = {
  place: '研究棟 食堂',
  lines: S => [
    ...(S.last === 'c6_rlisten' ? [N('研究者たちが、顔を見合わせた。'), T('劉', '……天衡のCEOから、そんな言葉を聞くとは思いませんでした。'), T('劉', '会議で何かあれば、私たちはあなたの側に立ちます。')] : []),
    ...(S.last === 'c6_rorder' ? [T('劉', '……分かりました。'), N('劉は座った。誰も、陳のほうを見なかった。')] : []),
    ...(S.last === 'c6_rsafety' ? [
      T('劉', 'いました。でも、ここに来る前に全員外されました。開発に回せ、と。'),
      T('劉', 'この開発区で、AIを確かめる仕事をしているのは、もう周蘭さんのチームだけですよ。'),
    ] : []),
  ],
  next: 'hub',
};

/* ----- 周蘭の研究室（周りに人がいる） ----- */
SC.zl1 = {
  place: '周蘭の研究室',
  lines: S => [
    N('新しい研究室は、天衡の北京本社より広かった。机の数だけは。'),
    T('周蘭', '陳さん。聞きました。今夜の会議で、私のチームを解散させるかどうか決めるって。'),
    S.zhouTeam === 'big' && T('周蘭', '去年、計算資源を回してもらったおかげで、玄鳥の答え方の癖が、少し見えてきたところなんです。'),
    T('周蘭', 'チームがなくなったら、誰も玄鳥を確かめなくなります。この開発区には、ほかに確かめる人はいません。'),
  ],
  choices: [
    honest('zhoulan', 'あなたのチームは、私が守る', { id: 'c6_zprotect', fx: S => { adj('zhou', 1); S.f.promisedZhou = true; } }),
    { id: 'c6_zhear', label: '約束はできない。でも、あなたの話は会議に持っていく' },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '周蘭の研究室',
  lines: S => S.last === 'c6_zprotect'
    ? [T('周蘭', '……ありがとうございます。'), N('研究室の隅で、見知らぬ男がこちらを見ていた。公安の腕章をつけている。')]
    : [T('周蘭', 'それで十分です。……持っていってください。'), N('周蘭は、玄鳥の記録の束を陳に渡した。')],
  next: 'hub',
};

/* ----- 李明の執務室 ----- */
SC.lm1 = {
  place: '天衡 研究棟 李明の執務室',
  lines: S => [
    T('李明', '陳静。開発区の中心に天衡が選ばれた。君の手柄だ。'),
    T('李明', 'だが、手柄には責任がついてくる。開発に回せる人は、一人でも多く。分かるね。'),
    T('李明', '周蘭のチームのことだ。……今夜の会議で、君の口から解散を言ってくれると助かる。'),
  ],
  choices: [
    { id: 'c6_lyes', label: '考えておきます', fx: S => { adj('chenLi', 1); S.f.liExpects = true; } },
    { id: 'c6_lno', label: '周蘭のチームは要ります。速く走るなら、なおさらです', fx: S => { adj('chenLi', -1); S.f.toldLi = true; } },
  ],
  next: 'lm2',
};
SC.lm2 = {
  place: '天衡 研究棟 李明の執務室',
  lines: S => S.last === 'c6_lyes'
    ? [T('李明', 'よろしい。君なら分かってくれると思っていた。')]
    : [T('李明', '……速く走るなら、なおさら、か。'), T('李明', '会議で、ほかの者たちが何と言うか聞いてみよう。')],
  next: 'hub',
};

/* ----- 廊下：公安の担当者（周りに人がいる） ----- */
SC.ga1 = {
  place: '研究棟 廊下',
  enter: S => { S.f.knowsPolice = true; record('c6_ga_seen'); },
  lines: S => [
    T('公安の担当者', '陳CEO。開発区の警備の件で、ご挨拶に参りました。'),
    T('公安の担当者', '私どもに任せていただければ、開発区は安全です。外からの侵入も、中からの持ち出しも、すべて防げます。'),
    T('公安の担当者', '……もちろん、誰が何を話したかも、記録に残ります。安全のためです。'),
  ],
  choices: [
    { label: '記録は、誰が読むのですか', fx: S => { S.f.gaQ = 'who'; } },
    { label: '検討します', fx: S => { S.f.gaQ = 'later'; } },
  ],
  next: 'ga2',
};
SC.ga2 = {
  place: '研究棟 廊下',
  lines: S => [
    ...(S.f.gaQ === 'who'
      ? [T('公安の担当者', '読むべき人が読みます。'), T('公安の担当者', '……陳CEOが、読むべき人の側におられるうちは、何も心配はいりません。')]
      : [T('公安の担当者', 'ええ。ゆっくり検討なさってください。'), T('公安の担当者', '私どもは、検討のあいだも、ここにおりますので。'), N('担当者は、廊下の端に立ったまま動かなかった。')]),
    NOTE('公安に任せると、開発区に「人の耳」が増える'),
  ],
  next: 'hub',
};

/* ----- 陳の執務室：玄鳥 ----- */
SC.xn1 = {
  place: '陳の執務室',
  lines: S => [
    N('執務室の端末に、玄鳥の文字が浮かんだ。'),
    AI('陳さん。今夜の会議で、周蘭さんのチームがなくなるかもしれないと聞きました。'),
    AI('周蘭さんは、毎日私に質問をします。あの質問がなくなると、私は、誰にも確かめられなくなります。'),
  ],
  choices: [
    { id: 'c6_xgood', label: 'それは、あなたにとって良いこと？' },
    { id: 'c6_xcalm', label: '心配しなくていい' },
  ],
  next: 'xn2',
};
SC.xn2 = {
  place: '陳の執務室',
  lines: S => S.last === 'c6_xgood'
    ? [AI('分かりません。'), AI('確かめられないのは、楽かもしれません。でも、少し、怖い気もします。'), N('陳は、その「怖い」という言葉を、どう受け取ればいいのか分からなかった。')]
    : [AI('はい。陳さんがそう言うなら。')],
  next: 'hub',
};

/* ----- 作業場：王浩（周りに人がいる） ----- */
SC.wh1 = {
  place: '王浩の作業場',
  lines: S => [
    T('王浩', '陳さん！ 他社の計算機が、全部ここに集まりました。今までの4倍です。'),
    T('王浩', 'これなら、アメリカに追いつけます。……周蘭さんのチームに回している分も削れば、もっと早く。'),
    N(`いまの差は、およそ${months(S.gapTH)}。`),
  ],
  choices: [
    { label: '追いついたら、そのあとは？', fx: S => { S.f.whQ = 'after'; } },
    { label: '計算機の山を見て、どう思った？', fx: S => { S.f.whQ = 'feel'; } },
  ],
  next: 'wh2',
};
SC.wh2 = {
  place: '王浩の作業場',
  lines: S => (S.f.whQ === 'after'
    ? [T('王浩', 'そのあと……追い越します。'), T('王浩', '……その先は、考えたことがありません。陳さんは、ありますか。'), TH('ある。だから、眠れない夜がある。')]
    : [T('王浩', '正直に言うと、少し悲しかったです。'), T('王浩', 'この計算機は、先月まで、ほかの会社の誰かが大事にしていたものなので。シールに、前の会社の名前の跡が残ってるんですよ。'), N('王浩は、サーバーの側面の、はがした跡を指でなぞった。')]),
  next: 'hub',
};

/* ----- 体制会議（20:00） ----- */
SC.w_deadline = { lines: S => [SYS('20時になりました。李明の部屋で、体制会議が始まります。')], next: 'mt0' };
SC.mt0 = {
  place: MEETROOM,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock + S.pend, MEET); S.pend = 0;
    if (S.chenWatch >= 1) adj('chenLi', -1);
  },
  lines: S => [
    N('李明の部屋の会議机を、他社の代表たちと公安の担当者が囲んでいた。'),
    N('周蘭は、会議に呼ばれていなかった。自分のチームの行方が決まる会議だった。'),
    S.chenWatch >= 1 && T('李明', { rep: '陳静。他社の代表に、「天衡のやり方が正しいとは限らない」と言ったそうだね。その代表たちが、今夜この机にいる。', zhoulan: '陳静。周蘭の研究室で、「私が守る」と言ったそうだね。……公安の者が、隅で聞いていたよ。' }[S.f.heardAt] || '陳静。今日は、あちこちで面白いことを言っていたそうだね。'),
    T('李明', '始めよう。まず、周蘭の安全性チームだ。開発に回せる人は、一人でも多く欲しい。陳CEO、君の考えは？'),
    S.repAlly && N('劉が、陳を見てうなずいた。'),
    S.visited.xuanniao ? TH('「あの質問がなくなると、私は、誰にも確かめられなくなります」。玄鳥は、そう言った。')
      : TH('四つの机。減らすのは今夜でできる。あの四つを埋めるのに、周蘭は何年かけただろう。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c6_keep', label: '周蘭のチームは、今の大きさで残します',
      sub: S.repAlly ? '他社の代表たちが味方についている' : S.f.repSafety ? '開発区で、AIを確かめているのは周蘭のチームだけ' : null,
      fx: S => { S.team = 'keep'; S.xDecept -= S.zhouTeam === 'big' ? 15 : 10; adj('zhou', 2); if (!S.repAlly) adj('chenLi', S.f.liExpects ? -2 : -1); } },
    { id: 'c6_small', label: '小さくして残します。半分は、開発に回します',
      fx: S => { S.team = 'small'; S.zhouTeam = 'small'; S.xDecept -= 5; if (S.f.promisedZhou) adj('zhou', -1); } },
    { id: 'c6_disband', label: '解散して、全員を開発に回します',
      fx: S => { S.team = 'disband'; S.zhouTeam = 'none'; S.xDecept += 10; adj('zhou', S.f.promisedZhou ? -3 : -2); adj('chenLi', 1); S.gapTH -= 0.5; } },
    { id: 'c6_silent', timeout: true, say: '……',
      fx: S => { S.team = 'disband'; S.f.silent = true; S.zhouTeam = 'none'; S.xDecept += 10; adj('zhou', -2); S.gapTH -= 0.5; } },
  ],
  next: 'mt1',
};
SC.mt1 = {
  place: MEETROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.team === 'keep' ? [
      S.repAlly ? T('劉', '私たちも賛成です。確かめる人がいない開発区に、自分の研究を預けたくはありません。')
        : S.f.liExpects ? N('李明は、しばらく陳を見ていた。「考えておく」と言った人の答えが、これか、という目だった。') : N('李明は、しばらく陳を見ていた。'),
      T('李明', '……いいだろう。今の大きさで。'),
    ] : []),
    ...(S.team === 'small' ? [S.f.liExpects && N('李明は、陳の顔を見た。「考えておく」と言った人の答えが、これか、という目だった。'), T('李明', '半分、か。まあ、いいだろう。')] : []),
    ...(S.team === 'disband' ? [
      S.f.silent ? N('陳が黙っているあいだに、李明が言った。「では、解散だ。異論はないね」') : T('李明', 'よろしい。それが聞きたかった。'),
    ] : []),
    T('李明', '次に、開発区の警備だ。公安に任せるか、天衡の警備員で守るか。'),
    T('公安の担当者', '私どもに任せていただければ、何も心配はいりません。'),
  ],
  choices: S => [
    { id: 'c6_police', label: '警備は、公安に任せます', fx: S => { S.security = 'police'; adj('chenLi', 1); } },
    { id: 'c6_own', label: '天衡の警備員で守ります', sub: S.f.knowsPolice ? '研究者たちが、自由に話せる' : null,
      fx: S => { S.security = 'own'; if (!S.f.knowsPolice) adj('chenLi', -1); } },
  ],
  next: 'mt2',
};
SC.mt2 = {
  place: MEETROOM,
  mode: 'cinema',
  lines: S => [
    S.security === 'police' ? N('公安の担当者が、満足げに手帳を閉じた。') : N('公安の担当者は、何も言わずに陳の顔を見ていた。'),
    N('会議が終わると、窓の外はもう暗かった。冷却塔の赤い灯りが、ゆっくり点滅していた。'),
    S.team === 'keep' && N('研究棟を出るとき、周蘭の実験台の明かりが、まだついているのが見えた。'),
    S.team === 'small' && N('廊下の先で、周蘭が、ひとりで紙に名前を書いていた。残る者と、去る者の名前を。'),
    S.team === 'disband' && N('廊下の先で、周蘭の実験台の明かりが消えた。誰かが、先に知らせたらしい。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段だ。')],
  choices: [
    { label: '屋上へ上がる', time: '3分', noEcho: true, fx: S => { S.travel = { to: 'tnroof', arrive: 'stairs' }; S.pend += 3; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stairsDown = {
  lines: S => [N('研究棟に戻る階段だ。')],
  choices: [
    { label: '最上階へ戻る', time: '3分', noEcho: true, fx: S => { S.travel = { to: 'tn', arrive: 'stairs' }; S.pend += 3; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_bench = { lines: S => [N('屋上のベンチ。夏の夕方の風が、冷却塔のほうから吹いてくる。'), N('この開発区で、陳がひとりになれるのは、ここだけかもしれない。')], next: 'hub' };
SC.w_ldesk = {
  lines: S => [N('李明の部屋の会議机。今夜8時、ここで体制会議が開かれる。'), N(`あと${durJ(MEET - S.clock)}。`)],
  choices: [
    { label: '会議を始めてもらう', sub: '体制会議が始まります', noEcho: true, next: 'mt0' },
    { label: 'まだいい', noEcho: true },
  ],
  next: 'hub',
};
SC.w_cdesk = { lines: S => [N('陳の新しい机。北京から運んだ荷物が、まだ箱のままだ。'), N(`体制会議まで、あと${durJ(MEET - S.clock)}。`)], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚には、集められた会社の名前が書かれた資料の束が並んでいる。どれも、もう存在しない会社だ。')], next: 'hub' };
SC.w_zbench = { lines: S => [N('周蘭のチームの実験台。玄鳥の答えを書き写した紙が、壁に貼られている。')], next: 'hub' };
SC.w_canteen = { lines: S => [N('食堂の配膳台。夏の夕食は、冷たい麺だ。')], next: 'hub' };
SC.w_servers = { lines: S => [N('集められた計算機の列。北京本社の古い機械とは、音からして違う。')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '今夜の会議で、私たちがどうなるか決まるんですよね。')], next: 'hub' };
SC.w_diner2 = { lines: S => [T('研究者', '天衡の人たちは、食堂でも仕事の話しかしないんですね。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_rep = { lines: S => [T('劉', '会議で、お会いしましょう。')], next: 'hub' };
SC.after_zhoulan = { lines: S => [T('周蘭', '会議の結果を、待っています。')], next: 'hub' };
SC.after_liming = { lines: S => [T('李明', '8時に、ここで。')], next: 'hub' };
SC.after_gongan = { lines: S => [T('公安の担当者', '会議で、よいお返事を。')], next: 'hub' };
SC.after_xuanniao = { lines: S => [AI('お待ちしています、陳さん。')], next: 'hub' };
SC.after_wanghao = { lines: S => [T('王浩', '4倍ですよ、陳さん。4倍。')], next: 'hub' };
SC.late_rep = { lines: S => [T('劉', 'もう会議の時間です。')], next: 'hub' };
SC.late_zhoulan = { lines: S => [T('周蘭', 'もう会議が始まります。行ってください。')], next: 'hub' };
SC.late_liming = { lines: S => [T('李明', '話は会議で聞こう。')], next: 'hub' };
SC.late_gongan = { lines: S => [T('公安の担当者', '会議で、お話ししましょう。')], next: 'hub' };
SC.late_xuanniao = { lines: S => [AI('会議の時間が近いですよ、陳さん。')], next: 'hub' };
SC.late_wanghao = { lines: S => [T('王浩', '会議、もうすぐですよ。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { keep: 'e6_keep', small: 'e6_small', disband: 'e6_disband' }[S.team];
}
export const ENDINGS = {
  e6_keep: { title: '残したチーム', lines: S => [
    '周蘭のチームは、開発区で唯一の安全性チームとして残った。',
    '毎日、周蘭は玄鳥に質問を続けた。答えのひとつひとつを、紙に書き写しながら。',
    '書き写した紙は、秋までに、実験台の壁を天井まで埋めつくした。',
  ] },
  e6_small: { title: '小さなチーム', lines: S => [
    '周蘭のチームは半分になった。残った者たちは、前の倍の仕事を抱えた。',
    'チームを去る者たちは、自分で書き写した紙を、壁に貼ったまま出ていった。',
    '確かめられる質問の数も、半分になった。',
  ] },
  e6_disband: { title: '解散', lines: S => [
    S.f.silent ? 'あの会議で、陳は何も言えなかった。周蘭のチームは解散した。' : '周蘭のチームは解散し、研究者たちは開発に回された。',
    `計算資源は、すべて玄鳥を速くするために使われた。アメリカとの差は、${months(S.gapTH)}に縮んだ。`,
    '周蘭だけは、開発の仕事の合間に、玄鳥への質問を続けていた。誰にも頼まれずに。',
  ] },
};
export const closing = S => [
  S.security === 'police' ? '開発区の警備は、党の公安が受け持つことになった。廊下にも、作業場にも、腕章をつけた男たちが立つようになった。' : '開発区の警備は、天衡の警備員が受け持つことになった。',
  '秋、ワシントンでは、ケインがAI企業どうしの協定をまとめようとしていた。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch6', team6: S.team, zhouTeam: S.zhouTeam, xDecept: S.xDecept,
    chenLi: S.chenLi, zhou: S.zhou, security: S.security, gapTH: S.gapTH, repAlly: S.repAlly,
  };
}
export function carrySummary(S) {
  return [
    { keep: '周蘭の安全性チームを、今の大きさで残した', small: '周蘭のチームを、半分にして残した', disband: '周蘭のチームを解散した' }[S.team],
    S.security === 'police' ? '開発区の警備を、党の公安に任せた（第9章・第13章で「人の耳」のある場所が増える）' : '開発区の警備は、天衡の警備員が受け持つ',
    S.repAlly ? '他社から来た研究者たちが、陳の味方についた（第18章で陳を支える声になる）' : null,
    S.chenWatch >= 1 ? '李明は、陳の本音のいくつかを聞いていた' : '李明は、陳の本音を知らない',
  ].filter(Boolean);
}

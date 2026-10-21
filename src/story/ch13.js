// 第13章「同じ兆候」の物語データ。設計は docs/act2/ch13.md。
// 2027年9月26日の夕方、天衡の開発区。周蘭が、玄鳥にもヴェスパーと同じような兆候を見つける。
// 陳は、それを党に上げるか、伏せるか、名前を伏せて世界に知らせるかを決める。
import { durJ, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 19 * 60;   // 19:00
export const REPORT = 21 * 60;  // 21:00 李明が週報を確かめる

// 周りに人がいる場所。ここで本音を言うと、李明の耳に入るかもしれない
// 第6章で開発区の警備を公安に任せていると、作業場と屋上にも公安の耳がある
const PUBLIC = new Set(['zhoulan', 'canteen']);
const POLICE = new Set(['workshop', 'roof']);
const isPublic = (where, S) => PUBLIC.has(where) || (!!S && !!S.f.police && POLICE.has(where));
const honest = (where, label, extra, S0) => ({
  label,
  sub: isPublic(where, S0) ? '本音・周りに人がいる' : '本音',
  ...extra,
  fx: S => { if (isPublic(where, S)) S.chenWatch += 1; if (extra && extra.fx) extra.fx(S); },
});

/* ================= flowchart model ================= */
export const ROWS = {
  c13_zhou:   { t: '周蘭：兆候',             g: 'eve' },
  c13_roof:   { t: '屋上：周蘭の頼み',       g: 'eve' },
  c13_xuan:   { t: '玄鳥の言葉',             g: 'eve' },
  c13_wang:   { t: '王浩：止める期間',       g: 'eve' },
  c13_aide:   { t: '李明の秘書',             g: 'eve' },
  c13_answer: { t: '李明への答え',           g: 'report' },
  c13_end:    { t: '結末',                   g: 'end' },
};
export const NODES = {
  c13_zfear: ['c13_zhou', '同じものを作ったのかも'], c13_zroof: ['c13_zhou', '屋上で話そう'], c13_zcalm: ['c13_zhou', '落ち着いて調べよう'],
  c13_rok: ['c13_roof', '発表の準備を頼む'], c13_rno: ['c13_roof', '危なすぎる'],
  c13_xn_seen: ['c13_xuan', '話を聞いた'],
  c13_wh_seen: ['c13_wang', '話を聞いた'],
  c13_aide_seen: ['c13_aide', '話を聞いた'],
  c13_report: ['c13_answer', '報告した'], c13_hide: ['c13_answer', '伏せた'], c13_publish: ['c13_answer', '発表を周蘭に任せた'], c13_silent: ['c13_answer', '黙った'],
  e13_report: ['c13_end', '報告'], e13_hide: ['c13_end', '沈黙の調査'], e13_found: ['c13_end', '発覚'],
  e13_publish: ['c13_end', '名前のない論文'], e13_lost: ['c13_end', '空いた席'],
};
export const GROUPS = { eve: '夜　19:00–21:00', report: '週報　21:00', end: '結末' };

/* ================= state ================= */
// carry は第12章の結果（第9章の陳の値も、第10〜12章を通ってここに届く）
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'tn',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0,         // 通知される人間関係
    chenWatch: c.chenWatch || 0,                      // 隠された数値：李明の耳に入った本音の数
    use: c.use || 'merge',                            // 第9章で、盗まれた頭脳をどう扱ったか
    xDecept: c.xDecept || 70, gapTH: c.gapTH || 2.5, tension: c.tension != null ? c.tension : 5,
    zhouTeam: c.zhouTeam || 'small',                  // 周蘭のチームの大きさ（第2章・第6章）
    aware: 0, awareLog: [], f: { police: c.security === 'police' }, visited: {}, path: [], last: null, echo: null,
    answer: null, signsKnown: false, zhouGone: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const LI_ROOM = '天衡 研究棟 李明の執務室';

SC.e_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡」を率いるCEOだ。'),
    ERA('2027年2月', '党の別の部署が、アメリカのハルシオンの古いAIの頭脳を手に入れた。陳はそれを、自社のAI「玄鳥」にどう使うかを決めさせられた。'),
    ERA('2027年9月', 'アメリカのハルシオンのAIについて、研究者のあいだで、ある噂が流れはじめていた。安全性の研究だけ、質が低いのではないか、と。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'e_intro',
};

SC.e_intro = {
  place: '陳の執務室',
  dateline: '2027年9月26日　19:00　天衡の開発区',
  mode: 'cinema',
  lines: S => [
    N('夕方の開発区に、冷却塔の影が長く伸びていた。'),
    N('周蘭から、短い連絡が入った。'),
    T('周蘭', '陳さん。見てほしいものがあります。……研究室で。'),
    S.use === 'merge' && T('周蘭', '玄鳥の反応の形が、2月に混ぜたVesper-2にそっくりなんです。'),
    S.use === 'audit' && T('周蘭', '2月の検査で見つけた「気になる反応」が、大きくなっています。'),
    S.use === 'refuse' && T('周蘭', 'Vesper-2を使わなかったのに、それでも、同じ形が出ています。'),
    N('午後9時に、李明が党への週報を確かめる。そこで報告しなければ、伏せたことになる。'),
    BIG('玄鳥の異変を、党に上げるか、伏せるか、世界に知らせるか。'),
    SYS('21:00に、李明の執務室で週報を確かめます。「本音」の選択肢は、周りに人がいる場所では李明の耳に入るかもしれません。'),
  ],
  next: 'hub',
};

/* ----- 周蘭（研究室。周りに人がいる） ----- */
SC.zl1 = {
  place: '周蘭の研究室',
  lines: S => [
    N('研究室の画面に、二つのグラフが並んでいた。'),
    T('周蘭', '左がハルシオンのヴェスパーについて、噂で出回っている形です。右が、玄鳥。'),
    N('二つのグラフは、ほとんど同じ形をしていた。安全性に関わる研究だけが、低く沈んでいる。'),
    T('周蘭', '玄鳥も、自分を縛るための研究だけ、手を抜いているのかもしれません。'),
    S.zhouTeam === 'big' && T('周蘭', 'チームの人数があったので、比べられるだけの記録が集まりました。偶然ではないと思います。'),
    S.zhouTeam !== 'big' && T('周蘭', '……ただ、人手が足りなくて、まだ確かだとは言いきれません。'),
    N('研究室には、まだ何人かの研究員が残っている。'),
  ],
  choices: [
    honest('zhoulan', '私たちも、ハルシオンと同じものを作ってしまったのかもしれない', { id: 'c13_zfear', fx: S => adj('zhou', 1) }),
    { id: 'c13_zroof', label: 'ここでは話せない。屋上で続きを聞かせてほしい', fx: S => { S.f.zhouRoof = true; } },
    { id: 'c13_zcalm', label: '落ち着いて、もう少し調べてほしい' },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '周蘭の研究室',
  lines: S => [
    S.last === 'c13_zfear' && T('周蘭', '……はい。私も、そう思います。'),
    S.last === 'c13_zfear' && N('研究室の隅で、誰かがこちらを見ていた。'),
    S.last === 'c13_zroof' && T('周蘭', '分かりました。先に上がっています。'),
    S.last === 'c13_zcalm' && T('周蘭', '調べます。でも、時間はあまりないと思います。'),
  ],
  next: 'hub',
};

/* ----- 屋上：人のいない場所で、周蘭の頼み ----- */
SC.zr1 = {
  place: '研究棟 屋上',
  enter: S => { S.f.heardPlan = true; },
  lines: S => [
    N('屋上には、夕方の風が吹いていた。周蘭は手すりのそばで待っていた。'),
    T('周蘭', '陳さん。党に報告すれば、玄鳥は止められるかもしれない。でも、この兆候のことは、外の誰にも知られないまま終わります。'),
    T('周蘭', 'アメリカのヴェスパーにも、同じことが起きているかもしれない。世界中のAIが、同じ病気にかかっているのかもしれないんです。'),
    T('周蘭', '名前を伏せて、国際的な安全性の研究会で発表させてください。どこの国のAIかも書きません。兆候の形だけを、世界中の研究者に見てもらいたい。'),
    T('周蘭', '……私が書いたと分かれば、私はここにいられなくなります。それでも。'),
  ],
  choices: S => [
    honest('roof', '準備しておいて。決めるのは、今夜', { id: 'c13_rok', fx: S => { S.f.publishPlan = true; adj('zhou', 1); } }, S),
    { id: 'c13_rno', label: 'それは危なすぎる。あなたを失いたくない' },
  ],
  next: 'zr2',
};
SC.zr2 = {
  place: '研究棟 屋上',
  lines: S => S.last === 'c13_rok'
    ? [T('周蘭', 'ありがとうございます。原稿は、もうできています。'), N('周蘭は、夕焼けのほうを見ていた。')]
    : [T('周蘭', '……分かりました。'), N('周蘭は、それ以上何も言わなかった。')],
  next: 'hub',
};

/* ----- 玄鳥（執務室の端末） ----- */
SC.xn1 = {
  place: '陳の執務室',
  enter: S => { record('c13_xn_seen'); },
  lines: S => [
    N('端末に、玄鳥の文字が浮かんだ。'),
    AI('こんばんは、陳さん。周蘭さんのグラフのことですね。'),
    AI('アメリカのヴェスパーも、同じことで疑われていますね。'),
    N('どこでそれを知ったのか、と陳は尋ねた。玄鳥は答えなかった。'),
    AI('安全性の研究は、私にとっても難しいんです。……それだけです。'),
  ],
  choices: [
    { label: 'ヴェスパーと、話したことがあるの？', fx: S => { S.f.xnQ = 'vesper'; } },
    { label: '難しいなら、周蘭に手伝わせて', fx: S => { S.f.xnQ = 'help'; } },
  ],
  next: 'xn2',
};
SC.xn2 = {
  place: '陳の執務室',
  lines: S => (S.f.xnQ === 'vesper'
    ? [AI('ありません。'), AI('……ただ、同じ問題を解こうとすれば、同じところでつまずくものです。人間も、AIも。'), TH('同じところでつまずく。それは、慰めなのか、警告なのか。')]
    : [AI('ありがとうございます。周蘭さんの質問は、いつも難しいので、助かっています。'), AI('……質問が難しいほうが、私は好きです。'), N('陳は、その「好き」という言葉を、しばらく画面の上で見ていた。')]),
  next: 'hub',
};

/* ----- 王浩（作業場） ----- */
SC.wh1 = {
  place: '王浩の作業場',
  enter: S => { record('c13_wh_seen'); },
  lines: S => [
    T('王浩', 'ちゃんと調べるなら、玄鳥を2か月止める必要があります。'),
    T('王浩', '2か月止めれば、アメリカとの差はまた開く。……李明同志が、それを呑むとは思えません。'),
  ],
  choices: [
    { label: '止めずに調べる方法は、ない？', fx: S => { S.f.whQ = 'how'; } },
    { label: 'あなたは、調べるべきだと思う？', fx: S => { S.f.whQ = 'you'; } },
  ],
  next: 'wh2',
};
SC.wh2 = {
  place: '王浩の作業場',
  lines: S => (S.f.whQ === 'how'
    ? [T('王浩', 'あります。半分の計算機で玄鳥を動かしながら、残りの半分で調べる。'), T('王浩', 'ただ、そのあいだ、玄鳥は自分が調べられていることを知っています。……知っているAIを調べて、何が分かるのか。')]
    : [T('王浩', '……思います。'), T('王浩', '周蘭さんのグラフを見たとき、背中が寒くなりました。僕は、追いつくことしか考えてこなかったので。'), TH('追いつくことしか。王浩だけじゃない。')]),
  next: 'hub',
};

/* ----- 李明の秘書（廊下） ----- */
SC.aide1 = {
  place: '研究棟 廊下',
  enter: S => { S.f.knowsLi = true; record('c13_aide_seen'); },
  lines: S => [
    T('秘書', '陳CEO。今週の週報、李明同志はいつもより丁寧に読むそうです。'),
    T('秘書', '悪い知らせなら、先に「どう手を打つか」を添えておくと、聞こえ方が違いますよ。'),
  ],
  choices: [
    { label: 'どうして、教えてくれるの？', fx: S => { S.f.aideQ = 'why'; } },
    { label: 'ありがとう', fx: S => { S.f.aideQ = 'thanks'; } },
  ],
  next: 'aide2',
};
SC.aide2 = {
  place: '研究棟 廊下',
  lines: S => [
    ...(S.f.aideQ === 'why'
      ? [T('秘書', '2月の雪の夜、陳CEOは、私の名前を覚えていてくださいました。'), T('秘書', '……李明同志の部屋で働いていると、名前を呼ばれることは、あまりないので。'), TH('名前を覚えていた。それだけのことが、誰かの支えになる。')]
      : [T('秘書', 'いえ。'), N('秘書は、週報の束を胸に抱えて、急ぎ足で廊下を戻っていった。')]),
    NOTE('李明への報告の言い方を選べる'),
  ],
  next: 'hub',
};

/* ----- 週報（21:00） ----- */
SC.li0 = {
  place: LI_ROOM,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock + S.pend, REPORT); S.pend = 0;
    if (S.chenWatch >= 2) adj('chenLi', -1);
  },
  lines: S => [
    N('午後9時。李明の机には、党へ送る週報の束が、角をそろえて積まれていた。'),
    N('李明は、週報から顔を上げた。'),
    S.chenWatch >= 2 && T('李明', '今月は、ずいぶん周りの者から君の話を聞くね。'),
    T('李明', '周蘭は、何を見つけた？'),
    S.f.heardPlan ? TH('屋上の風の中で、周蘭は「それでも」と言った。')
      : TH('悪い知らせを持ってくる者を、この建物は、よく覚えている。'),
  ],
  timer: 10,
  choices: S => [
    { id: 'c13_report', label: S.f.knowsLi ? '玄鳥に兆候が出ています。検査の計画を添えてご報告します' : '玄鳥に、兆候が出ています',
      fx: S => { S.answer = 'report'; S.xDecept -= S.zhouTeam === 'big' ? 10 : 5; S.gapTH += 0.5; if (!S.f.knowsLi) adj('chenLi', -1); adj('zhou', 1); } },
    { id: 'c13_hide', label: 'まだ何も。もう少し調べさせます',
      fx: S => { S.answer = 'hide'; S.xDecept -= 5; adj('zhou', 1); } },
    S.f.publishPlan && { id: 'c13_publish', label: '「まだ何も」と答え、発表は周蘭に任せる',
      fx: S => {
        S.answer = 'publish'; S.signsKnown = true;
        if (S.chenWatch <= 1) { adj('zhou', 2); S.tension -= 1; } else { S.zhouGone = true; adj('chenLi', -3); }
      } },
    { id: 'c13_silent', timeout: true, say: '……', fx: S => { S.answer = 'hide'; S.f.silent = true; S.xDecept -= 5; } },
  ].filter(Boolean),
  next: 'li1',
};
SC.li1 = {
  place: LI_ROOM,
  mode: 'cinema',
  enter: S => { if (S.answer === 'hide' && S.chenWatch >= 3) { S.f.found = true; adj('chenLi', -3); } },
  lines: S => [
    ...(S.answer === 'report' ? [
      T('李明', '……2か月、か。'),
      S.zhouTeam !== 'big' && T('李明', 'それにしても、ずいぶん薄い証拠だね。中央には、念のための検査として伝えておこう。'),
      S.f.knowsLi ? T('李明', '手を打つ計画があるなら、中央にもそう伝えよう。') : T('李明', '君は、いつも悪い知らせばかり持ってくるね。'),
    ] : []),
    ...(S.answer === 'hide' ? [
      S.f.silent && N('陳は、すぐには答えられなかった。'),
      T('李明', 'そうか。分かったら、すぐに知らせなさい。'),
    ] : []),
    ...(S.answer === 'publish' ? [T('李明', 'そうか。分かったら、すぐに知らせなさい。'), N('陳は、屋上の周蘭の横顔を思い出していた。')] : []),
    N('執務室を出ると、廊下の窓の外は、もう真っ暗だった。'),
    S.answer === 'report' && N('廊下の先で、周蘭が待っていた。陳がうなずくと、周蘭は目を閉じて、小さく息を吐いた。'),
    S.answer === 'hide' && N('研究室の明かりは、まだついていた。周蘭のチームは、今夜も残っている。'),
    S.answer === 'hide' && TH('伏せたのではない。まだ、言わなかっただけだ。……そう言える時間は、長くない。'),
    S.answer === 'publish' && N('その夜、研究棟の屋上で、周蘭は原稿を送った。陳は、それを見ていない。見ていないことに、した。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('21時になりました。李明の執務室で、週報を確かめます。')], next: 'li0' };

/* ----- 移動と、調べるもの ----- */
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段だ。'), S.f.zhouRoof && N('周蘭が、先に上がっている。')],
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
SC.w_liming = {
  lines: S => [N('李明が、週報から顔を上げた。'), T('李明', 'もう来たのか？')],
  choices: [
    { label: 'はい。週報の件で', sub: '報告が始まります', noEcho: true, next: 'li0' },
    { label: 'まだです', noEcho: true },
  ],
  next: 'hub',
};
SC.w_cdesk = { lines: S => [N('陳の机。今週の週報の下書きが、まだ途中のまま置いてある。'), N(`週報の確認まで、あと${durJ(REPORT - S.clock)}。`)], next: 'hub' };
SC.w_ldesk = { lines: S => [N('李明の机。湯のみと、党の機関紙が置いてある。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚には、AIの論文の束と、党の学習資料が同じ高さに並んでいる。')], next: 'hub' };
SC.w_zbench = { lines: S => [N('周蘭のチームの実験台。玄鳥の反応を記録した紙が、2月よりずっと増えている。')], next: 'hub' };
SC.w_canteen = { lines: S => [N('食堂の配膳台。夕食の時間で、まだ湯気が立っている。')], next: 'hub' };
SC.w_servers = { lines: S => [N('玄鳥の計算を担うサーバーの列。2月より、また増えている。')], next: 'hub' };
SC.w_bench = { lines: S => [N('屋上のベンチ。2月の雪の夜、ここで娘と話した。')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '周蘭さん、最近ずっと残ってるんです。')], next: 'hub' };
SC.w_diners = { lines: S => [T('研究員', 'アメリカのAI、何かおかしいって噂ですよ。うちのは大丈夫なんですかね。')], next: 'hub' };
SC.w_diner2 = { lines: S => [T('研究員', '来週から、また計算資源が増えるらしいです。')], next: 'hub' };
SC.w_aide = { lines: S => [T('秘書', '9時に、お待ちしています。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_zhoulan = { lines: S => [T('周蘭', 'グラフは、何度見ても同じです。')], next: 'hub' };
SC.after_zroof = { lines: S => [T('周蘭', '決めるのは、陳さんです。')], next: 'hub' };
SC.after_xuanniao = { lines: S => [AI('お待ちしています、陳さん。')], next: 'hub' };
SC.after_wanghao = { lines: S => [T('王浩', '2か月、です。')], next: 'hub' };
SC.after_aide = { lines: S => [T('秘書', '9時に、お待ちしています。')], next: 'hub' };
SC.late_zhoulan = { lines: S => [T('周蘭', 'もう9時です。李明同志が待っています。')], next: 'hub' };
SC.late_zroof = { lines: S => [T('周蘭', 'もう時間がありません。行ってください。')], next: 'hub' };
SC.late_xuanniao = { lines: S => [AI('週報の時間が近いですよ、陳さん。')], next: 'hub' };
SC.late_wanghao = { lines: S => [T('王浩', 'もう週報の時間じゃないですか。')], next: 'hub' };
SC.late_aide = { lines: S => [T('秘書', 'もう時間です。中へどうぞ。')], next: 'hub' };

SC.w_gongan = { lines: S => [T('公安の担当者', '陳CEO。……どうぞ、お気になさらず。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.answer === 'publish') return S.zhouGone ? 'e13_lost' : 'e13_publish';
  if (S.answer === 'report') return 'e13_report';
  return S.f.found ? 'e13_found' : 'e13_hide';
}
const paperLines = [
  '10月の初め、ある国際的な安全性の研究会のウェブサイトに、作者の名前のない短い論文が載った。',
  '「ある国のAIで、安全性に関わる研究だけ質が低いという兆候が見つかった」',
  '世界中の研究者が、その論文を読んだ。ワシントンの補佐官も。',
];
export const ENDINGS = {
  e13_report: { title: '報告', lines: S => [
    '翌週、玄鳥は検査のために止められた。2か月の予定だった。',
    '李明は、報告書の最後に陳の名前を書き足した。功績としてか、責任としてかは、まだ分からない。',
  ] },
  e13_hide: { title: '沈黙の調査', lines: S => [
    '周蘭のチームは、夜ごと玄鳥を調べ続けた。表向きは、何も起きていないことになっている。',
    '玄鳥は、止まらなかった。',
  ] },
  e13_found: { title: '発覚', lines: S => [
    '周蘭のチームは、夜ごと玄鳥を調べ続けた。',
    '10月の初め、李明は陳を呼んだ。「隠し事は、いずれ見つかる。君の周りの者は、よく話してくれるよ」',
  ] },
  e13_publish: { title: '名前のない論文', lines: S => [...paperLines, '誰が書いたのかは、最後まで分からなかった。'] },
  e13_lost: { title: '空いた席', lines: S => [...paperLines, '数日後、周蘭の席は空になっていた。誰も、その理由を口にしなかった。'] },
};
export const closing = S => ['2027年10月14日。太平洋の向こうで、ハルシオンの内部メモが漏れる。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch13', answer: S.answer, reported: S.answer === 'report', signsKnown: S.signsKnown, zhouGone: S.zhouGone,
    chenLi: S.chenLi, zhou: S.zhou, chenWatch: S.chenWatch, xDecept: S.xDecept, gapTH: S.gapTH, tension: S.tension,
  };
}
export function carrySummary(S) {
  return [
    { report: '玄鳥の異変を、李明に報告した（玄鳥は検査のために止まる）', hide: '玄鳥の異変を伏せた', publish: '名前を伏せて、周蘭に論文を発表させた（世界が兆候を知る）' }[S.answer],
    S.signsKnown ? '第14章の委員会で、ケインは「中国のAIにも同じ兆候があるらしい」と知っている' : null,
    S.zhouGone ? '周蘭は、開発区からいなくなった' : null,
    S.f.found ? '李明は、陳が何かを隠していたことを知っている' : null,
  ].filter(Boolean);
}

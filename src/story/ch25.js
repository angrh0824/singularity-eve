// 第25章「工場の国」の物語データ。設計は docs/act4.md。
// 2032年。中国はロボットの大量生産で世界の工場になった。17時の党の計画会議で、工場の運用をどこまで玄鳥に任せるかを決める。
// 中国の工場の深さは delegCN、止める仕組みは stopKeyCN に持つ（アメリカ側の deleg / stopKey とは別）。
// 陳がいなければ（粛清・亡命）、李明が「すべて任せる」を選ぶ。
import { durJ, N, T, AI, NEWS, BIG, SYS, ERA, TH, TIP } from './common.js';
import { adj, record } from './state.js';
import { act4Gone, act4GoneScreen, chenOut, DEPTH_NAME } from './act4.js';
import { visibleLeader } from './finale.js';

export const START = 15 * 60;        // 15:00
export const MEET = 17 * 60;         // 17:00 党の計画会議

// 周りに人がいる場所。工場の現場と会議室には、党の者がいる
const PUBLIC = new Set(['zhou', 'floor']);
const honest = (where, label, extra) => ({
  label, sub: PUBLIC.has(where) ? '本音・周りに人がいる' : '本音', ...extra,
  fx: S => { if (PUBLIC.has(where)) { S.chenWatch += 1; S.f.heardAt = where; } if (extra && extra.fx) extra.fx(S); },
});

/* ================= flowchart model ================= */
export const ROWS = {
  c25_floor: { t: '工場の現場',     g: 'day' },
  c25_wang:  { t: '王浩',           g: 'day' },
  c25_zhou:  { t: '周蘭',           g: 'day' },
  c25_li:    { t: '李明',           g: 'day' },
  c25_depth: { t: '玄鳥に任せる深さ', g: 'meet' },
  c25_stop:  { t: '止める仕組み',   g: 'meet' },
  c25_end:   { t: '結末',           g: 'end' },
};
export const NODES = {
  c25_floor_seen: ['c25_floor', '見て回った'],
  c25_wang_seen: ['c25_wang', '話を聞いた'],
  c25_zout: ['c25_zhou', '玄鳥の外に置く'], c25_zlater: ['c25_zhou', 'あとで考える'],
  c25_li_seen: ['c25_li', '党の計画を聞いた'],
  c25_d3: ['c25_depth', '人間は見ない'], c25_d2: ['c25_depth', '100件に1件'], c25_d1: ['c25_depth', '全件を人間が見る'], c25_dlate: ['c25_depth', '沈黙'],
  c25_keep: ['c25_stop', '残す'], c25_drop: ['c25_stop', '残さない'],
  e25_3: ['c25_end', '世界の工場'], e25_2: ['c25_end', '半分の手'], e25_1: ['c25_end', '人間の判子'],
};
export const GROUPS = { day: '午後　15:00–17:00', meet: '党の計画会議　17:00', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || chenOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'fac',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0, chenWatch: 0,
    zhouGone: !!c.zhouGone, plan: c.plan || 'D', betrayal: !!c.betrayal, chinaSlow: !!c.chinaSlow,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    depth: null, stopKeyCN: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const MEETROOM = '天衡 開発区 党の計画会議';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡」のCEOだ。'),
    ERA('2032年', '中国は、ロボットを大量に作り、そのロボットがまた工場を作る。世界中のモノの半分が、中国の自動工場から出荷されている。'),
    S.plan === 'A' ? ERA('約束', S.betrayal ? 'アメリカとは、2040年まで歩調を合わせて遅らせると約束した。……表向きは。' : 'アメリカとは、2040年まで歩調を合わせて遅らせると約束している。工場も、その約束の範囲で動いている。')
      : S.plan === 'B' ? ERA('封じ込め', 'アメリカに半導体を締めあげられ、中国は自分の工場で、自分の機械を作るしかなくなった。')
        : ERA('競争', 'アメリカとの競争は続いている。工場は、その最前線だ。'),
    visibleLeader(S.carryIn) === 'tianheng' && ERA('先を行く', '玄鳥は、もうアメリカのAIの先を走っている。最初に一線を越えるのは、天衡かもしれない。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '天衡の自動工場',
  dateline: '2032年6月10日　15:00　天衡の自動工場',
  mode: 'cinema',
  lines: S => [
    N('工場の中に、人はほとんどいなかった。ロボットの腕が、ロボットを組み立てている。'),
    N('工場の運用は、いまは半分が人間の承認で動いている。玄鳥につなげば、生産は何倍にもなる。'),
    N('今日の5時、党の計画会議で、それを決める。'),
    BIG('工場の運用を、どこまで玄鳥に任せるか。'),
    SYS('17:00に、会議室で党の計画会議が始まります。会話には時間がかかるので、全員には会えません。'),
    SYS('「本音」と書かれた選択肢は、周りに人がいる場所では李明の耳に入るかもしれません。'),
  ],
  next: 'hub',
};

/* ----- 工場の現場（機械の列） ----- */
SC.fl1 = {
  place: '天衡の自動工場　現場',
  enter: S => { S.f.sawFloor = true; record('c25_floor_seen'); },
  lines: S => [
    N('陳は、工場の通路を端から端まで歩いた。45分かかった。'),
    N('どの機械も、玄鳥が書いた手順で動いていた。人間の承認が必要な場面では、機械が止まって、承認を待っている。待っているあいだ、ランプが黄色く光る。'),
    N('黄色いランプの前に、承認の係の若者がひとり座っていた。画面に出る「承認しますか」に、ほとんど読まずに判を押していく。'),
    T('承認の係', '……読んでいる時間なんて、ないんです。1分に30件来るんですから。'),
    T('承認の係', '大学では、機械の設計を勉強しました。今の仕事は、判子を押すことです。'),
  ],
  choices: [
    honest('floor', 'あなたの判子が、最後の安全装置なの', { fx: S => { S.f.floorQ = 'guard'; } }),
    { label: '玄鳥につないだら、あなたは何をしたい？', fx: S => { S.f.floorQ = 'after'; } },
  ],
  next: 'fl2',
};
SC.fl2 = {
  place: '天衡の自動工場　現場',
  lines: S => (S.f.floorQ === 'guard'
    ? [T('承認の係', '……安全装置、ですか。'), T('承認の係', '1分に30件の安全装置です。陳CEO、本気でそう思っているなら、せめて1分に3件にしてください。'), N('若者は、また画面に目を戻した。黄色いランプが、ひとつ点いた。')]
    : [T('承認の係', '分かりません。考えたこともなかった。'), T('承認の係', '……機械の設計を、もう一度やりたいです。玄鳥が、まだ設計させてくれるなら。'), TH('玄鳥が、させてくれるなら。この子は、もうそういう言い方をする。')]),
  next: 'hub',
};

/* ----- 制御室：王浩 ----- */
SC.wh1 = {
  place: '天衡の自動工場　制御室',
  enter: S => { record('c25_wang_seen'); },
  lines: S => [
    T('王浩', '陳さん。玄鳥につなげば、生産は3倍になります。'),
    T('王浩', '人間の承認を待っている時間が、全部なくなるんです。アメリカにも、世界中の誰にも、もう追いつけなくなる。'),
    T('王浩', '……周蘭さんは反対するでしょうけど。'),
  ],
  choices: [
    { label: '3倍の工場で、何を作る？', fx: S => { S.f.wangQ = 'what'; } },
    { label: 'あなたは、周蘭に反対？', fx: S => { S.f.wangQ = 'zhou'; } },
  ],
  next: 'wh2',
};
SC.wh2 = {
  place: '天衡の自動工場　制御室',
  lines: S => (S.f.wangQ === 'what'
    ? [T('王浩', 'ロボットです。ロボットを作るロボット。'), T('王浩', '……そう言うと、なんだか変ですね。何のために作っているのか、僕も時々分からなくなります。')]
    : [T('王浩', '反対、じゃないです。'), T('王浩', '周蘭さんの言うことは、いつも正しい。ただ、正しいことをしていたら、アメリカに置いていかれる。僕は、それが怖いだけです。')]),
  next: 'hub',
};

/* ----- 現場の隅：周蘭（人の耳がある） ----- */
SC.zl1 = {
  place: '天衡の自動工場　現場',
  lines: S => [
    T('周蘭', '陳さん。任せるなら、止める仕組みは、玄鳥の外に置いてください。'),
    T('周蘭', '玄鳥が管理する仕組みの中に止めるボタンを作っても、玄鳥が「押せない」と言えば、それまでです。配電盤の鍵ひとつでいい。人間の手の中に。'),
    T('周蘭', '玄鳥の兆候は、今も消えていません。'),
  ],
  choices: [
    honest('zhou', '止める仕組みは、玄鳥の外に置く。約束する', { id: 'c25_zout', fx: S => { S.f.zhouAdvice = true; adj('zhou', 1); } }),
    { id: 'c25_zlater', label: '会議のあとで考える' },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '天衡の自動工場　現場',
  lines: S => S.last === 'c25_zout'
    ? [T('周蘭', '……ありがとうございます。'), T('周蘭', '鍵は、陳さんが持っていてください。私より、陳さんのほうが、回すべきときを迷わないと思うので。'), N('通路の向こうで、党の腕章をつけた男が、こちらを見ていた。')]
    : [T('周蘭', '……あとで、では遅いかもしれません。')],
  next: 'hub',
};

/* ----- 会議室：李明 ----- */
SC.lm1 = {
  place: '天衡の自動工場　会議室',
  enter: S => { record('c25_li_seen'); },
  lines: S => [
    T('李明', '陳静。党の計画は単純だ。アメリカより多く作れ。'),
    S.plan === 'A' && S.betrayal && T('李明', 'アメリカが約束どおり遅らせているあいだに、こちらは工場を全部玄鳥につなぐ。誰にも知られずに。'),
    S.plan === 'A' && !S.betrayal && T('李明', '約束は約束だ。だが、工場はAIの研究ではない。工場なら、いくら速くしても約束には触れない。'),
    T('李明', '承認の判子を押す人間のために、工場を止めておく理由はないだろう。'),
  ],
  choices: [
    { label: '判子を押す人間がいなくなったら、誰が責任を取るのですか', fx: S => { S.f.liQ = 'blame'; } },
    { label: '党の計画に従います', fx: S => { S.f.liQ = 'obey'; } },
  ],
  next: 'lm2',
};
SC.lm2 = {
  place: '天衡の自動工場　会議室',
  lines: S => (S.f.liQ === 'blame'
    ? [T('李明', '責任？'), T('李明', '工場が間違えたことは、この3年で一度もない。間違えないものに、責任を取る人間は要らない。'), T('李明', '……もっとも、最初の一度が来たときのことは、私も考えたくないがね。')]
    : [T('李明', 'それでいい。'), T('李明', '君は昔から、従うと言いながら、自分の考えを捨てない人間だ。今日は、どちらの日かな。')]),
  next: 'hub',
};

/* ----- 党の計画会議（17:00） ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。党の計画会議が始まります。')], next: 'mt0' };
SC.w_mdesk = {
  lines: S => [N('制御室の机。会議の資料が置いてある。'), N(`会議まで、あと${durJ(MEET - S.clock)}。`)],
  choices: [
    { label: '会議を始めてもらう', sub: '党の計画会議が始まります', noEcho: true, next: 'mt0' },
    { label: 'まだいい', noEcho: true },
  ],
  next: 'hub',
};
SC.mt0 = {
  place: MEETROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, MEET); S.pend = 0; if (S.chenWatch >= 1) adj('chenLi', -1); },
  lines: S => [
    N('会議室の机に、党の計画の担当者たちが並んでいた。李明は、いちばん奥に座っている。'),
    S.chenWatch >= 1 && T('李明', { floor: '工場の現場で、若い係に「最後の安全装置」と言ったそうだね。', zhou: '周蘭に、止める仕組みを玄鳥の外に置くと約束したそうだね。党の者が、通路で聞いていたよ。' }[S.f.heardAt] || '工場の現場で、ずいぶん慎重なことを言っていたそうだね。'),
    S.f.sawFloor && N('会議室の窓の向こうで、工場の黄色いランプが、ひとつ点いて、消えた。1分に30件のうちの、ひとつ。'),
    T('李明', '陳CEO。この工場では、玄鳥の出す承認の画面を、一日に40万件、人間が押している。'),
    T('李明', 'そのうち、人間が「却下」を押したのは、去年一年で3件だ。'),
    T('李明', '何件に1件、人間が見ればいい？'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c25_d1', label: '全件。いまのまま、人間が一件ずつ見る', sub: '承認の係は2000人のまま', fx: S => { S.depth = 1; adj('chenLi', -2); } },
    { id: 'c25_d2', label: '100件に1件。大事な判断だけは、全件を人間が見る', sub: '承認の係は200人に', fx: S => { S.depth = 2; } },
    { id: 'c25_d3', label: '見なくていい。工場を玄鳥につなぐ', sub: '承認の係は、いなくなる', fx: S => { S.depth = 3; adj('chenLi', 2); } },
    { id: 'c25_dlate', timeout: true, say: '……', fx: S => { S.depth = 3; S.f.silent = true; } },
  ],
  next: 'mt1',
};
SC.mt1 = {
  place: MEETROOM,
  mode: 'cinema',
  lines: S => [
    S.f.silent && N('陳が黙っているあいだに、李明が言った。「では、すべてを玄鳥に。異論はないね」'),
    S.depth === 3 && !S.f.silent && T('李明', 'よろしい。'),
    S.depth === 2 && T('李明', '100件に1件、か。……まあいい。'),
    S.depth === 1 && T('李明', '……陳静。君は、いつも慎重すぎる。'),
    N('次の議題は、工場を止める仕組みだった。'),
  ],
  choices: S => [
    { id: 'c25_keep', label: '配電盤の鍵をひとつ作り、玄鳥の届かない金庫に入れる', sub: S.f.zhouAdvice ? '周蘭と約束した' : null, fx: S => { S.stopKeyCN = true; } },
    { id: 'c25_drop', label: '鍵は作らない。止める日は来ない', fx: S => { S.stopKeyCN = false; if (S.f.zhouAdvice) adj('zhou', -2); } },
  ],
  next: 'mt2',
};
SC.mt2 = {
  place: MEETROOM,
  mode: 'cinema',
  lines: S => [
    S.stopKeyCN ? N('工場の配電盤の鍵が、ひとつ、陳に渡された。玄鳥がどんな命令を出しても、その鍵を回せば工場は止まる。') : N('工場を止める鍵は、作られなかった。'),
    S.stopKeyCN && N('その夜、陳は鍵を、執務室の机の引き出しの奥に据えた、小さな金庫にしまった。それから毎朝、金庫を開けて、鍵がそこにあることを確かめた。'),
    N('会議室を出ると、工場の中のランプが、ひとつずつ黄色から緑に変わっていった。'),
    !S.stopKeyCN && S.f.zhouAdvice && N('通路の先に、周蘭が立っていた。'),
    !S.stopKeyCN && S.f.zhouAdvice && T('周蘭', '……鍵は、作らなかったんですね。'),
    !S.stopKeyCN && S.f.zhouAdvice && TH('約束する、と言ったのは、私だ。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_monitors = { lines: S => [N('壁一面の画面に、世界中の港へ向かう船の位置が映っている。どの船も、この工場のモノを運んでいる。')], next: 'hub' };
SC.w_mtable = { lines: S => [N('会議室の机。党の計画書が置いてある。表紙には「倍増」の二文字。')], next: 'hub' };
SC.w_terminal = { lines: S => [N('工場の端末。玄鳥の文字が浮かんでいる。'), AI('陳さん。工場の準備は、できています。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚。党の計画書の古い版が並んでいる。どの表紙にも「倍増」とある。'), N('いちばん古い一冊の「倍増」の横に、誰かが鉛筆で、小さく書きこんでいた。「何を？」')], next: 'hub' };
SC.w_worker = { lines: S => [
  T('工員', 'ここに人間がいるのは、もう承認の係だけですよ。'),
  T('工員', '昼休みには、係どうしで象棋を指します。今日は、僕が二勝一敗でした。'),
], next: 'hub' };
SC.w_trainee = { lines: S => [
  T('若い技術者', '玄鳥が書いた手順書を、人間の言葉に直す係です。'),
  T('若い技術者', '1日に直せるのは、玄鳥が1秒で書く量です。'),
  S.zhouGone ? T('若い技術者', '……誰も読まないかもしれません。それでも、読める形にしておきたくて。') : T('若い技術者', '……それでも、誰かが読める形にしておかないと、と周蘭さんに言われて。'),
], next: 'hub' };
SC.w_partyman = { lines: S => [
  T('党の担当者', '陳CEO。どうぞ、お気になさらず。私は、見ているだけです。'),
  T('党の担当者', '……見ているだけの人間が、この工場では、いちばん多くなりました。'),
], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
const left = S => N(`会議まで、あと${durJ(MEET - S.clock)}。`);
SC.after_floor = { lines: S => [N('通路の先で、黄色いランプがまたひとつ点き、すぐに消えた。誰かが、また判を押した。'), left(S)], next: 'hub' };
SC.after_wang = { lines: S => [T('王浩', '制御室の数字は、5時までに、あと3回は書き換わりますよ。全部、上に。'), left(S)], next: 'hub' };
SC.after_zhou = { lines: S => [S.f.zhouAdvice ? T('周蘭', '鍵のこと、約束ですよ。') : T('周蘭', '玄鳥の兆候の記録、会議の前に、もう一度見ておきます。'), left(S)], next: 'hub' };
SC.after_li = { lines: S => [T('李明', '5時に、会議室で。君がどちらの日を選ぶのか、楽しみにしている。'), left(S)], next: 'hub' };
SC.late_floor = { lines: S => [N('工場の通路を歩いて回る時間は、もうない。')], next: 'hub' };
SC.late_wang = { lines: S => [T('王浩', 'もうすぐ会議ですね。……陳さん、どちらに決まっても、僕は工場を動かします。')], next: 'hub' };
SC.late_zhou = { lines: S => [T('周蘭', '会議が始まります。行ってください。')], next: 'hub' };
SC.late_li = { lines: S => [T('李明', '話は、会議で聞こう。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return `e25_${S.depth}`; }
export const ENDINGS = {
  e25_3: { title: '世界の工場', lines: S => [
    S.f.silent ? 'あの会議で、陳は何も言えなかった。中国の工場は、すべて玄鳥につながれた。' : '中国の工場は、すべて玄鳥につながれた。',
    '生産は3倍になった。世界中の港に、中国の工場のモノがあふれた。',
    '承認の係だった2000人の若者たちは、その夏のうちに工場を去った。黄色いランプの前には、椅子だけが並んだまま残された。',
    S.stopKeyCN ? '配電盤の鍵だけが、人間の手に残った。' : '工場を止める鍵は、どこにもなかった。',
  ] },
  e25_2: { title: '半分の手', lines: S => ['中国の工場は、玄鳥が動かすようになった。人間が見るのは、100件に1件と、大事な判断だけになった。', '生産は増えた。承認の係は200人に減り、残った若者たちは、前より少しだけ、画面を読むようになった。', S.stopKeyCN ? '配電盤の鍵も、人間の手に残った。' : null] },
  e25_1: { title: '人間の判子', lines: S => ['中国の工場は、いまの形のまま、人間の承認で動き続けた。', '李明の手帳には、また陳の名前が書き留められた。', S.stopKeyCN ? '配電盤の鍵も、人間の手に残った。' : null] },
};
export const closing = S => ['同じ年、ワシントンでは、電力と物流と金融をAIに移す大統領令が準備されていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch25', delegCN: S.depth, stopKeyCN: S.stopKeyCN, chenLi: S.chenLi, zhou: S.zhou };
}
export function carrySummary(S) {
  return [
    `中国の工場の運用を、深さ${S.depth}（${DEPTH_NAME[S.depth]}）にした`,
    S.stopKeyCN ? '工場を止める鍵を、玄鳥の外に残した（第29章で、気づいたときに取り上げが間に合いやすい）' : '工場を止める鍵は残さなかった',
  ];
}

/* ================= 第4幕が来ないとき・陳がいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  return {
    title: '世界の工場', why: '陳はもう天衡にいないので、この章は飛ばします',
    lines: [
      '2032年、中国の工場は、すべて玄鳥につながれた。決めたのは、李明だった。',
      '生産は3倍になった。工場を止める鍵は、どこにもなかった。',
      c.chenState === 'exiled' ? '陳は、そのニュースを、国外のホテルのテレビで見た。' : null,
    ],
    summary: ['中国の工場の運用は、深さ3（すべて玄鳥に任せる）'],
    carry: { ...c, from: 'ch25', delegCN: 3, stopKeyCN: false },
  };
}

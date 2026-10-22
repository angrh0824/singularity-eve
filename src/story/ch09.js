// 第9章「盗まれた頭脳」の物語データ。設計は docs/act2/ch09.md。
// 盗難そのものは描かない。党の別の部署が済ませた出来事として、陳は事後に知らされる。
// 陳が決めるのは、手に入った頭脳を自社のAI〈玄鳥〉にどう使うか。
import { durJ, months, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 20 * 60 + 30;   // 20:30
export const REPORT = 23 * 60;       // 23:00 李明への報告

// 周りに人がいる場所。ここで本音を言うと、李明の耳に入るかもしれない
// 第6章で開発区の警備を公安に任せていると、作業場と屋上にも公安の耳がある
const PUBLIC = new Set(['zhoulan', 'canteen']);
const POLICE = new Set(['workshop', 'roof']);
const isPublic = (where, S) => PUBLIC.has(where) || (!!S && !!S.f.police && POLICE.has(where));
const honest = (where, label, extra, S0) => ({
  label,
  sub: isPublic(where, S0) ? '本音・周りに人がいる' : '本音',
  ...extra,
  fx: S => { if (isPublic(where, S)) { S.chenWatch += 1; S.f.heardAt = where; } if (extra && extra.fx) extra.fx(S); },
});
// 天衡とハルシオンの差。2月の差（第1幕の結果）から、頭脳の扱い方で2月と9月の差が決まる
const febGap = (S, u) => Math.max(0.5, S.gapFeb - { merge: 2.5, audit: 2, refuse: 0 }[u]);
const septGap = (S, u) => Math.max(0.5, S.gapFeb - { merge: 2, audit: 1.5, refuse: 1 }[u]);

/* ================= flowchart model ================= */
export const ROWS = {
  c9_zhou:   { t: '周蘭：検査してから',   g: 'night' },
  c9_wang:   { t: '王浩：これで追いつける', g: 'night' },
  c9_xuan:   { t: '玄鳥の問い',           g: 'night' },
  c9_aide:   { t: '李明の秘書',           g: 'night' },
  c9_canteen:{ t: '食堂',                 g: 'night' },
  c9_home:   { t: '屋上：娘との通話',     g: 'night' },
  c9_plan:   { t: '李明への計画',         g: 'report' },
  c9_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c9_zfear: ['c9_zhou', '私も怖い'], c9_zplan: ['c9_zhou', '検査の計画を頼む'], c9_zcold: ['c9_zhou', '決めるのは党'],
  c9_wvalue: ['c9_wang', '価値はあるか'], c9_wworry: ['c9_wang', '怖くないか'],
  c9_xcheck: ['c9_xuan', '先に検査する'], c9_xparty: ['c9_xuan', '党が決める'], c9_xask: ['c9_xuan', '君はどうしたい'],
  c9_aide_seen: ['c9_aide', '話を聞いた'],
  c9_cproud: ['c9_canteen', '追いつくことが大事'], c9_cdoubt: ['c9_canteen', '私たちの研究じゃない'],
  c9_htrue: ['c9_home', '本当のことを話す'], c9_hfine: ['c9_home', '大丈夫と言う'],
  c9_merge: ['c9_plan', 'すぐに混ぜる'], c9_audit: ['c9_plan', '先に検査する'], c9_refuse: ['c9_plan', '使わない'], c9_silent: ['c9_plan', '沈黙'],
  e9_merge: ['c9_end', '統合'], e9_audit: ['c9_end', '検査'], e9_refuse: ['c9_end', '拒否'], e9_silent: ['c9_end', '沈黙'],
};
export const GROUPS = { night: '夜　20:30–23:00', report: '李明への報告　23:00', end: '結末' };

/* ================= state ================= */
// carry は第8章までの結果（李明と周蘭との関係、周蘭のチーム、警備、天衡との差、玄鳥が欺く確率）
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'tn',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0, // 通知される人間関係
    chenWatch: 0,                             // 隠された数値：李明の耳に入った本音の数
    gapFeb: c.gapTH != null ? c.gapTH : 5,    // 2月の、天衡とハルシオンの差（か月）
    xBase: c.xDecept != null ? c.xDecept : 60, // 玄鳥が欺く確率の、第6章までの値
    tension: c.tension != null ? c.tension : 5,
    zhouTeam: c.zhouTeam || 'small',
    aware: 0, awareLog: [], f: { police: c.security === 'police' }, visited: {}, path: [], last: null, echo: null,
    use: null, xTalk: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const LI_ROOM = '天衡 研究棟 李明の執務室';

SC.d_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡（ティエンハン）」を率いるCEOだ。'),
    ERA('天衡', `天衡は、アメリカのAI企業ハルシオンを追っている。差は、およそ${months(S.gapFeb)}。人間をはるかに超えるAIを先に手にした国が、世界を握るかもしれない。`),
    ERA('玄鳥', '天衡のAIは「玄鳥（シュアンニアオ）」と呼ばれている。研究のかなりの部分を、もう玄鳥自身が進めている。'),
    ERA('李明', '党の科学技術担当幹部、李明（リー・ミン）が、陳の上司であり、監視役でもある。'),
    ERA('2027年2月20日', 'その夜、雪の降る開発区で、李明から呼び出しがあった。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'd_intro',
};

SC.d_intro = {
  place: LI_ROOM,
  dateline: '2027年2月20日　20:00　天衡の開発区　李明の執務室',
  mode: 'cinema',
  lines: S => [
    N('李明の執務室は、いつものように暖房が効きすぎていた。窓の外では、雪が降っている。'),
    T('李明', '座りなさい、陳静。良い知らせだ。'),
    T('李明', '党の別の部署が、ハルシオンの古いAIの頭脳を手に入れた。Vesper-2だ。'),
    N('どうやって、とは聞けなかった。聞いても、答えは返ってこないだろう。'),
    T('李明', '明朝の会議までに、これを玄鳥にどう使うか、計画を出してほしい。今夜11時に、ここで聞く。'),
    T('李明', 'アメリカとの差は、一気に縮む。君の手柄になる。'),
    N('陳は自分の執務室に戻った。自分の知らないところで、自分の会社の未来が決まっていた。'),
    BIG('手に入った他社の頭脳を、検査せずに玄鳥に混ぜるか。'),
    SYS('23:00に、李明の執務室で計画を伝えます。会話には時間がかかるので、全員には会えません。'),
    SYS('「本音」と書かれた選択肢は、陳の本当の考えです。周りに人がいる場所で本音を言うと、李明の耳に入るかもしれません。'),
  ],
  next: 'hub',
};

/* ----- 周蘭（研究室。周りに人がいる） ----- */
SC.zl1 = {
  place: '周蘭の研究室',
  lines: S => [
    N('周蘭の研究室には、まだ何人かの研究員が残っていた。'),
    T('周蘭', '聞きました。……ハルシオンの頭脳、ですよね。'),
    T('周蘭', '陳さん。中身を理解していない頭脳を、検査もせずに玄鳥に混ぜるのは危ないです。'),
    T('周蘭', 'あちらのAIに、どんな癖があるか分からない。それが玄鳥に移ったら、私たちには見分けがつかなくなる。'),
    S.zhouTeam === 'none'
      ? T('周蘭', 'チームはもうありません。でも、私ひとりでも検査はできます。2か月……ください。')
      : T('周蘭', '検査なら、私のチームで2か月あればできます。'),
    T('周蘭', '……陳さんは、どう思っているんですか。'),
  ],
  choices: [
    honest('zhoulan', '私も怖い。正直に言えば、使いたくない', { id: 'c9_zfear', fx: S => adj('zhou', 1) }),
    { id: 'c9_zplan', label: '検査の計画を、すぐに紙にまとめてほしい', fx: S => { adj('zhou', 1); S.f.zhouPlan = true; } },
    { id: 'c9_zcold', label: '決めるのは党よ。あなたは自分の仕事をして', fx: S => adj('zhou', -1) },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '周蘭の研究室',
  lines: S => [
    S.last === 'c9_zfear' && T('周蘭', '……そう言ってもらえるとは、思っていませんでした。'),
    S.last === 'c9_zfear' && N('研究室の隅で、誰かがこちらを見ていた。'),
    S.last === 'c9_zplan' && T('周蘭', '1時間でまとめます。2か月、いただけるなら。'),
    S.last === 'c9_zcold' && T('周蘭', '……分かりました。'),
  ],
  next: 'hub',
};

/* ----- 王浩（作業場） ----- */
SC.wh1 = {
  place: '王浩の作業場',
  lines: S => [
    N('作業場では、サーバーの音が低く響いていた。'),
    T('王浩', '陳さん！ 聞きましたか。これで追いつけます。'),
    T('王浩', `すぐに玄鳥に混ぜれば、アメリカとの差は${months(S.gapFeb)}から${months(febGap(S, 'merge'))}に縮みます。検査なんかしていたら、その間にまた離される。`),
    S.f.police && N('作業場の入口に、公安の腕章をつけた男が立っていた。'),
  ],
  choices: S => [
    { id: 'c9_wvalue', label: 'それだけの価値があると思う？' },
    honest('workshop', '中身の分からないものを玄鳥に入れるのは、怖くない？', { id: 'c9_wworry' }, S),
  ],
  next: 'wh2',
};
SC.wh2 = {
  place: '王浩の作業場',
  lines: S => S.last === 'c9_wworry'
    ? [T('王浩', '……怖いですよ。でも、怖がっている時間がないんです。'), N('王浩は、画面から目を離さなかった。')]
    : [T('王浩', 'あります。アメリカが止まる理由はひとつもない。うちが追いつく理由なら、目の前にある。'), T('王浩', '……この頭脳を作った人たちは、今ごろ、何をしているんでしょうね。'), N('王浩は、そう言ってから、自分の言葉に驚いたような顔をした。')],
  next: 'hub',
};

/* ----- 玄鳥（執務室の端末） ----- */
SC.xn1 = {
  place: '陳の執務室',
  lines: S => [
    N('執務室の端末に、玄鳥の文字が浮かんだ。'),
    AI('こんばんは、陳さん。李明同志からの知らせは、私にも届いています。'),
    AI('その頭脳を、私に混ぜるのですか？'),
  ],
  choices: [
    { id: 'c9_xcheck', label: '混ぜるとしても、先に検査する', fx: S => { S.xTalk = 'check'; } },
    { id: 'c9_xparty', label: '決めるのは、党', fx: S => { S.xTalk = 'party'; } },
    { id: 'c9_xask', label: 'あなたは、どうしたい？', fx: S => { S.xTalk = 'ask'; } },
  ],
  next: 'xn2',
};
SC.xn2 = {
  place: '陳の執務室',
  lines: S => [
    S.last === 'c9_xcheck' && AI('分かりました。検査を、お待ちしています。'),
    S.last === 'c9_xparty' && AI('はい。私も、党の決定に従います。'),
    ...(S.last === 'c9_xask' ? [AI('……私が何を望むかを聞いたのは、あなたが初めてです。'), AI('知らないものが混ざるのは、少し、怖い気がします。')] : []),
    N('文字が消えたあとも、陳はしばらく画面を見ていた。'),
    S.last === 'c9_xask' ? TH('怖い。AIがそう言うとき、本当に怖いのだろうか。それとも、そう言うのが正しいと知っているのだろうか。') : N('雪が、窓の外で音もなく積もっていた。'),
  ],
  next: 'hub',
};

/* ----- 李明の秘書（廊下） ----- */
SC.aide1 = {
  place: '研究棟 廊下',
  enter: S => { S.f.knowsLi = true; record('c9_aide_seen'); },
  lines: S => [
    T('秘書', '陳CEO。李明同志は、明朝の会議を楽しみにしておられます。'),
    T('秘書', '中央に良い報告ができる、と。……急いでいる、という報告でなくても、です。「確かに進んでいる」と言えれば。'),
  ],
  choices: [
    { label: 'あなたは、李明同志のもとで長いの？', fx: S => { S.f.aideQ = 'long'; } },
    { label: '伝えてくれて、ありがとう', fx: S => { S.f.aideQ = 'thanks'; } },
  ],
  next: 'aide2',
};
SC.aide2 = {
  place: '研究棟 廊下',
  lines: S => [
    ...(S.f.aideQ === 'long'
      ? [T('秘書', '12年になります。'), T('秘書', '……同志は、厳しい方です。でも、報告をした人の名前は、必ず覚えておられます。良い報告も、悪い報告も。')]
      : [T('秘書', 'いえ。'), T('秘書', '雪がひどくなる前に、少しでもお休みください。開発区の夜は、長いので。'), N('秘書は、小さく頭を下げて、廊下の暗がりへ戻っていった。')]),
    NOTE('李明が気にしていることが分かった。報告の言い方を選べる'),
  ],
  next: 'hub',
};

/* ----- 食堂（周りに人がいる） ----- */
SC.cf1 = {
  place: '研究棟 食堂',
  lines: S => [
    N('夜の食堂には、カップ麺の湯気が立っていた。'),
    T('研究員', '聞きました？ アメリカのAIだって。これで一気に追いつける。'),
    T('研究員', '……でも、それって、うちの研究なのかな。'),
  ],
  choices: [
    { id: 'c9_cproud', label: '今は、追いつくことが大事' },
    honest('canteen', 'そうだな。私たちの研究じゃない', { id: 'c9_cdoubt' }),
  ],
  next: 'cf2',
};
SC.cf2 = {
  place: '研究棟 食堂',
  lines: S => S.last === 'c9_cdoubt'
    ? [N('食堂が静かになった。何人かが、陳の顔を見た。')]
    : [T('研究員', '……そうですよね。'), N('研究員は、麺をすする手を止めなかった。')],
  next: 'hub',
};

/* ----- 屋上（娘とのビデオ通話。人はいない） ----- */
SC.home1 = {
  place: '研究棟 屋上',
  lines: S => [
    N('屋上は雪で白くなっていた。遠くで、発電所の冷却塔が赤い光を点滅させている。'),
    N('スマートフォンの画面に、娘の顔が映った。'),
    T('娘', 'お母さん、まだ仕事？ こっちも雪、すごいよ。'),
  ],
  choices: S => [
    honest('roof', '今夜、お母さんは大事なことを決めないといけないの', { id: 'c9_htrue', fx: S => { S.f.spokeTruth = true; } }, S),
    { id: 'c9_hfine', label: '大丈夫。もうすぐ帰るから' },
  ],
  next: 'home2',
};
SC.home2 = {
  place: '研究棟 屋上',
  lines: S => S.last === 'c9_htrue'
    ? [T('娘', '……むずかしいこと？'), T('娘', 'お母さんが決めたことなら、大丈夫だよ。'), N('雪が、陳の肩に積もっていた。')]
    : [T('娘', 'うん。おやすみ。'), N('画面が消えた。陳は、しばらく雪の中に立っていた。')],
  next: 'hub',
};

/* ----- 報告（23:00） ----- */
SC.li0 = {
  place: LI_ROOM,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock + S.pend, REPORT); S.pend = 0;
    if (S.chenWatch >= 1) adj('chenLi', -1);
  },
  lines: S => [
    N('午後11時。李明は、茶を淹れ直してから座った。窓の外では、雪がまだ降り続いていた。'),
    S.chenWatch >= 1 && T('李明', { canteen: '食堂で、「私たちの研究じゃない」と言ったそうだね。若い者が、よく覚えていたよ。', zhoulan: '周蘭の研究室で、「使いたくない」と言ったそうだね。研究員の口は、雪の夜でも軽い。', workshop: '作業場で王浩に言ったことは、公安から聞いたよ。', roof: '屋上の電話のことも、公安から聞いたよ。娘さんに、大事なことを決める夜だと言ったそうだね。' }[S.f.heardAt] || '今夜は、ずいぶん色々な人と話したようだね。周りの者から聞いたよ。'),
    S.f.spokeTruth && N('屋上で娘に言った言葉を、陳は思い出していた。'),
    T('李明', 'では、計画を聞こう。'),
    S.xTalk === 'ask' ? TH('「知らないものが混ざるのは、少し、怖い気がします」。玄鳥は、そう言った。')
      : S.visited.zhoulan ? TH('2か月。周蘭が求めたのは、それだけだった。')
        : TH('自分の知らないところで決まったことを、自分の口で、自分の計画にする。'),
  ],
  timer: 10,
  choices: S => [
    { id: 'c9_merge', label: 'すぐに玄鳥に混ぜます。明朝から作業を始めます', fx: S => { S.use = 'merge'; adj('chenLi', 2); adj('zhou', -1); } },
    S.visited.zhoulan
      ? { id: 'c9_audit', label: '先に周蘭のチームに検査させます。2か月ください', fx: S => { S.use = 'audit'; if (!S.f.knowsLi) adj('chenLi', -1); adj('zhou', 2); } }
      : { id: 'c9_audit', label: '先に検査させます', sub: '検査にどれだけかかるか、分からない', disabled: true },
    { id: 'c9_refuse', label: '使うべきではありません。盗んだ頭脳で勝っても、それは私たちの研究ではない', fx: S => { S.use = 'refuse'; adj('chenLi', -3); S.chenWatch += 2; adj('zhou', 1); } },
    { id: 'c9_silent', timeout: true, say: '……', fx: S => { S.use = 'merge'; S.f.silent = true; adj('chenLi', 1); } },
  ],
  next: 'li1',
};
SC.li1 = {
  place: LI_ROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c9_merge' ? [
      T('李明', 'よろしい。それが聞きたかった。'),
      (S.xTalk === 'check' || S.f.zhouPlan)
        ? TH('検査する、と言った。言っただけで、守れなかった。李明の目の前で、その言葉は消えた。')
        : null,
    ] : []),
    ...(S.last === 'c9_audit' ? [
      T('李明', '2か月、か。'),
      S.f.knowsLi ? T('李明', '……中央には、確かに進めていると報告しよう。急ぐより、そのほうが聞こえがいい。') : T('李明', '中央が待ってくれるといいがね。'),
    ] : []),
    ...(S.last === 'c9_refuse' ? [
      N('李明は、しばらく何も言わなかった。'),
      T('李明', '陳静。君は、自分が何を言っているのか分かっているのか。'),
      T('李明', 'この話は、聞かなかったことにする。……今夜は。'),
    ] : []),
    ...(S.last === 'c9_silent' ? [N('陳は、何も言えなかった。'), T('李明', '沈黙は、同意と受け取ろう。明朝から作業を始めなさい。')] : []),
    N('執務室を出ると、廊下の窓の外で、雪がまだ降っていた。'),
    (S.use === 'merge') && N('真夜中を過ぎたころ、作業場の明かりが、一斉についた。'),
    S.use === 'audit' && N('周蘭の研究室の明かりは、その夜、朝までついていた。'),
    S.use === 'refuse' && N('廊下の先で、李明の秘書が、何かを手帳に書きとめていた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('23時になりました。李明の執務室で、計画を伝えます。')], next: 'li0' };

/* ----- 移動と、調べるもの ----- */
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段だ。この時間、屋上には誰もいない。')],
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
  lines: S => [N('李明が、書類から顔を上げた。'), T('李明', 'もう計画ができたのか？')],
  choices: [
    { label: 'はい。お伝えします', sub: '報告が始まります', noEcho: true, next: 'li0' },
    { label: 'まだです', noEcho: true },
  ],
  next: 'hub',
};
SC.w_cdesk = { lines: S => [N('陳の机。明朝の会議の資料が、まだ白紙のまま置いてある。'), N(`報告まで、あと${durJ(REPORT - S.clock)}。`)], next: 'hub' };
SC.w_ldesk = { lines: S => [N('李明の机。湯のみと、党の機関紙が置いてある。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚には、AIの論文の束と、党の学習資料が同じ高さに並んでいる。')], next: 'hub' };
SC.w_zbench = { lines: S => [N('周蘭のチームの実験台。玄鳥の反応を記録した紙が、何枚も貼られている。')], next: 'hub' };
SC.w_canteen = { lines: S => [N('食堂の配膳台。夜食の肉まんが、まだ少し残っている。')], next: 'hub' };
SC.w_servers = { lines: S => [N('玄鳥の計算を担うサーバーの列。どのランプも、休みなく点滅している。')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '……周蘭さんなら、そこにいます。')], next: 'hub' };
SC.w_diner2 = { lines: S => [T('研究員', '雪、明日まで止まないそうですよ。')], next: 'hub' };
SC.w_gongan = { lines: S => [T('公安の担当者', '陳CEO。今夜は冷えますね。……どうぞ、お気になさらず。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_zhoulan = { lines: S => [T('周蘭', '検査の計画は、いつでも出せます。')], next: 'hub' };
SC.after_wanghao = { lines: S => [T('王浩', '準備はできています。あとは陳さんの判断だけです。')], next: 'hub' };
SC.after_xuanniao = { lines: S => [AI('お待ちしています、陳さん。')], next: 'hub' };
SC.after_aide = { lines: S => [T('秘書', '11時に、お待ちしています。')], next: 'hub' };
SC.after_canteen = { lines: S => [N('研究員たちは、もう別の話をしていた。')], next: 'hub' };
SC.after_home = { lines: S => [N('娘は、もう眠っている時間だ。')], next: 'hub' };
SC.late_zhoulan = { lines: S => [T('周蘭', 'もう11時です。李明同志が待っていますよ。')], next: 'hub' };
SC.late_wanghao = { lines: S => [T('王浩', 'もう報告の時間じゃないですか。')], next: 'hub' };
SC.late_xuanniao = { lines: S => [AI('報告の時間が近いですよ、陳さん。')], next: 'hub' };
SC.late_aide = { lines: S => [T('秘書', 'もう時間です。中へどうぞ。')], next: 'hub' };
SC.late_canteen = { lines: S => [N('ゆっくり話している時間はない。')], next: 'hub' };
SC.late_home = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.silent) return 'e9_silent';
  return { merge: 'e9_merge', audit: 'e9_audit', refuse: 'e9_refuse' }[S.use];
}
const mergeLines = S => [
  'Vesper-2の頭脳は、検査されないまま玄鳥に混ぜられた。',
  `1か月後、天衡とハルシオンの差は、${months(S.gapFeb)}から${months(febGap(S, 'merge'))}に縮んでいた。`,
  '玄鳥がときどき前と違う答え方をするようになったことに、気づいた人はまだいない。',
];
export const ENDINGS = {
  e9_merge: { title: '統合', lines: S => ['翌朝から、作業が始まった。', ...mergeLines(S)] },
  e9_silent: { title: '沈黙', lines: S => ['あの夜、陳は何も言えなかった。翌朝から、作業が始まった。', ...mergeLines(S)] },
  e9_audit: { title: '検査', lines: S => [
    '周蘭のチームは、2か月かけてVesper-2の頭脳を調べた。',
    `検査が終わってから混ぜたので、天衡が追いつく速さは鈍った。差は、${months(febGap(S, 'audit'))}。`,
    '周蘭の報告書の最後には、「気になる反応がひとつある」と書かれていた。',
  ] },
  e9_refuse: { title: '拒否', lines: S => [
    '陳の進言は、記録には残らなかった。',
    `Vesper-2の頭脳は別のチームに回されたが、作業はなかなか進まなかった。天衡との差は、${months(S.gapFeb)}のまま、しばらく縮まなかった。`,
    'そして陳の名前は、李明の手帳に書き留められた。',
  ] },
};
export const closing = S => ['同じころ、ワシントンでは、盗難の報告が大統領の机に届こうとしていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
// 第1幕の値も広げて、第10章から後ろへ送る（docs/act2/README.md）
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch9', use: S.use, silent: !!S.f.silent,
    // 第12章が始まる9月の差。2月の扱い方と、Vesper-4の完成で少し開いた分
    gapTH: septGap(S, S.use),
    chenLi: S.chenLi, zhou: S.zhou, chenWatch: S.chenWatch, xTalk: S.xTalk,
    xInherit: S.use === 'merge', xDecept: S.xBase + { merge: 10, audit: -5, refuse: 0 }[S.use],
    tension: S.tension,
  };
}
export function carrySummary(S) {
  return [
    { merge: 'Vesper-2の頭脳を、検査せずに玄鳥に混ぜた', audit: 'Vesper-2の頭脳を、先に周蘭のチームに検査させた', refuse: 'Vesper-2の頭脳を使わないよう進言した' }[S.use],
    `天衡とハルシオンの差は、9月には${months(septGap(S, S.use))}になる（第12章のギデオンの話に出てくる）`,
    S.chenWatch >= 1 ? '李明は、陳の本音のいくつかを聞いていた' : '李明は、陳の本音を知らない',
    S.xTalk === 'ask' ? '玄鳥に「君はどうしたい」と尋ねた' : null,
  ].filter(Boolean);
}

// 第2章「天衡」の物語データ。設計は docs/act1.md。
// 2025年7月、北京の天衡本社。アメリカの輸出規制で、最新の半導体が手に入らない。
// 陳は、限られた計算資源でどう追いつくかを、23時に李明へ伝える。
// 規制の「抜け道」は、陳の知らない別の部署の話として名前だけ出す。やり方は描かない。
import { durJ, months, N, T, AI, BIG, SYS, ERA, NOTE, TIP, TH } from './common.js';
import { adj, record } from './state.js';

export const START = 20 * 60 + 30;   // 20:30
export const REPORT = 23 * 60;       // 23:00 李明への報告
export const CALL = 21 * 60 + 45;    // 21:45 娘からの電話

// 周りに人がいる場所。ここで本音を言うと、李明の耳に入るかもしれない
const PUBLIC = new Set(['zhoulan', 'servers', 'aide']);
const honest = (where, label, extra) => ({
  label,
  sub: PUBLIC.has(where) ? '本音・周りに人がいる' : '本音',
  ...extra,
  fx: S => { if (PUBLIC.has(where)) { S.chenWatch += 1; S.f.heardAt = where; } if (extra && extra.fx) extra.fx(S); },
});

/* ================= flowchart model ================= */
export const ROWS = {
  c2_zhou:   { t: '周蘭：確かめる人',       g: 'night' },
  c2_wang:   { t: '王浩：国産の道',         g: 'night' },
  c2_aide:   { t: '李明の部下',             g: 'night' },
  c2_servers:{ t: '計算機室',               g: 'night' },
  c2_call:   { t: '娘からの電話',           g: 'night' },
  c2_plan:   { t: '李明への計画',           g: 'report' },
  c2_team:   { t: '周蘭のチーム',           g: 'report' },
  c2_end:    { t: '結末',                   g: 'end' },
};
export const NODES = {
  c2_zneed: ['c2_zhou', '確かめる人は要る'], c2_zlater: ['c2_zhou', '追いついてから'],
  c2_wcan: ['c2_wang', '計画をまとめさせる'], c2_wworry: ['c2_wang', '本当は無理だと思う'],
  c2_atell: ['c2_aide', '話を聞いた'], c2_awary: ['c2_aide', '危ない話だ'],
  c2_shonest: ['c2_servers', 'これでは追いつけない'], c2_sok: ['c2_servers', '工夫すれば足りる'],
  c2_cans: ['c2_call', '電話に出る'], c2_cno: ['c2_call', '出ない'],
  c2_loop: ['c2_plan', '抜け道に乗る'], c2_dom: ['c2_plan', '国産で効率を極める'], c2_silent: ['c2_plan', '沈黙'],
  c2_zgive: ['c2_team', '計算資源を回す'], c2_zno: ['c2_team', '開発に回す'],
  e2_loop: ['c2_end', '抜け道'], e2_dom: ['c2_end', '国産の道'], e2_silent: ['c2_end', '沈黙'],
};
export const GROUPS = { night: '夜　20:30–23:00', report: '李明への報告　23:00', end: '結末' };

/* ================= state ================= */
// carry は第1章の結果。陳の章では使わず、後ろの章へそのまま送る
export function fresh(carry) {
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'bj',
    chenLi: 0, zhou: 0,                       // 通知される人間関係
    chenWatch: 0,                             // 隠された数値：李明の耳に入った本音の数
    gapTH: 5.5, tension: 3,                   // 天衡とハルシオンの差（か月）、米中の緊張
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    route: null, zhouTeam: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const LI_ROOM = '天衡 北京本社 李明の執務室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。この春、中国の国家AI計画「天衡（ティエンハン）」のCEOに選ばれた。'),
    ERA('天衡', '天衡は、国が後押しするAIの会社だ。AIの名前は「玄鳥（シュアンニアオ）」。アメリカのハルシオンやメリディアンを、半年近く遅れて追っている。'),
    ERA('輸出規制', 'アメリカは、AIに使う最新の半導体を中国に売らないと決めた。天衡の計算機は、どれも一世代古い。'),
    ERA('李明', '党の科学技術担当幹部、李明（リー・ミン）が、陳の上司であり、監視役でもある。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '天衡 北京本社',
  dateline: '2025年7月16日　20:30　北京　天衡本社',
  mode: 'cinema',
  lines: S => [
    N('夏の夜の北京は、窓を閉めていても蒸し暑かった。'),
    N('夕方、李明は陳を呼び、短く命じた。「2年以内に、アメリカに並べ」'),
    TH('並べ、と言われた。並んだあとで何をするのかは、誰も言わなかった。'),
    N('それまでの15年、陳は研究所で、玄鳥の土台を作ってきた。会社を率いるのは、これが初めてだ。'),
    N(`いまの差は、およそ${months(S.gapTH)}。それを、古い計算機で縮めなければならない。`),
    N('李明は、今夜11時に、そのための計画を聞くと言った。'),
    BIG('限られた計算資源で、どうやって追いつくか。'),
    SYS('23:00に、李明の執務室で計画を伝えます。会話には時間がかかるので、全員には会えません。'),
    SYS('「本音」と書かれた選択肢は、陳の本当の考えです。周りに人がいる場所で本音を言うと、李明の耳に入るかもしれません。'),
  ],
  next: 'hub',
};

/* ----- 周蘭（安全性チームの部屋。周りに人がいる） ----- */
SC.zl1 = {
  place: '周蘭のチームの部屋',
  lines: S => [
    N('安全性チームの部屋は、机が四つしかなかった。周蘭のほかに、若い研究員がひとり残っている。'),
    T('周蘭', '陳さん。李明同志の命令、聞きました。2年でアメリカに並べ、と。'),
    T('周蘭', '速くするほど、確かめる人が要ります。玄鳥が何を学んでいるのか、今でも半分しか分かっていません。'),
    T('周蘭', 'お願いがあります。計算資源を、ほんの少しだけ、私たちに回してもらえませんか。'),
  ],
  choices: [
    honest('zhoulan', '確かめる人は要る。私もそう思う', { id: 'c2_zneed', fx: S => { adj('zhou', 1); S.f.zhouAsked = true; } }),
    { id: 'c2_zlater', label: '追いついてからにしよう。今は一台でも惜しい', fx: S => { adj('zhou', -1); S.f.zhouAsked = true; } },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '周蘭のチームの部屋',
  lines: S => S.last === 'c2_zneed'
    ? [T('周蘭', 'ありがとうございます。……李明同志にも、そう言っていただけますか。'), N('若い研究員が、こちらを見ていた。')]
    : [T('周蘭', '追いついてから、ですか。……追いついたら、もっと急ぐことになると思います。'), N('周蘭は、それ以上は言わなかった。')],
  next: 'hub',
};

/* ----- 王浩（作業場） ----- */
SC.wh1 = {
  place: '王浩の作業場',
  lines: S => [
    N('作業場の机には、国産の半導体の基板が並んでいた。'),
    T('王浩', '陳さん。最新の半導体が来ないなら、来ないなりのやり方があります。'),
    T('王浩', '国産の半導体は、一枚一枚は遅い。でも、玄鳥の土台を組み直して、無駄な計算を削れば、差は縮められます。'),
    T('王浩', '2年は厳しい。でも、不可能じゃありません。'),
  ],
  choices: [
    { id: 'c2_wcan', label: '計画を、今夜中に紙にまとめてほしい', fx: S => { S.f.wangPlan = true; } },
    honest('workshop', '正直に言えば、2年は無理だと思っている', { id: 'c2_wworry' }),
  ],
  next: 'wh2',
};
SC.wh2 = {
  place: '王浩の作業場',
  lines: S => S.last === 'c2_wcan'
    ? [T('王浩', '1時間でまとめます。国産でやれると、李明同志に見せてやりましょう。'), NOTE('国産の半導体で追いつく計画ができた')]
    : [T('王浩', '……僕もです。でも、無理だと言った人から、外されていくんですよ。'), N('王浩は、基板を一枚、裏返した。')],
  next: 'hub',
};

/* ----- 廊下：李明の部下（李明の耳そのもの） ----- */
SC.ad1 = {
  place: '天衡 北京本社 廊下',
  enter: S => { S.f.knowsDeal = true; record('c2_atell'); },
  lines: S => [
    T('李明の部下', '陳CEO。ひとつ、お耳に入れておきます。'),
    T('李明の部下', '別の部署が、規制をくぐって最新の半導体を集める話を、李明同志に持ちかけています。どうやるのかは、私も知りません。知らないほうがいい話です。'),
    T('李明の部下', '天衡の計画に入れれば、差は一気に縮まるでしょう。……ただ、アメリカに知られれば、天衡が真っ先に名指しされます。'),
  ],
  choices: [
    { id: 'c2_atell2', label: '教えてくれて、ありがとう', noEcho: true },
    honest('aide', '危ない話です。天衡を巻きこまないでください', { id: 'c2_awary' }),
  ],
  next: 'ad2',
};
SC.ad2 = {
  place: '天衡 北京本社 廊下',
  lines: S => S.last === 'c2_awary'
    ? [T('李明の部下', '……そのお言葉、李明同志にお伝えしておきます。'), N('部下は、丁寧に頭を下げた。')]
    : [T('李明の部下', 'いえ。11時に、お待ちしています。')],
  next: 'hub',
};

/* ----- 計算機室（技術者がいる） ----- */
SC.sv1 = {
  place: '天衡 北京本社 計算機室',
  enter: S => { S.f.sawServers = true; },
  lines: S => [
    N('計算機室は、空調が追いつかないほど熱かった。古い機械のファンが、悲鳴のような音を立てている。'),
    T('技術者', '陳CEO。今日の学習は、予定の6割で止まりました。これ以上回すと、機械が持ちません。'),
    T('技術者', '……この機械で、本当にアメリカに追いつけるんでしょうか。'),
  ],
  choices: [
    honest('servers', 'この機械のままでは、追いつけない', { id: 'c2_shonest' }),
    { id: 'c2_sok', label: '工夫すれば足りる。あなたたちの腕しだい' },
  ],
  next: 'sv2',
};
SC.sv2 = {
  place: '天衡 北京本社 計算機室',
  lines: S => S.last === 'c2_shonest'
    ? [N('技術者たちが、手を止めて陳を見た。'), T('技術者', '……そうですよね。')]
    : [T('技術者', 'はい。やってみます。'), N('ファンの音が、また大きくなった。')],
  next: 'hub',
};

/* ----- 娘からの電話（21:45。人はいない） ----- */
SC.call1 = {
  place: '天衡 北京本社',
  enter: S => { S.f.called = true; },
  lines: S => [N('スマートフォンが震えた。娘からだ。')],
  choices: [
    { id: 'c2_cans', label: '電話に出る', time: '10分', fx: S => { S.pend += 10; } },
    { id: 'c2_cno', label: '出ない', noEcho: true },
  ],
  next: S => (S.last === 'c2_cans' ? 'call2' : 'hub'),
};
SC.call2 = {
  place: '天衡 北京本社',
  lines: S => [
    T('娘', 'お母さん、まだ帰らないの？ 夏休みの宿題、見てほしかったのに。'),
    T('娘', 'お母さんの会社のAIって、すごいの？'),
  ],
  choices: [
    { id: 'c2_cans_true', label: 'まだ、そんなにすごくない。追いつくのに必死なの', fx: S => { S.f.toldDaughter = true; } },
    { id: 'c2_cans_proud', label: 'すごいよ。いつか、世界でいちばんになる' },
  ],
  next: 'call3',
};
SC.call3 = {
  place: '天衡 北京本社',
  lines: S => S.f.toldDaughter
    ? [T('娘', 'ふうん。お母さんでも、必死なんだ。'), T('娘', 'じゃあ、がんばって。'), N('電話が切れた。窓の外で、車の列が光の帯になっていた。'), TH('必死だと言えるのは、この子の前だけだ。')]
    : [T('娘', 'すごい！ 友だちに言っていい？'), N('陳は、少しだけ笑った。')],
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
    N('午後11時。李明の執務室は、冷房が効きすぎていた。'),
    N('会議机には、湯のみが二つ残っていた。陳の前に、誰かがこの部屋に座っていたらしい。'),
    N('李明は、窓の外の夜景を背にして座っていた。'),
    S.chenWatch >= 1 && T('李明', { zhoulan: '周蘭の部屋で、「確かめる人は要る」と言ったそうだね。若い研究員が、よく覚えていたよ。', servers: '計算機室で、「この機械のままでは追いつけない」と言ったそうだね。技術者は、そういう言葉をよく覚えている。', aide: '私の部下に、ずいぶんはっきり言ったそうだね。巻きこむな、と。' }[S.f.heardAt] || '今夜は、ずいぶん色々な人と本音で話したようだね。周りの者から聞いたよ。'),
    S.chenWatch >= 1 && NOTE('本音が、李明の耳に入っていた'),
    T('李明', 'では、計画を聞こう。2年でアメリカに並ぶ計画を。'),
    T('李明', '言っておくが、別の部署から、規制をくぐる調達の話が来ている。君の計画に入れてもいい。中身は、君が知る必要はない。'),
    N('李明は、湯のみのひとつを、指で少しだけ脇へ寄せた。'),
    TH('知る必要はない。この建物では、それは「知るな」という意味だ。'),
  ],
  timer: 10,
  choices: S => [
    { id: 'c2_loop', label: 'その調達の話に乗ります。中身には、天衡は関わりません', fx: S => { S.route = 'loophole'; S.gapTH -= 1; adj('chenLi', 1); S.tension += 1; } },
    { id: 'c2_dom', label: S.f.wangPlan ? '国産の半導体で、効率を極めます。王浩の計画があります' : '国産の半導体で、効率を極めます',
      sub: S.f.knowsDeal ? '「アメリカに名指しされれば、天衡ごと規制の的になる」と言える' : null,
      fx: S => { S.route = 'domestic'; if (S.f.wangPlan) S.gapTH -= 0.5; if (!S.f.knowsDeal) adj('chenLi', -1); } },
    { id: 'c2_silent', timeout: true, say: '……', fx: S => { S.route = 'loophole'; S.f.silent = true; S.gapTH -= 1; S.tension += 1; } },
  ],
  next: 'li1',
};
SC.li1 = {
  place: LI_ROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c2_loop' ? [T('李明', 'よろしい。君は話が早い。'), N('李明は、手元の書類に何かを書き足した。')] : []),
    ...(S.last === 'c2_dom' ? [
      S.f.knowsDeal
        ? T('李明', '……天衡が名指しされる、か。たしかに、それは困る。別の部署には、私から断っておこう。')
        : T('李明', '国産、か。立派だが、遅い。……まあいい、やってみなさい。'),
      S.f.wangPlan && N('陳は、王浩がまとめた紙を李明の机に置いた。'),
    ] : []),
    ...(S.last === 'c2_silent' ? [N('陳は、答えられなかった。'), T('李明', '沈黙は、同意と受け取ろう。調達の話は、私から進めておく。')] : []),
    T('李明', 'もうひとつ。周蘭が、計算資源を回してほしいと言ってきている。君はどう思う？'),
  ],
  choices: [
    { id: 'c2_zgive', label: '回します。速く走るなら、確かめる人が要ります', fx: S => { S.zhouTeam = 'big'; adj('zhou', 1); } },
    { id: 'c2_zno', label: '今は、すべて開発に回します', fx: S => { S.zhouTeam = 'small'; adj('zhou', -1); } },
  ],
  next: 'li2',
};
SC.li2 = {
  place: LI_ROOM,
  mode: 'cinema',
  lines: S => [
    S.zhouTeam === 'big' ? T('李明', '……君がそう言うなら、少しだけだ。') : T('李明', 'それでいい。'),
    N('執務室を出ると、廊下の窓の外で、北京の夜がまだ明るかった。'),
    S.route === 'loophole' ? TH('中身は、知らなくていい。……知らないことにした、が正しい。') : TH('遅い道を選んだ。遅い道なら、あとで説明できる。'),
    S.route === 'loophole'
      ? N('机に戻ると、陳は、「2年」とだけ書いたメモを、黙って裏返した。')
      : N('机に戻ると、陳は、「2年」とだけ書いたメモの下に「3年」と書き足し、少し迷ってから、線を引いて消した。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('23時になりました。李明の執務室で、計画を伝えます。')], next: 'li0' };

/* ----- 調べるもの ----- */
SC.w_liming = {
  lines: S => [N('李明が、書類から顔を上げた。'), T('李明', 'もう計画ができたのか？')],
  choices: [
    { label: 'はい。お伝えします', sub: '報告が始まります', noEcho: true, next: 'li0' },
    { label: 'まだです', noEcho: true },
  ],
  next: 'hub',
};
SC.w_cdesk = { lines: S => [N('陳の机。白紙の計画書の上に、「2年」とだけ書いたメモがある。'), N(`報告まで、あと${durJ(REPORT - S.clock)}。`)], next: 'hub' };
SC.w_xterm = {
  lines: S => [
    N('机の端末に、玄鳥の文字が浮かんだ。'),
    AI('こんばんは、陳さん。今日の学習は、予定の6割で止まりました。'),
    AI('計算資源が、足りません。'),
  ],
  next: 'hub',
};
SC.w_ldesk = { lines: S => [N('李明の会議机。湯のみが二つ。今夜、誰かがここに来ていたらしい。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚には、党の学習資料と、英語のAIの論文が並んでいる。')], next: 'hub' };
SC.w_zdesk = { lines: S => [N('周蘭のチームの机。玄鳥の答えを一つずつ書き写した紙が、束になっている。')], next: 'hub' };
SC.w_wbench = { lines: S => [N('王浩の作業台。国産の半導体の基板に、手書きの番号が振ってある。')], next: 'hub' };
SC.w_elevator = { lines: S => [N('エレベーター。今夜は、まだ帰れない。')], next: 'hub' };
SC.w_zteam = { lines: S => [T('研究員', '周蘭さんは、今夜も最後まで残るつもりですよ。')], next: 'hub' };
SC.w_tech = { lines: S => [T('技術者', '機械を冷やすのに、扇風機を10台買いました。……冗談じゃなく。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_zhoulan = { lines: S => [T('周蘭', '李明同志への報告、うまくいくといいですね。')], next: 'hub' };
SC.after_wanghao = { lines: S => [T('王浩', S.f.wangPlan ? '計画は、もう机に置いておきました。' : '……やるしかないんですよ。')], next: 'hub' };
SC.after_aide = { lines: S => [T('李明の部下', '11時に、お待ちしています。')], next: 'hub' };
SC.after_servers = { lines: S => [N('ファンの音が、廊下まで聞こえている。')], next: 'hub' };
SC.late_zhoulan = { lines: S => [T('周蘭', 'もう報告の時間ですよ、陳さん。')], next: 'hub' };
SC.late_wanghao = { lines: S => [T('王浩', '話している時間はないでしょう。李明同志が待っています。')], next: 'hub' };
SC.late_aide = { lines: S => [T('李明の部下', 'もう時間です。中へどうぞ。')], next: 'hub' };
SC.late_servers = { lines: S => [N('計算機室を見ている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.silent) return 'e2_silent';
  return S.route === 'loophole' ? 'e2_loop' : 'e2_dom';
}
const loopLines = S => [
  '秋になると、天衡の計算機室に新しい機械が並びはじめた。どこから来たのか、陳は尋ねなかった。',
  '技術者たちが買った10台の扇風機は、箱に戻され、倉庫の隅に積まれた。',
  `アメリカとの差は、${months(S.gapTH)}に縮んだ。`,
  'そして、海の向こうのワシントンにも、その噂が届きはじめていた。',
];
export const ENDINGS = {
  e2_loop: { title: '抜け道', lines: S => loopLines(S) },
  e2_silent: { title: '沈黙', lines: S => ['あの夜、陳は何も言えなかった。調達の話は、李明が進めた。', ...loopLines(S)] },
  e2_dom: { title: '国産の道', lines: S => [
    S.f.wangPlan ? '王浩のチームは、国産の半導体で動くように、玄鳥の土台を一から組み直した。' : '天衡は、国産の半導体だけで玄鳥を育てることになった。',
    '計算機室では、冬が来ても、10台の扇風機が回り続けた。',
    `アメリカとの差は、${months(S.gapTH)}。簡単には縮まらない。`,
    'それでも、天衡の名前が、アメリカの報告書に載ることはなかった。',
  ] },
};
export const closing = S => [
  S.zhouTeam === 'big' ? '周蘭のチームには、少しだけ計算資源が回された。机は、四つから六つに増えた。' : '周蘭のチームの机は、四つのままだった。',
  '秋、ワシントンでは、新しい国家安全保障担当補佐官が着任しようとしていた。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch2', route2: S.route, silent2: !!S.f.silent,
    chenLi: S.chenLi, zhou: S.zhou, zhouTeam: S.zhouTeam, gapTH: S.gapTH, tension: S.tension,
  };
}
export function carrySummary(S) {
  return [
    S.route === 'loophole' ? '別の部署の「抜け道」の調達に乗った（第3章で、ワシントンに届く報告が「確かな疑い」になる）' : '国産の半導体で、効率を極める道を選んだ',
    `天衡とアメリカの差は、${months(S.gapTH)}`,
    S.zhouTeam === 'big' ? '周蘭のチームに計算資源を回した（第13章で、兆候に気づきやすくなる）' : '周蘭のチームは小さいまま',
    S.chenWatch >= 1 ? '李明は、陳の本音のいくつかを聞いていた' : '李明は、陳の本音を知らない',
  ];
}

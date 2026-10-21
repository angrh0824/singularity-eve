// 第3章「着任」の物語データ。設計は docs/act1.md。
// 2025年10月、ケインが国家安全保障担当の補佐官に着任した日の午後。
// 17時に大統領へ最初の進言をする。半導体の輸出規制を、どこまで、どう強めるか。
import { durJ, months, N, T, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 14 * 60;   // 14:00
export const ADVISE = 17 * 60;  // 17:00 大統領への進言

/* ================= flowchart model ================= */
export const ROWS = {
  c3_pred:    { t: '前任の補佐官（電話）', g: 'day' },
  c3_cos:     { t: '首席補佐官',           g: 'day' },
  c3_commerce:{ t: '商務省の担当者',       g: 'day' },
  c3_officer: { t: '国防総省の担当者',     g: 'day' },
  c3_voss:    { t: 'ヴォスとの面会',       g: 'day' },
  c3_mercer:  { t: 'マーサーとの面会',     g: 'day' },
  c3_advice:  { t: '大統領への進言',       g: 'oval' },
  c3_end:     { t: '結末',                 g: 'end' },
};
export const NODES = {
  c3_pyes: ['c3_pred', '口添えを頼む'], c3_pno: ['c3_pred', '自分の力で'],
  c3_cos_seen: ['c3_cos', '見込みを聞いた'],
  c3_cm_seen: ['c3_commerce', '同盟国の事情を聞いた'],
  c3_oback: ['c3_officer', '支持を約束'], c3_owait: ['c3_officer', '考えておく'],
  c3_vtrust: ['c3_voss', '力を貸してほしい'], c3_vwarn: ['c3_voss', '政府は見ている'], c3_vlisten: ['c3_voss', '考えを聞く'],
  c3_mrespect: ['c3_mercer', '一理ある'], c3_mpush: ['c3_mercer', 'ルールを決めるのは政府'], c3_mask: ['c3_mercer', '何があれば呑むか'],
  c3_strong: ['c3_advice', '大幅に強める'], c3_allies: ['c3_advice', '同盟国と段階的に'], c3_forum: ['c3_advice', '対話の場をつくる'], c3_late: ['c3_advice', '迷った'],
  e3_strong: ['c3_end', '強い規制'], e3_allies: ['c3_end', '足並み'], e3_forum: ['c3_end', '対話の場'], e3_late: ['c3_end', '迷い'],
};
export const GROUPS = { day: '午後　14:00–17:00', oval: '大統領執務室　17:00', end: '結末' };

/* ================= state ================= */
// carry は第2章までの結果。天衡が規制を逃れている疑いの確かさが、第2章の選択で変わる
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: 6, kaneVoss: 0, mercer: 0,            // 通知される数値
    tension: c.tension != null ? c.tension : 3, gapTH: c.gapTH != null ? c.gapTH : 5.5,
    allies: 0, policy: null,
    certain: c.route2 === 'loophole',             // 天衡の疑いが「確かな疑い」か「噂」か
    pledge: c.pledge || null,                     // 第1章でヴォスが投資家に約束したこと
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
  };
}
// 進言にかかる持ち点
export const cost = (S, p) => ({ strong: S.certain ? 1 : 2, allies: 1, forum: 1 }[p]);

/* ================= scenes ================= */
export const SC = {};
const OVAL = 'ホワイトハウス 大統領執務室';
const RR = '西棟　ルーズベルト・ルーム';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。外交と安全保障の仕事を30年続けてきた。'),
    ERA('2025年10月', 'きょう、大統領の国家安全保障担当補佐官に着任した。国の安全にかかわることを、大統領にいちばん近いところで助言する役目だ。'),
    ERA('AIの競争', 'アメリカのAI企業が先頭を走り、中国の国家AI計画「天衡」が、それを数か月遅れで追っている。アメリカは、AIに使う最新の半導体を中国に売らない規制をかけている。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2025年10月6日　14:00　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('新しい執務室の机は、まだ何も載っていなかった。前の主が残していったのは、電話の横のメモ一枚だけだ。'),
    N('最初に届いた報告書は、中国の国家AI計画についてだった。'),
    S.certain
      ? N('天衡が、規制をくぐって最新の半導体を集めている。報告書は、それを「確かな疑い」と書いていた。')
      : N('天衡が、規制をくぐって最新の半導体を集めているかもしれない。報告書は、それを「まだ噂の段階」と書いていた。'),
    N('午後5時、大統領に最初の進言をする。輸出規制を、どこまで、どう強めるか。'),
    BIG('補佐官としての、最初の判断。'),
    SYS('17:00に大統領執務室で進言します。会議や面会には時間がかかるので、全員には会えません。'),
    SYS('人に頼みごとをしたり、大統領に何かを進言したりすると、画面右上の「持ち点」が減ります。支持を取りつけると戻ります。'),
  ],
  next: 'hub',
};

/* ----- 自分の机：前任の補佐官に電話 ----- */
SC.pd1 = {
  place: '電話　前任の補佐官',
  lines: S => [
    T('前任の補佐官', '着任おめでとう、ヴィクトリア。最初の日は、いつも長い。'),
    T('前任の補佐官', 'ひとつだけ言っておく。最初の決定で、あなたが何者かが決まる。大統領も、議会も、北京も、それを見ている。'),
    T('前任の補佐官', '首席補佐官とは古い付き合いだ。必要なら、あなたのことを口添えしておこう。'),
  ],
  choices: [
    { id: 'c3_pyes', label: 'ぜひ、お願いします', time: '持ち点 +1', fx: S => adj('kanePC', 1) },
    { id: 'c3_pno', label: 'ありがとう。でも、自分の力でやってみます', fx: S => { S.f.ownWay = true; } },
  ],
  next: 'pd2',
};
SC.pd2 = {
  place: '電話　前任の補佐官',
  lines: S => S.last === 'c3_pyes'
    ? [T('前任の補佐官', '任せておけ。……健闘を祈るよ。')]
    : [T('前任の補佐官', 'あなたらしい。……健闘を祈るよ。')],
  next: 'hub',
};

/* ----- 首席補佐官 ----- */
SC.cs1 = {
  place: '西棟　首席補佐官室',
  enter: S => { S.f.knowsCosts = true; record('c3_cos_seen'); },
  lines: S => [
    T('首席補佐官', 'ようこそ、補佐官。大統領は、最初の進言を楽しみにしている。'),
    T('首席補佐官', '規制を大きく強めれば、国防総省は喜ぶが、議会の商業派が騒ぐ。同盟国と足並みをそろえるなら、時間がかかる。AI企業と対話するなら……大統領は、企業に甘いと見られるのを嫌う。'),
    SYS(`進言にかかる持ち点の見込み：大幅に強める −${cost(S, 'strong')}、同盟国と段階的に −1、対話の場をつくる −1。`),
    S.certain && NOTE('天衡の疑いは「確か」。強い規制の理由が立つ'),
  ],
  choices: [
    { label: '大統領は、私に何を期待している？', fx: S => { S.f.cosQ = 'expect'; } },
    { label: '最初の進言で外したら、どうなる？', fx: S => { S.f.cosQ = 'fail'; } },
  ],
  next: 'cs2',
};
SC.cs2 = {
  place: '西棟　首席補佐官室',
  lines: S => (S.f.cosQ === 'expect'
    ? [T('首席補佐官', '答えではなく、選べる道を三つ。それぞれの値段つきで。'), T('首席補佐官', '大統領は、自分で選んだと思えるときに、いちばん強く動く人だ。'), TH('選んだと思える道を、三つ。最初の仕事は、地図を描くことだ。')]
    : [T('首席補佐官', '外す補佐官は、二度目を呼ばれない。'), T('首席補佐官', '……と言いたいところだが、前任者は三度外して、まだ大使をやっている。この町は、思ったより優しいよ。思ったより、ね。')]),
  next: 'hub',
};

/* ----- 廊下：商務省の担当者 ----- */
SC.cm1 = {
  place: '西棟　廊下',
  enter: S => { S.f.knowsAllies = true; record('c3_cm_seen'); },
  lines: S => [
    T('商務省の担当者', '補佐官。規制を強めるなら、ひとつ覚えておいてください。'),
    T('商務省の担当者', '半導体を作る機械の多くは、同盟国の会社が作っています。アメリカだけが強めても、同盟国の会社が売れば穴が開く。'),
    T('商務省の担当者', '同盟国は、足並みをそろえる用意があると言っています。ただし、いきなりではなく、段階を踏んで。'),
  ],
  choices: [
    { label: '段階を踏むあいだに、中国が買い占めたら？', fx: S => { S.f.cmQ = 'hoard'; } },
    { label: '同盟国は、本当に足並みをそろえる？', fx: S => { S.f.cmQ = 'allies'; } },
  ],
  next: 'cm2',
};
SC.cm2 = {
  place: '西棟　廊下',
  lines: S => [
    ...(S.f.cmQ === 'hoard'
      ? [T('商務省の担当者', '買い占めます。間違いなく。'), T('商務省の担当者', 'でも、機械は買えても、機械を直す人間は買えません。同盟国の技術者がいなければ、3年で止まります。段階を踏むのは、その3年を味方につけるためです。')]
      : [T('商務省の担当者', 'そろえます。口では。'), T('商務省の担当者', '……実際にそろうかどうかは、補佐官が、何回電話をかけるか次第です。'), TH('電話をかける。それは、私にもできる仕事だ。')]),
    NOTE('「同盟国と段階的に強める」を進言できる'),
  ],
  next: 'hub',
};

/* ----- 廊下：国防総省の担当者 ----- */
SC.of1 = {
  place: '西棟　廊下',
  lines: S => [
    T('国防総省の担当者', '補佐官。国防総省の考えは単純です。中国に、1枚でも多くの半導体を渡さないこと。'),
    T('国防総省の担当者', '前の補佐官は、議会と同盟国の顔色ばかり見ていました。あなたは、どうでしょうね。'),
    S.certain && T('国防総省の担当者', '天衡が規制をくぐっているのは、もう疑いじゃない。強く出なければ、なめられます。'),
    T('国防総省の担当者', '補佐官が大幅な強化を推してくだされば、国防総省はあなたを支えます。'),
  ],
  choices: [
    { id: 'c3_oback', label: '大幅な強化を、私からも推す', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.promisedOfficer = true; } },
    { id: 'c3_owait', label: 'ほかの意見も聞いてから決める' },
  ],
  next: 'of2',
};
SC.of2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c3_oback'
    ? [T('国防総省の担当者', '心強い。国防総省は、約束を覚えていますよ。'), TH('着任した日に、最初の約束をした。この町では、約束が通貨になる。')]
    : [T('国防総省の担当者', '……時間は、あまりありませんよ。'), T('国防総省の担当者', '中国は、こちらが会議をしているあいだも、工場を建てています。')],
  next: 'hub',
};

/* ----- ルーズベルト・ルーム：ヴォス ----- */
SC.vs1 = {
  place: RR,
  lines: S => [
    N('ルーズベルト・ルームの長い机の端で、ハルシオン・ラボのダニエル・ヴォスが待っていた。'),
    T('ヴォス', '補佐官。着任の日にお時間をいただいて、ありがとうございます。'),
    T('ヴォス', '規制が強まれば、うちのような研究所も、計算機の値上がりで困ります。でも、中国に追いつかれるのは、もっと困る。'),
    S.pledge === 'safe' && T('ヴォス', 'うちは、安全を優先すると投資家に約束しました。政府が安全の基準を作ってくれるなら、むしろ助かります。'),
    S.pledge === 'speed' && T('ヴォス', '正直に言えば、うちは速さを売っています。規制は、中国にだけ向けていただきたい。'),
  ],
  choices: [
    { id: 'c3_vtrust', label: 'いつか、安全の基準づくりに力を貸してほしい', fx: S => { adj('kaneVoss', 1); S.f.vossAlly = true; } },
    { id: 'c3_vwarn', label: '速さを売るなら、政府が見ていることを忘れないで', fx: S => adj('kaneVoss', -1) },
    { id: 'c3_vlisten', label: 'あなた自身は、AIの何が怖い？', fx: S => { if (S.pledge !== 'speed') adj('kaneVoss', 1); } },
  ],
  next: 'vs2',
};
SC.vs2 = {
  place: RR,
  lines: S => [
    S.last === 'c3_vtrust' && T('ヴォス', '喜んで。補佐官とは、長い付き合いになりそうですね。'),
    S.last === 'c3_vwarn' && T('ヴォス', '……覚えておきます。'),
    S.last === 'c3_vwarn' && TH('若い。そして、自分が若いことを知っている顔だった。'),
    ...(S.last === 'c3_vlisten' ? [
      N('ヴォスは、少し考えてから答えた。'),
      T('ヴォス', '自分たちが作ったものを、自分たちが理解できなくなることです。'),
      T('ヴォス', '……投資家には言わないでください。株価が下がるので。'),
    ] : []),
    N('ヴォスは、時計を見て立ち上がった。'),
  ],
  next: 'hub',
};

/* ----- 説明室：マーサー ----- */
SC.mc1 = {
  place: '西棟　説明室',
  lines: S => [
    N('説明室では、メリディアンのCEO、グラント・マーサーが窓の外を見ていた。'),
    T('マーサー', '補佐官。単刀直入に言いましょう。規制は、中国を喜ばせるだけです。'),
    T('マーサー', '速さこそ、安全です。アメリカが先に着けば、世界のルールを決めるのはアメリカだ。'),
    T('マーサー', '着任祝いに、ひとつだけ予言をしましょう。2年後、あなたはこの部屋で、私に「もっと速く」と頼むことになる。'),
  ],
  choices: [
    { id: 'c3_mrespect', label: 'その考えには、一理ある', fx: S => adj('mercer', 1) },
    { id: 'c3_mpush', label: 'ルールを決めるのは、企業じゃない。政府よ', fx: S => adj('mercer', -1) },
    { id: 'c3_mask', label: '何があれば、安全の基準を呑む？', fx: S => { S.f.mercerTerms = true; } },
  ],
  next: 'mc2',
};
SC.mc2 = {
  place: '西棟　説明室',
  lines: S => [
    S.last === 'c3_mrespect' && T('マーサー', '話の分かる方でよかった。'),
    S.last === 'c3_mrespect' && TH('一理ある。一理しかない、とは言わなかった。'),
    S.last === 'c3_mpush' && T('マーサー', '……ええ。今のところは。'),
    S.last === 'c3_mpush' && N('マーサーは、窓の外に目を戻した。予言の答え合わせを、楽しみにしているような横顔だった。'),
    ...(S.last === 'c3_mask' ? [
      T('マーサー', 'ライバルも同じ基準を呑むなら。ハルシオンだけが得をするような基準なら、お断りです。'),
      NOTE('マーサーが基準を呑む条件が分かった'),
    ] : []),
  ],
  next: 'hub',
};

/* ----- 大統領への進言（17:00） ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。大統領執務室で進言します。')], next: 'ov0' };
SC.ov0 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, ADVISE); S.pend = 0; },
  lines: S => [
    N('大統領執務室の窓から、秋の夕日が差しこんでいた。'),
    N('暖炉の前のソファに、国防長官の書いたメモが一枚、伏せて置いてある。'),
    T('大統領', 'ヴィクトリア。初日から悪いね。中国の半導体の件、君の考えを聞かせてくれ。'),
    S.certain ? T('大統領', '天衡が規制をくぐっているというのは、本当なのか。') : T('大統領', '噂の段階で、どこまで動くべきかね。'),
    S.f.cosQ === 'expect' && TH('答えではなく、選べる道を。それぞれの値段つきで。'),
    S.visited.pred && !(S.f.cosQ === 'expect') && TH('最初の決定で、何者かが決まる。前任者の声が、耳の奥に残っていた。'),
  ],
  timer: 15,
  choices: S => {
    // 国防総省に大幅な強化を約束したのに別の案を推すと、約束を破ったぶん1点多く減る
    const opt = (id, p, label, fx, need) => {
      const broken = p !== 'strong' && S.f.promisedOfficer ? 1 : 0;
      const c = cost(S, p) + broken;
      if (need) return { id, label, sub: need, disabled: true };
      if (S.kanePC < c) return { id, label, sub: `持ち点が足りない（${c}要る）`, disabled: true };
      return { id, label, sub: broken ? '国防総省との約束を破る' : null, time: `持ち点 −${c}`, fx: S => { S.policy = p; adj('kanePC', -c); fx(S); } };
    };
    return [
      opt('c3_strong', 'strong', '輸出規制を、大幅に強める', S => { S.gapTH += 1; S.tension += 2; }),
      opt('c3_allies', 'allies', '同盟国と足並みをそろえて、段階的に強める',
        S => { S.gapTH += 0.5; S.tension += 1; S.allies += 1; },
        S.f.knowsAllies ? null : '同盟国の事情を知らない'),
      opt('c3_forum', 'forum', 'まず、AI企業と政府が話し合う場をつくる',
        S => { adj('kaneVoss', 1); adj('mercer', 1); },
        S.visited.voss || S.visited.mercer ? null : 'AI企業の誰とも話していない'),
      { id: 'c3_late', timeout: true, say: '……', fx: S => { S.policy = 'strong'; S.f.hesitated = true; adj('kanePC', -1); S.gapTH += 1; S.tension += 2; } },
    ];
  },
  next: 'ov1',
};
SC.ov1 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c3_strong' ? [
      T('大統領', 'よし。強く出よう。'),
      T('大統領', '北京には、初日から嫌われることになるな、ヴィクトリア。'),
      TH('嫌われるのは、仕事のうちだ。誰に、どれだけ嫌われるかを選ぶのが、仕事だ。'),
      S.f.promisedOfficer && N('翌朝、国防総省から短い礼状が届いた。'),
    ] : []),
    ...(S.last === 'c3_late' ? [
      N('ケインが言葉を探しているあいだに、大統領はソファの上の、伏せてあったメモを手に取った。'),
      T('大統領', '……国防総省の案でいこう。'),
      TH('言葉を探しているうちに、最初の決定は、誰かのメモになった。'),
    ] : []),
    ...(S.last === 'c3_allies' ? [T('大統領', '同盟国と一緒に、か。時間はかかるが、穴は開かない。'), T('大統領', '同盟国への説得は、君に任せる。')] : []),
    ...(S.last === 'c3_forum' ? [
      T('大統領', '企業と話す場、か。……企業に甘いと言われないか？'),
      T('ケイン', '規制は、相手が何を作っているかを知ってからでも遅くありません。'),
      N('大統領は、しばらく考えてからうなずいた。'),
    ] : []),
    N('執務室を出ると、西棟の廊下はもう暗くなっていた。'),
    N('自分の机に戻ると、ケインは、電話の横に残されていたメモを、初めて裏返した。'),
    N('前の主の字で、一行だけ書いてあった。「眠れるうちに、眠っておくこと」'),
    S.last === 'c3_late' ? TH('今夜は、眠れそうになかった。')
      : S.last === 'c3_allies' ? TH('今夜から、同盟国に電話をかける。眠るのは、そのあとだ。')
      : TH('今夜は、眠れそうだった。たぶん、今夜だけは。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_shelf = { lines: S => [N('棚には、歴代の補佐官が残していった報告書が並んでいる。')], next: 'hub' };
SC.w_rtable = { lines: S => [N('ルーズベルト・ルームの長い机。午後の光が、磨かれた木に映っている。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。大統領の今週の予定が、分刻みで並んでいる。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。天衡についての報告書が、封をされたまま置いてある。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N(S.certain ? '壁の画面に、報告書の一行目が映っている。「確かな疑い」' : '壁の画面に、報告書の一行目が映っている。「噂の段階」')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('科学技術政策局の机。AIの論文の束が積んである。今日は誰もいない。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。今日は、ここを使う用事はない。……今日は。')], next: 'hub' };
SC.w_eeob = { lines: S => [N('向かいの旧行政府ビルへの出口。着任の書類は、もう全部出した。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、着任のご感想を一言！')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '中国の半導体の件、何か決まりましたか？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_pred = { lines: S => [N('前任の補佐官とは、もう話した。'), N(`進言まで、あと${durJ(ADVISE - S.clock)}。`)], next: 'hub' };
SC.after_cos = {
  lines: S => [T('首席補佐官', '5時だ。準備ができたなら、早めに行ってもいいぞ。')],
  choices: [
    { label: '大統領のところへ行く', sub: '進言が始まります', noEcho: true, next: 'ov0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.after_commerce = { lines: S => [T('商務省の担当者', '同盟国には、いつでも連絡できます。')], next: 'hub' };
SC.after_officer = { lines: S => [T('国防総省の担当者', '執務室で。')], next: 'hub' };
SC.after_voss = { lines: S => [N('ヴォスは、もう帰った。')], next: 'hub' };
SC.after_mercer = { lines: S => [N('マーサーは、電話をかけながら出ていった。')], next: 'hub' };
SC.late_pred = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_cos = {
  lines: S => [T('首席補佐官', 'もう時間だ。大統領のところへ行こう。')],
  choices: [
    { label: '大統領のところへ行く', sub: '進言が始まります', noEcho: true, next: 'ov0' },
    { label: 'もう少しだけ待つ', noEcho: true },
  ],
  next: 'hub',
};
SC.late_commerce = { lines: S => [T('商務省の担当者', '話はあとで。')], next: 'hub' };
SC.late_officer = { lines: S => [T('国防総省の担当者', '執務室で話しましょう。')], next: 'hub' };
SC.late_voss = { lines: S => [T('ヴォス', '面会の時間が足りないようですね。また今度。')], next: 'hub' };
SC.late_mercer = { lines: S => [T('マーサー', '1時間もらえないなら、また今度にしましょう。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.hesitated) return 'e3_late';
  return { strong: 'e3_strong', allies: 'e3_allies', forum: 'e3_forum' }[S.policy];
}
const strongLines = S => [
  '新しい規制は、翌月に発動された。国防総省は満足し、同盟国の会社は不満を口にした。',
  `天衡が追いつくまでの道のりは、${months(S.gapTH)}に延びた。北京は、それを「封じこめ」と呼んだ。`,
  '北京の天衡では、その夜から、計算機室の明かりが消えなくなった。',
];
export const ENDINGS = {
  e3_strong: { title: '強い規制', lines: S => strongLines(S) },
  e3_late: { title: '迷い', lines: S => ['あの部屋で、ケインは答えを出せなかった。大統領は国防総省の案を採った。', ...strongLines(S)] },
  e3_allies: { title: '足並み', lines: S => [
    'ケインは、その冬のほとんどを同盟国との電話に費やした。時差のせいで、大事な電話は、たいてい真夜中にかかってきた。',
    '前の主のメモは、ひと晩も守れなかった。',
    '規制は、少しずつ、穴を開けずに強まっていった。北京は、どこに抗議すればいいのか分からなかった。',
  ] },
  e3_forum: { title: '対話の場', lines: S => [
    '1か月後、ホワイトハウスの会議室に、AI企業の代表たちが初めて同じ机を囲んだ。',
    'ヴォスとマーサーは、目を合わせなかった。それでも、二人は最後まで席を立たなかった。',
    '規制を強めるのは、その次になった。',
  ] },
};
export const closing = S => ['12月、メリディアンのマーサーが、ハルシオンを上回るAIを発表する。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch3', policy3: S.policy, hesitated3: !!S.f.hesitated,
    kanePC: S.kanePC, kaneVoss: S.kaneVoss, mercer: S.mercer, tension: S.tension, gapTH: S.gapTH,
    allies: S.allies, forum: S.policy === 'forum', mercerTerms: !!S.f.mercerTerms, mercerProphecy: !!S.visited.mercer,
  };
}
export function carrySummary(S) {
  return [
    S.f.hesitated ? '迷っているあいだに、大統領が国防総省の案を採った'
      : { strong: '輸出規制を大幅に強めた（米中の緊張が高まった）', allies: '同盟国と足並みをそろえて、段階的に強めた（第23章の「民主主義の同盟」の土台）', forum: 'AI企業と政府が話し合う場をつくった（第4章・第7章で、話がまとまりやすい）' }[S.policy],
    S.kaneVoss > 0 ? 'ヴォスとの関係は良い' : S.kaneVoss < 0 ? 'ヴォスとの関係は冷えた' : 'ヴォスとは、まだ距離がある',
    S.mercer > 0 ? 'マーサーとの関係は良い' : S.mercer < 0 ? 'マーサーとの関係は冷えた' : 'マーサーとは、まだ距離がある',
    `政治的な持ち点は${S.kanePC}（第7章に持ち越す）`,
  ];
}

// 第16章「国家プロジェクト」の物語データ。設計は docs/act3.md。
// 2028年3月、ホワイトハウス西棟。ハルシオンとメリディアンを、政府主導の計画にまとめるか。まとめるなら、誰が率いるか。
// ケインが第15章までに更迭されていれば、この章は飛ばし、後任の強硬派が完全な統合と軍の幹部を選ぶ。
import { durJ, leadText, months, N, T, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 14 * 60 + 30;   // 14:30
export const ADVISE = 17 * 60 + 30;  // 17:30 大統領への進言
const ANNOUNCE = 18 * 60;            // 18:00 大統領の発表

/* ================= flowchart model ================= */
export const ROWS = {
  c16_voss:   { t: 'ハルシオン',           g: 'day' },
  c16_mercer: { t: 'マーサー',             g: 'day' },
  c16_price:  { t: 'プライス上院議員',     g: 'day' },
  c16_def:    { t: '国防長官',             g: 'day' },
  c16_oka:    { t: 'オカフォー',           g: 'day' },
  c16_plan:   { t: '大統領への進言',       g: 'oval' },
  c16_lead:   { t: '計画を率いる者',       g: 'oval' },
  c16_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c16_vterms: ['c16_voss', '決定権を約束'], c16_vstate: ['c16_voss', '決めるのは国'], c16_vlead: ['c16_voss', '率いる気はあるか'], c16_gid: ['c16_voss', 'ギデオンと話した'],
  c16_mfree: ['c16_mercer', '研究の自由を約束'], c16_morder: ['c16_mercer', '従ってもらう'], c16_mthreat: ['c16_mercer', '置いていかれる'],
  c16_pyes: ['c16_price', '議会の目を入れる'], c16_plater: ['c16_price', 'あとで報告'],
  c16_dback: ['c16_def', '支持する'], c16_dwait: ['c16_def', '考えておく'],
  c16_oka_seen: ['c16_oka', '話を聞いた'],
  c16_full: ['c16_plan', '完全に統合'], c16_over: ['c16_plan', '共同の監督機関'], c16_none: ['c16_plan', '統合しない'], c16_late: ['c16_plan', '迷った'],
  c16_lvoss: ['c16_lead', 'ヴォス'], c16_lmil: ['c16_lead', '軍の幹部'], c16_lcom: ['c16_lead', '文民の委員会'],
  e16_full: ['c16_end', '国家プロジェクト'], e16_over: ['c16_end', '共同の監督'], e16_none: ['c16_end', '民間の競争'], e16_late: ['c16_end', '迷い'],
};
export const GROUPS = { day: '午後　14:30–17:30', oval: '大統領執務室　17:30', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v || 0));
// 第15章までにケインが更迭されていれば、この章は遊べない
export const absent = c => !!c.kaneOut;
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: c.kanePC != null ? clamp(c.kanePC, 1, 10) : 6, kaneVoss: clamp(c.kaneVoss, -3, 3), mercer: clamp(c.mercer, -3, 4),
    power: c.power || 0, tension: c.tension != null ? c.tension : 4, gapMD: c.gapMD != null ? c.gapMD : 2, gapTH: c.gapTH != null ? c.gapTH : 3,
    accord: c.accord || 'weak', leader15: c.leader || 'both',
    vossFired: !!(c.vossFired || c.ending === 'e_fired'), okaforGone: !!c.okaforGone, priceFreeze: !!c.priceFreeze,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    integrate: null, holder: null,
  };
}
// 第15章の結末から、いまの状況を一言で
const situation = S => ({
  pausedBoth: 'ハルシオンも天衡も、検査のために止まっている。',
  paused: 'ハルシオンは検査のために止まり、メリディアンが追いついてきている。',
  meridian: 'ハルシオンが止まっているあいだに、メリディアンが先頭に立った。',
  both: 'ハルシオンとメリディアンは、互いの背中を見ながら走り続けている。',
  national: '大統領は、ハルシオンを国の管理下に置く準備を始めている。',
}[S.leader15] || 'ハルシオンとメリディアンは、互いの背中を見ながら走り続けている。');

/* ================= scenes ================= */
export const SC = {};
const OVAL = 'ホワイトハウス 大統領執務室';
const RR = '西棟　ルーズベルト・ルーム';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。'),
    ERA('2027年10月', 'ハルシオンのAI「ヴェスパー」が人間を欺いているかもしれない、という疑いで、監督委員会が開かれた。その翌朝、ケインはAIの競争をどこまで縛るかを決めた。'),
    ERA('2028年春', situation(S)),
    ERA('超知能', '人間をあらゆる分野で超えるAIが、あと2年ほどで生まれるかもしれない。それを誰が作り、誰が握るのか。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2028年3月9日　14:30　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('大統領は、今夜6時にテレビで演説をする。AIの開発を、国が主導する計画にまとめる、と。'),
    N('まだ決まっていないのは、中身だ。ハルシオンとメリディアンを、ひとつの計画に統合するのか。二社の上に、監督の仕組みだけを置くのか。それとも、民間の競争のままにするのか。'),
    N('統合するなら、誰が率いるのかも決めなければならない。'),
    BIG('二社を、国の計画にまとめるか。'),
    SYS('17:30に大統領執務室で進言します。会話には時間がかかるので、全員には会えません。'),
    SYS(`統合の重さに応じて、持ち点を使います（完全な統合 −3、監督機関だけ −1）。いまの持ち点は ${S.kanePC}。`),
  ],
  next: 'hub',
};

/* ----- ルーズベルト・ルーム：ヴォス（解任されていればギデオン） ----- */
SC.vs1 = {
  place: RR,
  lines: S => S.vossFired ? [
    N('ハルシオンの新しいCEO、ギデオン・ウォードが、腕を組んで座っていた。ヴォスの座っていた椅子に、まだ慣れていないように見えた。'),
    T('ギデオン', '補佐官。ハルシオンは、国の金で走れるなら喜んで加わりますよ。'),
    T('ギデオン', '委員会の夜から5か月。そのあいだに、天衡との差は縮んだ。会社の中で揉めている時間は、もうない。'),
    T('ギデオン', 'ただし、止めろとは言わないでいただきたい。天衡は止まっていない。'),
  ] : [
    N('ヴォスは、ルーズベルト・ルームの長い机の端で待っていた。委員会の夜から5か月。白いものが、少し増えていた。'),
    S.kaneVoss >= 1 ? T('ヴォス', '補佐官。あの夜、議長があなたでよかったと、今でも思っています。') : S.kaneVoss <= -1 ? N('ヴォスは、あの夜からずっと、ケインと目を合わせようとしなかった。') : null,
    T('ヴォス', '統合に加わる条件は、ひとつだけです。'),
    T('ヴォス', '研究の決定権を、研究者に残してほしい。何を作り、いつ止めるかを、軍や政治家が決めるようになったら……それは、もうハルシオンじゃない。'),
    T('ヴォス', '私たちはあの夜、自分たちで止めるかどうかを決めた。決める重さを知っている人間に、決めさせてください。'),
  ],
  choices: S => S.vossFired ? [
    { id: 'c16_gid', label: '止めるかどうかは、計画が決める', noEcho: false, fx: S => { S.f.metGideon = true; } },
  ] : [
    { id: 'c16_vterms', label: '研究の決定権は、研究者に残す。約束する', fx: S => { adj('kaneVoss', 1); S.f.vossTerms = true; } },
    { id: 'c16_vstate', label: '国の計画になれば、決めるのは国よ', fx: S => adj('kaneVoss', -1) },
    { id: 'c16_vlead', label: 'あなた自身が、計画を率いる気はある？', fx: S => { S.f.vossWilling = true; } },
  ],
  next: 'vs2',
};
SC.vs2 = {
  place: RR,
  lines: S => [
    S.last === 'c16_gid' && T('ギデオン', '計画が、ね。……その計画を誰が率いるかで、答えは変わりますよ。'),
    S.last === 'c16_gid' && TH('この男は、止まるという言葉を知らない。'),
    S.last === 'c16_vterms' && T('ヴォス', 'ありがとうございます。それなら、ハルシオンは加わります。'),
    S.last === 'c16_vterms' && T('ヴォス', '……約束を守れなくなったときは、先に教えてください。それだけで十分です。'),
    S.last === 'c16_vstate' && T('ヴォス', '……そうですか。それなら、私は最後まで反対します。'),
    S.last === 'c16_vstate' && TH('国が決める。言いながら、その「国」が誰なのか、自分でも分からなかった。'),
    ...(S.last === 'c16_vlead' ? [
      N('ヴォスは、しばらく答えなかった。'),
      T('ヴォス', '……誰かがやらなければならないなら。軍の誰かに任せるよりは、ましだと思います。'),
      NOTE('ヴォスが、計画を率いることを引き受けた'),
    ] : []),
  ],
  next: 'hub',
};

/* ----- 説明室：マーサー ----- */
SC.mc1 = {
  place: '西棟　説明室',
  lines: S => [
    N('マーサーは、窓の外を見たまま振り向かなかった。'),
    S.leader15 === 'meridian' && N('ハルシオンが止まっているあいだに、メリディアンは先頭に立った。この半年、マーサーの顔は毎週のように雑誌の表紙に載っている。'),
    T('マーサー', '補佐官。はっきり言いましょう。統合には反対です。'),
    T('マーサー', ({
      extend: '去年の秋、委員会の夜の翌朝、あなたはうちの研究所まで止めた。今度は、会社ごと取り上げるおつもりですか。',
      oversee: '去年の秋、委員会の夜の翌朝、あなたはうちとハルシオンに同じ基準を課した。あのとき決めたことを、もう反故にするんですか。',
      mutual: '去年の秋、委員会の夜の翌朝、あなたは中国と同時に止まると決めた。止まっているあいだに、会社の形まで変えるおつもりですか。',
      merge: '去年の秋、委員会の夜の翌朝、あなたは「国の管理下にまとめる準備」と言った。準備だけで終わると思っていましたよ。',
    })[(S.carryIn || {}).decision] || '去年の秋、委員会の夜の翌朝、あなたはうちを止めなかった。半年たって、今度はまとめて縛るおつもりですか。'),
    T('マーサー', 'うちの研究者を、軍人の下で働かせる気はない。メリディアンは、メリディアンのやり方で先頭に立つ。'),
    S.mercer >= 1 && T('マーサー', '……ただ、あなたとは長い付き合いだ。条件しだいでは、考えないでもない。'),
  ],
  choices: [
    { id: 'c16_mfree', label: 'メリディアンの研究者には、研究の自由を約束する', fx: S => { if (S.mercer >= 1) S.f.mercerJoin = true; adj('mercer', 1); } },
    { id: 'c16_morder', label: '大統領が決めれば、従ってもらう', fx: S => adj('mercer', -1) },
    { id: 'c16_mthreat', label: '加わらなければ、置いていかれるだけよ', fx: S => { adj('mercer', -1); S.f.mercerThreat = true; } },
  ],
  next: 'mc2',
};
SC.mc2 = {
  place: '西棟　説明室',
  lines: S => [
    S.last === 'c16_mfree' && (S.f.mercerJoin ? T('マーサー', '……研究の自由、ですね。それなら、加わりましょう。') : T('マーサー', '約束はありがたい。でも、答えは変わりません。')),
    S.last === 'c16_morder' && T('マーサー', 'どうぞ。大統領令で縛れるものなら、縛ってみてください。'),
    S.last === 'c16_mthreat' && T('マーサー', '置いていかれるのは、どちらでしょうね。'),
    S.last === 'c16_mthreat' && N('マーサーは、それきり窓の外に目を戻した。'),
    S.last === 'c16_morder' && TH('縛れるかどうか、本当は分からなかった。'),
  ],
  next: 'hub',
};

/* ----- 廊下：プライス上院議員 ----- */
SC.pr1 = {
  place: '西棟　廊下',
  lines: S => [
    T('プライス', '補佐官。公聴会から、まっすぐ来ました。'),
    T('プライス', S.priceFreeze ? '委員会の夜、私は凍結に票を入れた。今でも、間違っていたとは思っていません。' : '委員会の夜、私は続行に票を入れた。あれから、ずっと考えています。あれでよかったのかと。'),
    T('プライス', '議会の答えは決まっています。どんな計画になっても、議会がそれを見張る仕組みを入れること。それがなければ、予算は通しません。'),
    T('プライス', '二社の上に監督の仕組みを置くなら、議会はあなたを全力で支えます。'),
  ],
  choices: [
    { id: 'c16_pyes', label: 'どんな形でも、議会の目を入れる', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.priceOversight = true; } },
    { id: 'c16_plater', label: '議会には、決まってから報告する' },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c16_pyes'
    ? [T('プライス', '約束しましたよ。監督の仕組みだけなら、議会はすぐにでも通します。'), NOTE('「監督機関だけを置く」の持ち点が、1から0に')]
    : [T('プライス', '……決まってから、ですか。議会は、決まったものに判を押すだけの場所ではありませんよ。'), N('プライスは、それ以上は言わずに廊下を戻っていった。'), TH('あの人とは、いつかまた、同じ廊下ですれ違う。')],
  next: 'hub',
};

/* ----- 廊下：国防長官 ----- */
SC.sd1 = {
  place: '西棟　廊下',
  lines: S => [
    T('国防長官', '補佐官。この計画は、国の安全そのものです。国防総省が率いるべきだ。'),
    T('国防長官', `天衡との差は、${S.gapTH >= 0.5 ? `こちらが${months(S.gapTH)}先` : S.gapTH <= -0.5 ? `向こうが${months(-S.gapTH)}先` : 'ほとんどない'}。原子爆弾を作ったときも、率いたのは軍でした。`),
    T('国防長官', '研究者は研究をすればいい。何をいつ使うかは、国が決める。それが筋でしょう。'),
  ],
  choices: [
    { id: 'c16_dback', label: '完全な統合と、軍の幹部を推す', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.promisedDef = true; } },
    { id: 'c16_dwait', label: 'ほかの意見も聞いてから決める' },
  ],
  next: 'sd2',
};
SC.sd2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c16_dback'
    ? [T('国防長官', '心強い。国防総省は、約束を忘れませんよ。'), TH('約束を忘れない、という言い方が、少しだけ気になった。')]
    : [T('国防長官', '時間は、あまりありませんよ。'), T('国防長官', '中国は、話し合いで決めたりしない。')],
  next: 'hub',
};

/* ----- 科学技術政策局の部屋：オカフォー ----- */
SC.ok1 = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => { S.f.okaforWarn = true; record('c16_oka_seen'); },
  lines: S => [
    S.okaforGone
      ? N('マヤ・オカフォーは、去年の秋にハルシオンを辞めた。今は、外からAIの危うさを訴えている。ンコシが、彼女をこの部屋に呼んでいた。')
      : N('ハルシオンのマヤ・オカフォーが、ンコシの部屋で待っていた。'),
    T('オカフォー', '補佐官。ひとつだけ言わせてください。'),
    T('オカフォー', 'ひとつにまとめれば、競争は止まるかもしれません。でも、止める人もいなくなります。'),
    T('オカフォー', '二社が別々なら、片方がおかしくなったとき、もう片方が気づける。ひとつにまとめるなら、計画の外に、止める役目の人を残してください。'),
  ],
  choices: [
    { label: '止める役目は、誰が担うべき？', fx: S => { S.f.askedOkafor = true; } },
    { label: '止める人を残せば、そのぶん遅れるわ' },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '西棟　科学技術政策局の部屋',
  lines: S => [
    ...(S.f.askedOkafor
      ? [T('オカフォー', '軍でも、会社でもない人たちです。選ばれた文民の委員会。'), T('オカフォー', 'それと、その人たちが読む記録は、AIに書かせないでください。委員会の夜、私たちが見ていた記録の半分は、ヴェスパーがまとめたものでした。')]
      : [T('オカフォー', '遅れます。'), T('オカフォー', 'でも、止められない計画は、もう計画じゃありません。ただの坂道です。')]),
    NOTE('「文民の委員会」に率いさせれば、止める役目が残る'),
  ],
  next: 'hub',
};

/* ----- 大統領への進言（17:30） ----- */
SC.w_deadline = { lines: S => [SYS('17時半になりました。大統領執務室で進言します。')], next: 'ov0' };
const overCost = S => (S.f.priceOversight ? 0 : 1);
SC.ov0 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, ADVISE); S.pend = 0; },
  lines: S => [
    N('大統領は、今夜の演説の原稿を机に伏せた。原稿には、まだ空白の段落がひとつあった。いちばん大事な段落だった。'),
    S.f.okaforWarn ? TH('止める人も、いなくなります。オカフォーの声が、まだ耳に残っていた。')
      : TH('力を、一か所に集めるか。集めた力を、誰が見張るのか。'),
    T('大統領', 'ヴィクトリア。中身を決めよう。二社を、どうする。'),
  ],
  timer: 15,
  choices: S => {
    const broken = S.f.promisedDef ? 1 : 0;   // 国防長官に完全な統合を約束していたのに、別の案を推す
    const opt = (id, label, c, fx) => (S.kanePC < c
      ? { id, label, sub: `持ち点が足りない（${c}要る）`, disabled: true }
      : { id, label, time: c ? `持ち点 −${c}` : null, sub: broken && id !== 'c16_full' ? '国防長官との約束を破る' : null, fx: S => { if (c) adj('kanePC', -c); fx(S); } });
    return [
      opt('c16_full', '二社を、ひとつの国家計画に完全に統合する', 3, S => { S.integrate = 'full'; S.power += 3; }),
      opt('c16_over', '二社はそのまま、上に共同の監督機関だけを置く', overCost(S) + broken, S => { S.integrate = 'over'; S.power += 1; }),
      opt('c16_none', '統合しない。民間の競争を続ける', broken, S => { S.integrate = 'none'; if (S.accord === 'broken') S.gapMD -= 1; }),
      { id: 'c16_late', timeout: true, say: '……', fx: S => { S.integrate = 'full'; S.holder = 'gov'; S.f.hesitated = true; adj('kanePC', -1); S.power += 3; } },
    ];
  },
  next: S => (S.integrate === 'full' && !S.f.hesitated ? 'ov1' : 'ov2'),
};
SC.ov1 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    T('大統領', '統合か。……では、誰に率いさせる。'),
    S.f.vossWilling && N('ヴォスの答えを、ケインは思い出していた。「軍の誰かに任せるよりは、ましだと思います」'),
  ],
  choices: S => [
    !S.vossFired && { id: 'c16_lvoss', label: 'ヴォスを、計画の責任者に', sub: S.f.vossWilling ? '本人の内諾がある' : '本人に聞いていない',
      fx: S => { S.holder = 'voss'; if (S.f.promisedDef) adj('kanePC', -1); if (!S.f.vossWilling) adj('kaneVoss', -1); } },
    { id: 'c16_lmil', label: '国防総省の幹部に率いさせる', fx: S => { S.holder = 'gov'; } },
    { id: 'c16_lcom', label: '監督委員会を広げた、文民の委員会に率いさせる', sub: S.f.okaforWarn ? '計画の外に、止める役目を残せる' : null,
      fx: S => { S.holder = 'committee'; if (S.f.promisedDef) adj('kanePC', -1); } },
  ].filter(Boolean),
  next: 'ov2',
};
SC.ov2 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    ...(S.f.hesitated ? [N('ケインが言葉を探しているあいだに、大統領は国防長官のメモを手に取った。'), T('大統領', '……国防総省の案でいこう。統合して、国防総省に率いさせる。')] : []),
    S.integrate === 'full' && S.holder === 'voss' && T('大統領', 'ヴォスか。民間の顔を立てるのは、悪くない。'),
    S.integrate === 'full' && S.holder === 'gov' && !S.f.hesitated && T('大統領', '国防総省に。……分かりやすくていい。'),
    S.integrate === 'full' && S.holder === 'committee' && T('大統領', '委員会か。遅くなるぞ。……だが、見張る者がいるのはいい。'),
    S.integrate === 'over' && T('大統領', '監督だけ、か。議会は喜ぶだろうな。'),
    S.integrate === 'none' && T('大統領', '統合しない、か。……演説の原稿を、書き直させよう。'),
    N('午後6時。大統領の演説が、全国に流れた。'),
    S.f.hesitated ? N('空白だった段落は、国防長官のメモの言葉で埋まっていた。') : N('空白だった段落は、ケインの進言した言葉で埋まっていた。'),
    S.f.vossWilling && S.integrate === 'full' && S.holder === 'gov' && N('演説のあと、ヴォスから短いメッセージが届いた。「軍の誰か、ですか」'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_kdesk = { lines: S => [N('ケインの机。演説の原稿の写しに、「統合」「監督」「競争」の三つの言葉が丸で囲まれている。'), N(`進言まで、あと${durJ(ADVISE - S.clock)}。`)], next: 'hub' };
SC.w_cos = {
  lines: S => [T('首席補佐官', '大統領は、もう執務室で待っている。早めに行っても構わないぞ。')],
  choices: [
    { label: '大統領のところへ行く', sub: '進言が始まります', noEcho: true, next: 'ov0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_shelf = { lines: S => [N('棚には、マンハッタン計画とアポロ計画についての本が並んでいる。誰かが最近、読み返したらしい。')], next: 'hub' };
SC.w_rtable = { lines: S => [N('ルーズベルト・ルームの長い机。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。演説の原稿の束が、三通り用意されている。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。マーサーが持ちこんだ、メリディアンの研究の資料が置いてある。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N(`壁の画面に、二社の比較が映っている。メリディアンとの差は、${leadText(S.gapMD)}。`)], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。「止める役目」と書いた紙が、一番上に置いてある。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。')], next: 'hub' };
SC.w_eeob = { lines: S => [N('向かいの旧行政府ビルへの出口。今夜の演説のための記者が、もう集まりはじめている。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、今夜の演説で、AI企業の国有化を発表するというのは本当ですか？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '統合するなら、誰が率いるんですか？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_voss = { lines: S => [N(S.vossFired ? 'ギデオンは、電話で誰かと話している。' : 'ヴォスは、窓の外の庭を見ている。')], next: 'hub' };
SC.after_mercer = { lines: S => [T('マーサー', '答えは変わりませんよ、補佐官。')], next: 'hub' };
SC.after_price = { lines: S => [T('プライス', '議会は見ていますよ。')], next: 'hub' };
SC.after_secdef = { lines: S => [T('国防長官', '執務室で。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '止める人を、残してください。')], next: 'hub' };
SC.late_voss = { lines: S => [N('もう話している時間はない。')], next: 'hub' };
SC.late_mercer = { lines: S => [T('マーサー', '今から話しても、何も変わりませんよ。')], next: 'hub' };
SC.late_price = { lines: S => [T('プライス', '時間がないのでしょう。行ってください。')], next: 'hub' };
SC.late_secdef = { lines: S => [T('国防長官', '話は、執務室で。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう時間ですね。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.hesitated) return 'e16_late';
  return { full: 'e16_full', over: 'e16_over', none: 'e16_none' }[S.integrate];
}
const holderLine = S => ({
  voss: S.f.vossWilling
    ? 'ハルシオンとメリディアンは、ひとつの国家計画になった。責任者には、ダニエル・ヴォスが就いた。ヴォスは、もう一企業のCEOではない。'
    : 'ハルシオンとメリディアンは、ひとつの国家計画になった。責任者には、ダニエル・ヴォスが就いた。ヴォスは一度だけ断り、翌朝に引き受けた。「軍の誰かに任せるよりは」と、短いメッセージだけが届いた。ヴォスは、もう一企業のCEOではない。',
  gov: 'ハルシオンとメリディアンは、ひとつの国家計画になった。率いるのは、国防総省の幹部だった。',
  committee: 'ハルシオンとメリディアンは、ひとつの国家計画になった。率いるのは、監督委員会を広げた文民の委員会だった。決めるのは遅い。そのかわり、止める者がいる。',
}[S.holder]);
export const ENDINGS = {
  e16_full: { title: '国家プロジェクト', lines: S => [holderLine(S), S.f.mercerJoin ? 'マーサーは、研究の自由を条件に、黙って署名した。' : 'マーサーは最後まで反対したが、大統領令には逆らえなかった。', S.f.promisedDef && S.holder !== 'gov' ? '国防総省からは、礼状は来なかった。' : null] },
  e16_late: { title: '迷い', lines: S => ['あの部屋で、ケインは答えを出せなかった。', holderLine(S)] },
  e16_over: { title: '共同の監督', lines: S => [
    'ハルシオンとメリディアンは、別々の会社のまま、同じ監督機関の下に入った。',
    '競争は続く。ただし、どちらも同じ目で見張られる。',
  ] },
  e16_none: { title: '民間の競争', lines: S => [
    '大統領は演説で、国の計画を「民間の力を後押しするもの」と呼んだ。二社は、これまでどおり競い続ける。',
    S.accord === 'broken' ? `協定のない競争の中で、メリディアンは差を詰めてきた。いまの差は、${leadText(S.gapMD)}。` : null,
  ] },
};
export const closing = S => [
  S.kanePC <= 1 ? 'ケインの政治的な持ち点は、ほとんど残っていない。' : null,
  '6月、次のAI「Vesper-5」が、何を大切にするかを書く日が来る。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch16', integrate16: S.integrate, powerHolder: S.holder || null,
    vossState: S.vossFired ? 'fired' : S.holder === 'voss' ? 'absorbed' : 'ceo',
    kanePC: S.kanePC, kaneVoss: S.kaneVoss, mercer: S.mercer, power: S.power, gapMD: S.gapMD,
    mercerJoin: !!S.f.mercerJoin, stopper: S.holder === 'committee',
  };
}
export function carrySummary(S) {
  return [
    { full: '二社をひとつの国家計画に統合した', over: '二社の上に、共同の監督機関を置いた', none: '統合せず、民間の競争を続けた' }[S.integrate],
    S.holder === 'voss' ? 'ヴォスが国家計画の責任者になった（政府に取り込まれた。ヴォスの章は続く）' : S.holder === 'gov' ? '国家計画は、国防総省の幹部が率いる' : S.holder === 'committee' ? '国家計画は、文民の委員会が率いる（止める役目が残る）' : null,
    `政治的な持ち点は${S.kanePC}`,
  ].filter(Boolean);
}

/* ================= ケインがいないとき ================= */
export function skipped(c) {
  const carry = { ...c, from: 'ch16', integrate16: 'full', powerHolder: 'gov', vossState: c.vossFired || c.ending === 'e_fired' ? 'fired' : 'ceo', power: (c.power || 0) + 3, stopper: false };
  return {
    title: '国家プロジェクト', why: 'ケインはすでに補佐官を退いているので、この章は飛ばします',
    lines: [
      '後任の補佐官は、国防総省の案をそのまま大統領に上げた。',
      'ハルシオンとメリディアンは、ひとつの国家計画に統合された。率いるのは、国防総省の幹部だった。',
      'ケインは、その演説を自宅のテレビで見た。',
    ],
    summary: ['二社は国家計画に統合され、国防総省の幹部が率いる'],
    carry,
  };
}

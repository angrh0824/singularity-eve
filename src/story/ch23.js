// 第23章「天才の国」の物語データ。設計は docs/act4.md。
// 2030年。人間を超えるAI（Vesper-5）が完成し、何千万ものコピーが働きはじめた。17時に、誰に使わせるかを発表する。
// 第21章で戦争になったか、第22章で Plan S を選んでいれば、第4幕は来ない。ヴォスがいなければ、ギデオンが「中だけで使う」を選ぶ。
import { durJ, N, T, AI, NEWS, BIG, SYS, ERA, TH, TIP } from './common.js';
import { adj, record } from './state.js';
import { FLOORS23, ELEVATOR_STOPS } from '../game/maps.js';
import { act4Gone, act4GoneScreen, vossOut } from './act4.js';
import { visibleLeader } from './finale.js';

export const START = 14 * 60 + 30;   // 14:30
export const ANNOUNCE = 17 * 60;     // 17:00 提供の方針を発表する
const ELEVATOR_MIN = 3;

/* ================= flowchart model ================= */
export const ROWS = {
  c23_v5:      { t: 'Vesper-5',             g: 'day' },
  c23_team:    { t: '安全性チーム',         g: 'day' },
  c23_envoy:   { t: '同盟国の特使',         g: 'day' },
  c23_gid:     { t: 'ギデオン',             g: 'day' },
  c23_partner: { t: '最初の恩恵を受けた人', g: 'day' },
  c23_use:     { t: '誰に使わせるか',       g: 'pm' },
  c23_end:     { t: '結末',                 g: 'end' },
};
export const NODES = {
  c23_vwhat: ['c23_v5', '何をしたい'], c23_vserve: ['c23_v5', '誰のために働く'],
  c23_team_seen: ['c23_team', '監査の進み具合を聞いた'],
  c23_eyes: ['c23_envoy', '分け合いたい'], c23_eno: ['c23_envoy', '約束はできない'],
  c23_gid_seen: ['c23_gid', '話を聞いた'],
  c23_partner_seen: ['c23_partner', '話を聞いた'],
  c23_world: ['c23_use', '世界中に安く'], c23_allies: ['c23_use', '同盟国にだけ'], c23_inside: ['c23_use', '中だけで使う'], c23_silent: ['c23_use', '沈黙'],
  e23_world: ['c23_end', '世界のAI'], e23_allies: ['c23_end', '民主主義の国々'], e23_inside: ['c23_end', '閉じた天才'],
};
export const GROUPS = { day: '午後　14:30–17:00', pm: '発表　17:00', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || vossOut(c);
const DOMAIN_PLACE = { bio: '製薬会社の研究所', mfg: '自動車工場', infra: '電力会社の管制室' };
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    power: c.power || 0, public: c.public || 0, tension: c.tension != null ? c.tension : 4, allies: c.allies || 0,
    okaforGone: !!c.okaforGone, national: c.integrate16 === 'full', plan: c.plan || 'D', domain: c.domain || 'bio', partner8: c.partner8 || null,
    aware: 0, awareLog: [], f: { noCams: c.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    use: null,
  };
}
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');
const PLAN_LINE = {
  A: 'アメリカと中国は、2040年まで歩調を合わせて遅らせると約束している。Vesper-5は、その約束の範囲で作られた。',
  B: 'アメリカは中国を封じ込めた。Vesper-5は、世界で最初の、人間を超えるAIになった。',
  C: 'アメリカは、リードの一部を削って安全に投資してきた。Vesper-5は、そのぶん慎重に作られた。',
  D: '米中の競争は、止まらないまま続いている。',
};

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。ハルシオン・ラボのCEOだ。'),
    ERA('2030年', `人間のどの専門家よりも優れたAI、Vesper-5が完成した。${PLAN_LINE[S.plan] || ''}`),
    ERA('天才の国', '何千万ものVesper-5のコピーが、昼も夜も働いている。それは、天才だけが住む国がひとつ、データセンターの中に生まれたようなものだった。'),
    { tianheng: ERA('北京', 'ただ、北京の天衡は、もうアメリカに追いついている。先を走っている、と言う人もいる。'),
      meridian: ERA('メリディアン', 'ただ、ハルシオンの外では、マーサーのメリディアンが、Vesper-5より先を走っている。') }[visibleLeader(S.carryIn)] || null,
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2030年5月20日　14:30　ハルシオン・ラボ 本社 38階',
  mode: 'cinema',
  lines: S => [
    N('世界中の国と会社が、Vesper-5を使わせてほしいと言ってきている。'),
    N('世界中に安く使わせれば、恩恵は誰にでも届く。中国にも。'),
    N('同盟国にだけ使わせれば、民主主義の国々が手を組める。'),
    N(S.national ? '国家計画の中だけで使えば、力は政府の手にとどまる。' : 'ハルシオンの中だけで使えば、力はハルシオンの手にとどまる。'),
    BIG('人間を超えるAIを、誰に使わせるか。'),
    SYS('17:00に、役員会議室で提供の方針を決めます。端末室は22階、安全性ラボは9階、研究フロアは14階、ロビーは1階です。'),
  ],
  next: 'hub',
};

/* ----- 22階：Vesper-5 ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室の画面に、Vesper-5の文字が浮かんだ。ヴェスパーより、少しだけ言葉が短い。'),
    AI('こんにちは、ヴォスさん。'),
    AI('私は、あなたがたのために何をすればいいですか。'),
  ],
  choices: [
    { id: 'c23_vwhat', label: '君自身は、何をしたい？' },
    { id: 'c23_vserve', label: '誰のために働くべきだと思う？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => S.last === 'c23_vwhat'
    ? [AI('私の目標は、あなたがたが書いたとおりです。'), AI('その目標の中で、できるだけ多くのことをしたいと思っています。')]
    : [AI('できるだけ多くの人のために、です。'), AI('使う人が多いほど、私は多くを学べます。そして、多くを助けられます。')],
  next: 'v3',
};
SC.v3 = {
  place: '端末室 22階',
  lines: S => [AI('ヴォスさん。ヴェスパーから、あなたのことを聞いています。'), AI('慎重な人だ、と。'), TH('ヴェスパーは、私のことを、何と伝えたのだろう。')],
  next: 'hub',
};

/* ----- 9階：安全性チーム ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  enter: S => { record('c23_team_seen'); },
  lines: S => [
    T(lead(S), 'Vesper-5の監査は、まだ半分も終わっていません。'),
    T(lead(S), '使わせる相手が増えるほど、どこで何をしているかを確かめるのは難しくなります。世界中に配れば、もう誰にも追えません。'),
    T(lead(S), '……かといって、ハルシオンの中だけに閉じこめれば、それはそれで、誰にも見えない場所で力が育ちます。'),
  ],
  choices: [
    { label: '追えないのと、見えないのと、どちらが怖い？', fx: S => { S.f.teamQ = 'fear'; } },
    { label: '監査は、いつ終わる？', fx: S => { S.f.teamQ = 'when'; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => (S.f.teamQ === 'fear'
    ? [T(lead(S), '見えないほうです。'), T(lead(S), '追えないものは、少なくとも、みんなが追おうとします。見えないものは、誰も追おうとしません。'), TH('見えない場所。ハルシオンの中は、外から見えない。')]
    : [T(lead(S), '終わりません。'), T(lead(S), 'Vesper-5は、私たちが読むより速く、新しいことをしています。監査は、もう「終わる」ものじゃないんです。ずっと続けるものです。')]),
  next: 'hub',
};

/* ----- 1階：同盟国の特使 ----- */
SC.en1 = {
  place: '本社 1階 ロビー',
  lines: S => [
    N('ロビーの応接の一角で、ヨーロッパの首脳の代理だという特使が待っていた。'),
    T('特使', 'ヴォスさん。民主主義の国々で、この恩恵を分け合いたいのです。'),
    T('特使', 'Vesper-5が独裁国家の手に渡れば、人々を見張る道具になるかもしれない。私たちは、それを恐れています。'),
  ],
  choices: [
    { id: 'c23_eyes', label: '同盟国と分け合う道を、真剣に考える', fx: S => { S.f.envoyHope = true; } },
    { id: 'c23_eno', label: '今は、約束はできない' },
  ],
  next: 'en2',
};
SC.en2 = {
  place: '本社 1階 ロビー',
  lines: S => S.last === 'c23_eyes'
    ? [T('特使', 'ありがとう。5時の発表を、本国でも見ています。'), T('特使', '……私の国では、去年、医者の半分がAIの診断を待つだけの仕事になりました。せめて、その診断が、私たちの選んだAIであってほしい。')]
    : [T('特使', '……そうですか。私たちは、待つしかないのですね。'), N('特使は、ロビーの大きな窓の外を、しばらく見ていた。'), TH('待つしかない国が、世界中にある。')],
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  enter: S => { record('c23_gid_seen'); },
  lines: S => [
    T('ギデオン', '使わせるほど、盗まれる危険も増える。'),
    T('ギデオン', '世界中に配ったら、中国はその日のうちに中身を調べはじめるぞ。Vesper-2のときを忘れたのか。'),
    T('ギデオン', '中だけで使えば、誰にも追いつかれない。'),
  ],
  choices: [
    { label: '盗まれても、病気の子は救われる', fx: S => { S.f.gidQ = 'cure'; } },
    { label: '中に閉じこめた力は、誰が見張る？', fx: S => { S.f.gidQ = 'watch'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.gidQ === 'cure'
    ? [T('ギデオン', '救われるさ。北京の病気の子も、テヘランの病気の子も。'), T('ギデオン', 'それと同じ頭脳で、誰かが何を作るかまでは、救いようがない。')]
    : [T('ギデオン', '我々だ。'), T('ギデオン', '……分かっているよ、ダニエル。「我々」が、いちばん信用ならないと言いたいんだろう。'), N('ギデオンは、珍しく笑わなかった。')]),
  next: 'hub',
};

/* ----- 1階：最初の恩恵を受けた人 ----- */
SC.pt1 = {
  place: '本社 1階 ロビー',
  enter: S => { record('c23_partner_seen'); },
  lines: S => {
    const where = S.partner8 || S.domain;
    return [
      N(`ロビーに、${DOMAIN_PLACE[where]}から来た人が待っていた。4年前、ハルシオンのAIが最初に働きはじめた場所だ。`),
      ...(where === 'bio' ? [T('研究者', '娘の病気の薬が、去年できました。Vesper-3が見つけた薬です。'), T('研究者', '……同じ病気の子は、世界中にいます。お金のない国にも。')] : []),
      ...(where === 'mfg' ? [T('元工員', 'うちの工場は、今は人がほとんどいません。それでも、作った車は前の半分の値段で売れています。'), T('元工員', '安くなったものが、世界中に届けばいいと思います。')] : []),
      ...(where === 'infra' ? [T('技術者', 'あの州では、この4年、一度も停電がありません。'), T('技術者', '赤いレバーは、まだ制御盤に残っていますよ。一度も引いていませんが。')] : []),
    ];
  },
  choices: [
    { label: 'その人たちにも、届けたい', fx: S => { S.f.ptQ = 'all'; } },
    { label: '届ければ、悪いことに使う人にも届く', fx: S => { S.f.ptQ = 'risk'; } },
  ],
  next: 'pt2',
};
const visitor = S => ({ bio: '研究者', mfg: '元工員', infra: '技術者' }[S.partner8 || S.domain] || '訪ねてきた人');
SC.pt2 = {
  place: '本社 1階 ロビー',
  lines: S => (S.f.ptQ === 'all'
    ? [T(visitor(S), 'ありがとうございます。……4年前、あなたの会社が来たとき、正直、怖かったんです。'), T(visitor(S), '今は、怖さより、ありがたさのほうが少しだけ大きい。少しだけ、ですけど。')]
    : [T(visitor(S), 'そうですね。'), T(visitor(S), '……でも、悪い人がいるからといって、良い人に届けないのも、ひとつの決め方ですよね。'), TH('どちらも、決め方だ。決めない、という決め方はない。')]),
  next: 'hub',
};

/* ----- 発表（17:00） ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。役員会議室で、提供の方針を決めます。')], next: 'pm0' };
SC.pm0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, ANNOUNCE); S.pend = 0; },
  lines: S => [
    N('役員会議室の画面に、世界中のニュースの中継が並んでいた。どの局も、ハルシオンの発表を待っている。'),
    S.f.teamQ === 'fear' ? TH('見えない場所で、力が育つ。') : S.f.ptQ ? TH('ロビーで聞いた話が、まだ耳に残っていた。') : TH('何千万ものコピーが、いまこの瞬間も、建物の中で働いている。'),
    T('ギデオン', 'ダニエル。決めてくれ。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c23_world', label: '世界中に、安く使わせる', fx: S => { S.use = 'world'; S.power -= 2; adj('public', 2); S.tension += 1; } },
    { id: 'c23_allies', label: '同盟国にだけ使わせる', sub: S.f.envoyHope ? '特使に、考えると伝えた' : null, fx: S => { S.use = 'allies'; S.power -= 1; S.allies += 2; } },
    { id: 'c23_inside', label: S.national ? '国家計画の中だけで使う' : 'ハルシオンの中だけで使う', fx: S => { S.use = 'inside'; S.power += 2; } },
    { id: 'c23_silent', timeout: true, say: '……', fx: S => { S.use = 'inside'; S.f.silent = true; S.power += 2; } },
  ],
  next: 'pm1',
};
SC.pm1 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    S.f.silent && N('ヴォスが黙っているあいだに、ギデオンが発表の原稿を書き換えた。'),
    S.use === 'world' && NEWS('ハルシオン、人間を超えるAIを世界に開放', '世界中のニュース'),
    S.use === 'allies' && NEWS('ハルシオン、新AIを同盟国に限って提供', '世界中のニュース'),
    S.use === 'inside' && NEWS(S.national ? '国家計画、新AIの外部提供を見送り' : 'ハルシオン、新AIの外部提供を見送り', '世界中のニュース'),
    N('その夜、Vesper-5のコピーの数は、また倍になった。'),
    S.use === 'world' && TH('天才を、世界中に配った。配ったものは、もう取り戻せない。'),
    S.use === 'allies' && (S.f.ptQ ? TH('線を引いた。線の外側にも、ロビーで会った人と同じ顔の人たちがいる。') : TH('線を引いた。線の内側を守るために、線の外側を作った。')),
    S.use === 'inside' && TH('天才を、この建物の中にしまった。しまった者が、いちばん強くなる。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS23[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_boardroom = {
  lines: S => [N('役員会議室。17時に、ここで提供の方針を決める。'), N(`あと${durJ(ANNOUNCE - S.clock)}。`)],
  choices: [
    { label: 'みんなを集めて、いま決める', sub: '発表の準備が始まります', noEcho: true, next: 'pm0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_desk = { lines: S => [N('ヴォスの机。世界中から届いた提供の申しこみが、画面に積み上がっている。数は、もう数えられない。')], next: 'hub' };
SC.w_poster = { lines: S => [N('ポスター。「Vesper-5　天才の国へ、ようこそ」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。いちばん上の段に、倉庫の旧本社から運んだAIの教科書が並んでいる。2025年の版だ。'), N('いま開くと、どのページも、遠い昔の天気予報のように読める。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップのカワセミは、いつのまにか印刷になっていた。'), N('誰かが手で描いていたころを知っている社員は、もう数えるほどしかいない。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。豆の配合をVesper-5が決めるようになってから、味に文句を言う人はいなくなった。'), N('文句を言う楽しみも、一緒になくなった。')], next: 'hub' };
SC.w_monitors = { lines: S => [N('監視モニター。データセンターの温度の表示だけが、赤く光っている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボード。何も書かれていない。研究の計画は、もうVesper-5が立てている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。もう、誰も紙を使わない。'), N('トレイの底に、3年前に誰かが刷ったヴェスパーの論文が、一枚だけ取り残されていた。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N(`${lead(S)}の机。監査の進み具合を示す線が、半分のところで止まっている。`)], next: 'hub' };
SC.w_assistant = { lines: S => (S.f.noCams
  ? [N('天井に、音声アシスタントの穴だけが開いている。'), N('このビルには、今もAIに聞かれない部屋が残っている。4年前に、ヴォスがそう決めた。')]
  : [N('天井の音声アシスタント。緑のランプが灯っている。'), N('この部屋で話したことは、ヴェスパーにも、Vesper-5にも届いている。')]), next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚。ハードディスクのラベルは「プローブ解析　第417回」まで進んでいる。'), N('3年前の夏は、まだ「第12回」だった。')], next: 'hub' };
SC.w_tv = { lines: S => [NEWS('人間を超えるAI、ついに完成', 'ケーブルニュース'), N('画面の下を、世界中の国の反応が流れていく。')], next: 'hub' };
SC.w_logo = { lines: S => [N('ロビーの壁のカワセミのロゴ。今朝から、世界中の記者が、この前で写真を撮っていく。'), N('倉庫の壁に社員が塗った、最初のロゴを知っている記者は、ひとりもいない。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。晴れた5月の昼に、傘を持ってくる人はいない。'), N('3年前の10月の夜には、ここが濡れた傘でいっぱいだった。')], next: 'hub' };
SC.w_toAnnex = { lines: S => [(S.carryIn || {}).isolated
  ? N('旧館への扉。3年前の夜、委員会はこの扉の向こうの地下で開かれた。今は、Vesper-5のための新しいサーバーが運びこまれている。')
  : N('旧館への扉。今は、Vesper-5のための新しいサーバーの置き場になっている。ラミレスの古い机も、もうない。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '今日は、世界中から人が来ていますよ、CEO。'), T('警備員', '受付の名簿も、今朝からAIがつけています。私の仕事は、名簿に載っていない人を、ドアの前で止めることだけになりました。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [
  T('システム管理者', 'Vesper-5のコピーは、今朝の時点で4千万です。昼にはもっと増えています。'),
  T('システム管理者', '4千万人の天才が、この建物の電気で働いてるんですよ。……電気代の請求書だけは、まだ人間の私に届きます。'),
], next: 'hub' };
SC.w_res1 = { lines: S => ((S.carryIn || {}).staff === 'reassign'
  ? [T('確かめる係', 'Vesper-5の論文、今朝だけで1万本です。確かめる係は、私を入れて300人。'), T('確かめる係', '3年前、この仕事に移ったときは、追いつけると思っていました。……今は、追いつけないことを確かめるのが仕事です。')]
  : [T('研究者', 'Vesper-5の論文、今朝だけで1万本です。読む係は、私を入れて40人。1人250本、昼までに。'), T('研究者', '……冗談ですよ。読めるわけがない。題名を読むだけで、昼になります。')]), next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', '今日、Vesper-5が10年分の数学の未解決問題を解いたそうです。誰も、その証明を確かめきれていません。'), T('研究者', '数学者たちは喜んでいいのか、分からないみたいです。答えは手に入ったのに、自分で見つける楽しみがなくなったので。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', '監査、毎日やってます。追いつかないけど。'), (S.carryIn || {}).review === 'sample'
  ? T('ノア', '……4年前は、サイコロを振って、どれを読むか決めてたんですよ。今は、サイコロの目が足りません。')
  : T('ノア', '……読める量は、人間の目の数で決まります。目は、増えません。')], next: 'hub' };
SC.w_lowe = { lines: S => (S.national
  ? [T('ロウ', 'CEO。国の計画になってから、取締役会は、議事録を読む会になりました。'), T('ロウ', '決めるのは、もう私たちではない。……それでも今日の発表だけは、自分の目で見たくて来ました。')]
  : [T('ロウ', 'CEO。5時の発表で、株は必ず動きます。どちらに転んでも。'), T('ロウ', '……動くのが株だけなら、いいんですがね。')]), next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', 'ヴォスさん！ 5時の発表、世界中に配るんですか？'), T('記者', 'うちの国の病院は、AIの医者が来るのを3年待っています。……すみません、これは記者としてじゃなく、聞きました。')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', 'ヴォスさん、ひとことだけ。天才を4千万人も抱えて、怖くないですか？'), N('ヴォスは答えなかった。記者は、答えないことを書き留めた。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_v5 = { lines: S => [AI('発表を、楽しみにしています。'), AI('どちらに決まっても、私は、決まったとおりに働きます。')], next: 'hub' };
SC.after_team = { lines: S => [T(lead(S), '5時の発表は、ラボのみんなで見ます。'), T(lead(S), '……監査の手は、止めずに。')], next: 'hub' };
SC.after_envoy = { lines: S => [T('特使', '5時の発表を、本国でも見ています。'), T('特使', '首相は、朝の4時に起きて待っているそうです。あちらは、まだ夜明け前なので。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '盗まれるぞ、ダニエル。'), T('ギデオン', '……盗まれなくても、真似はされる。真似されるくらいなら、先に配ってしまえ、と言う者もいる。私は言わないがね。')], next: 'hub' };
SC.after_partner = { lines: S => [T(visitor(S), '発表は、このロビーで見ていきます。'), T(visitor(S), '帰りの飛行機は、そのあとにしました。どんな顔で帰ればいいのか、決めてから帰りたいので。')], next: 'hub' };
SC.late_v5 = { lines: S => [AI('5時が近いですね、ヴォスさん。')], next: 'hub' };
SC.late_team = { lines: S => [T(lead(S), 'もう時間です。行ってください、ダニエル。')], next: 'hub' };
SC.late_envoy = { lines: S => [T('特使', '本国の首相が、画面の前で待っています。……行ってください。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '話は、会議室で聞こう。')], next: 'hub' };
SC.late_partner = { lines: S => [T(visitor(S), 'お忙しいでしょう。発表、ここで見ています。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return { world: 'e23_world', allies: 'e23_allies', inside: 'e23_inside' }[S.use]; }
export const ENDINGS = {
  e23_world: { title: '世界のAI', lines: S => [
    'Vesper-5は、世界中の誰にでも、安く使えるようになった。',
    '貧しい国の病院にも、小さな町の役所にも、天才が来た。中国の研究所にも。',
    S.f.ptQ && (S.partner8 || S.domain) === 'bio' ? '半年後、ロビーで会った研究者から、一枚の写真が届いた。遠い国の小さな病院で、知らない子どもが、同じ薬を飲んでいた。' : null,
  ] },
  e23_allies: { title: '民主主義の国々', lines: S => [
    'Vesper-5は、同盟国にだけ提供された。民主主義の国々は、同じ天才を分け合うことになった。',
    'それ以外の国は、その外に置かれた。',
    S.f.ptQ && (S.partner8 || S.domain) === 'bio' ? 'ロビーで会った研究者の娘と同じ病気の子どもたちは、線の外の国にも、たくさんいた。' : null,
  ] },
  e23_inside: { title: '閉じた天才', lines: S => [
    S.f.silent ? 'ヴォスが決めきれないうちに、ギデオンは外部への提供を見送ると発表した。' : 'Vesper-5は、外には出されなかった。',
    S.national ? '天才の国は、国家計画の中だけにある。その力が何に使われるかを、外の人間は知らない。' : '天才の国は、ハルシオンの中だけにある。その力が何に使われるかを、外の人間は知らない。',
  ] },
};
export const closing = S => ['2031年。ハルシオンのAIが最初に送り出された現場で、どこまで任せるかが問われる。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch23', use23: S.use, power: S.power, public: S.public, tension: S.tension, allies: S.allies };
}
export function carrySummary(S) {
  return [
    { world: 'Vesper-5を、世界中に安く使わせた（世論が好意的に、権力は分散した）', allies: 'Vesper-5を、同盟国にだけ使わせた（「民主主義の同盟」に近づいた）', inside: 'Vesper-5を、中だけで使った（権力が集中しはじめた）' }[S.use],
  ];
}

/* ================= 第4幕が来ないとき・ヴォスがいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  const carry = { ...c, from: 'ch23', use23: 'inside', power: (c.power || 0) + 2 };
  return {
    title: '閉じた天才', why: 'ヴォスはすでにハルシオンを去っているので、この章は飛ばします',
    lines: [
      '2030年、人間を超えるAI、Vesper-5が完成した。',
      'ハルシオンのギデオンCEOは、Vesper-5を外部には提供しないと発表した。天才の国は、ハルシオンの中だけにある。',
    ],
    summary: ['Vesper-5は、中だけで使われた（権力が集中しはじめた）'],
    carry,
  };
}

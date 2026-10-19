// 第21章「海峡」の物語データ。設計は docs/act3.md。
// 2029年7月の深夜、ホワイトハウスの危機管理室。半導体の工場が集まる海峡で、米中の軍事的な緊張が高まっている。
// 戦闘の場面は描かない。ケインが見るのは、画面の地図と報告と、電話の声だけ。戦争になっても、危機管理室の静けさで章を終える。
// 個人的な糸：午前2時、母の施設から電話が来る。出れば15分。進言の前に、もう一人と話せる時間がなくなる。
import { durJ, months, N, T, NEWS, BIG, SYS, ERA, TH } from './common.js';
import { adj, record } from './state.js';
import { tieOf } from './personal.js';

export const START = 25 * 60 + 30;   // 1:30
export const DECIDE = 27 * 60;       // 3:00 大統領への進言
const ORDER = 28 * 60;               // 4:00 大統領が命令を出す

/* ================= flowchart model ================= */
export const ROWS = {
  c21_jcs:   { t: '統合参謀本部の報告', g: 'night' },
  c21_bj:    { t: '北京への電話',       g: 'night' },
  c21_nkosi: { t: 'ンコシ',             g: 'night' },
  c21_pres:  { t: '大統領',             g: 'night' },
  c21_momr:  { t: '母の電話',           g: 'night' },
  c21_adv:   { t: '大統領への進言',     g: 'adv' },
  c21_end:   { t: '結末',               g: 'end' },
};
export const NODES = {
  c21_jcs_seen: ['c21_jcs', '報告を聞いた'],
  c21_bj_seen: ['c21_bj', '本当の意図を聞いた'],
  c21_nk_seen: ['c21_nkosi', '話を聞いた'],
  c21_pres_seen: ['c21_pres', '呑める範囲を聞いた'],
  c21_mom: ['c21_momr', '廊下で母と話した'],
  c21_ease: ['c21_adv', '緩める'], c21_push: ['c21_adv', '押し返す'], c21_mil: ['c21_adv', '軍に任せる'],
  e21_ease: ['c21_end', '同時に引く'], e21_push: ['c21_end', '押し返した'], e21_mil: ['c21_end', '軍に任せた'], e21_war: ['c21_end', '海峡の戦争'],
};
export const GROUPS = { night: '深夜　1:30–3:00', adv: '進言　3:00', end: '結末' };

/* ================= state ================= */
export const absent = c => !!c.kaneOut;
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'sit',
    kanePC: c.kanePC != null ? Math.max(1, Math.min(10, c.kanePC)) : 6,
    tension: c.tension != null ? c.tension : 5, gapTH: c.gapTH != null ? c.gapTH : 3,
    channel: !!c.channel, geneva: c.geneva || 'none',
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    advice: null, war: false,
  };
}
// 窓口を通じて同時に引くのに要る持ち点（窓口がなければ、相手に伝える手段がなく重い。大統領の呑める範囲を知っていれば、言い方を選べる）
export const easeCost = S => (S.channel ? 2 : 4) - (S.f.presLimit ? 1 : 0);
// 戦争になる条件（docs/act3.md）。検証の合意があれば、互いの動きが見えているぶん、一段だけ持ちこたえる。
// 差が5か月以上あると、中国は引けば追いつけなくなるので、一段だけ早く戦争になる
const warLine = S => (S.geneva === 'agreed' ? 10 : 9) - (S.gapTH >= 5 ? 1 : 0);
const pushRisk = S => S.tension + 2 >= warLine(S);
function checkWar(S) {
  if (S.advice === 'push') return S.tension >= warLine(S);
  if (S.advice === 'mil') return S.tension >= warLine(S) + 1;
  return false;
}

/* ================= scenes ================= */
export const SC = {};
const SIT = 'ホワイトハウス 危機管理室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。'),
    ERA('海峡', 'AIに使う最新の半導体の、世界の生産の大部分は、ある海峡に面した工場で作られている。'),
    ERA('2029年7月', `この1週間、その海峡で、米中の艦船と航空機の動きが増えている。天衡とアメリカの差は、およそ${months(Math.max(0.5, S.gapTH))}。`),
    S.gapTH >= 4 && ERA('追い詰められた国', '差が開くほど、追う側は焦る。中国は、超知能をアメリカに先に作られる前に、半導体の工場を押さえようとしているのかもしれない。'),
    SYS('登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: SIT,
  dateline: '2029年7月19日　1:30　ホワイトハウス 危機管理室',
  mode: 'cinema',
  lines: S => [
    N('危機管理室の壁一面の画面に、海峡の地図が映っていた。小さな光の点が、ゆっくりと動いている。'),
    N('午前3時、大統領に進言する。午前4時、大統領が命令を出す。'),
    N('緩めるか。押し返すか。'),
    BIG('海峡の緊張を、緩めるか、押し返すか。'),
    SYS('3:00に進言します。会話には時間がかかるので、全員には会えません。'),
    S.channel ? SYS('北京との秘密の窓口が使えます（持ち点 −1）。') : SYS('北京と直接話せる窓口はありません。'),
  ],
  next: 'hub',
};

/* ----- 統合参謀本部の報告 ----- */
SC.jc1 = {
  place: '危機管理室 説明の席',
  enter: S => { S.f.jcs = true; record('c21_jcs_seen'); },
  lines: S => [
    T('統合参謀本部の将官', '補佐官。双方の動きを、地図でご説明します。'),
    N('将官が示したのは、地図の上の光の点の数と、その向きだけだった。それで十分だった。'),
    T('統合参謀本部の将官', 'こちらが押し返せば、向こうは引く。これまでは、いつもそうでした。'),
    S.gapTH >= 4 && T('統合参謀本部の将官', '……ただ、今回は、向こうに引く理由があるのかどうか、分かりません。'),
  ],
  next: 'hub',
};

/* ----- 北京への電話（秘密の窓口があるときだけ） ----- */
SC.bj1 = {
  place: '危機管理室 通話室',
  enter: S => { adj('kanePC', -1); S.f.bjIntent = true; record('c21_bj_seen'); },
  lines: S => [
    N('2年前に残した、一本だけの電話線。呼び出し音が3回鳴って、相手が出た。'),
    T('北京の声', '補佐官。この電話がつながってよかった。'),
    S.gapTH >= 4
      ? T('北京の声', '正直に言います。こちらは追い詰められています。あなたがたが超知能を先に作れば、私たちには何も残らない。工場を押さえろという声が、日に日に強くなっています。')
      : T('北京の声', '正直に言います。こちらにも、引く理由を探している者はいます。ただ、先に引いたと見られるわけにはいかない。'),
    T('北京の声', '同時に引くなら、こちらも引けます。同時に、です。'),
    SYS('中国側の本当の意図が分かりました。'),
  ],
  next: 'hub',
};
SC.w_bjphone2 = { lines: S => [N('通話室の電話。北京と直接話せる線は、ここにはない。')], next: 'hub' };

/* ----- ンコシ ----- */
SC.nk1 = {
  place: '危機管理室 科学技術政策局の席',
  enter: S => { S.f.nkosiWarn = true; record('c21_nk_seen'); },
  lines: S => [
    T('ンコシ', '補佐官。戦争になれば、AIの開発はどちらの国でも軍の手に渡ります。'),
    T('ンコシ', '検証も、合意も、止める仕組みも、全部なくなる。軍は、いちばん速く、いちばん強いAIを求めるだけです。'),
    S.geneva === 'agreed' && T('ンコシ', 'ジュネーブの合意で、向こうの研究所には、こちらの検査役がいます。彼らの報告では、向こうも本気で戦争を望んではいない。'),
  ],
  next: 'hub',
};

/* ----- 大統領 ----- */
SC.ps1 = {
  place: '危機管理室 大統領の席',
  enter: S => { S.f.presLimit = true; record('c21_pres_seen'); },
  lines: S => [
    T('大統領', 'ヴィクトリア。ひとつだけ言っておく。'),
    T('大統領', '私は、弱腰に見られたくない。だが、戦争を始めた大統領として記憶されたくもない。'),
    T('大統領', '引くなら、「同時に」でなければならない。こちらだけが引いたように見えるなら、私は呑めない。'),
    SYS('大統領が呑める範囲が分かりました。緩める進言に要る持ち点が、1少なくなります。'),
  ],
  next: 'hub',
};

/* ----- 進言（3:00） ----- */
SC.w_deadline = { lines: S => [SYS('午前3時になりました。大統領に進言します。')], next: 'ad0' };

/* ----- 個人的な糸：午前2時、母の電話 ----- */
const momCall = S => ({
  ai: [T('見守りのAI', 'ケインさま。お母さまが目を覚まされ、あなたを探して部屋の外へ出ようとされています。'), T('見守りのAI', '私がお話ししても、落ち着かれません。あなたの声を、聞きたがっていらっしゃいます。')],
  home: [N('自宅の見守りの画面に、母の部屋が映った。母はベッドの端に座って、ケインの名前を呼んでいた。'), T('家の見守りのAI', 'ケインさま。お母さまが、あなたを呼んでいらっしゃいます。')],
}[tieOf(S, 'momCare', 'human')] || [T('夜勤の職員', 'ケインさん、夜中にすみません。お母さまが、「ヴィッキーが海に行ってしまった」って、泣いていらして……'), T('夜勤の職員', '少しだけ、声を聞かせてあげてもらえませんか。')]);
SC.mom1 = {
  place: SIT,
  mode: 'cinema',
  enter: S => { S.f.momRang = true; },
  lines: S => [
    N('午前2時。ケインの電話が震えた。'),
    ...momCall(S),
    N(`危機管理室の画面の上で、光の点は動き続けていた。進言まで、あと${durJ(DECIDE - S.clock)}。`),
    TH('15分あれば、もう一人と話せる。'),
  ],
  choices: [
    { id: 'c21_mom', label: '廊下に出て、母と話す', time: '15分', fx: S => { S.pend += 15; S.f.momAns = true; } },
    { label: '今は、出られない', fx: S => { S.f.momAns = false; } },
  ],
  next: S => (S.f.momAns ? 'mom2' : 'hub'),
};
SC.mom2 = {
  place: '危機管理室の外の廊下',
  mode: 'cinema',
  lines: S => [
    T('母', 'ヴィッキー？ 夢を見たの。海に、船がたくさん並んでいる夢。'),
    T('母', 'お父さんの船も、あそこにいるのかしら。ちゃんと帰ってこられるのかしら。'),
    TH('母は、何も知らないはずだった。'),
    N('ケインは、父がよく歌っていた船乗りの歌を、小さな声で歌った。二番から、母も一緒に歌った。'),
    N('電話を切ると、15分がたっていた。'),
  ],
  next: 'hub',
};
SC.w_table = {
  lines: S => [N('危機管理室の長い机。大統領の席の前に、命令書の下書きが置いてある。'), N(`進言まで、あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'いま、進言する', sub: '進言が始まります', noEcho: true, next: 'ad0' },
    { label: 'まだ待つ', noEcho: true },
  ],
  next: 'hub',
};
SC.ad0 = {
  place: SIT,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('午前3時。長い机のまわりに、大統領と将官たちが座っていた。画面の地図の上で、光の点はまだ動いている。'),
    S.f.momAns && TH('廊下で歌った歌が、まだ耳に残っていた。'),
    S.f.momAns === false && TH('母の電話を、切ったままだった。'),
    // 押し返したら戦争になるかを、将官の言葉で前もって伝える（知らずに戦争へ落ちないように）
    pushRisk(S) ? T('統合参謀本部議長', '大統領。ここまで来ると、押し返せば、向こうには引く場所がありません。') : T('統合参謀本部議長', '大統領。押し返せば、向こうは引くでしょう。これまでのように。'),
    T('大統領', 'ヴィクトリア。君の考えを聞こう。'),
  ],
  timer: 20,
  choices: S => {
    const c = easeCost(S);
    return [
      S.kanePC < c
        ? { id: 'c21_ease', label: '緩める。北京と同時に引く', sub: `持ち点が足りない（${c}要る）`, disabled: true }
        : { id: 'c21_ease', label: S.channel ? '緩める。窓口を通じて、北京と同時に引く' : '緩める。こちらから先に引いて、相手に伝わることを祈る', time: `持ち点 −${c}`,
            fx: S => { S.advice = 'ease'; adj('kanePC', -c); S.tension -= 2; } },
      { id: 'c21_push', label: '押し返す', time: '持ち点 +1', sub: pushRisk(S) ? '戦争になるおそれがある' : null, risk: pushRisk(S), fx: S => { S.advice = 'push'; adj('kanePC', 1); S.tension += 2; } },
      { id: 'c21_mil', timeout: true, say: '……', fx: S => { S.advice = 'mil'; adj('kanePC', -1); S.tension += 1; } },
    ];
  },
  next: S => { S.war = checkWar(S); return S.war ? 'war0' : 'ad1'; },
};
SC.ad1 = {
  place: SIT,
  mode: 'cinema',
  lines: S => [
    ...(S.advice === 'ease' ? [
      S.channel ? N('ケインは、通話室の電話をもう一度取った。「同時に、です」') : N('アメリカの艦船が、先に向きを変えた。それが相手にどう見えるかは、誰にも分からなかった。'),
      N('午前4時、大統領は命令を出した。双方の艦船は、ゆっくりと海峡から離れていった。'),
      N('画面の地図の上で、光の点の間隔が、少しずつ開いていった。'),
    ] : []),
    ...(S.advice === 'push' ? [
      T('大統領', '押し返そう。'),
      N('午前4時、大統領は命令を出した。地図の上の光の点が、しばらく止まった。'),
      N('夜明け前、相手の光の点が、少しずつ後ろへ下がりはじめた。今度もまた、向こうが引いた。'),
    ] : []),
    ...(S.advice === 'mil' ? [
      N('ケインは、答えを出せなかった。大統領は、将官のほうを向いた。'),
      T('大統領', '……現場の判断に任せる。'),
      N('夜明けまで、光の点は動いたり止まったりを繰り返した。何も起きなかった。今夜は。'),
    ] : []),
  ],
  next: '__end',
};
// 戦争になった。戦闘は描かない。危機管理室の静けさで終える
SC.war0 = {
  place: SIT,
  mode: 'cinema',
  lines: S => [
    S.advice === 'push' ? T('大統領', '押し返そう。') : N('ケインは、答えを出せなかった。大統領は、現場の判断に任せた。'),
    N('午前4時、命令が出された。'),
    N('今度は、向こうは引かなかった。'),
    N('危機管理室の画面の地図の上で、光の点が一斉に動きはじめた。誰も、何も言わなかった。'),
    N('ケインは、その画面から目をそらさなかった。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_screens = { lines: S => [N('壁一面の画面。海峡の地図の上を、小さな光の点が動いている。どの点が何なのかは、書かれていない。'), N(`米中の緊張は、もう誰の目にも明らかだった。`)], next: 'hub' };
SC.w_jtable = { lines: S => [N('説明の席の机。報告書の束が、時間ごとに積み上がっていく。')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの席。ジュネーブの合意の写しが、一番上に置いてある。')], next: 'hub' };
SC.w_pdesk = { lines: S => [N('大統領の席の机。命令書の下書きが、二通りある。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚。過去の危機の記録が、年ごとに並んでいる。どの年も、最後には誰かが引いた。')], next: 'hub' };
SC.w_staff = { lines: S => [T('当直の士官', '補佐官。双方の動きは、この30分、変わっていません。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_jcs = { lines: S => [T('統合参謀本部の将官', '押し返せば、向こうは引きます。')], next: 'hub' };
SC.after_bjphone = { lines: S => [N('電話線は、もう切れている。')], next: 'hub' };
SC.after_nkosi = { lines: S => [T('ンコシ', '戦争になれば、全部なくなります。')], next: 'hub' };
SC.after_pres = { lines: S => [T('大統領', '3時に聞こう。')], next: 'hub' };
SC.late_jcs = { lines: S => [T('統合参謀本部の将官', 'もう時間です。')], next: 'hub' };
SC.late_bjphone = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_nkosi = { lines: S => [T('ンコシ', 'もう進言の時間ですよ、補佐官。')], next: 'hub' };
SC.late_pres = { lines: S => [T('大統領', '話は、3時に。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.war) return 'e21_war';
  return { ease: 'e21_ease', push: 'e21_push', mil: 'e21_mil' }[S.advice];
}
export const ENDINGS = {
  e21_ease: { title: '同時に引く', lines: S => [
    '海峡の緊張は、その朝のうちに和らいだ。',
    S.channel ? '2年前に残した一本の電話線が、はじめて本当に使われた。' : '先に引いたアメリカを、議会の一部は「弱腰」と呼んだ。',
  ] },
  e21_push: { title: '押し返した', lines: S => [
    'アメリカは押し返し、中国は引いた。今度もまた。',
    '米中の緊張は、高いまま残った。次に同じことが起きたとき、向こうが引くかどうかは、誰にも分からない。',
  ] },
  e21_mil: { title: '軍に任せた', lines: S => [
    'あの夜、ケインは答えを出せなかった。現場の判断で、何も起きずに朝が来た。',
    '米中の緊張は、少しだけ高くなった。',
  ] },
  e21_war: { title: '海峡の戦争', lines: S => [
    'その朝、海峡で、米中の戦争が始まった。',
    'どちらの国でも、AIの開発は軍の手に渡った。検証も、合意も、止める仕組みも、なくなった。',
    '数日後、ケインは補佐官の職を解かれた。',
  ] },
};
export const closing = S => [
  !S.war && S.kanePC <= 0 ? '数日後、ケインは補佐官の職を解かれた。持ち点を使い果たした補佐官を、大統領はかばわなかった。' : null,
  S.war ? 'この先の年月は、終幕で語られる。' : '12月、アメリカと中国とハルシオンが、それぞれの道を選ぶ日が来る。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch21', advice21: S.advice, war: !!S.war, tension: S.tension, kanePC: S.kanePC,
    kaneOut: !!(S.war || S.kanePC <= 0 || (S.carryIn && S.carryIn.kaneOut)),
  };
}
export function carrySummary(S) {
  return [
    S.war ? '米中の戦争が始まった（第22章から第30章は起きず、終幕「海峡の戦争」へ）' : { ease: '海峡の緊張を、同時に緩めた', push: '押し返し、中国が引いた（緊張は高いまま）', mil: '軍に任せ、何も起きずに朝が来た' }[S.advice],
    S.war || S.kanePC <= 0 ? 'ケインは補佐官の職を解かれた' : `ケインの政治的な持ち点は${S.kanePC}`,
  ];
}

/* ================= ケインがいないとき ================= */
export function skipped(c) {
  const t = (c.tension != null ? c.tension : 5) + 2;
  const war = t >= (c.geneva === 'agreed' ? 10 : 9) - ((c.gapTH != null ? c.gapTH : 3) >= 5 ? 1 : 0);
  const carry = { ...c, from: 'ch21', advice21: 'push', war, tension: t };
  return {
    title: war ? '海峡の戦争' : '押し返した', why: 'ケインはすでに補佐官を退いているので、この章は飛ばします',
    lines: war ? [
      '2029年7月、海峡で米中の緊張が高まった。後任の補佐官は、押し返すよう大統領に進言した。',
      '今度は、向こうは引かなかった。その朝、海峡で、米中の戦争が始まった。',
      'どちらの国でも、AIの開発は軍の手に渡った。',
    ] : [
      '2029年7月、海峡で米中の緊張が高まった。後任の補佐官は、押し返すよう大統領に進言した。',
      '中国は引いた。今度もまた。米中の緊張は、高いまま残った。',
    ],
    summary: [war ? '米中の戦争が始まった（終幕「海峡の戦争」へ）' : 'アメリカは押し返し、中国が引いた'],
    carry,
  };
}

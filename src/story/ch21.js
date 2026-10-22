// 第21章「海峡」の物語データ。設計は docs/act3.md。
// 2029年7月の深夜、ホワイトハウスの危機管理室。半導体の工場が集まる海峡で、米中の軍事的な緊張が高まっている。
// 戦闘の場面は描かない。ケインが見るのは、画面の地図と報告と、電話の声だけ。戦争になっても、危機管理室の静けさで章を終える。
// 個人的な糸：午前2時、母の施設から電話が来る。出れば15分。進言の前に、もう一人と話せる時間がなくなる。
import { durJ, months, N, T, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { tieOf } from './personal.js';

export const START = 25 * 60 + 30;   // 1:30
export const DECIDE = 27 * 60;       // 3:00 大統領への進言
const ORDER = 28 * 60;               // 4:00 大統領が命令を出す
export const CRISIS = 26 * 60 + 20;  // 2:20 海峡で、いくつもの出来事が同時に起きる
const CRISIS_MIN = 15;

/* ================= flowchart model ================= */
export const ROWS = {
  c21_jcs:   { t: '統合参謀本部の報告', g: 'night' },
  c21_bj:    { t: '北京への電話',       g: 'night' },
  c21_nkosi: { t: 'ンコシ',             g: 'night' },
  c21_pres:  { t: '大統領',             g: 'night' },
  c21_momr:  { t: '母の電話',           g: 'night' },
  c21_crs:   { t: '同時に起きた出来事', g: 'night' },
  c21_adv:   { t: '大統領への進言',     g: 'adv' },
  c21_end:   { t: '結末',               g: 'end' },
};
export const NODES = {
  c21_jcs_seen: ['c21_jcs', '報告を聞いた'],
  c21_bj_seen: ['c21_bj', '本当の意図を聞いた'],
  c21_nk_seen: ['c21_nkosi', '話を聞いた'],
  c21_pres_seen: ['c21_pres', '呑める範囲を聞いた'],
  c21_mom: ['c21_momr', '廊下で母と話した'],
  c21_crs_calm: ['c21_crs', 'すべて収めた'], c21_crs_some: ['c21_crs', 'ひとつ悪くなった'], c21_crs_bad: ['c21_crs', 'いくつも悪くなった'],
  c21_ease: ['c21_adv', '緩める'], c21_push: ['c21_adv', '押し返す'], c21_mil: ['c21_adv', '軍に任せる'],
  e21_ease: ['c21_end', '同時に引く'], e21_first: ['c21_end', '先に引いた'], e21_push: ['c21_end', '押し返した'], e21_mil: ['c21_end', '軍に任せた'], e21_war: ['c21_end', '海峡の戦争'],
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
    ERA('2029年1月', '新しい大統領が就任した。ケインは、前の政権から引き続き、国家安全保障担当補佐官を務めている。'),
    ERA('海峡', 'AIに使う最新の半導体の、世界の生産の大部分は、ある海峡に面した工場で作られている。'),
    ERA('2029年7月', `この1週間、その海峡で、米中の艦船と航空機の動きが増えている。${S.gapTH > 0 ? `天衡とアメリカの差は、およそ${months(Math.max(0.5, S.gapTH))}。` : '天衡は、もうアメリカに並んでいる。'}`),
    S.gapTH >= 4 && ERA('追い詰められた国', '差が開くほど、追う側は焦る。中国は、超知能をアメリカに先に作られる前に、半導体の工場を押さえようとしているのかもしれない。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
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
  choices: [
    { label: '向こうに引く理由がなかったら？', fx: S => { S.f.jcQ = 'no'; } },
    { label: 'こちらが引いたら、向こうはどう出る？', fx: S => { S.f.jcQ = 'ease'; } },
  ],
  next: 'jc2',
};
SC.jc2 = {
  place: '危機管理室 説明の席',
  lines: S => (S.f.jcQ === 'no'
    ? [T('統合参謀本部の将官', '引く理由がない相手は、押せば押すほど前に出ます。'), T('統合参謀本部の将官', '……そうなったときに何が起きるかは、地図には描いていません。'), TH('描いていないのではなく、描けないのだ。')]
    : [T('統合参謀本部の将官', '先に引けば、弱さと見られます。同時なら、話は別です。'), T('統合参謀本部の将官', 'ただ、同時に引くには、向こうとこちらで、同じ時刻を数えられる手段が要ります。')]),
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
    NOTE('北京にも、引く理由を探している人がいる'),
  ],
  choices: [
    { label: '同時に引く。私が、大統領を説得する', fx: S => { S.f.bjPromise = true; } },
    { label: '大統領に伝える。約束はできない' },
  ],
  next: 'bj2',
};
SC.bj2 = {
  place: '危機管理室 通話室',
  lines: S => (S.f.bjPromise
    ? [T('北京の声', '……ありがとう。こちらも、同じことをします。'), T('北京の声', '午前4時。その時刻に、両方の船の向きが変わるように。'), N('電話が切れた。受話器を置いた手が、少しだけ震えていた。')]
    : [T('北京の声', '分かりました。正直な答えです。'), T('北京の声', '……こちらも、約束できる人間は、もうあまり残っていません。'), TH('約束できる人間が、いなくなっていく。どちらの国でも。')]),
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
  choices: [
    { label: '戦争にしない方法は、何がある？', fx: S => { S.f.nkQ = 'how'; } },
    { label: 'あなたは、怖くないの？', fx: S => { S.f.nkQ = 'fear'; } },
  ],
  next: 'nk2',
};
SC.nk2 = {
  place: '危機管理室 科学技術政策局の席',
  lines: S => (S.f.nkQ === 'how'
    ? [T('ンコシ', 'どちらも、先に引いたと見られないこと。それだけです。'), T('ンコシ', S.channel ? '北京への電話線は、まだ生きているはずです。2年前、補佐官が残したものです。' : '北京と直接話せる線があればよかった。今からでは、もう間に合いません。')]
    : [T('ンコシ', '怖いです。'), T('ンコシ', '娘が、夏休みの宿題で世界地図を描いていました。昨日、海峡のところで、線をどう引けばいいのかと聞かれたんです。'), TH('海峡のところで、線をどう引けばいいか。地図の上の光の点は、その答えを持っていない。')]),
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
    NOTE('大統領は「同時に」なら呑む。緩めるのに要る持ち点が1減る'),
  ],
  choices: [
    { label: '同時に引く道を、探します' },
    { label: '押し返せば、本当に向こうは引くと思いますか', fx: S => { S.f.psQ = true; } },
  ],
  next: 'ps2',
};
SC.ps2 = {
  place: '危機管理室 大統領の席',
  lines: S => (S.f.psQ
    ? [T('大統領', '思いたい、と言ったら、正直すぎるかね。'), T('大統領', '……君の進言を待っている。3時に。')]
    : [T('大統領', '頼む。'), N('大統領は、それきり画面の地図に目を戻した。')]),
  next: 'hub',
};

/* ----- 同時に起きる危機をさばく（2:20。早く進言に向かったときは、その前に） ----- */
// 出来事はどれも、画面の地図と報告と電話の声だけで描く。戦闘は描かない
export function crisisEvents(S) {
  return [
    { id: 'ships', at: 0, limit: 14, x: 48, y: 38, title: '艦船どうしが、300メートルまで近づいた', desc: '米中の艦船が、同じ海域で向き合っている。どちらも、先に向きを変えようとしない。',
      options: [
        { id: 'apart', label: '現場に、距離をとるよう命じる', result: '艦船は、ゆっくりと距離をとった。', esc: false },
        { id: 'hold', label: 'そのまま待つ', result: '艦船は向き合ったまま、互いの警告の汽笛だけが響いた。', esc: true },
      ],
      expire: { result: '誰も命じないまま、艦船は200メートルまで近づいた。', esc: true } },
    { id: 'cable', at: 4, limit: 16, x: 30, y: 48, title: '海底ケーブルが1本、切れた', desc: '海峡を通る通信の線が、1本だけ途切れた。原因は、まだ分からない。',
      options: [
        { id: 'wait', label: '原因が分かるまで、何も言わない', result: '数時間後、原因は古い船の錨だと分かった。', esc: false },
        { id: 'blame', label: '中国のしわざだと発表する', sub: '持ち点 +1', result: '発表は、北京を怒らせた。原因は、古い船の錨だった。', esc: true },
      ],
      expire: { result: '誰も触れないまま、朝になった。原因は、古い船の錨だった。', esc: false } },
    { id: 'video', at: 9, limit: 14, x: 70, y: 22, title: '「米艦が発砲した」という映像が広がっている', desc: '中国の動画サイトで、何百万回も再生されている。AIが作った偽物らしい。',
      options: [
        S.channel
          ? { id: 'line', label: '北京の窓口に、偽物だと伝える', sub: '持ち点 −1', result: '一時間後、映像は向こうのサイトから消えはじめた。', esc: false }
          : { id: 'line', label: '北京の窓口に、偽物だと伝える', sub: '窓口がない', disabled: true, result: '', esc: false },
        { id: 'deny', label: '偽物だと、すぐに発表する', sub: '持ち点 −1', result: 'アメリカの発表は、向こうでは「言い訳」と呼ばれた。それでも、広がる速さは落ちた。', esc: false },
        { id: 'ignore', label: '相手にしない', result: '映像は広がり続け、北京の前で人々が抗議の声を上げはじめた。', esc: true },
      ],
      expire: { result: '映像は広がり続け、北京の前で人々が抗議の声を上げはじめた。', esc: true } },
    { id: 'drone', at: 15, limit: 12, x: 60, y: 50, title: '無人機が1機、相手の防空圏に入った', desc: 'アメリカの偵察用の無人機が、風に流されて境界を越えた。',
      options: [
        { id: 'back', label: 'すぐに引き返させる', result: '無人機は、境界の外へ戻った。', esc: false },
        { id: 'warn', label: '向こうに警告だけ出す', result: '向こうの戦闘機が、無人機の横に並んだ。何も起きなかった。今度は。', esc: true },
      ],
      expire: { result: '向こうの戦闘機が、無人機の横に並んだ。', esc: true } },
  ];
}
SC.cr0 = {
  place: SIT,
  mode: 'cinema',
  enter: S => { S.f.crisis = true; },
  lines: S => [
    N('そのとき、画面の地図の上で、いくつもの光が同時に赤く変わった。'),
    T('当直の士官', '補佐官、報告が重なっています。どれから聞きますか。'),
    TH('全部は、手が回らない。どれが火種になるかを、見分けなければ。'),
    TIP('crisis', '地図の上に、出来事が次々に起きます。それぞれに締め切りがあり、対応しているあいだは、ほかには手を出せません。大事なものから選んでください。締め切りを過ぎたり、まずい対応をしたりすると、米中の緊張が高まります。'),
  ],
  custom: 'crisis',
  crisis: S => ({ kicker: 'SITUATION　海峡で、同時に起きていること', work: 3, doneLabel: '危機管理室に戻る', events: crisisEvents(S) }),
  // 文章だけで遊ぶ道具（tools/）は操作できないので、悪くなった数を0〜2で決める（0が4割、1が4割、2が2割）
  simulate: S => {
    const r = Math.random();
    const esc = r < 0.4 ? 0 : r < 0.8 ? 1 : 2;
    return { picks: {}, esc, ok: 4 - esc };
  },
  result: (S, r) => {
    const p = r.picks || {};
    if (p.video === 'line' || p.video === 'deny') adj('kanePC', -1);
    if (p.cable === 'blame') adj('kanePC', 1);
    S.crisisEsc = r.esc;
    S.tension += Math.min(2, r.esc);
    if (r.esc === 0) S.tension -= 1;   // 火種をひとつも大きくしなかった
    if (!S.f.crisisThen) S.pend += CRISIS_MIN;   // 進言の直前に起きたときは、進言の時刻を動かさない
    record(r.esc === 0 ? 'c21_crs_calm' : r.esc === 1 ? 'c21_crs_some' : 'c21_crs_bad');
  },
  next: 'cr1',
};
SC.cr1 = {
  place: SIT,
  mode: 'cinema',
  lines: S => [
    S.crisisEsc === 0 && N('15分後、地図の上の赤い光は、ひとつずつ消えていった。'),
    S.crisisEsc === 0 && T('当直の士官', '……全部、収まりました。'),
    S.crisisEsc === 1 && N('15分後、赤い光のほとんどは消えた。ひとつだけが、消えずに残った。'),
    S.crisisEsc >= 2 && N('15分後も、地図の上には赤い光がいくつも残っていた。'),
    S.crisisEsc >= 2 && T('当直の士官', '向こうの動きが、速くなっています。'),
    S.crisisEsc >= 1 && TH('小さな火種が、海峡の緊張を一段押し上げた。'),
  ],
  next: S => S.f.crisisThen || 'hub',
};

/* ----- 進言（3:00） ----- */
// 進言に向かうとき、まだ危機が起きていなければ、その前に起きる
const toAdvice = S => { if (S.f.crisis) return 'ad0'; S.f.crisisThen = 'ad0'; return 'cr0'; };
SC.w_deadline = { lines: S => [SYS('午前3時になりました。大統領に進言します。')], next: toAdvice };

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
  choices: S => [
    { label: 'いま、進言する', sub: '進言が始まります', noEcho: true, next: toAdvice(S) },
    { label: 'まだ待つ', noEcho: true, fx: S => { S.f.crisisThen = null; } },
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
    S.f.bjPromise && TH('午前4時。北京の声と、そう約束した。'),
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
      S.f.bjPromise && N('午前4時を少し過ぎたころ、通話室の一本だけの電話線が鳴った。ケインは、出なかった。'),
      S.f.bjPromise && TH('同時に、と言ったのは、私だ。'),
      N('夜明け前、相手の光の点が、少しずつ後ろへ下がりはじめた。今度もまた、向こうが引いた。'),
    ] : []),
    ...(S.advice === 'mil' ? [
      N('ケインは、答えを出せなかった。大統領は、将官のほうを向いた。'),
      T('大統領', '……現場の判断に任せる。'),
      S.f.bjPromise && N('午前4時を過ぎても、北京との電話線は鳴らなかった。こちらからも、かけなかった。'),
      N('夜明けまで、光の点は動いたり止まったりを繰り返した。何も起きなかった。今夜は。'),
    ] : []),
    S.f.momAns && TH('夜が明けたら、母に電話をかけよう。船は、みんな帰ってきた、と。'),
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
    S.f.bjPromise && N('通話室の電話線が、一度だけ鳴って、止まった。'),
    S.channel && !S.f.bjIntent && N('ケインは、通話室の一本だけの電話を、はじめて自分から取った。2年のあいだ、鳴るのを待つばかりだった線だ。呼び出し音が十二回鳴って、誰も出なかった。'),
    S.f.bjIntent && !S.f.bjPromise && N('ケインは、通話室の一本だけの電話を、もう一度取った。数時間前には、3回で相手が出た。今度は、十二回鳴っても、誰も出なかった。'),
    N('危機管理室の画面の地図の上で、光の点が一斉に動きはじめた。誰も、何も言わなかった。'),
    N(['agreed', 'partial'].includes(S.geneva) ? 'ンコシが、机の上のジュネーブの合意の写しを、音を立てずに裏返した。' : 'ンコシが、机の上の古い海図を、音を立てずに裏返した。'),
    N('ケインは、その画面から目をそらさなかった。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_screens = { lines: S => [N('壁一面の画面。海峡の地図の上を、小さな光の点が動いている。どの点が何なのかは、書かれていない。'), N(`米中の緊張は、もう誰の目にも明らかだった。`)], next: 'hub' };
SC.w_jtable = { lines: S => [N('説明の席の机。報告書の束が、時間ごとに積み上がっていく。')], next: 'hub' };
SC.w_ndesk = { lines: S => [N(['agreed', 'partial'].includes(S.geneva) ? 'ンコシの席。ジュネーブの合意の写しが、一番上に置いてある。' : 'ンコシの席。海峡の古い海図が、一番上に置いてある。')], next: 'hub' };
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
  return { ease: S.channel ? 'e21_ease' : 'e21_first', push: 'e21_push', mil: 'e21_mil' }[S.advice];
}
export const ENDINGS = {
  e21_ease: { title: '同時に引く', lines: S => [
    '海峡の緊張は、その朝のうちに和らいだ。',
    '2年前に残した一本の電話線が、はじめて本当に使われた。',
  ] },
  e21_first: { title: '先に引いた', lines: S => [
    '海峡の緊張は、その朝のうちに和らいだ。',
    '先に引いたアメリカを、議会の一部は「弱腰」と呼んだ。',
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
    'サンフランシスコでも北京でも、研究所に軍の車列が入ってきた。兵士たちがサーバー室の鍵を取り上げ、研究員たちをフロアから出していった。AIは、戦争の武器になった。',
    '数日後、ケインは補佐官の職を解かれた。その夜は母の隣に座って、テレビが映す海峡の煙を、黙って見ていた。',
  ] },
};
export const closing = S => [
  !S.war && S.kanePC <= 0 && S.advice === 'ease' ? '海峡は静まった。それでも、北京と同時に引いたことを「弱腰」と呼ぶ声は、日ごとに大きくなった。' : null,
  !S.war && S.kanePC <= 0 ? '数日後、ケインは補佐官の職を解かれた。ワシントンでの味方を使い果たした補佐官を、大統領はかばわなかった。' : null,
  !S.war && S.kanePC <= 0 ? '最後の日、電話の横のメモは、裏返したまま机に残した。危機管理室へ下りる階段の前で、ケインは一度だけ足を止めた。' : null,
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
      'サンフランシスコでも北京でも、研究所に軍が入ってきた。兵士たちがサーバー室の鍵を取り上げ、AIは戦争の武器になった。',
      'ホワイトハウスを去っていたケインは、アナポリスの母の家で、母と並んでテレビを見ていた。海峡の煙が映っていた。',
    ] : [
      '2029年7月、海峡で米中の緊張が高まった。後任の補佐官は、押し返すよう大統領に進言した。',
      '中国は引いた。今度もまた。米中の緊張は、高いまま残った。',
    ],
    summary: [war ? '米中の戦争が始まった（終幕「海峡の戦争」へ）' : 'アメリカは押し返し、中国が引いた'],
    carry,
  };
}

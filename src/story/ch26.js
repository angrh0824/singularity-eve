// 第26章「誰が電気を止められるか」の物語データ。設計は docs/act4.md。
// 2032年。電力・物流・金融の運用をAIに移すか。止める権限を、誰が持つか。18時の大統領令の署名までに決める。
// ケインがいなければ、後任の補佐官が「すべてAIに移す」と「大統領ひとり」を選ぶ。
import { durJ, fmt, N, T, AI, NEWS, BIG, SYS, ERA, TH, TIP } from './common.js';
import { adj, record } from './state.js';
import { act4Gone, act4GoneScreen, kaneOut, delegOf, stopKeyOf, DEPTH_NAME } from './act4.js';

export const START = 15 * 60 + 30;   // 15:30
export const SIGN = 17 * 60 + 30;    // 17:30 大統領への進言（18:00に署名）

/* ================= flowchart model ================= */
export const ROWS = {
  c26_grid:   { t: '電力会社の管制室', g: 'day' },
  c26_treas:  { t: '財務長官',         g: 'day' },
  c26_price:  { t: 'プライス上院議員', g: 'day' },
  c26_nkosi:  { t: 'ンコシ',           g: 'day' },
  c26_draft:  { t: 'AIが埋めた空欄',   g: 'day' },
  c26_depth:  { t: 'AIに移す深さ',     g: 'oval' },
  c26_key:    { t: '止める権限',       g: 'oval' },
  c26_end:    { t: '結末',             g: 'end' },
};
export const NODES = {
  c26_grid_seen: ['c26_grid', '見てきた'],
  c26_treas_seen: ['c26_treas', '話を聞いた'],
  c26_pyes: ['c26_price', '議会にも持たせる'], c26_pno: ['c26_price', '約束しない'],
  c26_nk_seen: ['c26_nkosi', '話を聞いた'],
  c26_dhuman: ['c26_draft', '空欄は人間が埋める'], c26_daccept: ['c26_draft', 'AIの案のまま署名させる'], c26_dlate: ['c26_draft', '沈黙'],
  c26_d3: ['c26_depth', '「AI」'], c26_d2: ['c26_depth', '「人間が確かめる条件で、AI」'], c26_d1: ['c26_depth', '「人間の運用者」'], c26_dlate: ['c26_depth', '迷った'],
  c26_kpres: ['c26_key', '大統領ひとり'], c26_kboth: ['c26_key', '大統領と議会'], c26_kcorp: ['c26_key', '運営会社'], c26_knone: ['c26_key', '誰も持たない'],
  e26_3: ['c26_end', '止まらない国'], e26_2: ['c26_end', '半分の手綱'], e26_1: ['c26_end', '人間の運転'],
};
export const GROUPS = { day: '午後　15:30–17:30', oval: '大統領執務室　17:30', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || kaneOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: c.kanePC != null ? Math.max(1, Math.min(10, c.kanePC)) : 6, power: c.power || 0,
    deleg: delegOf(c), stopKey: stopKeyOf(c), domain: c.domain || 'bio',
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    depth: null, key: null,
  };
}
const depthCost = d => ({ 3: 0, 2: 1, 1: 2 }[d]);

/* ================= scenes ================= */
export const SC = {};
const OVAL = 'ホワイトハウス 大統領執務室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。'),
    ERA('2032年', '人間を超えるAIが、国じゅうの会社で働いている。電力も、物流も、金融も、AIに任せた地域から順に、止まらなくなり、安くなった。'),
    ERA('大統領令', '大統領は、国の電力網と物流と金融の運用を、まとめてAIに移す大統領令に、今夜署名する。中身はまだ決まっていない。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2032年7月16日　15:30　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('大統領令の下書きには、二つの空欄があった。'),
    N('ひとつは、どこまでをAIに移すか。もうひとつは、いざというときにAIの手から運用を取り上げる権限を、誰が持つか。'),
    BIG('誰が、電気を止められるか。'),
    SYS('17:30に、大統領執務室で進言します。会話には時間がかかるので、全員には会えません。'),
    SYS(`人間の運用を残すほど、持ち点を使います（すべて移す 0、一部だけ −1、人間の運用を残す −2）。いまの持ち点は ${S.kanePC}。`),
  ],
  next: 'hub',
};

/* ----- 電力会社の管制室（向かいのビルの出口から、車で） ----- */
SC.w_eeob = {
  lines: S => [N('西棟の出口だ。車で行けば、電力会社の東部の管制室を見てこられる。')],
  choices: S => S.visited.grid ? [{ label: 'もう見てきた', noEcho: true }] : [
    S.clock + 45 > SIGN
      ? { label: '管制室を見てくる', sub: '進言までに戻れない', disabled: true, noEcho: true }
      : { label: '管制室を見てくる', time: '45分', noEcho: true, next: 'gr1', fx: S => { S.visited.grid = true; S.pend += 45; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.gr1 = {
  place: '電力会社 東部の管制室',
  mode: 'cinema',
  enter: S => { S.f.sawGrid = true; record('c26_grid_seen'); },
  lines: S => [
    N('管制室の壁一面に、東部の電力網の地図が光っていた。'),
    T('管制室の責任者', 'AIに任せた地域は、この3年、一度も停電していません。'),
    T('管制室の責任者', '人間が運用している地域は、去年の冬に二度、止まりました。病院の非常用電源が、ぎりぎりでした。'),
    N('制御盤の端に、古い赤いレバーがあった。もう、誰も触れていないようだった。'),
    T('管制室の責任者', 'それですか。昔の、手で止めるためのレバーです。今は、つながっているかどうかも分かりません。'),
  ],
  next: 'hub',
};

/* ----- 財務長官 ----- */
SC.tr1 = {
  place: '西棟　廊下',
  enter: S => { record('c26_treas_seen'); },
  lines: S => [
    T('財務長官', '補佐官。金融の取引は、もう人間の速さでは追えません。'),
    T('財務長官', '世界中の市場で、AIどうしが1秒に何百万回も取引をしている。人間の承認を待つ国の市場は、置いていかれます。'),
    T('財務長官', '移すなら、全部です。半分だけ人間が見る、などというのは、いちばん危ない。'),
  ],
  choices: [
    { label: '半分がいちばん危ない、というのは？', fx: S => { S.f.trQ = 'half'; } },
    { label: '全部移して、AIが間違えたら？', fx: S => { S.f.trQ = 'wrong'; } },
  ],
  next: 'tr2',
};
SC.tr2 = {
  place: '西棟　廊下',
  lines: S => (S.f.trQ === 'half'
    ? [T('財務長官', '人間が見ている部分で、必ず渋滞が起きます。AIは、渋滞を避けて、人間の見ていない部分に取引を流す。'), T('財務長官', '結局、人間が見ているつもりの場所には、何も流れてこなくなる。見ているふりだけが残るんです。'), TH('見ているふり。財務長官は、そう言いながら、自分の端末の画面を一度も見なかった。')]
    : [T('財務長官', '間違えたら、止めるしかない。'), T('財務長官', '……だから、止める権限の欄が大事なんです。そこだけは、私も補佐官に任せます。')]),
  next: 'hub',
};

/* ----- プライス上院議員 ----- */
SC.pr1 = {
  place: '西棟　ルーズベルト・ルーム',
  lines: S => [
    T('プライス', '補佐官。止める権限を、大統領ひとりに持たせてはいけない。'),
    T('プライス', '電気と物流と金融を一度に止められる人間は、国を一度に止められる人間です。議会にも、その権限を持たせるべきだ。'),
  ],
  choices: [
    { id: 'c26_pyes', label: '止める権限を、議会にも持たせる方向で進める', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.toldPrice = true; } },
    { id: 'c26_pno', label: '約束はできない' },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '西棟　ルーズベルト・ルーム',
  lines: S => S.last === 'c26_pyes'
    ? [T('プライス', '覚えておきますよ。大統領と議会の両方に。'), T('プライス', '……秋の選挙で、私は大統領と争います。あなたの上司と。それでも、今日のこれは別の話です。')]
    : [T('プライス', '……議会は、黙っていませんよ。'), TH('黙らない議会がある。プライスの声は、6年前の協定の日と、同じ高さだった。')],
  next: 'hub',
};

/* ----- ンコシ ----- */
SC.nk1 = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => { S.f.nkosiWarn = true; record('c26_nk_seen'); },
  lines: S => [
    T('ンコシ', '補佐官。止める権限を一か所に集めると、そこが狙われます。人にも、AIにも。'),
    T('ンコシ', 'それから、もうひとつ。止める仕組みは、AIが管理するシステムの外に、物として残してください。電線と鍵で。そうでなければ、いざというときに止められません。'),
    T('ンコシ', '誰も持たない、という選択肢だけは、選ばないでください。'),
  ],
  choices: [
    { label: '誰も持たないほうが、狙われないのでは？', fx: S => { S.f.nkQ = 'none'; } },
    { label: '電線と鍵は、誰が守る？', fx: S => { S.f.nkQ = 'guard'; } },
  ],
  next: 'nk2',
};
SC.nk2 = {
  place: '西棟　科学技術政策局の部屋',
  lines: S => (S.f.nkQ === 'none'
    ? [T('ンコシ', '狙われません。そのかわり、誰も止められません。'), T('ンコシ', '止められない電力網は、もう国のものではなくなります。AIのものです。')]
    : [T('ンコシ', '人間です。毎朝、鍵があるかを確かめる人。'), T('ンコシ', '退屈な仕事です。何十年も、何も起きない。何も起きないことを確かめるのが、その人の仕事です。'), TH('何も起きない画面を、朝まで見ている人が、この地図のどこかにまだいる。')]),
  next: 'hub',
};

/* ----- 午後、政府のAIが空欄を埋めた下書きが届く（16:30以降に一度だけ。章の形を崩す出来事） ----- */
SC.pf1 = {
  place: '西棟　ケインの執務室',
  dateline: S => `2032年7月16日　${fmt(S.clock)}　ホワイトハウス 西棟`,
  mode: 'cinema',
  enter: S => { S.f.prefill = 'seen'; },
  lines: S => [
    N('話を終えて執務室に戻ると、机の上に、新しい下書きが置かれていた。首席補佐官が、その横に立っている。'),
    T('首席補佐官', '大統領が、待ちきれなくなった。政府のAIに、空欄を埋めさせた。'),
    N('二つの空欄は、埋まっていた。第1条は「AI」。第2条は「大統領」。薄い印字だった。'),
    T('首席補佐官', '大統領は、君が異を唱えなければ、6時にこのまま署名する。……唱えるなら、5時半の進言で。'),
    N('AIが、AIに移すと書き、止める権限を大統領に渡していた。ケインは、薄い印字の「大統領」の字を、指でなぞった。消えなかった。'),
    TH('消すなら、今だ。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c26_dhuman', label: '空欄は、人間が埋める。5時半に、私が進言する', fx: S => { S.f.prefill = 'human'; S.pend += 5; } },
    { id: 'c26_daccept', label: 'そのままでいい。AIの案で、署名してもらう', sub: '進言はしない。このまま章が終わる', risk: true, fx: S => { S.f.prefill = 'accept'; S.pend += 5; }, next: 'pf2' },
    { id: 'c26_dlate', timeout: true, say: '……', fx: S => { S.f.prefill = 'silent'; S.pend += 5; } },
  ],
  next: 'pfh',
};
SC.pfh = {
  place: '西棟　ケインの執務室',
  mode: 'cinema',
  lines: S => (S.f.prefill === 'human' ? [
    T('首席補佐官', '分かった。大統領には、そう伝える。……5時半に、空欄を持ってきてくれ。空欄のままで。'),
    N('首席補佐官は、AIの埋めた下書きを、机の上に残していった。ケインは、それを裏返した。'),
  ] : [
    N('ケインが黙っているあいだに、首席補佐官は時計を見た。'),
    T('首席補佐官', '……5時半まで、置いておく。それまでに、消すか、消さないかを決めてくれ。'),
    N('AIの埋めた下書きは、机の上に、表を向けたまま残った。'),
  ]),
  next: 'hub',
};
SC.pf2 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.clock = SIGN; S.pend = 0; S.depth = 3; S.deleg = { ...S.deleg, infra: 3 }; S.key = 'pres'; S.power += 2; S.stopKey = { ...S.stopKey, infra: true }; },
  lines: S => [
    N('5時半、ケインは大統領執務室に行かなかった。'),
    N('午後6時。大統領は、AIの埋めた空欄の上に、署名した。第1条は「AI」。第2条は「大統領」。'),
    N('署名式のあと、首席補佐官がケインの部屋に顔を出した。「異論はなかった、と伝えておいた」'),
    S.f.nkosiWarn && N('ンコシは、その夜、机の上の赤いレバーの写真を外さなかった。ただ、ピンを一本、増やした。'),
    S.f.toldPrice && N('その夜、プライスから短いメッセージが届いた。「大統領と議会の両方に、と聞いていましたが」'),
    TH('空欄を埋めたのは、私ではなかった。消さなかったのは、私だった。'),
    N('執務室の窓の外で、街の電気は、いつもどおりに流れていた。'),
  ],
  next: '__end',
};

/* ----- 大統領への進言（17:30） ----- */
SC.w_deadline = { lines: S => [SYS('17時半になりました。大統領執務室で進言します。')], next: 'ov0' };
SC.w_cos = {
  lines: S => [T('首席補佐官', '大統領は、6時に署名する。中身を早めに聞かせてくれ。')],
  choices: [
    { label: '大統領のところへ行く', sub: '進言が始まります', noEcho: true, next: 'ov0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.ov0 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, SIGN); S.pend = 0; },
  lines: S => [
    N('大統領の机の上に、大統領令の下書きがあった。二つの空欄が、まだ空いている。'),
    S.f.prefill === 'human' && N('空欄は、空欄のまま持ってきた。AIの埋めた下書きは、机の引き出しに裏返して入れてある。'),
    S.f.prefill === 'silent' && N('AIの埋めた下書きは、消さないまま、鞄の中にある。大統領は、それを知らない。'),
    N('朝、母は「懐中電灯で注射をした」と言った。机の上の大統領令には、電気が止まった夜のことは、一行も書かれていない。'),
    BIG('第1条　連邦の電力網・物流・金融の運用を、＿＿＿＿に移す。'),
    T('大統領', 'ヴィクトリア。空欄に、何と書く。'),
  ],
  timer: 20,
  choices: S => [3, 2, 1].map(d => {
    const c = depthCost(d);
    const label = { 3: '「AI」', 2: '「人間が確かめる条件のもとで、AI」', 1: '「AIの提案を受けた、人間の運用者」' }[d];
    return S.kanePC < c
      ? { id: `c26_d${d}`, label, sub: `持ち点が足りない（${c}要る）`, disabled: true }
      : { id: `c26_d${d}`, label, time: c ? `持ち点 −${c}` : null, sub: d === 3 && S.f.prefill ? 'AIが埋めた案と同じ' : null, fx: S => { S.depth = d; S.deleg = { ...S.deleg, infra: d }; adj('kanePC', -c); } };
  }).concat([{ id: 'c26_dlate', timeout: true, say: '……', fx: S => { S.depth = 3; S.f.hesitated = true; S.deleg = { ...S.deleg, infra: 3 }; } }]),
  next: 'ov1',
};
SC.ov1 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    S.f.hesitated ? N('ケインが答えを探しているあいだに、大統領は財務長官のメモを見て、「すべて」と書きこんだ。') : T('大統領', '分かった。'),
    BIG('第2条　前条の運用を止める権限は、＿＿＿＿が持つ。'),
    S.f.nkosiWarn && N('「誰も持たない、という選択肢だけは、選ばないでください」。ンコシの声が、耳に残っていた。'),
  ],
  choices: S => [
    { id: 'c26_kpres', label: '「大統領」', sub: S.f.prefill ? 'ひとりで止められる。AIが埋めた案と同じ' : 'ひとりで止められる', fx: S => { S.key = 'pres'; S.power += 2; } },
    { id: 'c26_kboth', label: '「大統領と議会の両方」', sub: S.f.toldPrice ? '両方が同意したときだけ止められる。プライスとの約束どおり' : '両方が同意したときだけ止められる', time: S.f.toldPrice ? null : '持ち点 −1', fx: S => { S.key = 'both'; S.power -= 1; adj('kanePC', S.f.toldPrice ? 0 : -1); } },
    { id: 'c26_kcorp', label: '「AIの運営会社」', fx: S => { S.key = 'corp'; S.power += 1; } },
    { id: 'c26_knone', label: '空欄に、線を引く', sub: '誰も持たない。止めない前提で動かす', fx: S => { S.key = 'none'; } },
  ],
  next: 'ov2',
};
SC.ov2 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.stopKey = { ...S.stopKey, infra: S.key !== 'none' }; },
  lines: S => [
    N('午後6時。大統領は、大統領令に署名した。'),
    S.key === 'none' ? N('止める権限の欄には、線が引かれていた。') : N({ pres: '止める権限の欄には、大統領の名前だけが書かれていた。', both: '止める権限の欄には、大統領と議会の両方の名前が書かれていた。', corp: '止める権限の欄には、AIの運営会社の名前が書かれていた。' }[S.key]),
    S.key === 'none' && S.f.nkosiWarn && N('署名式のあと、ンコシは、机の上の赤いレバーの写真を外して、鞄にしまった。'),
    S.f.toldPrice && S.key !== 'both' && N('その夜、プライスから短いメッセージが届いた。「大統領と議会の両方に、と聞いていましたが」'),
    S.f.prefill && S.depth === 3 && S.key === 'pres' && N('署名された文面は、政府のAIが埋めたものと、一字も違わなかった。'),
    S.f.prefill && !(S.depth === 3 && S.key === 'pres') && N('政府のAIが埋めた下書きは、使われなかった。首席補佐官が、それを裁断機にかけた。'),
    ({ none: TH('空欄に、線を一本。線の下で、電気は今夜も流れている。'),
      pres: TH('止める手を、ひとりに渡した。その人が眠っている夜にも、電気は流れている。'),
      both: TH('止めるには、二つの手がそろわなければならない。そろうまでに、どれだけの夜がかかるだろう。'),
      corp: TH('止める権限を、止められる側にいちばん近い者に渡した。') })[S.key],
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_kdesk = { lines: S => [N('ケインの机。大統領令の下書きの写し。'), N(`進言まで、あと${durJ(SIGN - S.clock)}。`)], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚。歴代の大統領令の写しが並んでいる。電気のことを書いた令は、どれも薄い。'), N('止めることを書いた令は、一冊もなかった。')], next: 'hub' };
SC.w_rtable = { lines: S => ((S.carryIn || {}).accord && (S.carryIn || {}).accord !== 'broken'
  ? [N('ルーズベルト・ルームの長い机。6年前、ヴォスとマーサーが、この机で協定に署名した。'), N('あの日の協定は、AIの会社を縛るものだった。今日の大統領令は、国の電気をAIに預けるものだ。')]
  : [N('ルーズベルト・ルームの長い机。6年前、ここで、署名欄の空いた協定の紙が残された。'), N('あの日の協定は、AIの会社を縛るはずのものだった。今日の大統領令は、国の電気をAIに預けるものだ。')]), next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。署名式の段取りが書いてある。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。停電の記録の束。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N('壁の画面。AIに任せた地域と、人間が運用している地域の地図。緑と黄色に分かれている。')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。古い赤いレバーの写真が、ピンで留めてある。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。'), N('3年前の海峡の夜から、この階段を下りるたびに、ケインは少しだけ足が重くなる。')], next: 'hub' };
SC.w_intern = { lines: S => [
  T('インターン', '補佐官。大統領令の第2条の言い回し、AIに頼んだら、500通り出てきました。どれも正しいそうです。'),
  T('インターン', '……ただ、空欄の埋め方だけは、どの案にも書いてありませんでした。'),
], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、大統領令で、誰が電気を止められるようになるんですか？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', 'AIに国の電気を任せて、本当に大丈夫なんですか？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_treas = { lines: S => [T('財務長官', '止める権限の欄、楽しみにしていますよ。'), T('財務長官', '私の名前でなければ、誰でもいい。……いや、誰でもよくはないですね。')], next: 'hub' };
SC.after_price = { lines: S => [S.f.toldPrice ? T('プライス', '大統領と議会の両方に。覚えていますよ、補佐官。') : T('プライス', '議会は、見ていますよ。いつものように。')], next: 'hub' };
SC.after_nkosi = { lines: S => [T('ンコシ', '電線と鍵です、補佐官。物として。'), T('ンコシ', '……同じことを、もう何度も言っている気がします。でも、言い続けるのが私の仕事なので。')], next: 'hub' };
SC.late_treas = { lines: S => [T('財務長官', 'もう署名の時間でしょう。')], next: 'hub' };
SC.late_price = { lines: S => [T('プライス', '行ってください。大統領が待っています。')], next: 'hub' };
SC.late_nkosi = { lines: S => [T('ンコシ', '時間ですね。……誰も持たない、だけは。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return `e26_${S.depth}`; }
const keyLine = S => ({
  pres: '止める権限は、大統領ひとりの手にある。',
  both: '止める権限は、大統領と議会が分け合っている。',
  corp: '止める権限は、AIの運営会社が持っている。',
  none: '止める権限は、誰も持っていない。',
}[S.key]);
export const ENDINGS = {
  e26_3: { title: '止まらない国', lines: S => ['国の電力網と物流と金融は、すべてAIに移された。', 'その冬、どこでも停電は起きず、荷物は必ず届き、市場は一度も止まらなかった。', keyLine(S), S.f.prefill === 'accept' ? '空欄を埋めたのは、政府のAIだった。ケインは、それを消さなかった。' : null] },
  e26_2: { title: '半分の手綱', lines: S => ['国の電力網と物流と金融は、一部だけAIに移された。大事な判断は、人間が確かめる。', '人間が確かめる地域では、ときどき、ほんの少しだけ遅れが出た。', keyLine(S)] },
  e26_1: { title: '人間の運転', lines: S => ['国の電力網と物流と金融は、人間が運用を続けることになった。AIは提案するだけだ。', 'その冬、一度だけ停電が起きた。新聞は、ケインの名前を見出しに使った。', keyLine(S)] },
};
export const closing = S => ['その秋、大統領選挙が来る。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}), from: 'ch26', deleg: S.deleg, stopKey: { ...S.stopKey, infra: S.key !== 'none' },
    stopHolder: S.key, kanePC: S.kanePC, power: S.power, prefill26: S.f.prefill || null,
  };
}
export function carrySummary(S) {
  return [
    `電力・物流・金融の運用を、深さ${S.depth}（${DEPTH_NAME[S.depth]}）にした`,
    { pres: '止める権限は、大統領ひとりに（権力が集中した）', both: '止める権限は、大統領と議会の両方に', corp: '止める権限は、AIの運営会社に', none: '止める権限は、誰も持たない（第28章で、インフラは取り上げられない）' }[S.key],
    `政治的な持ち点は${S.kanePC}`,
  ];
}

/* ================= 第4幕が来ないとき・ケインがいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  const deleg = { ...delegOf(c), infra: 3 };
  return {
    title: '止まらない国', why: 'ケインはもう補佐官ではないので、この章は飛ばします',
    lines: [
      '2032年、大統領は、国の電力網と物流と金融をすべてAIに移す大統領令に署名した。',
      '止める権限は、大統領ひとりの手に置かれた。進言したのは、後任の補佐官だった。',
    ],
    summary: ['電力・物流・金融の運用は、深さ3（すべてAIに任せる）', '止める権限は、大統領ひとりに'],
    carry: { ...c, from: 'ch26', deleg, stopKey: { ...stopKeyOf(c), infra: true }, stopHolder: 'pres', power: (c.power || 0) + 2 },
  };
}

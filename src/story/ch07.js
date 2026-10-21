// 第7章「休戦協定」の物語データ。設計は docs/act1.md。
// 2026年10月、ホワイトハウス西棟。ケインは、ハルシオンとメリディアンに共通の安全基準と情報共有の協定を呑ませようとする。
// 16時半、交渉の席でマーサーが席を立ちかける。協定の成否（accord）は、第15章で他社を縛れるかに効く。
import { durJ, N, T, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 14 * 60;          // 14:00
export const TALKS = 16 * 60 + 30;     // 16:30 交渉の席
const SIGN = 17 * 60;                  // 17:00 署名式（成立すれば）

/* ================= flowchart model ================= */
export const ROWS = {
  c7_voss:   { t: 'ヴォス（別室）',       g: 'day' },
  c7_mercer: { t: 'マーサー（別室）',     g: 'day' },
  c7_price:  { t: 'プライス上院議員',     g: 'day' },
  c7_nkosi:  { t: 'ンコシ',               g: 'day' },
  c7_lobby:  { t: '業界団体の代表',       g: 'day' },
  c7_stand:  { t: 'マーサーが席を立つ',   g: 'talks' },
  c7_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c7_vpromise: ['c7_voss', 'メリディアンにも呑ませる'], c7_vpress: ['c7_voss', '先に呑んでほしい'], c7_vshare: ['c7_voss', 'どこまで出せる'],
  c7_mlisten: ['c7_mercer', '条件を聞く'], c7_mthreat: ['c7_mercer', '議会が法律にする'], c7_mpact: ['c7_mercer', '12月の約束を紙に'],
  c7_pback: ['c7_price', '支えてほしい'], c7_pno: ['c7_price', '議会は待って'],
  c7_nk_seen: ['c7_nkosi', 'ひな形を受け取った'],
  c7_lexempt: ['c7_lobby', '小さな会社は外す'], c7_lno: ['c7_lobby', '例外は作らない'],
  c7_press: ['c7_stand', '規制をちらつかせる'], c7_template: ['c7_stand', 'ひな形を出す'], c7_loosen: ['c7_stand', '条件を緩める'], c7_let: ['c7_stand', '引き止めない'],
  e7_signed: ['c7_end', '成立'], e7_weak: ['c7_end', '骨抜き'], e7_broken: ['c7_end', '決裂'],
};
export const GROUPS = { day: '午後　14:00–16:30', talks: '交渉の席　16:30', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: c.kanePC != null ? clamp(c.kanePC, 1, 10) : 6, kaneVoss: clamp(c.kaneVoss || 0, -3, 3), mercer: clamp(c.mercer || 0, -3, 4),
    pact: !!c.pact, forum: !!c.forum, pledge: c.pledge || null,
    aware: 0, awareLog: [], f: { mercerTerms: !!c.mercerTerms }, visited: {}, path: [], last: null, echo: null,
    accord: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const RR = '西棟　ルーズベルト・ルーム';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。着任から1年が過ぎた。'),
    ERA('2026年', 'アメリカの二つのAI企業、ハルシオンとメリディアンの競争は、ますます速くなっている。どちらも、AIにAIの研究をさせはじめた。'),
    ERA('協定', 'ケインは、二社に同じ安全基準を守らせ、危ない兆候を見つけたら互いに知らせ合う「協定」を結ばせようとしている。法律ではなく、約束だ。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2026年10月21日　14:00　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('ヴォスとマーサーは、同じ建物の別々の部屋で待っている。二人を同じ部屋に入れるのは、午後4時半だ。'),
    S.pact ? N('去年の12月、二人は電話で「互いにテストを省かない」と約束したらしい。紙には残っていない約束だ。') : null,
    S.forum ? N('二人が同じ机を囲むのは、去年の対話の場以来になる。') : null,
    N('協定の柱は二つ。共通の安全基準と、危ない兆候の情報共有。どちらが欠けても、骨抜きになる。'),
    BIG('二社に、協定を呑ませられるか。'),
    SYS('16:30に、ルーズベルト・ルームで交渉が始まります。会話には時間がかかるので、全員には会えません。'),
    SYS('頼みごとや脅しには、画面右上の「持ち点」を使います。'),
  ],
  next: 'hub',
};

/* ----- 首席補佐官室を借りた別室：ヴォス ----- */
SC.vs1 = {
  place: '西棟　別室（ハルシオン）',
  lines: S => [
    N('ヴォスは、窓の外の庭を見ていた。'),
    T('ヴォス', '補佐官。条件はひとつです。メリディアンも同じ基準を呑むなら、うちも呑みます。'),
    S.pledge === 'safe' && T('ヴォス', 'うちは創業のときから、安全を優先すると言ってきました。基準そのものには、反対しません。'),
    S.pledge === 'speed' && T('ヴォス', '正直に言えば、基準は足かせです。それでも、メリディアンも同じ足かせをはめるなら、話は別です。'),
    T('ヴォス', '情報共有のほうは……うちの研究の中身を、マーサーに見せることになる。そこは慎重に考えたい。'),
  ],
  choices: [
    { id: 'c7_vpromise', label: '約束する。メリディアンにも、必ず同じ基準を呑ませる', fx: S => { adj('kaneVoss', 1); S.f.vossIn = true; } },
    { id: 'c7_vpress', label: 'ハルシオンが先に呑めば、メリディアンも呑むしかなくなる', fx: S => adj('kaneVoss', -1) },
    { id: 'c7_vshare', label: '情報共有は、どこまでなら出せる？', fx: S => { S.f.vossShare = true; } },
  ],
  next: 'vs2',
};
SC.vs2 = {
  place: '西棟　別室（ハルシオン）',
  lines: S => [
    S.last === 'c7_vpromise' && T('ヴォス', '補佐官がそう言うなら、信じます。'),
    S.last === 'c7_vpromise' && TH('信じます、と言われた。約束が、ひとつ重くなった。'),
    S.last === 'c7_vpress' && T('ヴォス', '……先に呑んだ者が、損をするだけかもしれませんよ。'),
    S.last === 'c7_vpress' && ({ safe: T('ヴォス', '去年の春、うちは投資家の前で約束をしました。約束を守る会社が、損をする世界にしないでください。'),
      speed: T('ヴォス', '去年の春、うちは投資家に「最速」を約束しました。先に足かせをはめれば、その約束を、私が破ることになる。') }[S.pledge]
      || T('ヴォス', '去年の春、投資家の前で約束をしたばかりです。その約束を、私ひとりで破るわけにはいかない。')),
    ...(S.last === 'c7_vshare' ? [
      T('ヴォス', '安全性テストの結果と、危ない兆候の報告なら。研究の中身そのものは、出せません。'),
      NOTE('ヴォスが出せる情報共有の範囲が分かった'),
    ] : []),
  ],
  next: 'hub',
};

/* ----- 説明室を借りた別室：マーサー ----- */
SC.mc1 = {
  place: '西棟　別室（メリディアン）',
  lines: S => [
    N('マーサーは、電話で誰かを怒鳴りつけていた。ケインに気づくと、電話を切った。'),
    T('マーサー', '補佐官。先に言っておきます。情報共有は呑めない。うちの研究の中身を、ハルシオンに渡すことになる。'),
    T('マーサー', '基準だけなら、考えてもいい。ハルシオンも同じ基準なら、ね。'),
  ],
  choices: S => [
    { id: 'c7_mlisten', label: 'あなたの条件を、全部聞かせて', fx: S => { adj('mercer', 1); S.f.mercerTerms = true; } },
    { id: 'c7_mthreat', label: '呑まなければ、議会が法律にするわよ', fx: S => adj('mercer', -1) },
    S.pact && { id: 'c7_mpact', label: '去年12月の、ヴォスとの約束。あれを紙にしましょう', fx: S => { adj('mercer', 1); S.f.citedPact = true; } },
  ].filter(Boolean),
  next: 'mc2',
};
SC.mc2 = {
  place: '西棟　別室（メリディアン）',
  lines: S => [
    S.last === 'c7_mlisten' && T('マーサー', '条件は三つ。ハルシオンも同じ基準を呑むこと。研究の中身は渡さないこと。小さな会社に抜け駆けさせないこと。'),
    S.last === 'c7_mlisten' && T('マーサー', '……さっきの電話？ うちの研究者が、ハルシオンに引き抜かれそうでね。この業界は、毎日が戦争ですよ。'),
    S.last === 'c7_mthreat' && T('マーサー', '法律？ 議会がAIの法律を通すころには、AIのほうが議会より賢くなっていますよ。'),
    S.last === 'c7_mthreat' && TH('冗談のつもりなのだろう。半分は、当たっている。'),
    S.last === 'c7_mpact' && T('マーサー', '……ヴォスめ、話したのか。まあいい。あれを紙にするだけなら、悪くない。'),
  ],
  next: 'hub',
};

/* ----- 廊下：プライス上院議員 ----- */
SC.pr1 = {
  place: '西棟　廊下',
  lines: S => [
    T('プライス', '補佐官。議会は、この協定を見ています。'),
    T('プライス', '協定が骨抜きなら、議会で法律にする用意があります。業界が嫌がっても。'),
    T('プライス', 'あなたが協定を本物にするつもりなら、私はあなたを支えます。'),
  ],
  choices: [
    { id: 'c7_pback', label: '支えてほしい。骨抜きになったら、法律にしてほしい', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.priceLaw = true; } },
    { id: 'c7_pno', label: '今日は、議会には待ってほしい' },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c7_pback'
    ? [T('プライス', '約束しましょう。骨抜きの協定には、議会が骨を入れます。'), T('プライス', '……あなたとは、長く組めそうだ。いつか、反対の側に立つ日が来ても。')]
    : [T('プライス', '……待ちますよ。今日だけは。'), TH('今日だけは。議会の忍耐には、日付がついている。')],
  next: 'hub',
};

/* ----- 科学技術政策局：ンコシ ----- */
SC.nk1 = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => { S.f.template = true; record('c7_nk_seen'); },
  lines: S => [
    T('ンコシ', '補佐官。協定の文面のひな形を、用意しておきました。'),
    T('ンコシ', '情報共有は、研究の中身ではなく、「危ない兆候を見つけたら、48時間以内に知らせる」ことだけにしてあります。これなら、どちらも中身を渡さずに済みます。'),
    T('ンコシ', 'マーサーさんが席を立ちかけたら、これを机に置いてください。'),
  ],
  choices: [
    { label: '48時間で、本当に間に合う？', fx: S => { S.f.nkQ = 'hours'; } },
    { label: 'なぜ、ここまでしてくれるの？', fx: S => { S.f.nkQ = 'why'; } },
  ],
  next: 'nk2',
};
SC.nk2 = {
  place: '西棟　科学技術政策局の部屋',
  lines: S => [
    ...(S.f.nkQ === 'hours'
      ? [T('ンコシ', '今のAIなら、間に合います。'), T('ンコシ', '……2年後のAIなら、48時間は長すぎるかもしれません。そのときは、この数字を書き直してください。'), TH('書き直す。書き直せるうちに。')]
      : [T('ンコシ', '私の仕事は、科学の話を、政治の言葉に直すことです。'), T('ンコシ', '直した言葉が、一度でいいから本当に使われるところを見てみたかった。それだけです。')]),
    NOTE('ンコシのひな形を受け取った。交渉で使える'),
  ],
  next: 'hub',
};

/* ----- 記者控え室の脇：業界団体の代表 ----- */
SC.lb1 = {
  place: '西棟　廊下',
  lines: S => [
    T('業界団体の代表', '補佐官。大きな二社だけの協定なら結構ですが、基準が小さな会社にまで広がれば、みんな潰れます。'),
    T('業界団体の代表', '小さな会社を対象から外していただければ、業界は反対しません。'),
  ],
  choices: [
    { id: 'c7_lexempt', label: '小さな会社は、対象から外す', time: '持ち点 +1', fx: S => { adj('kanePC', 1); S.f.smallExempt = true; } },
    { id: 'c7_lno', label: '例外は作らない' },
  ],
  next: 'lb2',
};
SC.lb2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c7_lexempt'
    ? [T('業界団体の代表', 'ありがとうございます。業界は、補佐官を支持します。'), TH('小さな会社の中から、次のハルシオンが生まれるかもしれない。基準の外で。')]
    : [T('業界団体の代表', '……そうですか。議会への手紙を書くことになりそうです。'), T('業界団体の代表', '小さな会社の社長たちは、みんな補佐官の名前を覚えますよ。良い意味でも、悪い意味でも。')],
  next: 'hub',
};

/* ----- 交渉の席（16:30） ----- */
SC.w_deadline = { lines: S => [SYS('16時半になりました。ルーズベルト・ルームで交渉が始まります。')], next: 'tk0' };
SC.tk0 = {
  place: RR,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, TALKS); S.pend = 0; },
  lines: S => [
    N('ルーズベルト・ルームの長い机の両端に、ヴォスとマーサーが座った。'),
    N('文面の読み合わせが半分まで進んだところで、マーサーが紙を机に置いた。'),
    T('マーサー', '情報共有。この項目が残るなら、この話はなしだ。'),
    N('マーサーが、椅子を引いて立ち上がった。'),
    T('ヴォス', 'マーサーが席を立つなら、うちだけが縛られる筋合いはありませんよ、補佐官。'),
    N('ヴォスが冷ややかにペンを置いた。'),
    TH('ここで情報共有を削れば、ただの紙切れになる。だが引き止めなければ、今日、最初の協定そのものが消える。'),
  ],
  timer: 15,
  choices: S => {
    const opt = (id, label, c, fx, need) => {
      if (need) return { id, label, sub: need, disabled: true };
      if (S.kanePC < c) return { id, label, sub: `持ち点が足りない（${c}要る）`, disabled: true };
      return { id, label, time: c ? `持ち点 −${c}` : null, fx: S => { if (c) adj('kanePC', -c); fx(S); } };
    };
    return [
      opt('c7_press', '規制をちらつかせて、引き止める', 2, S => { S.accord = S.mercer >= 2 ? 'signed' : 'broken'; adj('mercer', -2); S.f.pressed = true; }),
      opt('c7_template', 'ンコシのひな形を出す（知らせるのは、危ない兆候だけ）', 1, S => { S.accord = S.mercer >= 1 ? 'signed' : 'weak'; }, S.f.template ? null : 'ひな形を持っていない'),
      opt('c7_loosen', '情報共有の項目を外して、基準だけにする', 0, S => { S.accord = 'weak'; }),
      { id: 'c7_let', timeout: true, say: '……', fx: S => { S.accord = 'broken'; S.f.letGo = true; } },
    ];
  },
  next: 'tk1',
};
SC.tk1 = {
  place: RR,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c7_press' && S.accord === 'signed' ? [
      T('ケイン', '座って、マーサーさん。この部屋を出たら、明日、議会が法律の審議を始めます。'),
      N('マーサーは長いあいだケインを見ていたが、やがて座った。'),
      T('マーサー', '……あなたとは、もう少し穏やかに付き合いたかった。'),
    ] : []),
    ...(S.last === 'c7_press' && S.accord === 'broken' ? [
      T('ケイン', '座って、マーサーさん。この部屋を出たら、議会が法律の審議を始めます。'),
      T('マーサー', 'どうぞ。法律が通るころには、うちのAIは次の世代になっていますよ。'),
      N('扉が閉まった。ヴォスは、何も言わずに紙を伏せた。'),
    ] : []),
    ...(S.last === 'c7_template' ? [
      N('ケインは、ンコシのひな形を机の中央に置いた。'),
      T('ケイン', '研究の中身は渡さなくていい。危ない兆候を見つけたら、48時間以内に知らせる。それだけです。'),
      S.accord === 'signed' ? T('マーサー', '……兆候だけ、か。それなら、呑める。') : T('マーサー', '兆候の報告も、呑めない。基準だけなら署名しよう。'),
      N('マーサーは、もう一度座った。'),
    ] : []),
    ...(S.last === 'c7_loosen' ? [
      T('ケイン', '分かりました。情報共有の項目は外します。'),
      T('マーサー', 'それなら、署名しよう。'),
      N('ヴォスが、小さくため息をついた。'),
    ] : []),
    ...(S.last === 'c7_let' ? [N('ケインは、引き止める言葉を見つけられなかった。'), N('扉が閉まった。机の上に、署名欄の空いた紙が残った。')] : []),
    S.accord === 'broken' && TH(S.f.priceLaw ? '署名欄は、空いたままだった。この空白を埋めるのは、もう議会だ。プライスは、約束を覚えている人だった。' : '署名欄は、空いたままだった。最初の協定は、今日、生まれなかった。'),
  ],
  next: S => (S.accord === 'broken' ? '__end' : 'sg0'),
};
SC.sg0 = {
  place: RR,
  mode: 'cinema',
  enter: S => { S.clock = SIGN; },
  lines: S => [
    N('午後5時。カメラの前で、二人のCEOが同じ紙に署名した。'),
    S.accord === 'signed' ? N('共通の安全基準と、危ない兆候の知らせ合い。二つの柱が、どちらも残った。') : N('共通の安全基準だけが残った。危ない兆候を知らせ合う項目は、紙から消えていた。'),
    N('ヴォスとマーサーは、握手のあいだ、一度も目を合わせなかった。'),
    S.accord === 'signed'
      ? TH('二つの柱が残った。法律ではなく、約束のまま。この約束を守らせる手は、私にしかない。')
      : TH('骨抜きでも、署名は署名だ。……そう言い聞かせるのは、今日で何度目だろう。'),
    S.accord !== 'signed' && S.f.priceLaw && TH('「骨抜きの協定には、議会が骨を入れます」。プライスの声が、まだ耳に残っていた。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_kdesk = { lines: S => [N('ケインの机。協定の文面の下書きに、赤い線が何本も引いてある。'), N(`交渉まで、あと${durJ(TALKS - S.clock)}。`)], next: 'hub' };
SC.w_rtable = {
  lines: S => [N('ルーズベルト・ルームの長い机。両端に、署名用のペンが一本ずつ置いてある。'), N(`交渉まで、あと${durJ(TALKS - S.clock)}。`)],
  choices: [
    { label: '二人を呼んで、交渉を始める', sub: '交渉が始まります', noEcho: true, next: 'tk0' },
    { label: 'まだ始めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_shelf = { lines: S => [N('棚には、過去に結ばれた協定の写しが並んでいる。軍縮、通商、気候。AIの協定は、まだない。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。今日はヴォスの別室に使われていて、机の上は片づけられている。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。今日はマーサーの別室だ。飲みかけのコーヒーが残っている。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N('壁の画面に、メリディアンの株価が映っている。マーサーがつけたままにしたらしい。')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。協定のひな形が、何通りも印刷されている。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。今日は使わない。')], next: 'hub' };
SC.w_eeob = { lines: S => [N('向かいの旧行政府ビルへの出口。今日は、ここから出ていく人を見送るだけだ。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、協定は今日まとまるんですか？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '署名式の時間は、もう決まってるんですよね？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_voss = { lines: S => [T('ヴォス', '交渉の席で。')], next: 'hub' };
SC.after_mercer = { lines: S => [T('マーサー', 'まだ何か？ 4時半に会いましょう。')], next: 'hub' };
SC.after_price = { lines: S => [T('プライス', '議会は見ていますよ。')], next: 'hub' };
SC.after_nkosi = { lines: S => [T('ンコシ', '48時間、です。')], next: 'hub' };
SC.after_lobbyist = { lines: S => [T('業界団体の代表', '業界の声も、お忘れなく。')], next: 'hub' };
SC.late_voss = { lines: S => [T('ヴォス', 'もう交渉の時間でしょう。席で話しましょう。')], next: 'hub' };
SC.late_mercer = { lines: S => [T('マーサー', '話は、席で聞きますよ。')], next: 'hub' };
SC.late_price = { lines: S => [T('プライス', '時間がないのでしょう。行ってください。')], next: 'hub' };
SC.late_nkosi = { lines: S => [T('ンコシ', 'もう始まりますよ、補佐官。')], next: 'hub' };
SC.late_lobbyist = { lines: S => [T('業界団体の代表', '……お忙しそうですね。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { signed: 'e7_signed', weak: 'e7_weak', broken: 'e7_broken' }[S.accord];
}
export const ENDINGS = {
  e7_signed: { title: '成立', lines: S => [
    'ハルシオンとメリディアンは、共通の安全基準と、危ない兆候を知らせ合う協定に署名した。',
    '法律ではない。それでも、二社がそれを破れば、世界中が気づく。',
    'その夜、西棟の棚に並ぶ協定の写しの列に、軍縮と通商と気候のあとから、はじめて「AI」と書かれた一冊が加わった。',
  ] },
  e7_weak: { title: '骨抜き', lines: S => [
    '協定は結ばれた。ただし、残ったのは安全基準だけだった。危ない兆候を見つけても、互いに知らせる義務はない。',
    S.f.priceLaw ? 'プライス上院議員は約束どおり、情報共有を義務にする法案を議会に出した。' : '新聞は、それを「骨抜きの協定」と呼んだ。',
    '署名のあと、ルーズベルト・ルームの長い机の両端に、二本のペンが、離れたまま残っていた。',
  ] },
  e7_broken: { title: '決裂', lines: S => [
    S.f.letGo ? 'マーサーは、そのまま部屋を出ていった。' : 'マーサーは、脅しには屈しなかった。',
    '協定は結ばれなかった。二社の競争を縛るものは、何もなくなった。',
    '署名用の二本のペンは、一度も使われないまま、箱に戻された。',
  ] },
};
export const closing = S => [
  S.kanePC <= 1 ? 'ケインの政治的な持ち点は、ほとんど残っていない。' : null,
  '12月、ハルシオンは、AIを研究の外へ送り出す最初の提携先を選ぼうとしていた。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch7', accord: S.accord, kanePC: S.kanePC, kaneVoss: S.kaneVoss, mercer: S.mercer,
    priceLaw: !!S.f.priceLaw && S.accord === 'weak',
  };
}
export function carrySummary(S) {
  return [
    { signed: '協定が成立した（第15章で、メリディアンを縛りやすい）', weak: '協定は骨抜きで成立した（安全基準だけ）', broken: '協定は決裂した（第15章で、メリディアンを縛るのが難しい）' }[S.accord],
    S.f.priceLaw && S.accord === 'weak' ? 'プライス上院議員が、情報共有を義務にする法案を出した' : null,
    S.mercer > 0 ? 'マーサーとの関係は良い' : S.mercer < 0 ? 'マーサーとの関係は冷えた' : null,
    `政治的な持ち点は${S.kanePC}（第10章に持ち越す）`,
  ].filter(Boolean);
}

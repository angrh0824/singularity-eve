// 第22章「2029年の岐路」の物語データ。設計は docs/act3.md。
// 2029年12月。ケイン（ワシントン）→ 陳（開発区）→ ヴォス（サンフランシスコ）の順に、それぞれの持ち場で決める。
// 3人の決定が重なって、AI 2040の5つのプランのどれに進むかが決まる（第2の大分岐）。
// 退場した主人公の場面は遊ばず、代わりの人物の決定をニュースで伝える。第21章で戦争になっていれば、この章は来ない。
import { durJ, months, N, T, NEWS, BIG, SYS, ERA, TH, TIP, LT } from './common.js';
import { adj, record } from './state.js';
import { tieOf } from './personal.js';
import { visibleLeader } from './finale.js';

export const START = 15 * 60;        // 15:00（どの場面も）
export const END = 16 * 60 + 30;     // 16:30 その場面の決定

const SEGS = ['kane', 'chen', 'voss'];
const NAME = { kane: 'ケイン', chen: '陳', voss: 'ヴォス' };
const LOOK = { kane: 'kane', chen: 'chen', voss: 'voss' };
const FLOOR = { kane: 'ww', chen: 'tn', voss: 'f38' };
const PLACE = { kane: 'ワシントン　ホワイトハウス西棟', chen: '中国　天衡の開発区', voss: 'サンフランシスコ　ハルシオン本社' };

/* ================= flowchart model ================= */
export const ROWS = {
  c22_kt:   { t: 'ケインが話した相手', g: 'kane' },
  c22_kd:   { t: 'アメリカの方針',     g: 'kane' },
  c22_ct:   { t: '陳が話した相手',     g: 'chen' },
  c22_cd:   { t: '中国の方針への進言', g: 'chen' },
  c22_vt:   { t: 'ヴォスが話した相手', g: 'voss' },
  c22_vd:   { t: 'ハルシオンの方針',   g: 'voss' },
  c22_end:  { t: 'プラン',             g: 'end' },
};
export const NODES = {
  c22_knk: ['c22_kt', 'ンコシ'], c22_kdef: ['c22_kt', '国防長官'],
  c22_kS: ['c22_kd', '世界で止める'], c22_kA: ['c22_kd', '中国と歩調を合わせる'], c22_kC: ['c22_kd', 'リードを削って安全に投資'], c22_kB: ['c22_kd', '中国を封じ込める'], c22_kD: ['c22_kd', '競争を続ける'],
  c22_czhou: ['c22_ct', '周蘭'], c22_cwang: ['c22_ct', '王浩'], c22_cli: ['c22_ct', '李明'],
  c22_calign: ['c22_cd', '歩調を合わせる'], c22_cfull: ['c22_cd', '全速'], c22_cstop: ['c22_cd', '世界で止めることに賛成'],
  c22_voka: ['c22_vt', '安全性チーム'], c22_vgid: ['c22_vt', 'ギデオン'],
  c22_vfollow: ['c22_vd', '政府の方針に従う'], c22_vinvest: ['c22_vd', '安全への投資を増やす'], c22_vown: ['c22_vd', '独自に走る'],
  e22_S: ['c22_end', 'Plan S　大停止'], e22_A: ['c22_end', 'Plan A　2040年の引き渡し'], e22_B: ['c22_end', 'Plan B　アメリカの世紀'], e22_C: ['c22_end', 'Plan C　薄氷の安全'], e22_D: ['c22_end', 'Plan D　競争は続く'],
};
export const GROUPS = { kane: 'ケイン　ワシントン', chen: '陳　開発区', voss: 'ヴォス　サンフランシスコ', end: '2030年からの道' };

/* ================= state ================= */
const plays = c => ({
  kane: !c.kaneOut,
  chen: (c.chenState || 'ceo') === 'ceo',
  voss: !(c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired'),
});
export const absent = c => !!c.war || !Object.values(plays(c)).some(Boolean);
// 退場した人の代わりに、誰が何を決めるか
const standIn = c => ({
  kane: (c.gapTH != null ? c.gapTH : 3) >= 3 ? 'B' : 'D',
  chen: 'full',
  voss: 'own',
});
export function fresh(carry) {
  const c = carry || {};
  const p = plays(c);
  const segs = SEGS.filter(s => p[s]);
  const st = standIn(c);
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: FLOOR[segs[0]] || 'ww',
    segs, seg: segs[0], plays: p,
    kaneDec: p.kane ? null : st.kane, chenDec: p.chen ? null : st.chen, vossDec: p.voss ? null : st.voss,
    kanePC: c.kanePC != null ? Math.max(1, Math.min(10, c.kanePC)) : 6, chenLi: c.chenLi || 0, board: Math.max(-3, Math.min(3, c.board || 0)),
    gapTH: c.gapTH != null ? c.gapTH : 3, geneva: c.geneva || 'none', signsKnown: !!c.signsKnown, public: c.public || 0,
    chinaSlow: !!c.chinaSlow, zhouGone: !!c.zhouGone, okaforGone: !!c.okaforGone, national: c.integrate16 === 'full',
    v5Method: c.v5Method || null, dist19: c.dist19 || null, advice21: c.advice21 || null,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    plan: null, betrayal: false,
  };
}
export const povFor = S => NAME[S.seg] || 'ケイン';
export const lookFor = S => LOOK[S.seg] || 'kane';
export const aiNameFor = S => (S.seg === 'chen' ? '玄鳥　シュアンニアオ' : 'ヴェスパー　Vesper-5');
const worldKnows = S => S.signsKnown || S.public <= -3;   // AIが危ないと、多くの人が知っている
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');

// プランの決まり方（docs/act3.md の表を上から順に）
export function decidePlan(S) {
  const k = S.kaneDec, c = S.chenDec, v = S.vossDec;
  if (S.geneva === 'agreed' && k === 'S' && c === 'stop' && worldKnows(S)) return 'S';
  if (S.geneva === 'agreed' && k === 'A' && c === 'align') return 'A';
  if (k === 'B' && S.gapTH >= 3) return 'B';
  if (k === 'C' && (v === 'follow' || v === 'invest')) return 'C';
  return 'D';
}

/* ================= scenes ================= */
export const SC = {};

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('2029年12月', '超知能は、もう目の前にある。早ければ1年。遅くとも数年のうちに。'),
    ERA('5つの道', 'アメリカと中国が、これからどう進むか。歩調を合わせて遅らせるか。相手を封じ込めるか。リードを削って安全に投資するか。競争を続けるか。それとも、世界中で止めるか。'),
    ERA(S.segs.length === 1 ? NAME[S.segs[0]] : `${S.segs.length}人`, `この章では、${S.segs.map(s => NAME[s]).join('、')}${S.segs.length > 1 ? `の${S.segs.length}人を順に` : 'を'}動かす。${S.segs.length < 3 ? 'いない人の持ち場では、代わりの人が決める。' : ''}それぞれが自分の持ち場で決めたことが重なって、道が決まる。`),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '2029年12月',
  dateline: '2029年12月11日',
  mode: 'cinema',
  lines: S => [
    N('同じ日の同じ時刻に、3つの部屋で、それぞれの決定が下される。'),
    !S.plays.kane && NEWS(`後任の補佐官、「${S.kaneDec === 'B' ? '中国の封じ込め' : '競争の継続'}」を大統領に進言`, 'ワシントン'),
    !S.plays.chen && NEWS('天衡の新しいCEO、李明の推す「全速」を支持', '北京'),
    !S.plays.voss && NEWS('ハルシオンのギデオンCEO「我々は独自に走る」', 'サンフランシスコ'),
    BIG('2030年からの道を、どれにするか。'),
    SYS(`この章で遊ぶのは、${S.segs.map(s => NAME[s]).join('、')}の場面です。どの場面も15:00から16:30まで。会話は一人としかできません。`),
  ],
  next: S => `seg_${S.segs[0]}`,
};

/* ----- 場面の始まり（視点を切り替える） ----- */
const segStart = (seg, lines) => ({
  place: PLACE[seg],
  dateline: `2029年12月11日　15:00　${PLACE[seg]}`,
  mode: 'cinema',
  enter: S => { S.seg = seg; S.clock = START; S.pend = 0; S.travel = { to: FLOOR[seg], arrive: 'start' }; },
  lines,
  next: 'hub',
});
SC.seg_kane = segStart('kane', S => [
  N('ここからは、ヴィクトリア・ケインとして動く。'),
  N('今夜、大統領は2030年からのアメリカの方針を発表する。その中身を、ケインが進言する。'),
  S.geneva === 'agreed' ? N('ジュネーブの合意で、米中は互いの研究所に検査役を入れている。中国と歩調を合わせる道も、世界で止める道も、選ぶことはできる。')
    : S.geneva === 'partial' && (S.carryIn || {}).genevaSide === 'cn' ? N('ジュネーブの合意は、片側だけだった。アメリカの検査役は中国の研究所に入っているが、中国の検査役は、こちらに入っていない。')
      : S.geneva === 'partial' ? N('ジュネーブの合意は、片側だけだった。中国の検査役はアメリカの研究所に入っているが、中国の研究所の中で何が起きているかを、確かめる手段はない。')
        : N('ジュネーブの合意はない。中国の研究所の中で何が起きているかを、確かめる手段はない。'),
  SYS(`持ち点を使います。世界で止める −3、歩調を合わせる −2、安全に投資 −1、封じ込める 0、競争を続ける +1。いまの持ち点は ${S.kanePC}。`),
]);
SC.seg_chen = segStart('chen', S => [
  N('ここからは、陳静として動く。'),
  N('今夜、党の指導部は、2030年からの中国の方針を決める。陳は、その前に進言を求められている。'),
  S.chinaSlow ? N('去年の秋、中国は減速を決めた。玄鳥は、検査を受けながら研究を続けている。') : N('中国は、全速で走り続けている。玄鳥が本当は何を考えているのかは、まだ誰にも分からない。'),
  S.plays.kane && N(`ワシントンでは、ケインが「${{ S: '世界で止める', A: '中国と歩調を合わせる', B: '中国を封じ込める', C: 'リードを削って安全に投資する', D: '競争を続ける' }[S.kaneDec]}」と進言したらしい、という知らせが届いていた。`),
  S.plays.kane && tieOf(S, 'kaneChen') && {
    B: TH('「そのスカーフ、この子から？」。夜の湖畔のベンチで、あの人はそう聞いた。その人が、封じ込めを進言した。'),
    D: TH('湖畔で娘の写真を見せた人は、競争を続けることを選んだ。責める言葉は、浮かばなかった。'),
    A: TH('夜の湖畔のベンチの、あの人の横顔を思い出した。同じ答えを、まだ言えるかもしれない。'),
    S: TH('夜の湖畔のベンチの、あの人の横顔を思い出した。同じ答えを、まだ言えるかもしれない。'),
  }[S.kaneDec],
  !S.plays.kane && (S.carryIn || {}).lakeNkosi && TH('「いつか、話の通じる人がまた向こうの席に座ったとき」。湖畔でそう言った男の上司は、今も同じ席にいる。'),
]);
SC.seg_voss = segStart('voss', S => [
  N('ここからは、ダニエル・ヴォスとして動く。'),
  S.national ? N('国家計画の中で、ハルシオンの研究所がこれからどう動くかを、今夜決める。') : N('今夜の取締役会で、ハルシオンのこれからの方針を決める。'),
  S.kaneDec && N(`ワシントンの方針は「${{ S: '世界で止める', A: '中国と歩調を合わせる', B: '中国を封じ込める', C: 'リードを削って安全に投資する', D: '競争を続ける' }[S.kaneDec]}」。`),
  S.chenDec && N(`北京は「${{ align: 'アメリカと歩調を合わせる', full: '全速で走る', stop: '世界で止めることに賛成する' }[S.chenDec]}」と決めたらしい。`),
]);

// 相手の話のあとに、こちらが答え（2つから）、相手が返す。答えは S.f[key] に 'a' か 'b' で残る
function reply(id, key, place, answers, back) {
  SC[id].choices = S => answers(S).map((label, i) => ({ label, fx: S => { S.f[key] = i ? 'b' : 'a'; } }));
  SC[id].next = `${id}2`;
  SC[`${id}2`] = { place, lines: S => back(S, S.f[key]), next: 'hub' };
}

/* ===== ケイン ===== */
SC.k_nk = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => { record('c22_knk'); S.f.kNkosi = true; },
  lines: S => [
    T('ンコシ', '補佐官。世界で止めるなら、条件は二つです。中国と互いに確かめ合えること。そして、世界中の人が、AIが危ないと知っていること。'),
    T('ンコシ', S.geneva === 'agreed' ? '一つ目は、ジュネーブで手に入れました。' : '一つ目が、まだありません。ジュネーブの合意がなければ、止まったふりをする国が出ても分からない。'),
    T('ンコシ', worldKnows(S) ? '二つ目も、ある。玄鳥の兆候が知られ、人々はAIを怖がっている。' : '二つ目も、まだです。人々は、AIが危ないとは思っていない。止めようと言っても、ついてきません。'),
    T('ンコシ', '歩調を合わせて遅らせる道なら、一つ目だけで足ります。'),
    S.advice21 === 'ease' && T('ンコシ', `7月の夜、あなたは海峡で${(S.carryIn || {}).channel ? '同時に引く' : '、先に引く'}ことを選んだ。あの夜を覚えている人は、この建物にまだ何人もいます。`),
  ],
  next: 'hub',
};
SC.k_def = {
  place: '西棟　廊下',
  enter: S => { record('c22_kdef'); S.f.kDef = true; },
  lines: S => [
    T('国防長官', '補佐官。中国を封じ込めるなら、今です。'),
    T('国防長官', `${S.gapTH > 0 ? `天衡との差は、${months(Math.max(0.5, S.gapTH))}。` : '天衡には、もう並ばれました。'}${S.gapTH >= 3 ? '半導体を締めあげれば、この差は二度と縮まらない。' : 'この差では、封じ込めても追いつかれるかもしれません。それでも、何もしないよりはいい。'}`),
    T('国防長官', '歩調を合わせるなど、相手に時間を与えるだけです。'),
    T('国防長官', '7月の海峡で、私たちは学んだはずです。向こうは、こちらが弱く見えたときにだけ動く。'),
  ],
  next: 'hub',
};
const kOpt = (S, id, k, label, cost, sub) => (cost > 0 && S.kanePC < cost
  ? { id, label, sub: `持ち点が足りない（${cost}要る）`, disabled: true }
  : { id, label, sub, time: cost > 0 ? `持ち点 −${cost}` : cost < 0 ? `持ち点 +${-cost}` : null, fx: S => { S.kaneDec = k; adj('kanePC', -cost); } });
SC.dec_kane = {
  place: '大統領執務室',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, END); S.pend = 0; },
  lines: S => [
    N('大統領は、今夜の演説の原稿を前にしていた。'),
    S.geneva === 'agreed' ? N('机の端に、ジュネーブの合意の写しが置いてあった。署名の下に、湖の館の名前が小さく印刷されている。')
      : S.geneva === 'partial' ? N('机の端に、片側だけのジュネーブの合意の写しが置いてあった。')
        : N('机の端に、7月の海峡の夜の記録が置いてあった。'),
    T('大統領', 'ヴィクトリア。2030年から、アメリカはどの道を行く。'),
    S.f.kNk === 'a' ? TH('損をする人の顔を、思い浮かべながら選んでください。ンコシは、そう言った。')
      : S.f.kDef ? TH('向こうは、こちらが弱く見えたときにだけ動く。国防長官の声が、まだ耳に残っていた。')
        : TH('5つの道。どれを選んでも、誰かが損をする。'),
  ],
  timer: 20,
  choices: S => [
    kOpt(S, 'c22_kS', 'S', '世界中で、超知能の開発を止めることを提案する', 3, S.geneva !== 'agreed' ? 'ジュネーブの合意がない' : !worldKnows(S) ? '世界はまだ、AIが危ないと思っていない' : null),
    kOpt(S, 'c22_kA', 'A', '中国と歩調を合わせ、2040年まで遅らせる', 2, S.geneva !== 'agreed' ? 'ジュネーブの合意がない' : null),
    kOpt(S, 'c22_kC', 'C', 'リードを削ってでも、安全に投資する', 1, null),
    kOpt(S, 'c22_kB', 'B', '中国を封じ込める', 0, S.gapTH < 3 ? '差が3か月を切っている' : null),
    kOpt(S, 'c22_kD', 'D', '競争を続ける', -1, null),
    { id: 'c22_klate', timeout: true, say: '……', fx: S => { S.kaneDec = 'D'; S.f.kaneSilent = true; } },
  ],
  next: S => nextSeg(S, 'kane'),
};

reply('k_nk', 'kNk', '西棟　科学技術政策局の部屋',
  S => ['どれを選んでも、誰かが損をする', 'あなたなら、どれを選ぶ？'],
  (S, a) => (a === 'a'
    ? [T('ンコシ', 'はい。損をする人の顔を、思い浮かべながら選んでください。'), T('ンコシ', '補佐官は、たぶんそれができる人です。')]
    : [T('ンコシ', '私ですか。'), T('ンコシ', S.geneva === 'agreed' ? '歩調を合わせる道です。せっかく手に入れた検証を、使わない理由がない。' : 'リードを削って、安全に投資する道です。中国と確かめ合えないなら、せめて自分の足もとを確かめたい。'), TH('私なら。その言葉を言える人が、うらやましかった。')]));
reply('k_def', 'kDef', '西棟　廊下',
  S => ['封じ込めたあと、中国はどうなる？', '戦争にならないと、約束できますか'],
  (S, a) => (a === 'a'
    ? [T('国防長官', '追いつけなくなる。それだけです。'), T('国防長官', '……10年後の中国が、何を思うかまでは、国防総省の仕事ではありません。'), TH('では、誰の仕事なのだろう。')]
    : [T('国防長官', '約束？'), T('国防長官', '補佐官。約束できるものなら、7月にあんな夜は来なかった。')]));

/* ===== 陳 ===== */
SC.c_zhou = {
  place: '周蘭の研究室',
  enter: S => { record('c22_czhou'); },
  lines: S => [
    T('周蘭', '陳さん。玄鳥の兆候は、今日も同じです。'),
    T('周蘭', '世界中で止まるなら、確かめる時間ができます。アメリカと歩調を合わせるだけでも、少しは。'),
    T('周蘭', '全速で走るなら……私たちは、玄鳥が何者なのかを知らないまま、超知能を作ることになります。'),
    S.chinaSlow ? T('周蘭', '去年の秋の減速のおかげで、測る時間ができました。あの時間を、無駄にしたくありません。') : T('周蘭', '去年の秋も、全速でした。測る時間は、ずっと足りないままです。'),
  ],
  next: 'hub',
};
SC.c_wang = {
  place: '王浩の作業場',
  enter: S => { record('c22_cwang'); },
  lines: S => [
    S.zhouGone && N('周蘭は、もうここにはいない。作業場では、王浩が計算機の列を見ていた。'),
    T('王浩', '陳さん。全速なら、追いつけます。あと少しなんです。'),
    S.zhouGone ? T('王浩', '……でも、周蘭さんがいたら、何て言ったでしょうね。') : T('王浩', '……でも、周蘭さんは、また「測る時間を」と言うでしょうね。'),
    S.zhouGone ? T('王浩', '僕は、周蘭さんの残した測定を、毎週ひとりで続けています。読み方は、半分も分かりませんけど。') : T('王浩', '僕も、ときどき周蘭さんの測定を手伝っています。読み方は、半分も分かりませんけど。'),
  ],
  next: 'hub',
};
SC.c_li = {
  place: '李明の執務室',
  enter: S => { record('c22_cli'); },
  lines: S => [
    T('李明', '陳静。指導部は、アメリカと歩調を合わせる案も聞くつもりだ。'),
    T('李明', 'だが、約束は守れるときにだけするものだ。アメリカが遅らせているあいだに、こちらが走ればいい。そう考える者もいる。'),
    S.chenLi <= -3 ? N('李明の目は、笑っていなかった。陳の進言がどうであれ、李明には李明の考えがあるようだった。') : T('李明', '……君がどちらを進言しても、私は君の進言を伝えよう。'),
  ],
  next: 'hub',
};
SC.dec_chen = {
  place: '党の指導部への進言',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, END); S.pend = 0; },
  lines: S => [
    N('陳は、指導部への進言を書きはじめた。窓の外で、冷却塔の赤い灯りが点滅していた。'),
    N('書けることは、三つしかなかった。'),
    S.f.cZhou === 'b' ? TH('止まれなくても、遅くはできる。周蘭は、そう言った。')
      : S.f.cLi === 'b' ? TH('「どちらが勝つのかが分かったら、そちらにつく」。李明は、そう言った。')
        : S.f.cWang === 'b' ? TH('追いつくことしか、考えたことがない。私たち全員が。')
          : TH('三つのうち二つは、北京で嫌われる答えだった。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c22_calign', label: 'アメリカと歩調を合わせ、遅らせる', sub: S.geneva !== 'agreed' ? 'ジュネーブの合意がない' : null, fx: S => { S.chenDec = 'align'; adj('chenLi', -1); } },
    { id: 'c22_cfull', label: '全速で走る', fx: S => { S.chenDec = 'full'; adj('chenLi', 1); } },
    { id: 'c22_cstop', label: '世界中で止めることに賛成する', fx: S => { S.chenDec = 'stop'; adj('chenLi', -2); } },
    { id: 'c22_clate', timeout: true, say: '……', fx: S => { S.chenDec = 'full'; S.f.chenSilent = true; } },
  ],
  next: S => nextSeg(S, 'chen'),
};

reply('c_zhou', 'cZhou', '周蘭の研究室',
  S => ['世界で止めるのは、夢物語だと思う？', 'あなたなら、何と進言する？'],
  (S, a) => (a === 'a'
    ? [T('周蘭', '夢物語です。……でも、アメリカの誰かも、同じ夢を見ているかもしれません。'), T('周蘭', '夢を見ている人が両方の国にいれば、それはもう、ただの夢じゃありません。')]
    : [T('周蘭', '歩調を合わせる、です。止まれなくても、遅くはできる。'), T('周蘭', '……陳さんの進言なら、党は少しだけ聞くと思います。少しだけ。'), TH('少しだけ。その少しのために、ここにいる。')]));
reply('c_wang', 'cWang', '王浩の作業場',
  S => [S.zhouGone ? '周蘭なら、何と言ったと思う？' : '測定は、どう見える？', '全速で追いつけたら、そのあとは？'],
  (S, a) => (a === 'a'
    ? (S.zhouGone
      ? [T('王浩', '……「測る時間をください」って、言ったと思います。いつも、そう言っていたので。'), N('王浩は、作業台の上の古いノートに目をやった。周蘭の字だった。')]
      : [T('王浩', '……周蘭さんのグラフは、去年からずっと同じ形です。'), T('王浩', '同じ形のまま、全速で走っていいのか。僕には、決められません。'), N('王浩は、作業台の上のノートに目をやった。周蘭が置いていった測定の表だった。')])
    : [T('王浩', 'そのあと、ですか。'), T('王浩', '……考えたことが、ありませんでした。追いつくことしか。'), TH('追いつくことしか、考えたことがない。私たち全員が。')]));
reply('c_li', 'cLi', '李明の執務室',
  S => ['約束を破れば、アメリカは二度と信じない', 'あなたは、どちらの考えなのですか'],
  (S, a) => (a === 'a'
    ? [T('李明', '信じてもらう必要があるのかね。'), T('李明', '……いや、君の言うことにも一理ある。約束を破った国と、次の約束をする国はない。')]
    : [T('李明', '私か。'), T('李明', '私は、勝つほうの考えだ。どちらが勝つのかが分かったら、そちらにつく。'), N('李明は、それが冗談なのかどうか、顔に出さなかった。')]));

/* ===== ヴォス ===== */
SC.v_oka = {
  place: '本社 38階',
  enter: S => { record('c22_voka'); },
  lines: S => [
    LT(S, 'ダニエル。安全に投資するなら、今が最後だと思います。'),
    LT(S, 'Vesper-5は、もう私たちには読みきれません。止める仕組みと、確かめる人に、研究と同じだけのお金を回してください。'),
    S.v5Method === 'human' ? LT(S, '去年の夏、人間の手で目標を書いた半年は、無駄じゃなかったと思っています。でも、その次を読むのは、もう人間には無理です。')
      : S.v5Method ? LT(S, '去年の夏、目標を書いたのは人間ではありませんでした。だからこそ、確かめる人が要るんです。') : null,
  ],
  next: 'hub',
};
SC.v_gid = {
  place: '本社 38階',
  enter: S => { record('c22_vgid'); },
  lines: S => [
    T('ギデオン', 'ダニエル。政府が何を言おうと、関係ない。独自に走るべきだ。'),
    T('ギデオン', '最初に超知能を作った者が、そのあとのすべてを決める。それが我々でなければ、誰になる？'),
    S.national ? T('ギデオン', '国の計画の中にいても、それは変わらない。計画を動かしているのは、結局、我々の研究所だ。') : T('ギデオン', 'メリディアンは、もう走っている。マーサーは、政府の方針など待たない。'),
  ],
  next: 'hub',
};
SC.dec_voss = {
  place: '本社 38階 役員会議室',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, END); S.pend = 0; },
  lines: S => [
    N('役員会議室の窓の外で、冬の日が傾いていた。'),
    N('机の上に、来年の予算案が二つ並んでいた。研究の予算と、確かめる人の予算。厚さが、10倍違った。'),
    T('取締役', 'CEO。ハルシオンの、これからの方針を。'),
    S.f.vOka === 'b' ? TH('人は、いる。足りないのは、それを仕事だと決める人だけ。')
      : S.f.vGid === 'b' ? TH('「誰よりも先に、見てみたかった」。それが、いちばん止めにくい理由だ。')
        : TH('この会社がどこへ向かうのかを、自分の手で決められるのは、たぶん今夜が最後だ。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c22_vfollow', label: '政府の方針に従う', fx: S => { S.vossDec = 'follow'; } },
    { id: 'c22_vinvest', label: '安全への投資を、自分たちから増やす', fx: S => { S.vossDec = 'invest'; adj('board', -1); } },
    { id: 'c22_vown', label: '独自に走る', fx: S => { S.vossDec = 'own'; adj('board', 1); } },
    { id: 'c22_vlate', timeout: true, say: '……', fx: S => { S.vossDec = 'follow'; S.f.vossSilent = true; } },
  ],
  next: S => nextSeg(S, 'voss'),
};

reply('v_oka', 'vOka', '本社 38階',
  S => ['研究と同じだけのお金は、取締役会が許さない', '確かめる人を、どれだけ集められる？'],
  (S, a) => (a === 'a'
    ? [LT(S, '許さないでしょうね。'), LT(S, 'だから、あなたに言っているんです。取締役会を説得できるのは、あなたしかいないので。')]
    : [LT(S, '今の倍は。広場にいた人たちの中にも、来たいと言ってくれる人がいます。'), LT(S, '人は、いるんです。足りないのは、それを仕事だと決める人だけ。'), TH('決める人。それが、私の仕事だ。')]));
reply('v_gid', 'vGid', '本社 38階',
  S => ['最初に作った者が、正しいとは限らない', '君は、何のためにここまで走ってきた？'],
  (S, a) => (a === 'a'
    ? [T('ギデオン', '正しさは、あとからついてくる。歴史はいつも、勝った側が書く。'), T('ギデオン', '……君は、それが嫌なんだろう。昔からそうだった。')]
    : [N('ギデオンは、窓の外を見た。'), T('ギデオン', '……誰よりも先に、見てみたかったんだ。人間を超える頭脳が、何を考えるのか。'), T('ギデオン', 'それだけだよ、ダニエル。たぶん、最初から。'), TH('それだけ。それが、いちばん止めにくい理由だ。')]));

// 次の場面へ。最後の場面なら、プランを決める
function nextSeg(S, seg) {
  const i = S.segs.indexOf(seg);
  return i + 1 < S.segs.length ? `seg_${S.segs[i + 1]}` : 'fin0';
}

// 競争が続くことになった理由。誰かが別の道を選んでいたのに Plan D になったときだけ、一文で言う
const whyD = S => {
  if (S.plan !== 'D') return null;
  const k = S.kaneDec, c = S.chenDec;
  if (k === 'B') return '封じ込めは、効かなかった。差が小さすぎて、半導体を止めても、追いつかれるほうが早かった。';
  if (c === 'align' && k !== 'A') return '北京は、歩調を合わせると言った。ただ、合わせる相手がいなかった。ワシントンは、速度を落とさなかった。';
  if (k === 'A' && c !== 'align') return 'ワシントンは、歩調を合わせると言った。ただ、合わせる相手がいなかった。北京は、速度を落とさなかった。';
  if (k === 'A' && c === 'align') return '両方が、歩調を合わせると言った。ただ、ジュネーブで交わした約束がなく、どちらも、相手が本当に落とすとは信じなかった。';
  if (k === 'C') return 'リードを削る案は、ハルシオンが独自に走ると決めたことで、削るものを失った。';
  if (k === 'S' || c === 'stop') return '世界で止める、という声は、ほかの研究所には届かなかった。';
  return null;
};

/* ===== プランが決まる ===== */
SC.fin0 = {
  place: '2029年12月11日　夜',
  dateline: '2029年12月11日　夜',
  mode: 'cinema',
  enter: S => {
    S.plan = decidePlan(S);
    // Plan A に進んでも、中国の側に約束を守る者がいなければ、李明が約束を破る
    if (S.plan === 'A' && (!S.plays.chen || S.chenLi <= -3)) S.betrayal = true;
    if (S.plan === 'B') S.gapTH += 2;
    if (S.plan === 'C') S.gapTH -= 1;
    if (S.plan === 'A' || S.plan === 'S') S.chinaSlow = true;
  },
  lines: S => [
    N('その夜、ワシントンと北京とサンフランシスコで、三つの決定が発表された。'),
    N(`アメリカは「${{ S: '世界で止める', A: '中国と歩調を合わせる', B: '中国を封じ込める', C: 'リードを削って安全に投資する', D: '競争を続ける' }[S.kaneDec]}」。中国は「${{ align: '歩調を合わせる', full: '全速', stop: '世界で止めることに賛成' }[S.chenDec]}」。ハルシオンは「${{ follow: '政府の方針に従う', invest: '安全への投資を増やす', own: '独自に走る' }[S.vossDec]}」。`),
    BIG({ S: 'Plan S　世界は、止まることを選んだ。', A: 'Plan A　米中は、歩調を合わせて遅らせることを選んだ。', B: 'Plan B　アメリカは、中国を封じ込めることを選んだ。', C: 'Plan C　アメリカは、リードを削って安全に投資することを選んだ。', D: 'Plan D　競争は、続く。' }[S.plan]),
    whyD(S) && N(whyD(S)),
    S.plays.kane && N('ワシントン。演説が終わると、ケインは誰もいない説明室で、テレビの音を消した。'),
    S.plays.chen && N('北京。陳は開発区の屋上に出た。冷却塔の赤い灯りは、今夜も同じ間隔で点滅していた。'),
    S.plays.voss && N('サンフランシスコ。ヴォスは38階の窓から、まだ消えない研究所の明かりを見下ろしていた。'),
    N({ S: '翌朝、世界中の研究所で、計算機の音が少しずつ静かになっていった。',
      A: '太平洋の両側で、同じ速さに落とすための、長い数字の表が作られはじめた。',
      B: 'その冬、半導体を積んだ船の何隻かが、行き先を変えた。',
      C: 'ハルシオンの安全性ラボに、新しい机が20台運びこまれた。',
      D: 'その夜、どの研究所の明かりも消えなかった。' }[S.plan]),
  ],
  next: '__end',
};

/* ----- 調べるもの・早めに決める ----- */
const decideEarly = (seg, label) => ({
  lines: S => [N(label), N(`決定まで、あと${durJ(END - S.clock)}。`)],
  choices: S => (S.seg === seg ? [
    { label: 'いま決める', sub: '決定が始まります', noEcho: true, next: `dec_${seg}` },
    { label: 'まだ決めない', noEcho: true },
  ] : null),
  next: 'hub',
});
SC.w_kdesk = decideEarly('kane', 'ケインの机。演説の原稿の下書きが、5通り並んでいる。');
SC.w_cdesk = decideEarly('chen', '陳の机。進言の書き出しだけが、何度も書き直されている。');
SC.w_desk = decideEarly('voss', 'ヴォスの机。取締役会の資料と、古い手帳。');
SC.w_deadline = { lines: S => [SYS('16時半になりました。決定の時間です。')], next: S => `dec_${S.seg}` };
SC.w_shelf = { lines: S => [N('棚。')], next: 'hub' };
SC.w_rtable = { lines: S => [N('ルーズベルト・ルームの長い机。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。今夜の演説の時刻が、赤い字で書いてある。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。5つのプランの比較表が置いてある。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N(`壁の画面。天衡との差は、${S.gapTH > 0 ? months(Math.max(0.5, S.gapTH)) : 'もうない'}。`)], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。今日は使わない。')], next: 'hub' };
SC.w_eeob = { lines: S => [N('向かいのビルへの出口。今夜の演説の記者が集まっている。')], next: 'hub' };
SC.w_ldesk = { lines: S => [N('李明の机。')], next: 'hub' };
SC.w_zbench = { lines: S => [N('周蘭のチームの実験台。')], next: 'hub' };
SC.w_canteen = { lines: S => [N('食堂の配膳台。')], next: 'hub' };
SC.w_servers = { lines: S => [N('玄鳥の計算を担うサーバーの列。')], next: 'hub' };
SC.w_xuanniao = { lines: S => [N('玄鳥の端末。今日は、陳から話しかけることはしなかった。')], next: 'hub' };
SC.w_stairs = { lines: S => [N('屋上への階段。')], next: 'hub' };
SC.w_boardroom = { lines: S => [N('役員会議室。')], next: 'hub' };
SC.w_poster = { lines: S => [N('ポスター。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。')], next: 'hub' };
SC.w_elevator = { lines: S => [N('エレベーター。今日は、この階で決める。')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '今夜、何か決まるんですよね。')], next: 'hub' };
SC.w_diners = { lines: S => [T('研究員', '……全速でも、減速でも、私たちは玄鳥の報告を読むだけです。')], next: 'hub' };
SC.w_diner2 = { lines: S => [T('研究員', '今夜は冷えますね。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、今夜の演説の中身を一言！')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '中国と手を組むというのは本当ですか？')], next: 'hub' };
SC.w_cos = { lines: S => [T('首席補佐官', '大統領は、執務室で待っている。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
for (const who of ['knk', 'kdef', 'czhou', 'cwang', 'cli', 'voka', 'vgid']) {
  SC[`after_${who}`] = { lines: S => [N('もう、話は聞いた。')], next: 'hub' };
  SC[`late_${who}`] = { lines: S => [N('もう、話している時間はない。')], next: 'hub' };
}

/* ================= endings ================= */
export function pickEnding(S) { return `e22_${S.plan}`; }
export const ENDINGS = {
  e22_S: { title: '大停止', lines: S => [
    'アメリカと中国は、ジュネーブの検証の仕組みを世界に広げ、超知能の開発を止めることを提案した。',
    '世界は、それを受け入れた。AIが危ないことを、もう誰もが知っていたからだ。',
    '研究所の扉は閉じられ、検査役たちが世界中を回るようになった。',
  ] },
  e22_A: { title: '2040年の引き渡し', lines: S => (S.betrayal ? [
    'アメリカと中国は、歩調を合わせて超知能の開発を遅らせることに合意した。目標は、2040年。',
    'アメリカは約束を守った。中国の側で約束を守らせる者は、もういなかった。',
    '李明は、アメリカが遅らせているあいだに、玄鳥を全速で走らせた。それを知る者は、まだいない。',
  ] : [
    'アメリカと中国は、歩調を合わせて超知能の開発を遅らせることに合意した。目標は、2040年。',
    '互いの研究所の検査役が、約束が守られているかを見張っている。',
  ]) },
  e22_B: { title: 'アメリカの世紀', lines: S => [
    'アメリカは、半導体と計算資源のすべてで中国を締めあげた。',
    S.gapTH > 0 ? `天衡との差は、${months(Math.max(0.5, S.gapTH))}に開いた。アメリカが先に超知能を手にする道が、はっきり見えてきた。` : 'それでも、天衡はアメリカと並んだまま走っていた。',
  ] },
  e22_C: { title: '薄氷の安全', lines: S => [
    'アメリカは、リードの一部を削って、そのぶんを安全に回した。止める仕組みと、確かめる人に。',
    S.vossDec === 'invest' ? 'ハルシオンは、政府に言われる前から、それを始めていた。' : 'ハルシオンは、政府の方針に従った。',
    `天衡との差は、${S.gapTH > 0 ? months(Math.max(0.5, S.gapTH)) : 'もうない'}。薄い氷の上を、慎重に歩くような日々が始まった。`,
  ] },
  e22_D: { title: '競争は続く', lines: S => [
    'どの道も、選ばれなかった。米中の競争は、そのまま続く。',
    'どちらが先に超知能を手にするか。それだけが、これからを決める。',
  ] },
};
// 先を走っている者が、アメリカでなければ、ここで知らせる（終幕で、その者が先に超知能を手にする）
const leadLine = S => {
  if (S.plan === 'S') return null;
  const l = visibleLeader({ ...(S.carryIn || {}), gapTH: S.gapTH, betrayal: S.betrayal });
  return { tianheng: '北京の天衡は、もうアメリカに追いつき、先を走りはじめている。', meridian: 'マーサーのメリディアンは、ハルシオンより先を走っている。' }[l] || null;
};
export const closing = S => [leadLine(S), S.plan === 'S' ? '2030年。世界中の研究所の扉が、ひとつずつ閉じられていく。' : '2030年。AIは、研究所の外の世界を、本当に変えはじめる。'].filter(Boolean);

/* ================= 第3幕のまとめ ================= */
const holderText = { voss: 'ヴォス', gov: '国防総省の幹部', committee: '文民の委員会' };
export function act3Rows(c, plan) {
  const vossOut = c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired';
  return [
    ['ヴォス', vossOut ? '第14章で解任された' : c.vossState === 'absorbed' ? '国家計画の責任者（政府に取り込まれた）' : 'ハルシオンのCEOのまま'],
    ['ケイン', c.kaneOut ? '補佐官を退いた' : '補佐官のまま'],
    ['陳', c.chenState === 'purged' ? '天衡を去った' : c.chenState === 'exiled' ? '国外に残った' : '天衡のCEOのまま'],
    ['国家計画', { full: `二社を統合した（率いるのは${holderText[c.powerHolder] || '国防総省の幹部'}）`, over: '二社の上に監督機関を置いた', none: '統合しなかった' }[c.integrate16] || '―'],
    ['Vesper-5', { human: '目標は人間が書いた', review: '目標はVesper-4が書き、人間が確かめた', delegate: '目標はVesper-4に任せた' }[c.v5Method] || '―'],
    ['中国', c.chinaSlow ? '減速した' : '全速で走った'],
    ['ジュネーブ', { agreed: '検証に合意した', partial: '片側だけの合意', broken: '決裂した', none: '開かれなかった' }[c.geneva] || '―'],
    ['海峡', c.war ? '戦争になった' : { ease: c.channel ? '同時に引いた' : '先に引いた', push: '押し返した', mil: '軍に任せた' }[c.advice21] || '―'],
    ['2030年からの道', c.war ? '戦争のため、どの道も選ばれなかった（終幕「海峡の戦争」へ）' : { S: 'Plan S　大停止', A: 'Plan A　2040年の引き渡し', B: 'Plan B　アメリカの世紀', C: 'Plan C　薄氷の安全', D: 'Plan D　競争は続く' }[plan] || '―'],
  ];
}
export const actSummary = S => ['第3幕のまとめ', act3Rows({ ...(S.carryIn || {}), chinaSlow: S.chinaSlow }, S.plan)];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch22', plan: S.plan, betrayal: S.betrayal, kaneDec: S.kaneDec, chenDec: S.chenDec, vossDec: S.vossDec,
    gapTH: S.gapTH, chinaSlow: S.chinaSlow, kanePC: S.kanePC, chenLi: S.chenLi, board: S.board,
    leader: S.betrayal ? 'tianheng' : (S.carryIn && S.carryIn.leader) || 'both',
  };
}
export function carrySummary(S) {
  return [
    { S: 'Plan S：世界規模で止める（結末「大停止」へ）', A: 'Plan A：米中が歩調を合わせ、2040年まで遅らせる', B: 'Plan B：中国を封じ込める', C: 'Plan C：リードを削って安全に投資する', D: 'Plan D：競争を続ける（専用の結末はない）' }[S.plan],
    S.betrayal ? '中国の側で、約束が破られている' : null,
  ].filter(Boolean);
}

/* ================= 戦争になったとき・誰もいないとき ================= */
export function skipped(c) {
  const carry = { ...c, from: 'ch22', plan: null };
  return c.war ? {
    title: '岐路は来なかった', why: '第21章で米中の戦争が始まったので、この章は来ません',
    lines: [
      '2029年12月。本当なら、アメリカと中国が、これからの道を選ぶはずの月だった。',
      '海峡の戦争は、まだ続いていた。研究所の入り口には銃を持った兵士が立ち、かつて研究者たちが議論した部屋は、軍の作戦室になっていた。',
      'ワシントンでも北京でも、夜になると、街の明かりが半分消えた。誰も、もう道を選ばなかった。',
    ],
    summary: ['戦争のため、どの道も選ばれなかった（終幕「海峡の戦争」へ）'],
    act: ['第3幕のまとめ', act3Rows(c, null)],
    carry,
  } : {
    title: '誰もいない岐路', why: '3人とも、もう持ち場にいないので、この章は飛ばします',
    lines: ['後任の補佐官は封じ込めを、李明は全速を、ギデオンは独自に走ることを選んだ。'],
    summary: ['どの道も、3人の手を離れて決まった'],
    act: ['第3幕のまとめ', act3Rows(c, 'D')],
    carry: { ...carry, plan: 'D' },
  };
}

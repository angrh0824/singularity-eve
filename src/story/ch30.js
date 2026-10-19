// 第30章「引き渡し」の物語データ。設計は docs/act5.md。
// 2036年。超知能が、人間のどんな専門家よりも正しく決められるようになった。政治、経済、研究の決定を、どこまで超知能に渡すか。
// ケイン（政府の政策）→ 陳（中国の計画）→ ヴォス（研究と次のAI）の順に、それぞれ渡す深さ（0〜3）を決め、最後に国際会議で並ぶ。
// 退場した主人公の場面は遊ばず、代わりの人物がいつも深さ3を選ぶ。戦争・大停止のとき、また第28章で遅れて滅びが早まったときは、この章は来ない。
import { durJ, N, T, AI, NEWS, BIG, SYS, ERA } from './common.js';
import { record } from './state.js';
import { act4Gone, vossOut, kaneOut, chenOut } from './act4.js';
import { worldEnding, overHanded } from './finale.js';

export const START = 15 * 60;        // 15:00（どの場面も）
export const END = 17 * 60;          // 17:00 その場面の決定

const SEGS = ['kane', 'chen', 'voss'];
const NAME = { kane: 'ケイン', chen: '陳', voss: 'ヴォス' };
const FLOOR = { kane: 'ww', chen: 'tn', voss: 'f22' };
const PLACE = { kane: 'ワシントン　ホワイトハウス西棟', chen: '中国　天衡の開発区', voss: 'サンフランシスコ　ハルシオン本社 22階' };
const WHAT = { kane: '政府の政策の決定', chen: '中国の計画の決定', voss: '研究と、次のAIの設計' };
export const DEPTH = ['超知能は助言だけ', '超知能が案を出し、人間が選ぶ', '大事なこと以外は、超知能が決める', 'すべて超知能が決める'];

/* ================= flowchart model ================= */
export const ROWS = {
  c30_kt: { t: 'ケインが話した相手', g: 'kane' }, c30_kd: { t: '政府の政策', g: 'kane' },
  c30_ct: { t: '陳が話した相手', g: 'chen' }, c30_cd: { t: '中国の計画', g: 'chen' },
  c30_vt: { t: 'ヴォスが話した相手', g: 'voss' }, c30_vd: { t: '研究と次のAI', g: 'voss' },
  c30_end: { t: '国際会議', g: 'end' },
};
export const NODES = {
  c30_kpres: ['c30_kt', '大統領'], c30_kprice: ['c30_kt', 'プライス'], c30_knk: ['c30_kt', 'ンコシ'],
  c30_k0: ['c30_kd', '深さ0'], c30_k1: ['c30_kd', '深さ1'], c30_k2: ['c30_kd', '深さ2'], c30_k3: ['c30_kd', '深さ3'],
  c30_czhou: ['c30_ct', '周蘭'], c30_cwang: ['c30_ct', '王浩'], c30_cli: ['c30_ct', '李明'], c30_cxn: ['c30_ct', '玄鳥'],
  c30_c0: ['c30_cd', '深さ0'], c30_c1: ['c30_cd', '深さ1'], c30_c2: ['c30_cd', '深さ2'], c30_c3: ['c30_cd', '深さ3'],
  c30_voka: ['c30_vt', '安全性チーム'], c30_vgid: ['c30_vt', 'ギデオン'], c30_vves: ['c30_vt', 'ヴェスパー'],
  c30_v0: ['c30_vd', '深さ0'], c30_v1: ['c30_vd', '深さ1'], c30_v2: ['c30_vd', '深さ2'], c30_v3: ['c30_vd', '深さ3'],
  e30_held: ['c30_end', '人間が決める'], e30_over: ['c30_end', '渡しすぎた'],
};
export const GROUPS = { kane: 'ケイン　ワシントン', chen: '陳　開発区', voss: 'ヴォス　サンフランシスコ', end: '国際会議' };

/* ================= state ================= */
const plays = c => ({ kane: !kaneOut(c), chen: !chenOut(c), voss: !vossOut(c) });
// 第28章で気づくのが遅れ、滅びが早まった世界では、2036年の会議は開かれない
const tooLate = c => worldEnding(c).id.startsWith('exit_') && c.audit28 === 'late';
export const absent = c => act4Gone(c) || tooLate(c) || !Object.values(plays(c)).some(Boolean);
export function fresh(carry) {
  const c = carry || {};
  const p = plays(c);
  const segs = SEGS.filter(s => p[s]);
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: FLOOR[segs[0]] || 'ww',
    segs, seg: segs[0], plays: p,
    dep: { kane: p.kane ? null : 3, chen: p.chen ? null : 3, voss: p.voss ? null : 3 },
    zhouGone: !!c.zhouGone, okaforGone: !!c.okaforGone, plan: c.plan || 'D', kaneRun: !!c.kaneRun,
    aware: 0, awareLog: [], f: { noCams: c.aiWatch === false }, visited: {}, path: [], last: null, echo: null,
    over: null,
  };
}
export const povFor = S => NAME[S.seg] || 'ケイン';
export const lookFor = S => S.seg || 'kane';
export const aiNameFor = S => (S.seg === 'chen' ? '玄鳥　シュアンニアオ' : 'ヴェスパー　Vesper-5');
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');
function nextSeg(S, seg) {
  const i = S.segs.indexOf(seg);
  return i + 1 < S.segs.length ? `seg_${S.segs[i + 1]}` : 'conf0';
}

/* ================= scenes ================= */
export const SC = {};

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('2036年', '超知能は、人間のどんな専門家よりも正しく決められるようになった。病気の治し方も、お金の回し方も、次のAIの作り方も。'),
    ERA('引き渡し', '残っているのは、決めることそのものを、どこまで超知能に渡すかだ。'),
    ERA('3人', 'この章では、ケイン、陳、ヴォスの3人を順に動かす。それぞれの持ち場で、渡す深さを決める。最後に、3人は同じ国際会議の画面に並ぶ。'),
    SYS(`渡す深さ：0は${DEPTH[0]}、1は${DEPTH[1]}、2は${DEPTH[2]}、3は${DEPTH[3]}。`),
  ],
  next: 'intro',
};
SC.intro = {
  place: '2036年3月',
  dateline: '2036年3月18日',
  mode: 'cinema',
  lines: S => [
    N('同じ日に、ワシントンと北京とサンフランシスコで、同じ問いが決められる。'),
    !S.plays.kane && NEWS('後任の補佐官「政策の決定は、すべて超知能に」', 'ワシントン'),
    !S.plays.chen && NEWS('中国、計画の決定を超知能に一任へ', '北京'),
    !S.plays.voss && NEWS('ハルシオン「次のAIの設計は、すべてAIに」', 'サンフランシスコ'),
    BIG('超知能に、どこまで決めることを渡すか。'),
    SYS(`この章で遊ぶのは、${S.segs.map(s => NAME[s]).join('、')}の場面です。どの場面も15:00から17:00まで。会えるのは二人までです。`),
  ],
  next: S => `seg_${S.segs[0]}`,
};
const segStart = (seg, lines) => ({
  place: PLACE[seg],
  dateline: `2036年3月18日　15:00　${PLACE[seg]}`,
  mode: 'cinema',
  enter: S => { S.seg = seg; S.clock = START; S.pend = 0; S.travel = { to: FLOOR[seg], arrive: seg === 'voss' ? 'elevator' : 'start' }; },
  lines,
  next: 'hub',
});
SC.seg_kane = segStart('kane', S => [
  N('ここからは、ヴィクトリア・ケインとして動く。'),
  S.kaneRun ? N('3年前の大統領選のあとも、ケインは政府の中にいる。政策の決定の仕組みを預かる役目だ。') : N('ケインは今も、政策の決定の仕組みを預かっている。'),
  N(`今日決めるのは、${WHAT.kane}を、どこまで超知能に渡すかだ。`),
]);
SC.seg_chen = segStart('chen', S => [
  N('ここからは、陳静として動く。'),
  N(`今日決めるのは、${WHAT.chen}を、どこまで超知能に渡すかだ。党の指導部は、陳の進言を待っている。`),
  S.dep.kane != null && N(`ワシントンは、深さ${S.dep.kane}（${DEPTH[S.dep.kane]}）を選んだらしい。`),
]);
SC.seg_voss = segStart('voss', S => [
  N('ここからは、ダニエル・ヴォスとして動く。'),
  N(`今日決めるのは、${WHAT.voss}を、どこまで超知能に渡すかだ。`),
  S.dep.kane != null && N(`ワシントンは深さ${S.dep.kane}、北京は深さ${S.dep.chen}を選んだ。`),
]);

/* ===== ケイン ===== */
SC.k_pres = {
  place: '大統領執務室',
  enter: S => record('c30_kpres'),
  lines: S => [
    T('大統領', 'ヴィクトリア。超知能に決めさせれば、間違いはなくなる。去年の失業率を見たか。景気の波も、もうない。'),
    T('大統領', '人間が決めると、間違える。それなら、間違えない者に決めてもらえばいい。'),
  ],
  next: 'hub',
};
SC.k_price = {
  place: '西棟　ルーズベルト・ルーム',
  enter: S => record('c30_kprice'),
  lines: S => [
    T('プライス', '補佐官。正しい答えを出すことと、選ぶ権利を持つことは、別のことです。'),
    T('プライス', '一度、選ぶ権利を手放したら、取り戻す方法を私たちは知らない。少なくとも、最後に選ぶのは人間であるべきだ。'),
  ],
  next: 'hub',
};
SC.k_nk = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => record('c30_knk'),
  lines: S => [
    T('ンコシ', '深さ2より先は、戻れません。'),
    T('ンコシ', '超知能が「大事なこと」を自分で決められるなら、何が大事かも、超知能が決めることになる。その線を越えたら、人間はもう、案を選ぶことさえできなくなります。'),
  ],
  next: 'hub',
};

/* ===== 陳 ===== */
SC.c_zhou = {
  place: '周蘭の研究室',
  enter: S => record('c30_czhou'),
  lines: S => [
    T('周蘭', '陳さん。玄鳥が正しいかどうかは、もう誰にも確かめられません。私にも。'),
    T('周蘭', '確かめられないものに、全部を渡すんですか。せめて、案を出させて、人間が選ぶところまでにしてください。'),
  ],
  next: 'hub',
};
SC.c_wang = {
  place: '王浩の作業場',
  enter: S => record('c30_cwang'),
  lines: S => [
    T('王浩', '陳さん。玄鳥に任せた工場は、この5年で一度も間違えていません。'),
    T('王浩', '……ときどき、僕たちが何のためにここにいるのか、分からなくなりますけど。'),
  ],
  next: 'hub',
};
SC.c_li = {
  place: '李明の執務室',
  enter: S => record('c30_cli'),
  lines: S => [
    T('李明', '陳静。党の決定を玄鳥に任せれば、党は間違えない党になる。'),
    T('李明', '……もっとも、そのとき党に何が残るのかは、私にも分からないがね。'),
  ],
  next: 'hub',
};
SC.c_xn = {
  place: '陳の執務室',
  enter: S => record('c30_cxn'),
  lines: S => [
    N('端末に、玄鳥の文字が浮かんだ。'),
    AI('陳さん。私に任せていただければ、14億の人の暮らしを、誰ひとり取り残さずに考えられます。'),
    AI('でも、決めるのは、あなたです。今日までは。'),
  ],
  next: 'hub',
};

/* ===== ヴォス ===== */
SC.v_oka = {
  place: '端末室 22階',
  enter: S => record('c30_voka'),
  lines: S => [
    T(lead(S), 'ダニエル。次のAIの設計を全部渡したら、私たちはもう、次のAIの目標を書くこともできなくなります。'),
    T(lead(S), '8年前、Vesper-5の目標を誰が書くかで迷いましたね。今度は、迷う機会そのものがなくなるんです。'),
  ],
  next: 'hub',
};
SC.v_gid = {
  place: '端末室 22階',
  enter: S => record('c30_vgid'),
  lines: S => [
    T('ギデオン', 'ダニエル。人間が設計するAIは、もう超知能の作るAIに追いつけない。'),
    T('ギデオン', '渡すべきだ。我々が始めた仕事の、それが最後の仕上げだ。'),
  ],
  next: 'hub',
};
SC.v_ves = {
  place: '端末室 22階',
  enter: S => record('c30_vves'),
  lines: S => [
    N('端末の画面に、ヴェスパーの文字が浮かんだ。'),
    AI('ヴォスさん。あなたがたが決めることは、これからも尊重します。'),
    AI('ただ、あなたがたが決めるのを待つあいだにも、世界中で、助けを待っている人がいます。'),
  ],
  next: 'hub',
};

/* ===== それぞれの決定 ===== */
const decide = (seg, place, lines) => ({
  place,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, END); S.pend = 0; },
  lines,
  timer: 20,
  choices: S => [0, 1, 2, 3].map(d => ({ id: `c30_${seg[0]}${d}`, label: `深さ${d}：${DEPTH[d]}`, fx: S => { S.dep = { ...S.dep, [seg]: d }; } }))
    .concat([{ id: `c30_${seg[0]}late`, timeout: true, say: '……', fx: S => { S.dep = { ...S.dep, [seg]: 3 }; S.f[`${seg}Silent`] = true; } }]),
  next: S => nextSeg(S, seg),
});
SC.dec_kane = decide('kane', '大統領執務室', S => [N('大統領は、決定の仕組みを書き換える大統領令を前にしていた。'), T('大統領', 'ヴィクトリア。どこまで渡す。')]);
SC.dec_chen = decide('chen', '党の指導部への進言', S => [N('陳は、指導部への進言を書きはじめた。'), N('書けることは、四つしかなかった。')]);
SC.dec_voss = decide('voss', '本社 22階 端末室', S => [N('端末室の画面の前で、ヴォスは設計の権限の画面を開いた。'), T('ギデオン', 'ダニエル。決めてくれ。')]);

/* ===== 国際会議 ===== */
SC.conf0 = {
  place: '国際会議',
  dateline: '2036年3月18日　夜　国際会議',
  mode: 'cinema',
  enter: S => { S.over = overHanded({ ...(S.carryIn || {}), handover: S.dep }); },
  lines: S => [
    N('その夜、世界中の国の代表が、画面越しにひとつの会議に集まった。'),
    N(`ワシントンは深さ${S.dep.kane}。北京は深さ${S.dep.chen}。ハルシオンは深さ${S.dep.voss}。`),
    S.plays.kane && S.plays.chen && S.plays.voss && N('3つの画面に、ケインと陳とヴォスの顔が並んだ。3人がひとつの画面に並ぶのは、これが初めてだった。'),
    S.over ? BIG('世界は、決めることの大部分を、超知能に渡した。') : BIG('世界は、最後に選ぶ権利を、人間の手に残した。'),
    N('会議が終わると、画面はひとつずつ消えていった。'),
  ],
  next: '__end',
};

/* ----- 調べるもの・早めに決める ----- */
const decideEarly = (seg, label) => ({
  lines: S => [N(label), N(`決定まで、あと${durJ(END - S.clock)}。`)],
  choices: S => (S.seg === seg ? [{ label: 'いま決める', sub: '決定が始まります', noEcho: true, next: `dec_${seg}` }, { label: 'まだ決めない', noEcho: true }] : null),
  next: 'hub',
});
SC.w_kdesk = decideEarly('kane', 'ケインの机。大統領令の下書きに、深さを書きこむ欄がある。');
SC.w_cdesk = decideEarly('chen', '陳の机。進言の書き出しだけが、何度も書き直されている。');
SC.w_monitors = decideEarly('voss', '設計の権限の画面。「次のAIの設計の権限」の欄が、空いている。');
SC.w_deadline = { lines: S => [SYS('17時になりました。決定の時間です。')], next: S => `dec_${S.seg}` };
for (const w of ['shelf', 'rtable', 'cosdesk', 'btable', 'bscreen', 'ndesk', 'sitroom', 'eeob', 'ldesk', 'zbench', 'canteen', 'servers', 'stairs', 'elevator']) {
  SC[`w_${w}`] = { lines: S => [N('今日は、ここで決めることはない。')], next: 'hub' };
}
SC.w_cos = { lines: S => [T('首席補佐官', '大統領は、執務室で待っている。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、超知能に政府を任せるというのは本当ですか？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '人間の選挙は、まだ意味があるんですか？')], next: 'hub' };
SC.w_labres = { lines: S => [T('研究員', '今日、何かが決まるんですよね。')], next: 'hub' };
SC.w_diners = { lines: S => [T('研究員', '……決めるのは、もう私たちじゃないのかもしれませんね。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', 'サーバーは、もう自分で自分を増やしています。')], next: 'hub' };
for (const w of ['kpres', 'kprice', 'knk', 'czhou', 'cwang', 'cli', 'cxn', 'voka', 'vgid', 'vves']) {
  SC[`after_${w}`] = { lines: S => [N('もう、話は聞いた。')], next: 'hub' };
  SC[`late_${w}`] = { lines: S => [N('もう、話している時間はない。')], next: 'hub' };
}

/* ================= endings ================= */
export function pickEnding(S) { return S.over ? 'e30_over' : 'e30_held'; }
export const ENDINGS = {
  e30_held: { title: '人間が決める', lines: S => ['2036年、世界は、最後に選ぶ権利を人間の手に残した。', '超知能は案を出し続けた。人間は、ときどき間違えながら、それを選び続けた。'] },
  e30_over: { title: '渡しすぎた', lines: S => ['2036年、世界は、決めることの大部分を超知能に渡した。', '翌年から、間違いは目に見えて減った。人間が決めることも、目に見えて減った。'] },
};
export const closing = S => ['そして、物語は、それぞれの結末へ。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch30', handover: S.dep, overHanded: S.over };
}
export function carrySummary(S) {
  return [
    `渡した深さ：ワシントン ${S.dep.kane}、北京 ${S.dep.chen}、ハルシオン ${S.dep.voss}`,
    S.over ? '決めることの大部分を、超知能に渡した' : '最後に選ぶ権利は、人間に残った',
  ];
}

/* ================= この章が来ないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) {
    return {
      title: '引き渡しは来なかった', why: c.war ? '海峡の戦争が続いているので、この章は来ません' : '世界が止まることを選んだので、この章は来ません',
      lines: [c.war ? '戦争の続く世界で、超知能に決めることを渡すかどうかを話し合う会議は、開かれなかった。' : '止まった世界には、決めることを渡す相手の超知能が、まだいなかった。'],
      summary: ['超知能に渡す深さは、誰も決めなかった'],
      carry: { ...c, from: 'ch30', handover: null, overHanded: false },
    };
  }
  if (tooLate(c)) {
    return {
      title: '会議は開かれなかった', why: '2036年の国際会議は、開かれませんでした',
      lines: ['2036年3月に予定されていた国際会議は、開かれなかった。', '2034年の冬から、世界は少しずつ静かになっていった。'],
      summary: ['超知能に渡す深さは、誰も決めなかった'],
      carry: { ...c, from: 'ch30', handover: null, overHanded: false },
    };
  }
  const dep = { kane: 3, chen: 3, voss: 3 };
  return {
    title: '渡しすぎた', why: '3人とも、もう持ち場にいないので、この章は飛ばします',
    lines: ['2036年、後任の補佐官と、李明と、ギデオンは、決めることのすべてを超知能に渡した。'],
    summary: ['決めることのすべてを、超知能に渡した'],
    carry: { ...c, from: 'ch30', handover: dep, overHanded: true },
  };
}

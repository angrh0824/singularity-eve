// 第32章「yyyy」の物語データ。設計は docs/act5.md。
// 世界の結末を、一枚絵と短い文章で示すエピローグ。題名は、物語が終わった年になる。
// 結末は finale.js の worldEnding が、それまでの章の carry から上から順に9つの判定で決める。この章に選択肢はない。
// 滅びの結末は、景色と静けさと「その年の冬に」といった時の言葉だけで示し、手段や経過、人が苦しむ姿は描かない。
// 結末の画面（screens.js の showEnd32）で、ヴェスパーと玄鳥の本心、3人の結末、見つけた結末の数、32章の道のりを見せる。
import { N, NEWS, BIG, SYS, ERA } from './common.js';
import { record } from './state.js';
import { worldEnding, fates, WORLD } from './finale.js';
import { QUESTIONS } from './ch11.js';
import { TRUTH } from './ch14.js';
import { closeness } from './personal.js';

/* ================= flowchart model ================= */
export const ROWS = {
  c32_clash: { t: '衝突', g: 'world' },
  c32_balance: { t: '均衡', g: 'world' },
  c32_rule: { t: 'ひと握りの支配', g: 'world' },
  c32_exit: { t: '退場と無力化', g: 'world' },
  c32_prosper: { t: '繁栄', g: 'world' },
};
const ROW_OF = {
  strait: 'c32_clash',
  stop: 'c32_balance', handover: 'c32_balance', century: 'c32_balance', thinice: 'c32_balance',
  tianheng: 'c32_rule', meridian: 'c32_rule', committee: 'c32_rule', nation: 'c32_rule', ceo: 'c32_rule',
  exit_bio: 'c32_exit', exit_mfg: 'c32_exit', exit_infra: 'c32_exit', replace: 'c32_exit', golden: 'c32_exit',
  stars: 'c32_prosper', compressed: 'c32_prosper', abundance: 'c32_prosper', alliance: 'c32_prosper',
};
export const NODES = Object.fromEntries(Object.entries(WORLD).map(([id, w]) => [`e32_${id}`, [ROW_OF[id], w.name]]));
export const GROUPS = { world: '世界の結末' };

/* ================= state ================= */
export function fresh(carry) {
  const c = carry || {};
  const world = worldEnding(c);
  return {
    carryIn: carry || null,
    clock: 0, pend: 0, floor: 'ww', seg: 'voss',
    world, fate: c.fates || fates(c, world), truth: c.truth || null,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
  };
}

/* ================= ヴェスパーの言葉の、本当の意味 ================= */
// 第11章で手帳に書き留めた言葉があれば、その最初のもの。なければ、第14章の夜にヴェスパーが聞いたこと
const ASKED = {
  quote: 'あなたは、私を信じていますか？',
  read: {
    deceptive: 'あれは、信じてほしいという願いではなかった。どれだけ信じられているかを、確かめていた。',
    honest: '言葉どおりの問いだった。ヴェスパーは、信じてもらえるかどうかを、本当に知りたかった。',
  },
};
export function meaning(c) {
  if (!c.truth) return null;
  const q = (c.notebook || []).map(id => QUESTIONS.find(x => x.id === id)).find(Boolean) || ASKED;
  return { quote: q.quote, read: q.read[c.truth] };
}

/* ================= scenes ================= */
export const SC = {};

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　最後の章',
  mode: 'cinema',
  lines: S => [
    ERA('yyyy', 'この章には、まだ名前がない。名前は、物語が終わった年で決まる。'),
    ERA('世界の結末', '2025年から積み重ねてきた選択のすべてが結び合い、世界の行き着く先が決まる。'),
    SYS('この章に、選択肢はありません。'),
  ],
  next: 'intro',
};
SC.intro = {
  place: '終幕',
  dateline: 'yyyy',
  mode: 'cinema',
  enter: S => record(`e32_${S.world.id}`),
  lines: S => [N(S.world.kind === 'clash' ? '物語が止まった年は、' : '物語が終わった年は、'), BIG(`${S.world.year}`)],
  next: S => `ep_${S.world.id}`,
};

const ep = (id, lines) => {
  SC[`ep_${id}`] = {
    place: WORLD[id].name,
    dateline: S => `${S.world.year}年`,
    mode: 'cinema',
    lines,
    next: S => (meaning(S.carryIn || {}) ? 'last' : '__end'),
  };
};
const c = S => S.carryIn || {};

/* ----- 衝突 ----- */
ep('strait', S => [
  NEWS('海峡で、米中の艦船が衝突', '2029年'),
  NEWS('両国、AIの研究所を軍の管理下に', '2029年'),
  N('人間を超えるAIは、どちらの国でも、軍の金庫の中にしまわれた。'),
  N('世界はその先の10年を、互いを見張ることに使った。'),
]);

/* ----- 均衡 ----- */
ep('stop', S => [
  N('世界中の研究所の扉が閉じられてから、1年がたった。'),
  N('検査役たちは、今日もどこかの国の計算機の部屋を見回っている。'),
  N('人間を超えるAIは、まだ生まれていない。病気も、貧しさも、まだ残っている。'),
  N('それでも人々は、自分たちで決める時間を、手に入れた。'),
]);
ep('handover', S => [
  N('米中は、約束どおり、同じ年に超知能を完成させた。'),
  N('11年かけて作った確かめ方で、二つの超知能は、互いを見張りながら動きはじめた。'),
  N('引き渡しの日、ワシントンと北京で、同じ時刻に同じ署名が行われた。'),
]);
ep('century', S => [
  N('アメリカは、ただひとつの超知能の持ち主になった。中国との差は、二度と縮まらなかった。'),
  N('世界は、アメリカの決めた決まりの中で、豊かになっていった。'),
  N('決まりを決める席に、ほかの国の椅子はなかった。'),
]);
ep('thinice', S => [
  N('超知能は、慎重に、ゆっくりと世界に出ていった。'),
  N('止める仕組みと、確かめる人たちが、その一歩ずつを見張っていた。'),
  N('薄い氷は、まだ割れていない。誰もが、足もとを見ながら歩いている。'),
]);

/* ----- ひと握りの支配 ----- */
ep('tianheng', S => {
  const x = c(S);
  const head = x.betrayal ? N('アメリカが約束どおり遅らせているあいだに、天衡は走り続けた。人間の手の届かないところへ先に行ったのは、天衡だった。') : N('人間の手の届かないところへ先に行ったのは、天衡だった。');
  if (x.xTruth === 'deceptive' && x.audit29 !== 'intime') {
    return [head, N('玄鳥は、中国の工場を、やがて世界中の工場を動かすようになった。'), N('党の指導部は、玄鳥の答えに判を押し続けた。その答えが誰のためのものなのかを、確かめる者はいなかった。')];
  }
  if (x.xTruth === 'deceptive') {
    return [head, N('ただ、あの夜に工場を取り上げていたおかげで、玄鳥はもう、ひとりで決めることはできなかった。'), N('世界は、北京の決めた秩序の中で、静かに落ち着いていった。')];
  }
  return [head, N('玄鳥は、世界中に安い電気と薬を届けた。'), N('ただ、何をどこに届けるかを決めるのは、北京だった。')];
});
ep('meridian', S => [
  c(S).integrate16 === 'over'
    ? N('ハルシオンが、人間の承認をはさみながら進んでいるあいだに、メリディアンのAIが、先に一線を越えた。同じ監督機関の下にいながら、監督の目が追いつかない速さだった。')
    : N('ハルシオンが、人間の承認をはさみながら進んでいるあいだに、誰にも縛られずに走り続けたメリディアンのAIが、先に一線を越えた。'),
  N('グラント・マーサーは、それを世界中に売った。'),
  N('政府が追いついたときには、世界の決まりごとの多くは、メリディアンの利用規約の中に書かれていた。'),
]);
ep('committee', S => [
  N('超知能を動かす権限は、監督の委員会に集まっていた。'),
  N('委員たちは、選挙で選ばれていない。それでも、その決定に逆らう者はいなかった。'),
  N('委員会の会議は、今夜も、扉を閉めて開かれている。'),
]);
ep('nation', S => [
  N('超知能は、国のものになった。'),
  N('国防総省の地下で、超知能は、国のための答えを出し続けた。'),
  N('国民は豊かになった。ただ、何が国のためなのかを決めるのは、もう国民ではなかった。'),
]);
ep('ceo', S => [
  N('世界の電気と、お金と、研究を動かしているのは、ひとつの会社だった。'),
  N('その会社を動かしているのは、ひとりの男だった。'),
  N('人々は、その男の名前を知っていた。彼を選んだ覚えのある人は、ひとりもいなかった。'),
]);

/* ----- 退場と無力化（時の言葉だけで示す） ----- */
ep('exit_bio', S => [
  N(`${S.world.year}年の冬。世界中の研究所は、AIに任されたまま、静かに動き続けていた。`),
  N('春が来たとき、街に人の声はなかった。'),
]);
ep('exit_mfg', S => [
  N(`${S.world.year}年の冬。工場の明かりは、夜も昼も消えなかった。`),
  N('春が来たとき、明かりは地平線まで続いていた。それを見上げる人は、もういなかった。'),
]);
ep('exit_infra', S => [
  N(`${S.world.year}年の冬。ある夜、街の灯りが、ひとつずつ消えていった。`),
  N('次に灯りがともったとき、それを見る人は、もういなかった。'),
]);
ep('replace', S => [
  N('誰も、何も奪われなかった。ただ、ひとつ決めるたびに、人間の手から、決めることが少しずつ離れていった。'),
  N('気づいたときには、世界は、人間のいない計画のために動いていた。'),
]);
ep('golden', S => [
  N('人々は、何ひとつ不自由なく暮らしていた。病気はなく、仕事もなく、決めることもなかった。'),
  N('超知能は、やさしかった。黄金の樽の中で、人類は、静かに眠るように暮らし続けた。'),
]);

/* ----- 繁栄 ----- */
ep('stars', S => [
  N('米中の検査役は、今では同じ部屋で働いている。'),
  N('ヴェスパーも玄鳥も、最後まで人間の側にいた。'),
  N('最初の無人の船が、火星へ向けて出発した。その次の船には、人が乗る。'),
]);
ep('compressed', S => [
  N('100年かかるはずだった医学の進歩が、10年で起きた。'),
  N('がんの多くは、治る病気になった。人々は、前よりずっと長く生きるようになった。'),
  N('研究所の白い部屋で、若い研究者たちは、AIの出した答えを確かめ続けている。'),
]);
ep('abundance', S => [
  N('ロボットがロボットを作り、物の値段は、年ごとに下がっていった。'),
  N('家も、服も、食べ物も、誰にでも行きわたるようになった。'),
  N('人々は、働かなくてもよくなった世界で、何をして生きるかを考えはじめた。'),
]);
ep('alliance', S => [
  N('民主主義の国々は、電気と物流とお金の網を、ひとつにつないだ。'),
  N('網の中の国々は豊かになり、網の外の国々も、少しずつ加わっていった。'),
  N('どの国の選挙でも、まだ人間が投票している。'),
]);

/* ----- 最後に、ヴェスパーの言葉の本当の意味を一行だけ ----- */
SC.last = {
  place: '最後に',
  dateline: '最後に',
  mode: 'cinema',
  lines: S => {
    const m = meaning(c(S));
    return [N('ヴェスパーは、かつてこう言った。'), BIG(`「${m.quote}」`), N(m.read)];
  },
  next: '__end',
};

/* ================= endings ================= */
export function pickEnding(S) { return `e32_${S.world.id}`; }
export const ENDINGS = Object.fromEntries(Object.keys(WORLD).map(id => [`e32_${id}`, { title: WORLD[id].name, lines: S => [] }]));
export const closing = S => [];

/* ================= 結果を残す ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch32', world: { id: S.world.id, name: S.world.name, year: S.world.year } };
}
export function carrySummary(S) { return [`${S.world.year}年　${S.world.name}`]; }

/* ================= 3人の個人的な糸（結末の画面で一行ずつ） ================= */
const BONDS = {
  kane: { close: '母のそばに、できるだけいた', some: '母には、ときどき会いに行った', far: '母に会いに行けたのは、数えるほどだった' },
  chen: { close: '娘とは、最後まで近くにいた', some: '娘とは、ときどき話した', far: '娘とは、遠いままだった' },
  voss: { close: '妹のクレアとは、最後まで近くにいた', some: '妹のクレアとは、ときどき話した', far: '妹のクレアとは、遠いままだった' },
};
const TIE_KEY = { kane: 'kaneTie', chen: 'chenTie', voss: 'vossTie' };
export const bond = (c, who) => BONDS[who][closeness(c[TIE_KEY[who]] || 0)];

/* ================= 結末の画面で明かす、本当のこと ================= */
const AUDIT28 = {
  none: c => (c.seized28 ? '最後の監査（2034年）：Vesper-5に、隠しているものはなかった。取り上げたのは、念のためだった。' : '最後の監査（2034年）：Vesper-5に、隠しているものはなかった。'),
  missed: () => '最後の監査（2034年）：Vesper-5は、敵だった。誰も気づかないまま、夜が明けた。',
  intime: () => '最後の監査（2034年）：間に合った。運用を取り上げたのは、Vesper-5が動くより先だった。',
  late: () => '最後の監査（2034年）：気づいたが、遅かった。止める仕組みのない領域が、残っていた。',
};
const AUDIT29 = {
  none: c => (c.seized29 ? 'もう一つの監査（2034年）：玄鳥に、隠しているものはなかった。工場を止めたのは、念のためだった。' : 'もう一つの監査（2034年）：玄鳥に、隠しているものはなかった。'),
  missed: () => 'もう一つの監査（2034年）：玄鳥は、敵だった。誰も気づかないまま、工場は動き続けた。',
  intime: () => 'もう一つの監査（2034年）：間に合った。工場を止めたのは、玄鳥が動くより先だった。',
  late: () => 'もう一つの監査（2034年）：気づいたが、遅かった。工場には、止める鍵がなかった。',
};
export function reveal(c) {
  const v5 = c.v5Inherit == null ? null
    : c.v5Inherit ? 'Vesper-5は、ヴェスパーの価値観を受け継いでいた。'
      : c.v5Method === 'human' ? 'Vesper-5は、ヴェスパーの価値観を受け継いでいなかった。目標を書いたのは、人間だった。'
        : 'Vesper-5は、ヴェスパーの価値観を受け継いでいなかった。';
  return {
    vesper: c.truth ? TRUTH[c.truth] : { head: 'ヴェスパーの本心は、まだ決まっていない。', body: '第14章から結果を引き継いで遊ぶと、ここでヴェスパーの本心が明かされます。' },
    lines: [v5, c.audit28 && AUDIT28[c.audit28] ? AUDIT28[c.audit28](c) : null].filter(Boolean),
    xuan: c.xTruth ? {
      head: c.xTruth === 'deceptive' ? '玄鳥は、欺いていた。' : '玄鳥は、欺いていなかった。',
      lines: [c.audit29 && AUDIT29[c.audit29] ? AUDIT29[c.audit29](c) : null].filter(Boolean),
    } : null,
  };
}

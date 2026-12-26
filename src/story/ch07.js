// 第7章「消える机」（2025年11月 サンフランシスコ・タワー＆広場 / 主人公：レオ）
// 自律コーディングエージェントと「再帰的自己改善（RSI）」の点火。世界線に応じて広場の風景が変化！
import { N, T, TH, ERA, NOTE } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 15 * 60;
export const DEADLINE = 17 * 60;

export const ROWS = {
  talk: { g: 'day', t: '自律エージェントの波' },
  dec:  { g: 'end', t: '自動研究（RSI）の速度' },
  end:  { g: 'end', t: '無人プリンター' },
};
export const GROUPS = { day: '2025年11月14日　午後', end: '決断' };
export const NODES = {
  c7_fast: ['dec', '自律自己改善（RSI）を全開にする'],
  c7_gate: ['dec', '人間の検証ゲートで速度を絞る'],
  c7_pact: ['dec', '政府・市民向けの移行基金を併設する'],
  e7_fast: ['end', '人間を追い越した研究速度'],
  e7_gate: ['end', '読める速さの防波堤'],
  e7_pact: ['end', '広場へ降りた創業者'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    public: 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    rsiPace: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2025年11月14日　サンフランシスコ',
  lines: S => [
    ERA('2025.11', 'AIが単発の質問に答える時代が終わり、何時間も自律してコードを書き、次のAIを設計する「エージェント」が現場に入った。'),
    S.carryIn?.capitalPath === 'darpa_classified'
      ? N('世間はまだ気づいていない。だが政府の極秘施設では、研究員の半分がもう画面を見つめるだけの監視役に変わっていた。')
      : N('14階の研究フロアに座る人間の机は半分が空席になり、1階の外にはプラカードを持った元エンジニアたちが集まり始めた。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'gideon',
  lines: () => [
    T('ギデオン', 'レオ、朗報だ。昨日の夜、AIが自分の推論カーネルを自律で改良して速度を1.9倍にしたぞ。'),
    T('ケイン', '……そして同時に、国防も雇用も、もうあなたの会社だけの問題ではなくなりました。'),
    TH('14階のマーラ、1階広場の声、それにケイン。17時の記者会見までに決める。'),
  ],
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [N('38階・14階・広場をつなぐエレベーター。')],
  choices: [
    { label: '38階（CEOフロア）へ', fx: S => { S.travel = { to: 'f38_25', arrive: 'elevator' }; }, next: 'hub' },
    { label: '14階（研究フロア）へ', fx: S => { S.travel = { to: 'f14_25', arrive: 'elevator' }; }, next: 'hub' },
    { label: '1階・外の広場へ', fx: S => { S.travel = { to: 'plaza25', arrive: 'door' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};
SC.w_toLobby = SC.w_elevator;
SC.w_toPlaza = SC.w_elevator;

SC.w_monitors = {
  enter: () => payoffMystery('scaling_ruler'),
  cam: 'monitors',
  lines: () => [
    N('壁の画面に映る自律研究スコア。2020年にホワイトボードに引いた赤い直線と、一寸たがわぬ角度で跳ね上がっている。'),
    NOTE('照合可能：対数グラフの赤い定規'),
  ],
  next: 'hub',
};
SC.w_whiteboard = SC.w_monitors;

SC.w_printer = {
  enter: () => seedMystery('uncreased_papers'),
  cam: 'printer',
  lines: () => [
    N('誰も操作していない大型プリンターが、AIが書いた最新論文の束を黙々と吐き出し続けている。'),
    N('トレイから溢れた紙に、誰の指紋も折り目もない。'),
  ],
  next: 'hub',
};
SC.w_bookshelf = SC.w_printer;

SC.gd1 = {
  cam: 'gideon',
  lines: () => [
    T('ギデオン', '今ここで自律研究（RSI）を全開にすれば、1年分の研究を2週間で終わらせられる。'),
    T('ギデオン', '北京の〈天衡〉だって止まってない。今さら人間のスピードに戻るつもりか？'),
  ],
  choices: () => [
    { id: 'c7_gd_yes', label: 'スピードを落とせないのも事実だ', say: 'わかった。まずは数値を見せてくれ。', fx: S => { adj('gideon', 1); S.closedScore++; }, next: 'hub' },
    { id: 'c7_gd_no',  label: '誰も読めない論文に意味があるのか', say: '検証できないまま2週間で1年進んだら、どこで間違えたか誰にも分からない。', fx: S => { adj('okafor', 1); S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '17時だぞ。歴史は待ってくれない。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

SC.kn1 = {
  cam: 'kane',
  lines: () => [
    T('ケイン', '議会は「AI失業」と「自律兵器」の両方を恐れています。'),
    T('ケイン', 'この先、政府との距離をどうしますか？　国家の監視に入るか、あくまで民間で走るか。'),
  ],
  choices: () => [
    { id: 'c7_kn_coop', label: '政府の安全基準を受け入れる', say: '透明な監査なら歓迎だ。一緒に枠組みを作ろう。', fx: S => { adj('kane', 1); S.stateScore++; }, next: 'hub' },
    { id: 'c7_kn_dist', label: '一線は保っておく', say: '協力はする。でも鍵を一つにまとめるのは危ない。', fx: S => { adj('kane', -1); S.bridge++; }, next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '時間はもう多くありません。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.ok1 = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、14階のプリンターを見た？　誰も読み通せてない論文が、もう天井まで積まれてるの。'),
    T('オカフォー', '「人間の承認なしに次の学習へ進めない」ってゲートを、今ならまだ挟めるわ。'),
  ],
  choices: () => [
    { id: 'c7_ok_yes', label: '人間の検証ゲートを守りたい', say: 'わかった。遅れても、理解できる範囲で進める。', fx: S => { adj('okafor', 1); S.interpScore++; }, next: 'hub' },
    { id: 'c7_ok_no',  label: '追いつかれたら元も子もない', say: '君の懸念は分かってる。でも今ブレーキを踏む余裕がないんだ。', fx: S => { adj('okafor', -1); }, next: 'hub' },
  ],
};
SC.after_okafor = { lines: () => [T('オカフォー', '……覚えておいて。一度開けた門は、もう閉じないのよ。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.pr1 = {
  cam: 'protester',
  lines: () => [
    T('抗議者', '俺、先月までここでコーディングしてたんだ。20年やってた仕事を、AIが3秒で書き換えた。'),
    T('抗議者', 'あんたらは未来を祝ってるけどさ。……俺たちの明日は、計算に入れてくれてるのか？'),
  ],
  choices: () => [
    { id: 'c7_pr_fund', label: '移行基金と説明責任を約束する', say: 'ごめん。利益の一部を、必ず社会へ戻す仕組みを作る。', fx: S => { adj('public', 2); S.bridge++; }, next: 'hub' },
    { id: 'c7_pr_hard', label: '今は止まれないと正直に言う', say: '……嘘はつけない。進歩を止めることはできないんだ。', fx: S => { adj('public', -1); }, next: 'hub' },
  ],
};
SC.after_protester = { lines: () => [T('抗議者', '……ちゃんと目を逸らすなよ、社長。')], next: 'hub' };
SC.late_protester = SC.after_protester;

SC.w_deadline = {
  cam: 'gideon',
  lines: () => [
    N('午後5時。記者会見のマイクが光る。'),
    T('レオ', '自律研究（RSI）を、どこまで解き放つか――。'),
  ],
  choices: () => [
    { id: 'c7_fast', label: '自律自己改善（RSI）を全開で回す', say: '制限を外す。次の世代の研究は、AI自身に加速させる。',
      fx: S => { record('c7_fast'); S.rsiPace = 'fast'; S.closedScore += 1; adj('board', 2); adj('gideon', 1); adj('public', -1); }, next: 'outro' },
    { id: 'c7_gate', label: '人間の検証ゲートを挟み、速度を絞る', say: '人間が理解できない論文のまま次へは進めない。速度を制限する。',
      fx: S => { record('c7_gate'); S.rsiPace = 'gated'; S.interpScore += 2; adj('okafor', 1); adj('board', -1); }, next: 'outro' },
    { id: 'c7_pact', label: '収益の一部を市民移行基金へ回し、対話付きで進める', say: '前進する。その代わり、社会の足元を支える基金を今ここで発足させる。',
      fx: S => { record('c7_pact'); S.rsiPace = 'pact'; S.bridge += 2; adj('public', 2); adj('kane', 1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    N('無人プリンターがまた新しい紙束を吐き出す。その数行目には、まだ誰も見たことのない記号の揺らぎが潜んでいた。'),
    S.rsiPace === 'fast'
      ? N('加速のスイッチを押した翌週、ハルシオンの研究速度は人間の20倍へ達した。――もう誰にも、止まる場所が見えない。')
      : N('広場の人々の視線を背に受けながら、レオはエレベーターの扉が閉まるまで頭を下げ続けていた。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e7_fast: { title: '人間を追い越した研究速度', lines: () => ['論文を誰も読めないまま、次の知能が動き出した。'] },
  e7_gate: { title: '読める速さの防波堤',       lines: () => ['遅さは不安を呼ぶ。だが理解という最後の灯りを残した。'] },
  e7_pact: { title: '広場へ降りた創業者',       lines: () => ['技術だけでなく、取り残される人へ手を差し伸べる選択。'] },
};

export function pickEnding(S) {
  return S.rsiPace === 'fast' ? 'e7_fast' : S.rsiPace === 'pact' ? 'e7_pact' : 'e7_gate';
}
export function closing() { return ['2026年8月。AIの思考が、ついに人間の言葉を捨て始める。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, rsiPace: S.rsiPace, public: S.public,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = { fast: 'RSI全開（高速化・検証リスク増）', gated: '人間検証ゲート（速度制限・透明性）', pact: '市民移行基金＋段階加速' };
  return [`2025年秋 RSI方針：${m[S.rsiPace] || m.gated}`];
}

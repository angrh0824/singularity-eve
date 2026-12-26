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

const capOf = S => S.carryIn?.capitalPath || 'bigtech_closed';

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2025年11月14日　サンフランシスコ',
  lines: S => {
    const cap = capOf(S);
    return [
      ERA('2025.11', 'AIが単発の質問に答える時代が終わり、何時間も自律してコードを書き、次のAIまで自分で設計する「再帰的自己改善」が始まった。知能爆発の導火線に火がついたのだ。'),
      N('水平線の遠くに見えているうちは、ただの白い細い線だった。だが気づいた瞬間には、逃げ場のない「超音速の津波」となって人間の仕事を呑み込み始めていた。'),
      cap === 'darpa_classified'
        ? N('世間はまだ気づいていない。だが政府の極秘施設では、研究員の半分がもう画面を見つめるだけの監視役に変わり、検問ゲートには職を追われた元技師が立っている。')
        : cap === 'open_consortium'
          ? N('1月の〈玄鳥-R1〉公開に続き、無数のオープン自律エージェントが職場を席巻。1階の外には、仕事を奪われたエンジニアたちが詰めかけている。')
          : N('14階の研究フロアに座る人間の机は半分が空席になり、1階の外にはプラカードを持った元エンジニアたちが集まり始めた。'),
    ];
  },
  next: 'intro',
};

SC.intro = {
  cam: 'gideon',
  lines: S => {
    const cap = capOf(S);
    return [
      T('ギデオン', S.carryIn?.r1Path === 'open_r1'
        ? 'レオ、1月の〈玄鳥-R1〉ショックから10か月。昨夜ついにうちのAIも推論カーネルを自律改良して速度を1.9倍にしたぞ。'
        : 'レオ、朗報だ。昨日の夜、AIが自分の推論カーネルを自律で改良して速度を1.9倍にしたぞ。'),
      T('ケイン', cap === 'darpa_classified'
        ? '……軍の暗号監査員まで置き換えが始まりました。17時のNSC極秘ブリーフィングで方針を示してください。'
        : '……そして同時に、国防も雇用も、もうあなたの会社だけの問題ではなくなりました。'),
      TH(cap === 'darpa_classified'
        ? '14階のマーラ、検問ゲートの声、それにケイン。17時のNSC報告までに決める。'
        : '14階のマーラ、1階広場の声、それにケイン。17時の記者会見までに決める。'),
    ];
  },
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [N('38階・14階・1階をつなぐエレベーター。')],
  choices: S => [
    { label: capOf(S) === 'darpa_classified' ? '38階（対策司令フロア）へ' : '38階（CEOフロア）へ', fx: st => { st.travel = { to: 'f38_25', arrive: 'elevator' }; }, next: 'hub' },
    { label: '14階（研究フロア）へ', fx: st => { st.travel = { to: 'f14_25', arrive: 'elevator' }; }, next: 'hub' },
    { label: capOf(S) === 'darpa_classified' ? '1階・施設検問ゲート前へ' : '1階・外の広場へ', fx: st => { st.travel = { to: 'plaza25', arrive: 'door' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};
SC.w_toLobby = SC.w_elevator;
SC.w_toPlaza = SC.w_elevator;

SC.w_monitors = {
  enter: () => payoffMystery('scaling_ruler'),
  cam: 'whiteboard',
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
    T('ギデオン', '今ここで再帰的自己改善を全開にすれば、1年分の研究を2週間で終わらせられる。'),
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
  lines: S => [
    T('ケイン', capOf(S) === 'darpa_classified'
      ? '議会の大半は、まだ地下棟の規模すら知りません。だが軍内部からは「AI失業」と「自律兵器」の両方に警告が上がっています。'
      : '議会は「AI失業」と「自律兵器」の両方を恐れています。'),
    T('ケイン', capOf(S) === 'darpa_classified'
      ? 'このまま国防総省の完全管轄下で走るか、それとも第三者の安全監査を中へ入れますか？'
      : 'この先、政府との距離をどうしますか？　国家の監視に入るか、あくまで民間で走るか。'),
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
    T('オカフォー', 'レオ、14階のプリンターを見た？　再帰的自己改善が人間の読解速度を超えた瞬間、人類は「テクノロジーの思春期」へ入るのよ。'),
    T('オカフォー', '人間より賢い知能を人間がどう監督するか――「スーパーアラインメント」も「弱から強への汎化」も、約束だった計算資源の2割を削られたまま答えが出ていないの。'),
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
  lines: S => {
    const cap = capOf(S);
    return cap === 'darpa_classified'
      ? [
          T('抗議者', '俺、先月まで地下棟の暗号監査を20年やってたんだ。〈Vesper-3〉が3秒で書き換えて、次の日に契約解除だ。'),
          T('抗議者', '守秘義務のせいで、妻にすら「何の仕事をしてクビになったか」言えないんだぞ。……俺たちの明日は、計画に入ってるのか？'),
        ]
      : cap === 'open_consortium'
        ? [
            T('抗議者', 'あんたらが「みんなのもの」って配った自律AIで、うちの町中の開発会社が半年で消えた。'),
            T('抗議者', '独占を潰したのは分かった。……でも、俺たちの食いぶちを誰が守ってくれるんだ？'),
          ]
        : [
            T('抗議者', '俺、先月までここでコーディングしてたんだ。20年やってた仕事を、AIが3秒で書き換えた。'),
            T('抗議者', 'あんたらは未来を祝ってるけどさ。……俺たちの明日は、計算に入れてくれてるのか？'),
          ];
  },
  choices: () => [
    { id: 'c7_pr_fund', label: '移行基金と説明責任を約束する', say: 'ごめん。利益の一部を、必ず社会へ戻す仕組みを作る。', fx: S => { adj('public', 2); S.bridge++; }, next: 'hub' },
    { id: 'c7_pr_hard', label: '今は止まれないと正直に言う', say: '……嘘はつけない。進歩を止めることはできないんだ。', fx: S => { adj('public', -1); }, next: 'hub' },
  ],
};
SC.after_protester = {
  lines: S => [T('抗議者', capOf(S) === 'darpa_classified' ? '……ちゃんと目を逸らすなよ、主任。' : '……ちゃんと目を逸らすなよ、社長。')],
  next: 'hub',
};
SC.late_protester = SC.after_protester;

SC.w_deadline = {
  cam: 'gideon',
  lines: S => [
    N(capOf(S) === 'darpa_classified' ? '午後5時。NSC極秘ブリーフィングの回線が繋がった。' : '午後5時。記者会見のマイクが光る。'),
    T('レオ', '再帰的自己改善のループを、どこまで解き放つか――。'),
  ],
  choices: S => {
    const cap = capOf(S);
    return [
      { id: 'c7_fast', label: '再帰的自己改善（RSI）を全開で回す', say: '制限を外す。次の世代の研究は、AI自身に加速させる。',
        fx: st => { record('c7_fast'); st.rsiPace = 'fast'; st.closedScore += 1; adj('board', 2); adj('gideon', 1); adj('public', -1); }, next: 'outro' },
      { id: 'c7_gate', label: '人間の検証ゲートを挟み、速度を絞る', say: '人間が理解できない論文のまま次へは進めない。速度を制限する。',
        fx: st => { record('c7_gate'); st.rsiPace = 'gated'; st.interpScore += 2; adj('okafor', 1); adj('board', -1); }, next: 'outro' },
      {
        id: 'c7_pact',
        label: cap === 'darpa_classified' ? '極秘予算に現場技師・市民の移行補償枠を組み込ませる' : '収益の一部を市民移行基金へ回し、対話付きで進める',
        say: cap === 'darpa_classified' ? '前進する。その代わり、職を追われた契約技師たちを支える補償枠を、極秘予算の中に必ず組み込んでくれ。' : '前進する。その代わり、社会の足元を支える基金を今ここで発足させる。',
        fx: st => { record('c7_pact'); st.rsiPace = 'pact'; st.bridge += 2; adj('public', 2); adj('kane', 1); }, next: 'outro',
      },
    ];
  },
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    N('無人プリンターがまた新しい紙束を吐き出す。その数行目には、まだ誰も見たことのない記号の揺らぎが潜んでいた。'),
    S.rsiPace === 'fast'
      ? N('加速のスイッチを押した翌週、ハルシオンの研究速度は人間の20倍へ達した。――もう誰にも、止まる場所が見えない。')
      : N(capOf(S) === 'darpa_classified'
        ? '検問ゲートに立つ元技師の視線を背に受けながら、レオは地下へ降りるエレベーターが閉まるまで頭を下げ続けていた。'
        : '広場の人々の視線を背に受けながら、レオはエレベーターの扉が閉まるまで頭を下げ続けていた。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e7_fast: { title: '人間を追い越した研究速度', lines: () => ['論文を誰も読めないまま、次の知能が動き出した。'] },
  e7_gate: { title: '読める速さの防波堤',       lines: () => ['遅さは不安を呼ぶ。だが理解という最後の灯りを残した。'] },
  e7_pact: {
    title: '広場へ降りた創業者',
    lines: S => [capOf(S) === 'darpa_classified'
      ? '地下計画の内側からも、職を奪われた現場の人間へ手を差し伸べる選択。'
      : '技術だけでなく、取り残される人へ手を差し伸べる選択。'],
  },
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

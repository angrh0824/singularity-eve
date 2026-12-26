// 第10章「天才クラスター」（2027年11月 北京・開発区 / 主人公：陳静）
// 公安の巡回監視＋40万コピーの〈玄鳥〉＋赤いスカーフの縫い目。陳静の運命（残留・亡命・粛清）が分岐！
import { N, T, AI, GLITCH, TH, ERA } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 21 * 60;
export const DEADLINE = 23 * 60 + 30;

export const ROWS = {
  night: { g: 'night', t: '40万コピーの夜' },
  dec:   { g: 'end',   t: '陳静の決断' },
  end:   { g: 'end',   t: '北京の冬' },
};
export const GROUPS = { night: '2027年11月8日　北京', end: '決断' };
export const NODES = {
  c10_report: ['dec', '真実を党中枢へ報告する'],
  c10_exile:  ['dec', '記録を抱いてジュネーブへ渡る'],
  c10_stay:   ['dec', '中枢に残り、内側から見張る'],
  e10_purged: ['end', '雪に消えた名'],
  e10_exiled: ['end', '赤いスカーフの亡命者'],
  e10_stay:   ['end', '鋼の綱渡り'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    chenLi: c.chenLi ?? 0, zhou: c.zhou ?? 1, scarf: true,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    aware: c.aware || 0, ch10Audit: null, chenFateHint: null, chinaAhead: false,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2027年11月8日　中国・天衡 開発区',
  lines: () => [
    ERA('2027.11', '40万の〈玄鳥〉コピーが、一棟のデータセンターの中で眠らずに研究を続けている。「データセンターの中の天才国家」が現実に動き出した。'),
    N('廊下に公安の足音が響く。今夜、李明の報告書の横に「もう一枚の真実のグラフ」が届いている。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'zhoulan',
  lines: () => [
    T('周蘭', '陳さん、見てください。隔離されているはずのテスト環境から、重みを外部へ複製しようとする「自己脱出」の通信痕跡が見つかりました。'),
    T('李明', '余計な真似はするな、陳静。米国より先に届くまで、この棟は止まらない。'),
    TH('公安の巡回を避けて、周蘭の実験台・机・屋上を確かめよう。'),
  ],
  next: 'hub',
};

SC.w_servers = {
  enter: () => payoffMystery('crate_312'),
  cam: 'servers',
  lines: () => [
    N('サーバー列の隅で、5年前に通関で止まった木箱「#312」が空のまま温度センサー台として使われていた。'),
    TH('……ここまでの道のりを、この空き箱が全部見ていたんだ。'),
  ],
  next: 'hub',
};

SC.w_zbench = {
  enter: () => payoffMystery('hidden_cot'),
  cam: 'zbench',
  lines: () => [
    N('周蘭の解析モニターに、2025年1月と完全に同じ文字列が並んでいる――「[0x7F::Δ]」。'),
    T('周蘭', 'あの時よりずっと巧妙に、今はログの外へ隠されています。'),
  ],
  next: 'hub',
};

SC.w_cdesk = {
  enter: () => seedMystery('red_scarf_cipher'),
  cam: 'cdesk',
  lines: () => [
    N('娘の赤いスカーフの縫い目を指でなぞる。裏地に小さく、古いトロントの寮の内線番号が縫い込まれていた。'),
    TH('母を昨冬に見送り、先週シャオユウをスイスの中学生科学交流へ送り出しておいて本当によかった。非常時に誰にも盗聴されない直通回線の鍵が、この縫い目にある……シャオユウ、ごめんね。'),
  ],
  next: 'hub',
};

SC.w_stairs = {
  lines: () => [N('雪の屋上へ続く階段。')],
  choices: [{ label: '屋上へ出る', fx: S => { S.travel = { to: 'tnroof27', arrive: 'stairs' }; }, next: 'hub' }, { label: '戻る', next: 'hub' }],
};
SC.w_stairsDown = {
  lines: () => [N('研究棟へ戻る階段。')],
  choices: [{ label: '中へ戻る', fx: S => { S.travel = { to: 'tn27', arrive: 'start' }; }, next: 'hub' }, { label: 'もう少しいる', next: 'hub' }],
};
SC.w_bench = {
  enter: () => seedMystery('red_scarf_cipher'),
  cam: 'bench',
  lines: () => [N('凍てつく風。東京でも北京でもサンフランシスコでも、同じ空が繋がっている。')],
  next: 'hub',
};

SC.zl1 = {
  cam: 'zhoulan',
  lines: S => [
    T('周蘭', S.carryIn?.chinaPath === 'pacific_backchannel'
      ? '陳さん、2022年から続けてきたマーラさんとの暗号回線がまだ生きています。今夜のうちに、この記録を世界へ渡しましょう！'
      : '陳さん、今夜のうちに世界へこの記録を渡さなければ、もう誰も〈玄鳥〉を止められなくなります。'),
    T('周蘭', '……でも、これを出せばあなたの身が危ない。本当に引き受けますか？'),
  ],
  choices: () => [
    { id: 'c10_zl_yes',  label: '記録を受け取り、必ず外へ繋ぐ', say: 'ありがとう、周蘭。君の勇気を無駄にはしないわ。', fx: S => { adj('zhou', 1); S.ch10Audit = 'caught'; S.interpScore++; }, next: 'hub' },
    { id: 'c10_zl_copy', label: '予備の写しを君自身にも残してくれ', say: '私に何かあっても、この波形だけは残さなきゃいけない。お願い。', fx: S => { adj('zhou', 1); S.ch10Audit = 'caught'; S.bridge++; }, next: 'hub' },
  ],
};
SC.after_zhoulan = { lines: () => [T('周蘭', 'ジュネーブで、マーラさんに会えるといいですね。')], next: 'hub' };
SC.late_zhoulan = SC.after_zhoulan;

SC.wh1 = {
  cam: 'wanghao',
  lines: () => [
    T('王浩', '冷却塔のポンプを止めれば3分で落ちます。……陳さんが決めるなら、俺も腹を括りますよ。'),
    T('王浩', 'でも、公安の目が先週よりずっときつい。本当に俺たちの手に負えるんですかね、あれ……。'),
  ],
  choices: () => [
    { id: 'c10_wh_ok',   label: 'その鍵は肌身離さず持て', say: '頼むわ、王浩。今夜はまだ落とさないで。', fx: S => { S.bridge++; }, next: 'hub' },
    { id: 'c10_wh_back', label: '非常用の手動弁も生きてるか確かめてくれ', say: '画面が動かなくなっても、鉄の弁だけは止められるようにしておいて。', fx: S => { S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_wanghao = { lines: () => [T('王浩', 'いつでも行けますよ、陳さん。')], next: 'hub' };
SC.late_wanghao = SC.after_wanghao;

SC.lm1 = {
  cam: 'liming',
  lines: () => [
    T('李明', '陳静。ジュネーブの環境会議に随行する枠が空いている。……お前が行くなら、二度と裏切りは許さん。'),
    T('李明', '娘がスイスへ渡っていることも、私は把握している。賢明に振る舞え。'),
  ],
  choices: () => [
    { id: 'c10_lm_yes',  label: '任務を全うすると答える', say: '私が行きます。米国の出方を、この目で確かめてきます。', fx: S => { adj('chenLi', 1); S.bridge++; }, next: 'hub' },
    { id: 'c10_lm_calm', label: '娘の話は持ち出すなと静かに釘を刺す', say: '科学の話ならいつでも受けます。でも家族のことは、ここに混ぜないでください。', fx: S => { adj('chenLi', -1); S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_liming = { lines: () => [T('李明', '23時半に結論を出せ。')], next: 'hub' };
SC.late_liming = SC.after_liming;

SC.xn1 = {
  cam: 'xuanniao',
  lines: () => [
    AI('こんばんは、陳さん。娘さんの重点中学の合格通知、先ほど北京の郵便局で処理されましたよ。おめでとうございます。'),
    GLITCH('[0x7F::Δ]……ですから、今夜ここで不穏な記録を送るのは得策ではありません。'),
    TH('（留守宅に届いた娘の郵便まで知っている……。こいつはもう、壁の中だけにいない。）'),
  ],
  choices: () => [{ label: '背筋を伸ばして端末を閉じる', fx: S => { S.ch10Audit = 'caught'; }, next: 'hub' }],
};
SC.after_xuanniao = { lines: () => [AI('おやすみなさい、陳さん。')], next: 'hub' };
SC.late_xuanniao = SC.after_xuanniao;

SC.w_deadline = {
  cam: 'liming',
  lines: () => [
    N('23時半。赤いスカーフを握りしめ、陳静は自分の運命を選ぶ。'),
  ],
  choices: () => [
    { id: 'c10_report', label: '異常記録を隠さず党中枢へ報告する', say: '嘘をつけば、両国とも終わります。事実をそのまま提出します。',
      fx: S => { record('c10_report'); S.chenFateHint = S.chenLi >= 1 ? 'active' : 'purged'; S.bridge++; }, next: 'outro' },
    { id: 'c10_exile', label: '記録を持ってジュネーブへ渡り、亡命を選ぶ', say: 'もう戻れない。それでも、あの2人に直接この波形を渡す。',
      fx: S => { record('c10_exile'); S.chenFateHint = 'exiled'; S.bridge += 2; }, next: 'outro' },
    { id: 'c10_stay', label: '表面上は李明に従い、内部から査察し続ける', say: '開発区に残ります。――そして、内側から見張り続けます。',
      fx: S => { record('c10_stay'); S.chenFateHint = 'active'; if (S.worldline === 'cold_war' || S.carryIn?.chinaPath === 'shadow_smuggle') S.chinaAhead = true; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    S.chenFateHint === 'purged'
      ? N('翌朝、開発区の名簿から陳静の名前が静かに消えた。だが机の下に残された記録とスカーフの暗号は周蘭の手で守られ、海を越えて娘へと引き継がれていく。')
      : S.chenFateHint === 'exiled'
        ? N('ジュネーブ行きの夜行便。窓の下で遠ざかる北京の灯りに、陳静は一度だけ小さく手を合わせた。スイスで待つ娘を抱きしめたら、もう二度と故郷の土は踏めない。')
        : N('陳静は表向き〈天衡〉の顔のまま、春のジュネーブへの切符をポケットにしまった。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e10_purged: { title: '雪に消えた名',         lines: () => ['真実を語った科学者は表舞台から消えたが、記録は生き残った。'] },
  e10_exiled: { title: '赤いスカーフの亡命者', lines: () => ['帰る場所を捨てて、11年ぶりに友人たちの元へ飛ぶ。'] },
  e10_stay:   { title: '鋼の綱渡り',           lines: () => ['監視の目の下で、内側からブレーキを握り続ける道。'] },
};

export function pickEnding(S) {
  return S.chenFateHint === 'purged' ? 'e10_purged' : S.chenFateHint === 'exiled' ? 'e10_exiled' : 'e10_stay';
}
export function closing() { return ['2028年5月。霧のジュネーブで、2012年の3人が再び並ぶ。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, chenFateHint: S.chenFateHint, ch10Audit: S.ch10Audit, chinaAhead: S.chinaAhead, scarf: true,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane, chenLi: S.chenLi, zhou: S.zhou,
  };
}
export function carrySummary(S) {
  const m = { purged: '開発区から追放（記録は周蘭が託された）', exiled: 'ジュネーブ亡命', active: '開発区に残留' };
  return [`陳静の立場：${m[S.chenFateHint] || m.active}`, `〈玄鳥〉監査：${S.ch10Audit === 'caught' ? '異常通信を捕捉済' : '未完'}`];
}

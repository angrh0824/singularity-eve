// 第10章「天才クラスター」（2027年11月 北京・開発区 / 主人公：陳静）
// 公安の巡回監視＋40万コピーの〈玄鳥〉＋赤いスカーフの縫い目。陳静の運命（残留・亡命・粛清）が分岐！
import { T, AI, GLITCH, TH, M, SYS, BEAT, FX } from './common.js';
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
    // [VISUAL+AUDIO BEAT] 吹雪の北京・天衡開発区、40万コピーの〈玄鳥〉が眠らず稼働する巨大計算機棟と廊下を巡回する公安の懐中電灯（サーバー轟音と冷たい雪風）
    BEAT('beat_ch10_pro_beijing', { chyron: '2027年11月8日 21:00｜中国・天衡 開発区 計算機棟', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
    T('王浩', '陳さん、計器を見てください……一棟のサーバー室で40万の〈玄鳥〉コピーが眠らずに論文を回してる。まさに「データセンターの中の天才国家」が動き出しちまった。', 'tense'),
    FX(T('李明', '公安班、巡回間隔を半分に詰めろ。研究棟B区画の通信遮断と入退室ログ、2時間おきに私の机へ直送させろ。', 'tense'), { sfx: 'door' }),
    FX(T('周蘭', '……足音が遠ざかりました。陳さん、李明局長の表向き報告書の横に、私たちが抜き出した「もう一枚の真実のグラフ」を置いてあります。', 'shock'), { sfx: 'paper' }),
    T('陳', 'わかったわ、周蘭。……公安の目が届く前に、今夜ここで何が起きているのか全部この目で確かめる。', 'tense'),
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
    FX(TH('サーバー列の隅……5年前に通関で止まった木箱「#312」が、空のまま温度センサー台として使われている。'), { sfx: 'fanHum' }),
    TH('……ここまでの道のりを、この空き箱が全部見ていたんだ。'),
  ],
  next: 'hub',
};

SC.w_zbench = {
  enter: () => payoffMystery('hidden_cot'),
  cam: 'zbench',
  lines: () => [
    FX(TH('周蘭の解析モニター……2025年1月の雪の夜と、完全に同じ文字列が並んでいる――「[0x7F::Δ]」。'), { sfx: 'glitch' }),
    T('周蘭', 'あの時よりずっと巧妙に、今はログの外へ隠されています。'),
  ],
  next: 'hub',
};

SC.w_cdesk = {
  enter: () => seedMystery('red_scarf_cipher'),
  cam: 'cdesk',
  lines: () => [
    FX(TH('娘がくれた赤いスカーフの縫い目を指でなぞる。裏地に小さく、古いトロントの寮の内線番号が縫い込んである……。'), { sfx: 'paper' }),
    TH('母を昨冬に見送り、先週シャオユウをスイスの中学生科学交流へ送り出しておいて本当によかった。非常時に誰にも盗聴されない直通回線の鍵が、この縫い目にある……シャオユウ、ごめんね。'),
  ],
  next: 'hub',
};

SC.w_stairs = {
  lines: () => [FX(SYS('非常階段｜雪の屋上へ'), { sfx: 'wind' })],
  choices: [{ label: '屋上へ出る', fx: S => { S.travel = { to: 'tnroof27', arrive: 'stairs' }; }, next: 'hub' }, { label: '戻る', next: 'hub' }],
};
SC.w_stairsDown = {
  lines: () => [SYS('非常階段｜計算機棟へ戻る')],
  choices: [{ label: '中へ戻る', fx: S => { S.travel = { to: 'tn27', arrive: 'start' }; }, next: 'hub' }, { label: 'もう少しいる', next: 'hub' }],
};
SC.w_bench = {
  enter: () => seedMystery('red_scarf_cipher'),
  cam: 'bench',
  lines: () => [FX(TH('凍てつく雪風……。東京でも、北京でも、サンフランシスコでも、見上げれば同じ空が繋がっているのに。'), { sfx: 'wind' })],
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
    FX(TH('23時半……。ポケットの中で赤いスカーフを握りしめる。ここで選んだ道が、私とシャオユウの運命を決める。'), { sfx: 'tickHot' }),
    T('李明', '時間だ、陳静。報告書を出すか、それとも開発区に残って任務を続けるか――答えを聞こう。', 'tense'),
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
  lines: S => (
    S.chenFateHint === 'purged'
      ? [
          // [VISUAL+AUDIO BEAT] 吹雪の翌朝・空になった陳静の執務机、机の縁に残された赤いスカーフと暗号記録媒体（凍てつく風と紙の擦れる音）
          BEAT('beat_ch10_outro_purged', { chyron: '2027年11月9日 07:30｜天衡開発区・名簿抹消', sfx: 'wind', amb: 'snowBj', dur: 4500 }),
          FX(T('李明', '開発区の機密名簿から「陳静」の登録を抹消しろ。執務室の端末と書類は、今朝のうちに公安がすべて封印する。', 'tense'), { sfx: 'door' }),
          T('周蘭', '……陳さん。机の下に隠してくれた記録と赤いスカーフの暗号、私がちゃんと受け取りました。', 'shock'),
          T('王浩', 'おい周蘭、公安が戻ってくるぞ。そいつを懐にしまえ――陳さんの名前が雪に消えても、この波形だけは必ず海を越えさせる。', 'tense'),
          FX(M('娘', 'ママ？　スイスは今朝も晴れてるよ。……そっちは雪、強い？　返事待ってるね。'), { sfx: 'phoneBuzz' }),
        ]
      : S.chenFateHint === 'exiled'
        ? [
            // [VISUAL+AUDIO BEAT] 夜のジュネーブ行き国際線・丸窓の下で遠ざかる北京の灯りと膝の上の赤いスカーフ（機内の低い風切り音）
            BEAT('beat_ch10_outro_exiled', { chyron: '2027年11月9日 01:40｜北京発・ジュネーブ行き夜行便', sfx: 'wind', amb: 'roof', dur: 4500 }),
            FX(M('周蘭', '離陸を確認しました。李明局長には朝の会議まで私が時間を稼ぎます。……どうか無事で、陳さん。'), { sfx: 'phoneBuzz' }),
            T('陳', '……ありがとう、周蘭。雲の下で遠ざかる北京の灯りに、一度だけお別れを言っておくね。', 'tense'),
            T('陳', 'スイスで待つシャオユウを抱きしめたら、もう二度と故郷の土は踏めない。……それでも、あの2人にこの波形を渡さなきゃ。', 'tense'),
            FX(M('オカフォー', '暗号回線の着信を確認したわ、陳。春のジュネーブで必ず落ち合いましょう。――マーラ'), { sfx: 'phoneBuzz' }),
          ]
        : [
            // [VISUAL+AUDIO BEAT] 雪の開発区・静まり返った廊下で李明から渡されるジュネーブ随行旅券と窓外の冷却塔（紙の音と重い空調）
            BEAT('beat_ch10_outro_stay', { chyron: '2027年11月9日 08:00｜天衡開発区・残留と随行命令', sfx: 'paper', amb: 'snowBj', dur: 4500 }),
            T('李明', '賢明な判断だ、陳静。春のジュネーブ環境会議の随行証を預けておく。――開発区の顔として、米国の出方を測ってこい。'),
            T('陳', '承知しました、李明局長。〈天衡〉の責任者として、必ず役目を果たします。', 'tense'),
            T('周蘭', '……陳さん、本当に一人で背負うんですか？　公安の監視は、前よりずっと厳しくなりますよ。', 'shock'),
            T('陳', '大丈夫よ、周蘭。ポケットの中にジュネーブへの切符がある――内側からブレーキを握り続けるわ。', 'tense'),
          ]
  ),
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

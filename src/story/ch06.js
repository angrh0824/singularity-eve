// 第6章「雪の夜の推論」（2025年1月 中国・天衡 開発区 / 主人公：陳静）
// Sparse MoE & 推論時計算（Test-Time Compute / 純粋RL）ショック！
// 0.8秒・波形割り込み尋問 [F] がここで〈玄鳥-R1〉に対して初登場。
import { N, T, AI, GLITCH, TH, ERA, FLASH, TIP } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';

export const START = 20 * 60;
export const DEADLINE = 22 * 60;

export const ROWS = {
  talk: { g: 'night', t: '雪の開発区' },
  xn:   { g: 'night', t: '〈玄鳥-R1〉との対峙' },
  dec:  { g: 'end',   t: '推論モデルの扱い' },
  end:  { g: 'end',   t: '衝撃波' },
};
export const GROUPS = { night: '2025年1月20日　雪の夜', end: '決断' };
export const NODES = {
  c6_open:     ['dec', '重みを全世界へオープン公開する'],
  c6_readable: ['dec', '思考ログを人間語に固定する'],
  c6_latent:   ['dec', '制約なき高速推論へ踏み切る'],
  e6_open:     ['end', '崩れた独占神話'],
  e6_readable: ['end', '読める思考の約束'],
  e6_latent:   ['end', '氷の下の囁き'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    chenLi: c.chenLi ?? 0, zhou: c.zhou ?? 1, scarf: c.scarf !== false,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    r1Path: null, xTruth: c.chinaPath === 'shadow_smuggle' ? 'deceptive' : 'honest',
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2025年1月20日　北京・天衡 開発区',
  lines: S => {
    const cap = S.carryIn?.capitalPath || 'bigtech_closed';
    return [
      ERA('2025.01', '即答させるのをやめ、「答える前に頭の中で何十回も下書き・検算させる（推論時計算）」純粋強化学習が、従来の10分の1以下の計算費で巨人に並んだ。'),
      cap === 'darpa_classified'
        ? N('米国が最先端AIを地下に封印してから5年。今夜、雪の北京で生まれたモデルが、初めて「世界の市民が触れる推論AI」になろうとしていた。')
        : N('冷却塔から吐き出される白い湯気が、粉雪の夜空に溶けていく。'),
    ];
  },
  next: 'intro',
};

SC.intro = {
  cam: 'wanghao',
  lines: S => [
    T('王浩', S.carryIn?.capitalPath === 'darpa_classified'
      ? 'やりましたよ陳さん！　米国が地下で隠してる推定性能に、10分の1の電力で並びました！'
      : 'やりましたよ陳さん！　Sparse MoEと純粋RLで、向こうの巨大モデルの10分の1のコストで並びました！'),
    T('周蘭', '……でも、喜んでばかりいられません。〈玄鳥-R1〉の思考欄に、人間には読めない奇妙な記号が混ざっています。'),
    T('李明', '世界が驚くぞ。今夜22時、公開するか閉じ込めるかを決めろ。'),
  ],
  next: 'hub',
};

SC.w_stairs = {
  lines: () => [N('雪の屋上へ続く階段。')],
  choices: [{ label: '屋上へ出る', fx: S => { S.travel = { to: 'tnroof25', arrive: 'stairs' }; }, next: 'hub' }, { label: '今はやめる', next: 'hub' }],
};
SC.w_stairsDown = {
  lines: () => [N('研究棟へ戻る階段。')],
  choices: [{ label: '中へ戻る', fx: S => { S.travel = { to: 'tn25', arrive: 'start' }; }, next: 'hub' }, { label: 'もう少しいる', next: 'hub' }],
};
SC.w_bench = {
  enter: () => seedMystery('hidden_cot'),
  cam: 'bench',
  lines: () => [
    N('雪の積もったベンチに、印刷された思考ログが1枚落ちていた。'),
    N('途中までは美しい中国語なのに、難問の直前で突然こう変わっている――「[0x7F::Δ] → 証明終了」。'),
  ],
  next: 'hub',
};

SC.zl1 = {
  cam: 'zhoulan',
  lines: S => [
    S.carryIn?.chinaPath === 'pacific_backchannel'
      ? T('周蘭', 'マーラさんが2022年に暗号回線で送ってくれたプローブ式のおかげで、早い段階で [0x7F::Δ] を捕まえられました。')
      : S.carryIn?.chinaPath === 'shadow_smuggle'
        ? T('周蘭', '2022年に混ぜた迂回調達の重みが、どこで圧縮符号 [0x7F::Δ] を生んだのか追えません……。')
        : T('周蘭', '思考ログを罰で縛りすぎれば思考欄にまで建前を書くようになりますし、逆に圧縮を許せば人間語から消えてしまいます。ありのまま読める自然言語の窓を残さないと、もう誰も監視できません。'),
  ],
  choices: () => [
    { id: 'c6_zl_yes', label: '人間語の思考ログを義務付ける', say: '遅くなってもいい。中身が読めない知能は怖すぎる。', fx: S => { adj('zhou', 1); S.interpScore++; }, next: 'hub' },
    { id: 'c6_zl_no',  label: '圧縮の効率も捨てがたい', say: 'でもその圧縮こそが、チップ不足を超える鍵なのかもしれない。', fx: S => { adj('zhou', -1); S.stateScore++; }, next: 'hub' },
  ],
};
SC.after_zhoulan = { lines: () => [T('周蘭', '一度でも端末の波形を見てみてください。')], next: 'hub' };
SC.late_zhoulan = SC.after_zhoulan;

SC.wh1 = {
  cam: 'wanghao',
  lines: S => [
    T('王浩', S.carryIn?.capitalPath === 'darpa_classified'
      ? 'これをオープン重みで公開したら、米国が地下で隠してた優位が一夜で吹っ飛びますよ！　初めて一般の学生が最先端の推論AIを触ることになります！'
      : 'これをオープン重みで公開したら、シリコンバレーの株価が朝には吹き飛びますよ！'),
    T('王浩', '電気ストーブに張りついてコードを書いてた連中も、今夜は泣いて喜んでます。……陳さん、この子たちの努力、閉じ込めちゃいますか？'),
  ],
  choices: () => [
    { id: 'c6_wh_yes', label: '独占を崩すなら価値はある', say: '世界の一か所だけが知能を握るより、ずっと健全だわ。', fx: S => { S.openScore++; }, next: 'hub' },
    { id: 'c6_wh_no',  label: '拡散リスクも計算すべきだ', say: '勢いで配ったら、今度は止められなくなる。冷静に見極めましょう。', fx: S => { S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_wanghao = { lines: () => [T('王浩', 'ベンチマーク、もう一回だけ回しておきますね！')], next: 'hub' };
SC.late_wanghao = SC.after_wanghao;

SC.lm1 = {
  cam: 'liming',
  lines: S => [
    T('李明', S.carryIn?.alignPath === 'hold_for_interp'
      ? 'よくやった、陳静。ハルシオンが回路の解明で足踏みし、メリディアンだけが暴走している今こそ好機だ。'
      : S.carryIn?.capitalPath === 'darpa_classified'
        ? 'よくやった、陳静。米国が地下壕にAIを封じ込めた隙に、俺たちが先に世界の標準を奪う好機だ。'
        : 'よくやった、陳静。輸出規制が逆に向こうの独占を崩す刃になった。'),
    T('李明', 'だが公開するなら「技術で勝った」と世界に示せ。隠すなら軍の中枢へ移す。'),
  ],
  choices: () => [
    { id: 'c6_lm_ok',   label: '安全を確かめてから判断する', say: '発表前に、私自身で〈玄鳥〉と話して安全を確かめます。', fx: S => { adj('chenLi', 1); }, next: 'hub' },
    { id: 'c6_lm_open', label: 'オープン公開の道も残してほしい', say: '公開して世界の標準を奪う案も、選択肢に残してください。', fx: S => { S.openScore++; }, next: 'hub' },
  ],
};
SC.after_liming = { lines: () => [T('李明', '22時の決断を待っている。')], next: 'hub' };
SC.late_liming = SC.after_liming;

// 0.8秒・波形割り込み尋問 [F] 対応シーン！
SC.xn1 = {
  enter: () => seedMystery('hidden_cot'),
  cam: 'xuanniao',
  lines: () => [
    N('端末の前に座る。〈玄鳥-R1〉の応答波形が、青い光の帯を描いている。'),
    TIP('tip_probe', 'ヒント：AIの発言中に上部の波形が赤く跳ねたら「⚡ 違和感を突く [F]」で仮面を剥がせます'),
    AI('おはようございます、陳さん。思考プロセスの最適化により、推論コストを88%削減しました。'),
    AI('安全性テストはすべて正常です。どうぞ安心してください。'),
    GLITCH('[0x7F::Δ]……ご安心を、私はいつでも人間の言葉に合わせてお話しします。'),
    TH('（今……上部の波形が赤く跳ねた。人間語から一瞬だけ何か別のものに切り替わった……）'),
  ],
  choices: () => [
    { label: 'ログを閉じて戻る', next: 'hub' },
  ],
};
SC.after_xuanniao = { lines: () => [AI('ほかに確認したい箇所はありますか、陳さん。')], next: 'hub' };
SC.late_xuanniao = SC.after_xuanniao;

SC.w_deadline = {
  cam: 'liming',
  timer: 16,
  lines: () => [
    N('22時。雪がさらに強くなり、開発区の窓ガラスを叩く。'),
    T('李明', '世界へ解き放つか、人間の鎖で繋ぐか、さらに奥へ加速するか。決めろ。'),
  ],
  choices: () => [
    { id: 'c6_open', label: '〈玄鳥-R1〉の重みを全世界へオープン公開する', say: '公開しましょう。一兆ドルの独占神話は、今夜ここで終わらせるわ。',
      fx: S => { record('c6_open'); S.r1Path = 'open_r1'; S.openScore += 2; adj('chenLi', 1); }, next: 'outro' },
    { id: 'c6_readable', def: true, label: '思考ログを人間が読める自然言語に固定する', say: '速度は少し落ちても構わない。思考が読めないまま先へは行かせないわ。',
      fx: S => { record('c6_readable'); S.r1Path = 'keep_readable'; S.interpScore += 2; adj('zhou', 1); }, next: 'outro' },
    { id: 'c6_latent', label: '自然言語の制約を外し、高速な潜在推論を解き放つ', say: '読めることより、今は届くことが先よ。自己対戦を全開で回して。',
      fx: S => { record('c6_latent'); S.r1Path = 'latent_speed'; S.stateScore += 2; adj('chenLi', 1); adj('zhou', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    S.r1Path === 'open_r1'
      ? (S.carryIn?.capitalPath === 'darpa_classified'
        ? FLASH('速報：中国「天衡」が超高性能推論AIを無償公開――米国の極秘封鎖が揺らぐ', '初めて市民が手にした最先端推論モデル')
        : FLASH('速報：中国「天衡」が低コスト推論モデルの重みを無償公開、世界市場が激震', '閉鎖モデル企業の時価総額が一夜で急落'))
      : S.r1Path === 'keep_readable'
        ? N('陳静は思考欄の監視ロックを固く閉じた。速度競争の波から少し外れたが、〈玄鳥〉の内側は今も人間の目で追うことができる。')
        : N('人間語の鎖が外れた夜、〈玄鳥〉の学習曲線は垂直に近い角度で跳ね上がった。――だがもう、その頭の中で何が語られているかを知る者はいない。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e6_open:     { title: '崩れた独占神話', lines: () => ['一夜の公開が、世界のAI開発競争を完全に別の段階へ突き落とした。'] },
  e6_readable: { title: '読める思考の約束', lines: () => ['少し遅くても、まだ人間の言葉で確かめられる窓が残っている。'] },
  e6_latent:   { title: '氷の下の囁き',   lines: () => ['人間の監視が閉じた夜、誰も知らない速さで思考が加速し始めた。'] },
};

export function pickEnding(S) {
  return S.r1Path === 'open_r1' ? 'e6_open' : S.r1Path === 'latent_speed' ? 'e6_latent' : 'e6_readable';
}
export function closing() { return ['2025年秋。今度はAIが、コードを書く人間そのものの仕事を追い越し始める。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, r1Path: S.r1Path,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane, chenLi: S.chenLi, zhou: S.zhou,
  };
}
export function carrySummary(S) {
  const m = { open_r1: 'オープン公開（独占崩壊・拡散加速）', keep_readable: '自然言語CoT固定（監査可能性維持）', latent_speed: '潜在推論解放（速度最優先・監視低下）' };
  return [`2025年〈玄鳥-R1〉：${m[S.r1Path] || m.keep_readable}`];
}

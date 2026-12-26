// 第11章「ジュネーブの霧」（2028年5月 ジュネーブ会議場＆レマン湖畔 / 主人公：オカフォー ＆ 陳静）
// 2012年から16年ぶりの再会。米中相互査察条約（geneva: 'agreed' | 'facade' | 'broken'）が決まる情緒的クライマックス。
import { N, T, TH, ERA, NOTE } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 16 * 60;
export const DEADLINE = 18 * 60;

export const ROWS = {
  talk: { g: 'eve', t: '霧の湖畔' },
  dec:  { g: 'end', t: '相互査察の署名' },
  end:  { g: 'end', t: '春の日暮れ' },
};
export const GROUPS = { eve: '2028年5月12日　ジュネーブ', end: '決断' };
export const NODES = {
  c11_agree:  ['dec', '米中相互査察の合意に署名する'],
  c11_facade: ['dec', '骨抜きの宣言文で体面を保つ'],
  c11_break:  ['dec', '交渉を打ち切り、自陣営へ戻る'],
  e11_agree:  ['end', '湖畔の約束'],
  e11_facade: ['end', '紙の上の平和'],
  e11_break:  ['end', '霧に消えた3人'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    geneva: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2028年5月12日　ジュネーブ',
  lines: () => [
    ERA('2028.05', '100GW級クラスターの完成が迫る中、数か月の先行が核抑止すら無力化する「決定的戦略優位（DSA）」への恐怖が世界を包んでいた。'),
    N('冷たい霧のレマン湖畔で、10GW超の計算機を衛星の熱源とチップ内ガバナーで監視する「21世紀のバルーク案」の極秘交渉が始まる。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'leo',
  lines: () => [
    T('オカフォー', 'レオ。湖畔に降りる前に、ケインと外交官たちの空気を確かめておこう。'),
    T('レオ', '……陳、本当に来てるのか？　もう11年ぶりになるんだな。'),
    TH('会議場の机と、湖畔のベンチ。どちらも見落としたくない。'),
  ],
  next: 'hub',
};

SC.w_boardroom = {
  enter: () => payoffMystery('attention_head'),
  cam: 'boardroom',
  lines: () => [
    N('会議机のメモに、誰かが鉛筆で同じ印を描いていた――Transformerの「7番目のヘッド」。'),
    TH('2017年に私が指摘した回路の癖。陳も同じところを見ていたんだ……。'),
    NOTE('照合可能：消された矢印と7番目のヘッド'),
  ],
  next: 'hub',
};

SC.w_lbench = {
  enter: () => seedMystery('geneva_napkin'),
  cam: 'lbench',
  lines: () => [
    N('露に濡れた木製ベンチの端に、コーヒーの染みた紙ナプキンが残っている。'),
    N('そこに殴り書きされた3行――「①人間語の窓を閉じるな ②停止鍵は物理で残せ ③相手を敵と決める前に測れ」'),
  ],
  next: 'hub',
};

SC.w_toLake = {
  lines: () => [N('湖畔の遊歩道へ出る扉。')],
  choices: [{ label: '湖畔へ出る', fx: S => { S.travel = { to: 'lake28', arrive: 'gate' }; }, next: 'hub' }, { label: '戻る', next: 'hub' }],
};
SC.w_toRoof = SC.w_toLake;
SC.w_toHotel = {
  lines: () => [N('会議場へ戻る扉。')],
  choices: [{ label: '会議場へ戻る', fx: S => { S.travel = { to: 'gv28', arrive: 'lakeDoor' }; }, next: 'hub' }, { label: 'ここにいる', next: 'hub' }],
};
SC.w_elevator = {
  lines: () => [N('会議場と湖畔を行き来する。')],
  choices: [
    { label: 'レマン湖畔の遊歩道へ', fx: S => { S.travel = { to: 'lake28', arrive: 'gate' }; }, next: 'hub' },
    { label: '会議場へ戻る', fx: S => { S.travel = { to: 'gv28', arrive: 'lakeDoor' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.kn1 = {
  cam: 'kane',
  lines: () => [
    T('ケイン', 'はっきり言います。100GW級が半年先に臨界を越えれば、潜水艦の核報復も防空網も無力化されます――「決定的戦略優位」です。'),
    T('ケイン', '軍は査察に猛反発していますが、この「テクノロジーの思春期」に21世紀のバルーク案――チップ内の物理制限と衛星熱源の相互監視――を結べなければ、秋には海峡で自動システム同士が引き金を引きます。'),
  ],
  choices: () => [
    { id: 'c11_kn_push', label: '衛星熱源とチップ制限だけを見合う案で説得する', say: '軍事機密は見せないわ。10MW超の発熱とチップ内ガバナー、安全プローブ――物理的に嘘をつけないものだけを見合うの。', fx: S => { adj('kane', 1); S.bridge += 2; }, next: 'hub' },
    { id: 'c11_kn_warn', label: '先に決裂すれば秋には自動報復だと訴える', say: 'このまま不信を放置すれば、秋には人間の手から引き金が離れてしまうわ。', fx: S => { adj('kane', 1); S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '湖畔で陳静さんが待っています。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.dp1 = {
  cam: 'diplomat',
  lines: () => [
    T('交渉官', '衛星熱源の査察もオンチップ制限も外せば、どの国も明日には笑顔で署名できますよ。――中身は空っぽのバルーク案になりますがね。'),
  ],
  choices: () => [
    { id: 'c11_dp_no',   label: '空っぽの紙はいらない', say: 'それでは10分後に破られるわ。必要なのは中身のある査察よ。', fx: S => { S.interpScore++; }, next: 'hub' },
    { id: 'c11_dp_step', label: 'まず温度照合の1項目だけでも残す', say: '完璧でなくてもいい。嘘をつけない衛星熱源の監視だけは絶対に外さないで。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_diplomat = { lines: () => [T('交渉官', '……理想と現実の境目ですね。')], next: 'hub' };
SC.late_diplomat = SC.after_diplomat;

SC.le1 = {
  cam: 'leo',
  lines: S => [
    ...(S.carryIn?.vossFired ? [
      T('レオ', '理事会から追われた身だけど、陳が呼ぶって聞いて民間便で飛んできたよ。肩書きなんてもう要らない。'),
    ] : [
      T('レオ', 'トロントの地下室を思い出すよ。まさか僕らが、国を背負って湖畔で会うなんてな。'),
    ]),
    S.carryIn?.okaforGone
      ? T('レオ', 'マーラ、君を会社から追い出すような評決をして……本当にすまなかった。それでも来てくれたんだな。')
      : T('レオ', 'マーラ。「僕が作らなくても誰かが作っていた」ってずっと言い訳してきた。……でも本当は、あの「発見の甘美さ」に僕自身が抗えなかっただけなんだ。'),
  ],
  choices: () => [
    { id: 'c11_le_yes',  label: 'それでも、今ここで選び直せる', say: 'やり直すんじゃない。今ここで、3人でもう一度書き直すのよ。', fx: S => { adj('okafor', 1); S.bridge++; }, next: 'hub' },
    { id: 'c11_le_hold', label: '昔の選択を悔やむのは後にしよう', say: '後悔は条約が結べてからね。今は陳に会いに行きましょう。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '行こう。陳の顔が見たい。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.ch1 = {
  enter: () => { seedMystery('geneva_napkin'); payoffMystery('attention_head'); },
  cam: 'chen',
  lines: S => {
    const cf = S.carryIn?.chenFateHint;
    return [
      cf === 'exiled'
        ? T('陳', '……亡命便からそのまま来たのよ、マーラ。レオ。もう北京には帰れないけど、赤いスカーフと波形だけは持ってきたわ。')
        : cf === 'purged'
          ? T('陳', '……公式名簿からは消されたわ。でも周蘭が環境会議の非公式枠にねじ込んでくれたの。これが最後のチャンスよ。')
          : T('陳', '……久しぶりね、マーラ。レオ。随員の目が遠くで光ってるけど、赤いスカーフはちゃんと巻いてきたわよ。'),
      T('レオ', '……白髪、増えたな、陳。よく来てくれた。'),
      T('陳', 'あんただってね。……ねえ、もし向こうが「数か月の先行で核抑止が消える」と煽ってきたら、覚えていて。相手を怖がらせるほど、私たちのAIは予算と電力を手に入れるのよ。'),
      T('オカフォー', '……ええ。7番目のヘッドを、3人で一緒に見続けよう。'),
    ];
  },
  choices: () => [
    { id: 'c11_ch_hug', label: '「おかえり」と紙ナプキンを差し出す', say: 'おかえり、陳。これが私たちの最初の3行よ。', fx: S => { adj('chen', 2); S.bridge += 2; }, next: 'hub' },
    { id: 'c11_ch_vow', label: '「二度と連絡を絶たない」と誓う', say: 'どちらの陣営になっても、もう絶対に一人にしないわ。', fx: S => { adj('chen', 1); S.bridge += 1; S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_chen = { lines: () => [T('陳', '……会えてよかった。本当に。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.w_deadline = {
  cam: 'chen',
  lines: () => [
    N('18時。霧の向こうに雪山が一瞬だけ白く光った。最後の署名だ。'),
  ],
  choices: S => [
    { id: 'c11_agree', label: '実効ある「米中相互査察条約」に署名する', say: '互いに検査役を受け入れ、計算量とプローブを常時見合う。――ここが新しい出発点よ。',
      sub: S.bridge >= 2 ? '◆ 橋渡しの絆：両国の窓口が合意へ傾いている' : undefined,
      fx: st => { record('c11_agree'); st.geneva = 'agreed'; st.bridge += 2; st.interpScore += 1; }, next: 'outro' },
    { id: 'c11_facade', label: '体面だけの共同声明に留める', say: '今は完全な査察は無理だわ。まず対話の窓口だけを残しましょう。',
      fx: st => { record('c11_facade'); st.geneva = 'facade'; }, next: 'outro' },
    { id: 'c11_break', label: '合意を見送り、自陣営の防衛を優先する', say: '相手が本当に見せる保証はない。……今は引き下がれないわ。',
      fx: st => { record('c11_break'); st.geneva = 'broken'; st.stateScore += 1; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    S.geneva === 'agreed'
      ? N('11年ぶりに並んだ3人が、同じ1本のペンで紙ナプキンの約束を条約へ写した。歴史が、わずかに希望の方へ傾いた。')
      : S.geneva === 'facade'
        ? N('フラッシュが焚かれ、笑顔の握手が世界に流れた。――だが会議室を出た瞬間、両国の回線は再び固く閉ざされた。')
        : N('霧の中、3人は言葉もなく背を向けた。そして5か月後の秋、海峡の暗闇で警報が鳴り響く。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e11_agree:  { title: '湖畔の約束',   lines: () => ['米中のデータセンターに、互いの検査役が入る扉が開かれた。'] },
  e11_facade: { title: '紙の上の平和', lines: () => ['微笑みの裏で、監視の死角だけが静かに広がっていく。'] },
  e11_break:  { title: '霧に消えた3人', lines: () => ['不信の氷が解けないまま、2028年の18分が迫る。'] },
};

export function pickEnding(S) {
  return S.geneva === 'agreed' ? 'e11_agree' : S.geneva === 'broken' ? 'e11_break' : 'e11_facade';
}
export function closing() { return ['2028年10月。人間の反応速度をはるかに超える「18分」が始まる。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, geneva: S.geneva,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = { agreed: '米中相互査察に合意', facade: '体面のみの声明', broken: '交渉決裂' };
  return [`ジュネーブの結果：${m[S.geneva] || m.facade}`];
}

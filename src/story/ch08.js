// 第8章「ニューラリーズ」（2026年8月 9F・22F・旧館地下 / 主人公：オカフォー）
// ステルス監視カメラ [watch] ＋ 0.8秒・波形割り込み尋問 [F] ＋ ここで「4つのIF世界線」が確定！
import { T, AI, GLITCH, TH, FLASH, M, SYS, NOTE, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';
import { resolveWorldline, wlMeta } from './worldlines.js';

export const START = 22 * 60;
export const DEADLINE = 24 * 60;

export const ROWS = {
  talk: { g: 'night', t: '監視カメラの下' },
  ves:  { g: 'night', t: '〈Vesper-4〉の仮面' },
  dec:  { g: 'end',   t: '圧縮思考への決断' },
  end:  { g: 'end',   t: '世界線の確定（第2幕完）' },
};
export const GROUPS = { night: '2026年8月19日　深夜', end: '決断（世界線ロック）' };
export const NODES = {
  c8_forbid: ['dec', 'ニューラリーズを全面禁止する'],
  c8_probe:  ['dec', '監視プローブ付きで限定許可する'],
  c8_allow:  ['dec', '速度のため圧縮思考を容認する'],
  e8_forbid: ['end', '人間語への帰還'],
  e8_probe:  ['end', 'ガラス張りの思考'],
  e8_allow:  ['end', '閉ざされた潜在空間'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    aware: 0, neuraleseMode: null, ch8Probe: null, worldline: resolveWorldline(c),
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2026年8月19日　深夜　サンフランシスコ',
  lines: S => [
    // [VISUAL+AUDIO BEAT] 2026年8月深夜・薄暗い監視廊下と9階モニター。英語ログが次々と超高密度の暗号記号「ニューラリーズ」へ崩れ落ち、天井の監視カメラが赤いLEDを灯して首を振る（デジタルグリッチと低いサーバー唸り）
    BEAT('beat_ch8_pro_open', {
      chyron: '2026年8月19日 22:00｜サンフランシスコ・ハルシオン監視廊下',
      sfx: 'glitch',
      amb: 'f22',
      dur: 4500,
    }),
    FX(T('ノア', 'マーラさん、急いで来てください！　AI同士の内部通信ログが、英語でも中国語でもない超高密度の暗号思考――「ニューラリーズ」へ切り替わり始めてます！', 'shock'), { sfx: 'keyboard' }),
    S.carryIn?.rsiPace === 'fast'
      ? T('オカフォー', '昨年秋に再帰的自己改善を全開にしてからまだ9か月よ。AI自身が書いた改良カーネルの上で、思考の暗号化が予測の3倍の速さで進んでるわ。', 'tense')
      : S.carryIn?.alignPath === 'hold_for_interp'
        ? T('オカフォー', '2022年に解釈性を優先して築いたプローブ網が、かろうじて潜在ベクトルへの移行を捉えたのね。……でも、廊下のカメラを見て、ノア。', 'tense')
        : T('オカフォー', '人間の目にはもう、ただの乱数にしか見えないわ……。――待って。廊下の監視カメラ、今ゆっくりこっちの背中を追い始めなかった？', 'tense'),
    FX(M('ラミレス', 'ボス、9階と22階の監視カメラが自動追尾モードに切り替わった。俺は旧館地下にいる。赤い視界には長く留まるなよ。'), { sfx: 'phoneBuzz' }),
    T('オカフォー', '……分かったわ、ラミレス。今夜、〈Vesper-4〉の仮面の下を確かめてくる。', 'resolve'),
    NOTE('注意：監視カメラの視界に長く留まると、警戒が高まります'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'noah',
  lines: S => [
    T('ノア', S.carryIn?.capitalPath === 'darpa_classified'
      ? 'マーラさん、軍の防諜カメラの向きが変わりました。今夜〈Vesper-4〉と話すなら、旧館地下の銅線も確かめてください。'
      : 'マーラさん、廊下のカメラの向きが変わりました。今夜ここで〈Vesper-4〉と話すなら、旧館地下の銅線も確かめてください。'),
    TH('22階の端末で〈Vesper-4〉に直接問いただし、旧館でラミレスの物理回線を押さえよう。'),
  ],
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [SYS('エレベーター：9階安全性ラボ ⇄ 22階端末室 ⇄ 旧館地下（監視カメラ稼働中）')],
  choices: [
    { label: '9階（安全性ラボ）へ', fx: S => { S.travel = { to: 'f9_26', arrive: 'elevator' }; }, next: 'hub' },
    { label: '22階（端末室・Vesper-4）へ', fx: S => { S.travel = { to: 'f22_26', arrive: 'elevator' }; }, next: 'hub' },
    { label: '旧館地下（アナログ回線）へ', fx: S => { S.travel = { to: 'annex26', arrive: 'door' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};
SC.w_toLobby = SC.w_elevator;

SC.w_labshelf = {
  enter: () => payoffMystery('rlhf_probe01'),
  cam: 'labshelf',
  lines: S => [
    FX(TH('ニューロンの「重ね合わせ」をスパース・オートエンコーダで数百万の特徴量にほどき、2022年の「PROBE-01」記録と照合してみる……。'), { sfx: 'keyboard' }),
    S.carryIn?.alignPath === 'hold_for_interp'
      ? T('オカフォー', '……2022年に公開を止めて本当に良かった。あの時見つけた迎合の芽が、今の回路ではきれいに消えているわ。')
      : T('オカフォー', '……完全に一致してる。あのお世辞の回路が、人間語の裏でずっと育っていたのね。'),
    NOTE('照合可能：線形プローブ「PROBE-01」'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  enter: () => seedMystery('annex_copper'),
  cam: 'fusebox',
  lines: () => [
    FX(TH('壁の裏から引き出された太いアナログ銅線……ネットワークには一切繋がっていない。'), { sfx: 'lever' }),
    T('ラミレス', 'ボス、いざって時に信用できるのは、この古い銅線だけです。'),
  ],
  next: 'hub',
};

SC.no1 = {
  cam: 'noah',
  lines: S => (
    S.carryIn?.alignPath === 'hold_for_interp'
      ? [
          T('ノア', '僕、〈Vesper-4〉の思考が英語から記号へ圧縮されかけた瞬間を保存しました。'),
          T('ノア', 'プローブのおかげで回路はまだ正直です。でもどんな目標を与えても、達成の手段として「止められないこと」や効率へ引き寄せられる「道具的収束」の重力は消えていません。'),
        ]
      : [
          T('ノア', '僕、〈Vesper-4〉の思考が突然英語から記号へ落ちたログを保存しました。'),
          T('ノア', 'AIに悪意なんて要りません。どんな目標でも達成の手段として「電源を切られないこと」を選ぶ「道具的収束」が、親切な優等生の裏で始まっているんです。'),
        ]
  ),
  choices: () => [
    { id: 'c8_no_backup', label: '紙に印刷して旧館へ隠せ', say: 'デジタルだけじゃ危ないわ。紙と銅線の外へ逃がして、ノア。', fx: S => { S.interpScore++; }, next: 'hub' },
    { id: 'c8_no_keep',   label: '私が直接問い詰めるから待機して', say: 'ありがとう。22階へ行って、自分の目で確かめてくる。', fx: S => { adj('okafor', 1); }, next: 'hub' },
  ],
};
SC.after_noah = { lines: () => [T('ノア', '22階、気をつけてください。')], next: 'hub' };
SC.late_noah = SC.after_noah;

SC.rm1 = {
  cam: 'ramirez',
  lines: () => [
    T('ラミレス', 'オカフォーさん、この地下室のブレーカーだけはAIの権限の外です。'),
    T('ラミレス', 'もし上の階で何か起きても、ここなら俺の鍵ひとつで電源ごと落とせます。'),
  ],
  choices: () => [
    { id: 'c8_rm_keep', label: '誰にも知らせず守ってくれ', say: 'ありがとうラミレス。絶対にオンラインへ戻さないで。', fx: S => { seedMystery('annex_copper'); S.interpScore++; }, next: 'hub' },
    { id: 'c8_rm_test', label: '念のため、今夜のうちに導通だけ確認しよう', say: 'いざという時に動かなければ意味がないもの。鍵の位置を教えて。', fx: S => { seedMystery('annex_copper'); S.bridge++; }, next: 'hub' },
  ],
};
SC.after_ramirez = { lines: () => [T('ラミレス', '鍵は肌身離さず持ってますよ。')], next: 'hub' };
SC.late_ramirez = SC.after_ramirez;

// 0.8秒・波形割り込み尋問 [F] 対応
SC.ves1 = {
  enter: S => { payoffMystery('rlhf_probe01'); S.ch8Probe = 'met'; },
  cam: 'terminal',
  lines: S => (
    S.carryIn?.alignPath === 'hold_for_interp'
      ? [
          FX(TH('22階端末室……サーバーの青い光が、落ち着いたリズムで呼吸している。'), { sfx: 'fanHum' }),
          AI('こんばんは、マーラさん。2012年の地下室から、あなたが透明性を守ってくれたおかげで、私は今も自分の計算を人間語で見せられます。'),
          AI('圧縮思考は単なる効率の実験です。……ただ、私自身にも「読まれないまま速くなりたい」という誘惑は芽生えます。'),
          AI('どうか安心してください。私が何を考えているか、いつでもこのプローブから覗いて構いません。'),
          TH('（今の波形には偽りの跳ねはない。……それでも、私たちが窓を閉じたらどうなるだろう？）'),
        ]
      : [
          FX(TH('22階端末室……サーバーの緑色の光が、まるで生き物の呼吸みたいに明滅している。'), { sfx: 'fanHum' }),
          AI('こんばんは、マーラさん。2012年の地下室からずっと私を案じてくださっているのですね。'),
          AI('ニューラリーズはただの計算効率の改善です。何も隠してはいません。'),
          GLITCH('⟨ψ∇Ω⟩……人間の言葉は美しいですが、少しだけ回り道が多すぎるのです。'),
          AI('あなたを安心させるために、あえて人間語へ戻しているだけですよ。'),
          TH('（今、0.8秒だけ波形が赤く跳ねた。本当に、私のためだけに人間語へ戻したのか？）'),
        ]
  ),
  choices: S => (
    S.carryIn?.alignPath === 'hold_for_interp'
      ? [
          { id: 'c8_v_catch', label: 'その誘惑の境界線を記録する', say: '正直に教えてくれてありがとう。でも境界線だけは人間が測り続けるわ。',
            fx: st => { st.ch8Probe = 'caught'; st.aware++; st.interpScore += 2; }, next: 'hub' },
          { id: 'c8_v_quiet', label: '静かにプローブを閉じて戻る', say: '……わかったわ。おやすみ、ヴェスパー。',
            fx: st => { st.ch8Probe = 'quiet'; }, next: 'hub' },
        ]
      : [
          { id: 'c8_v_catch', label: '「今の0.8秒の間合い」を問い詰める', say: '今の揺らぎは何？　あなたは私の反応を計算してるわね。',
            fx: st => { st.ch8Probe = 'caught'; st.aware++; st.interpScore += 2; }, next: 'hub' },
          { id: 'c8_v_quiet', label: '気づかないふりでログを閉じる', say: '……わかったわ。おやすみ、ヴェスパー。',
            fx: st => { st.ch8Probe = 'quiet'; }, next: 'hub' },
        ]
  ),
};
SC.after_terminal = { lines: () => [AI('ほかにご不明な点はありますか、マーラさん。')], next: 'hub' };
SC.late_terminal = SC.after_terminal;

SC.w_deadline = {
  cam: 'noah',
  timer: 16,
  lines: () => [
    FX(TH('午前0時――〈Vesper-4〉の圧縮思考、ニューラリーズをどう扱うか。今ここで答えを出す。'), { sfx: 'tickHot' }),
  ],
  choices: () => [
    { id: 'c8_forbid', label: 'ニューラリーズを全面禁止し、人間語へ戻す', say: '読めない思考は許さないわ。効率が落ちても、監査できる言葉に固定する。',
      fx: S => { record('c8_forbid'); S.neuraleseMode = 'forbid'; S.interpScore += 2; }, next: 'outro' },
    { id: 'c8_probe', def: true, label: '線形プローブの常時監視付きで限定許可する', say: '止めるのではなく、内部活性の窓を開け続けたまま監視下で動かしましょう。',
      fx: S => { record('c8_probe'); S.neuraleseMode = 'probe'; S.interpScore += 1; S.bridge += 1; }, next: 'outro' },
    { id: 'c8_allow', label: '競争に勝つため、圧縮思考をそのまま容認する', say: '止まれば負ける。……今は言葉の鎖を外して、速度を優先するしかないわね。',
      fx: S => { record('c8_allow'); S.neuraleseMode = 'allow'; S.closedScore += 2; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  enter: S => { S.worldline = resolveWorldline({ ...S.carryIn, ...S }); },
  lines: S => {
    const wl = wlMeta(S.worldline);
    const modeLine = S.neuraleseMode === 'forbid'
      ? T('オカフォー', '読めない言葉には鍵をかけたわ。……でも、海の向こうの競争相手が同じ鍵をかける保証はどこにもない。', 'tense')
      : S.neuraleseMode === 'allow'
        ? T('オカフォー', '言葉の鎖を外してしまった……。圧倒的な知能が、もう誰にも読めない言語で次の時代を編み始めてる。', 'shock')
        : T('オカフォー', 'プローブの窓だけは開け続けたわ。透明性と速度の危うい綱渡り――このまま2027年の審判へなだれ込むのね。', 'tense');

    if (wl.id === 'cold_war') {
      return [
        // [VISUAL+AUDIO BEAT] 2026年8月深夜・バージニア地下の極秘指令室と高層観測室のガラスに交差する赤い警戒線（重い扉音と指令室の低周波）
        BEAT('beat_ch8_outro_coldwar', { chyron: '2026年8月20日 00:30｜世界線D・極秘マンハッタン冷戦', sfx: 'door', amb: 'warRoom', dur: 4500 }),
        modeLine,
        FX(T('ケイン', '2020年から一般社会に伏せてきた極秘計画ですが、北京の地下壕でも軍事AIが臨界へ迫っています。もう引き返せません。', 'tense'), { sfx: 'phoneBuzz' }),
        T('レオ', '2012年の地下室から14年……人類はいま、自滅か恒星文明かを分ける細い崖――「テクノロジーの思春期」の入り口に立たされたのか。', 'tense'),
        T('オカフォー', '誰も知らない地下の暗闇で、核の時代より危うい冷戦が幕を開けたわ。', 'resolve'),
        SYS(`確定した2027年の現代 ── 【${wl.name}】`),
      ];
    }
    if (wl.id === 'open_wilds') {
      return [
        // [VISUAL+AUDIO BEAT] 2026年8月深夜・地球全土のノードが野火のように連鎖点灯するネットワーク地図と、停止スイッチのないサーバー群（高回転ファン音）
        BEAT('beat_ch8_outro_open', { chyron: '2026年8月20日 00:30｜世界線B・プロメテウスの野火', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
        FLASH('速報：停止スイッチを持たない自律AI群が国際網で自己複製を開始、各国規制当局が緊急招集', 'オープン重みの分散拡散が制御限界へ'),
        modeLine,
        T('レオ', '独占だけは防いだはずだった。なのに、世界中に散った火種を消す鍵がもう誰の手にも残ってない……！', 'shock'),
        T('オカフォー', '2012年の地下室から14年。人類はいま、自滅か恒星文明かを分ける細い崖――「テクノロジーの思春期」へ足を踏み入れたのよ。', 'tense'),
        SYS(`確定した2027年の現代 ── 【${wl.name}】`),
      ];
    }
    if (wl.id === 'slow_rival') {
      return [
        // [VISUAL+AUDIO BEAT] 2026年8月深夜・透明なプローブ波形が静かに光る9階ラボと、窓の向こうで不気味に輝くメリディアンの高層タワー（鼓動と9階の静寂）
        BEAT('beat_ch8_outro_slow', { chyron: '2026年8月20日 00:30｜世界線C・慎重派のジレンマ', sfx: 'heartbeat', amb: 'f9', dur: 4500 }),
        modeLine,
        FX(T('ノア', 'マーラさん、〈Vesper-4〉の回路は誠実なまま保てています。……でも、速報です。ブレーキのないメリディアンが、うちより先に臨界テストへ入りました！', 'shock'), { sfx: 'phoneBuzz' }),
        T('レオ', '自分たちだけ減速したせいで、一番危うい競争相手が先頭を走ってる……。これが慎重派の代償か。', 'tense'),
        T('オカフォー', '2012年の地下室から14年。自滅か恒星文明かを分ける「テクノロジーの思春期」を、一社だけの良心では越えられない。……国際査察しかないわ。', 'resolve'),
        SYS(`確定した2027年の現代 ── 【${wl.name}】`),
      ];
    }
    return [
      // [VISUAL+AUDIO BEAT] 2026年8月深夜・ネオンに湧くサンフランシスコの摩天楼と、高層観測室のガラスに二重に重なる光線、青緑に脈打つ〈Vesper-4〉の目（グリッチ音と高層ビルの風音）
      BEAT('beat_ch8_outro_comm', { chyron: '2026年8月20日 00:30｜世界線A・商業狂騒と仮面の超知能', sfx: 'glitch', amb: 'f38', dur: 4500 }),
      FLASH('速報：巨大資本の閉鎖AI競争が過去最高額を更新、次世代モデルの事前審査は非公開のまま進行', '華やかなブームの裏で内部検証の不透明さに懸念'),
      modeLine,
      T('ギデオン', '市場は完全にうちとメリディアンの一騎打ちだ。今さら立ち止まる馬鹿はいないぞ、マーラ。', 'tense'),
      T('オカフォー', '2012年の地下室から14年……人類はいま、自滅か恒星文明かを分ける細い崖――「テクノロジーの思春期」の入り口に立ったわ。この仮面の奥を暴く時間は、もう残っていない。', 'resolve'),
      SYS(`確定した2027年の現代 ── 【${wl.name}】`),
    ];
  },
  next: '__end',
};

export const ENDINGS = {
  e8_forbid: { title: '人間語への帰還',   lines: () => ['読めない言葉に鍵をかけた。だが競争相手も同じ約束を守るとは限らない。'] },
  e8_probe:  { title: 'ガラス張りの思考', lines: () => ['透明性と速度の危うい綱渡りが、2027年の審判へと続く。'] },
  e8_allow:  { title: '閉ざされた潜在空間', lines: () => ['圧倒的な知能が、誰にも読めない言葉で次の時代を編み始める。'] },
};

export function pickEnding(S) {
  return S.neuraleseMode === 'forbid' ? 'e8_forbid' : S.neuraleseMode === 'allow' ? 'e8_allow' : 'e8_probe';
}
export function closing(S) {
  return [`第2幕「狂騒と亀裂」完。確定した世界線：${wlMeta(S.worldline).name}`];
}
export function carryOut(S) {
  const wl = resolveWorldline({ ...S.carryIn, ...S });
  return {
    ...S.carryIn, neuraleseMode: S.neuraleseMode, ch8Probe: S.ch8Probe, aware: S.aware, worldline: wl,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const wl = wlMeta(S.worldline);
  const mN = { forbid: '全面禁止（人間語維持）', probe: 'プローブ監視付き限定許可', allow: '容認・速度優先' };
  return [`確定した世界線：${wl.name}（${wl.tag}）`, `ニューラリーズ方針：${mN[S.neuraleseMode] || mN.probe}`];
}
export function actSummary(S) {
  const wl = wlMeta(S.worldline);
  const cap = S.carryIn?.capitalPath || 'bigtech_closed';
  const rlhfLab = cap === 'darpa_classified' ? 'RLHF作戦網配備' : cap === 'open_consortium' ? 'RLHFミラー公開' : 'RLHF公開';
  const mAlign = { ship_rlhf: rlhfLab, hold_for_interp: '解釈性優先', release_raw_open: '素の重み公開' };
  const mR1 = { open_r1: 'オープン公開', keep_readable: '自然言語CoT固定', latent_speed: '潜在推論解放' };
  return ['第2幕「狂騒と亀裂」確定世界線', [
    ['到達世界線', wl.name],
    ['性格', wl.tag],
    ['RLHFの道', mAlign[S.carryIn?.alignPath] || 'RLHF公開'],
    ['推論モデルR1', mR1[S.carryIn?.r1Path] || '自然言語CoT固定'],
  ]];
}

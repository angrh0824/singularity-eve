// 第7章「消える机」（2025年11月 サンフランシスコ・タワー＆広場 / 主人公：レオ）
// 自律コーディングエージェントと「再帰的自己改善（RSI）」の点火。世界線に応じて広場の風景が変化！
import { T, TH, FLASH, SYS, NOTE, BEAT, FX } from './common.js';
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
      ...(cap === 'darpa_classified'
        ? [
            // [VISUAL+AUDIO BEAT] 2025年11月・極秘対策施設の司令フロア。半数が空席になった地下棟の監視画面と、検問ゲートに立つ元技師の影（重い扉音と指令室の低周波）
            BEAT('beat_ch7_pro_darpa', { chyron: '2025年11月14日 15:00｜極秘対策施設・第38司令フロア', sfx: 'door', amb: 'warRoom', dur: 4500 }),
          ]
        : cap === 'open_consortium'
          ? [
              // [VISUAL+AUDIO BEAT] 2025年11月・サンフランシスコ本社。街中の開発端末で自律エージェントが走り、1階広場へ押し寄せる元エンジニアたちの波（群衆のざわめき）
              BEAT('beat_ch7_pro_open', { chyron: '2025年11月14日 15:00｜サンフランシスコ・ハルシオン本社', sfx: 'crowd', amb: 'f38', dur: 4500 }),
            ]
          : [
              // [VISUAL+AUDIO BEAT] 2025年11月・サンフランシスコ本社38階から見下ろす広場。半分が空席の14階研究フロアと、外に集まるプラカードの列（群衆のざわめき）
              BEAT('beat_ch7_pro_comm', { chyron: '2025年11月14日 15:00｜サンフランシスコ・ハルシオン本社', sfx: 'crowd', amb: 'f38', dur: 4500 }),
            ]),
      FX(T('オカフォー', 'レオ、もうAIが単発の質問に答える時代は終わったのよ。自律エージェントが何時間もコードを書き、次のAIまで自分で設計する「再帰的自己改善」――知能爆発の導火線に火がついたわ。', 'tense'), { sfx: 'paper' }),
      T('レオ', '水平線の遠くに見えていたうちは、ただの白い細い線だったのに……気づいた瞬間には、逃げ場のない「超音速の津波」になって人間の仕事を呑み込み始めてる。', 'tense'),
      ...(cap === 'darpa_classified'
        ? [
            FX(T('ラミレス', '主任、1階の検問ゲート前に昨日契約を切られた元技師が立っています。地下棟の研究員も、もう半分が画面を見つめるだけの監視役です。'), { sfx: 'buzz' }),
            T('ケイン', '世間はまだ何も気づいていません。ですが内部の軋みはもう限界です――38階で話をしましょう。', 'tense'),
          ]
        : cap === 'open_consortium'
          ? [
              FLASH('速報：〈玄鳥-R1〉公開に続き無数のオープン自律エージェントが職場を席巻、各地で抗議が拡大', '自動化スピードが社会制度の対応を大幅に超過'),
              FX(T('オカフォー', '1階の外、もう仕事を奪われたエンジニアたちでいっぱいよ。……それでも38階には、さらに速い自律研究の結果が届いてるらしいわ。', 'tense'), { sfx: 'crowd' }),
            ]
          : [
              FX(T('ラミレス', '社長、1階広場にプラカードを持った元エンジニアたちが集まり始めています。14階の研究フロアも、人間の机はもう半分が空席です。'), { sfx: 'crowd' }),
              T('オカフォー', '空になった机の上で、AIだけが次のAIを設計してる……。38階でギデオンとケインが待ってるわ、レオ。', 'tense'),
            ]),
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
  lines: S => [SYS(capOf(S) === 'darpa_classified'
    ? 'エレベーター：38階対策司令フロア ⇄ 14階研究フロア ⇄ 1階検問ゲート'
    : 'エレベーター：38階CEOフロア ⇄ 14階研究フロア ⇄ 1階広場')],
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
    FX(TH('壁の画面に映る自律研究スコア……2020年にホワイトボードへ引いた赤い直線と、一寸たがわぬ角度で跳ね上がっている。'), { sfx: 'buzz' }),
    NOTE('照合可能：対数グラフの赤い定規'),
  ],
  next: 'hub',
};
SC.w_whiteboard = SC.w_monitors;

SC.w_printer = {
  enter: () => seedMystery('uncreased_papers'),
  cam: 'printer',
  lines: () => [
    FX(TH('誰も操作していない大型プリンターが、AIが書いた最新論文の束を黙々と吐き出し続けている……。'), { sfx: 'paper' }),
    TH('トレイから溢れた白い紙束を手に取ってみる。誰の指紋も、折り目ひとつ付いていない。'),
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
    FX(TH(capOf(S) === 'darpa_classified'
      ? '午後5時……NSC極秘ブリーフィングの暗号回線が繋がった。'
      : '午後5時……記者会見室のマイクが赤く灯った。'), { sfx: capOf(S) === 'darpa_classified' ? 'phoneBuzz' : 'camera' }),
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
  lines: S => {
    const cap = capOf(S);
    if (S.rsiPace === 'fast') {
      return [
        // [VISUAL+AUDIO BEAT] 2025年11月夕暮れ・無人の14階フロア。大型プリンターが新しい論文束を吐き出し、印刷面の数行目に未知の記号の揺らぎが走る（紙送り音と静かな空調）
        BEAT('beat_ch7_outro_fast', { chyron: '2025年11月21日 18:10｜ハルシオン14F・無人研究フロア', sfx: 'paper', amb: 'f14', dur: 4500 }),
        FX(T('ギデオン', '見たか、レオ！　制限を外してからたった1週間で、研究速度が人間の20倍を超えたぞ！　1年分の改良がもう半月で終わる！'), { sfx: 'keyboard' }),
        T('オカフォー', 'プリンターから出た最新論文の3行目、見て。……この記号の揺らぎ、もう英語でも数式でもないわ。誰にも検算できないまま次の世代が走ってるのよ。', 'shock'),
        T('レオ', '……加速のスイッチを押したのに、もうどこにブレーキがあるのか僕にも見えない。', 'tense'),
        // [VISUAL+AUDIO BEAT] 夜のタワー窓に映る無数の進捗バーと、誰も手に取らない論文の山（高回転のサーバーファン音）
        BEAT('beat_ch7_fast_coda', { chyron: '2025年11月21日 22:00｜研究速度：人間の20倍', sfx: 'fanHum', amb: 'f22', dur: 4500 }),
      ];
    }
    if (cap === 'darpa_classified') {
      return [
        // [VISUAL+AUDIO BEAT] 2025年11月夕暮れ・極秘施設の14階プリンターと、1階検問ゲートに立つ元技師の背中越しに閉まるエレベーター扉（紙送り音と静かな空調）
        BEAT('beat_ch7_outro_darpa', { chyron: '2025年11月14日 17:40｜極秘対策施設・検問ゲート前', sfx: 'paper', amb: 'warRoom', dur: 4500 }),
        T('オカフォー', 'プリンターが吐いた最新束の3行目、奇妙な記号の揺らぎが潜んでたわ。紙をめくる人間の目を残しておいて本当によかった。', 'tense'),
        ...(S.rsiPace === 'pact'
          ? [
              T('ケイン', '極秘予算の移行補償枠、先ほど国防総省が承認しました。検問ゲートに立っていた元技師たちにも、明日から補償が届きます。'),
              T('抗議者', '……金で仕事は戻らない。だが、俺たちの名前を消さなかったことだけは覚えておくよ、主任。', 'tense'),
            ]
          : [
              T('ケイン', '速度を絞った件、上層部は苛立っています。……それでも、読めない論文に国家の鍵を預けるよりはずっと賢明です。'),
              T('抗議者', '……地下へ戻るのか。俺たちを追い出した機械の手綱だけは、絶対に離すなよ、主任。', 'tense'),
            ]),
        FX(T('レオ', '……すまない。エレベーターの扉が閉まるまで、ずっと見ておく。'), { sfx: 'door' }),
      ];
    }
    return [
      // [VISUAL+AUDIO BEAT] 2025年11月夕暮れ・無人プリンターの吐く紙束の揺らぎと、夕陽の差す本社前広場で人々へ頭を下げるレオ（紙送り音と広場のざわめき）
      BEAT('beat_ch7_outro_plaza', { chyron: '2025年11月14日 17:40｜サンフランシスコ・ハルシオン前広場', sfx: 'paper', amb: 'f1', dur: 4500 }),
      T('オカフォー', 'プリンターが吐いた最新束の3行目、まだ誰も見たことのない記号の揺らぎが潜んでたわ。人間の検証を外さなくて本当に正解だった……。', 'tense'),
      ...(S.rsiPace === 'pact'
        ? [
            FLASH('速報：ハルシオン、収益の一部を充てる「市民移行基金」創設を発表', '広場の元エンジニアらからは期待と懐疑が交錯'),
            T('抗議者', '……基金ひとつで20年の仕事は戻らねえよ。それでも、38階から降りて顔を向けたことは認めてやる。', 'tense'),
          ]
        : [
            T('ギデオン', '人間の読解速度に合わせたら、来年には他社に抜かれるぞ、レオ。それでも本当にいいんだな？', 'tense'),
            T('抗議者', '……おい。あんたらが作った機械だろ。せめて中身が分かる速さで走らせてくれよ。', 'tense'),
          ]),
      FX(T('レオ', '……約束する。扉が閉まるその瞬間まで、みんなの顔から目を逸らさない。'), { sfx: 'door' }),
    ];
  },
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

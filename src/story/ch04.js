// 第4章「禁じられた半導体」（2022年10月 北京・中関村 / 主人公：陳静）
// 米国による先端半導体輸出規制の夜。娘の赤いスカーフと、限られた計算機でどう追いつくかの選択をナレーションゼロのドラマ演出で描く。
import { T, TH, SYS, M, FLASH, NOTE, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 20 * 60 + 30;
export const DEADLINE = 23 * 60;

export const ROWS = {
  talk: { g: 'night', t: '輸出規制の夜' },
  dec:  { g: 'end',   t: '北京の戦略' },
  end:  { g: 'end',   t: '第1幕の終わり' },
};
export const GROUPS = { night: '2022年10月7日　北京', end: '決断' };
export const NODES = {
  c4_lean:   ['dec', '計算効率（Sparse MoE）で挑む'],
  c4_smug:   ['dec', '迂回調達と外部重みの吸収に走る'],
  c4_bridge: ['dec', 'マーラとの秘密の安全回線を開く'],
  e4_lean:   ['end', '限られた火力の知恵'],
  e4_smug:   ['end', '濁った重みの近道'],
  e4_bridge: ['end', '太平洋を越える細い糸'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    chenLi: 0, zhou: 1, scarf: true,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    crs4Ok: 0, chinaPath: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2022年10月7日　北京・中関村',
  lines: S => {
    const cap = S.carryIn?.capitalPath || 'bigtech_closed';
    return [
      // [VISUAL+AUDIO BEAT] 2022年10月7日夜・北京中関村の計算機室・唸る扇風機の列・熱波に揺れる旧式ラックと机に置かれた娘の赤いスカーフ（冷却ファン唸りと北京の夜気）
      BEAT('beat_ch4_pro_open', { chyron: '2022年10月7日 20:30｜北京・中関村〈天衡〉計算機室', sfx: 'fanHum', amb: 'bj', dur: 4500 }),
      FX(FLASH('速報：米国商務省、最先端AI半導体と製造装置の対中輸出を即時禁止', '寧波・上海の各港で通関手続き中のGPU貨物すべてが凍結'), { sfx: 'siren' }),
      FX(T('王浩', '陳さん、大変です！　昨日まで通っていた最新GPUの貨物――312番木箱のラック一式が、港でまるごと止められました！'), { sfx: 'paper' }),
      cap === 'darpa_classified'
        ? T('李明', '2020年にハルシオンが米国防総省の地下へ潜ってから2年……今度は半導体まで完全に断ってきたか。もう建前抜きの冷戦だ、陳静。', 'tense')
        : cap === 'open_consortium'
          ? T('李明', 'オープン連合の重みだけは今も海を越えて落ちてくる。……だが物理のGPUを港で止められたら、走らせる足場がないぞ、陳静。', 'tense')
          : T('李明', 'シリコンバレーの巨大資本は10万枚クラスターを買い占めている。こちらは扇風機で旧式チップを冷やす狭い計算機室一つだ――分かっているな、陳静。', 'tense'),
      T('周蘭', '陳さん、慌てて出所の怪しい外部重みへ飛びつけば、安全訓練でも消えない裏口――スリーパー・エージェントまで拾いかねません。計算の知恵で突破する道を探しましょう。'),
      FX(T('陳', '……ええ、分かってる。娘にもらった赤いスカーフを握って嘆いていても、GPUは増えないわ。今ある旧式チップでどう戦うか、今夜ここで決める。'), { sfx: 'wind' }),
      NOTE('大切な品：娘からもらった赤いスカーフ'),
    ];
  },
  next: 'intro',
};

SC.intro = {
  cam: 'liming',
  lines: () => [
    T('李明', '陳静。港で312台の最新ラックが止まった。……それでも2年以内に米国へ並んでもらう。'),
    T('王浩', '熱でファンが悲鳴を上げてます！　旧式チップじゃ力技は無理ですよ、陳さん。'),
    T('周蘭', '今夜の方針次第で、〈天衡〉が本当に信頼できる頭脳になるかどうかが決まります。'),
  ],
  next: 'hub',
};

SC.w_boxes = {
  enter: () => seedMystery('crate_312'),
  cam: 'boxes',
  lines: () => [
    FX(TH('通関で止められた木箱「#312」の発送伝票……中身のない伝票だけが、机の脇に貼られている。'), { sfx: 'paper' }),
    TH('足りない計算機を嘆いていても仕方ない。制約こそが、設計を変える時もある。'),
  ],
  next: 'hub',
};

SC.w_servers = {
  enter: () => payoffMystery('kingfisher_paint'),
  cam: 'servers',
  lines: S => [
    FX(TH('古い学習ログの奥を辿っていたら、懐かしい文字列が浮かび上がった――「blue_kingfisher」。'), { sfx: 'keyboard' }),
    S.carryIn?.ch2Choice === 'proprietary'
      ? TH('2017年にギデオンが高速カーネルを隠した時でさえ、マーラはこの印だけを評価コードに残してくれたんだ……。')
      : TH('5年前、旧倉庫の壁に私が描いた青い鳥。今もオープン論文のコードの奥に生きてるんだ……。'),
  ],
  next: 'hub',
};

SC.w_cdesk = {
  cam: 'cdesk',
  lines: () => [
    FX(TH('机の上の赤いスカーフと、娘が挟んでくれた古いメモ。「お母さん、冬はもっと冷えるからちゃんと巻いてね」……。'), { sfx: 'paper' }),
    T('陳', '……ありがとう、シャオユウ。今夜も遅くなりそう。'),
  ],
  next: 'hub',
};

SC.zl1 = {
  cam: 'zhoulan',
  lines: () => [
    T('周蘭', 'もし出所の分からない外部重みを混ぜたら、普段は従順でも特定の条件で裏切る「スリーパー・エージェント」が潜んでいても、後の安全訓練では消せなくなります。'),
    T('周蘭', '脳全体を毎回フル稼働させず、質問ごとに必要な専門回路だけを起こす「Sparse MoE」なら、旧式チップのままでも清潔に戦えます。'),
  ],
  choices: () => [
    { id: 'c4_zl_yes', label: '清潔な効率設計で行きたい', say: 'わかったわ。無理に力技で追うより、構造の美しさで勝つ。', fx: S => { adj('zhou', 1); S.interpScore++; }, next: 'hub' },
    { id: 'c4_zl_fast', label: '李明は結果を急いでいる', say: '理想はわかるわ。でも時間がないのも事実よ。', fx: S => { adj('zhou', -1); adj('chenLi', 1); }, next: 'hub' },
  ],
};
SC.after_zhoulan = { lines: () => [T('周蘭', '測定用の計算資源だけは残してください。')], next: 'hub' };
SC.late_zhoulan = SC.after_zhoulan;

SC.wh1 = {
  cam: 'wanghao',
  lines: () => [
    T('王浩', '実は、第三国経由で最新チップを回す連中から連絡が来てるんです。おまけに西側の古い重みも手に入るとか。'),
    T('王浩', '危ない橋ですけど、使えば半年は縮まります。どうします？'),
  ],
  choices: () => [
    { id: 'c4_wh_no',  label: 'そんな危ない橋は渡らない', say: '出所の濁ったものには頼らないわ。あなたの最適化に賭ける。', fx: S => { adj('zhou', 1); }, next: 'hub' },
    { id: 'c4_wh_ask', label: '一応、経路だけは覚えておけ', say: '今はまだ手を出さないで。どうしても必要になったら、私から聞くから。', fx: S => { adj('chenLi', 1); S.stateScore++; }, next: 'hub' },
  ],
};
SC.after_wanghao = { lines: () => [T('王浩', '扇風機あと4台、調達してきます！')], next: 'hub' };
SC.late_wanghao = SC.after_wanghao;

SC.lm1 = {
  cam: 'liming',
  lines: S => {
    const cap = S.carryIn?.capitalPath || 'bigtech_closed';
    return [
      cap === 'darpa_classified'
        ? T('李明', 'ハルシオンはもう民間企業ではない。2020年からペンタゴンの極秘計画――これは21世紀のマンハッタン計画だ。')
        : T('李明', '陳静。海の向こうの旧友とまだ連絡を取っていないだろうな。'),
      T('李明', '今やAIは国家の背骨だ。選択を誤れば、ここからお前の席はなくなる。'),
    ];
  },
  choices: () => [
    { id: 'c4_lm_calm', label: '任務に集中すると答える', say: '私は〈天衡〉の責任者です。2年で並べてみせます。', fx: S => { adj('chenLi', 1); }, next: 'hub' },
    { id: 'c4_lm_bold', label: '安全のため対話も必要だと返す', say: '事故が起これば、どちらの国も損をします。', fx: S => { adj('chenLi', -1); S.bridge++; }, next: 'hub' },
  ],
};
SC.after_liming = { lines: () => [T('李明', '23時に計画を提出しろ。')], next: 'hub' };
SC.late_liming = SC.after_liming;

function crisis4Def() {
  return {
    kicker: 'THERMAL CRISIS　22:35　規制当夜・旧式クラスター緊急処置',
    work: 1.8,
    doneLabel: '最終戦略の提出へ進む',
    events: [
      {
        id: 'fan',
        at: 0.2,
        limit: 14,
        x: 34,
        y: 38,
        title: '旧式GPUラックの温度が92℃に上昇',
        desc: '停止すれば今夜の実験がやり直し。だが無理に回せばチップが焼き切れる。',
        options: [
          { id: 'moe_split', label: 'Sparse MoEで必要な係だけ起こし負荷を逃がす', sub: '省エネ・安全', result: '発熱が急低下！　少ない計算機でも学習曲線が保たれた。', esc: false },
          { id: 'overvolt', label: '電圧を上げて力技で押し切る', sub: '破損リスク大', result: '焦げ臭い煙が上がり、2枚の旧式カードが停止した。', esc: true },
        ],
        expire: { result: '時間切れ。保護回路が作動し学習ジョブが中断した。', esc: true },
      },
      {
        id: 'port',
        at: 2.0,
        limit: 15,
        x: 68,
        y: 30,
        title: '港の通関停止で通信モジュールが欠品',
        desc: '木箱 #312 が届かず、サーバー間の連絡が詰まり始めている。',
        options: [
          { id: 'compress', label: '通信データを圧縮して旧型ケーブルで回す', sub: '設計の知恵で突破', result: '転送遅延が半分以下に縮小。王浩から歓声が上がった。', esc: false },
          { id: 'grey_buy', label: '仲介業者から出所不明の基板を即手配', sub: '混入リスク大', result: '基板は確保したが、後から中身を検証できない影が残った。', esc: true },
        ],
        expire: { result: '時間切れ。ノード間同期がタイムアウトした。', esc: true },
      },
      {
        id: 'clean',
        at: 3.6,
        limit: 15,
        x: 50,
        y: 52,
        title: '学習データに未検証の外部ログが混入',
        desc: '今すぐ隔離すれば少し遅れるが、安全テストの信頼度は守れる。',
        options: [
          { id: 'quarantine', label: '未検証ログを隔離して清潔なデータだけ使う', sub: '透明性維持', result: '汚染データを遮断完了。周蘭がほっと息を吐いた。', esc: false },
          { id: 'mix_in', label: '追い上げるためそのまま混ぜて回す', sub: '不透明化リスク', result: '速度は戻ったが、後から暴走しても原因を追えなくなった。', esc: true },
        ],
        expire: { result: '時間切れ。未検証ログが一部バッチへ混入した。', esc: true },
      },
    ],
  };
}

SC.crs4 = {
  mode: 'cinema',
  custom: 'crisis',
  crisis: () => crisis4Def(),
  result: (S, r) => {
    S.crs4Ok = (r && r.ok) || 0;
    if (S.crs4Ok >= 2) { adj('zhou', 1); S.interpScore++; }
  },
  simulate: () => ({ picks: {}, esc: 0, ok: 3 }),
  lines: () => [
    FX(SYS('警報：旧式クラスター温度・通信・データ異常を同時検出'), { sfx: 'siren' }),
    TH('赤い温度警報……まずい、3つの異常を一気にさばかないと今夜の学習が全部飛ぶ！'),
  ],
  next: 'final_dec',
};

SC.w_deadline = {
  cam: 'liming',
  lines: () => [
    FX(TH('22時35分……計算機室の奥から焦げた匂いとファンの悲鳴が聞こえる。まずは現場を守り抜かなきゃ！'), { sfx: 'fanHum' }),
  ],
  next: 'crs4',
};

SC.final_dec = {
  cam: 'liming',
  lines: S => [
    FX(SYS(`緊急処置完了：${S.crs4Ok} / 3件クリア　｜　23:00`), { sfx: 'tickHot' }),
    TH('23時――李明の冷たい視線が背中に刺さる。〈天衡〉のこれからを、今ここで決めなきゃいけない。'),
  ],
  choices: () => [
    { id: 'c4_lean', label: 'Sparse MoEと効率設計で自力突破する', say: '古い計算機でも勝てるわ。必要な回路だけを起こす省エネ設計で行きましょう。',
      fx: S => { record('c4_lean'); S.chinaPath = 'algo_lean'; adj('zhou', 1); S.interpScore++; }, next: 'outro' },
    { id: 'c4_smug', label: '迂回調達と外部重みで最短距離を追う', say: '遅れは許されないわ。使える経路はすべて使ってでも、2年で追いつく。',
      fx: S => { record('c4_smug'); S.chinaPath = 'shadow_smuggle'; adj('chenLi', 2); adj('zhou', -1); S.stateScore++; }, next: 'outro' },
    { id: 'c4_bridge', label: '表向きは効率化、裏でマーラと安全回線を開く', say: '李明には効率化でいくと報告するわ。……そして今夜、マーラへ一通だけ暗号メモを送る。',
      fx: S => { record('c4_bridge'); S.chinaPath = 'pacific_backchannel'; S.bridge += 2; adj('okafor', 1); adj('zhou', 1); adj('chenLi', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    // [VISUAL+AUDIO BEAT] 2022年10月7日深夜・北京中関村の夜道・街灯の白い息と娘の赤いスカーフを首に巻く陳静（冷たい北風と北京の冬気配）
    BEAT('beat_ch4_outro_open', { chyron: '2022年10月7日 23:40｜北京・中関村 冬の気配の夜道', sfx: 'wind', amb: 'snowBj', dur: 4500 }),
    ...(S.chinaPath === 'pacific_backchannel'
      ? [
          T('周蘭', '陳さん、送ります。……本当に、李明には効率化とだけ報告して、裏で太平洋の向こうへ送ったんですか？', 'shock'),
          T('陳', 'ええ。赤いスカーフのポケットに、ずっとしまってた古い鍵でね。……312番木箱が止まっても、安全の言葉まで止めちゃいけないわ。'),
          FX(M('オカフォー', '暗号ログを受信したわ、陳。「blue_kingfisher」の印、すぐ分かった。海を隔てても、安全回路の照合だけは切らさないでおきましょう。'), { sfx: 'phoneBuzz' }),
          T('陳', '……返事が来たわ、周蘭。10年前の地下室から伸びた細い糸が、まだ切れていなかった。'),
          // [VISUAL+AUDIO BEAT] 凍てつく北京の夜空と、ポケットの中で青く消える暗号画面・風になびく赤いスカーフ（北風と静寂）
          BEAT('beat_ch4_bridge_coda', { chyron: '2022年10月8日 00:05｜太平洋を越える細い糸', sfx: 'wind', amb: 'snowBj', dur: 4500 }),
        ]
      : S.chinaPath === 'shadow_smuggle'
        ? [
            FX(T('王浩', '陳さん、第三国の仲介から今すぐ返事が来ました。来月には最新チップと西側の重み一式が別ルートで入ります！'), { sfx: 'phoneBuzz' }),
            T('周蘭', '……陳さん。速さは取り戻せても、出所の分からない重みにスリーパー・エージェントが紛れていたら、二度と抜けませんよ。', 'shock'),
            T('陳', 'わかってるわ、周蘭。でも2年で追いつけなければ、私たちが外される。……この濁りは、私が責任を持って背負う。', 'tense'),
            T('李明', 'よく決断したな、陳静。これでアメリカとは別の土俵で、しかも最短距離で並べる。――冬の準備を急げ。'),
            // [VISUAL+AUDIO BEAT] 街灯の下で赤いスカーフを深く巻き直す陳静と、闇夜へ消える貨物トラックのライト（冷たい北風）
            BEAT('beat_ch4_smug_coda', { chyron: '2022年10月8日 00:05｜濁った重みの近道', sfx: 'wind', amb: 'snowBj', dur: 4500 }),
          ]
        : [
            T('周蘭', 'Sparse MoEの試算が出ました、陳さん！　必要な専門回路だけを起こす設計なら、旧式チップでも電力あたりの効率が劇的に跳ね上がります。'),
            T('王浩', '312番木箱が港で止まったおかげで、力技じゃ思いつかない最適化が見つかりましたよ！　扇風機、あと4台買ってきた甲斐がありました！'),
            T('陳', 'ふふ……そうね。アメリカは10万枚の計算機を積み上げ、私たちは限られた火力を研ぎ澄ます。今夜から、完全に別の道の上を走り始めるんだわ。'),
            T('陳', '……さあ、帰ろう。シャオユウにもらった赤いスカーフ、今夜は手放せないくらい冷えてきたわね。'),
            // [VISUAL+AUDIO BEAT] 白い息を吐きながら冬の北京の夜道へ歩き出す赤いスカーフの陳静と、遠くに灯る計算機棟の明かり（冷たい北風）
            BEAT('beat_ch4_lean_coda', { chyron: '2022年10月8日 00:05｜限られた火力の知恵', sfx: 'wind', amb: 'snowBj', dur: 4500 }),
          ]),
  ],
  next: '__end',
};

export const ENDINGS = {
  e4_lean:   { title: '限られた火力の知恵', lines: () => ['半導体不足が、かえって世界最高効率の頭脳を育て始める。'] },
  e4_smug:   { title: '濁った重みの近道',   lines: () => ['速度は戻った。だが頭脳の奥に、誰も把握できない影が混ざる。'] },
  e4_bridge: { title: '太平洋を越える細い糸', lines: () => ['規制の壁の向こうで、2012年の3人が再び繋がった。'] },
};

export function pickEnding(S) {
  return S.chinaPath === 'shadow_smuggle' ? 'e4_smug' : S.chinaPath === 'pacific_backchannel' ? 'e4_bridge' : 'e4_lean';
}
export function closing() { return ['第1幕「点火」完。そして翌月――2022年11月。世界を一変させる夜が訪れる。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, chinaPath: S.chinaPath, scarf: true,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane, chenLi: S.chenLi, zhou: S.zhou,
  };
}
export function carrySummary(S) {
  const m = { algo_lean: '効率設計（Sparse MoE）', shadow_smuggle: '迂回調達（リスク増）', pacific_backchannel: 'マーラとの秘密安全回線' };
  return [`北京の戦略：${m[S.chinaPath] || m.algo_lean}`, '陳静は娘の赤いスカーフを携えている'];
}
export function actSummary(S) {
  const m1 = { open: '全面公開', lab: '独立ラボ', vc: 'シード資金' };
  const m2 = { arxiv: '完全公開', proprietary: 'カーネル非公開', charter: '憲章付き公開' };
  const m3 = { bigtech_closed: '巨大資本・閉鎖', open_consortium: 'オープン連合', darpa_classified: '国防極秘' };
  const m4 = { algo_lean: '効率設計（Sparse MoE）', shadow_smuggle: '迂回調達', pacific_backchannel: '秘密安全回線' };
  return ['第1幕「点火」の軌跡', [
    ['2012年 AlexNet', m1[S.carryIn?.ch1Choice] || '独立ラボ'],
    ['2017年 Transformer', m2[S.carryIn?.ch2Choice] || '完全公開'],
    ['2020年 資本と国家', m3[S.carryIn?.capitalPath] || '巨大資本・閉鎖'],
    ['2022年 北京の戦略', m4[S.chinaPath] || '効率設計（Sparse MoE）'],
  ]];
}

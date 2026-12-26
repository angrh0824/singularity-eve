// 第4章「禁じられた半導体」（2022年10月 北京・中関村 / 主人公：陳静）
// 米国による先端半導体輸出規制の夜。娘の赤いスカーフと、限られた計算機でどう追いつくかの選択。
import { N, T, TH, ERA, NOTE } from './common.js';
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
      ERA('2022.10', '米国が最先端AI半導体の対中輸出を電撃規制。昨日まで届いていたGPUが、港で一斉に止まった。'),
      cap === 'darpa_classified'
        ? N('2020年にハルシオンが国防総省の地下へ姿を消してから2年。今度は半導体まで断たれ、北京の空気は冷戦そのものへ変わった。')
        : cap === 'open_consortium'
          ? N('オープン連合の重みは今も海を越えて届く。――だが物理のGPUだけは、港で一斉に止められた。')
          : N('シリコンバレーの巨大資本が次の10万枚クラスターを買い占める裏で、北京の扇風機が並ぶ狭い計算機室だけが置き去りにされた。'),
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
    N('通関で止められた木箱「#312」の発送伝票だけが、机の脇に貼られている。'),
    TH('足りない計算機を嘆いていても仕方ない。制約こそが、設計を変える時もある。'),
  ],
  next: 'hub',
};

SC.w_servers = {
  enter: () => payoffMystery('kingfisher_paint'),
  cam: 'servers',
  lines: S => [
    N('古い学習ログの奥に、懐かしい文字列を見つけた――「blue_kingfisher」。'),
    S.carryIn?.ch2Choice === 'proprietary'
      ? TH('2017年にギデオンが高速カーネルを隠した時でさえ、マーラはこの印だけを評価コードに残してくれたんだ……。')
      : TH('5年前、旧倉庫の壁に私が描いた青い鳥。今もオープン論文のコードの奥に生きてるんだ……。'),
  ],
  next: 'hub',
};

SC.w_cdesk = {
  cam: 'cdesk',
  lines: () => [
    N('赤いスカーフと、娘の古いメモ。「お母さん、冬はもっと冷えるからちゃんと巻いてね」'),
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
  lines: () => [N('その瞬間、計算機室で赤い温度警報が鳴り響いた！　3つの異常を同時にさばけ。')],
  next: 'final_dec',
};

SC.w_deadline = {
  cam: 'liming',
  lines: () => [
    N('22時35分。旧式チップが悲鳴を上げ始めた――まずは現場を守り抜け！'),
  ],
  next: 'crs4',
};

SC.final_dec = {
  cam: 'liming',
  lines: S => [
    N(`緊急処置：${S.crs4Ok} / 3件成功。23時――李明の視線が背中に刺さる。`),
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
    N('娘からもらった赤いスカーフを首に巻き、陳静は冬の風が吹き始める北京の夜道へ出た。'),
    S.chinaPath === 'pacific_backchannel'
      ? N('ポケットの中の小さなメモが、太平洋の向こうのマーラと再び繋がる最初の糸になる。')
      : N('こうして2022年の秋、アメリカと中国のAIは完全に別の制約の上を走り出した。'),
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

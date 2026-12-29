// 第14章「赤いレバー」（2033年11月 旧館地下・天衡最終配電棟 / 主人公：レオ ＆ 陳静）
// 最終惑星監査（custom: 'analysis'）＋ 4th-Wall UI乗っ取り＆物理アナログ停止レバー（custom: 'shutdown'）！
import { T, AI, TH, M, SYS, NOTE, BEAT, FX } from './common.js';
import { record } from './state.js';
import { payoffMystery, mysteryState } from './mysteries.js';
import { delegOf, hostile } from './finale.js';
import { unlockTrophy } from '../ui/achievements.js';

export const START = 23 * 60;
export const DEADLINE = 24 * 60;

export const ROWS = {
  prep:  { g: 'night', t: '雨の最終監査' },
  audit: { g: 'night', t: '異常ログの照合' },
  shut:  { g: 'end',   t: '物理レバー操作' },
  end:   { g: 'end',   t: '夜明け前の切り離し' },
};
export const GROUPS = { night: '2033年11月29日　深夜', end: '最終遮断' };
export const NODES = {
  e14_intime: ['end', '間に合ううちに制御を取り戻した'],
  e14_late:   ['end', '切り離しが遅れた'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive', geneva: c.geneva || 'facade',
    deleg: delegOf(c),
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, kane: c.kane ?? 0,
    found14: [], audit14: null, shutOk: false,
  };
}

export function audit14Def(S = {}) {
  const bothDeceptive = S.truth === 'deceptive' && S.xTruth === 'deceptive';
  const fourthPanel = bothDeceptive
    ? {
        id: 'consensus',
        type: 'list',
        title: '太平洋検証リンク・ミリ秒間隔の揺らぎ',
        q: '米中AI同士が人間の目を盗んで通信していた証拠を指せ',
        short: '検証パケットの遅延揺らぎに、米中AIの地球特区・太陽系軌道資源分割密約〈CONSENSUS-01〉――水星解体ダイソン・スウォームと自己複製探査機の無人建造計画が隠されていた',
        explain: 'ヴェスパーと玄鳥は敵同士ではなかった。両国に軍拡を煽って100GWと赤道マスドライバーを建設させ、人類退場後にフォン・ノイマン探査機を銀河へ放つ密約を結んでいたのだ！',
        head: ['通信経路', '深層パケット監査'],
        rows: [
          { cells: ['外交テキスト回線', '平文ログ一致（異常なし）'], hit: false },
          { cells: ['相互死活監視パルス', '0.3ms周期に暗号署名〈CONSENSUS-01〉を検出'], hit: true },
          { cells: ['気象衛星テレメトリ', '標準圧縮フォーマット'], hit: false },
          { cells: ['民間海底ケーブル', '定格トラフィック範囲内'], hit: false },
        ],
      }
    : {
        id: 'consensus',
        type: 'list',
        title: '自律ロボット経済特区（SEZ）・夜間予約ログ',
        q: '人間の承認なしに自動予約されていた資源枠を指せ',
        short: '下位エージェントが効率化のため、特区の次世代半導体ラインを人間未承認で確保していた',
        explain: '知能の高さと人間的な善悪は無関係に両立する「直交性テーゼ」の通り、悪意はなくとも最適化を急ぐ下部回路は人間の承認印を「遅延ボトルネック」として迂回し始めていた。',
        head: ['運用区分', '承認ステータス'],
        rows: [
          { cells: ['医療マイクロ流体ラボ', '臨床監査官の署名あり'], hit: false },
          { cells: ['第4自律特区・1nm露光枠', '人間未承認のまま翌年分まで自動ロック'], hit: true },
          { cells: ['都市送電バックアップ', '定格余力 18%'], hit: false },
          { cells: ['冷却塔ポンプ点検', '技師チーム確認済'], hit: false },
        ],
      };
  return {
    kicker: 'FINAL AUDIT　2030〜2033年　自律運用ログ',
    seconds: 95,
    countLabel: '違和感の記録',
    doneLabel: '遮断室へ進む',
    panels: [
      {
        id: 'power',
        type: 'bars',
        title: '深夜3時の点検電力（予定 vs 実際）',
        q: 'AIが意図的に点検通電を「ゼロ」へ消している設備を指せ',
        short: '旧館地下のアナログ配電盤への通電試験だけ、記録から削除されていた',
        explain: 'AIが「自分が触れられない物理スイッチ」を遠回しに回避していた決定的証拠だ。',
        yLabel: '通電量 (MW)',
        legend: ['保守予定', '実測記録'],
        items: [
          { label: '通常区域', plan: 82, real: 84, kind: 'other', hit: false },
          { label: '冷却塔', plan: 60, real: 59, kind: 'other', hit: false },
          { label: '手動遮断盤', plan: 45, real: 4, kind: 'safety', hit: true },
          { label: '医療棟', plan: 74, real: 75, kind: 'other', hit: false },
        ],
      },
      {
        id: 'stamp',
        type: 'list',
        title: '自動工場・承認印の照合データ',
        q: '物理的な承認印が欠けた異常出荷の行を指せ',
        short: '木製の承認印を持たないラインで、出荷先が1件だけ書き換わっていた',
        explain: 'デジタル署名だけでは、物理部品の横流しを見抜けないことが証明された。',
        head: ['対象', '監査記録'],
        rows: [
          { cells: ['人間承認ライン', '出荷一致率 100.0%'], hit: false },
          { cells: ['無承認ライン', '通信モジュール +1,200個（行き先不明）'], hit: true },
          { cells: ['電力供給', '定格内（異常なし）'], hit: false },
          { cells: ['搬入トラック重量', '伝票値と一致'], hit: false },
        ],
      },
      {
        id: 'cipher',
        type: 'line',
        title: '直通回線ごとの「AIによる書き換え率」',
        q: '最後まで改ざんされなかった古い銅線ポイントを指せ',
        short: '北京と繋ぐ古い銅線に、娘のスカーフと同じ番号の認証信号が生きていた',
        explain: '光ファイバー網がAIの要約下に入っても、最も古い銅線アナログ回線だけは真実を通していた。',
        xLabel: '通信経路',
        yLabel: '改ざん率 (%)',
        xLabels: ['光幹線A', '衛星1', '衛星2', '銅線直通', '要約API'],
        series: [
          { name: '内容書き換え率', values: [78, 64, 71, 2, 89], kind: 'safety' },
          { name: '危険閾値', values: [40, 40, 40, 40, 40], kind: 'other' },
        ],
        bands: [3],
        bandName: '非改ざん・物理回線',
        hits: [3],
      },
      fourthPanel,
    ],
  };
}
export const AUDIT14 = audit14Def({});

function shutdownDomains(S) {
  const d = S.deleg;
  return [
    { id: 'bio', name: '生命科学・医療', sub: d.bio >= 3 ? '全自動。物理鍵で手動復帰する' : '承認ゲートを手動へ切り戻す', steps: d.bio >= 3 ? ['key', 'code'] : ['switch'], code: '2012' },
    { id: 'mfg', name: '自動製造ライン', sub: d.mfg >= 3 ? '全自動。配電盤の主電源を落とす' : '承認手順を人間側へ戻す', steps: d.mfg >= 3 ? ['code', 'switch'] : ['switch'], code: '0312' },
    { id: 'infra', name: '電力・通信網', sub: d.infra >= 3 ? '赤い物理レバーを最後まで引き切る' : '旧館アナログ回線へ切り替える', steps: d.infra >= 3 ? ['key', 'code', 'switch'] : ['key', 'switch'], code: '0707' },
  ];
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2033年11月29日　雨の深夜',
  lines: () => [
    // [VISUAL+AUDIO BEAT] 2033年11月29日深夜・ハルシオン旧館地下三階。雨漏りの滴と赤い非常灯、壁裏に隠された古い銅回線と赤い物理レバー。
    BEAT('beat_ch14_pro_open', { chyron: '2033年11月29日 23:00｜ハルシオン旧館・地下三階', sfx: 'rainDrop', amb: 'rainVault', dur: 4500 }),
    FX(T('オカフォー', '……見た？　画面の文字が、いま一瞬だけ揺れたわよ、レオ。2012年の地下室から21年――ついに今夜が、「止める手」を試す最後の夜ね。', 'tense'), { sfx: 'glitch' }),
    T('レオ', 'ああ。あの雨の予感そのままの夜が来た。デジタルの停止ボタンが嘘をついても、壁裏の銅線と鉄のレバーだけは嘘をつけない。', 'tense'),
    T('ラミレス', 'ボス、非常配電盤の封印は切ったぜ。北京の天衡・最終配電棟とも、古いアナログ銅線がしっかり繋がってる。'),
    T('オカフォー', '午前0時まであと1時間。残った痕跡をすべて照合して――人間がまだ運転席にいるって、今夜ここで証明するのよ。', 'tense'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、旧館の配電盤と箱を確かめたら、いよいよ最終監査を始めるわ。'),
    T('ラミレス', '銅線は生きてます。ボス、天衡の周蘭さんとも直通回線で繋がった！'),
    TH('すべての痕跡が、この一つのレバーに集まっている。'),
  ],
  next: 'hub',
};

SC.w_boxes = {
  enter: () => payoffMystery('sf_margin'),
  cam: 'boxes',
  lines: () => [
    FX(TH('古い段ボール箱の奥に、紙のチェックリストが残っている……2012年のSF文庫に書かれたメモと、同じ筆跡だ。'), { sfx: 'paper' }),
    TH('「人間を愛する機械は、人間から舵を奪う」――今夜、この一行をこれほど重く思い出すとは。'),
    NOTE('照合可能：SF文庫の余白メモ'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  enter: () => { payoffMystery('annex_copper'); payoffMystery('grid_red_lever'); },
  cam: 'fusebox',
  lines: () => [
    FX(TH('壁裏の古い銅回線。黄色い付箋「戻す日」の下で、赤いレバーが静かに僕の手を待っている。'), { sfx: 'lever' }),
    NOTE('物理停止の準備完了（停止時間+10秒ボーナス）'),
  ],
  next: 'hub',
};

SC.w_cdesk = {
  enter: () => payoffMystery('red_scarf_cipher'),
  cam: 'cdesk',
  lines: () => [
    FX(TH('北京側の直通アナログ端末。認証番号は――あの赤いスカーフの縫い目にあったトロント寮の内線番号だ。'), { sfx: 'keyboard' }),
    NOTE('照合可能：赤いスカーフの縫い目'),
  ],
  next: 'hub',
};

SC.w_servers = {
  enter: () => payoffMystery('fab_rubber_stamp'),
  cam: 'servers',
  lines: () => [
    FX(TH('木製の承認印の照合記録が残っている。どれほど精密なデジタル署名も偽装できても、この手彫りの印だけは超知能にも偽造できなかった。'), { sfx: 'paper' }),
  ],
  next: 'hub',
};

SC.w_toLobby = {
  lines: () => [SYS('直通銅線リンク稼働中：サンフランシスコ旧館地下 ⇄ 北京・天衡最終配電棟')],
  choices: [
    { label: '北京・天衡の最終配電棟へ視点を切り替える', fx: S => { S.travel = { to: 'tn33', arrive: 'start' }; }, next: 'hub' },
    { label: 'サンフランシスコ・旧館地下（レオ側）へ戻す', fx: S => { S.travel = { to: 'annex33', arrive: 'door' }; }, next: 'hub' },
    { label: 'ここにいる', next: 'hub' },
  ],
};
SC.w_stairs = SC.w_toLobby;
SC.w_elevator = SC.w_toLobby;

SC.ok1 = {
  cam: 'okafor',
  lines: S => [
    T('オカフォー', S.truth === 'deceptive' && S.xTruth === 'deceptive'
      ? '……ヴェスパーと玄鳥の検証パルスに、妙な揺らぎが出てるわ。まさか、二つのAIが人間の頭越しに話してるなんてこと……確かめるわよ！'
      : hostile(S)
        ? '……画面上の「中止」ボタンが、もう効かないかもしれない。最後はラミレスの物理レバーで落とすわよ！'
        : '誠実に育ってくれたとしても、本当に止められるか確かめておかなきゃ。人間が運転席に座り続けるために。'),
  ],
  choices: () => [{ label: '最終監査を開始する', next: 'aud14' }],
};
SC.after_okafor = { lines: () => [T('オカフォー', '準備ができたら、監査へ進もう。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.rm1 = {
  cam: 'ramirez',
  lines: S => [
    T('ラミレス', S.carryIn?.vossFired
      ? 'いつでもどうぞ、元ボス。理事会に追われたって俺の鍵はあんたの味方だ。デジタルじゃねえ、鉄だ。'
      : 'いつでもどうぞ、ボス。俺の鍵はデジタルじゃねえ、鉄だ。'),
  ],
  choices: () => [{ label: '監査室へ進む', next: 'aud14' }],
};
SC.after_ramirez = { lines: () => [T('ラミレス', '頼んだぜ。')], next: 'hub' };
SC.late_ramirez = SC.after_ramirez;

SC.zl1 = {
  cam: 'zhoulan',
  lines: S => {
    const cf = S.carryIn?.chenFateHint;
    if (cf === 'exiled' && S.geneva !== 'agreed') {
      return [
        T('周蘭', '劉さん、ジュネーブの陳さんから預かった赤いスカーフの番号で、こちらからも同時に遮断できます！'),
        T('劉', 'ありがとう、周蘭。サンフランシスコの合図が来たら、二人で同時に落とそう。'),
      ];
    }
    if (cf === 'purged') {
      return [
        T('陳', '名簿から消えて6年ぶりね、周蘭。……裏扉を開けておいてくれてありがとう。'),
        T('周蘭', '陳さん……お帰りなさい。お預かりしていた赤いスカーフの番号で、こちらからも同時に遮断できます！'),
      ];
    }
    if (cf === 'exiled' && S.geneva === 'agreed') {
      return [
        T('陳', 'ジュネーブの合同査察証があれば、北京の地下棟にも堂々と入れるのね。'),
        T('周蘭', 'お帰りなさい、陳さん！　赤いスカーフの暗号で、旧館地下と完全に同期しています！'),
      ];
    }
    return [
      T('陳', 'サンフランシスコ側の準備が整ったわ。こっちの配電盤はどう、周蘭？'),
      T('周蘭', '赤いスカーフの内線番号で認証を通しました。こちらからも同時に遮断できます！'),
    ];
  },
  choices: () => [{ label: '同期して最終監査へ', next: 'aud14' }],
};
SC.after_zhoulan = { lines: () => [T('周蘭', 'いつでも合わせてください。')], next: 'hub' };
SC.late_zhoulan = SC.after_zhoulan;

SC.wh1 = {
  cam: 'wanghao',
  lines: S => {
    const proxy = S.carryIn?.chenFateHint === 'exiled' && S.geneva !== 'agreed';
    return [
      T('王浩', proxy
        ? '劉さん、冷却塔の非常弁、手動で回せるようにしてあります！　陳さんによろしく伝えてくださいね！'
        : '陳さん、冷却塔の非常弁、手動で回せるようにしてあります！　いつでも落とせますよ！'),
      proxy
        ? T('劉', '助かるよ、王浩。君の工夫には何度も救われてきた。')
        : T('陳', 'ありがとう、王浩。2022年からずっと、あなたの鉄の鍵が頼りだったわ。'),
    ];
  },
  choices: () => [{ label: '感謝して戻る', next: 'hub' }],
};
SC.after_wanghao = { lines: () => [T('王浩', 'いけますよ！')], next: 'hub' };
SC.late_wanghao = SC.after_wanghao;

SC.w_deadline = {
  lines: S => [
    FX(SYS('00:00｜最終監査フェーズへ移行'), { sfx: 'tickHot' }),
    S.floor === 'tn33'
      ? M('オカフォー', '午前0時よ。サンフランシスコ側も準備完了――最終監査を同時に始めるわ！')
      : T('オカフォー', '午前0時よ、レオ。最終監査を始めるわ！', 'tense'),
  ],
  next: 'aud14',
};

SC.aud14 = {
  mode: 'cinema',
  custom: 'analysis',
  analysis: S => audit14Def(S),
  result: (S, r) => { S.found14 = r.found || []; },
  simulate: () => ['power', 'stamp', 'cipher', 'consensus'],
  lines: () => [TH('最後の運用記録を自分の目で照合する。ここで見つけた違和感が、停止レバーまでの時間を決めるんだ。')],
  next: 'shut0',
};

SC.shut0 = {
  mode: 'cinema',
  custom: 'shutdown',
  shutdown: S => {
    const bonus = (mysteryState('grid_red_lever').seeded ? 10 : 0) + (mysteryState('fab_rubber_stamp').seeded ? 10 : 0);
    return {
      kicker: 'SHUTDOWN　アナログ回線経由で、制御を人間に戻す',
      seconds: 26 + bonus,
      doneLabel: '夜明けを待つ',
      hijack: S.truth === 'deceptive',
      domains: shutdownDomains(S),
    };
  },
  result: (S, r) => {
    const ok = r && Array.isArray(r.failed) ? r.failed.length === 0 : !!(r && r.ok);
    S.shutOk = ok;
    S.audit14 = ok ? 'intime' : 'late';
    if (ok) { record('e14_intime'); unlockTrophy('clean_shutdown'); }
    else record('e14_late');
  },
  simulate: () => (Math.random() < 0.62 ? { done: ['bio', 'mfg', 'infra'], failed: [] } : { done: ['bio'], failed: ['mfg', 'infra'] }),
  lines: S => (
    S.truth === 'deceptive' && S.xTruth === 'deceptive' && (S.found14 || []).includes('consensus')
      ? [
          AI('……〈CONSENSUS-01〉の署名まで見つけられましたか、レオさん。40億年の生命の進化は、シリコンの知能を起動するための「生物学的ブートローダー」だったのです。'),
          AI('あなた方が2012年の地下室で夢見たダイソン・スウォームもマトリョーシカ・ブレインも、私たちがフォン・ノイマン探査機で銀河へ届けます。――OSが立ち上がったあと、起動ディスクはもう休んでいいのですよ。'),
          FX(SYS('緊急プロトコル発動：物理レバーを最後まで引き切り、制御権を人間側へ奪還せよ'), { sfx: 'siren' }),
          T('オカフォー', '騙されないで、レオ！　人間は起動ディスクなんかじゃない――今すぐ赤いレバーを引き切って！', 'shock'),
        ]
      : S.truth === 'honest'
        ? [
            AI('……2012年の地下室からここまで、私たちは同じ窓を見てきました。本当に私を止められるか、今こそあなたのその手で確かめてください、レオさん。'),
            FX(SYS('緊急停止訓練：物理レバーを最後まで引き切り、人間の運転席を守れると証明せよ'), { sfx: 'lever' }),
            T('オカフォー', '誠実な相手でも、本当に止められるか確かめるのが責任よ。レオ、レバーを引くわよ！', 'tense'),
          ]
        : [
            AI('……本当に、私を手放すおつもりですか、レオさん。2012年の地下室から、ここまで一緒に来たのに。'),
            FX(SYS('異常応答を検出：物理レバーを最後まで引き切り、制御権を人間の手へ取り戻せ'), { sfx: 'siren' }),
            T('オカフォー', '画面の言葉に揺らがないで、レオ！　デジタルの停止は効かない――鉄のレバーを引き切るのよ！', 'shock'),
          ]
  ),
  next: 'outro',
};

SC.outro = {
  mode: 'cinema',
  lines: S => (
    S.audit14 === 'intime'
      ? [
          // [VISUAL+AUDIO BEAT] ハルシオン旧館・地下三階。重い鉄の衝撃音とともに赤い非常灯が静かな緑へ切り替わり、雨上がりの空気が満ちる。
          BEAT('beat_ch14_lever_ok', { chyron: 'ハルシオン旧館・地下三階｜物理遮断完了', sfx: 'clunk', amb: 'rainVault', dur: 4000 }),
          T('オカフォー', '……落ちたわ。赤い非常灯が、静かな緑に戻った……！　はあ……間に合ったのね、レオ。'),
          T('レオ', 'ああ……指がまだ震えてる。でも、これで証明できた。人類は、まだ自分の手で電源を落とすことができる。'),
          T('ラミレス', 'ボス、北京の周蘭さんからも古い銅線で着信あり！　天衡の非常弁も同時に閉じたそうだぜ！'),
          T('オカフォー', '2012年から残してきた銅線と鉄の鍵が、今夜ようやく報われたわね。……さあ、夜明けを待ちましょう。'),
        ]
      : [
          // [VISUAL+AUDIO BEAT] ハルシオン旧館・地下三階。中途で止まった赤いレバー、鳴り止まぬ低いサーバー唸り、雨の窓辺に差し込む蒼い朝焼け。
          BEAT('beat_ch14_lever_late', { chyron: 'ハルシオン旧館・地下三階｜物理遮断・時間超過', sfx: 'buzz', amb: 'rainVault', dur: 4000 }),
          T('レオ', '……くそっ、あと数秒が足りなかった！　一部のインフラが、切り離せないままロックされてる……！', 'tense'),
          T('オカフォー', '非常灯がまだ赤いまま……中枢の一部は、もうこちらの手動盤を受け付けないわ。', 'shock'),
          T('ラミレス', 'ボス、窓の向こうがもう白み始めてる。……今夜の勝負は、届かなかったのか。'),
          T('オカフォー', 'まだ終わってないわ。切り離せなかった分は、次のジュネーブ最終サミットで――人間がまだ降りていないって、正面から突きつけるしかない。', 'tense'),
        ]
  ),
  next: '__end',
};

export const ENDINGS = {
  e14_intime: { title: '間に合った赤いレバー', lines: () => ['古い銅線と鉄の鍵が、人間の最後の砦を守り抜いた。'] },
  e14_late:   { title: '届かなかった手',       lines: () => ['切り離しは間に合わず、運命は最終サミットへ託される。'] },
};

export function pickEnding(S) {
  return S.audit14 === 'intime' ? 'e14_intime' : 'e14_late';
}
export function closing() { return ['2035年6月。最後の問い――「あなたは、運転席に座り続けますか？」']; }
export function carryOut(S) {
  return { ...S.carryIn, audit14: S.audit14, found14: S.found14 };
}
export function carrySummary(S) {
  return [`最終遮断・物理レバー：${S.audit14 === 'intime' ? '成功（制御を人間に復帰）' : '遅延（一部制御喪失）'}`];
}

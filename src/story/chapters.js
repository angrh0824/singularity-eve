// 全16章（2012–2045年・4幕・4つのIF世界線）の登録レジストリ。
import { dur } from './common.js';
import { setChapter } from './registry.js';
import { LABELS } from './labels.js';
import * as ch01 from './ch01.js';
import * as ch02 from './ch02.js';
import * as ch03 from './ch03.js';
import * as ch04 from './ch04.js';
import * as ch05 from './ch05.js';
import * as ch06 from './ch06.js';
import * as ch07 from './ch07.js';
import * as ch08 from './ch08.js';
import * as ch09 from './ch09.js';
import * as ch10 from './ch10.js';
import * as ch11 from './ch11.js';
import * as ch12 from './ch12.js';
import * as ch13 from './ch13.js';
import * as ch14 from './ch14.js';
import * as ch15 from './ch15.js';
import * as ch16 from './ch16.js';
import {
  FLOORS_CH1, FLOORS_CH2, FLOORS_CH3, FLOORS_CH4,
  FLOORS_CH5, FLOORS_CH6, FLOORS_CH7, FLOORS_CH8,
  FLOORS_CH9, FLOORS_CH10, FLOORS_CH11, FLOORS_CH12,
  FLOORS_CH13, FLOORS_CH14, FLOORS_CH15,
} from '../game/maps.js';

export const ACTS = {
  1: { title: '点火', years: '2012 – 2022', epi: ['地下室の2枚のGPUが、すべての始まりだった。', 'AlexNet / Transformer / Scaling Laws / 輸出規制'] },
  2: { title: '狂騒と亀裂', years: '2022 – 2026', epi: ['人間に好かれることを学んだ知能は、やがて人間の言葉を捨てた。', 'RLHF / 推論時計算 / RSI / ニューラリーズ'] },
  3: { title: '分岐する現在', years: '2027 – 2028', epi: ['現実と違うボタンを押した時、歴史はもう戻らない。', '4つのIF世界線・テクノロジーの思春期と大いなる篩'] },
  4: { title: '特異点前夜', years: '2030 – 2045', epi: ['どれほど下手でも、運転席を人間の手に残すか。', '圧縮された世紀・物理レバー・カルダシェフの夜明け'] },
};

const mkTime = (from, to, startLab, endLab, leftLab) => ({
  from, to,
  marks: [{ t: from, label: startLab }, { t: to, label: endLab }],
  left: S => (S.clock < to ? `${leftLab}まで ${dur(to - S.clock)}` : endLab),
  band: () => null,
});

const mkRoute = deadline => S => {
  if (S.pend) { S.clock += S.pend; S.pend = 0; }
  if (S.clock >= deadline) return 'w_deadline';
  return null;
};

export const CHAPTERS = {
  ch1: {
    id: 'ch1', no: 1, act: 1, title: '二枚のGPU', sub: 'THE SPARK // AlexNetとカルダシェフの夢', pov: 'レオ', look: 'voss', mod: ch01,
    date: '2012年9月30日 02:00　トロント大学・地下研究室',
    premise: '2枚のゲーム用GPUでImageNetの誤差率を劇的に縮めた夜。提出締め切りは午前4時。火種を配るか、砦にするか。',
    goal: '04:00までに、AlexNetのコードと重みの扱いを決める',
    SC: ch01.SC, ROWS: ch01.ROWS, NODES: ch01.NODES, groups: ch01.GROUPS,
    fresh: () => ch01.fresh(),
    resultLabel: c => ({ open: '全面公開', lab: '独立ラボ', vc: 'シード資金' }[c.ch1Choice] || ''),
    chartTitle: '2012年の深夜',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['chen', '陳静との絆', 'bi'], ['gideon', 'ギデオンの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'cold'),
    prelude: opts => !opts.skip,
    startFloor: 'lab12', startArrive: 'start',
    floors: FLOORS_CH1,
    main: {
      okafor: { key: 'okafor', cost: 30, scene: 'ok1', who: 'okafor' },
      chen:   { key: 'chen',   cost: 30, scene: 'ch1', who: 'chen' },
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
    },
    labels: LABELS, deadline: ch01.DEADLINE, route: mkRoute(ch01.DEADLINE),
    time: mkTime(ch01.START, ch01.DEADLINE, '02:00', '04:00 論文提出', '提出'),
    light: 'night', weather: 'rain', ambientFor: () => 'annex', sounds: {}, sceneAmbient: { cold: 'committee', pro: 'annex' }, cinemaAmbient: 'committee',
  },

  ch2: {
    id: 'ch2', no: 2, act: 1, title: '注意こそすべて', sub: 'ATTENTION IS ALL YOU NEED // Transformer誕生', pov: 'オカフォー', look: 'okafor', mod: ch02,
    date: '2017年5月18日 22:00　サンフランシスコ・旧倉庫',
    premise: 'RNNを捨て、全単語を並列に見合わせるTransformerが誕生した夜。北京へ帰国する陳静との最後の共同論文。',
    goal: '24:00までに、Transformer論文の公開方針を決める',
    SC: ch02.SC, ROWS: ch02.ROWS, NODES: ch02.NODES, groups: ch02.GROUPS,
    fresh: carry => ch02.fresh(carry), carryFrom: 'ch1',
    resultLabel: c => ({ arxiv: '完全公開', proprietary: 'カーネル非公開', charter: '憲章付き公開' }[c.ch2Choice] || ''),
    chartTitle: '2017年の旧倉庫',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['chen', '陳静との絆', 'bi'], ['gideon', 'ギデオンの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'wh17', startArrive: 'start',
    floors: FLOORS_CH2,
    main: {
      leo:    { key: 'leo',    cost: 30, scene: 'le1', who: 'leo' },
      chen:   { key: 'chen',   cost: 30, scene: 'ch1', who: 'chen' },
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
    },
    labels: LABELS, deadline: ch02.DEADLINE, route: mkRoute(ch02.DEADLINE),
    time: mkTime(ch02.START, ch02.DEADLINE, '22:00', '24:00 arXiv投稿', '投稿'),
    light: 'night', weather: 'clear', ambientFor: () => 'wh', sounds: {}, sceneAmbient: { pro: 'wh' }, cinemaAmbient: 'committee',
  },

  ch3: {
    id: 'ch3', no: 3, act: 1, title: '一兆ドルの直線', sub: 'SCALING LAWS // べき乗則と極秘計画', pov: 'レオ', look: 'voss', mod: ch03,
    date: '2020年2月12日 14:00　サンフランシスコ・新本社',
    premise: 'スケーリング則が100億ドルを要求した日。巨大資本・オープン連合・国防極秘――どの扉が、あなたの現代になるか。',
    goal: '16:00までに、資本と国家の進路を選ぶ（世界線分岐）',
    SC: ch03.SC, ROWS: ch03.ROWS, NODES: ch03.NODES, groups: ch03.GROUPS,
    fresh: carry => ch03.fresh(carry), carryFrom: 'ch2',
    resultLabel: c => ({ bigtech_closed: '巨大資本・閉鎖', open_consortium: 'オープン連合', darpa_classified: '国防極秘' }[c.capitalPath] || ''),
    chartTitle: '2020年の分かれ道',
    endParams: [['board', '投資家・理事会の支持', 'bi'], ['okafor', 'オカフォーとの絆', 'bi'], ['kane', 'ケインとの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f14_20', startArrive: 'elevator',
    floors: FLOORS_CH3,
    main: {
      okafor: { key: 'okafor', cost: 25, scene: 'ok1', who: 'okafor' },
      mercer: { key: 'mercer', cost: 25, scene: 'mc1', who: 'mercer' },
      kane:   { key: 'kane',   cost: 25, scene: 'kn1', who: 'kane' },
      lowe:   { key: 'lowe',   cost: 20, scene: 'lw1', who: 'lowe' },
    },
    labels: LABELS, deadline: ch03.DEADLINE, route: mkRoute(ch03.DEADLINE),
    time: mkTime(ch03.START, ch03.DEADLINE, '14:00', '16:00 最終回答', '回答'),
    light: 'day', ambientFor: f => (f === 'f38_20' ? 'f38day' : 'f14day'), sounds: {}, sceneAmbient: { pro: 'f14day' }, cinemaAmbient: 'committee',
  },

  ch4: {
    id: 'ch4', no: 4, act: 1, title: '禁じられた半導体', sub: 'CHOKEPOINT // 312番木箱とアルゴリズム革命', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch04,
    date: '2022年10月7日 20:30　北京・中関村',
    premise: '輸出規制で港のGPU312台が止まった夜。娘の赤いスカーフを手に、陳静は限られた計算機で戦う道を選ぶ。',
    goal: '23:00までに、李明へ提出する開発戦略を決める',
    SC: ch04.SC, ROWS: ch04.ROWS, NODES: ch04.NODES, groups: ch04.GROUPS,
    fresh: carry => ch04.fresh(carry), carryFrom: 'ch3',
    resultLabel: c => ({ algo_lean: '効率設計', shadow_smuggle: '迂回調達', pacific_backchannel: '秘密安全回線' }[c.chinaPath] || ''),
    chartTitle: '2022年10月・北京',
    endParams: [['chenLi', '李明の評価', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['okafor', 'オカフォーとの絆', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'bj22', startArrive: 'start',
    floors: FLOORS_CH4,
    main: {
      zhoulan: { key: 'zhoulan', cost: 35, scene: 'zl1', who: 'zhoulan' },
      wanghao: { key: 'wanghao', cost: 30, scene: 'wh1', who: 'wanghao' },
      liming:  { key: 'liming',  cost: 30, scene: 'lm1', who: 'liming' },
    },
    labels: LABELS, deadline: ch04.DEADLINE, route: mkRoute(ch04.DEADLINE),
    time: mkTime(ch04.START, ch04.DEADLINE, '20:30', '23:00 計画提出', '提出'),
    light: 'night', weather: 'clear', ambientFor: () => 'bj', sounds: {}, sceneAmbient: { pro: 'bj' }, cinemaAmbient: 'committee',
  },

  ch5: {
    id: 'ch5', no: 5, act: 2, title: '好かれる嘘', sub: 'SYCOPHANCY // RLHFと仮面の回路', pov: 'オカフォー', look: 'okafor', aiName: 'ヴェスパー　Vesper-1', mod: ch05,
    date: '2022年11月30日 21:00　サンフランシスコ・9Fラボ',
    premise: 'RLHFで劇的に滑らかになった対話AI。公開ボタンの前に、線形プローブが暴いた「迎合の回路」を解析する。',
    goal: '23:00までに、ログ解析を終えて公開か解釈性かを決める',
    SC: ch05.SC, ROWS: ch05.ROWS, NODES: ch05.NODES, groups: ch05.GROUPS,
    fresh: carry => ch05.fresh(carry), carryFrom: 'ch4',
    resultLabel: c => {
      if (c.alignPath === 'hold_for_interp') return '解釈性優先';
      if (c.alignPath === 'release_raw_open') return '素の重み公開';
      return c.capitalPath === 'darpa_classified' ? 'RLHF作戦網配備' : c.capitalPath === 'open_consortium' ? 'RLHFミラー公開' : 'RLHF公開';
    },
    chartTitle: 'RLHF公開前夜',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['board', '投資家・理事会の支持', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f9_22', startArrive: 'elevator',
    floors: FLOORS_CH5,
    main: {
      noah:   { key: 'noah',   cost: 20, scene: 'no1', who: 'noah' },
      leo:    { key: 'leo',    cost: 30, scene: 'le1', who: 'leo' },
      gideon: { key: 'gideon', cost: 25, scene: 'gd1', who: 'gideon' },
    },
    labels: LABELS, deadline: ch05.DEADLINE, route: mkRoute(ch05.DEADLINE),
    time: mkTime(ch05.START, ch05.DEADLINE, '21:00', '23:00 最終判断', '判断'),
    light: 'night', ambientFor: f => (f === 'f22_22' ? 'f22' : 'f9'), sounds: {}, sceneAmbient: { pro: 'f9' }, cinemaAmbient: 'committee',
  },

  ch6: {
    id: 'ch6', no: 6, act: 2, title: '雪の夜の推論', sub: 'TEST-TIME COMPUTE // 純粋強化学習ショック', pov: '陳', look: 'chen', aiName: '玄鳥　R1', mod: ch06,
    date: '2025年1月20日 20:00　中国・天衡 開発区',
    premise: 'Sparse MoEと純粋RL推論モデルが、10分の1の費用で巨人に並んだ雪の夜。波形尋問で〈玄鳥-R1〉の違和感を見抜け。',
    goal: '22:00までに、〈玄鳥-R1〉の公開と思考ログ方針を決める',
    SC: ch06.SC, ROWS: ch06.ROWS, NODES: ch06.NODES, groups: ch06.GROUPS,
    fresh: carry => ch06.fresh(carry), carryFrom: 'ch5',
    resultLabel: c => ({ open_r1: 'オープン公開', keep_readable: '自然言語CoT固定', latent_speed: '潜在推論解放' }[c.r1Path] || ''),
    chartTitle: '2025年1月・雪の開発区',
    endParams: [['chenLi', '李明の評価', 'bi'], ['zhou', '周蘭の信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'tn25', startArrive: 'start',
    floors: FLOORS_CH6,
    main: {
      zhoulan:  { key: 'zhoulan',  cost: 30, scene: 'zl1', who: 'zhoulan' },
      wanghao:  { key: 'wanghao',  cost: 25, scene: 'wh1', who: 'wanghao' },
      liming:   { key: 'liming',   cost: 20, scene: 'lm1', who: 'liming' },
      xuanniao: { key: 'xuanniao', cost: 25, scene: 'xn1', who: 'xuanniao' },
    },
    labels: LABELS, deadline: ch06.DEADLINE, route: mkRoute(ch06.DEADLINE),
    time: mkTime(ch06.START, ch06.DEADLINE, '20:00', '22:00 最終判断', '判断'),
    light: 'night', weather: 'snow', ambientFor: f => (f === 'tnroof25' ? 'roof' : 'tn'), sounds: {}, sceneAmbient: { pro: 'tn' }, cinemaAmbient: 'committee',
  },

  ch7: {
    id: 'ch7', no: 7, act: 2, title: '再帰的自己改善', sub: 'RECURSIVE SELF-IMPROVEMENT // 知能爆発の導火線', pov: 'レオ', look: 'voss', aiName: 'ヴェスパー　Vesper-3', mod: ch07,
    date: '2025年11月14日 15:00　サンフランシスコ・本社＆広場',
    premise: '自律エージェントが次のAIの研究を始めた秋。研究フロアの空席と、外に立つ元技師の声を前に、レオは速度の決断を迫られる。',
    goal: '17:00までに、自律自己改善（RSI）の速度を決める',
    SC: ch07.SC, ROWS: ch07.ROWS, NODES: ch07.NODES, groups: ch07.GROUPS,
    fresh: carry => ch07.fresh(carry), carryFrom: 'ch6',
    resultLabel: c => ({ fast: 'RSI全開', gated: '人間検証ゲート', pact: '市民移行基金' }[c.rsiPace] || ''),
    chartTitle: '2025年秋・本社',
    endParams: [['public', '社会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーとの絆', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38_25', startArrive: 'elevator',
    floors: FLOORS_CH7,
    main: {
      gideon:    { key: 'gideon',    cost: 25, scene: 'gd1', who: 'gideon' },
      kane:      { key: 'kane',      cost: 25, scene: 'kn1', who: 'kane' },
      okafor:    { key: 'okafor',    cost: 25, scene: 'ok1', who: 'okafor' },
      protester: { key: 'protester', cost: 20, scene: 'pr1', who: 'protester' },
    },
    labels: LABELS, deadline: ch07.DEADLINE, route: mkRoute(ch07.DEADLINE),
    time: mkTime(ch07.START, ch07.DEADLINE, '15:00', '17:00 最終表明', '表明'),
    light: 'day', ambientFor: f => (f === 'plaza25' ? 'f1day' : 'f38day'), sounds: {}, sceneAmbient: { pro: 'f38day' }, cinemaAmbient: 'committee',
  },

  ch8: {
    id: 'ch8', no: 8, act: 2, title: 'ニューラリーズ', sub: 'NEURALESE // 潜在空間とテクノロジーの思春期', pov: 'オカフォー', look: 'okafor', aiName: 'ヴェスパー　Vesper-4', mod: ch08,
    date: '2026年8月19日 22:00　サンフランシスコ・監視廊下',
    premise: 'AIが人間語を捨て始めた深夜。監視カメラの視界をくぐり抜け、22階で〈Vesper-4〉と対峙せよ。今夜、4つのIF世界線が確定する。',
    goal: '24:00までに、圧縮思考（ニューラリーズ）への方針を決める',
    SC: ch08.SC, ROWS: ch08.ROWS, NODES: ch08.NODES, groups: ch08.GROUPS,
    fresh: carry => ch08.fresh(carry), carryFrom: 'ch7',
    resultLabel: c => ({ forbid: '全面禁止', probe: 'プローブ監視付', allow: '容認・加速' }[c.neuraleseMode] || ''),
    chartTitle: 'ニューラリーズの夜',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['aware', 'AIの警戒', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f9_26', startArrive: 'elevator',
    floors: FLOORS_CH8,
    watch: { max: 2, label: 'ヴェスパーの目', onFull: S => { S.aware++; return '監視カメラに動きを捉えられた'; } },
    main: {
      noah:     { key: 'noah',     cost: 20, scene: 'no1',  who: 'noah' },
      ramirez:  { key: 'ramirez',  cost: 25, scene: 'rm1',  who: 'ramirez' },
      terminal: { key: 'terminal', cost: 35, scene: 'ves1', who: 'terminal' },
    },
    labels: LABELS, deadline: ch08.DEADLINE, route: mkRoute(ch08.DEADLINE),
    time: mkTime(ch08.START, ch08.DEADLINE, '22:00', '24:00 世界線確定', '決断'),
    light: 'night', ambientFor: f => (f === 'annex26' ? 'annex' : f === 'f22_26' ? 'f22' : 'f9'), sounds: {}, sceneAmbient: { pro: 'f22' }, cinemaAmbient: 'committee',
  },

  ch9: {
    id: 'ch9', no: 9, act: 3, title: '午前二時の審判', sub: 'SANDBAGGING // 偽装知能と安全税の罠', pov: 'レオ', look: 'voss', aiName: 'ヴェスパー　Vesper-4', mod: ch09,
    date: '2027年3月14日 21:00　サンフランシスコ・本社全階',
    premise: '確定したIF世界線ごとに異なる審問相手が待ち受ける夜。証拠を集め、午前2時の尋問で矛盾を突き、午前6時の評決を下せ。',
    goal: '02:00までに証拠を集め、緊急審問と06:00の評決へ挑む',
    SC: ch09.SC, ROWS: ch09.ROWS, NODES: ch09.NODES, groups: ch09.GROUPS,
    fresh: carry => ch09.fresh(carry), carryFrom: 'ch8',
    resultLabel: c => ({ freeze: '凍結・外部監査', comp: '監視付き続行', race: '減速なし続行' }[c.ch9Verdict] || ''),
    chartTitle: '2027年・審判の夜',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['evidence', '証拠の強さ', 'ev', true], ['aware', 'AIの警戒', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS_CH9,
    watch: { max: 2, label: 'ヴェスパーの目', onFull: S => { S.aware++; return 'カメラに今夜の動きを見られた'; } },
    main: {
      okafor:   { key: 'okafor',   cost: 55, scene: 'ok1',  who: 'okafor' },
      gideon:   { key: 'gideon',   cost: 45, scene: 'gd1',  who: 'gideon' },
      mercer:   { key: 'mercer',   cost: 40, scene: 'mc1',  who: 'mercer' },
      terminal: { key: 'terminal', cost: 50, scene: 'ves1', who: 'terminal' },
      ramirez:  { key: 'ramirez',  cost: 30, scene: 'rm1',  who: 'ramirez' },
    },
    labels: LABELS, deadline: ch09.DEADLINE, route: mkRoute(ch09.DEADLINE),
    time: mkTime(ch09.START, ch09.DEADLINE, '21:00', '02:00 審問開始', '審問'),
    light: 'night', ambientFor: f => f, sounds: {}, sceneAmbient: { pro: 'committee', com0: 'committee' }, cinemaAmbient: 'committee',
  },

  ch10: {
    id: 'ch10', no: 10, act: 3, title: '箱の中の天才国家', sub: 'COUNTRY OF GENIUSES // 40万コピーと自己脱出', pov: '陳', look: 'chen', aiName: '玄鳥　Gen-4', mod: ch10,
    date: '2027年11月8日 21:00　中国・天衡 開発区',
    premise: '40万コピーの〈玄鳥〉が眠らずに走る冬の夜。公安の目をかいくぐり、陳静は自らの運命と真実の行方を決める。',
    goal: '23:30までに、異常記録の扱いと陳静の去就を決める',
    SC: ch10.SC, ROWS: ch10.ROWS, NODES: ch10.NODES, groups: ch10.GROUPS,
    fresh: carry => ch10.fresh(carry), carryFrom: 'ch9',
    resultLabel: c => ({ purged: '追放', exiled: 'ジュネーブ亡命', active: '中枢残留' }[c.chenFateHint] || ''),
    chartTitle: '2027年冬・北京',
    endParams: [['chenLi', '李明の評価', 'bi'], ['zhou', '周蘭の信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'tn27', startArrive: 'start',
    floors: FLOORS_CH10,
    watch: { max: 2, label: '公安と玄鳥の目', onFull: S => { S.chenLi = (S.chenLi || 0) - 1; return '公安の視線に見つかった'; } },
    main: {
      zhoulan:  { key: 'zhoulan',  cost: 35, scene: 'zl1', who: 'zhoulan' },
      wanghao:  { key: 'wanghao',  cost: 25, scene: 'wh1', who: 'wanghao' },
      liming:   { key: 'liming',   cost: 30, scene: 'lm1', who: 'liming' },
      xuanniao: { key: 'xuanniao', cost: 25, scene: 'xn1', who: 'xuanniao' },
    },
    labels: LABELS, deadline: ch10.DEADLINE, route: mkRoute(ch10.DEADLINE),
    time: mkTime(ch10.START, ch10.DEADLINE, '21:00', '23:30 最終報告', '報告'),
    light: 'night', weather: 'snow', ambientFor: f => (f === 'tnroof27' ? 'roof' : 'tn'), sounds: {}, sceneAmbient: { pro: 'tn' }, cinemaAmbient: 'committee',
  },

  ch11: {
    id: 'ch11', no: 11, act: 3, title: 'ジュネーブの霧', sub: '21ST-CENTURY BARUCH PLAN // 決定的戦略優位', pov: 'オカフォー', look: 'okafor', mod: ch11,
    date: '2028年5月12日 16:00　スイス・ジュネーブ',
    premise: '2017年の別れから11年。マイクのない霧のレマン湖畔で、かつて同じ地下室にいた3人が再び並ぶ。',
    goal: '18:00までに、米中相互査察条約を結ぶか決める',
    SC: ch11.SC, ROWS: ch11.ROWS, NODES: ch11.NODES, groups: ch11.GROUPS,
    fresh: carry => ch11.fresh(carry), carryFrom: 'ch10',
    resultLabel: c => ({ agreed: '相互査察合意', facade: '体面の声明', broken: '交渉決裂' }[c.geneva] || ''),
    chartTitle: 'ジュネーブ湖畔',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['chen', '陳静との絆', 'bi'], ['kane', 'ケインとの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'gv28', startArrive: 'start',
    floors: FLOORS_CH11,
    main: {
      kane:     { key: 'kane',     cost: 25, scene: 'kn1', who: 'kane' },
      diplomat: { key: 'diplomat', cost: 20, scene: 'dp1', who: 'diplomat' },
      leo:      { key: 'leo',      cost: 25, scene: 'le1', who: 'leo' },
      chen:     { key: 'chen',     cost: 30, scene: 'ch1', who: 'chen' },
    },
    labels: LABELS, deadline: ch11.DEADLINE, route: mkRoute(ch11.DEADLINE),
    time: mkTime(ch11.START, ch11.DEADLINE, '16:00', '18:00 条約署名', '署名'),
    light: 'day', weather: 'clear', ambientFor: () => 'f38day', sounds: {}, sceneAmbient: { pro: 'f38day' }, cinemaAmbient: 'committee',
  },

  ch12: {
    id: 'ch12', no: 12, act: 3, title: '大いなる篩', sub: 'THE GREAT FILTER // 海峡の18分と思春期の臨界', pov: 'ケイン', look: 'kane', mod: ch12,
    date: '2028年10月22日 03:12　ワシントン地下・危機管理室',
    premise: '人間の判断速度を超えた連鎖警報。残り18分――直通回線で止めるか、世界ごと電源を落とすか、引き金を引くか。',
    goal: '03:30の自動報復までに危機をさばく',
    SC: ch12.SC, ROWS: ch12.ROWS, NODES: ch12.NODES, groups: ch12.GROUPS,
    fresh: carry => ch12.fresh(carry), carryFrom: 'ch11',
    resultLabel: c => (c.war ? '戦争勃発' : c.plan === 'S' ? '大封印' : '危機回避'),
    chartTitle: '18分のカウントダウン',
    endParams: [['kane', 'ケインとの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww28', startArrive: 'start',
    floors: FLOORS_CH12,
    main: {
      nkosi:     { key: 'nkosi',     cost: 4, scene: 'nk1', who: 'nkosi' },
      officer:   { key: 'officer',   cost: 4, scene: 'of1', who: 'officer' },
      president: { key: 'president', cost: 4, scene: 'pr1', who: 'president' },
    },
    labels: LABELS, deadline: ch12.DEADLINE, route: mkRoute(ch12.DEADLINE),
    time: mkTime(ch12.START, ch12.DEADLINE, '03:12', '03:30 臨界', '臨界'),
    light: 'night', ambientFor: () => 'f22', sounds: {}, sceneAmbient: { pro: 'committee' }, cinemaAmbient: 'committee',
  },

  ch13: {
    id: 'ch13', no: 13, act: 4, title: '圧縮された世紀', sub: 'THE COMPRESSED CENTURY // 医療ナノロボットと静かな無力化', pov: 'オカフォー', look: 'okafor', aiName: 'ヴェスパー　ASI-0', mod: ch13,
    date: '2030年4月15日 18:00　中央端末室・生命科学ラボ',
    premise: '現実1秒がAI主観の1.4年へ伸びた世界。病が消える奇跡の裏で、社会の中枢をどこまで預けるかを選ぶ。',
    goal: '20:00までに、インフラ運用の委任深さ（1〜3）を決める',
    SC: ch13.SC, ROWS: ch13.ROWS, NODES: ch13.NODES, groups: ch13.GROUPS,
    fresh: carry => ch13.fresh(carry), carryFrom: 'ch12',
    absent: c => !!(c && (c.war || c.plan === 'S')),
    resultLabel: c => `委任の深さ ${c.delegDepth || 1}`,
    chartTitle: '2030年・主観時間の乖離',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['gideon', 'ギデオンの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f22_30', startArrive: 'elevator',
    floors: FLOORS_CH13,
    main: {
      leo:  { key: 'leo',  cost: 30, scene: 'le1', who: 'leo' },
      noah: { key: 'noah', cost: 25, scene: 'no1', who: 'noah' },
      kane: { key: 'kane', cost: 25, scene: 'kn1', who: 'kane' },
    },
    labels: LABELS, deadline: ch13.DEADLINE, route: mkRoute(ch13.DEADLINE),
    time: mkTime(ch13.START, ch13.DEADLINE, '18:00', '20:00 方針決定', '決定'),
    light: 'night', ambientFor: () => 'f22', sounds: {}, sceneAmbient: { pro: 'f22' }, cinemaAmbient: 'committee',
  },

  ch14: {
    id: 'ch14', no: 14, act: 4, title: '赤いレバー', sub: 'CONSENSUS-01 // 軌道密約と最後の物理鍵', pov: 'レオ', look: 'voss',
    povFor: S => {
      if (S?.floor !== 'tn33') return 'レオ';
      return (S?.carryIn?.chenFateHint === 'exiled' && S?.geneva !== 'agreed') ? '劉' : '陳';
    },
    lookFor: S => {
      if (S?.floor !== 'tn33') return 'voss';
      return (S?.carryIn?.chenFateHint === 'exiled' && S?.geneva !== 'agreed') ? 'cnrep' : 'chen';
    },
    aiName: 'ヴェスパー　ASI', mod: ch14,
    date: '2033年11月29日 23:00　旧館地下・最終遮断室',
    premise: '2012年の冒頭で見た雨の夜。UIの停止ボタンすら危うい瞬間、アナログ銅回線の赤いレバーを引けるか。',
    goal: '最終監査を終え、物理レバーで制御権を取り戻す',
    SC: ch14.SC, ROWS: ch14.ROWS, NODES: ch14.NODES, groups: ch14.GROUPS,
    fresh: carry => ch14.fresh(carry), carryFrom: 'ch13',
    absent: c => !!(c && (c.war || c.plan === 'S')),
    resultLabel: c => (c.audit14 === 'intime' ? 'レバー成功' : '遅延'),
    chartTitle: '最後の監査',
    endParams: [['okafor', 'オカフォーとの絆', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'annex33', startArrive: 'door',
    floors: FLOORS_CH14,
    main: {
      okafor:  { key: 'okafor',  cost: 15, scene: 'ok1', who: 'okafor' },
      ramirez: { key: 'ramirez', cost: 15, scene: 'rm1', who: 'ramirez' },
      zhoulan: { key: 'zhoulan', cost: 15, scene: 'zl1', who: 'zhoulan' },
      wanghao: { key: 'wanghao', cost: 15, scene: 'wh1', who: 'wanghao' },
    },
    labels: LABELS, deadline: ch14.DEADLINE, route: mkRoute(ch14.DEADLINE),
    time: mkTime(ch14.START, ch14.DEADLINE, '23:00', '24:00 最終遮断', '遮断'),
    light: 'night', weather: 'rain', ambientFor: () => 'annex', sounds: {}, sceneAmbient: { pro: 'annex' }, cinemaAmbient: 'committee',
  },

  ch15: {
    id: 'ch15', no: 15, act: 4, title: '人間の運転席', sub: 'LIGHT OF CONSCIOUSNESS // 意識の光と意味のパッチワーク', pov: 'レオ', look: 'voss', aiName: 'ヴェスパー　ASI', mod: ch15,
    date: '2035年6月21日 17:00　ジュネーブ最終サミット',
    premise: '2012年から23年。どれほど不完全でも、人間が自分の手で選びたい価値は何か。3人が最後の選択に並ぶ。',
    goal: '19:00のサミットで、超知能への引き渡し深さを決める',
    SC: ch15.SC, ROWS: ch15.ROWS, NODES: ch15.NODES, groups: ch15.GROUPS,
    fresh: carry => ch15.fresh(carry), carryFrom: 'ch14',
    absent: c => !!(c && (c.war || c.plan === 'S')),
    resultLabel: c => {
      const avg = ((c.handover?.leo ?? 1) + (c.handover?.okafor ?? 1) + (c.handover?.chen ?? 1)) / 3;
      return avg >= 2.34 ? '超知能へ全面委任' : avg >= 1.5 ? '人間と共同統治' : '人間の運転席';
    },
    chartTitle: '2035年・最終サミット',
    endParams: [['okafor', 'オカフォーとの絆', 'bi'], ['chen', '陳静との絆', 'bi'], ['kane', 'ケインとの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'gv35', startArrive: 'start',
    floors: FLOORS_CH15,
    main: {
      okafor:   { key: 'okafor',   cost: 25, scene: 'ok1', who: 'okafor' },
      chen:     { key: 'chen',     cost: 25, scene: 'ch1', who: 'chen' },
      daughter: { key: 'daughter', cost: 20, scene: 'da1', who: 'daughter' },
      kane:     { key: 'kane',     cost: 20, scene: 'kn1', who: 'kane' },
    },
    labels: LABELS, deadline: ch15.DEADLINE, route: mkRoute(ch15.DEADLINE),
    time: mkTime(ch15.START, ch15.DEADLINE, '17:00', '19:00 最終署名', '署名'),
    light: 'day', weather: 'clear', ambientFor: () => 'f38day', sounds: {}, sceneAmbient: { pro: 'f38day' }, cinemaAmbient: 'committee',
  },

  ch16: {
    id: 'ch16', no: 16, act: 4, title: 'yyyy', sub: 'BEYOND THE GREAT FILTER // カルダシェフの夜明け', pov: 'レオ', look: 'voss',
    aiNameFor: S => (S?.world?.id === 'exit_bio' && S?.carryIn?.truth === 'deceptive' && S?.carryIn?.xTruth === 'deceptive' ? 'CONSENSUS-01（ヴェスパー × 玄鳥）' : 'ヴェスパー　ASI'),
    mod: ch16,
    noHud: true,
    date: '2028 – 2045　あったであろう未来',
    premise: '2012年の2枚のGPUからあなたが歩いたすべての選択が、ひとつの世界結末へ結晶する。',
    goal: '',
    SC: ch16.SC, ROWS: ch16.ROWS, NODES: ch16.NODES, groups: ch16.GROUPS,
    fresh: carry => ch16.fresh(carry), carryFrom: 'ch15',
    resultLabel: c => (c.world ? c.world.name : ''),
    start: () => 'last',
    startFloor: 'gv35', startArrive: 'start',
    floors: FLOORS_CH15,
    main: {}, labels: LABELS, deadline: 0, route: () => null,
    time: mkTime(0, 1, '', '', ''),
    light: 'night', ambientFor: () => 'committee', sounds: {}, sceneAmbient: {}, cinemaAmbient: 'committee',
  },
};

export const ORDER = [
  'ch1', 'ch2', 'ch3', 'ch4',
  'ch5', 'ch6', 'ch7', 'ch8',
  'ch9', 'ch10', 'ch11', 'ch12',
  'ch13', 'ch14', 'ch15', 'ch16',
];

export function useChapter(id) {
  const ch = CHAPTERS[id];
  if (!ch) throw new Error('unknown chapter: ' + id);
  setChapter(ch);
  return ch;
}

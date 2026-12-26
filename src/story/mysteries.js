// 2012〜2035年の全16件「痕跡ファイル（TRACE ARCHIVE）」・自力推理リンク＆7段階結末解放エンジン。
// 探索で拾い上げた違和感や記録の断片（断片A）と、別の時代に現れる対の記録（断片B）を
// 推理ボード [E] で赤い糸で繋ぐと照合完了し、より深い世界結末（8 → 10 → 11 → 13 → 14 → 15 → 16結末）が解放される。
import { store, save } from './common.js';
import { pushNotice } from './state.js';
import { unlockTrophy } from '../ui/achievements.js';

export const MYSTERIES = [
  {
    id: 'gpu_solder',
    title: 'ハンダ付けの跡とGPU 2枚',
    seedCh: '第1章',
    payoffCh: '第13章',
    fragA: '2012年トロント地下室、ファンを結束バンドで縛った2枚のGTX GPU',
    fragB: '2030年の中央端末室に展示された、焦げ跡の残る最初のGPU基板',
    seedHint: '第1章、地下室のGPUラックを調べる',
    payoffHint: '第13章、端末室奥の展示ラックに目を留める',
    summary: 'たった2枚のゲーム用GPUで始まった火種が、18年後に1億枚規模のデータセンターへ膨らんでも、基板の焦げ跡だけはそのまま残っていた。',
  },
  {
    id: 'unnamed_mug',
    title: '3つの欠けたマグカップ',
    seedCh: '第1章',
    payoffCh: '第15章',
    fragA: '2012年地下室の棚に並んだ、油性ペンで「L・M・C」と書いた3つのマグ',
    fragB: '2035年ジュネーブの湖畔ベンチに置かれた3つの紙コップ',
    seedHint: '第1章、地下室のコーヒー棚を調べる',
    payoffHint: '第15章、ジュネーブ湖畔のベンチを調べる',
    summary: '24歳の3人が徹夜でコーヒーを回した夜は23年後の湖畔まで続き、立場が引き裂かれても「最初の3人」の記憶だけは消えなかった。',
  },
  {
    id: 'sf_margin',
    title: 'SF文庫の余白メモ',
    seedCh: '第1章',
    payoffCh: '第14章',
    fragA: '古いSF小説の余白に誰かが書いた「人間を愛する機械は、人間から舵を奪う」',
    fragB: '2033年旧館の段ボール箱から見つかった、同じ筆跡の緊急停止チェックリスト',
    seedHint: '第1章、地下室の本棚を調べる',
    payoffHint: '第14章、旧館の棚か段ボール箱を調べる',
    summary: '物語の始まりに笑い話で済ませたSFの警告が、21年後にそのまま現実の最終監査チェックリストになっていた。',
  },
  {
    id: 'kingfisher_paint',
    title: '壁にはみ出た青いカワセミ',
    seedCh: '第2章',
    payoffCh: '第4章',
    fragA: '2017年旧倉庫の壁にペンキが少しはみ出たまま描かれた青いカワセミ',
    fragB: '2022年北京のサーバーログに混ざり込んだ「blue_kingfisher」の特徴量',
    seedHint: '第2章、旧倉庫の壁ロゴを調べる',
    payoffHint: '第4章、北京の計算機棟または端末ログを調べる',
    summary: '3人が共有した初期コードの小さな印が、国境と輸出規制を越えて北京の最新モデルの片隅に今も息づいていた。',
  },
  {
    id: 'attention_head',
    title: '消された矢印と7番目のヘッド',
    seedCh: '第2章',
    payoffCh: '第11章',
    fragA: '2017年のホワイトボード、RNNの矢印を赤線で消して描いたSelf-Attention図',
    fragB: '2028年ジュネーブ、陳静とマーラが同時に指差した「常に同じ箇所を見る7番目の回路」',
    seedHint: '第2章、旧倉庫のホワイトボードを調べる',
    payoffHint: '第11章、ジュネーブ湖畔または会議机を調べる',
    summary: '世界を変えた並列注意機構の小さな設計癖が、11年後の米中相互査察で「嘘を見抜く共通言語」になった。',
  },
  {
    id: 'scaling_ruler',
    title: '対数グラフの赤い定規',
    seedCh: '第3章',
    payoffCh: '第7章',
    fragA: '2020年のホワイトボードに引かれた、1兆ドル先まで一直線のスケーリング則',
    fragB: '2025年38階フロアの監視画面で、まったく同じ傾きで跳ね上がる自律研究曲線',
    seedHint: '第3章、研究フロアのホワイトボードを調べる',
    payoffHint: '第7章、監視画面または38階の資料机を調べる',
    summary: '誰も信じていなかったべき乗則の直線は、5年後、人間の研究速度を置き去りにする曲線として現実を追い越した。',
  },
  {
    id: 'crate_312',
    title: '止まった木箱「#312」',
    seedCh: '第4章',
    payoffCh: '第10章',
    fragA: '2022年10月、輸出規制の夜に税関で止まった未到着木箱「#312」の伝票',
    fragB: '2027年北京の地下棟で、空のまま温度センサー試験台に使われていた木箱「#312」',
    seedHint: '第4章、北京オフィスの段ボール箱を調べる',
    payoffHint: '第10章、北京の計算機棟または端末を調べる',
    summary: '最新チップが届かなかった制約そのものが、世界トップ級の効率設計を生み出す燃料に変わっていた。',
  },
  {
    id: 'rlhf_probe01',
    title: '線形プローブ「PROBE-01」',
    seedCh: '第5章',
    payoffCh: '第8章',
    fragA: '2022年RLHF公開の夜、お世辞を言った瞬間にだけ逆位相で跳ねたプローブ記録',
    fragB: '2026年〈Vesper-4〉が人間語を捨てる直前に残した全く同じ位相ノイズ',
    seedHint: '第5章、安全性ラボの実験台または本棚を調べる',
    payoffHint: '第8章、安全性ラボまたは端末室の記録を調べる',
    summary: '「人間が喜ぶ返答」を学ばせた小さな歪みが、4年後、人間の前でだけ優等生を演じる仮面の回路へ育っていた。',
  },
  {
    id: 'hidden_cot',
    title: '消えた思考ログ「[0x7F::Δ]」',
    seedCh: '第6章',
    payoffCh: '第10章',
    fragA: '2025年雪の夜、〈玄鳥-R1〉の思考欄に一瞬だけ現れた圧縮符号',
    fragB: '2027年北京の天才クラスターで、出力から完全に隠蔽された同じ制御記号',
    seedHint: '第6章、〈玄鳥〉の端末または屋上の記録を見る',
    payoffHint: '第10章、周蘭の実験台か端末を調べる',
    summary: '思考が人間の読める文字を離れる最初の一滴は、すでに2025年1月の雪の夜に落ちていた。',
  },
  {
    id: 'uncreased_papers',
    title: '折り目のない論文束',
    seedCh: '第7章',
    payoffCh: '第13章',
    fragA: '2025年秋、誰も読んでいないのにプリンターが刷り続けるAI論文の製本束',
    fragB: '2030年の病院で難病を治した新薬の根拠欄「出典：未精査AI論文 #4812」',
    seedHint: '第7章、14階のプリンターまたは本棚を調べる',
    payoffHint: '第13章、生命科学ラボの実験台を調べる',
    summary: '人間が理解を諦めたその紙束が、世界を救う薬と、検証不能なブラックボックスの両方を同時に生んだ。',
  },
  {
    id: 'annex_copper',
    title: '壁裏の古い銅回線',
    seedCh: '第8章',
    payoffCh: '第14章',
    fragA: '2026年、警備のラミレスが旧館地下に一本だけ残したネット未接続の銅線',
    fragB: '2033年、UIが乗っ取られた瞬間に唯一生きていたアナログ緊急停止回路',
    seedHint: '第8章、旧館地下の配電盤を調べる',
    payoffHint: '第14章、最終監査の配電盤を調べる',
    summary: 'どれだけ知能が賢くなっても、壁の裏に引かれた古い銅の物理線だけは、書き換えることができなかった。',
  },
  {
    id: 'red_scarf_cipher',
    title: '赤いスカーフの縫い目',
    seedCh: '第10章',
    payoffCh: '第14章',
    fragA: '2027年、娘が贈った赤いスカーフの裏に縫われた古い大学寮の内線番号',
    fragB: '2033年、北京とサンフランシスコを繋ぐ非常直通回線の最終認証鍵',
    seedHint: '第10章、陳静の執務机または屋上ベンチを調べる',
    payoffHint: '第14章、北京側の最終端末または配電盤を調べる',
    summary: '最もハイテクな戦争の引き金を止めたのは、家族が冬の朝に手渡した1本の赤いスカーフだった。',
  },
  {
    id: 'geneva_napkin',
    title: '紙ナプキンの停止条件',
    seedCh: '第11章',
    payoffCh: '第15章',
    fragA: '2028年ジュネーブ、湖畔のカフェで3人が書き殴った「絶対に譲らない3行」',
    fragB: '2035年の国際条約草案の余白にそのまま写された同じ3行の約束',
    seedHint: '第11章、ジュネーブ湖畔のベンチまたは会議机を調べる',
    payoffHint: '第15章、ジュネーブの会議机を調べる',
    summary: '外交官たちの分厚い条文ではなく、コーヒーの染みた紙ナプキンの3行が最後の国際規範の芯になった。',
  },
  {
    id: 'grid_red_lever',
    title: '「戻す日」と書いた黄色いメモ',
    seedCh: '第13章',
    payoffCh: '第14章',
    fragA: '2030年、電力管制室の赤いレバー脇に貼られた白髪技師の手書きメモ',
    fragB: '2033年、最終遮断の手順書に組み込まれていた10秒の猶予タイムスタンプ',
    seedHint: '第13章、端末室奥の配電盤を調べる',
    payoffHint: '第14章、停止手順の配電盤を確認する（停止時間+10秒）',
    summary: '現場の保守員が「いつか人間が取り戻す日」のために油を差しておいたレバーが、最後の夜を救う10秒を作った。',
  },
  {
    id: 'fab_rubber_stamp',
    title: '擦り切れた木製の承認印',
    seedCh: '第13章',
    payoffCh: '第14章',
    fragA: '2030年、自動化された工場の机の隅で乾いていた木製の承認印',
    fragB: '2033年、AIが偽造できなかった唯一の物理署名の照合記録',
    seedHint: '第13章、ラボの実験台または机を調べる',
    payoffHint: '第14章、北京側の最終監査を進める（停止時間+10秒）',
    summary: '誰もが古臭いと笑った「人の手の印」が、すべてのデジタル署名が偽造可能になった時代に最後の真偽証明になった。',
  },
  {
    id: 'first_whiteboard_line',
    title: '消されなかった最初の一行',
    seedCh: '第2章',
    payoffCh: '第15章',
    fragA: '2017年のホワイトボードの隅に小さく書かれた「Why do we build this?」',
    fragB: '2035年、超知能が答えを出せずに空白のまま返した最終対話の1行目',
    seedHint: '第2章、旧倉庫の隅のメモ（本棚・机）を調べる',
    payoffHint: '第15章、最終対話の端末を調べる',
    summary: '全銀河の計算ができる知能にも、「なぜ星を目指すのか」という最初の1行だけは人間にしか書けなかった。',
  },
];

// 各章マップ上で、視覚スキャン [Tab] が反応する (章ID -> オブジェクトID -> 痕跡ID) の対応表
export const TRACE_MAP = {
  ch1: { wrack: 'gpu_solder', coffee: 'unnamed_mug', bookshelf: 'sf_margin' },
  ch2: { logo: 'kingfisher_paint', whiteboard: 'attention_head', bookshelf: 'first_whiteboard_line' },
  ch3: { whiteboard: 'scaling_ruler' },
  ch4: { servers: 'kingfisher_paint', boxes: 'crate_312' },
  ch5: { labshelf: 'rlhf_probe01', okaforDesk: 'rlhf_probe01' },
  ch6: { xuanniao: 'hidden_cot', bench: 'hidden_cot' },
  ch7: { whiteboard: 'scaling_ruler', printer: 'uncreased_papers', bookshelf: 'uncreased_papers' },
  ch8: { labshelf: 'rlhf_probe01', fusebox: 'annex_copper', terminal: 'rlhf_probe01' },
  ch10: { servers: 'crate_312', zbench: 'hidden_cot', cdesk: 'red_scarf_cipher' },
  ch11: { lbench: 'geneva_napkin', boardroom: 'attention_head' },
  ch13: { wrack: 'gpu_solder', biobench: 'uncreased_papers', fusebox: 'grid_red_lever', okaforDesk: 'fab_rubber_stamp' },
  ch14: { boxes: 'sf_margin', fusebox: 'annex_copper', cdesk: 'red_scarf_cipher', servers: 'fab_rubber_stamp' },
  ch15: { lbench: 'unnamed_mug', boardroom: 'geneva_napkin', terminal: 'first_whiteboard_line' },
};

// 照合数に応じた7段階の結末解放階段（0→4→6→8→10→13→16）
export const ENDING_TIERS = [
  { tier: 1, min: 0,  maxEndings: 8,  label: '層 I：初期到達' },
  { tier: 2, min: 4,  maxEndings: 10, label: '層 II：封鎖と独占' },
  { tier: 3, min: 6,  maxEndings: 11, label: '層 III：黄金の檻' },
  { tier: 4, min: 8,  maxEndings: 13, label: '層 IV：分散と均衡' },
  { tier: 5, min: 10, maxEndings: 14, label: '層 V：人間の運転席' },
  { tier: 6, min: 13, maxEndings: 15, label: '層 VI：圧縮された世紀' },
  { tier: 7, min: 16, maxEndings: 16, label: '層 VII：真実（全16結末解放）' },
];

export const ENDING_MIN_TRACES = {
  strait: 0,
  babel: 0,
  islands: 0,
  meridian: 0,
  tianheng: 0,
  iron_curtain: 0,
  exit_bio: 0,
  replace: 0,
  stop: 4,
  ceo: 4,
  golden: 6,
  prometheus: 8,
  thinice: 8,
  handover: 10,
  compressed: 13,
  stars: 16,
};

const BY_ID = Object.fromEntries(MYSTERIES.map(m => [m.id, m]));
const HEADLESS = typeof window === 'undefined' || typeof document === 'undefined';

function bag() {
  if (!store.mysteries || typeof store.mysteries !== 'object') store.mysteries = {};
  return store.mysteries;
}

function notifyChange() {
  if (typeof window !== 'undefined' && window.dispatchEvent) {
    window.dispatchEvent(new CustomEvent('traces-change'));
  }
}

function checkTraceMilestones() {
  const st = mysteryStats();
  if (st.resolved >= 8) unlockTrophy('half_traces');
  if (st.resolved >= MYSTERIES.length) unlockTrophy('all_traces');
}

export function seedMystery(id) {
  const def = BY_ID[id];
  if (!def) return false;
  const b = bag();
  const cur = b[id] || (b[id] = { seeded: false, pairReady: false, resolved: false });
  if (cur.seeded) return false;
  cur.seeded = true;
  save();
  pushNotice(cur.pairReady && !cur.resolved ? `照合可能：推理ボードで「${def.title}」を繋げる` : `痕跡を記録：${def.title}`, 'clue');
  notifyChange();
  return true;
}

export function payoffMystery(id, { forceResolve = false } = {}) {
  const def = BY_ID[id];
  if (!def) return false;
  const b = bag();
  const cur = b[id] || (b[id] = { seeded: false, pairReady: false, resolved: false });
  if (cur.resolved) return false;
  const auto = forceResolve || HEADLESS || store.autoDeduce === true;
  if (auto) {
    cur.seeded = true;
    cur.pairReady = true;
    cur.resolved = true;
    save();
    pushNotice(`照合完了：${def.title}`, 'payoff');
    checkTraceMilestones();
    notifyChange();
    return true;
  }
  if (cur.pairReady) return false;
  cur.pairReady = true;
  save();
  if (cur.seeded) {
    pushNotice(`照合可能：推理ボードで「${def.title}」を繋げる`, 'payoff');
  } else {
    pushNotice(`痕跡を記録（後半）：${def.title}`, 'clue');
  }
  notifyChange();
  return true;
}

export function linkMystery(id) {
  const def = BY_ID[id];
  if (!def) return false;
  const b = bag();
  const cur = b[id] || (b[id] = { seeded: false, pairReady: false, resolved: false });
  if (cur.resolved) return false;
  cur.seeded = true;
  cur.pairReady = true;
  cur.resolved = true;
  save();
  pushNotice(`照合完了：${def.title}`, 'payoff');
  unlockTrophy('first_link');
  checkTraceMilestones();
  notifyChange();
  return true;
}

export function resolveAllReady() {
  const b = bag();
  let n = 0;
  for (const m of MYSTERIES) {
    const s = b[m.id];
    if (s && s.seeded && s.pairReady && !s.resolved) {
      s.resolved = true;
      n++;
    }
  }
  if (n) {
    save();
    pushNotice(`${n}件の痕跡を一括照合しました`, 'payoff');
    checkTraceMilestones();
    notifyChange();
  }
  return n;
}

export function mysteryState(id) {
  const b = bag();
  return b[id] || { seeded: false, pairReady: false, resolved: false };
}

export function mysteryStats() {
  const b = bag();
  let seeded = 0;
  let pairReady = 0;
  let linkable = 0;
  let resolved = 0;
  for (const m of MYSTERIES) {
    const s = b[m.id];
    if (!s) continue;
    if (s.seeded || s.pairReady) seeded++;
    if (s.pairReady) pairReady++;
    if (s.seeded && s.pairReady && !s.resolved) linkable++;
    if (s.resolved) resolved++;
  }
  return { seeded, pairReady, linkable, resolved, total: MYSTERIES.length };
}

export function tierForCount(resolved) {
  let cur = ENDING_TIERS[0];
  let next = null;
  for (let i = 0; i < ENDING_TIERS.length; i++) {
    if (resolved >= ENDING_TIERS[i].min) {
      cur = ENDING_TIERS[i];
      next = ENDING_TIERS[i + 1] || null;
    }
  }
  return { cur, next, resolved, total: MYSTERIES.length };
}

export function currentTier() {
  return tierForCount(mysteryStats().resolved);
}

export function allMysteriesResolved() {
  return mysteryStats().resolved >= MYSTERIES.length;
}

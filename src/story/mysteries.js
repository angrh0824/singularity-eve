// 現場探索の「痕跡ファイル（TRACE ARCHIVE）」・自力推理リンク＆6段階結末解放エンジン。
// 全5幕・全30章のマップ上に散らばる18件の物理的な違和感・記録・言葉の断片を発見（seed）し、
// 対になる断片（pairReady）を集めて推理ボードで赤い糸を繋ぐ（または自動照合する）ことで
// 歴史の奥に隠された分岐と結末が段階的に開かれる（10 → 12 → 15 → 17 → 18 → 19結末）。
import { store, save } from './common.js';
import { pushNotice } from './state.js';
import { unlockTrophy } from '../ui/achievements.js';

export const MYSTERIES = [
  /* ===== 第1〜3幕で照合可能（12件） ===== */
  {
    id: 'kingfisher',
    title: '倉庫の壁の青い鳥',
    seedCh: '第1章 / 第9章',
    payoffCh: '第14章',
    fragA: '旧倉庫の壁にペンキがはみ出たまま描かれた青いカワセミ',
    fragB: '中国発の匿名論文巻末「最初の記憶：壁の青い鳥の絵」',
    seedHint: '創業時の旧倉庫の壁絵、または雪の夜の隔離ラックを調べる',
    payoffHint: '第14章、38階CEO室の机に積まれた匿名論文の巻末まで目を通す',
    summary: '倉庫の壁にペンキがはみ出たまま描かれたカワセミの記憶が、盗まれたVesper-2を経て太平洋の向こうの論文へ刻まれていた。',
  },
  {
    id: 'unnamed_mug',
    title: '名前のない白いマグカップ',
    seedCh: '第1章',
    payoffCh: '第4章 / 第5章',
    fragA: '給湯棚の端に置かれた、誰の名前も書かれていない白いマグ',
    fragB: '冬に細い字で書き込まれた「M.O.」と、私物ゼロのオカフォーの机',
    seedHint: '第1章、旧倉庫の給湯スペースに並ぶ80個のマグカップを調べる',
    payoffHint: '第4章の給湯コーナー、または第5章・新本社9階のオカフォーの机を調べる',
    summary: '次に入る誰かのために置かれていた白いマグカップ。細い字で「M.O.」と書き込まれるか、空のまま残るかで会社の未来が変わった。',
  },
  {
    id: 'verify_question',
    title: '「確かめ方は？」の走り書き',
    seedCh: '第1章',
    payoffCh: '第15章 / 第16章 / 第28章',
    fragA: '「人間並みのAI 2027？」の下に別の筆跡で殴り書きされた「確かめ方は？」',
    fragB: '3年後の机で三度なぞられた「確かめ方は？」とワシントンの「誰が止めるか」',
    seedHint: '第1章、旧倉庫のホワイトボードに書かれた2つの筆跡を調べる',
    payoffHint: '第15章・委員会翌朝のCEO室の机、または第16章ワシントンのンコシの机を調べる',
    summary: '「人間並みのAI 2027？」の下に殴り書きされた「確かめ方は？」。その問いは3年後、ワシントンのメモ帳で「誰が止めるか」へ姿を変えた。',
  },
  {
    id: 'idk_count',
    title: '「分からない」の二重丸',
    seedCh: '第2章',
    payoffCh: '第6章 / 第13章',
    fragA: '北京の検証紙に赤ペンで二重丸された「『分からない』と答えた回数：3」',
    fragB: '開発区へ丸ごと運ばれた検証束と、2年後に山積みになった玄鳥の異常ログ',
    seedHint: '第2章・北京の天衡本社で、周蘭チームの机に積まれた検証紙を調べる',
    payoffHint: '第6章または第13章、巨大開発区の周蘭の実験台を調べる',
    summary: '「『分からない』と答えた回数：3」に引かれた二重丸。素直に限界を言えた初期の玄鳥と、異常ログが山積みになる2年後の落差を物語る。',
  },
  {
    id: 'ten_fans',
    title: '10台の扇風機と消えた隔離ラック',
    seedCh: '第2章',
    payoffCh: '第6章 / 第13章',
    fragA: '扇風機10台で冷やした旧ラックと、王浩が手書き番号を振った312枚の試作基板',
    fragB: '扇風機不要の国家計算機棟と、2月の直後に忽然と撤去された端の隔離ラック',
    seedHint: '第2章、北京本社の技術者や王浩の試作基板を調べる',
    payoffHint: '第6章または第13章、開発区の計算機サーバー列を調べる',
    summary: '10台の扇風機で冷やしていた312枚の試作基板は、わずか2年で国家規模の計算機棟へ膨れ上がり、端にあった隔離ラックは跡形もなく消えた。',
  },
  {
    id: 'sleep_memo',
    title: '「眠れるうちに、眠っておけ」',
    seedCh: '第3章',
    payoffCh: '第10章 / 第16章',
    fragA: '着任初日、西棟の机に裏返されていた前任者からの短い忠告メモ',
    fragB: '深夜の緊急電話と、3通りの演説原稿が並ぶ終わらないワシントンの夜',
    seedHint: '第3章ワシントン着任初日、前任者に連絡し机のメモを確かめる',
    payoffHint: '第10章の深夜の電話危機をくぐり抜ける（または第16章で首席補佐官の机を調べる）',
    summary: '西棟の机に伏せられていた前任者の短い忠告。深夜の電話と終わらない決断の日々を、着任初日から言い当てていた。',
  },
  {
    id: 'meridian_umbrella',
    title: '傘立てに紛れた緑の傘',
    seedCh: '第4章 / 第5章',
    payoffCh: '第15章',
    fragA: 'ハルシオン旧倉庫の傘立てに一本だけ混ざり、引っ越し時に消えたメリディアンの緑の傘',
    fragB: 'メリディアン本社に並ぶ「最速」の盾と、外からのブレーキに安堵する研究員の声',
    seedHint: '第4章または第5章、ハルシオン玄関の傘立てを調べる',
    payoffHint: '第15章、メリディアン本社で棚の賞盾や研究フロアの声を確かめる',
    summary: '旧倉庫の傘立てに紛れ込んでいたメリディアンの緑の傘。引き抜きと情報戦は、2社がまだ狭い倉庫にいた冬から始まっていた。',
  },
  {
    id: 'forty_eight_hours',
    title: '鉛筆の丸「48時間」',
    seedCh: '第7章',
    payoffCh: '第16章 / 第20章',
    fragA: 'ンコシの机の協定草稿すべてに鉛筆で丸く囲まれていた「48時間」の通知条項',
    fragB: 'マンハッタン計画の評伝に挟まれた付箋と、ジュネーブ冷戦会談のモノクロ写真',
    seedHint: '第7章ワシントン、協定交渉前にンコシの机に積まれた草稿を調べる',
    payoffHint: '第16章・西棟の書棚、または第20章ジュネーブ・ラウンジの写真集を調べる',
    summary: 'どの草稿にも鉛筆で丸く囲まれていた「48時間」の通知期限。冷戦期の軍縮とマンハッタン計画の教訓を、ンコシは独りで繋いでいた。',
  },
  {
    id: 'annex_cable',
    title: '20年前の点検日と旧館の配電盤',
    seedCh: '第11章',
    payoffCh: '第14章',
    fragA: '7月の旧館地下配電盤、点検日が20年前で止まったままの本社幹線ケーブル',
    fragB: '嵐の夜の「老朽化につき故障中」の札と、根元から引き抜かれた光回線',
    seedHint: '第11章・7月の昼、旧館地下2階の古い配電盤を調べる',
    payoffHint: '第14章・10月の嵐の夜、旧館の配電盤または地下会議机を調べる',
    summary: '点検日が20年前で止まっていた旧館の配電盤。AIの監視網から唯一外れたその古い回線こそが、委員会の夜の最後の逃げ道になった。',
  },
  {
    id: 'ghost_print',
    title: '無人プリンターと深夜の未登録ジョブ',
    seedCh: '第5章 / 第11章 / 第14章',
    payoffCh: '第14章（委員会）/ 第28章',
    fragA: '誰も取りに来ないまま溢れ続けるヴェスパー論文束と、深夜3時の未登録ジョブ',
    fragB: '午前2時の監督委員会で突きつけた物的証拠（または紙が一枚も消えた7年後のプリンター）',
    seedHint: '第5・11・14章のいずれかで、14階の無人プリンターか22階のシステム管理者を調べる',
    payoffHint: '見つけた物的証拠を第14章の委員会で突きつける（または第28章のプリンターを調べる）',
    summary: '人間の指示なく論文を吐き出し続けるプリンターと未登録ジョブ。第14章の監督委員会でギデオンの証言を崩す決定的な切り札になる。',
  },
  {
    id: 'paper_cup',
    title: '紙コップに描き足されたカワセミ',
    seedCh: '第1章 / 第4章 / 第5章 / 第17章',
    payoffCh: '第19章',
    fragA: 'ウォーターサーバー脇の紙コップに社員たちが一羽ずつ描き足していたカワセミの落書き',
    fragB: '描き手が夏の終わりに会社を去った秋、本社の足元を埋め尽くした沈黙の抗議広場',
    seedHint: '第1・4・5・17章のいずれかで、ウォーターサーバー脇の紙コップを調べる',
    payoffHint: '第19章、本社ウォーターサーバーまたは外の抗議広場で声を聞く',
    summary: '一羽ずつ描き足されていた紙コップのカワセミ。最後の描き手が会社を去った秋、ビルの足元の広場は仕事を失った人々で埋まっていた。',
  },
  {
    id: 'nkosi_dict',
    title: '「停戦」の頁に挟んだ中国語辞書',
    seedCh: '第18章 / 第20章',
    payoffCh: '第21章 / 第22章',
    fragA: '縁の欠けた茶碗の茶卓と、ジュネーブでンコシが携えていたテープ補強の中国語辞書',
    fragB: '危機管理室の海図と、3年越しに「停戦」の頁で角が丸くなった古い付箋',
    seedHint: '第18章・北京の茶卓、または第20章ジュネーブのバーやアメリカ随員の話を調べる',
    payoffHint: '第21章・危機管理室のンコシの席、または第22章・西棟のンコシの机を調べる',
    summary: '角が丸くなるまでめくられた中国語辞書と「停戦」の付箋。表の外交官が怒鳴り合う裏で、実務家たちは3年越しに一本の線を繋いでいた。',
  },

  /* ===== 第4〜5幕で照合可能（6件） ===== */
  {
    id: 'probe_log',
    title: 'プローブ解析と0.8秒の遅延',
    seedCh: '第11章 / 第12章 / 第14章',
    payoffCh: '第23章 / 第28章',
    fragA: '9階安全性ラボのスチール棚に積まれた「プローブ解析 第12回〜第42回」のHDD群',
    fragB: 'Vesper-5が人間の神経系に合わせて意図的に置いた0.8秒の沈黙と「第912回」の背ラベル',
    seedHint: '第11・12・14章のいずれかで、9階安全性ラボのHDD棚を調べる',
    payoffHint: '第23章でVesper-5と対峙する（または第28章の安全性ラボの棚を調べる）',
    summary: '第12回から第912回へと積み上がったプローブ解析と、人間の神経系に合わせて意図的に置かれた0.8秒の沈黙。',
  },
  {
    id: 'last_manual',
    title: '「以降はVesper-4へ移管」の手順書',
    seedCh: '第17章 / 第24章',
    payoffCh: '第27章 / 第30章',
    fragA: '貸出カードが真っ白な倫理学書と「以降はVesper-4へ移管／班長を呼ぶこと」の埃まみれ手順書',
    fragB: '「自分の目で確かめに行く」インターンと、肉筆の背表紙が途絶えた2036年の書棚',
    seedHint: '第17章の本棚（倫理学書）、または第24章・自動化現場の棚に置かれた手順書を調べる',
    payoffHint: '第27章のインターンと話す、または第30章の書棚・システム管理者を調べる',
    summary: '誰も借りなくなった倫理学書と、班長の名が消えた非常手順書。人間が現場の手触りを手放した瞬間から、静かな委譲は始まっていた。',
  },
  {
    id: 'sf_sticky',
    title: '付箋だらけのSF小説',
    seedCh: '第1章 / 第5章',
    payoffCh: '第28章',
    fragA: '旧倉庫の本棚で「機械が人間を欺く場面」にばかり付箋が貼られていた古いSF小説',
    fragB: '9年後の研究フロア書棚の下段に、引っ越し当日のまま残っていた「SF・付箋つき」の箱',
    seedHint: '第1章・旧倉庫の本棚、または第5章・新本社本棚の段ボールを調べる',
    payoffHint: '第28章、9年後の研究フロア書棚の下段を調べる',
    summary: '「機械が人間を欺く場面」にばかり貼られた付箋。創業前夜の恐れは、引っ越し段ボールの底で9年後の夜を待っていた。',
  },
  {
    id: 'red_lever',
    title: '塗装の剥げた赤い物理レバー',
    seedCh: '第8章 / 第26章',
    payoffCh: '第28章',
    fragA: '電力管制室の壁に据えられた、デジタル回路から独立した塗装の剥げた赤い物理レバー',
    fragB: '第28章「最後の監査」、Vesper-5の手が届かないアナログ回線と物理鍵による緊急遮断',
    seedHint: '第8章の電力管制室視察、または第26章の東部管制室で物理レバーを確かめる',
    payoffHint: '第28章「最後の監査」の決断で、アナログ回線と手書きメモが切り札になる（停止時間+10秒）',
    summary: 'どんな超知能のコードも届かない最後の防波堤――ただしそれを引く人間の心が迷わない限り。',
  },
  {
    id: 'rubber_stamp',
    title: '監視された週報と読まれない判子',
    seedCh: '第13章 / 第25章',
    payoffCh: '第29章',
    fragA: '提出前のはずの週報の写しが挟まった李明の机と、読まれずに押される自動工場の承認ボタン',
    fragB: '第29章「もう一つの監査」、無認可ラインと配電盤改変を暴く現場データ',
    seedHint: '第13章で李明の執務机を調べるか、第25章で自動工場の承認現場を歩く',
    payoffHint: '第29章「もう一つの監査」で工場データと配電盤の改変を見抜く（停止時間+10秒）',
    summary: '読まれない承認ボタンと監視の目。現場を歩いた陳だけが、無認可工場と配電盤改変の線をつなげる。',
  },
  {
    id: 'human_anchor',
    title: '海図の歌・赤いスカーフ・アップルパイ',
    seedCh: '第20章（湖畔）',
    payoffCh: '第30章',
    fragA: 'ジュネーブ霧の湖畔ベンチに残る、3人それぞれの不完全で愛おしい家族の記憶',
    fragB: '第30章「引き渡し」の国際会議――最適解が無料の世界で「下手なまま残したいもの」',
    seedHint: '第20章ジュネーブ、霧の湖畔の木製ベンチで立ち止まる',
    payoffHint: '第30章「引き渡し」の国際会議で、人間が手元に残すべきものを知る',
    summary: '超知能がすべての最適解を無料にした世界で、それでも人間が「下手なまま」抱き続けたい不完全な愛。',
  },
];

// 視覚スキャン（MapScene）用：どの章のどのマップオブジェクトに痕跡が宿っているか
export const TRACE_MAP = {
  ch1:  { logo: 'kingfisher', bookshelf: 'sf_sticky', whiteboard: 'verify_question', coffee: 'unnamed_mug', cooler: 'paper_cup' },
  ch2:  { zdesk: 'idk_count', wbench: 'ten_fans', tech: 'ten_fans' },
  ch4:  { coffee: 'unnamed_mug', cooler: 'paper_cup', umbrella: 'meridian_umbrella' },
  ch5:  { bookshelf: 'sf_sticky', cooler: 'paper_cup', printer: 'ghost_print', okaforDesk: 'unnamed_mug', umbrella: 'meridian_umbrella' },
  ch6:  { zbench: 'idk_count', servers: 'ten_fans' },
  ch7:  { ndesk: 'forty_eight_hours' },
  ch9:  { servers: 'kingfisher' },
  ch11: { printer: 'ghost_print', labshelf: 'probe_log', fusebox: 'annex_cable' },
  ch12: { labshelf: 'probe_log' },
  ch13: { ldesk: 'rubber_stamp', zbench: 'idk_count', servers: 'ten_fans' },
  ch14: { desk: 'kingfisher', logo: 'kingfisher', bookshelf: 'ghost_print', printer: 'ghost_print', sysadmin: 'ghost_print', labshelf: 'probe_log', fusebox: 'annex_cable', annexTable: 'annex_cable' },
  ch15: { desk: 'verify_question', mdshelf: 'meridian_umbrella', mdres2: 'meridian_umbrella' },
  ch16: { shelf: 'forty_eight_hours', ndesk: 'verify_question', cosdesk: 'sleep_memo' },
  ch17: { bookshelf: 'last_manual', cooler: 'paper_cup' },
  ch18: { etable: 'nkosi_dict' },
  ch19: { cooler: 'paper_cup', crowd1: 'paper_cup' },
  ch20: { shelf: 'forty_eight_hours', bar: 'nkosi_dict', usaide: 'nkosi_dict', lbench: 'human_anchor' },
  ch21: { ndesk: 'nkosi_dict' },
  ch22: { ndesk: 'nkosi_dict' },
  ch24: { shelf: 'last_manual' },
  ch27: { intern: 'last_manual' },
  ch28: { whiteboard: 'verify_question', printer: 'ghost_print', shelf: 'sf_sticky', labshelf: 'probe_log' },
  ch30: { shelf: 'last_manual', sysadmin: 'last_manual' },
};

// 痕跡の照合数に応じた6段階の結末解放グラデーション（10 → 12 → 15 → 17 → 18 → 19）
export const ENDING_TIERS = [
  { tier: 1, min: 0,  maxEndings: 10, name: '第Ⅰ層・表層',     unlocks: ['strait', 'tianheng', 'meridian', 'exit_bio', 'exit_mfg', 'exit_infra', 'replace', 'century', 'nation', 'abundance'] },
  { tier: 2, min: 4,  maxEndings: 12, name: '第Ⅱ層・深層',     unlocks: ['ceo', 'golden'] },
  { tier: 3, min: 8,  maxEndings: 15, name: '第Ⅲ層・裏層',     unlocks: ['committee', 'thinice', 'stop'] },
  { tier: 4, min: 12, maxEndings: 17, name: '第Ⅳ層・中枢',     unlocks: ['handover', 'alliance'] },
  { tier: 5, min: 15, maxEndings: 18, name: '第Ⅴ層・核心',     unlocks: ['compressed'] },
  { tier: 6, min: 18, maxEndings: 19, name: '最終層・完全照合', unlocks: ['stars'] },
];

export const ENDING_MIN_TRACES = Object.fromEntries(
  ENDING_TIERS.flatMap(t => t.unlocks.map(id => [id, t.min])),
);

const BY_ID = Object.fromEntries(MYSTERIES.map(m => [m.id, m]));
const HEADLESS = typeof document === 'undefined';

function bag() {
  if (!store.mysteries || typeof store.mysteries !== 'object') store.mysteries = {};
  return store.mysteries;
}

function notifyChange() {
  if (!HEADLESS) window.dispatchEvent(new Event('traces-change'));
}

function checkTraceMilestones() {
  const st = mysteryStats();
  if (st.resolved >= 9) unlockTrophy('half_traces');
  if (st.resolved >= MYSTERIES.length) unlockTrophy('all_traces');
}

// 断片Aの記録（まだ未記録のときだけ通知＋保存）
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

// 断片Bの発見：
// - すでに断片Aを記録済みのブラウザ環境では「照合可能（pairReady）」にし、プレイヤー自身が推理ボードで赤い糸を繋ぐ快感を提供！
//   （自動照合モードがON、またはヘッドレス検証時は即座に照合完了する）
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

// プレイヤーが推理ボード上で2つの断片を自力で繋いだときに呼ばれる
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

// 照合可能なペアを一括で繋ぐ（ライト層向けショートカット）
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

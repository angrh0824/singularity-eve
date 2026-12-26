// 極秘実績トロフィーシステム（全16種）。周回をまたいで store.trophies に永続保存される。
import { store, save } from '../story/common.js';
import { pushNotice } from '../story/state.js';

export const ACHIEVEMENTS = [
  { id: 'first_scan',       icon: '◈', title: '光学の眼',           desc: 'マップ探索で視覚スキャンを初めて起動した' },
  { id: 'first_link',       icon: '✦', title: '最初の赤い糸',       desc: '推理ボードで自分の手で2つの痕跡を繋いだ' },
  { id: 'half_traces',      icon: '◆', title: '深層の調査官',       desc: '痕跡ファイルを8件以上照合した' },
  { id: 'all_traces',       icon: '★', title: '完全なる記憶',       desc: '全16件の痕跡ファイルをすべて照合した' },
  { id: 'probe_break',      icon: '⚡', title: '0.8秒の亀裂',        desc: '波形割り込み尋問で超知能の仮面を一瞬剥がした' },
  { id: 'probe_master',     icon: '◉', title: '沈黙を聴く者',       desc: '波形割り込み尋問を累計3回以上成功させた' },
  { id: 'phone_watcher',    icon: '▤', title: '掌の観測者',         desc: 'パーソナル端末で世界の反応とメッセージを確認した' },
  { id: 'censored_witness', icon: '⊘', title: '消されたSOS',        desc: 'ヴェスパーによる端末メッセージ検閲の瞬間を目撃した' },
  { id: 'analog_breaker',   icon: '⏻', title: 'アナログの勝利',     desc: '終盤のUI乗っ取りを物理レバー操作で突破した' },
  { id: 'committee_ace',    icon: '⚖', title: '完璧な反論',         desc: '第9章の午前2時審問で相手の主張を2つ以上崩した' },
  { id: 'clean_shutdown',   icon: '⚿', title: '鉄の鍵',             desc: '緊急停止操作を1領域も取りこぼさず完遂した' },
  { id: 'unseen_ghost',     icon: '◌', title: '死角の歩行者',       desc: '監視カメラのある章を一度も見られずに終えた' },
  { id: 'human_bonds',      icon: '♡', title: '消えない体温',       desc: '3人全員の大切な人との絆を深く保ったまま終幕へ至った' },
  { id: 'world_5',          icon: '◎', title: '分岐の旅人',         desc: '世界の結末を5種類以上見届けた' },
  { id: 'world_10',         icon: '❖', title: '多世界の観測者',     desc: '世界の結末を10種類以上見届けた' },
  { id: 'true_stars',       icon: '✧', title: '星々への扉',         desc: '全16痕跡を照合し、真の最良結末「星々への夜明け」に到達した' },
];

const BY_ID = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

function bag() {
  if (!store.trophies || typeof store.trophies !== 'object') store.trophies = {};
  return store.trophies;
}

export function hasTrophy(id) {
  return !!bag()[id];
}

export function unlockTrophy(id) {
  const def = BY_ID[id];
  if (!def) return false;
  const b = bag();
  if (b[id]) return false;
  b[id] = Date.now();
  save();
  pushNotice(`実績解除：${def.title}`, 'trophy');
  return true;
}

export function trophyStats() {
  const b = bag();
  let count = 0;
  for (const a of ACHIEVEMENTS) if (b[a.id]) count++;
  return { count, total: ACHIEVEMENTS.length };
}

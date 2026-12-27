// 会話の窓の、話し手の顔と肩書き。
// 顔は、マップの人物と同じドット絵の胸から上（textures.js の bustUrl）。
// 写実寄りの顔を採用したら public/art/face-<見た目>.webp を置き、manifest.json を更新するだけで自動反映される。
// 時代別差分（face-<look>-young.webp / face-<look>-older.webp）や表情差分（face-<look>-<emo>.webp）もゼロ404で自動切替。
import { bustUrl } from '../game/textures.js';
import { chapter } from '../story/registry.js';
import { getState } from '../story/state.js';
import { hasArtWebp } from './card.js';

// 話し手の名前 → [マップの人物の見た目, 肩書き]
const CAST = {
  'レオ': ['voss', 'ハルシオン創業者'],
  'ヴォス': ['voss', 'ハルシオン創業者'],
  'オカフォー': ['okafor', '解釈性・安全性研究者'],
  'マーラ': ['okafor', '解釈性・安全性研究者'],
  '陳': ['chen', '天衡・主任科学者'],
  '陳静': ['chen', '天衡・主任科学者'],
  'ケイン': ['kane', 'NSC・国家安全保障担当'],
  'ギデオン': ['gideon', 'ハルシオン共同創業者'],
  'ノア': ['noah', '安全性チームの研究者'],
  'ラミレス': ['ramirez', '警備責任者'],
  'ロウ': ['lowe', '投資家・理事会'],
  'エレン': ['acct', '経理担当'],
  'クレア': ['acct', 'レオの妹・看護師'],
  'マーサー': ['mercer', 'メリディアン創業者'],
  '安全性責任者': ['mdsafety', 'メリディアン'],
  '李明': ['liming', '党の科学技術担当'],
  '周蘭': ['zhoulan', '天衡・安全性研究者'],
  '王浩': ['wanghao', '天衡・技術者'],
  '劉': ['cnrep', '開発区の研究者代表'],
  '長老': ['elder', '党の長老'],
  '公安の担当者': ['gongan', '公安'],
  '李明の部下': ['aide', '党の職員'],
  '娘': ['daughter', '陳の娘・シャオユウ'],
  '大統領': ['president', ''],
  '首席補佐官': ['cos', ''],
  '国防長官': ['secdef', ''],
  'プライス': ['price', '上院議員'],
  'メルカド': ['mercado', '国防次官'],
  'ホイットフィールド': ['whitfield', '商務省'],
  'ンコシ': ['nkosi', '科学技術政策局'],
  '分析官': ['analyst', ''],
  '交渉官': ['diplomat', ''],
  '随員': ['cndiplomat', ''],
  '国防総省の担当者': ['officer', ''],
  '商務省の担当者': ['commerce', ''],
  '業界団体の代表': ['lobbyist', ''],
  '警備員': ['guard', ''],
  'システム管理者': ['sysadmin', ''],
  '秘書': ['aide', ''],
  '抗議者': ['protester', '市民'],
};
// 中国の側の章では、同じ呼び名でも別の人
const CN = { '研究員': 'cnres1', '研究者': 'cnres2' };
const US = { '研究員': 'res1', '研究者': 'res2' };

// manifest.json 読み込み前の同期デフォルト集合
const PAINTED = new Set(['voss', 'kane', 'chen', 'okafor', 'gideon', 'liming', 'zhoulan', 'mercer', 'wanghao', 'noah', 'price', 'nkosi', 'lowe', 'ramirez', 'daughter', 'president', 'diplomat', 'analyst', 'protester', 'cnrep']);
export const PAINTED_EMO = {
  okafor: ['tense', 'shock'],
  gideon: ['tense'],
  mercer: ['tense'],
  voss: ['tense'],
  chen: ['tense'],
  kane: ['tense'],
  liming: ['tense'],
  zhoulan: ['shock'],
};

const isPainted = look => hasArtWebp(`face-${look}`) || PAINTED.has(look);
const hasEmoFile = (look, emo) => !!(emo && (hasArtWebp(`face-${look}-${emo}`) || (PAINTED_EMO[look] && PAINTED_EMO[look].includes(emo))));

// その場面で使う顔の絵のファイル名。絵を使わないときは null（ドット絵の顔になる）
function paintedFile(look, emo) {
  if (!isPainted(look)) return null;
  let ch = null;
  try { ch = chapter(); } catch (e) { ch = null; }
  // 陳の娘の絵は大学生の姿なので、大学に進む第15章（2035年）から。それまではドット絵の顔のまま
  if (look === 'daughter') return ch && ch.no >= 15 ? 'face-daughter' : null;
  // 表情差分が用意されているときは優先する
  if (hasEmoFile(look, emo)) return `face-${look}-${emo}`;
  // 時代別エイジング差分（ファイルが配置されていれば自動適用）
  if (ch && ch.no <= 2 && hasArtWebp(`face-${look}-young`)) return `face-${look}-young`;
  if (ch && ch.no >= 13 && hasArtWebp(`face-${look}-older`)) return `face-${look}-older`;
  // 陳は、第4章で娘から赤いスカーフをもらって以降、スカーフ姿になる
  if (look === 'chen') {
    let scarf = false;
    try { const S = getState(); scarf = !!(S && (S.scarf || (S.carryIn && S.carryIn.scarf) || (S.carry && S.carry.scarf))); } catch (e) { scarf = false; }
    return scarf ? 'face-chen-scarf' : 'face-chen';
  }
  return `face-${look}`;
}
const faceUrl = (look, emo) => { const f = paintedFile(look, emo); return f ? `./art/${f}.webp` : bustUrl(look); };

// 時代とIF世界線に応じた正確な肩書き
function roleOf(name, hit, ch, S) {
  const base = hit ? hit[1] : '';
  if (!ch || !name) return base;
  const no = ch.no || 0;
  if (no === 1 && S?._scene === 'cold') {
    if (name === 'オカフォー' || name === 'マーラ') return '独立解釈性研究者';
    if (name === 'レオ' || name === 'ヴォス') return 'ハルシオン創業者';
  }
  if (no === 1 && ['レオ', 'ヴォス', 'オカフォー', 'マーラ', '陳', '陳静', 'ギデオン'].includes(name)) {
    return 'トロント大・大学院生';
  }
  if (no === 2 && ['レオ', 'ヴォス', 'オカフォー', 'マーラ', '陳', '陳静', 'ギデオン', 'マーサー'].includes(name)) {
    return '深層学習研究者';
  }
  const cap = S?.carryIn?.capitalPath || S?.capitalPath;
  if (no >= 11) {
    const vossFired = !!(S?.carryIn?.vossFired || S?.vossFired);
    const okaforGone = !!(S?.carryIn?.okaforGone || S?.okaforGone);
    const chenHint = S?.carryIn?.chenFateHint || S?.chenFateHint;
    if ((name === 'レオ' || name === 'ヴォス') && vossFired) {
      return cap === 'darpa_classified' ? '極秘計画・元主任' : 'ハルシオン元創業者';
    }
    if ((name === 'オカフォー' || name === 'マーラ') && okaforGone) {
      return '独立解釈性研究者';
    }
    if (name === '陳' || name === '陳静') {
      if (chenHint === 'exiled') return '元・天衡主任（亡命）';
      if (chenHint === 'purged') return '元・天衡主任科学者';
    }
  }
  if (no >= 3 && cap === 'darpa_classified') {
    if (name === 'レオ' || name === 'ヴォス') return '極秘計画・主任';
    if (name === 'ギデオン') return '極秘計画・共同責任者';
  }
  return base;
}

// name：話し手の名前、pov：いまの主人公の見た目（'voss' / 'kane' / 'chen'）、emo：任意の表情。
// 主人公自身（選んだ言葉と心の声）は、名前の代わりに見た目（self）で渡す
export function faceOf(name, pov, self, emo) {
  const side = pov === 'chen' ? CN : US;
  const hit = name ? CAST[name] : null;
  const look = self || (hit ? hit[0] : side[name]);
  if (!look) return null;
  let ch = null, S = null;
  try { ch = chapter(); S = getState(); } catch (e) {}
  const url = faceUrl(look, emo);
  return url ? { look, url, painted: !!paintedFile(look, emo), role: roleOf(name, hit, ch, S) } : null;
}

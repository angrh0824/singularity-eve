// 会話の窓の、話し手の顔と肩書き。
// 顔は、マップの人物と同じドット絵の胸から上（textures.js の bustUrl）。
// 写実寄りの顔を採用したら、public/art/face-<見た目>.webp を置き、下の PAINTED に見た目の名前を足す（その人だけ絵に替わる）。
// 名前の書いていない話し手（記者、取締役など）には顔を出さない。肩書きは、章が進んでも変わらない言い方にしてある。
import { bustUrl } from '../game/textures.js';
import { chapter } from '../story/registry.js';
import { getState } from '../story/state.js';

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

// 写実寄りの顔の絵がある人（art-src/ANTIGRAVITY.md の face- の行。採用したら足す）
const PAINTED = new Set(['voss', 'kane', 'chen', 'okafor', 'gideon', 'liming', 'zhoulan', 'mercer', 'wanghao', 'noah', 'price', 'nkosi', 'lowe', 'ramirez', 'daughter', 'president']);
// 表情差分（tense / shock / resolve）が存在する人物と表情。Phase 3 で生成・採用した分をここへ登録する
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

// その場面で使う顔の絵のファイル名。絵を使わないときは null（ドット絵の顔になる）
function paintedFile(look, emo) {
  if (!PAINTED.has(look)) return null;
  // 陳の娘の絵は大学生の姿なので、大学に進む第25章から。それまでは子どもなので、ドット絵の顔のまま
  if (look === 'daughter') { const ch = chapter(); return ch && ch.no >= 13 ? 'face-daughter' : null; }
  // 表情差分が用意されているときは優先する
  if (emo && PAINTED_EMO[look] && PAINTED_EMO[look].includes(emo)) return `face-${look}-${emo}`;
  // 陳は、第4章で娘から赤いスカーフをもらって以降、スカーフ姿になる
  if (look === 'chen') {
    let scarf = false;
    try { const S = getState(); scarf = !!(S && (S.scarf || (S.carryIn && S.carryIn.scarf) || (S.carry && S.carry.scarf))); } catch (e) { scarf = false; }
    return scarf ? 'face-chen-scarf' : 'face-chen';
  }
  return `face-${look}`;
}
const faceUrl = (look, emo) => { const f = paintedFile(look, emo); return f ? `./art/${f}.webp` : bustUrl(look); };

// name：話し手の名前、pov：いまの主人公の見た目（'voss' / 'kane' / 'chen'）、emo：任意の表情。
// 主人公自身（選んだ言葉と心の声）は、名前の代わりに見た目（self）で渡す
export function faceOf(name, pov, self, emo) {
  const side = pov === 'chen' ? CN : US;
  const hit = name ? CAST[name] : null;
  const look = self || (hit ? hit[0] : side[name]);
  if (!look) return null;
  const url = faceUrl(look, emo);
  return url ? { look, url, painted: !!paintedFile(look, emo), role: hit ? hit[1] : '' } : null;
}

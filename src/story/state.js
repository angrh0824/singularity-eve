// 遊んでいる章の状態（時刻、人間関係、隠された数値、通った節目）と、それを動かす道具。
import { found, save } from './common.js';
import { chapter } from './registry.js';

let S = null;
export const getState = () => S;
export const setState = s => { S = s; };

// 関係の上下や痕跡の記録・照合を画面に知らせる関数。UI側から差し込む
let notify = () => {};
export const setNotifier = fn => { notify = fn; };
export const pushNotice = (label, kind) => { notify(label, kind); };

// 上がり下がりを通知する数値（どの章でも同じ名前なら同じ呼び方）
const VISIBLE = {
  hayase: 'オカフォーの信頼', okafor: 'オカフォーの信頼', gideon: 'ギデオンの信頼',
  kane: 'ケインとの関係', board: '取締役会の信頼', public: '世論', morale: '社内の士気', kanePC: '政治的な持ち点', mercer: 'マーサーとの関係', chenLi: '李明の信頼', zhou: '周蘭の信頼',
};
export function adj(k, d) { S[k] += d; if (VISIBLE[k] && d) notify(VISIBLE[k], d > 0); }

// ヴェスパーの警戒。いつ、なぜ上がったかを結末で見せる
export function aware(d, why, at) {
  const before = S.aware;
  S.aware = Math.max(0, S.aware + d);
  if (S.aware !== before) S.awareLog.push({ t: at != null ? at : S.clock + 5, d: S.aware - before, why });
}

// フローチャートの節目を通ったことを記録する（見つけた節目はブラウザに残る）
export function record(id) {
  if (!chapter().NODES[id]) return;
  S.path.push({ row: chapter().NODES[id][0], node: id, t: S.clock });
  found.add(id); save();
}

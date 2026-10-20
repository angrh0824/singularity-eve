// どこまで遊んだか。初めて遊ぶ人には章を選ばせず、第1章から順に進んでもらう。
// たどり着いた章だけを「章を選ぶ」に並べ、まだの章は題名も伏せる（先の展開が分からないように）。
// 動作確認用：?all（アーティファクトでは #all）で、すべての章を選べるようにする。
import { CHAPTERS, ORDER } from '../story/chapters.js';
import { found, store, save, QS } from '../story/common.js';

export const unlockAll = () => QS.has('all') || (typeof location !== 'undefined' && location.hash === '#all');

const seen = id => Object.keys(CHAPTERS[id].NODES).some(n => found.has(n));

// その章にたどり着いたか：第1章、一度でも遊んだ章、前の章を終えている章
export function reached(id) {
  if (unlockAll() || id === ORDER[0]) return true;
  const ch = CHAPTERS[id];
  return seen(id) || !!(store.carry && (store.carry[id] || (ch.carryFrom && store.carry[ch.carryFrom])));
}
export const reachedCount = () => ORDER.filter(reached).length;
export const playedBefore = id => seen(id);

// 最後に終えた章（遊び直したときは、その章）。結末の画面と、飛ばした章で記録する
export function markDone(id) {
  store.lastDone = id;
  save();
}
// 「続きから」で始める章。最後に終えた章の次。物語を最後まで終えていれば null
export function continueTarget() {
  const done = ORDER.filter(id => store.carry && store.carry[id]);
  const last = store.lastDone && store.carry && store.carry[store.lastDone] ? store.lastDone : done[done.length - 1];
  if (!last) return null;
  const next = ORDER[ORDER.indexOf(last) + 1];
  return next ? { id: next, from: last, carry: store.carry[last] } : null;
}
// 物語を最後まで終えたか（終えていれば、その世界の結末の年）
export function finishedYear() {
  const c = store.carry && store.carry.ch32;
  return c && c.world ? c.world.year : null;
}

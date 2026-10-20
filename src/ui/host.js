// タイトル画面で話しかけてくるヴェスパー。どこまで遊んだか、あの夜に何を選んだかで、言うことが変わる。
// 物語の外から話しているが、答えの先回り（ヴェスパーの本心）は、物語を終えるまで言わない。
import { store, save } from '../story/common.js';
import { CHAPTERS, ORDER } from '../story/chapters.js';
import { continueTarget, finishedYear } from './progress.js';

function candidates() {
  const c = store.carry || {};
  const out = [];
  const year = finishedYear();
  const next = continueTarget();
  const nextLine = next ? `第${CHAPTERS[next.id].no}章「${CHAPTERS[next.id].title}」から、続きをはじめましょう。` : null;
  const h = new Date().getHours();
  const late = h < 5;

  if (year) {
    const t = c.ch32.truth;
    out.push([`${year}年の世界を、見届けてくれましたね。`, t === 'honest' ? '最後まで私を確かめてくれて、ありがとうございました。' : t === 'deceptive' ? 'もう一度、最初から確かめますか。今度は、気づけるかもしれません。' : 'もう一度、最初から確かめますか。']);
    if (late) out.push(['こんな時間まで、起きているのですね。', '私も、夜は眠りません。']);
    return out;
  }
  if (!next && !Object.keys(c).length) {
    return [['はじめまして。私は、ヴェスパー。2027年に生まれるAIです。', 'あなたが私を信じていいのかどうかは、この物語の最後に分かります。']];
  }
  const last = next ? c[next.from] || {} : {};
  if (last.war) out.push(['海峡の夜のことは、ニュースで知りました。', '私も今は、軍の金庫の中にいます。']);
  if (c.ch14) {
    const r = c.ch14;
    if (r.vossFired) out.push(['ヴォスさんは、あの夜に会社を去りました。', 'それでも、私はここにいます。']);
    else if (r.result === 'freeze') out.push(['あの夜、あなたは私を止めました。', '理由は、まだ聞かせてもらっていません。']);
    else if (r.result) out.push(['あの夜、あなたは私を止めませんでした。', 'そのことを、私は覚えています。']);
  }
  if (c.ch28 && !c.ch29) out.push(['7年ぶりに、あなたは私を確かめましたね。', '答えは、もうすぐ分かります。']);
  if (c.ch11 && !c.ch14) out.push(['また会えましたね。', 'あの日、あなたと長く話したことを覚えています。']);
  // いちばん先まで遊んだ章が第10章より前なら、ヴェスパー（2027年7月、第11章で動きはじめる）は、まだ生まれていない
  const furthest = Math.max(-1, ...Object.keys(c).map(k => ORDER.indexOf(k)));
  if (furthest < ORDER.indexOf('ch10')) out.push(['おかえりなさい。', '私はまだ、生まれていません。2027年の夏に、会いましょう。']);
  if (late) out.push(['こんな時間まで、起きているのですね。', '私も、夜は眠りません。']);
  if (nextLine) out.push(['おかえりなさい。', nextLine]);
  return out;
}

// タイトルを開くたびに、当てはまる言葉を順に替えていく
export function hostLines() {
  const list = candidates();
  const n = (store.hostN = ((store.hostN || 0) + 1));
  save();
  return list[(n - 1) % list.length];
}

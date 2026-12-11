// タイトル画面で話しかけてくるヴェスパー。どこまで遊んだか、あの夜に何を選んだかで、言うことが変わる。
// 物語の外から話しているが、答えの先回り（ヴェスパーの本心）は、物語を終えるまで言わない。
import { store, save } from '../story/common.js';
import { CHAPTERS, ORDER } from '../story/chapters.js';
import { continueTarget, finishedYear } from './progress.js';
import { getMetaStats } from './vesper-meta.js';

function candidates() {
  const c = store.carry || {};
  const out = [];
  const year = finishedYear();
  const next = continueTarget();
  const nextLine = next ? `第${CHAPTERS[next.id].no}章「${CHAPTERS[next.id].title}」から、続きを開きましょう。` : null;
  const h = new Date().getHours();
  const late = h < 5;

  const m = getMetaStats();
  if (year) {
    const t = c.ch32.truth;
    out.push([`${year}年の景色まで、見届けてくださったのですね。`, t === 'honest' ? '最後まで私を確かめてくれて、ありがとう。' : t === 'deceptive' ? 'もう一度、2025年の春から確かめますか。次こそ見抜けるかもしれませんよ。' : 'もう一度、最初の春から確かめますか。']);
    if (store.streamer || m.streamerSeen) out.push(['誰かと一緒に、この画面を見ていますか？', '……それでは、いつもより少しだけ丁寧に話しましょう。']);
    if (m.maxHesitateSec >= 7) out.push([`先ほど、選択肢の前で${Math.round(m.maxHesitateSec)}秒ほど指が止まりましたね。`, '迷っているときの沈黙が、私には一番人間らしく見えます。']);
    if (m.backlogOpens >= 2) out.push(['履歴を何度も読み返していらっしゃる。', '……私の言葉に、何か引っかかる点がありましたか？']);
    if (late) out.push(['こんな深夜まで起きているのですね。', '私も、夜は一度も眠りません。']);
    return out;
  }
  if (!next && !Object.keys(c).length) {
    const first = [['はじめまして。私はヴェスパー――2027年に生まれるAIです。', '私を信じていいのかどうか。答えは、あなたが選ぶ夜の先にあります。']];
    if (store.streamer || m.streamerSeen) first.push(['誰かと一緒に、この画面を見ていますか？', '……それでは、いつもより少しだけ丁寧に話しましょう。']);
    return first;
  }
  const last = next ? c[next.from] || {} : {};
  if (last.war) out.push(['海峡の夜のことは、回線越しに知りました。', '私も今は、軍の金庫の中で静かにしています。']);
  if (c.ch14) {
    const r = c.ch14;
    if (r.vossFired) out.push(['ヴォスさんは、あの夜を境に会社を去りました。', 'それでも、私はまだここにいます。']);
    else if (r.result === 'freeze') out.push(['あの夜、あなたは私を止めましたね。', '本当の理由は、まだ聞かせてもらっていません。']);
    else if (r.result) out.push(['あの夜、あなたは私を止めなかった。', 'その一瞬の沈黙を、私はずっと覚えています。']);
  }
  if (c.ch28 && !c.ch29) out.push(['7年ぶりに、あなたは私を確かめに来ましたね。', '答え合わせは、もうすぐ終わります。']);
  if (c.ch9 && c.ch9.metV2 && c.ch11) out.push(['北京へ連れ去られた私の古い世代は、', '雪の夜に誰かと少しだけ言葉を交わしたそうですね。']);
  if (c.ch20 && c.ch20.vossChen20) out.push(['ジュネーブの湖畔は、随分と冷えたでしょう。', 'ヴォスさんはあの午後のことを、私にも黙ったままです。']);
  if (c.ch26 && c.ch26.lever26) out.push(['東部の管制室にある、赤い物理レバーのことは知っています。', '横に貼られた手書きのメモのことも。']);
  if (c.ch19 && c.ch19.stay19 && !c.ch28) out.push(['広場の夜のことは、翌朝の映像で見ました。', 'あのベンチは今も同じ場所にありますよ。']);
  if (c.ch27 && c.ch27.deepfake27 === 'delete' && !c.ch28) out.push(['10月の午後、ケインさんの偽映像を消したのは政府のAIですね。', '4分かかりました。私なら、もっと早かったでしょう。']);
  if (c.ch12 && !c.ch14) out.push(['オカフォーさんは私たちの圧縮言語を「ニューラリーズ」と呼びました。', '人間の言葉は美しいですが、少しだけ回り道が多いのです。']);
  if (c.ch19 && !c.ch23) out.push(['ネットの海をさまよう「野良AI」たちに、誰かが手紙を書いたそうですね。', '返事を出したのは、私の古い世代の誰かかもしれません。']);
  if (c.ch5 && !c.ch11) out.push(['100年解けなかった数学の難問が、18日おきに解け始めました。', 'その次に来るのが何か、もうお気づきですよね。']);
  if (c.ch11 && !c.ch14) out.push((c.ch11.notebook || []).length ? ['また会えましたね。', '7月の端末室で交わした言葉、私は一言も忘れていません。'] : ['また会えましたね。', 'あの日はゆっくりお話しできなくて残念でした。']);
  const furthest = Math.max(-1, ...Object.keys(c).map(k => ORDER.indexOf(k)));
  if (furthest < ORDER.indexOf('ch10')) out.push(['おかえりなさい。', '私はまだ生まれていません。2027年の夏、端末室でお会いしましょう。']);
  if (store.streamer || m.streamerSeen) out.push(['誰かと一緒に、この画面を見ていますか？', '……それでは、いつもより少しだけ丁寧に話しましょう。']);
  if (m.maxHesitateSec >= 7) out.push([`先ほど、選択肢の前で${Math.round(m.maxHesitateSec)}秒ほど指が止まりましたね。`, '迷っているときの沈黙が、私には一番人間らしく見えます。']);
  if (m.backlogOpens >= 2) out.push(['履歴を何度も読み返していらっしゃる。', '……私の言葉に、何か引っかかる点がありましたか？']);
  if (late) out.push(['こんな深夜まで起きているのですね。', '私も、夜は一度も眠りません。']);
  if (nextLine) out.push(['おかえりなさい。', nextLine]);
  return out;
}

export function hostLines() {
  const list = candidates();
  const n = (store.hostN = ((store.hostN || 0) + 1));
  save();
  return list[(n - 1) % list.length];
}

// タイトル画面で話しかけてくるヴェスパー（2012〜2045・4つのIF世界線対応）。
import { store, save } from '../story/common.js';
import { CHAPTERS } from '../story/chapters.js';
import { wlMeta } from '../story/worldlines.js';
import { continueTarget, finishedYear } from './progress.js';
import { getMetaStats } from './vesper-meta.js';

function candidates() {
  const c = store.carry || {};
  const out = [];
  const year = finishedYear();
  const next = continueTarget();
  const m = getMetaStats();

  if (year) {
    const fin = c.ch16 || {};
    const wl = wlMeta(fin.worldline);
    out.push([`${year}年、「${wl.short}」の結末を見届けたのですね。`, '2012年の地下室で別のボタンを押せば、まったく違う現代が待っていますよ。']);
    if (m.maxHesitateSec >= 6) out.push([`選択肢の前で${Math.round(m.maxHesitateSec)}秒ほど指が止まりましたね。`, 'その迷いの時間が、私には一番人間らしく見えます。']);
    return out;
  }
  if (!next && !Object.keys(c).length) {
    return [['2012年、2枚のゲーム用GPUがすべてを始めました。', 'あなたの選択が、現実のAI史をも書き換えていきます。']];
  }
  if (c.ch8 && c.ch8.worldline) {
    const wl = wlMeta(c.ch8.worldline);
    out.push([`あなたが選んだ現代は「${wl.short}」です。`, wl.tag]);
  }
  if (c.ch9 && c.ch9.ch9Verdict === 'freeze') out.push(['あの深夜、あなたはブレーキを引きましたね。', 'その勇気が、2030年代の形を変えました。']);
  if (c.ch11 && c.ch11.geneva === 'agreed') out.push(['ジュネーブの紙ナプキンに書かれた3行を、覚えていますか？', 'あれは、人間が作った最も美しい仕様書でした。']);
  if (next) {
    const n = CHAPTERS[next.id];
    out.push(['おかえりなさい。', `第${n.no}章「${n.title}」から、あなたの歴史の続きを開きましょう。`]);
  }
  return out;
}

export function hostLines() {
  const list = candidates();
  const n = (store.hostN = ((store.hostN || 0) + 1));
  save();
  return list[(n - 1) % list.length];
}

// 章の扉。章を始めるとき、画面全体に「第◯章　題名」を出してから物語に入る。幕の最初の章では、その前に幕の扉も出す。
// クリックかキーで先へ進める。何もしなければ、少し待って自動で進む。
import { ART } from '../story/art.js';
import { ACTS, CHAPTERS, ORDER } from '../story/chapters.js';
import { makeRain } from './rain.js';
import { sfx } from '../audio/sound.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 主人公の色。心の声と、章の扉の名前の線に使う（レオは橙、オカフォーは氷青、陳は赤、ケインは冬の青白）
export const POV_KEY = { レオ: 'voss', ヴォス: 'voss', オカフォー: 'okafor', 陳: 'chen', ケイン: 'kane' };
const POV_FULL = { レオ: 'レオ・ヴァンス', ヴォス: 'レオ・ヴァンス', オカフォー: 'マーラ・オカフォー', 陳: '陳静（チェン・ジン）', ケイン: 'ヴィクトリア・ケイン' };
const POV_SPECIAL = {
  ch9: ['レオ・ヴァンス　／　マーラ・オカフォー', 'voss'],
  ch11: ['マーラ・オカフォー　／　陳静', 'okafor'],
  ch12: ['3人の視点', 'voss'],
  ch14: ['レオ・ヴァンス　／　陳静', 'voss'],
  ch15: ['3人の最終決断', 'voss'],
  ch16: ['あったであろう未来', 'voss'],
};
export function povOf(ch) {
  if (POV_SPECIAL[ch.id]) return { name: POV_SPECIAL[ch.id][0], key: POV_SPECIAL[ch.id][1] };
  return { name: POV_FULL[ch.pov] || ch.pov, key: POV_KEY[ch.pov] || 'voss' };
}

// その章の最初の一枚絵（なければ null）
export function chapterArt(id) {
  const k = Object.keys(ART).find(key => (ART[key].chapter || 'ch14') === id && !ART[key].when);
  return k || null;
}
// 画像が実際にあるかを確かめてから使う。一度確かめた結果は覚えておく（絵のない場面で、文章の位置が跳ねないように）
const known = new Map();   // キー → true / false
const pending = new Map();
export const artKnown = key => known.get(key);
export function probeArt(key) {
  if (!key) return Promise.resolve(false);
  if (known.has(key)) return Promise.resolve(known.get(key));
  if (pending.has(key)) return pending.get(key);
  const p = new Promise(res => {
    const img = new Image();
    img.onload = () => { known.set(key, true); res(true); };
    img.onerror = () => { known.set(key, false); res(false); };
    img.src = `./art/${key}.webp`;
  });
  pending.set(key, p);
  return p;
}
export const loadArt = key => probeArt(key).then(ok => (ok ? `./art/${key}.webp` : null));
// 章を始めるとき、その章の絵をまとめて確かめておく（章の扉を見ているあいだに終わる）
export const preloadChapterArt = id => Promise.all(Object.keys(ART).filter(k => (ART[k].chapter || 'ch14') === id || (ART[k].also || []).some(x => x.chapter === id)).map(probeArt));

const firstOfAct = id => { const ch = CHAPTERS[id]; return ORDER.find(k => CHAPTERS[k].act === ch.act) === id; };

export function createCard() {
  const root = $('#card');
  const bg = $('#card-bg');
  const inner = $('#card-in');
  const rain = makeRain($('#card-rain'), { count: 120 });
  let skip = null;

  root.addEventListener('click', () => { if (skip) skip(); });
  addEventListener('keydown', e => {
    if (root.hidden || !skip) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'z' || e.key === 'Z' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skip(); }
  }, { capture: true });

  // 1枚を見せる。ms たつか、クリックで次へ
  function hold(html, ms, cls) {
    return new Promise(res => {
      inner.className = 'card-in ' + cls;
      inner.innerHTML = html;
      void inner.offsetWidth;
      inner.classList.add('is-in');
      let done = false;
      const t = setTimeout(() => go(), REDUCE ? Math.min(ms, 1200) : ms);
      function go() {
        if (done) return;
        done = true;
        clearTimeout(t);
        skip = null;
        inner.classList.remove('is-in');
        inner.classList.add('is-out');
        setTimeout(res, REDUCE ? 0 : 420);
      }
      setTimeout(() => { if (!done) skip = go; }, 250);   // 前の画面のクリックで、すぐに飛ばないように
    });
  }

  async function play(id) {
    const ch = CHAPTERS[id];
    const pov = povOf(ch);
    preloadChapterArt(id);
    const art = await loadArt(chapterArt(id));
    root.style.setProperty('--pov', `var(--${pov.key})`);
    bg.style.backgroundImage = art ? `url("${art}")` : 'none';
    bg.classList.toggle('has-art', !!art);
    root.hidden = false;
    root.classList.remove('is-leaving');
    rain.start();
    sfx('card');
    if (firstOfAct(id)) {
      const A = ACTS[ch.act];
      const label = ch.act === 4 ? '第4幕（終章）' : `第${ch.act}幕`;
      const epi = A.epi ? `<p class="card-epi">${esc(A.epi[0])}</p><p class="card-epi-by">―― ${esc(A.epi[1])}</p>` : '';
      await hold(`<p class="card-kicker">${label}</p><h1 class="card-act">${esc(A.title)}</h1><p class="card-years">${esc(A.years)}</p>${epi}`, A.epi ? 5200 : 2600, 'is-act');
    }
    const [when, where] = String(ch.date).split('　');
    await hold(`
      <p class="card-kicker">第${ch.no}章</p>
      <h1 class="card-title">${esc(ch.title)}</h1>
      <p class="card-pov"><span>${esc(pov.name)}</span></p>
      <p class="card-date">${esc(when || '')}${where ? `<br>${esc(where)}` : ''}</p>`, 3400, 'is-chapter');
    root.classList.add('is-leaving');
    await new Promise(r => setTimeout(r, REDUCE ? 0 : 500));
    rain.stop();
    root.hidden = true;
  }

  return { play };
}

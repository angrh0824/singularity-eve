// 章の扉。章を始めるとき、画面全体に「第◯章　題名」を出してから物語に入る。幕の最初の章では、その前に幕の扉も出す。
// public/art/manifest.json を一度だけ読み、未生成スロットの fallback 解決と .mp4 有無判定をゼロ404で行う。
import { ART, FATE_FALLBACKS } from '../story/art.js';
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

export const ASSET_VER = 'v100';

// ./art/manifest.json のキャッシュ（{ webp: Set, mp4: Set, talk: Set, cuts: Set, cutWebp: Set }）
let artManifest = null;
let artManifestLoading = null;
const known = new Map();
const pending = new Map();

export function loadArtManifest() {
  if (artManifest) return Promise.resolve(artManifest);
  if (artManifestLoading) return artManifestLoading;
  if (typeof fetch !== 'function') return Promise.resolve(null);
  artManifestLoading = fetch(`./art/manifest.json?v=${ASSET_VER}`, { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (data && Array.isArray(data.webp)) {
        artManifest = {
          webp: new Set(data.webp),
          mp4: new Set(Array.isArray(data.mp4) ? data.mp4 : []),
          talk: new Set(Array.isArray(data.talk) ? data.talk : []),
          cuts: new Set(Array.isArray(data.cuts) ? data.cuts : []),
          cutWebp: new Set(Array.isArray(data.cutWebp) ? data.cutWebp : []),
        };
        for (const k of artManifest.webp) known.set(k, true);
      }
      return artManifest;
    })
    .catch(() => null);
  return artManifestLoading;
}
// 起動直後に並列読み込みしておく
loadArtManifest();

export const hasArtWebp = key => {
  if (!key) return false;
  if (artManifest) return artManifest.webp.has(key);
  return false;
};

// 正規キーが実在すればそのまま返し、未生成なら ART / FATE_FALLBACKS の代替キーへ自動着地する
export function resolveArtKey(key) {
  if (!key) return null;
  if (artManifest) {
    if (artManifest.webp.has(key)) return key;
    const fb = ART[key]?.fallback || FATE_FALLBACKS[key];
    if (fb && artManifest.webp.has(fb)) return fb;
    return fb || key;
  }
  const fb = ART[key]?.fallback || FATE_FALLBACKS[key];
  if (fb && known.get(key) !== true) return fb;
  return key;
}

export function hasArtVideo(key) {
  if (!key) return false;
  const rKey = resolveArtKey(key);
  if (artManifest) return artManifest.mp4.has(rKey);
  return !!(ART[rKey]?.video || ART[key]?.video);
}

export const hasCutVideo = id => !!(id && artManifest && artManifest.cuts && artManifest.cuts.has(id));
export const hasCutPoster = id => !!(id && artManifest && artManifest.cutWebp && artManifest.cutWebp.has(id));
export const hasTalkVideo = id => !!(id && artManifest && artManifest.talk && artManifest.talk.has(id));

// その章の最初の一枚絵（S があれば世界線・進路の when 条件に合うプロローグ絵を優先）
export function chapterArt(id, S = null) {
  const keys = Object.keys(ART);
  const fits = k => {
    try { return !ART[k].when || (S ? ART[k].when(S) : false); } catch (e) { return false; }
  };
  const proMatch = keys.find(k => (ART[k].chapter || 'ch14') === id && ART[k].scene === 'pro' && fits(k));
  if (proMatch) return proMatch;
  const uncond = keys.find(k => (ART[k].chapter || 'ch14') === id && !ART[k].when);
  if (uncond) return uncond;
  return keys.find(k => (ART[k].chapter || 'ch14') === id) || null;
}

// 画像が実際にあるかを確かめてから使う。manifest が読めていれば即座にゼロ404判定
export const artKnown = key => {
  if (!key) return false;
  const rKey = resolveArtKey(key);
  if (artManifest) return artManifest.webp.has(rKey);
  return known.get(rKey);
};

export function probeArt(key) {
  if (!key) return Promise.resolve(false);
  return loadArtManifest().then(m => {
    const rKey = resolveArtKey(key);
    if (m) {
      const ok = m.webp.has(rKey);
      known.set(rKey, ok);
      return ok;
    }
    if (known.has(rKey)) return known.get(rKey);
    if (pending.has(rKey)) return pending.get(rKey);
    const p = new Promise(res => {
      const img = new Image();
      img.onload = () => { known.set(rKey, true); res(true); };
      img.onerror = () => { known.set(rKey, false); res(false); };
      img.src = `./art/${rKey}.webp`;
    });
    pending.set(rKey, p);
    return p;
  });
}

export const loadArt = key => probeArt(key).then(ok => (ok ? `./art/${resolveArtKey(key)}.webp` : null));

// 章を始めるとき、その章の絵をまとめて確かめておく（章の扉を見ているあいだに終わる）
export const preloadChapterArt = id => Promise.all(
  Object.keys(ART)
    .filter(k => (ART[k].chapter || 'ch14') === id || (ART[k].also || []).some(x => x.chapter === id))
    .map(probeArt)
);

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

  async function play(id, carry = null) {
    const ch = CHAPTERS[id];
    const pov = povOf(ch);
    const stateLike = carry ? { carryIn: carry, ...carry } : null;
    preloadChapterArt(id);
    const art = await loadArt(chapterArt(id, stateLike));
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
      ${ch.sub ? `<p class="card-sub">${esc(ch.sub)}</p>` : ''}
      <p class="card-pov"><span>${esc(pov.name)}</span></p>
      <p class="card-date">${esc(when || '')}${where ? `<br>${esc(where)}` : ''}</p>`, 3400, 'is-chapter');
    root.classList.add('is-leaving');
    await new Promise(r => setTimeout(r, REDUCE ? 0 : 500));
    rain.stop();
    root.hidden = true;
  }

  return { play };
}

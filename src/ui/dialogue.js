// 会話の進行。体験版のエンジンを移したもの。
// 表示は2種類：マップの上に出る下の窓（panel）と、画面全体を使う場面（cinema）。
import { getState, record } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { fmt, store, save, QS } from '../story/common.js';
import { ART } from '../story/art.js';
import { sfx, ambient, music, playLineVoice, lineVoiceId, stopVoice, isVoiceSpeaking, onVoiceIdle, soundOn, voiceOn, duckMusicForBeat } from '../audio/sound.js';
import { speedFactor } from './settings.js';
import { POV_KEY, ASSET_VER, artKnown, probeArt, chapterArt, resolveArtKey, hasArtVideo, hasTalkVideo, hasCutVideo, hasCutPoster } from './card.js';
import { runAnalysis } from './analysis.js';
import { runTestimony } from './testimony.js';
import { runShutdown } from './shutdown.js';
import { runCrisis } from './crisis.js';
import { faceOf } from './faces.js';
import { pushLine, clearHistory } from './history.js';
import { aiTelemetryTag, maybeTamperBacklog, resetChapterMeta, mountChoiceMeta, noteChoicePicked } from './vesper-meta.js';
import { createInterrogator } from './interrogate.js';
import { decorateTerms, initTermPopup } from './terms.js';
const TOUCH = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');   // 指で触る端末

// 場面の中身と、場面に合わせて鳴らす音は、章ごとに src/story/chapters.js にある
const SC = () => chapter().SC;

const DEV = import.meta.env.DEV || QS.has('debug');
// その場面で出す一枚絵のキー（場所などで絵が変わる場面もある）
// also：同じ絵を、別の章の場面にも敷く（第1章の冒頭の、2年半後の夜など）
const artFor = (id, S) => Object.keys(ART).find(key => {
  const a = ART[key], ch = chapter().id;
  const here = ((a.chapter || 'ch14') === ch && a.scene === id) || (a.also || []).some(x => x.chapter === ch && x.scene === id);
  return here && (!a.when || a.when(S));
});

// 一枚絵の予定地（開発中だけ、画像がない場面に出す）
function artPlaceholder(key) {
  const fig = document.createElement('figure');
  fig.className = 'art is-empty';
  const cap = document.createElement('figcaption');
  cap.textContent = `一枚絵の予定地（public/art/${key}.webp）：${ART[key].desc}`;
  fig.append(cap);
  return fig;
}
// 動画がある場面は「冒頭の7秒シネマティック導入ショット」として1回だけ滑らかに再生し、
// 終端の1.1秒前から高精細な静止画(.webp)へクロスフェード着地させる（8秒ごとのプチッ飛びループを根絶）。
function backdropMedia(key, bg, { skipVideo = false } = {}) {
  const rKey = resolveArtKey(key);
  const img = new Image();
  img.alt = '';
  img.src = `./art/${rKey}.webp`;
  bg.append(img);
  if (hasArtVideo(key) && !skipVideo && !REDUCE) {
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');   // スマホで全画面にならないように
    vid.loop = false;
    vid.preload = 'auto';
    vid.className = 'cin-vid';
    let landed = false;
    const land = () => {
      if (landed || !vid.isConnected) return;
      landed = true;
      vid.classList.add('is-fading');
      setTimeout(() => { if (vid.isConnected) vid.remove(); }, 1250);
    };
    vid.addEventListener('loadeddata', () => {
      if (!vid.isConnected) return;
      vid.classList.add('is-live');
      vid.play().catch(land);
    }, { once: true });
    vid.addEventListener('timeupdate', () => {
      if (vid.duration && vid.currentTime >= Math.max(0.5, vid.duration - 1.15)) land();
    });
    vid.addEventListener('ended', land, { once: true });
    vid.addEventListener('error', () => vid.remove(), { once: true });
    vid.src = `./art/${rKey}.mp4`;
    bg.append(vid);
  }
}

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// いまの主人公の名前とAIの名前。章の途中で視点が変わる章は povFor / aiNameFor を持つ
const povName = () => { const ch = chapter(); return ch.povFor ? ch.povFor(getState()) : ch.pov; };
const aiName = () => { const ch = chapter(); return (ch.aiNameFor ? ch.aiNameFor(getState()) : ch.aiName) || 'ヴェスパー　Vesper-4'; };
const povLook = () => { const ch = chapter(); return (ch.lookFor ? ch.lookFor(getState()) : ch.look) || 'voss'; };

const WHO = {
  ai: () => aiName(),
  m: L => 'MESSAGE　' + L.s,
  s: L => L.s,
  you: () => povName(),
  era: L => L.d,
  sys: () => 'NOTE',
  th: () => povName(),
};

export function createDialogue({ hud, onHub, onEnd, onStageFocus, paused, playCard }) {
  const P = {
    root: $('#dlg'), box: $('#dlg-box'), face: $('#dlg-face'), who: $('#dlg-who'), text: $('#dlg-text'), next: $('#dlg-next'),
    choices: $('#dlg-choices'), timer: $('#dlg-timer'), bar: $('#dlg-timer-bar'), n: $('#dlg-timer-n'),
  };
  const C = {
    root: $('#cinema'), bg: $('#cin-bg'), scroller: $('#cin-scroll'), log: $('#cin-log'), card: $('#loc-card'),
    choices: $('#cin-choices'), timer: $('#cin-timer'), bar: $('#cin-timer-bar'), n: $('#cin-timer-n'),
  };

  let cur = null;
  let mode = null;
  let open = false;
  let Q = [];
  let qi = 0;
  let typing = null;
  let choicesUp = false;
  let shown = null;
  let contBtn = null;
  let busy = false;
  let tmr = null;
  let openedAt = 0;   // マップから会話に入った時刻。その直後のタップは数えない
  let choicesAt = 0;  // 選択肢が表示された時刻（迷いの秒数を観測）
  let lastTapAt = performance.now();
  let stopChoiceMeta = null;
  const interrogator = createInterrogator();
  const termPop = initTermPopup();
  const tooSoon = () => performance.now() - openedAt < 400;

  const R = () => (mode === 'cinema' ? C : P);
  const stage = $('#stage');

  // いま動かしている人の色（心の声、選択肢の印など）
  function setPov() {
    const name = povName() || '';
    const key = Object.keys(POV_KEY).find(k => name.includes(k));
    document.body.style.setProperty('--pov', `var(--${key ? POV_KEY[key] : 'voss'})`);
  }

  // 画面全体の場面の背景。同じ絵が続くときは、そのまま残す（文章は半透明の板の上に置くので、絵は暗くしない）
  let bgKey = null;
  let curCutId = null;
  let preloadCutEl = null;
  function preloadCut(id) {
    if (!id || !hasCutVideo(id)) return;
    if (preloadCutEl && preloadCutEl.dataset.vid === id) return;
    if (preloadCutEl) { try { preloadCutEl.removeAttribute('src'); preloadCutEl.load(); } catch (e) {} }
    const v = document.createElement('video');
    v.defaultMuted = true;
    v.muted = true;
    v.setAttribute('muted', '');
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.loop = false;
    v.preload = 'auto';
    v.className = 'cin-vid is-cut';
    if (hasCutPoster(id)) v.poster = `./art/cuts/${id}.webp?v=${ASSET_VER}`;
    v.dataset.vid = id;
    v.src = `./art/cuts/${id}.mp4?v=${ASSET_VER}`;
    try { v.load(); } catch (e) {}
    preloadCutEl = v;
  }
  // 話し手ごとのカット動画プレイリスト（例：['v_xxx', 'v_xxx_2']）とシネマ9:16縦動画のアンビエント背景
  let curCutBaseId = null;
  let cutPlaylist = [];
  let cutIdx = 0;
  function clearCutVideos() {
    curCutId = null;
    curCutBaseId = null;
    cutPlaylist = [];
    cutIdx = 0;
    duckMusicForBeat(false);
    if (preloadCutEl) { try { preloadCutEl.pause(); preloadCutEl.removeAttribute('src'); preloadCutEl.load(); } catch (e) {} preloadCutEl = null; }
    C.bg.classList.remove('is-vertical', 'is-has-cut');
    C.bg.querySelectorAll('video.cin-vid, video.cin-amb, img.cin-still, img.cin-amb').forEach(v => {
      if (v.tagName === 'VIDEO') { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
      v.remove();
    });
  }
  function preloadCutMedia(id) {
    if (!id) return;
    if (hasCutVideo(id)) {
      preloadCut(id);
    } else if (hasCutPoster(id)) {
      const im = new Image();
      im.src = `./art/cuts/${id}.webp?v=${ASSET_VER}`;
    }
  }
  function cleanupCutLayer(prevEls) {
    setTimeout(() => {
      prevEls.forEach(el => {
        if (el.isConnected) {
          if (el.tagName === 'VIDEO') { try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) {} }
          el.remove();
        }
      });
    }, 320);
  }
  // ナレーション行用の高精細9:16静止画カット（人物の無言フリーズを根絶し、映画的な静止画＋微細な呼吸ズームで魅せる）
  function loadCutStill(segId, nextVidId) {
    if (!segId || !hasCutPoster(segId)) return false;
    if (curCutId === segId) return true;
    curCutId = segId;
    if (nextVidId) preloadCutMedia(nextVidId);
    const prevEls = [...C.bg.querySelectorAll('video.cin-vid, video.cin-amb, img.cin-still, img.cin-amb')];
    prevEls.forEach(el => el.classList.add('is-prev'));

    const useAmb = matchMedia('(min-aspect-ratio: 1 / 1)').matches;
    const url = `./art/cuts/${segId}.webp?v=${ASSET_VER}`;

    C.bg.classList.add('is-has-cut', 'is-vertical', 'is-on');
    C.root.classList.add('has-art');

    if (useAmb) {
      const amb = document.createElement('img');
      amb.alt = '';
      amb.className = 'cin-amb is-live';
      amb.src = url;
      C.bg.append(amb);
    }

    const im = document.createElement('img');
    im.alt = '';
    im.className = 'cin-still is-cut';
    let shown = false;
    const show = () => {
      if (shown || !im.isConnected || curCutId !== segId) return;
      shown = true;
      requestAnimationFrame(() => im.classList.add('is-live'));
      cleanupCutLayer(prevEls);
    };
    im.addEventListener('load', show, { once: true });
    im.addEventListener('error', () => {
      if (im.isConnected) im.remove();
      if (curCutId === segId) curCutId = null;
    }, { once: true });
    im.src = url;
    C.bg.append(im);
    if (im.complete && im.naturalWidth > 0) show();
    return true;
  }
  function loadCutSegment(segId, baseId, nextVidId, { audio = false, manualPlay = false } = {}) {
    if (!segId || !hasCutVideo(segId)) return false;
    if (curCutId === segId) return true;
    curCutId = segId;
    const prevEls = [...C.bg.querySelectorAll('video.cin-vid, video.cin-amb, img.cin-still, img.cin-amb')];
    prevEls.forEach(v => { v.classList.add('is-prev'); });
    const prevVid = prevEls.find(el => el.tagName === 'VIDEO' && el.classList.contains('cin-vid'));
    const atSeam = !!(prevVid && (prevVid.ended || (prevVid.duration && (prevVid.duration - prevVid.currentTime) < 0.35)));

    const useAmb = matchMedia('(min-aspect-ratio: 1 / 1)').matches;
    const hasPoster = hasCutPoster(segId);
    const src = `./art/cuts/${segId}.mp4?v=${ASSET_VER}`;
    const posterUrl = hasPoster ? `./art/cuts/${segId}.webp?v=${ASSET_VER}` : '';
    const wantAudio = !!(audio && soundOn());
    duckMusicForBeat(wantAudio);

    C.bg.classList.add('is-has-cut');
    if (hasPoster) C.bg.classList.add('is-vertical');

    let amb = null;
    if (useAmb) {
      amb = document.createElement('video');
      amb.defaultMuted = true;
      amb.muted = true;
      amb.setAttribute('muted', '');
      amb.playsInline = true;
      amb.setAttribute('playsinline', '');
      amb.setAttribute('webkit-playsinline', '');
      amb.loop = false;
      amb.preload = 'auto';
      amb.className = 'cin-amb' + (atSeam ? ' is-chain' : '');
      if (posterUrl) amb.poster = posterUrl;
      amb.src = src;
    }

    const adopted = !!(preloadCutEl && preloadCutEl.dataset.vid === segId);
    const vid = adopted ? preloadCutEl : document.createElement('video');
    if (adopted) preloadCutEl = null;
    if (wantAudio) {
      vid.defaultMuted = false;
      vid.muted = false;
      vid.removeAttribute('muted');
      vid.volume = 0.88;
    } else {
      vid.defaultMuted = true;
      vid.muted = true;
      vid.setAttribute('muted', '');
    }
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');
    vid.setAttribute('webkit-playsinline', '');
    vid.loop = false;
    vid.preload = 'auto';
    vid.className = 'cin-vid is-cut' + (hasPoster && !prevEls.length ? ' is-poster-ready' : '') + (atSeam ? ' is-chain' : '');
    if (posterUrl && !vid.poster) vid.poster = posterUrl;

    let revealed = false;
    let cleaned = false;
    let seamTimer = null;
    const cleanupPrev = () => {
      if (cleaned) return;
      cleaned = true;
      if (seamTimer) { clearTimeout(seamTimer); seamTimer = null; }
      cleanupCutLayer(prevEls);
    };
    const reveal = (force = false) => {
      if (!vid.isConnected || curCutId !== segId) return;
      if (atSeam && !force && vid.readyState < 2) return;
      if (!revealed) {
        revealed = true;
        if (seamTimer) { clearTimeout(seamTimer); seamTimer = null; }
        const isVert = vid.videoHeight && vid.videoWidth ? vid.videoHeight > vid.videoWidth : hasPoster;
        C.bg.classList.toggle('is-vertical', isVert);
        requestAnimationFrame(() => {
          vid.classList.add('is-live');
          if (amb) {
            if (isVert) amb.classList.add('is-live');
            else amb.remove();
          }
        });
      }
      if (vid.readyState >= 2 || force) cleanupPrev();
    };
    vid.addEventListener('loadedmetadata', () => reveal(false), { once: true });
    vid.addEventListener('loadeddata', () => reveal(false), { once: true });
    vid.addEventListener('canplay', () => reveal(false), { once: true });
    vid.addEventListener('playing', () => reveal(false), { once: true });
    vid.addEventListener('ended', () => {
      if (wantAudio && curCutId === segId) duckMusicForBeat(false);
      if (curCutBaseId !== baseId) return;
      if (cutIdx + 1 < cutPlaylist.length) {
        cutIdx++;
        const nextSeg = cutPlaylist[cutIdx];
        const after = cutPlaylist[cutIdx + 1] || nextVidId;
        if (after) preloadCut(after);
        loadCutSegment(nextSeg, baseId, nextVidId, { audio });
      }
    }, { once: true });
    vid.addEventListener('error', () => {
      if (wantAudio && curCutId === segId) duckMusicForBeat(false);
      if (seamTimer) { clearTimeout(seamTimer); seamTimer = null; }
      if (vid.isConnected) vid.remove();
      if (amb && amb.isConnected) amb.remove();
      if (curCutId === segId) curCutId = null;
    }, { once: true });

    if (!adopted) vid.src = src;
    if (amb) C.bg.append(amb);
    C.bg.append(vid);
    C.root.classList.add('has-art');
    C.bg.classList.add('is-on');
    if (atSeam) seamTimer = setTimeout(() => { if (curCutId === segId && vid.isConnected) reveal(true); }, 320);
    else if (hasPoster) setTimeout(() => { if (curCutId === segId && vid.isConnected) cleanupPrev(); }, 600);
    // preloaded要素にはload()を呼ばない（デコード済み先頭フレームを破棄してしまうため）
    if (!adopted) { try { vid.load(); } catch (e) {} }
    if (!manualPlay) {
      vid.play().catch(() => {
        if (wantAudio) {
          vid.defaultMuted = true;
          vid.muted = true;
          vid.setAttribute('muted', '');
          duckMusicForBeat(false);
          vid.play().catch(() => {});
        }
      });
    }
    if (amb) {
      try { amb.load(); } catch (e) {}
      amb.play().catch(() => {});
    }
    if (vid.readyState >= (atSeam ? 2 : 1)) reveal(false);
    return true;
  }
  // セリフ・無言情景単位の連続シネマカット再生（audio: true のBEATカットは環境音つきで再生）
  function playCinemaCut(vidId, nextVidId, opts = {}) {
    if (!vidId) {
      if (nextVidId) preloadCutMedia(nextVidId);
      return false;
    }
    if (hasCutVideo(vidId)) {
      if (curCutBaseId === vidId) return true;
      const list = [vidId];
      for (let k = 2; k <= 4; k++) {
        const sub = `${vidId}_${k}`;
        if (hasCutVideo(sub)) list.push(sub);
        else break;
      }
      curCutBaseId = vidId;
      cutPlaylist = list;
      cutIdx = 0;
      preloadCutMedia(list[1] || nextVidId);
      return loadCutSegment(list[0], vidId, nextVidId, opts);
    }
    if (hasCutPoster(vidId)) {
      curCutBaseId = vidId;
      cutPlaylist = [];
      cutIdx = 0;
      return loadCutStill(vidId, nextVidId);
    }
    if (nextVidId) preloadCutMedia(nextVidId);
    return false;
  }
  function setBackdrop(key, opts = {}) {
    if (key && artKnown(key) === false) key = null;
    if (key === bgKey && !opts.force) return;
    bgKey = key;
    curCutId = null;
    curCutBaseId = null;
    cutPlaylist = [];
    cutIdx = 0;
    C.bg.classList.remove('is-on', 'is-vertical', 'is-has-cut');
    C.bg.innerHTML = '';
    C.root.classList.toggle('has-art', !!key);
    if (!key) return;
    backdropMedia(key, C.bg, opts);
    const on = () => { if (bgKey === key) requestAnimationFrame(() => C.bg.classList.add('is-on')); };
    if (artKnown(key)) on();
    else probeArt(key).then(ok => { if (ok) on(); else if (bgKey === key) setBackdrop(null); });
  }

  // 画面全体の場面は、ゆっくり現れて、ゆっくり消える（消えるあいだに、下のマップが見えてくる）
  let leaveT = null;
  function setMode(m) {
    mode = m;
    clearTimeout(leaveT);
    C.root.classList.remove('is-leaving');
    P.root.hidden = m !== 'panel';
    C.root.hidden = m !== 'cinema';
  }

  let movieActive = null;   // ワンカット統合映画シーンの再生状態
  function stopMovie() {
    if (!movieActive) return;
    const m = movieActive;
    movieActive = null;
    if (m.raf) cancelAnimationFrame(m.raf);
    if (m.chyronEl && m.chyronEl.isConnected) m.chyronEl.remove();
    if (m.unmuteBtn && m.unmuteBtn.isConnected) m.unmuteBtn.remove();
    C.root.classList.remove('is-movie');
    duckMusicForBeat(false);
  }
  function startMovie(mv, sc) {
    stopMovie();
    stopAuto();
    stopVoice();
    ambient(null);   // 映画トラック自身のリアル環境音を鳴らすため合成WebAudio環境音は消す
    C.root.classList.remove('is-beat');
    C.root.classList.add('is-movie');
    C.log.innerHTML = '';
    C.choices.innerHTML = '';
    if (mv.nextId) preloadCutMedia(mv.nextId);
    playCinemaCut(mv.id, mv.nextId || null, { audio: true, manualPlay: true });
    const vid = C.bg.querySelector('video.cin-vid.is-cut:not(.is-prev)');
    if (!vid) { C.root.classList.remove('is-movie'); advance(); return; }

    // 音声自動再生がモバイル制限で弾かれた場合のワンタップ解除ボタン
    let unmuteBtn = null;
    let autoplayMuted = false;
    const tryUnmute = () => {
      if (!autoplayMuted || !movieActive || movieActive.vid !== vid) return;
      autoplayMuted = false;
      vid.defaultMuted = false;
      vid.muted = !soundOn();
      vid.removeAttribute('muted');
      vid.volume = 0.94;
      if (soundOn()) duckMusicForBeat(true);
      vid.play().catch(() => {});
      if (unmuteBtn && unmuteBtn.isConnected) unmuteBtn.remove();
      unmuteBtn = null;
    };
    const showUnmute = () => {
      if (unmuteBtn || !movieActive || movieActive.vid !== vid) return;
      autoplayMuted = true;
      unmuteBtn = mk('button', 'movie-unmute', 'タップで音声オン');
      unmuteBtn.type = 'button';
      unmuteBtn.addEventListener('click', e => { e.stopPropagation(); tryUnmute(); });
      C.root.append(unmuteBtn);
      if (movieActive) movieActive.unmuteBtn = unmuteBtn;
    };
    if (soundOn()) {
      vid.defaultMuted = false;
      vid.muted = false;
      vid.removeAttribute('muted');
      vid.volume = 0.94;
      duckMusicForBeat(true);
      vid.play().catch(() => {
        vid.muted = true;
        vid.setAttribute('muted', '');
        duckMusicForBeat(false);
        showUnmute();
        vid.play().catch(() => {});
      });
    } else {
      vid.defaultMuted = true;
      vid.muted = true;
      vid.setAttribute('muted', '');
      vid.play().catch(() => {});
    }

    // 上部の映画チロン（数秒だけ静かに表示して消える）
    let chyronEl = null;
    if (mv.chyron) {
      chyronEl = mk('p', 'movie-chyron');
      const parts = String(mv.chyron).split('｜');
      if (parts.length >= 2) chyronEl.append(document.createTextNode(parts[0]), mk('small', '', parts.slice(1).join('　')));
      else chyronEl.textContent = mv.chyron;
      C.root.append(chyronEl);
    }

    const cues = Array.isArray(mv.cues) ? mv.cues : [];
    const logged = new Set();
    let activeIdx = -1;
    let finished = false;
    const at = cur;

    const finishMovie = (skipped = false) => {
      if (finished) return;
      finished = true;
      cues.forEach((c, idx) => {
        if (!logged.has(idx) && c.t) { logged.add(idx); pushLine(c.s || '', c.t); }
      });
      if (skipped) { try { vid.pause(); } catch (e) {} }
      stopMovie();
      if (!open || cur !== at) return;
      qi = Q.length;
      lastKind = 'sys';
      lastLen = skipped ? 0 : 4;
      const hasChoices = !!(typeof sc.choices === 'function' ? sc.choices(getState()) : sc.choices);
      if ((skipped || mv.autoNext) && !hasChoices && !sc.custom) {
        const target = typeof sc.next === 'function' ? sc.next(getState()) : sc.next;
        if (target) {
          if (mv.autoNext) music(null);
          go(target);
          return;
        }
      }
      showChoices();
    };

    const skipBtn = mk('button', 'movie-skip', 'スキップ ▸');
    skipBtn.type = 'button';
    skipBtn.addEventListener('click', e => { e.stopPropagation(); finishMovie(true); });
    C.choices.append(skipBtn);

    const state = { vid, chyronEl, unmuteBtn, raf: 0, finish: finishMovie, unmute: tryUnmute };
    movieActive = state;

    vid.addEventListener('ended', () => finishMovie(false), { once: true });
    vid.addEventListener('error', () => finishMovie(false), { once: true });

    const renderCue = idx => {
      C.log.innerHTML = '';
      if (idx < 0 || idx >= cues.length) return;
      const c = cues[idx];
      if (!logged.has(idx) && c.t) { logged.add(idx); pushLine(c.s || '', c.t); }
      const pov = povLook();
      const isYou = c.s === 'あなた';
      const f = c.s ? (isYou ? faceOf(null, pov, pov, c.emo) : faceOf(c.s, pov, null, c.emo)) : null;
      const el = mk('div', 'ln ln-s movie-sub' + (isYou ? ' you' : ''));
      const body = mk('div', 'cin-sbody');
      const who = mk('span', 'who');
      who.innerHTML = `<b>${esc(isYou ? povName() : (c.s || ''))}</b>${f && f.role && !isYou ? `<i class="rl">${esc(f.role)}</i>` : ''}`;
      const txt = mk('p', 'txt');
      txt.textContent = c.t || '';
      decorateTerms(txt);
      body.append(who, txt);
      el.append(body);
      C.log.append(el);
      scrollLog();
    };

    const chyronStart = mv.chyronStart ?? 0.35;
    const chyronEnd = mv.chyronEnd ?? 4.8;
    const loop = () => {
      if (movieActive !== state || finished) return;
      const holdPause = paused() || document.hidden || termPop.isOpen();
      if (holdPause && !vid.paused && !vid.ended) {
        try { vid.pause(); } catch (e) {}
      } else if (!holdPause && vid.paused && !vid.ended) {
        vid.play().catch(() => {});
      }
      if (!autoplayMuted) {
        const wantMute = !soundOn();
        if (vid.muted !== wantMute) {
          vid.muted = wantMute;
          duckMusicForBeat(!wantMute);
        }
      }
      const t = vid.currentTime || 0;
      if (chyronEl) chyronEl.classList.toggle('is-on', t >= chyronStart && t < chyronEnd);
      let hit = -1;
      for (let i = cues.length - 1; i >= 0; i--) {
        if (t >= cues[i].start && t < cues[i].end) { hit = i; break; }
      }
      if (hit !== activeIdx) {
        activeIdx = hit;
        renderCue(hit);
      }
      state.raf = requestAnimationFrame(loop);
    };
    state.raf = requestAnimationFrame(loop);
  }

  function close() {
    stopMovie();
    stopTimer();
    stopAuto();
    stopVoice();
    interrogator.hide();
    termPop.hide();
    if (stopChoiceMeta) { stopChoiceMeta(); stopChoiceMeta = null; }
    endCard(true);
    clearCutVideos();
    C.root.classList.remove('is-beat');
    const curS = getState();
    if (curS) curS._scene = null;
    open = false;
    typing = null;
    P.root.hidden = true;
    if (mode === 'cinema' && !REDUCE) {
      C.root.classList.add('is-leaving');
      leaveT = setTimeout(() => { C.root.hidden = true; C.root.classList.remove('is-leaving'); }, 480);
    } else C.root.hidden = true;
    mode = null;
  }

  // 時と場所の札。マップから画面全体の場面に入るときと、場面の途中で時や場所が大きく変わるときに、1秒半ほど出す。
  // クリックかキーで飛ばせる。章の扉のすぐあと（章の最初の場面）と「ここまでのこと」には出さない
  let cardT = null;
  let cardThen = null;
  function showCard(text, then) {
    const parts = String(text).split(/\u3000+/).map(s => s.trim()).filter(Boolean);
    const time = parts.find(p => /^\d{1,2}:\d{2}$/.test(p)) || '';
    const date = parts.find(p => p !== time && /\d+年|\d+月\d+日/.test(p)) || '';
    const place = parts.filter(p => p !== time && p !== date).join('　');
    $('#lc-date').textContent = date;
    $('#lc-time').textContent = time;
    $('#lc-place').textContent = place;
    C.card.hidden = false;
    C.card.classList.remove('out');
    void C.card.offsetWidth;
    sfx('loc');
    cardThen = then;
    cardT = setTimeout(() => endCard(), 1700);
  }
  function endCard(silent) {
    clearTimeout(cardT);
    if (!cardThen) return;
    const then = cardThen;
    cardThen = null;
    if (silent) { C.card.hidden = true; return; }
    C.card.classList.add('out');
    setTimeout(() => { if (!cardThen) C.card.hidden = true; }, 500);
    then();
  }

  // 全26曲のスタジオオーケストラBGMから、2012〜2045の各章・世界線・AI対話・危機に最も合う曲を選ぶ。
  function musicFor(ch, id, sc, S) {
    if (ch.musicFor) { const m = ch.musicFor(id, S); if (m !== undefined) return m; }
    if (id === 'coda' || id === 'claire1' || id === 'dau1' || id === 'scarf1' || id === 'home1') return 'family';
    const look = povLook();
    if (look === 'chen' && (/^(xn|r1_)/.test(id) || id === 'xuan1')) return 'xuanniao_talk';
    if (look !== 'chen' && (/^(ves|v_talk|asi|probe)/.test(id))) return 'vesper_talk';
    if (/^(aud|rlhf|nl|sc_anal)/.test(id)) return 'audit';
    const timed = typeof sc.timer === 'function' ? sc.timer(S) : sc.timer;
    if (sc.mode === 'cinema' && timed) {
      if (ch.id === 'ch12') return 'strait_crisis';
      if (ch.id === 'ch9' || ch.id === 'ch14') return 'committee_night';
      return 'tension';
    }
    if (ch.id === 'ch1') return id === 'cold' ? 'cold_open' : 'warehouse';
    if (ch.id === 'ch2') return 'warehouse';
    if (ch.id === 'ch3') return id === 'mercer_split' ? 'mercer_stage' : 'voss_sf';
    if (ch.id === 'ch4' || ch.id === 'ch6' || ch.id === 'ch10') return 'beijing';
    if (ch.id === 'ch5') return 'audit';
    if (ch.id === 'ch7') return S && S.worldline === 'open_wilds' ? 'stray_ai' : 'voss_sf';
    if (ch.id === 'ch8') return 'audit';
    if (ch.id === 'ch9') return sc.mode === 'cinema' ? 'committee_night' : 'voss_sf';
    if (ch.id === 'ch11' || ch.id === 'ch15') return 'geneva';
    if (ch.id === 'ch12') return 'strait_crisis';
    if (ch.id === 'ch13') return 'genius_nation';
    if (ch.id === 'ch14') return 'physical_rsi';
    if (sc.mode === 'cinema') {
      if (look === 'chen') return 'beijing';
      if (look === 'kane') return 'kane_dc';
      return 'voss_sf';
    }
    return undefined;
  }

  function go(id) {
    stopMovie();
    stopAuto();
    termPop.hide();
    const S = getState();
    if (id === 'hub') { S.echo = null; close(); music(null); if (!chapter().noHud) { sceneHid = false; hud.show(); } onHub(); return; }
    if (id === '__end') { S.echo = null; close(); onEnd(); return; }
    const sc = SC()[id];
    if (!sc) { console.error('scene not found:', id); close(); onHub(); return; }
    // 章の扉を後回しにした章では、この場面の前で扉を出す（扉が消えると、この場面が始まる）
    if (sc.chapterCard && playCard && !cardWait) {
      const p = playCard();
      if (p) { cardWait = true; C.choices.innerHTML = ''; p.then(() => { cardWait = false; go(id); }); return; }
    }
    if (cardThen) endCard(true);
    const prev = S.clock;
    const wasOpen = open && mode === 'panel';
    const prevMode = open ? mode : null;
    const firstOfChapter = S !== lastS;
    if (firstOfChapter) { clearHistory(); resetChapterMeta(); interrogator.resetChapter(); }
    lastS = S;
    if (stopChoiceMeta) { stopChoiceMeta(); stopChoiceMeta = null; }
    if (!open) openedAt = performance.now();
    cur = id;
    S._scene = id;
    if (sc.enter) sc.enter(S);
    // 全シネマ場面および noHud の場面では、探索用の上の帯（#hud）を自動で隠して没入感を最大化する
    const wantHideHud = (sc.mode || 'panel') === 'cinema' || !!sc.noHud || !!chapter().noHud;
    if (wantHideHud) { sceneHid = true; hud.hide(); }
    else if (sceneHid) { sceneHid = false; hud.show(); }
    setMode(sc.mode || 'panel');
    setPov();
    open = true;
    if (mode === 'panel' && onStageFocus && sc.cam) {
      onStageFocus(typeof sc.cam === 'function' ? sc.cam(S) : sc.cam);
    }
    stopTimer();
    const ch = chapter();
    if (ch.sounds[id]) sfx(ch.sounds[id]);
    if (mode === 'cinema') ambient(ch.sceneAmbient[id] || ch.cinemaAmbient);
    const cue = musicFor(ch, id, sc, S);
    if (cue !== undefined) music(cue);
    const place = typeof sc.place === 'function' ? sc.place(S) : (sc.place || '');
    hud.update(prev, mode === 'cinema' ? place : null);

    contBtn = null; shown = null; choicesUp = false;
    P.choices.innerHTML = ''; C.choices.innerHTML = '';
    Q = (sc.lines ? sc.lines(S) : []).filter(Boolean);
    qi = 0;

    if (mode === 'cinema') {
      C.log.innerHTML = '';
      // 「ここまでのこと」や専用絵のない outro には、その章の絵を敷いて暗転を避ける
      const dl = typeof sc.dateline === 'function' ? sc.dateline(S) : sc.dateline;
      const sceneArt = artFor(id, S);
      const art = sceneArt || ((typeof dl === 'string' && dl.startsWith('PROLOGUE')) || id === 'outro' ? chapterArt(ch.id, S) : null);
      const mv = typeof sc.movie === 'function' ? sc.movie(S) : sc.movie;
      const useMovie = !!(mv && mv.id && hasCutVideo(mv.id));
      const firstLine = Q.find(x => x && !['note', 'shot'].includes(x.k));
      const firstVidId = useMovie ? mv.id : (firstLine ? (firstLine.k === 'beat' ? firstLine.cut : lineVoiceId(firstLine, { pov: povName(), ai: aiName(), mode: 'cinema' })) : null);
      setBackdrop(art || null, { skipVideo: !!(firstVidId && (hasCutVideo(firstVidId) || hasCutPoster(firstVidId))) });
      if (sceneArt && DEV && artKnown(sceneArt) === false) C.log.append(artPlaceholder(sceneArt));
      const dateline = typeof sc.dateline === 'function' ? sc.dateline(S) : sc.dateline;
      const dtext = dateline || `${fmt(S.clock)}　${place}`;
      C.log.append(mk('p', 'ln-date', dtext));
      if (S.echo) {
        const e = mk('div', 'ln ln-s you'); e.append(mk('span', 'who', povName()), mk('p', 'txt', S.echo)); C.log.append(e);
        pushLine(povName(), S.echo);
      }
      C.scroller.scrollTop = 0;
      const prologue = typeof dateline === 'string' && dateline.startsWith('PROLOGUE');
      const jump = prevMode === 'cinema' && dateline && lastDateline && !lastDateline.startsWith('PROLOGUE') && dateline !== lastDateline;
      if (dateline) lastDateline = dateline;
      if (useMovie) {
        S.echo = null;
        startMovie(mv, sc);
        return;
      }
      if (!REDUCE && !firstOfChapter && !prologue && (prevMode !== 'cinema' || jump)) {
        S.echo = null;
        showCard(dtext, () => advance());
        return;
      }
    } else {
      if (S.echo) Q.unshift({ k: 'you', t: S.echo });
      P.who.textContent = '';
      P.text.textContent = '';
      P.next.hidden = true;
      if (!wasOpen) faceKey = undefined;   // マップから開いたときは、顔を最初から出し直す
    }
    S.echo = null;
    advance();
  }

  let lastS = null;
  let lastDateline = null;
  let cardWait = false;   // 章の扉を出しているあいだは、会話を進めない
  let sceneHid = false;   // noHud の場面で上の帯を隠しているか
  function advance() {
    if (movieActive) { if (movieActive.unmute) movieActive.unmute(); return; }
    stopAuto();
    if (!open || cardWait) return;
    if (cardThen) { endCard(); return; }
    if (choicesUp) { if (contBtn) contBtn.click(); return; }
    if (typing) { typing.finish(); return; }
    P.next.hidden = true;
    const more = C.log.querySelector('.more'); if (more) more.remove();
    if (qi < Q.length) {
      const L = Q[qi++];
      // 一度見た案内は、次からは飛ばす
      if (L.once) {
        const seen = store.tipsSeen || (store.tipsSeen = {});
        if (seen[L.once]) { advance(); return; }
        seen[L.once] = true;
        save();
      }
      // シネマ場面のカメラカット切替（SHOT('key')）
      if (L.k === 'shot') {
        if (mode === 'cinema' && L.art) setBackdrop(L.art);
        advance();
        return;
      }
      // 分かったことは、会話の窓を止めずに右上へ小さく出して、そのまま次の行へ進む
      if (L.k === 'note') { hud.toast(L.t, 'note'); advance(); return; }
      render(L, () => { if (qi >= Q.length) showChoices(); else showMore(); });
    } else showChoices();
  }

  // シネマ場面は映画のようにデフォルトで自動進行（#cin-auto で一時停止切替可）。通常会話は store.autoRead に従う
  const isMobileUi = () => TOUCH || window.innerWidth <= 820;
  const tapHintText = () => (isMobileUi() ? 'タップで進む ▾' : 'スペースキーかクリックで進む ▾');
  const isAutoNow = () => (mode === 'cinema' ? store.cinemaManual !== true : !!store.autoRead);
  function showMore() {
    const autoOn = isAutoNow();
    if (mode === 'cinema') {
      if (lastKind !== 'beat' || !autoOn) {
        C.log.append(mk('p', 'more' + (autoOn ? ' is-auto' : ''), autoOn ? '自動で進みます ▾' : tapHintText()));
        scrollLog();
      }
    }
    else { P.next.hidden = false; P.next.classList.toggle('is-auto', autoOn); }
    scheduleAuto(() => advance());
  }

  // 自動で読み進める（設定の「文章を自動で進める」）。読み終わるころに次の文へ進む。選択肢と遊びの画面では止まる
  // 場面の下の右端と、会話の窓の右上の「自動」でも切り替えられる（切り替えると、設定にも残る）
  const autoBtns = [$('#cin-auto'), $('#dlg-auto')].filter(Boolean);
  function paintAuto() {
    for (const b of autoBtns) {
      const on = b.id === 'cin-auto' ? store.cinemaManual !== true : !!store.autoRead;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
    }
  }
  for (const b of autoBtns) {
    b.addEventListener('pointerdown', e => e.stopPropagation());
    // 押したあとはフォーカスを外す（スペースキーで文を進めたときに、また切り替わらないように）
    b.addEventListener('click', e => {
      e.stopPropagation();
      b.blur();
      if (b.id === 'cin-auto') store.cinemaManual = !(store.cinemaManual === true);
      else store.autoRead = !store.autoRead;
      save();
      dispatchEvent(new Event('auto-change'));
    });
  }
  // 切り替えた瞬間に、いま待っている文から自動にする（または止める）
  function autoKick() {
    stopAuto();
    const autoOn = isAutoNow();
    const more = C.log.querySelector('.more');
    if (more) { more.className = 'more' + (autoOn ? ' is-auto' : ''); more.textContent = autoOn ? '自動で進みます ▾' : tapHintText(); }
    P.next.classList.toggle('is-auto', autoOn);
    if (!autoOn || !open || typing || cardWait) return;
    if (choicesUp) {
      if (contBtn && contTarget !== '__end') { const b = contBtn; scheduleAuto(() => { if (contBtn === b) b.click(); }); }
      return;
    }
    scheduleAuto(() => advance());
  }
  addEventListener('auto-change', () => { paintAuto(); autoKick(); });
  paintAuto();
  let contTarget = null;
  let autoT = null;
  let lastLen = 0;
  let lastKind = 'n';
  let lastBeatDur = 4500;
  function stopAuto() { clearTimeout(autoT); autoT = null; }
  function autoDelay() {
    if (lastKind === 'beat') return hasCutVideo(curCutId) ? 350 : (lastBeatDur || 4200);
    const per = lastKind === 'th' ? 110 : lastKind === 'big' ? 120 : lastKind === 'sys' ? 70 : 88;
    const base = lastKind === 'big' ? 1700 : 950;
    const f = speedFactor();
    const k = f >= 1.5 ? 1.3 : f <= 0.5 ? 0.8 : 1;
    return Math.min(9000, (base + per * lastLen) * k);
  }
  function scheduleAuto(fn) {
    stopAuto();
    if (!isAutoNow()) return;
    const at = cur;
    let beatWaitTries = 0;
    const tick = () => {
      autoT = null;
      if (!open || cur !== at || cardWait) return;
      if (paused() || document.hidden || !C.card.hidden) { autoT = setTimeout(tick, 400); return; }
      if (isVoiceSpeaking()) {
        onVoiceIdle(() => {
          if (!isAutoNow() || !open || cur !== at || cardWait) return;
          autoT = setTimeout(tick, 480);
        });
        return;
      }
      if (mode === 'cinema') {
        const activeVid = C.bg.querySelector('video.cin-vid.is-cut:not(.is-prev)');
        if (lastKind === 'beat' && hasCutVideo(curCutId) && (!activeVid || !activeVid.duration) && beatWaitTries < 8) {
          beatWaitTries++;
          autoT = setTimeout(tick, 300);
          return;
        }
        if (activeVid && !activeVid.paused && !activeVid.ended && activeVid.duration) {
          const remMs = Math.max(0, (activeVid.duration - activeVid.currentTime) * 1000);
          if (remMs > 40 && remMs < 17000) {
            let fired = false;
            const finishSeam = () => {
              if (fired) return;
              fired = true;
              if (!isAutoNow() || !open || cur !== at || cardWait) return;
              autoT = setTimeout(fn, 60);
            };
            activeVid.addEventListener('ended', finishSeam, { once: true });
            autoT = setTimeout(finishSeam, Math.ceil(remMs) + 350);
            return;
          }
        }
      }
      fn();
    };
    autoT = setTimeout(tick, isVoiceSpeaking() ? 450 : autoDelay());
  }

  function scrollLog() { C.scroller.scrollTop = C.scroller.scrollHeight; }

  /* ----- 1行を描く ----- */

  // 緊急速報テロップのフラッシュ表示（L.breaking のとき）
  let breakT = null;
  function flashBreaking(headline) {
    const bar = $('#breaking-bar');
    if (!bar) return;
    clearTimeout(breakT);
    $('#breaking-txt').textContent = headline;
    bar.hidden = false;
    bar.classList.remove('is-on');
    void bar.offsetWidth;
    bar.classList.add('is-on');
    breakT = setTimeout(() => { bar.classList.remove('is-on'); setTimeout(() => { bar.hidden = true; }, 350); }, 4200);
  }

  // ニューラリーズ侵食グリッチ演出（人間には読めない高密度記号が一瞬走ってから日本語へ復号される）
  const NEURAL_GLYPHS = '⟨⟩⟁⟐∇ψΩλ⊗⊕⧗⊞017FA9C';
  function triggerGlitchStage() {
    if (REDUCE) return;
    stage.classList.remove('is-glitching');
    void stage.offsetWidth;
    stage.classList.add('is-glitching');
    setTimeout(() => stage.classList.remove('is-glitching'), 460);
  }

  // 話し手の顔。同じ人が続くあいだは出し直さない。ヴェスパーと玄鳥は、声の輪で表す
  let faceKey;
  function clearTalkVideos(container) {
    if (!container) return;
    container.querySelectorAll('video.talk-vid').forEach(v => {
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
      v.remove();
    });
  }
  function attachTalkVideo(container, vidId) {
    if (!container) return;
    clearTalkVideos(container);
    if (REDUCE || !soundOn() || !voiceOn() || !vidId || !hasTalkVideo(vidId)) return;
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');
    vid.preload = 'auto';
    vid.className = 'talk-vid';
    let done = false;
    const finish = () => {
      if (done || !vid.isConnected) return;
      done = true;
      vid.classList.add('is-fading');
      setTimeout(() => { if (vid.isConnected) vid.remove(); }, 450);
    };
    vid.addEventListener('loadeddata', () => {
      if (!vid.isConnected) return;
      vid.classList.add('is-live');
      vid.play().catch(() => vid.remove());
    }, { once: true });
    vid.addEventListener('ended', finish, { once: true });
    vid.addEventListener('error', () => vid.remove(), { once: true });
    vid.src = `./art/talk/${vidId}.mp4`;
    container.append(vid);
  }

  function setFace(L, vidId = null) {
    let key = null;
    let f = null;
    if (L.k === 'ai') key = 'ai';
    else if (L.k === 's' || L.k === 'you' || L.k === 'th') {
      const pov = povLook();
      f = L.k === 's' && L.s !== 'あなた' ? faceOf(L.s, pov, null, L.emo) : faceOf(null, pov, pov, L.emo);
      if (f) key = f.url;
    }
    P.box.classList.toggle('has-face', !!key);
    if (key !== faceKey) {
      faceKey = key;
      P.face.innerHTML = '';
      P.face.className = 'dlg-face' + (f && f.painted ? ' is-painted' : '');
      if (key === 'ai') P.face.innerHTML = '<span class="orb"><i></i><i></i><i></i></span>';
      else if (f) { const img = new Image(); img.alt = ''; img.src = f.url; P.face.append(img); }
      if (key && !REDUCE) { P.face.classList.remove('swap'); void P.face.offsetWidth; P.face.classList.add('swap'); }
    } else {
      clearTalkVideos(P.face);
    }
    if ((L.k === 's' || L.k === 'you') && vidId) attachTalkVideo(P.face, vidId);
    return f;
  }

  // 履歴に残すときの、話し手の名前
  const whoOf = L => ({ s: L.s, ai: aiName(), m: 'MESSAGE　' + L.s, th: '心の声', you: povName(), era: L.d, news: 'ニュース', sys: '案内' }[L.k] || '');
  function render(L, done) {
    const waitSec = Math.max(0.3, Math.min(9.9, (performance.now() - lastTapAt) / 1000));
    lastTapAt = performance.now();
    lastLen = [...String(L.t || '') + String(L.sub || '')].length;
    lastKind = L.k;
    if (L.amb) ambient(L.amb);
    if (L.sfx) sfx(L.sfx);
    const vOpts = { pov: povName(), ai: aiName(), mode };
    if (L.k === 'beat') {
      stopVoice();
      lastBeatDur = L.dur || 4500;
      if (mode === 'cinema') {
        C.root.classList.add('is-beat');
        let nextCutId = null;
        for (let j = qi; j < Q.length; j++) {
          if (Q[j] && !['note', 'shot'].includes(Q[j].k)) {
            nextCutId = Q[j].k === 'beat' ? Q[j].cut : lineVoiceId(Q[j], vOpts);
            break;
          }
        }
        if (L.art && !hasCutVideo(L.cut) && !hasCutPoster(L.cut)) setBackdrop(L.art);
        playCinemaCut(L.cut, nextCutId, { audio: true });
        C.log.querySelectorAll('.ln:not(.ln-date)').forEach(n => n.remove());
        if (L.chyron) {
          const chEl = mk('p', 'ln beat-chyron');
          const parts = String(L.chyron).split('｜');
          if (parts.length >= 2) {
            chEl.append(document.createTextNode(parts[0]), mk('small', '', parts.slice(1).join('　')));
          } else {
            chEl.textContent = L.chyron;
          }
          C.log.append(chEl);
          scrollLog();
        }
      }
      done();
      return;
    }
    C.root.classList.remove('is-beat');
    duckMusicForBeat(false);
    const rawWho = whoOf(L);
    const rawText = L.k === 'news' ? `${L.t}　${L.sub || ''}` : L.t;
    const logEntry = maybeTamperBacklog(rawWho, rawText, chapter(), getState());
    pushLine(rawWho, logEntry.text, logEntry.tampered ? { tampered: true } : null);
    const vidId = lineVoiceId(L, vOpts);
    const voiced = playLineVoice(L, vOpts);
    let cutActive = false;
    if (mode === 'cinema') {
      let nextVidId = null;
      for (let j = qi; j < Q.length; j++) {
        if (Q[j] && !['note', 'shot'].includes(Q[j].k)) {
          nextVidId = Q[j].k === 'beat' ? Q[j].cut : lineVoiceId(Q[j], vOpts);
          break;
        }
      }
      cutActive = playCinemaCut(vidId, nextVidId);
    }
    if (L.glitch) { sfx('glitch'); triggerGlitchStage(); }
    interrogator.onLine(L, chapter(), getState(), cur, mode);
    const aiTel = L.k === 'ai' ? aiTelemetryTag(chapter(), waitSec) : '';
    if (mode === 'cinema') return renderCinema(L, done, voiced, aiTel, cutActive ? null : vidId);
    if (onStageFocus) {
      if (L.cam) onStageFocus(L.cam);
      else if (L.k === 's' && L.s && L.s !== 'あなた') {
        const hit = faceOf(L.s, povLook());
        if (hit && hit.look && hit.look !== povLook()) onStageFocus(hit.look);
      } else if (L.k === 'ai') {
        onStageFocus('terminal');
      }
    }
    P.box.className = 'dlg-box k-' + L.k + (L.glitch ? ' is-glitch-line' : '');
    const f = setFace(L, vidId);
    const who = WHO[L.k] ? WHO[L.k](L) : '';
    P.who.innerHTML = who
      ? `<span class="nm">${esc(who)}</span>${f && f.role && L.k === 's' ? `<span class="rl">${esc(f.role)}</span>` : ''}${aiTel ? `<span class="ai-tel">${esc(aiTel)}</span>` : ''}`
      : '';
    if (L.k === 'news') {
      sfx('news');
      if (L.breaking) flashBreaking(L.t);
      P.text.innerHTML = `<span class="news-h">${esc(L.t)}</span><span class="news-sub">${esc(L.sub)}</span>`;
      done();
      return;
    }
    const speed = L.k === 'you' || L.k === 'sys' ? 0 : L.k === 'ai' ? 26 : L.k === 'big' ? 45 : L.k === 'th' ? 24 : 16;
    const blip = voiced ? null : (L.k === 'ai' ? 'blipAi' : 'blip');
    typeInto(P.text, L.t, REDUCE ? 0 : speed, done, blip, L.glitch ? (L.raw || true) : false);
  }

  function renderCinema(L, done, voiced, aiTel = '', vidId = null) {
    let el;
    let txt;
    let speed = 16;
    switch (L.k) {
      case 's': {
        const isYou = L.s === 'あなた';
        const pov = povLook();
        const f = isYou ? faceOf(null, pov, pov, L.emo) : faceOf(L.s, pov, null, L.emo);
        const hideAv = C.root.classList.contains('has-art');
        el = mk('div', 'ln ln-s' + (isYou ? ' you' : '') + (f && !hideAv ? ' has-av' : ''));
        if (f && !hideAv) {
          const av = mk('span', 'cin-av' + (f.painted ? ' is-painted' : ''));
          const img = new Image();
          img.alt = '';
          img.src = f.url;
          av.append(img);
          if (vidId) attachTalkVideo(av, vidId);
          el.append(av);
        }
        const body = mk('div', 'cin-sbody');
        const who = mk('span', 'who');
        who.innerHTML = `<b>${esc(isYou ? povName() : L.s)}</b>${f && f.role && !isYou ? `<i class="rl">${esc(f.role)}</i>` : ''}`;
        txt = mk('p', 'txt');
        body.append(who, txt);
        el.append(body);
        break;
      }
      case 'ai': {
        el = mk('div', 'ln ln-ai has-av' + (L.glitch ? ' is-glitch-line' : ''));
        const av = mk('span', 'cin-av is-ai');
        av.innerHTML = '<span class="orb is-mini"><i></i><i></i><i></i></span>';
        const body = mk('div', 'cin-sbody');
        const w = mk('span', 'who', aiName() + (L.glitch ? '  //  NEURALESE DETECTED' : ''));
        if (aiTel) w.append(mk('span', 'ai-tel', aiTel));
        txt = mk('p', 'txt');
        body.append(w, txt);
        el.append(av, body);
        speed = 26;
        break;
      }
      case 'm': el = mk('div', 'ln ln-m'); el.append(mk('span', 'who', 'ENCRYPTED MESSAGE · ' + L.s)); txt = mk('p', 'txt'); el.append(txt); break;
      case 'news':
        sfx('news');
        if (L.breaking) flashBreaking(L.t);
        if (C.root.classList.contains('has-art')) {
          C.log.querySelectorAll('.ln:not(.ln-date)').forEach(n => n.remove());
        }
        el = mk('div', 'ln ln-news' + (L.breaking ? ' is-breaking' : ''));
        if (L.breaking) el.append(mk('span', 'news-tag', 'BREAKING NEWS'));
        el.append(mk('p', 'h', L.t), mk('p', 'sub', L.sub));
        if (C.root.classList.contains('has-art')) {
      C.log.querySelectorAll('.ln:not(.ln-date)').forEach(n => n.remove());
    }
    C.log.append(el); scrollLog(); done(); return;
      case 'big': el = mk('p', 'ln ln-big'); txt = el; speed = 55; break;
      case 'sys': el = mk('p', 'ln ln-sys'); txt = el; speed = 0; break;
      case 'th': el = mk('p', 'ln ln-th'); txt = el; speed = 24; break;
      case 'era': el = mk('div', 'ln ln-era'); el.append(mk('span', 'd', L.d)); txt = mk('p', 'txt'); el.append(txt); break;
      default: el = mk('p', 'ln ln-n'); txt = el;
    }
    if (C.root.classList.contains('has-art')) {
      C.log.querySelectorAll('.ln:not(.ln-date)').forEach(n => n.remove());
    }
    C.log.append(el);
    scrollLog();
    const blip = voiced ? null : (L.k === 'ai' ? 'blipAi' : null);
    typeInto(txt, L.t, REDUCE ? 0 : speed, () => { scrollLog(); done(); }, blip, L.glitch ? (L.raw || true) : false);
  }

  // 1文字ずつ出す。blip を渡すと、数文字ごとに小さな音を鳴らす。glitch 指定時は復号前のニューラリーズを走らせる
  function typeInto(el, text, speed, done, blip, glitch) {
    speed = speed ? Math.round(speed * speedFactor()) : 0;   // 設定の「文字の速さ」
    if (!speed) { el.textContent = text; decorateTerms(el); done(); return; }
    const chars = [...text];
    let i = 0;
    el.classList.add('typing');
    P.box.classList.add('is-talking');   // 話しているあいだ、声の輪が速く脈打つ
    const end = () => { clearInterval(iv); typing = null; el.textContent = text; decorateTerms(el); el.classList.remove('typing'); P.box.classList.remove('is-talking'); done(); };
    const scramble = n => {
      let s = '';
      for (let k = 0; k < n; k++) s += NEURAL_GLYPHS[Math.floor(Math.random() * NEURAL_GLYPHS.length)];
      return s;
    };
    const iv = setInterval(() => {
      i++;
      if (glitch && i < chars.length) {
        const tail = Math.min(4, chars.length - i);
        el.textContent = chars.slice(0, i).join('') + scramble(tail);
      } else {
        el.textContent = chars.slice(0, i).join('');
      }
      if (blip && i % 3 === 1 && chars[i - 1].trim()) sfx(blip);
      if (mode === 'cinema' && i % 8 === 0) scrollLog();
      if (i >= chars.length) end();
    }, speed);
    typing = { finish: end };
  }

  /* ----- 選択肢 ----- */

  function showChoices() {
    interrogator.hide();
    P.next.hidden = true;
    const more = C.log.querySelector('.more'); if (more) more.remove();
    choicesUp = true;
    const S = getState();
    const sc = SC()[cur];
    if (sc.custom === 'tally') { renderTally(() => continueBtn(sc)); return; }
    // 監査の謎解き：画面全体に重ねて遊び、終わったら結果を状態に書いて、次の場面へ
    if (sc.custom === 'analysis') {
      const at = cur;
      music('audit');
      runAnalysis(sc.analysis(S), r => {
        if (cur !== at) return;
        sc.result(getState(), r);
        hud.night();
        go(typeof sc.next === 'function' ? sc.next(getState()) : sc.next);
      }, paused);
      return;
    }
    // 同時に起きる危機をさばく：画面全体に重ねて遊び、終わったら結果を状態に書いて、次の場面へ
    if (sc.custom === 'crisis') {
      const at = cur;
      music('strait_crisis');
      runCrisis(sc.crisis(S), r => {
        if (cur !== at) return;
        sc.result(getState(), r);
        hud.night();
        go(typeof sc.next === 'function' ? sc.next(getState()) : sc.next);
      }, paused);
      return;
    }
    // 止める操作：画面全体に重ねて遊び、終わったら結果を状態に書いて、次の場面へ
    if (sc.custom === 'shutdown') {
      const at = cur;
      music('shutdown');
      runShutdown(sc.shutdown(S), r => {
        if (cur !== at) return;
        sc.result(getState(), r);
        hud.night();
        go(typeof sc.next === 'function' ? sc.next(getState()) : sc.next);
      }, paused);
      return;
    }
    // 証言の食い違いを突く：画面全体に重ねて遊び、終わったら結果を状態に書いて、次の場面へ
    if (sc.custom === 'testimony') {
      const at = cur;
      music('testimony');
      runTestimony(sc.testimony(S), r => {
        if (cur !== at) return;
        sc.result(getState(), r);
        hud.night();
        go(typeof sc.next === 'function' ? sc.next(getState()) : sc.next);
      });
      return;
    }
    let ch = typeof sc.choices === 'function' ? sc.choices(S) : sc.choices;
    if (!ch && cur && cur.startsWith('after_')) {
      const curCh = chapter();
      const mains = Object.values((curCh && curCh.main) || {});
      if (curCh && curCh.deadline > 0 && S.clock < curCh.deadline && mains.length > 0 && mains.every(m => S.visited && S.visited[m.key])) {
        ch = [
          { label: '決断の時刻へ進む', sub: 'すべての主要人物と会話済み', fx: st => { st.clock = Math.max(st.clock, curCh.deadline); }, next: 'hub' },
          { label: 'もう少し部屋を調べる', next: 'hub' },
        ];
      }
    }
    if (!ch) { continueBtn(sc); return; }
    const box = R().choices;
    box.innerHTML = '';
    const vis = ch.filter(c => !c.timeout);
    const onTimeout = ch.find(c => c.timeout) || ch.find(c => c.def);
    vis.forEach((c, i) => {
      const b = mk('button', 'choice');
      b.type = 'button';
      b.style.setProperty('--i', i);
      c._btn = b;
      b.innerHTML = `<span class="k">${i + 1}</span><span class="lab">${esc(c.label)}${c.sub ? `<span class="sub">${esc(c.sub)}</span>` : ''}</span><span class="tm">${c.time ? esc(c.time) : ''}</span>`;
      if (c.disabled) b.disabled = true;
      b.addEventListener('click', e => { e.stopPropagation(); if (!tooSoon()) pick(c); });
      box.append(b);
    });
    shown = vis;
    choicesAt = performance.now();
    if (stopChoiceMeta) stopChoiceMeta();
    stopChoiceMeta = mountChoiceMeta(box, vis, chapter(), S);
    const tsec = typeof sc.timer === 'function' ? sc.timer(S) : sc.timer;   // 制限時間は、場面の状態で変えられる
    if (tsec && store.timers !== false && !store.streamer && onTimeout) {
      const at = cur;
      startTimer(tsec, () => { if (cur === at && choicesUp) pick(onTimeout); });
    }
  }

  function continueBtn(sc) {
    const target = typeof sc.next === 'function' ? sc.next(getState()) : sc.next;
    contTarget = target;
    if (mode === 'cinema') {
      C.choices.innerHTML = '';
      const b = mk('button', 'continue', target === '__end' ? '結末へ' : '続ける');
      b.type = 'button';
      b.addEventListener('click', e => { e.stopPropagation(); if (!busy) go(target); });
      C.choices.append(b);
      contBtn = b;
    } else {
      // 下の窓では、右下の ▼ が「続ける」を兼ねる
      P.next.hidden = false;
      contBtn = { click: () => { if (!busy) go(target); } };
    }
    shown = null;
    // 自動で読み進めるときは、最後の文を読み終わるころに、次の場面へ（章の終わりの「結末へ」では止まる）
    if (target !== '__end') { const b = contBtn; scheduleAuto(() => { if (contBtn === b) b.click(); }); }
  }

  function pick(c) {
    stopAuto();
    stopVoice();
    termPop.hide();
    if (stopChoiceMeta) { stopChoiceMeta(); stopChoiceMeta = null; }
    if (busy || c.disabled) return;
    if (choicesAt) noteChoicePicked(c.id, (performance.now() - choicesAt) / 1000, chapter().no);
    lastTapAt = performance.now();
    busy = true;
    stopTimer();
    sfx('confirm');
    const box = R().choices;
    if (c._btn && c._btn.isConnected) { c._btn.classList.add('is-picked'); box.classList.add('is-locked'); }
    const S = getState();
    S.last = c.id || null;
    if (c.id) record(c.id);
    if (c.fx) c.fx(S);
    hud.night();
    const sc = SC()[cur];
    const nx = c.next || (typeof sc.next === 'function' ? sc.next(S) : sc.next);
    if (nx === 'hub' || nx === '__end') {
      if (!c.noEcho && (c.say || c.label)) pushLine(povName(), c.say || c.label);
      S.echo = null;
    } else {
      S.echo = c.noEcho ? null : (c.say || c.label);
    }
    setTimeout(() => { busy = false; box.classList.remove('is-locked'); go(nx); }, REDUCE || !c._btn ? 140 : 460);
  }

  /* ----- 制限時間 ----- */

  function startTimer(sec, onEnd) {
    stopTimer();
    const r = R();
    r.timer.hidden = false;
    let left = sec * 1000;
    let last = performance.now();
    let lastSec = Math.ceil(left / 1000);
    const step = () => {
      const now = performance.now();
      if (!document.hidden && !paused()) left -= Math.min(250, now - last);
      last = now;
      const s = Math.ceil(left / 1000);
      if (s !== lastSec && s > 0) { lastSec = s; sfx(s <= 3 ? 'tickHot' : 'tick'); }
      r.bar.style.transform = `scaleX(${Math.max(0, left / (sec * 1000))})`;
      r.n.textContent = (Math.max(0, left) / 1000).toFixed(1);
      r.timer.classList.toggle('is-low', left < 3000);
      stage.classList.toggle('is-urgent', left < 3000 && left > 0);
      if (left <= 0) { stopTimer(); onEnd(); }
    };
    step();
    tmr = setInterval(step, 50);
  }

  function stopTimer() {
    if (tmr) clearInterval(tmr);
    tmr = null;
    P.timer.hidden = true;
    C.timer.hidden = true;
    stage.classList.remove('is-urgent');
  }

  /* ----- 投票の開票 ----- */

  function renderTally(done) {
    const t = getState().tally;
    const box = mk('div', 'tally');
    C.log.append(box);
    let i = 0;
    const step = () => {
      if (i >= t.members.length) {
        const sum = mk('div', 'tally-sum');
        sum.append(mk('span', 'f', `凍結 ${t.freeze}`), mk('span', 'sep', '—'), mk('span', 'c', `続行 ${t.cont}`));
        box.append(sum);
        C.log.append(mk('p', 'ln ln-big', t.result === 'freeze' ? 'ヴェスパーの凍結が決まった。' : 'ヴェスパーの続行が決まった。'));
        sfx('verdict');
        scrollLog();
        done();
        return;
      }
      sfx('vote');
      const [nm, rl, v] = t.members[i++];
      const row = mk('div', 'tally-row');
      const who = mk('span', 'nm', nm);
      who.append(mk('span', 'rl', rl));
      row.append(who, mk('span', 'vchip ' + (v === true ? 'f' : v === false ? 'c' : 'a'), v === true ? '凍結' : v === false ? '続行' : '棄権'));
      box.append(row);
      scrollLog();
      setTimeout(step, REDUCE ? 0 : 520);
    };
    step();
  }

  /* ----- 入力 ----- */

  P.box.addEventListener('click', e => { if (e.target.closest('.term-chip, #term-pop')) return; if (!tooSoon()) advance(); });
  C.scroller.addEventListener('click', e => { if (e.target.closest('.term-chip, #term-pop')) return; if (!tooSoon()) advance(); });
  // 画面の下の帯（選択肢の置き場）の、ボタンのないところを押しても進む（スマホで親指が届くところ）
  const dock = C.root.querySelector('.cin-dock');
  if (dock) dock.addEventListener('click', e => { if (e.target.closest('button, .term-chip, #term-pop')) return; if (!tooSoon()) advance(); });

  function key(e) {
    if (termPop.isOpen() && e.key === 'Escape') { termPop.hide(); return true; }
    if (interrogator.handleKey(e)) return true;
    if (!open) return false;
    if (/^[1-9]$/.test(e.key) && shown) {
      const c = shown[+e.key - 1];
      if (c) pick(c);
      return true;
    }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'z' || e.key === 'Z') {
      if (e.target.closest && e.target.closest('button')) return false;
      advance();
      return true;
    }
    return false;
  }

  // 会話の窓の外（地図）をタップしたとき。選択肢が出ていなければ、先へ進む
  const tap = () => { if (open && mode !== 'cinema' && !tooSoon()) advance(); };

  return {
    start: go,
    abort: () => { interrogator.closeModal(); close(); },
    isOpen: () => open,
    isProbeOpen: () => interrogator.isModalOpen(),
    closeProbe: () => interrogator.closeModal(),
    key,
    tap,
  };
}

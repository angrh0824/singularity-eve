// 会話の進行。体験版のエンジンを移したもの。
// 表示は2種類：マップの上に出る下の窓（panel）と、画面全体を使う場面（cinema）。
import { getState, record } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { fmt, store, save, QS } from '../story/common.js';
import { ART } from '../story/art.js';
import { sfx, ambient, music } from '../audio/sound.js';
import { speedFactor } from './settings.js';
import { POV_KEY, artKnown, probeArt, chapterArt } from './card.js';
import { runAnalysis } from './analysis.js';
import { runTestimony } from './testimony.js';
import { runShutdown } from './shutdown.js';
import { runCrisis } from './crisis.js';
import { faceOf } from './faces.js';

// 場面の中身と、場面に合わせて鳴らす音は、章ごとに src/story/chapters.js にある
const SC = () => chapter().SC;

const DEV = import.meta.env.DEV || QS.has('debug');
// その場面で出す一枚絵のキー（場所などで絵が変わる場面もある）
const artFor = (id, S) => Object.keys(ART).find(key => (ART[key].chapter || 'ch14') === chapter().id && ART[key].scene === id && (!ART[key].when || ART[key].when(S)));

// 一枚絵の予定地（開発中だけ、画像がない場面に出す）
function artPlaceholder(key) {
  const fig = document.createElement('figure');
  fig.className = 'art is-empty';
  const cap = document.createElement('figcaption');
  cap.textContent = `一枚絵の予定地（public/art/${key}.webp）：${ART[key].desc}`;
  fig.append(cap);
  return fig;
}
// 一枚絵を、画面全体の場面の背景に敷く（絵があるときだけ）。
// art.js で video を決めた絵は、public/art/<キー>.mp4 があれば、読みこめた時点で静止画と入れ替えて流す（音なし）。
// 動画がなければ静止画のまま。「動きを減らす」設定の人には流さない。'once' は一度流して最後の場面で止め、'loop' はくり返す
function backdropMedia(key, bg) {
  const img = new Image();
  img.alt = '';
  img.src = `./art/${key}.webp`;
  bg.append(img);
  const mode = ART[key].video;
  if (mode && !REDUCE) {
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');   // スマホで全画面にならないように
    vid.loop = mode === 'loop';
    vid.preload = 'auto';
    vid.hidden = true;
    vid.addEventListener('loadeddata', () => {
      if (!vid.isConnected) return;
      img.remove();
      vid.hidden = false;
      vid.play().catch(() => {});   // 自動で流せない端末では、最初の場面の静止画として残る
    }, { once: true });
    vid.addEventListener('error', () => vid.remove(), { once: true });
    vid.src = `./art/${key}.mp4`;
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

export function createDialogue({ hud, onHub, onEnd, paused }) {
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
  function setBackdrop(key) {
    if (key && artKnown(key) === false) key = null;
    if (key === bgKey) return;
    bgKey = key;
    C.bg.classList.remove('is-on');
    C.bg.innerHTML = '';
    C.root.classList.toggle('has-art', !!key);
    if (!key) return;
    backdropMedia(key, C.bg);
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

  function close() {
    stopTimer();
    endCard(true);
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

  // 場面に合わせて音楽を選ぶ。undefined なら、いま鳴っている曲のまま。
  // 章の「ここまでのこと」は始まりの曲、制限時間つきの決断は張りつめた曲（章の終わりまで続く）、章の終わりの家族の場面は家族の曲。
  // マップに戻ると止める（歩いているあいだは環境音だけ）。章ごとに決めたいときは、章の設定の musicFor(場面, 状態) で
  function musicFor(ch, id, sc, S) {
    if (ch.musicFor) { const m = ch.musicFor(id, S); if (m !== undefined) return m; }
    if (id === 'coda' || id === 'coda2') return 'family';
    if (typeof sc.dateline === 'string' && sc.dateline.startsWith('PROLOGUE')) return 'theme';
    const timed = typeof sc.timer === 'function' ? sc.timer(S) : sc.timer;
    if (sc.mode === 'cinema' && timed) return 'tension';
    return undefined;
  }

  function go(id) {
    const S = getState();
    if (id === 'hub') { close(); music(null); onHub(); return; }
    if (id === '__end') { close(); onEnd(); return; }
    const sc = SC()[id];
    if (!sc) { console.error('scene not found:', id); close(); onHub(); return; }
    if (cardThen) endCard(true);
    const prev = S.clock;
    const wasOpen = open && mode === 'panel';
    const prevMode = open ? mode : null;
    const firstOfChapter = S !== lastS;
    lastS = S;
    if (!open) openedAt = performance.now();
    cur = id;
    if (sc.enter) sc.enter(S);
    setMode(sc.mode || 'panel');
    setPov();
    open = true;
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
      // 「ここまでのこと」には、章の扉と同じ絵を敷いて、扉からそのまま物語に入る
      const dl = typeof sc.dateline === 'function' ? sc.dateline(S) : sc.dateline;
      const sceneArt = artFor(id, S);
      const art = sceneArt || (typeof dl === 'string' && dl.startsWith('PROLOGUE') ? chapterArt(ch.id) : null);
      setBackdrop(art || null);
      if (sceneArt && DEV && artKnown(sceneArt) === false) C.log.append(artPlaceholder(sceneArt));
      const dateline = typeof sc.dateline === 'function' ? sc.dateline(S) : sc.dateline;
      const dtext = dateline || `${fmt(S.clock)}　${place}`;
      C.log.append(mk('p', 'ln-date', dtext));
      if (S.echo) {
        const e = mk('div', 'ln ln-s you'); e.append(mk('span', 'who', povName()), mk('p', 'txt', S.echo)); C.log.append(e);
      }
      C.scroller.scrollTop = 0;
      const prologue = typeof dateline === 'string' && dateline.startsWith('PROLOGUE');
      const jump = prevMode === 'cinema' && dateline && lastDateline && !lastDateline.startsWith('PROLOGUE') && dateline !== lastDateline;
      if (dateline) lastDateline = dateline;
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
  function advance() {
    if (!open) return;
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
      // 分かったことは、会話の窓を止めずに右上へ小さく出して、そのまま次の行へ進む
      if (L.k === 'note') { hud.toast(L.t, 'note'); advance(); return; }
      render(L, () => { if (qi >= Q.length) showChoices(); else showMore(); });
    } else showChoices();
  }

  function showMore() {
    if (mode === 'cinema') { C.log.append(mk('p', 'more', 'スペースキーかクリックで進む ▾')); scrollLog(); }
    else P.next.hidden = false;
  }

  function scrollLog() { C.scroller.scrollTop = C.scroller.scrollHeight; }

  /* ----- 1行を描く ----- */

  // 話し手の顔。同じ人が続くあいだは出し直さない。ヴェスパーと玄鳥は、声の輪で表す
  let faceKey;
  function setFace(L) {
    let key = null;
    let f = null;
    if (L.k === 'ai') key = 'ai';
    else if (L.k === 's' || L.k === 'you' || L.k === 'th') {
      const pov = povLook();
      f = L.k === 's' && L.s !== 'あなた' ? faceOf(L.s, pov) : faceOf(null, pov, pov);
      if (f) key = f.url;
    }
    P.box.classList.toggle('has-face', !!key);
    if (key === faceKey) return f;
    faceKey = key;
    P.face.innerHTML = '';
    P.face.className = 'dlg-face' + (f && f.painted ? ' is-painted' : '');
    if (key === 'ai') P.face.innerHTML = '<span class="orb"><i></i><i></i><i></i></span>';
    else if (f) { const img = new Image(); img.alt = ''; img.src = f.url; P.face.append(img); }
    if (key && !REDUCE) { P.face.classList.remove('swap'); void P.face.offsetWidth; P.face.classList.add('swap'); }
    return f;
  }

  function render(L, done) {
    if (mode === 'cinema') return renderCinema(L, done);
    P.box.className = 'dlg-box k-' + L.k;
    const f = setFace(L);
    const who = WHO[L.k] ? WHO[L.k](L) : '';
    P.who.innerHTML = who ? `<span class="nm">${esc(who)}</span>${f && f.role && L.k === 's' ? `<span class="rl">${esc(f.role)}</span>` : ''}` : '';
    if (L.k === 'news') {
      P.text.innerHTML = `<span class="news-h">${esc(L.t)}</span><span class="news-sub">${esc(L.sub)}</span>`;
      done();
      return;
    }
    const speed = L.k === 'you' || L.k === 'sys' ? 0 : L.k === 'ai' ? 26 : L.k === 'big' ? 45 : L.k === 'th' ? 24 : 16;
    typeInto(P.text, L.t, REDUCE ? 0 : speed, done, L.k === 'ai' ? 'blipAi' : 'blip');
  }

  function renderCinema(L, done) {
    let el;
    let txt;
    let speed = 16;
    switch (L.k) {
      case 's': el = mk('div', 'ln ln-s' + (L.s === 'あなた' ? ' you' : '')); el.append(mk('span', 'who', L.s)); txt = mk('p', 'txt'); el.append(txt); break;
      case 'ai': el = mk('div', 'ln ln-ai'); el.append(mk('span', 'who', aiName())); txt = mk('p', 'txt'); el.append(txt); speed = 26; break;
      case 'm': el = mk('div', 'ln ln-m'); el.append(mk('span', 'who', 'MESSAGE　' + L.s)); txt = mk('p', 'txt'); el.append(txt); break;
      case 'news': el = mk('div', 'ln ln-news'); el.append(mk('p', 'h', L.t), mk('p', 'sub', L.sub)); C.log.append(el); scrollLog(); done(); return;
      case 'big': el = mk('p', 'ln ln-big'); txt = el; speed = 55; break;
      case 'sys': el = mk('p', 'ln ln-sys'); txt = el; speed = 0; break;
      case 'th': el = mk('p', 'ln ln-th'); txt = el; speed = 24; break;
      case 'era': el = mk('div', 'ln ln-era'); el.append(mk('span', 'd', L.d)); txt = mk('p', 'txt'); el.append(txt); break;
      default: el = mk('p', 'ln ln-n'); txt = el;
    }
    C.log.append(el);
    scrollLog();
    typeInto(txt, L.t, REDUCE ? 0 : speed, () => { scrollLog(); done(); }, L.k === 'ai' ? 'blipAi' : null);
  }

  // 1文字ずつ出す。blip を渡すと、数文字ごとに小さな音を鳴らす
  function typeInto(el, text, speed, done, blip) {
    speed = speed ? Math.round(speed * speedFactor()) : 0;   // 設定の「文字の速さ」
    if (!speed) { el.textContent = text; done(); return; }
    const chars = [...text];
    let i = 0;
    el.classList.add('typing');
    P.box.classList.add('is-talking');   // 話しているあいだ、声の輪が速く脈打つ
    const end = () => { clearInterval(iv); typing = null; el.textContent = text; el.classList.remove('typing'); P.box.classList.remove('is-talking'); done(); };
    const iv = setInterval(() => {
      i++;
      el.textContent = chars.slice(0, i).join('');
      if (blip && i % 3 === 1 && chars[i - 1].trim()) sfx(blip);
      if (mode === 'cinema' && i % 8 === 0) scrollLog();
      if (i >= chars.length) end();
    }, speed);
    typing = { finish: end };
  }

  /* ----- 選択肢 ----- */

  function showChoices() {
    P.next.hidden = true;
    const more = C.log.querySelector('.more'); if (more) more.remove();
    choicesUp = true;
    const S = getState();
    const sc = SC()[cur];
    if (sc.custom === 'tally') { renderTally(() => continueBtn(sc)); return; }
    // 監査の謎解き：画面全体に重ねて遊び、終わったら結果を状態に書いて、次の場面へ
    if (sc.custom === 'analysis') {
      const at = cur;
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
      runTestimony(sc.testimony(S), r => {
        if (cur !== at) return;
        sc.result(getState(), r);
        hud.night();
        go(typeof sc.next === 'function' ? sc.next(getState()) : sc.next);
      });
      return;
    }
    const ch = typeof sc.choices === 'function' ? sc.choices(S) : sc.choices;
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
    const tsec = typeof sc.timer === 'function' ? sc.timer(S) : sc.timer;   // 制限時間は、場面の状態で変えられる
    if (tsec && store.timers !== false && onTimeout) {
      const at = cur;
      startTimer(tsec, () => { if (cur === at && choicesUp) pick(onTimeout); });
    }
  }

  function continueBtn(sc) {
    const target = typeof sc.next === 'function' ? sc.next(getState()) : sc.next;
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
  }

  function pick(c) {
    if (busy || c.disabled) return;
    busy = true;
    stopTimer();
    sfx('confirm');
    const box = R().choices;
    if (c._btn && c._btn.isConnected) { c._btn.classList.add('is-picked'); box.classList.add('is-locked'); }
    const S = getState();
    S.last = c.id || null;
    S.echo = c.noEcho ? null : (c.say || c.label);
    if (c.id) record(c.id);
    if (c.fx) c.fx(S);
    hud.night();
    const sc = SC()[cur];
    const nx = c.next || (typeof sc.next === 'function' ? sc.next(S) : sc.next);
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

  P.box.addEventListener('click', () => { if (!tooSoon()) advance(); });
  C.scroller.addEventListener('click', () => { if (!tooSoon()) advance(); });

  function key(e) {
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

  return { start: go, isOpen: () => open, key };
}

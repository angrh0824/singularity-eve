// 全画面の画面：タイトル、章を選ぶ、結末と真実、フローチャート、人物と用語、設定。
// 初めて遊ぶ人は、タイトルから第1章に入り、章の終わりの「次の章へ」で順に進む。たどり着いた章だけを「章を選ぶ」に並べる（progress.js）。
import { getState, record } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { CHAPTERS, ORDER, ACTS } from '../story/chapters.js';
import { ART } from '../story/art.js';
import * as ch11 from '../story/ch11.js';
import { pickEnding, ENDINGS, TRUTH, carryOut as carryOut14 } from '../story/ch14.js';
import * as ch15 from '../story/ch15.js';
import { AUDIT12 } from '../story/ch12.js';
import { AUDIT28 } from '../story/ch28.js';
import { DRAFT17 } from '../story/ch17.js';
import { SEAT25 } from '../story/ch25.js';
import { AUDIT29 } from '../story/ch29.js';
import * as ch32 from '../story/ch32.js';
import { FATES } from '../story/finale.js';
import { mysteryStats, tierForCount } from '../story/mysteries.js';
import { withPersonal, closeness } from '../story/personal.js';
import { unlockTrophy } from './achievements.js';
import { fmt, found, store, save } from '../story/common.js';
import { ambient, music, sfx, stopVoice } from '../audio/sound.js';
import { createCard, povOf, loadArt } from './card.js';
import { reached, reachedCount, playedBefore, markDone, continueTarget, finishedYear, unlockAll } from './progress.js';
import { hostLines } from './host.js';
import { makeRain } from './rain.js';
import { historyLines } from './history.js';
import { mountShareCard } from './share.js';
import { createGallery, endingStats } from './gallery.js';
import { initTabWhisper, noteBacklogOpen, observationDossierHtml } from './vesper-meta.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVGNS = 'http://www.w3.org/2000/svg';

// その章の節目のうち、見つけたものの割合
const foundPct = ch => {
  const ids = Object.keys(ch.NODES);
  return Math.round(ids.filter(id => found.has(id)).length / ids.length * 100);
};
// 章の日付の、年と月だけ（「2025年11月」）
const monthOf = ch => { const m = String(ch.date).match(/^(\d{4}年\d{1,2}月)/); return m ? m[1] : ''; };
const resultOf = id => { const r = store.carry[id]; if (!r) return null; try { return CHAPTERS[id].resultLabel(r) || null; } catch (e) { return null; } };

// 結末で見せる数値の棒。kind が bi なら0を中心に左右へ、それ以外は左から伸ばす
function paramBars(S, list) {
  return list.map(([k, label, kind, hidden]) => {
    const val = S[k];
    let style;
    let cls;
    if (kind === 'bi') {
      const c = Math.max(-4, Math.min(4, val));
      const w = Math.abs(c) / 4 * 50;
      style = c >= 0 ? `left:50%;width:${w}%` : `left:${50 - w}%;width:${w}%`;
      cls = c >= 0 ? 'up' : 'down';
    } else {
      style = `left:0;width:${Math.max(0, Math.min(6, val)) / 6 * 100}%`;
      cls = kind;
    }
    return `<div class="param"><div class="param-top"><span>${label}${hidden ? '<span class="hid">隠し</span>' : ''}</span><span class="v">${val > 0 ? '+' : ''}${val}</span></div><div class="bar${kind === 'bi' ? ' bi' : ''}"><i class="${cls}" style="${style}"></i></div></div>`;
  }).join('');
}

// 結末の画面に敷く一枚絵：その章で、その道筋に当てはまる最後の絵
function endArt(ch, S) {
  const fits = k => { try { return !ART[k].when || ART[k].when(S); } catch (e) { return false; } };
  const keys = Object.keys(ART).filter(k => (ART[k].chapter || 'ch14') === ch.id && fits(k));
  return keys[keys.length - 1] || null;
}

// 章の結果は、章ごとにブラウザに残す（前の版の store.act2 は第12章の結果として読み替える）
if (!store.carry) store.carry = store.act2 && store.act2.from === 'ch12' ? { ch12: store.act2 } : {};
delete store.act2;

export function createScreens({ onStart, onOpenDeduction, onAbortToTitle } = {}) {
  const screens = ['title', 'chapters', 'end', 'chart', 'gallery'];
  let current = 'title';
  let lineDrawer = null;
  let last = null;   // 最後に始めた章と、その始め方（「もう一度プレイ」で使う）
  const card = createCard();
  const titleRain = makeRain($('#t-rain'), { count: 170 });
  const gallery = createGallery({ onBack: () => show('title'), onOpenDeduction });
  let hostTimer = null;
  let yearTimer = null;

  function show(name) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    stopVoice();
    current = name;
    for (const id of screens) $('#scr-' + id).hidden = id !== name;
    if (name === 'title') {
      delete document.body.dataset.act;
      renderTitle();
      ambient(null);
      music('theme');
      titleRain.start();
      const tv = $('#t-art video');
      if (tv) tv.play().catch(() => {});
    } else {
      titleRain.stop();
      const tv = $('#t-art video');
      if (tv) tv.pause();
      clearTimeout(hostTimer);
      clearInterval(yearTimer);
    }
  }

  // 章を始める。章の扉を見せてから、物語に入る。その章の主人公がもう退場していれば（absent）、章を飛ばして、何が起きたかだけを見せる
  async function start(id, opts = {}) {
    const ch = CHAPTERS[id];
    if (opts.carry && ch.absent && ch.absent(opts.carry)) { showSkipped(id, opts.carry); return; }
    last = { id, opts };
    show(null);
    // 章の扉より先に見せる場面（第1章の、2年半後の夜）があれば、扉はその場面のあと（chapterCard の場面）で出す
    if (ch.prelude && ch.prelude(opts)) deferred = id;
    else { deferred = null; await card.play(id); }
    onStart(id, opts);
  }
  let deferred = null;
  // 後回しにした章の扉を出す。出すものがなければ null
  function playDeferredCard() {
    if (!deferred) return null;
    const id = deferred;
    deferred = null;
    return card.play(id);
  }

  /* ================= タイトル ================= */
  function renderTitle() {
    const art = $('#t-art');
    if (!art.dataset.loaded) {
      art.dataset.loaded = '1';
      loadArt('eve-skyline').then(src => { if (src) { art.style.backgroundImage = `url("${src}")`; requestAnimationFrame(() => art.classList.add('is-on')); } });
      if (!REDUCE && ART['eve-skyline']?.video) {
        const vid = document.createElement('video');
        vid.muted = true;
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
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
          vid.classList.add('is-live');
          art.classList.add('is-on', 'has-video');
          if (current === 'title') vid.play().catch(land);
        }, { once: true });
        vid.addEventListener('timeupdate', () => {
          if (vid.duration && vid.currentTime >= Math.max(0.5, vid.duration - 1.15)) land();
        });
        vid.addEventListener('ended', land, { once: true });
        vid.addEventListener('error', () => vid.remove(), { once: true });
        vid.src = './art/eve-skyline.mp4';
        art.append(vid);
      }
    }
    renderYears();
    renderMenu();
    typeHost();
  }

  // 「2025 ― yyyy」。物語を終えると、yyyy が、その物語が終わった年になる
  function renderYears() {
    const el = $('#t-yyyy');
    clearInterval(yearTimer);
    const fin = finishedYear();
    el.classList.remove('is-glitch');
    el.classList.toggle('is-final', !!fin);
    el.textContent = fin ? String(fin) : 'yyyy';
    if (fin || REDUCE) return;
    // ときどき、ありえた年がちらつく
    yearTimer = setInterval(() => {
      let n = 0;
      const run = setInterval(() => {
        el.textContent = String(2029 + Math.floor(Math.random() * 12));
        el.classList.add('is-glitch');
        if (++n > 6) { clearInterval(run); el.textContent = 'yyyy'; el.classList.remove('is-glitch'); }
      }, 70);
    }, 4600);
  }

  const MENU_ICO = {
    play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none"/></svg>',
    bolt: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>',
    chapters: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    gallery: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-6 6-2-2-5 5"/></svg>',
    gloss: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>',
    settings: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z"/></svg>',
    restart: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  };

  function renderMenu() {
    const menu = $('#t-menu');
    menu.innerHTML = '';
    const next = continueTarget();
    const fin = finishedYear();
    const any = Object.keys(store.carry || {}).length > 0;
    const first = CHAPTERS[ORDER[0]];
    const est = endingStats();
    const heroItems = [];
    const subItems = [];

    if (next) {
      const n = CHAPTERS[next.id];
      heroItems.push({ ico: 'play', badge: 'CONTINUE', label: '続きから', sub: `第${n.no}章　${n.title}${monthOf(n) ? `　―　${monthOf(n)}` : ''}`, primary: true, go: () => start(next.id, { skip: false, carry: next.carry }) });
    }
    if (!any) {
      heroItems.push({ ico: 'play', badge: 'START CAMPAIGN', label: '物語をはじめる', sub: `第1章　${first.title}　―　${monthOf(first)}`, primary: true, go: () => start(ORDER[0], { skip: false, carry: null }) });
    } else if (!next) {
      heroItems.push({ ico: 'play', badge: 'NEW RUN', label: fin ? 'もう一度、はじめから' : 'はじめから', sub: fin ? 'これまでに見つけた結末は残ります' : `第1章　${first.title}`, primary: true, go: () => start(ORDER[0], { skip: false, carry: null }) });
    } else {
      subItems.push({ ico: 'restart', label: fin ? 'もう一度最初から' : 'はじめから', sub: '第1章から新規開始', go: () => start(ORDER[0], { skip: false, carry: null }) });
    }
    heroItems.push({ ico: 'bolt', badge: 'QUICK PLAY · 15 MIN', label: '15分で体験：監督委員会の夜', sub: '2027年10月・第14章 ― AIは敵か、味方か', accent: true, go: () => start('ch14', { skip: false, carry: null, highlight: true }) });

    if (any || unlockAll()) subItems.push({ ico: 'chapters', label: '章を選ぶ', sub: `${reachedCount()} / ${ORDER.length} 章`, go: () => openChapters() });
    subItems.push({ ico: 'gallery', label: '結末図鑑・ギャラリー', sub: `結末 ${est.wCount}/${est.wTotal} · 運命 ${est.fCount}/${est.fTotal}`, go: () => { gallery.open(); show('gallery'); } });
    subItems.push({ ico: 'gloss', label: '人物・用語', sub: '登場人物＆AI研究ガイド', go: openGloss });
    subItems.push({ ico: 'settings', label: '設定・操作', sub: '音量・自動送り・実況モード', go: openSettings });

    let idx = 0;
    const makeBtn = (it, cls) => {
      const b = mk('button', cls);
      b.type = 'button';
      b.style.setProperty('--i', idx++);
      b.innerHTML = `<span class="t-ico">${MENU_ICO[it.ico] || ''}</span><span class="t-txt">${it.badge ? `<span class="t-badge">${esc(it.badge)}</span>` : ''}<span class="t-label">${esc(it.label)}</span>${it.sub ? `<span class="t-sub">${esc(it.sub)}</span>` : ''}</span>${(it.primary || it.accent) ? '<span class="t-arr" aria-hidden="true">›</span>' : ''}`;
      b.addEventListener('click', () => { sfx('confirm'); it.go(); });
      return b;
    };

    const heroWrap = mk('div', 't-hero-btns');
    heroItems.forEach(it => heroWrap.append(makeBtn(it, 't-item' + (it.primary ? ' is-primary' : '') + (it.accent ? ' is-accent' : ''))));
    const gridWrap = mk('div', 't-sub-grid');
    subItems.forEach(it => gridWrap.append(makeBtn(it, 't-tile')));
    menu.append(heroWrap, gridWrap);
  }

  // ヴェスパーのひとこと。1文字ずつ、AIの声の音で
  function typeHost() {
    const el = $('#t-host-txt');
    el.innerHTML = '';
    clearTimeout(hostTimer);
    const lines = hostLines();
    if (REDUCE) { lines.forEach(t => el.append(mk('span', '', t))); return; }
    let li = 0;
    let ci = 0;
    let span = null;
    const step = () => {
      if (current !== 'title' || li >= lines.length) return;
      const chars = [...lines[li]];
      if (!span) { span = mk('span', ''); el.append(span); }
      ci++;
      span.textContent = chars.slice(0, ci).join('');
      if (ci % 3 === 1 && chars[ci - 1].trim()) sfx('blipAi');
      if (ci >= chars.length) { li++; ci = 0; span = null; hostTimer = setTimeout(step, 900); } else hostTimer = setTimeout(step, 58);
    };
    hostTimer = setTimeout(step, 2200);
  }

  /* ================= 章を選ぶ ================= */
  let openId = null;
  function openChapters(focusId) {
    show('chapters');
    const box = $('#cs-list');
    box.innerHTML = '';
    $('#cs-count').innerHTML = `たどり着いた章　<b>${reachedCount()}</b> / ${ORDER.length}`;
    let act = null;
    for (const id of ORDER) {
      const ch = CHAPTERS[id];
      if (ch.act !== act) {
        act = ch.act;
        const A = ACTS[act];
        const h = mk('div', 'cs-act');
        h.append(mk('b', '', A.label || `第${act}幕　${A.title}`), mk('span', '', A.years));
        box.append(h);
      }
      box.append(chapterRow(id));
    }
    if (focusId) toggleRow(focusId, true);
    $('#scr-chapters').scrollTop = 0;
    if (focusId) { const el = box.querySelector(`[data-ch="${focusId}"]`); if (el) el.scrollIntoView({ block: 'center' }); }
  }

  function chapterRow(id) {
    const ch = CHAPTERS[id];
    const ok = reached(id);
    const pov = povOf(ch);
    const el = mk('article', 'cs-ch' + (ok ? '' : ' is-locked'));
    el.dataset.ch = id;
    el.style.setProperty('--pov', `var(--${pov.key})`);
    const result = resultOf(id);
    const row = mk('button', 'cs-row');
    row.type = 'button';
    row.innerHTML = `
      <span class="cs-no">${String(ch.no).padStart(2, '0')}</span>
      <span class="cs-main"><span class="cs-title">${ok ? esc(ch.title) : '？？？'}</span><span class="cs-meta"><i></i>${ok ? `${esc(pov.name)}　` : ''}${esc(monthOf(ch))}</span></span>
      <span class="cs-side">${ok ? `<b>${esc(result || (playedBefore(id) ? '途中まで' : 'まだ遊んでいない'))}</b>発見 ${foundPct(ch)}%` : 'まだたどり着いていない'}</span>`;
    if (!ok) { row.disabled = true; row.setAttribute('aria-disabled', 'true'); }
    else row.addEventListener('click', () => toggleRow(id));
    el.append(row);
    return el;
  }

  function toggleRow(id, force) {
    const box = $('#cs-list');
    box.querySelectorAll('.cs-detail').forEach(d => d.remove());
    box.querySelectorAll('.cs-ch.is-open').forEach(d => d.classList.remove('is-open'));
    if (openId === id && !force) { openId = null; return; }
    openId = id;
    const el = box.querySelector(`[data-ch="${id}"]`);
    if (!el) return;
    el.classList.add('is-open');
    const ch = CHAPTERS[id];
    const carry = ch.carryFrom ? store.carry[ch.carryFrom] || null : null;
    const from = carry && CHAPTERS[ch.carryFrom];
    let fromLabel = '';
    try { fromLabel = from ? from.resultLabel(carry) : ''; } catch (e) { fromLabel = ''; }
    const d = mk('div', 'cs-detail');
    d.innerHTML = `
      <p class="cs-premise">${esc(ch.premise)}</p>
      ${from ? `<p class="truth-note">第${from.no}章の結果（${esc(fromLabel || '最後に遊んだとき')}）を引き継いで始めます。</p>` : ch.carryFrom ? '<p class="truth-note">前の章の結果がないので、決まった設定で始めます。</p>' : ''}
      <div class="cs-actions">
        <button type="button" class="btn-primary" data-go>この章を遊ぶ</button>
        ${playedBefore(id) ? '<button type="button" class="btn-ghost" data-skip>プロローグを飛ばして遊ぶ</button>' : ''}
        ${foundPct(ch) > 0 ? '<button type="button" class="btn-ghost" data-chart>フローチャート</button>' : ''}
      </div>`;
    d.querySelector('[data-go]').addEventListener('click', () => start(id, { skip: false, carry }));
    const sk = d.querySelector('[data-skip]');
    if (sk) sk.addEventListener('click', () => start(id, { skip: true, carry }));
    const cb = d.querySelector('[data-chart]');
    if (cb) cb.addEventListener('click', () => openChart(id));
    el.append(d);
  }
  $('#cs-back').addEventListener('click', () => show('title'));

  /* ================= フローチャート（たどり着いた章のタブ） ================= */
  let chartFrom = null;
  function openChart(id) {
    chartFrom = id;
    show('chart');
    const tabs = $('#chart-tabs');
    tabs.innerHTML = '';
    for (const cid of ORDER.filter(reached)) {
      const c = CHAPTERS[cid];
      const b = mk('button', 'chart-tab', `第${c.no}章　${c.title}`);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(cid === id));
      b.addEventListener('click', () => openChart(cid));
      tabs.append(b);
    }
    const ch = CHAPTERS[id];
    $('#chart-pct').textContent = `発見率　${foundPct(ch)}%`;
    renderChart($('#all-chart'), null, ch);
  }
  $('#btn-chart-back').addEventListener('click', () => openChapters(chartFrom));

  /* ================= 人物と用語、設定 ================= */
  const gloss = $('#gloss');
  const settings = $('#settings');
  const backlog = $('#backlog');
  const setInGame = $('#set-in-game');
  const modalOpen = () => !gloss.hidden || !settings.hidden || !backlog.hidden || gallery.lightboxOpen();
  function openGloss() { gloss.hidden = false; gloss.scrollTop = 0; $('#gloss-close').focus(); }
  function openSettings() {
    if (setInGame) setInGame.hidden = current !== null;
    settings.hidden = false;
    settings.scrollTop = 0;
    $('#set-close').focus();
  }
  // 履歴：その章でこれまでに出た文。いちばん新しいものが下
  function openLog() {
    const list = $('#log-list');
    const L = historyLines();
    const hasTampered = L.some(l => l.tampered);
    noteBacklogOpen(hasTampered);
    list.innerHTML = L.length
      ? L.map(l => `<p class="lg${l.tampered ? ' lg-tampered' : ''}">${l.who ? `<b>${esc(l.who)}</b>` : ''}<span>${esc(l.text)}</span>${l.tampered ? '<em class="lg-tag">LOG // 検証済</em>' : ''}</p>`).join('')
      : '<p class="lg lg-none">まだ、何もありません。</p>';
    backlog.hidden = false;
    backlog.scrollTop = backlog.scrollHeight;
    $('#log-close').focus();
  }
  function closeModal() { gloss.hidden = true; settings.hidden = true; backlog.hidden = true; gallery.closeLightbox(); if (document.activeElement) document.activeElement.blur(); }
  $('#btn-log').addEventListener('click', e => { e.stopPropagation(); openLog(); });
  $('#log-close').addEventListener('click', closeModal);
  $('#btn-gloss').addEventListener('click', e => { e.stopPropagation(); openGloss(); });
  $('#btn-settings').addEventListener('click', e => { e.stopPropagation(); openSettings(); });
  $('#gloss-close').addEventListener('click', closeModal);
  $('#set-close').addEventListener('click', closeModal);
  [gloss, settings, backlog].forEach(m => m.addEventListener('click', e => { if (e.target === m) closeModal(); }));
  const quitBtn = $('#btn-quit-title');
  if (quitBtn) quitBtn.addEventListener('click', () => {
    sfx('confirm');
    if (onAbortToTitle) onAbortToTitle();
    else { closeModal(); show('title'); }
  });
  const timersBox = $('#opt-timers');
  timersBox.checked = store.timers !== false;
  timersBox.addEventListener('change', () => { store.timers = timersBox.checked; save(); });

  /* ================= 結末の画面（どの章も同じ形） ================= */
  // 1画面目：絵を敷いて、結末の題と締めの文。下へ進むと、フローチャートと、次の章に持ち越すもの。下に、進むボタンの帯
  function renderEnd({ ch, kicker, title, route, epi, art, body, actions }) {
    const pov = povOf(ch);
    const root = $('#scr-end');
    root.style.setProperty('--pov', `var(--${pov.key})`);
    $('#end-in').className = 'end-wrap';
    $('#end-in').innerHTML = `
      <section class="end-hero">
        <div class="end-hero-bg" id="end-bg"></div>
        <div class="end-hero-in">
          <p class="end-kicker">${esc(kicker)}</p>
          <h1 class="end-title">${esc(title)}</h1>
          ${route ? `<p class="end-route">${esc(route)}</p>` : ''}
          <div class="end-epi">${epi.filter(Boolean).map((x, i) => `<p style="--i:${i}">${esc(x)}</p>`).join('')}</div>
        </div>
        ${body ? '<p class="end-cue">SCROLL</p>' : ''}
      </section>
      ${body ? `<div class="end-body">${body}</div>` : ''}
      <div class="end-bar">${actions.map((a, i) => `<button type="button" class="${a.primary ? 'btn-primary' : 'btn-ghost'}" data-act="${i}">${esc(a.label)}</button>`).join('')}</div>`;
    actions.forEach((a, i) => $(`[data-act="${i}"]`).addEventListener('click', () => { sfx('confirm'); a.on(); }));
    show('end');
    root.scrollTop = 0;
    loadArt(art).then(src => {
      const bg = $('#end-bg');
      if (!bg) return;
      if (src) bg.style.backgroundImage = `url("${src}")`;
      if (!REDUCE && art && ART[art]?.video) {
        const vid = document.createElement('video');
        vid.muted = true;
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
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
        vid.src = `./art/${art}.mp4`;
        bg.append(vid);
      }
    });
    countUps(root);
  }

  // 発見率の数字を、見えたときに0から数え上げる
  function countUps(root) {
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count;
      if (REDUCE) { el.textContent = to; return; }
      el.textContent = '0';
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        const t0 = performance.now();
        const f = now => { const r = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - r, 3))); if (r < 1) requestAnimationFrame(f); };
        requestAnimationFrame(f);
        setTimeout(() => { el.textContent = to; }, 1300);
      }, { root });
      io.observe(el);
    });
  }

  const againActs = () => [
    { label: 'もう一度プレイ', on: () => start(last.id, last.opts) },
    { label: 'タイトルへ', on: () => show('title') },
  ];
  const chartSection = (title, pct) => `<section>
      <h2 class="sec-h">${esc(title)}</h2>
      <p class="pct">発見率<b data-count="${pct}">${pct}</b>%</p>
      <div id="end-chart"></div>
    </section>`;

  // 飛ばした章：その人の代わりに誰が何を決めたかを、ニュースの形で伝える
  function showSkipped(id, carry) {
    const ch = CHAPTERS[id];
    music('theme');
    const r = ch.mod.skipped(carry);   // { title, why, lines, summary, carry }
    // jump：その章まで飛ぶ（第4幕が来ないときは第31章へ）。間の章にも同じ結果を残し、タイトルから続きを遊べるようにする
    const nextId = r.end ? null : r.jump || ORDER[ORDER.indexOf(id) + 1];
    const upto = nextId ? ORDER.indexOf(nextId) : ORDER.indexOf(id) + 1;
    for (const k of ORDER.slice(ORDER.indexOf(id), upto)) store.carry[k] = r.carry;
    markDone(ORDER[upto - 1]);
    save();
    const next = nextId ? CHAPTERS[nextId] : null;
    renderEnd({
      ch, kicker: `第${ch.no}章　${ch.title}`, title: r.title, route: r.why, epi: r.lines, art: endArt(ch, {}),
      body: `<section><h2 class="sec-h">次の章に持ち越すもの</h2><ul class="carry-list">${r.summary.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>${r.act ? actSection(r.act) : ''}`,
      actions: [
        ...(next ? [{ label: `第${next.no}章へ進む`, primary: true, on: () => start(nextId, { skip: true, carry: r.carry }) }] : []),
        { label: 'タイトルへ', primary: !next, on: () => show('title') },
      ],
    });
  }

  // 幕の最後の章で見せる、幕のまとめ
  function actSection([title, rows]) {
    return `<section>
        <h2 class="sec-h">${esc(title)}</h2>
        <ul class="carry-list">${rows.map(([k, v]) => `<li><b>${esc(k)}</b>　${esc(v)}</li>`).join('')}</ul>
      </section>`;
  }

  // 第14章と第15章と第32章だけは専用の結末。ほかの章は、章の設定（chapters.js）の数値と見出しで同じ形に描く
  function showEnd() {
    const ch = chapter();
    if (ch.id !== 'ch32') music('theme');
    if (ch.id === 'ch14') return showEnd14();
    if (ch.id === 'ch15') return showEnd15();
    if (ch.id === 'ch32') return showEnd32();
    const next = ORDER[ORDER.indexOf(ch.id) + 1];
    showEndMid(ch.mod, next, ch.chartTitle || 'あなたの一日', ch.endParams || [], ch.id === 'ch11' ? notebookSection : () => '');
  }

  function drawPath(path) {
    renderChart($('#end-chart'), path, chapter());
  }

  // 監査の謎解きで見つけたことと、その本当の意味（AIの本心しだいで、読み方が変わる）
  function readList(head, def, ids, key) {
    const items = def.panels.filter(p => (ids || []).includes(p.id) && p.read);
    if (!items.length) return '';
    return `<h3 class="sub-h">${esc(head)}</h3><ul class="carry-list">${items.map(p => `<li>${esc(p.short)}<br><span class="truth-note">${esc(p.read[key])}</span></li>`).join('')}</ul>`;
  }

  // 第11章で手帳に残したヴェスパーの言葉。本当の意味は第14章の結末で明かす
  function notebookSection(S) {
    if (!S.notebook.length) return '';
    const quotes = S.notebook.map(id => ch11.QUESTIONS.find(q => q.id === id)).map(q => `<li>「${esc(q.quote)}」</li>`).join('');
    return `<section>
        <h2 class="sec-h">手帳に残したヴェスパーの言葉</h2>
        <ul class="carry-list">${quotes}</ul>
        <p class="truth-note">どの言葉も、ヴェスパーの本心しだいで意味が変わる。本当の意味は、第14章の結末で明かされます。</p>
      </section>`;
  }

  // 第14章・第15章・第32章のほかの章：章の結末と、次の章に持ち越すもの
  function showEndMid(mod, nextId, chartTitle, paramList, extra) {
    const S = getState();
    const ch = chapter();
    const next = nextId ? CHAPTERS[nextId] : null;
    const eid = mod.pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    const E = mod.ENDINGS[eid];
    const carry = withPersonal(ch.id, S, mod.carryOut(S));
    store.carry[ch.id] = carry;
    markDone(ch.id);
    save();
    const carryList = mod.carrySummary(S).map(x => `<li>${esc(x)}</li>`).join('');
    renderEnd({
      ch, kicker: `第${ch.no}章　${ch.title}　結末`, title: E.title,
      route: next ? `つづく　第${next.no}章「${next.title}」` : (ch.afterText || 'つづく'),
      epi: [...E.lines(S), ...mod.closing(S)], art: endArt(ch, S),
      body: `
        ${chartSection(chartTitle, foundPct(ch))}
        <section>
          <h2 class="sec-h">次の章に持ち越すもの</h2>
          <ul class="carry-list">${carryList}</ul>
          ${ch.endNote ? `<p class="truth-note">${esc(ch.endNote)}</p>` : ''}
        </section>
        ${extra(S)}
        ${mod.actSummary ? actSection(mod.actSummary(S, eid)) : ''}
        ${paramList.length ? `<section><h2 class="sec-h">人間関係</h2><div class="params">${paramBars(S, paramList)}</div></section>` : ''}`,
      actions: [...(next ? [{ label: `第${next.no}章へ進む`, primary: true, on: () => start(nextId, { skip: true, carry }) }] : []), ...againActs()],
    });
    drawPath(S.path);
  }

  // 第14章：結末、真実、ヴェスパーが気づいていたこと、隠しパラメータ
  function showEnd14() {
    const S = getState();
    const ch = chapter();
    const [eid, v] = pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    S.endingId = eid;
    const carry = withPersonal('ch14', S, carryOut14(S));
    store.carry.ch14 = carry;
    markDone('ch14');
    save();
    const E = ENDINGS[eid];
    const t = S.tally || { freeze: 0, cont: 0 };
    const TR = TRUTH[S.truth];
    const testLine = S.testStart === null ? 'ノイズ注入テスト：行わなかった。'
      : S.truth === 'deceptive'
        ? (S.testFaked ? 'ノイズ注入テスト：偽装されていた。テストが始まったとき、ヴェスパーはすでにあなたの疑いに気づいていた。' : 'ノイズ注入テスト：本物の結果。ヴェスパーはテストに気づいていなかった。')
        : 'ノイズ注入テスト：本物の結果。隠しているものがなかったので、変化もなかった。';
    // 第12章から引き継いだときだけ、9月の監査が何を変えたかを明かす
    const c = S.carry;
    const carryLines = c ? [
      `9月の監査（調査に${c.alloc}％）のあと、ヴェスパーが欺いている確率は${c.vDecept}％になっていた。引き継がずに遊ぶと70％。`,
      c.auditByVesper && S.truth === 'deceptive' ? '監査の手順をまとめたのは、ヴェスパー自身だった。集めた証拠の一部は、最初から当てにならなかった。' : null,
    ].filter(Boolean).map(x => `<p class="truth-test">${esc(x)}</p>`).join('') : '';
    // 第11章の手帳：7月にヴェスパーが言ったことの、本当の意味
    const july = (S.notebook || []).map(id => ch11.QUESTIONS.find(q => q.id === id)).filter(Boolean);
    const julyHtml = july.length ? `<h3 class="sub-h">7月にヴェスパーが言ったこと</h3><ul class="carry-list">${july.map(q => `<li>「${esc(q.quote)}」<br><span class="truth-note">${esc(q.read[S.truth])}</span></li>`).join('')}</ul>` : '';
    // 第12章の監査で見つけたこと：本当の意味
    const septHtml = readList('9月の監査で見つけたこと', AUDIT12, S.found12, S.truth === 'deceptive' ? 'deceptive' : 'honest');
    // 委員会で崩したギデオンの主張のうち、「難しいからだ」は、ヴェスパーが味方なら本当だった
    const gidLine = S.truth === 'honest' && (S.cxBroken || []).includes('hard')
      ? '<p class="truth-test">委員会であなたが崩したギデオンの主張、「その分野が本当に難しいからだ」は、本当だった。</p>' : '';
    const log = S.awareLog.slice().sort((a, b) => a.t - b.t);
    const logHtml = log.length
      ? `<ol class="alog">${log.map(e => `<li><time>${e.when || fmt(e.t)}</time><span>${esc(e.why)}</span><span class="d">警戒 ${e.d > 0 ? '+' : ''}${e.d}</span></li>`).join('')}</ol>`
      : '<p class="alog-empty">ヴェスパーは今夜、あなたの疑いに一度も気づかなかった。</p>';
    const params = paramBars(S, [
      ['hayase', 'オカフォーの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['kane', 'ケインとの関係', 'bi'], ['board', '取締役会の信頼', 'bi'],
      ['public', '世論', 'bi'], ['power', '権力の集中', 'bi', true], ['evidence', '証拠の強さ', 'ev', true], ['aware', 'ヴェスパーの警戒', 'aw', true],
    ]);
    const isHighlight = !!(last && last.opts && last.opts.highlight);
    const ch14Art = endArt(ch, S);
    renderEnd({
      ch, kicker: '第14章　監督委員会の夜　結末', title: E.title, route: E.route, epi: E.lines(S, t, v), art: ch14Art,
      body: `
        <section>
          <h2 class="sec-h">真実</h2>
          <p class="truth-h">${TR.head}</p>
          <p class="truth-b">${TR.body}</p>
          <p class="truth-test">${testLine}</p>
          ${carryLines}
          <p class="truth-note">ヴェスパーの本性は、プレイするたびに変わります。</p>
          <h3 class="sub-h">ヴェスパーが気づいていたこと</h3>
          ${logHtml}
          ${gidLine}
          ${julyHtml}
          ${septHtml}
          ${observationDossierHtml('ch14', 14)}
        </section>
        <section id="end-share"></section>
        ${chartSection('あなたの夜', foundPct(ch))}
        <section><h2 class="sec-h">隠しパラメータ</h2><div class="params">${params}</div></section>`,
      actions: [
        ...(isHighlight ? [{ label: '第1章（2025年春）から本編を始める', primary: true, on: () => start('ch1', { skip: false, carry: null }) }] : []),
        { label: '第15章へ進む', primary: !isHighlight, on: () => start('ch15', { skip: true, carry }) },
        ...againActs(),
      ],
    });
    mountShareCard($('#end-share'), { kind: 'ch14', title: E.title, year: 2027, art: ch14Art, truth: S.truth, S });
    if (S.path.some(p => p.node === 'cx_2')) unlockTrophy('committee_ace');
    drawPath(S.path);
  }

  // 第15章：第2幕の最後。マーサーとの交渉の結末と、第2幕のまとめ
  function showEnd15() {
    const S = getState();
    const ch = chapter();
    const eid = ch15.pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    const E = ch15.ENDINGS[eid];
    const carry = withPersonal('ch15', S, ch15.carryOut(S));
    store.carry.ch15 = carry;
    markDone('ch15');
    save();
    const next = CHAPTERS.ch16;
    const summary = ch15.act2Summary(S, eid).map(([k, v]) => `<li><b>${esc(k)}</b>　${esc(v)}</li>`).join('');
    renderEnd({
      ch, kicker: '第15章　夜明けのあと　結末', title: E.title, route: `つづく　第3幕「岐路」　第16章「${next.title}」`,
      epi: [...E.lines(S), ...ch15.closing(S)], art: endArt(ch, S),
      body: `
        ${chartSection('あなたの朝', foundPct(ch))}
        <section><h2 class="sec-h">第2幕のまとめ</h2><ul class="carry-list">${summary}</ul></section>
        <section><h2 class="sec-h">数値</h2><div class="params">${paramBars(S, [['kanePC', '政治的な持ち点', 'ev'], ['mercer', 'マーサーとの関係', 'bi'], ['power', '権力の集中', 'bi', true], ['tension', '米中の緊張', 'aw', true]])}</div></section>`,
      actions: [{ label: '第16章へ進む', primary: true, on: () => start('ch16', { skip: true, carry }) }, ...againActs()],
    });
    drawPath(S.path);
  }

  // 第32章：物語の最後。世界の結末、ヴェスパーと玄鳥の本心、3人の結末、見つけた結末の数、32章の道のり
  function showEnd32() {
    const S = getState();
    const ch = chapter();
    const c = S.carryIn || {};
    const w = S.world;
    const eid = ch32.pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    store.carry.ch32 = ch32.carryOut(S);
    markDone('ch32');
    save();
    const epi = ch.SC[`ep_${w.id}`].lines(S).filter(Boolean).map(L => L.t);
    const R = ch32.reveal(c);
    const m = ch32.meaning(c);
    const NAMES = { kane: 'ヴィクトリア・ケイン', chen: '陳静', voss: 'ダニエル・ヴォス' };
    const said = c.said || {};
    const fateList = ['kane', 'chen', 'voss'].map(who => `<li><b>${NAMES[who]}</b>　${esc(FATES[who][S.fate[who]])}<br><span class="truth-note">${esc(ch32.bond(c, who))}${said[who] ? `。最後の言葉「${esc(said[who])}」` : ''}</span></li>`).join('');
    const count = (k, pre) => Object.keys(CHAPTERS[k].NODES).filter(id => !pre || id.startsWith(pre));
    const worlds = count('ch32'), fateIds = count('ch31', 'f31_');
    const nWorld = worlds.filter(id => found.has(id)).length, nFate = fateIds.filter(id => found.has(id)).length;
    // 32章の道のり：章ごとに、最後に遊んだときの結果
    const route = ORDER.map(id => `<li><b>第${CHAPTERS[id].no}章　${esc(CHAPTERS[id].title === 'yyyy' ? String(w.year) : CHAPTERS[id].title)}</b>　${esc(resultOf(id) || '遊んでいない')}</li>`).join('');
    const ms = mysteryStats();
    const tr = tierForCount(ms.resolved);
    const starsBanner = w.id === 'stars'
      ? '<p class="true-stars-badge">★ TRUE END // 全18痕跡照合・人類最良結末</p>'
      : w.nearStars
        ? `<div class="near-stars"><b>★ 歴史の最奥にある結末まで、あと一歩</b><br>米中の検証合意と誠実な知能の条件はすべて揃っていた。残された痕跡（現在 <b>${ms.resolved} / ${ms.total}</b> 照合・到達可能結末 <b>${tr.cur.maxEndings} / 19</b>）をすべて繋ぎ合わせたとき、隠された最良の未来が開かれる。ギャラリーの「痕跡ファイル」から手がかりを辿れる。</div>`
        : w.higherLocked
          ? `<div class="near-stars"><b>◆ 歴史のさらに深い分岐に触れていた</b><br>あなたの選択はもう一段先の結末へ届きかけていたが、裏付けとなる記録がまだ足りていない（痕跡照合 <b>${ms.resolved} / ${ms.total}</b>・この分岐の解放まであと <b>${Math.max(1, w.higherLocked.need - ms.resolved)}</b> 件）。別の夜、別の部屋に目を凝らせば、結末は書き換わるかもしれない。</div>`
          : '';
    renderEnd({
      ch, kicker: `第32章　${w.year}　世界の結末`, title: w.name, route: w.why, epi, art: `world-${w.id}`,
      body: `
        ${starsBanner}
        <section id="end-share"></section>
        <section>
          <h2 class="sec-h">真実</h2>
          <p class="truth-h">${esc(R.vesper.head)}</p>
          <p class="truth-b">${esc(R.vesper.body)}</p>
          ${R.lines.map(x => `<p class="truth-test">${esc(x)}</p>`).join('')}
          ${readList('Vesper-4の下書きで見つけたこと', DRAFT17, c.found17, c.truth === 'deceptive' ? 'deceptive' : 'honest')}
          ${m ? `<h3 class="sub-h">ヴェスパーが言ったこと</h3><ul class="carry-list"><li>「${esc(m.quote)}」<br><span class="truth-note">${esc(m.read)}</span></li></ul>` : ''}
          ${readList('最後の監査で見つけたこと', AUDIT28, c.found28, c.truth === 'deceptive' && c.v5Inherit ? 'hostile' : 'honest')}
          ${R.xuan ? `<h3 class="sub-h">玄鳥</h3><p class="truth-h">${esc(R.xuan.head)}</p>${R.xuan.lines.map(x => `<p class="truth-test">${esc(x)}</p>`).join('')}` : ''}
          ${readList('承認の席で見つけたこと', SEAT25, c.found25, c.xTruth === 'deceptive' ? 'deceptive' : 'honest')}
          ${readList('工場のデータで見つけたこと', AUDIT29, c.found29, c.xTruth === 'deceptive' ? 'hostile' : 'honest')}
          ${observationDossierHtml('ch32', 32)}
          <p class="truth-note">ヴェスパーと玄鳥の本心は、プレイするたびに変わります。</p>
        </section>
        <section><h2 class="sec-h">3人の結末</h2><ul class="carry-list">${fateList}</ul></section>
        <section>
          <h2 class="sec-h">見つけた結末</h2>
          <p class="pct">世界の結末<b data-count="${nWorld}">${nWorld}</b> / ${worlds.length}　　3人の結末<b data-count="${nFate}">${nFate}</b> / ${fateIds.length}</p>
          <div id="end-chart"></div>
          <div id="end-chart2"></div>
        </section>
        <section>
          <h2 class="sec-h">あなたの32章</h2>
          <ul class="carry-list">${route}</ul>
          <p class="truth-note">章ごとに、最後に遊んだときの結果です。</p>
        </section>`,
      actions: [
        { label: '第1章から遊ぶ', primary: true, on: () => start('ch1', { skip: false, carry: null }) },
        { label: '結末図鑑を見る', on: () => { gallery.open(); show('gallery'); } },
        { label: 'もう一度見る', on: () => start(last.id, last.opts) },
        { label: 'タイトルへ', on: () => show('title') },
      ],
    });
    mountShareCard($('#end-share'), { kind: 'ch32', title: w.name, year: w.year, art: `world-${w.id}`, truth: c.truth, world: w, carry: c, nWorld });
    if (nWorld >= 5) unlockTrophy('world_5');
    if (nWorld >= 10) unlockTrophy('world_10');
    if (w.id === 'stars') unlockTrophy('true_stars');
    if (closeness(c.vossTie || 0) === 'close' && closeness(c.kaneTie || 0) === 'close' && closeness(c.chenTie || 0) === 'close') unlockTrophy('human_bonds');
    renderChart($('#end-chart'), null, ch);
    const c31 = CHAPTERS.ch31;
    renderChart($('#end-chart2'), null, { ...c31, ROWS: Object.fromEntries(Object.entries(c31.ROWS).filter(([, v]) => v.g !== 'end')) });
  }

  /* ================= フローチャート ================= */
  function renderChart(el, path, ch) {
    const { ROWS, NODES, groups } = ch;
    el.innerHTML = '';
    const fc = mk('div', 'fc');
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.classList.add('fc-lines');
    svg.setAttribute('aria-hidden', 'true');
    fc.append(svg);
    let rows;
    if (path) { rows = []; path.forEach(p => { if (!rows.includes(p.row)) rows.push(p.row); }); }
    else rows = Object.keys(ROWS);
    let lastG = null;
    let n = 0;
    rows.forEach(r => {
      if (!path && ROWS[r].g !== lastG) {
        lastG = ROWS[r].g;
        fc.append(mk('p', 'fc-group', groups[lastG]));
      }
      const p = path && path.find(x => x.row === r);
      const row = mk('div', 'fc-row');
      const head = mk('div', 'fc-head');
      head.append(mk('span', 'fc-time', p && !ch.noHud ? fmt(p.t) : ''), mk('span', 'fc-title', ROWS[r].t));   // 時刻のない章（第31・32章）は出さない
      const nodes = mk('div', 'fc-nodes');
      Object.entries(NODES).filter(([, v]) => v[0] === r).forEach(([id, v]) => {
        const chosen = p && p.node === id;
        const known = found.has(id);
        const nd = mk('div', 'fc-node' + (chosen ? ' is-chosen' : known ? '' : ' is-locked'), chosen || known ? v[1] : '？？？');
        if (chosen) { nd.dataset.chosen = '1'; nd.style.setProperty('--n', n++); }
        nodes.append(nd);
      });
      row.append(head, nodes);
      // デトロイト式・分岐即ジャンプ：任意の章のフローチャート行をクリックして、直前の引き継ぎ状態のまま即やり直しできる
      const jumpable = ch && ch.id && ch.id !== 'ch32' && (reached(ch.id) || ch.id === 'ch1' || ch.id === 'ch14');
      if (jumpable) {
        row.classList.add('is-jumpable');
        row.title = `クリックして第${ch.no}章の分岐へ即ジャンプ`;
        row.addEventListener('click', () => {
          fc.querySelectorAll('.fc-jump-bar').forEach(x => x.remove());
          const bar = mk('div', 'fc-jump-bar');
          const info = mk('span', '', `第${ch.no}章「${ch.title}」—「${ROWS[r].t}」の分岐をやり直しますか？`);
          const go = mk('button', 'btn-primary fc-jump-btn', '▶ この章から即リトライ');
          go.type = 'button';
          go.addEventListener('click', e => {
            e.stopPropagation();
            sfx('confirm');
            const prevCarry = ch.carryFrom ? (store.carry[ch.carryFrom] || null) : null;
            start(ch.id, { skip: true, carry: prevCarry });
          });
          bar.append(info, go);
          row.after(bar);
          sfx('open');
        });
      }
      fc.append(row);
    });
    el.append(fc);
    if (path) {
      const endRow = Object.keys(ROWS).find(r => ROWS[r].g === 'end');
      const unseen = Object.keys(ROWS).filter(r => !rows.includes(r) && r !== endRow);
      if (unseen.length) {
        const u = mk('div', 'fc-unseen', 'このルートで通らなかった場面');
        const list = mk('div', 'fc-unseen-list');
        unseen.forEach(r => list.append(mk('span', '', ROWS[r].t)));
        u.append(list);
        el.append(u);
      }
      const draw = () => drawLines(fc, svg);
      requestAnimationFrame(draw);
      setTimeout(draw, 300);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
      lineDrawer = draw;
      armChart(fc, n);
    }
  }

  // 選んだ道を、見えたときに上から順に灯す（一度だけ）。灯るたびに小さな音
  function armChart(fc, n) {
    if (REDUCE || !('IntersectionObserver' in window)) return;
    fc.classList.add('is-armed');
    const root = fc.closest('.screen');
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      fc.classList.add('is-play');
      for (let i = 0; i < Math.min(n, 14); i++) setTimeout(() => sfx('lit'), 200 + i * 320);
    }, { root, threshold: 0.15 });
    io.observe(fc);
  }

  function drawLines(fc, svg) {
    if (!fc.isConnected) return;
    const box = fc.getBoundingClientRect();
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = '';
    const pts = [...fc.querySelectorAll('[data-chosen]')].map(nd => {
      const r = nd.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, top: r.top - box.top, bottom: r.bottom - box.top };
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const my = (a.bottom + b.top) / 2;
      const pth = document.createElementNS(SVGNS, 'path');
      pth.setAttribute('d', `M${a.x},${a.bottom} C${a.x},${my} ${b.x},${my} ${b.x},${b.top}`);
      svg.append(pth);
      const len = Math.ceil(pth.getTotalLength ? pth.getTotalLength() : 200);
      pth.style.setProperty('--len', len);
      pth.style.setProperty('--n', i);
    }
  }

  let rz = null;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (lineDrawer) lineDrawer(); }, 120); });

  initTabWhisper(() => (current ? null : (chapter() ? chapter().id : null)));
  show('title');
  return { show, showTitle: () => show('title'), showEnd, refreshGallery: () => gallery.refresh(), openLog, openGloss, openSettings, glossOpen: modalOpen, closeGloss: closeModal, current: () => current, playDeferredCard };
}

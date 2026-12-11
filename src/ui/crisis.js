// 同時に起きる危機をさばく：地図の上に、いくつもの出来事が時間差で起き、それぞれに締め切りがある（第21章）。
// 出来事を選んで対応すると、しばらく手がふさがる（そのあいだ、ほかには手を出せない）。締め切りを過ぎた出来事は、そのまま悪くなる。
// 中身（出来事、対応、結果）は物語のファイルに書き、ここは見せることと時間の管理だけを受け持つ。
//
// def = { kicker, work（対応にかかる秒数）, doneLabel,
//         events:[{ id, at（何秒後に起きるか）, limit（締め切りまでの秒数）, x, y（地図の上の位置 0〜100）, title, desc,
//                   options:[{ id, label, sub, result（結果の文）, esc（緊張が上がるか true/false）, disabled }],
//                   expire:{ result, esc } }] }
// onDone({ picks:{ 出来事のid: 対応のid か 'expired' }, esc（悪くなった数）, ok（収めた数） })
import { sfx } from '../audio/sound.js';
import { store } from '../story/common.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function runCrisis(def, onDone, paused = () => false) {
  const root = document.createElement('div');
  root.className = 'aud crs';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', def.kicker);
  // 時間制限を切る設定・配信者モードでは、締め切りをゆるめる（3倍）
  const slow = (store.timers === false || store.streamer) ? 3 : 1;
  root.innerHTML = `
    <header class="aud-top">
      <p class="aud-kicker">${esc(def.kicker)}</p>
      <p class="aud-count">収めた <b class="ok">0</b>　悪くなった <b class="ng">0</b></p>
      <p class="crs-busy" hidden>対応中…　ほかの出来事には手を出せない</p>
    </header>
    <div class="aud-stage crs-stage">
      <div class="crs-map" aria-hidden="true">
        <svg viewBox="0 0 100 60" preserveAspectRatio="none"><path class="land" d="M0,0 L36,0 C33,12 30,22 32,34 C34,46 28,54 24,60 L0,60 Z"/><path class="land" d="M100,0 L70,0 C73,10 76,20 72,30 C68,40 74,50 78,60 L100,60 Z"/><path class="lane" d="M50,0 C48,20 52,40 50,60"/></svg>
        <div class="crs-pins"></div>
      </div>
      <div class="crs-cards" aria-live="polite"></div>
    </div>
    <footer class="aud-foot"><button type="button" class="btn-primary crs-done" hidden></button></footer>`;
  document.querySelector('#ui').append(root);
  const $ = s => root.querySelector(s);
  const cards = $('.crs-cards');
  const pins = $('.crs-pins');
  const busyEl = $('.crs-busy');
  const okEl = $('.aud-count .ok');
  const ngEl = $('.aud-count .ng');

  let t = 0;               // 経った秒数（止めているあいだは進めない）
  let last = performance.now();
  let busyUntil = 0;
  let over = false;
  const picks = {};
  let nEsc = 0, nOk = 0;
  const live = new Map();   // id → { ev, el, pin, start, done }

  function spawn(ev) {
    const el = document.createElement('article');
    el.className = 'crs-card is-new';
    el.dataset.id = ev.id;
    el.innerHTML = `<header><h3>${esc(ev.title)}</h3><span class="crs-left"></span></header>
      <div class="crs-track"><i></i></div>
      <p class="crs-desc">${esc(ev.desc)}</p>
      <div class="crs-opts">${ev.options.map(o => `<button type="button" class="crs-opt" data-o="${esc(o.id)}"${o.disabled ? ' disabled' : ''}><span>${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>
      <p class="crs-res" hidden></p>`;
    cards.prepend(el);
    const pin = document.createElement('i');
    pin.className = 'crs-pin';
    pin.style.left = `${ev.x}%`;
    pin.style.top = `${ev.y}%`;
    pins.append(pin);
    live.set(ev.id, { ev, el, pin, start: t, done: false });
    sfx('buzz');
    setTimeout(() => el.classList.remove('is-new'), 600);
  }

  function resolve(id, optId) {
    const L = live.get(id);
    if (!L || L.done) return;
    L.done = true;
    const o = optId === 'expired' ? L.ev.expire : L.ev.options.find(x => x.id === optId);
    picks[id] = optId;
    if (o.esc) nEsc++; else nOk++;
    okEl.textContent = nOk;
    ngEl.textContent = nEsc;
    L.el.classList.add(o.esc ? 'is-ng' : 'is-ok');
    L.el.classList.remove('is-busy', 'is-low');
    L.pin.classList.add(o.esc ? 'is-ng' : 'is-ok');
    L.el.querySelector('.crs-opts').remove();
    const res = L.el.querySelector('.crs-res');
    res.textContent = o.result;
    res.hidden = false;
    L.el.querySelector('.crs-left').textContent = optId === 'expired' ? '時間切れ' : o.esc ? '悪くなった' : '収めた';
    sfx(o.esc ? 'down' : 'up');
    if (def.events.every(ev => live.has(ev.id) && live.get(ev.id).done)) finish();
  }

  cards.addEventListener('click', e => {
    const b = e.target.closest('.crs-opt');
    if (!b || over || b.disabled) return;
    const card = b.closest('.crs-card');
    const L = live.get(card.dataset.id);
    if (!L || L.done) return;
    if (t < busyUntil) { sfx('down'); busyEl.classList.remove('flash'); void busyEl.offsetWidth; busyEl.classList.add('flash'); return; }
    // 対応しているあいだは手がふさがる。締め切りはそのあいだ止まる（この出来事だけ）
    sfx('confirm');
    busyUntil = t + def.work;
    L.working = b.dataset.o;
    card.classList.add('is-busy');
    root.classList.add('is-busy');
    busyEl.hidden = false;
    card.querySelectorAll('.crs-opt').forEach(x => { x.disabled = true; x.classList.toggle('is-pick', x === b); });
  });

  const tick = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (over || document.hidden || paused()) return;
    t += dt;
    for (const ev of def.events) if (!live.has(ev.id) && t >= ev.at) spawn(ev);
    if (t >= busyUntil && root.classList.contains('is-busy')) {
      root.classList.remove('is-busy');
      busyEl.hidden = true;
      for (const [id, L] of live) if (L.working && !L.done) { const o = L.working; L.working = null; resolve(id, o); }
      for (const [, L] of live) if (!L.done) L.el.querySelectorAll('.crs-opt').forEach(x => { x.disabled = !!L.ev.options.find(o => o.id === x.dataset.o).disabled; });
    }
    for (const [id, L] of live) {
      if (L.done || L.working) continue;
      const limit = L.ev.limit * slow;
      const left = limit - (t - L.start);
      L.el.querySelector('.crs-track i').style.transform = `scaleX(${Math.max(0, left / limit)})`;
      L.el.querySelector('.crs-left').textContent = `あと ${Math.max(0, Math.ceil(left))} 秒`;
      L.el.classList.toggle('is-low', left < 4);
      if (left <= 0) resolve(id, 'expired');
    }
  }, 100);

  function finish() {
    if (over) return;
    over = true;
    clearInterval(tick);
    root.classList.remove('is-busy');
    busyEl.hidden = true;
    const done = $('.crs-done');
    done.textContent = def.doneLabel || '続ける';
    done.hidden = false;
    done.focus({ preventScroll: true });
  }
  $('.crs-done').addEventListener('click', () => { root.remove(); onDone({ picks, esc: nEsc, ok: nOk }); });
  if (REDUCE) root.classList.add('is-reduce');
}

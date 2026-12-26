// 証言の食い違いを突く：相手の主張を1つずつ読み、手帳の記録の中から食い違うものを選んで「つきつける」。
// 当たれば主張が崩れ、外れると信用を1つ失う。信用がなくなると、反論はそこで終わる。
// 中身（主張、手帳、当たりの組み合わせ、せりふ）は物語のファイルに書き、ここは見せることと判定だけを受け持つ（第14章の委員会）。
//
// def = { kicker, who, lives, max, statements:[{ id, text, hits:[手帳のid...], broken:[崩れたときの行...] }],
//         items:[{ id, name, desc, line（つきつけたときのあなたの言葉）, miss（外れたときの相手の言葉。なければ def.miss） }],
//         miss, doneLabel, words }
// words：画面の言葉（第14章の委員会が既定。第7章の交渉では「言い分」「忍耐」などに替える）
//   { claim, lives, end, go, missNote, lostNote, lostHead, none }
// 行は { who, text } か、{ text }（地の文）。onDone({ broken:[主張のid...], misses, lost })
import { sfx } from '../audio/sound.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lineHtml = l => (l.who ? `<p class="tsm-l"><span class="who">${esc(l.who)}</span>${esc(l.text)}</p>` : `<p class="tsm-l tsm-n">${esc(l.text)}</p>`);

export function runTestimony(def, onDone) {
  const W = { claim: '主張', lives: '信用', end: '反論を終える', go: 'つきつける', missNote: '委員たちが、顔を見合わせた。（信用 −1）', lostNote: `委員たちは、もう${def.me || 'こちら'}の言葉を聞いていなかった。`, lostHead: '信用を失った', none: '反論しなかった', ...(def.words || {}) };
  const root = document.createElement('div');
  root.className = 'aud tsm';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', def.kicker);
  const max = def.max || def.statements.length;
  root.innerHTML = `
    <header class="aud-top">
      <p class="aud-kicker">${esc(def.kicker)}</p>
      <p class="aud-count">崩した${esc(W.claim)} <b>0</b> / ${max}</p>
      <p class="tsm-lives" aria-label="${esc(W.lives)}">${esc(W.lives)} <span></span></p>
    </header>
    <div class="aud-stage tsm-stage">
      <div class="tsm-card">
        <p class="aud-step tsm-step"></p>
        <blockquote class="tsm-say"><span class="who">${esc(def.who)}</span><span class="txt"></span></blockquote>
        <div class="tsm-nav"><button type="button" class="btn-ghost tsm-prev" aria-label="前の${esc(W.claim)}">◀ 前</button><button type="button" class="btn-ghost tsm-next" aria-label="次の${esc(W.claim)}">次 ▶</button></div>
      </div>
      <div class="tsm-log" aria-live="polite"></div>
      <p class="tsm-h">手帳</p>
      <div class="tsm-items" role="listbox" aria-label="手帳"></div>
    </div>
    <footer class="aud-foot"><button type="button" class="btn-ghost tsm-end">${esc(W.end)}</button><button type="button" class="btn-primary tsm-go" disabled>${esc(W.go)}</button></footer>`;
  document.querySelector('#ui').append(root);
  const $ = s => root.querySelector(s);
  const stage = $('.tsm-stage');
  const step = $('.tsm-step');
  const say = $('.tsm-say');
  const log = $('.tsm-log');
  const items = $('.tsm-items');
  const go = $('.tsm-go');
  const end = $('.tsm-end');
  const count = $('.aud-count b');
  const livesEl = $('.tsm-lives span');

  let idx = 0;
  let pick = null;
  let lives = def.lives || 3;
  let misses = 0;
  let over = false;
  const broken = [];

  const drawLives = () => { livesEl.innerHTML = Array.from({ length: def.lives || 3 }, (_, i) => `<i class="${i < lives ? 'on' : ''}"></i>`).join(''); };
  function show(i) {
    idx = (i + def.statements.length) % def.statements.length;
    const st = def.statements[idx];
    step.textContent = `${W.claim} ${idx + 1} / ${def.statements.length}`;
    say.querySelector('.txt').textContent = st.text;
    say.classList.toggle('is-broken', broken.includes(st.id));
    say.classList.remove('is-in'); void say.offsetWidth; say.classList.add('is-in');
  }
  function drawItems() {
    items.innerHTML = def.items.map(it => `<button type="button" class="tsm-item${pick === it.id ? ' is-pick' : ''}" role="option" aria-selected="${pick === it.id}" data-id="${esc(it.id)}"><b>${esc(it.name)}</b><span>${esc(it.desc)}</span></button>`).join('');
    go.disabled = !pick || over;
  }
  function say2(lines, cls) {
    log.innerHTML = `<div class="tsm-say2 ${cls || ''}">${lines.map(lineHtml).join('')}</div>`;
    log.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });
  }

  items.addEventListener('click', e => {
    const b = e.target.closest('.tsm-item');
    if (!b || over) return;
    pick = pick === b.dataset.id ? null : b.dataset.id;
    sfx('open');
    drawItems();
  });
  $('.tsm-prev').addEventListener('click', () => { if (!over) show(idx - 1); });
  $('.tsm-next').addEventListener('click', () => { if (!over) show(idx + 1); });
  go.addEventListener('click', () => {
    if (!pick || over) return;
    const st = def.statements[idx];
    const it = def.items.find(x => x.id === pick);
    if (broken.includes(st.id)) { say2([{ text: `この${W.claim}は、もう崩した。` }]); return; }
    if (st.hits.includes(pick)) {
      broken.push(st.id);
      count.textContent = Math.min(broken.length, max);
      sfx('lit');
      say.classList.add('is-broken', 'is-hitfx');
      setTimeout(() => say.classList.remove('is-hitfx'), 700);
      say2([{ who: def.me, text: it.line }, ...(st.broken || [])], 'is-ok');
      pick = null;
      drawItems();
      if (broken.length >= max) finish(false);
    } else {
      misses++;
      lives--;
      drawLives();
      sfx('down');
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
      say2([{ who: def.me, text: it.line }, it.miss || def.miss, lives > 0 ? { text: W.missNote } : { text: W.lostNote }], 'is-ng');
      if (lives <= 0) finish(true);
    }
  });
  end.addEventListener('click', () => { if (over) return close(); finish(false); });

  function finish(lost) {
    over = true;
    go.disabled = true;
    root.classList.add('is-over');
    const head = lost ? W.lostHead : broken.length ? `${W.claim}を ${broken.length} つ崩した` : W.none;
    log.insertAdjacentHTML('beforeend', `<p class="tsm-result">${esc(head)}</p>`);
    log.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });
    sfx(broken.length && !lost ? 'up' : 'down');
    end.textContent = def.doneLabel || '続ける';
    end.classList.add('btn-primary');
    end.classList.remove('btn-ghost');
    go.hidden = true;
    root._lost = lost;
  }
  function close() {
    root.remove();
    onDone({ broken: broken.slice(0, max), misses, lost: !!root._lost });
  }
  // キーボード：← → で主張を移る
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (!over) show(idx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); if (!over) show(idx + 1); }
  });
  drawLives();
  drawItems();
  show(0);
  root.tabIndex = -1;
  root.focus({ preventScroll: true });
}

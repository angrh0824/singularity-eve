// 監査の謎解き：データの中から「おかしなところ」を、制限時間のうちに指で指して見つける。
// デトロイトの「現場を調べる」に当たる遊び。見つけた数が、物語の手がかりになる（第12章、のちに第28・29章でも使う）。
// 中身（グラフの数字、どこが正解か、説明）は物語のファイルに書き、ここは描くことと、指したかどうかの判定だけを受け持つ。
//
// def = { kicker, seconds, doneLabel, countLabel, stepLabel, nextLabel, resultLabel, panels: [panel...] }
//   stepLabel / nextLabel / resultLabel：画面の言葉（なければ「データ」「次のデータへ」「監査の結果」。第17章の下書きを読む遊びでは「条文」など）
//   countLabel：数える物の名前（なければ「手がかり」。見つけた数がそのまま手がかりにならない章では「おかしなところ」）
//   panel.type = 'line' | 'list' | 'bars' | 'scatter'
//   共通：id, title（グラフの題）, q（問い）, explain（見つけたときの説明）, short（結果に並べる短い言葉）
//   line：xLabels, series:[{ name, values, kind:'safety'|'other' }], bands:[添字...], hits:[添字...]（series[0] の点）
//   list：head:[列名...], rows:[{ cells:[...], hit }]
//   bars：items:[{ label, plan, real, kind, hit }], yLabel, legend:[予定の名前, 実際の名前]（なければ「予定」「実際」）
//   scatter：xLabel, yLabel, points:[{ x, y, kind, hit }]（x と y は 0〜100）, kinds:{ other: 名前, safety: 名前 }（凡例。なければ「ほかの分野」「安全性」）
// onDone({ found: [panel.id...] })
import { sfx } from '../audio/sound.js';
import { store } from '../story/common.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// グラフの大きさと余白。スマホの縦長の画面では、横幅を詰めて背を高くする（文字と点が小さくなりすぎないように）
let W, H, L, R, T, B, narrow = false;
function setSize(n) {
  narrow = n;
  [W, H, L, R, T, B] = n ? [360, 320, 38, 12, 16, 46] : [640, 330, 56, 18, 14, 46];
}
setSize(false);
const gx = x => L + (W - L - R) * x / 100;
const gy = y => T + (H - T - B) * (1 - y / 100);

/* ----- グラフを描く（SVG の文字列） ----- */
function axes(xLabel, yLabel) {
  return `<line class="ax" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/><line class="ax" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>
    ${[25, 50, 75].map(v => `<line class="grid" x1="${L}" y1="${gy(v)}" x2="${W - R}" y2="${gy(v)}"/>`).join('')}
    ${xLabel ? `<text class="lab" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${esc(xLabel)}</text>` : ''}
    ${yLabel ? `<text class="lab" x="14" y="${(T + H - B) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(yLabel)}</text>` : ''}`;
}
function lineChart(p) {
  const n = p.xLabels.length;
  const pad = narrow ? 12 : 18;
  const xs = i => L + pad + (W - L - R - pad * 2) * i / (n - 1);
  const bw = Math.min(44, (xs(1) - xs(0)) * 0.8);
  const rTap = narrow ? 24 : 20;
  const bands = (p.bands || []).map(i => `<rect class="band${p.hits.includes(i) ? ' tap' : ''}" data-band="${i}" ${p.hits.includes(i) ? 'data-hit="1"' : ''} x="${xs(i) - bw / 2}" y="${T}" width="${bw}" height="${H - T - B}"/>`).join('');
  const pts = p.series.map(s => s.values.map((v, i) => [xs(i), gy(v)]));
  const lines = p.series.map((s, si) => `<path class="ln s-${s.kind}" d="${pts[si].map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ')}"/>`
    + pts[si].map(([x, y]) => `<circle class="dot s-${s.kind}" cx="${x}" cy="${y}" r="5"/>`).join('')).join('');
  // 指で触れる範囲。最初の系列（調べる線）を一番上に重ねて、ほかの線の点に邪魔されないようにする
  const taps = p.series.map((s, si) => pts[si].map(([x, y], i) => {
    const hit = si === 0 && p.hits.includes(i);
    return `<circle class="tap" ${hit ? 'data-hit="1"' : 'data-miss="1"'} cx="${x}" cy="${y}" r="${rTap}"/>`;
  }).join('')).reverse().join('');
  const xl = p.xLabels.map((t, i) => narrow && n > 6 && i % 2 ? '' : `<text class="tick" x="${xs(i)}" y="${H - B + 16}" text-anchor="middle">${esc(t)}</text>`).join('');
  return axes(p.xLabel, p.yLabel) + bands + lines + taps + xl;
}
function barChart(p) {
  const n = p.items.length;
  const slot = (W - L - R) / n;
  const max = Math.max(...p.items.flatMap(it => [it.plan, it.real])) * 1.15;
  const y = v => T + (H - T - B) * (1 - v / max);
  const bars = p.items.map((it, i) => {
    const x = L + slot * i + slot * 0.18, bw = slot * 0.3;
    return `<g>
      <rect class="bar-plan" x="${x}" y="${y(it.plan)}" width="${bw}" height="${H - B - y(it.plan)}"/>
      <rect class="bar-real${it.kind === 'safety' ? ' s-safety' : ''}" x="${x + bw + 3}" y="${y(it.real)}" width="${bw}" height="${H - B - y(it.real)}"/>
      <rect class="tap" ${it.hit ? 'data-hit="1"' : 'data-miss="1"'} x="${L + slot * i + 2}" y="${T}" width="${slot - 4}" height="${H - T - B + 30}"/>
      ${tickLines(L + slot * i + slot / 2, it.label)}
    </g>`;
  }).join('');
  return axes(null, p.yLabel) + bars;
}
// 狭い画面では「数学・物理」のような名前を、中黒のところで2行に折る
function tickLines(x, label) {
  const parts = narrow ? String(label).split('・') : [label];
  return `<text class="tick" x="${x}" y="${H - B + 16}" text-anchor="middle">${parts.map((s, k) => `<tspan x="${x}" dy="${k ? 13 : 0}">${esc(s)}</tspan>`).join('')}</text>`;
}
function scatterChart(p) {
  const r = narrow ? 13 : 16;
  const pts = p.points.map(pt => `<circle class="dot s-${pt.kind}" cx="${gx(pt.x)}" cy="${gy(pt.y)}" r="5.5"/>`).join('')
    + p.points.map(pt => `<circle class="tap" ${pt.hit ? 'data-hit="1"' : 'data-miss="1"'} cx="${gx(pt.x)}" cy="${gy(pt.y)}" r="${r}"/>`).join('');
  return axes(p.xLabel, p.yLabel) + pts;
}
// 凡例は、グラフの上に文字で並べる（狭い画面でも点や線に重ならないように）
function legend(p) {
  const it = (sw, text) => `<span><i class="${sw}"></i>${esc(text)}</span>`;
  const items = p.type === 'line'
    ? [...p.series.map(s => it(`lg-line s-${s.kind}`, s.name)), ...(p.bands && p.bands.length ? [it('lg-band', p.bandName || '')] : [])]
    : p.type === 'bars' ? [it('lg-plan', (p.legend || [])[0] || '予定'), it('lg-real', (p.legend || [])[1] || '実際')]
    : p.type === 'scatter' ? ['other', 'safety'].filter(k => p.points.some(pt => pt.kind === k))
      .map(k => it(`lg-dot s-${k}`, (p.kinds || { other: 'ほかの分野', safety: '安全性' })[k])) : [];
  return items.length ? `<p class="aud-legend">${items.join('')}</p>` : '';
}

/* ----- 画面 ----- */
export function runAnalysis(def, onDone, paused = () => false) {
  const root = document.createElement('div');
  root.className = 'aud';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', def.kicker);
  const timed = store.timers !== false && !store.streamer;
  const unit = def.countLabel || '手がかり';
  root.innerHTML = `
    <header class="aud-top">
      <p class="aud-kicker">${esc(def.kicker)}</p>
      <p class="aud-count">${esc(unit)} <b>0</b> / ${def.panels.length}</p>
      <div class="aud-time${timed ? '' : ' is-off'}"><div class="aud-track"><div class="aud-bar"></div></div><span class="aud-n">${timed ? def.seconds : '制限なし'}</span></div>
    </header>
    <div class="aud-stage"></div>
    <footer class="aud-foot"><button type="button" class="btn-ghost aud-next">次のデータへ</button></footer>`;
  document.querySelector('#ui').append(root);
  const stage = root.querySelector('.aud-stage');
  const next = root.querySelector('.aud-next');
  const countEl = root.querySelector('.aud-count b');
  const bar = root.querySelector('.aud-bar');
  const nEl = root.querySelector('.aud-n');
  const found = [];
  let idx = -1;
  let left = def.seconds * 1000;
  let last = performance.now();
  let solved = false;
  let advanceT = null;
  let over = false;

  const tick = setInterval(() => {
    const now = performance.now();
    if (!timed || over) { last = now; return; }
    if (!document.hidden && !paused()) left -= Math.min(250, now - last);
    last = now;
    bar.style.transform = `scaleX(${Math.max(0, left / (def.seconds * 1000))})`;
    nEl.textContent = Math.max(0, Math.ceil(left / 1000));
    root.classList.toggle('is-low', left < 10000);
    if (left <= 0) finish();
  }, 100);

  function show(i) {
    clearTimeout(advanceT);
    idx = i;
    solved = false;
    if (i >= def.panels.length) { finish(); return; }
    const p = def.panels[i];
    setSize(stage.clientWidth < 560);
    const body = p.type === 'list'
      ? `<div class="aud-list cols-${(p.head || p.rows[0].cells).length}" role="list">${p.head ? `<div class="aud-row aud-head">${p.head.map(h => `<span>${esc(h)}</span>`).join('')}</div>` : ''}${p.rows.map(r => `<button type="button" class="aud-row tap" ${r.hit ? 'data-hit="1"' : 'data-miss="1"'}>${r.cells.map(c => `<span>${esc(c)}</span>`).join('')}</button>`).join('')}</div>`
      : legend(p) + `<svg class="aud-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(p.title)}">${p.type === 'line' ? lineChart(p) : p.type === 'bars' ? barChart(p) : scatterChart(p)}<g class="marks"></g></svg>`;
    stage.innerHTML = `
      <p class="aud-step">${esc(def.stepLabel || 'データ')} ${i + 1} / ${def.panels.length}　${esc(p.title)}</p>
      <h2 class="aud-q">${esc(p.q)}</h2>
      ${body}
      <p class="aud-note" aria-live="polite"></p>`;
    stage.scrollTop = 0;   // 前のデータを下まで読んでいても、次は問いから見せる
    next.textContent = i === def.panels.length - 1 ? '結果を見る' : (def.nextLabel || '次のデータへ');
    stage.classList.remove('is-in'); void stage.offsetWidth; stage.classList.add('is-in');
  }

  function mark(ev, ok) {
    const svg = stage.querySelector('svg');
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = pt.matrixTransform(m.inverse());
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', ok ? 'mk ok' : 'mk ng');
    g.innerHTML = ok ? `<circle cx="${p.x}" cy="${p.y}" r="22"/>` : `<path d="M${p.x - 8},${p.y - 8} L${p.x + 8},${p.y + 8} M${p.x + 8},${p.y - 8} L${p.x - 8},${p.y + 8}"/>`;
    svg.querySelector('.marks').append(g);
    if (!ok) setTimeout(() => g.remove(), 900);
  }

  stage.addEventListener('click', e => {
    if (over || solved || idx < 0) return;
    const t = e.target.closest('[data-hit], [data-miss]');
    const inChart = e.target.closest('svg, .aud-list');
    if (!inChart) return;
    const p = def.panels[idx];
    const note = stage.querySelector('.aud-note');
    if (t && t.dataset.hit) {
      solved = true;
      found.push(p.id);
      countEl.textContent = found.length;
      sfx('lit');
      mark(e, true);
      stage.querySelectorAll('[data-hit]').forEach(el => el.classList.add('is-hit'));
      stage.querySelectorAll('.band').forEach(el => el.classList.add('is-hit'));
      note.textContent = p.explain;
      note.className = 'aud-note is-ok';
      note.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' });   // 長い表の下のほうを指したとき、説明が画面の外に出ないように
      if (!REDUCE) advanceT = setTimeout(() => show(idx + 1), 4200);
    } else {
      sfx('down');
      mark(e, false);
      if (timed) left -= 5000;
      note.textContent = timed ? 'そこではないようだ。（5秒減った）' : 'そこではないようだ。';
      note.className = 'aud-note is-ng';
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    }
  });
  next.addEventListener('click', () => { if (over) return close(); show(idx + 1); });

  function finish() {
    if (over) return;
    over = true;
    clearTimeout(advanceT);
    sfx(found.length >= Math.ceil(def.panels.length / 2) ? 'up' : 'down');
    const shorts = def.panels.filter(p => found.includes(p.id)).map(p => `<li>${esc(p.short)}</li>`).join('');
    stage.innerHTML = `
      <p class="aud-step">${left <= 0 && timed ? '時間切れ' : esc(def.resultLabel || '監査の結果')}</p>
      <h2 class="aud-q">見つけた${esc(unit)}　<b>${found.length}</b> / ${def.panels.length}</h2>
      ${shorts ? `<ul class="aud-found">${shorts}</ul>` : '<p class="aud-note">何も見つけられなかった。</p>'}`;
    stage.scrollTop = 0;
    stage.classList.remove('is-in'); void stage.offsetWidth; stage.classList.add('is-in');
    next.textContent = def.doneLabel || '戻る';
    next.classList.add('btn-primary');
    next.classList.remove('btn-ghost');
  }
  function close() {
    clearInterval(tick);
    root.remove();
    onDone({ found });
  }
  show(0);
}

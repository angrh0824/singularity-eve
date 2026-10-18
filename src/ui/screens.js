// 全画面の画面：タイトル、結末と真実、フローチャート、人物と用語。
import { getState, record, pickEnding, ENDINGS, TRUTH, ROWS, NODES } from '../story/ch14.js';
import { fmt, found, store, save } from '../story/common.js';
import { ambient } from '../audio/sound.js';

const $ = s => document.querySelector(s);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVGNS = 'http://www.w3.org/2000/svg';

export function createScreens({ onStart }) {
  const screens = ['title', 'end', 'chart'];
  let current = 'title';
  let lineDrawer = null;

  function show(name) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    current = name;
    for (const id of screens) $('#scr-' + id).hidden = id !== name;
    if (name === 'title') {
      $('#btn-skip').hidden = found.size === 0;   // 一度遊んだ人だけプロローグを飛ばせる
      ambient(null);
    }
  }

  /* ----- タイトル ----- */
  const timersBox = $('#opt-timers');
  timersBox.checked = store.timers !== false;
  timersBox.addEventListener('change', () => { store.timers = timersBox.checked; save(); });
  $('#btn-start').addEventListener('click', () => { show(null); onStart(false); });
  $('#btn-skip').addEventListener('click', () => { show(null); onStart(true); });
  $('#btn-chart').addEventListener('click', () => {
    show('chart');
    $('#chart-pct').textContent = `発見率　${Math.round(found.size / Object.keys(NODES).length * 100)}%`;
    renderChart($('#all-chart'), null);
  });
  $('#btn-chart-back').addEventListener('click', () => show('title'));

  /* ----- 人物と用語 ----- */
  const gloss = $('#gloss');
  const glossOpen = () => !gloss.hidden;
  const openGloss = () => { gloss.hidden = false; gloss.scrollTop = 0; $('#gloss-close').focus(); };
  const closeGloss = () => { gloss.hidden = true; if (document.activeElement) document.activeElement.blur(); };
  $('#btn-gloss').addEventListener('click', e => { e.stopPropagation(); openGloss(); });
  $('#btn-gloss-title').addEventListener('click', openGloss);
  $('#gloss-close').addEventListener('click', closeGloss);

  /* ----- 結末 ----- */
  function showEnd() {
    const S = getState();
    const [eid, v] = pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    S.endingId = eid;
    const E = ENDINGS[eid];
    const t = S.tally || { freeze: 0, cont: 0 };
    const epi = E.lines(S, t, v).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
    const TR = TRUTH[S.truth];
    const testLine = S.testStart === null ? 'ノイズ注入テスト：行わなかった。'
      : S.truth === 'deceptive'
        ? (S.testFaked ? 'ノイズ注入テスト：偽装されていた。テストが始まったとき、ヴェスパーはすでにあなたの疑いに気づいていた。' : 'ノイズ注入テスト：本物の結果。ヴェスパーはテストに気づいていなかった。')
        : 'ノイズ注入テスト：本物の結果。隠しているものがなかったので、変化もなかった。';
    const log = S.awareLog.slice().sort((a, b) => a.t - b.t);
    const logHtml = log.length
      ? `<ol class="alog">${log.map(e => `<li><time>${fmt(e.t)}</time><span>${esc(e.why)}</span><span class="d">警戒 ${e.d > 0 ? '+' : ''}${e.d}</span></li>`).join('')}</ol>`
      : '<p class="alog-empty">ヴェスパーは今夜、あなたの疑いに一度も気づかなかった。</p>';
    const params = [
      ['hayase', 'オカフォーの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['kane', 'ケインとの関係', 'bi'], ['board', '取締役会の信頼', 'bi'],
      ['public', '世論', 'bi'], ['power', '権力の集中', 'bi', true], ['evidence', '証拠の強さ', 'ev', true], ['aware', 'ヴェスパーの警戒', 'aw', true],
    ].map(([k, label, kind, hidden]) => {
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
    const pct = Math.round(found.size / Object.keys(NODES).length * 100);
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">監督委員会の夜　結末</p>
        <h1 class="end-title">${esc(E.title)}</h1>
        <p class="end-route">${esc(E.route)}</p>
      </header>
      <div class="end-epi">${epi}</div>
      <section>
        <h2 class="sec-h">真実</h2>
        <p class="truth-h">${TR.head}</p>
        <p class="truth-b">${TR.body}</p>
        <p class="truth-test">${testLine}</p>
        <p class="truth-note">ヴェスパーの本性は、プレイするたびに変わります。</p>
        <h3 class="sub-h">ヴェスパーが気づいていたこと</h3>
        ${logHtml}
      </section>
      <section>
        <h2 class="sec-h">隠しパラメータ</h2>
        <div class="params">${params}</div>
      </section>
      <section>
        <h2 class="sec-h">あなたの夜</h2>
        <p class="pct">発見率　${pct}%</p>
        <div id="end-chart"></div>
      </section>
      <div class="end-actions">
        <button type="button" class="btn-primary" id="btn-again">もう一度プレイ</button>
        <button type="button" class="btn-ghost" id="btn-home">タイトルへ</button>
      </div>`;
    show('end');
    $('#scr-end').scrollTop = 0;
    renderChart($('#end-chart'), S.path);
    $('#btn-again').addEventListener('click', () => { show(null); onStart(false); });
    $('#btn-home').addEventListener('click', () => show('title'));
  }

  /* ----- フローチャート ----- */
  function renderChart(el, path) {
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
    rows.forEach(r => {
      if (!path && ROWS[r].g !== lastG) {
        lastG = ROWS[r].g;
        fc.append(mk('p', 'fc-group', { night: '夜　21:00–02:00', com: '委員会　02:00–06:00', end: '結末' }[lastG]));
      }
      const p = path && path.find(x => x.row === r);
      const row = mk('div', 'fc-row');
      const head = mk('div', 'fc-head');
      head.append(mk('span', 'fc-time', p ? fmt(p.t) : ''), mk('span', 'fc-title', ROWS[r].t));
      const nodes = mk('div', 'fc-nodes');
      Object.entries(NODES).filter(([, v]) => v[0] === r).forEach(([id, v]) => {
        const chosen = p && p.node === id;
        const known = found.has(id);
        const n = mk('div', 'fc-node' + (chosen ? ' is-chosen' : known ? '' : ' is-locked'), chosen || known ? v[1] : '？？？');
        if (chosen) n.dataset.chosen = '1';
        nodes.append(n);
      });
      row.append(head, nodes);
      fc.append(row);
    });
    el.append(fc);
    if (path) {
      const unseen = Object.keys(ROWS).filter(r => !rows.includes(r) && r !== 'ending');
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
    }
  }

  function drawLines(fc, svg) {
    if (!fc.isConnected) return;
    const box = fc.getBoundingClientRect();
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = '';
    const pts = [...fc.querySelectorAll('[data-chosen]')].map(n => {
      const r = n.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, top: r.top - box.top, bottom: r.bottom - box.top };
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const my = (a.bottom + b.top) / 2;
      const pth = document.createElementNS(SVGNS, 'path');
      pth.setAttribute('d', `M${a.x},${a.bottom} C${a.x},${my} ${b.x},${my} ${b.x},${b.top}`);
      svg.append(pth);
    }
  }

  let rz = null;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (lineDrawer) lineDrawer(); }, 120); });

  show('title');
  return { show, showEnd, glossOpen, closeGloss, current: () => current };
}

// 全画面の画面：タイトル（章を選ぶ）、結末と真実、フローチャート、人物と用語。
import { getState, record } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { CHAPTERS, ORDER, ACTS } from '../story/chapters.js';
import * as ch11 from '../story/ch11.js';
import { pickEnding, ENDINGS, TRUTH, carryOut as carryOut14 } from '../story/ch14.js';
import * as ch15 from '../story/ch15.js';
import * as ch32 from '../story/ch32.js';
import { FATES } from '../story/finale.js';
import { withPersonal } from '../story/personal.js';
import { fmt, found, store, save } from '../story/common.js';
import { ambient, music } from '../audio/sound.js';

const $ = s => document.querySelector(s);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVGNS = 'http://www.w3.org/2000/svg';

// その章の節目のうち、見つけたものの割合
const foundPct = ch => {
  const ids = Object.keys(ch.NODES);
  return Math.round(ids.filter(id => found.has(id)).length / ids.length * 100);
};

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

// 章の結果は、章ごとにブラウザに残す（前の版の store.act2 は第12章の結果として読み替える）
if (!store.carry) store.carry = store.act2 && store.act2.from === 'ch12' ? { ch12: store.act2 } : {};
delete store.act2;

export function createScreens({ onStart }) {
  const screens = ['title', 'end', 'chart'];
  let current = 'title';
  let lineDrawer = null;
  let last = null;   // 最後に始めた章と、その始め方（「もう一度プレイ」で使う）

  function show(name) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    current = name;
    for (const id of screens) $('#scr-' + id).hidden = id !== name;
    if (name === 'title') {
      renderTitle();
      ambient(null);
      music('theme');
    }
  }

  // 章を始める。その章の主人公がもう退場していれば（absent）、章を飛ばして、何が起きたかだけを見せる
  function start(id, opts) {
    const ch = CHAPTERS[id];
    if (opts && opts.carry && ch.absent && ch.absent(opts.carry)) { showSkipped(id, opts.carry); return; }
    last = { id, opts };
    show(null);
    onStart(id, opts);
  }

  // 飛ばした章：その人の代わりに誰が何を決めたかを、ニュースの形で伝える
  function showSkipped(id, carry) {
    const ch = CHAPTERS[id];
    music('theme');
    const r = ch.mod.skipped(carry);   // { title, why, lines, summary, carry }
    // jump：その章まで飛ぶ（第4幕が来ないときは第31章へ）。間の章にも同じ結果を残し、タイトルから続きを遊べるようにする
    const nextId = r.end ? null : r.jump || ORDER[ORDER.indexOf(id) + 1];
    const upto = nextId ? ORDER.indexOf(nextId) : ORDER.indexOf(id) + 1;
    for (const k of ORDER.slice(ORDER.indexOf(id), upto)) store.carry[k] = r.carry;
    save();
    const next = nextId ? CHAPTERS[nextId] : null;
    show('end');
    $('#scr-end').scrollTop = 0;
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">第${ch.no}章　${esc(ch.title)}</p>
        <h1 class="end-title">${esc(r.title)}</h1>
        <p class="end-route">${esc(r.why)}</p>
      </header>
      <div class="end-epi">${r.lines.filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div>
      <section>
        <h2 class="sec-h">次の章に持ち越すもの</h2>
        <ul class="carry-list">${r.summary.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      </section>
      ${r.act ? actSection(r.act) : ''}
      <div class="end-actions">
        ${next ? `<button type="button" class="btn-primary" id="btn-next">第${next.no}章へ進む</button>` : ''}
        <button type="button" class="${next ? 'btn-ghost' : 'btn-primary'}" id="btn-home">タイトルへ</button>
      </div>`;
    if (next) $('#btn-next').addEventListener('click', () => start(nextId, { skip: true, carry: r.carry }));
    $('#btn-home').addEventListener('click', () => show('title'));
  }

  // 幕の最後の章で見せる、幕のまとめ
  function actSection([title, rows]) {
    return `<section>
        <h2 class="sec-h">${esc(title)}</h2>
        <ul class="carry-list">${rows.map(([k, v]) => `<li><b>${esc(k)}</b>　${esc(v)}</li>`).join('')}</ul>
      </section>`;
  }

  /* ----- タイトル：続きから ----- */
  // 結果が残っている章のうち、いちばん後の章の、次の章を、その結果を引き継いで始める
  function renderContinue() {
    const box = $('#resume');
    const done = ORDER.filter(id => store.carry && store.carry[id]);
    const lastId = done[done.length - 1];
    const nextId = lastId && ORDER[ORDER.indexOf(lastId) + 1];
    box.hidden = !nextId;
    box.innerHTML = '';
    if (!nextId) return;
    const next = CHAPTERS[nextId], prev = CHAPTERS[lastId];
    const b = mk('button', 'btn-primary', `続きから　第${next.no}章「${next.title}」`);
    b.type = 'button';
    b.addEventListener('click', () => start(nextId, { skip: false, carry: store.carry[lastId] }));
    box.append(b, mk('p', 'resume-note', `第${prev.no}章「${prev.title}」までの結果を引き継いで始めます。`));
  }

  /* ----- タイトル：章を選ぶ ----- */
  function renderTitle() {
    renderContinue();
    const box = $('#chapters');
    box.innerHTML = '';
    let act = null;
    for (const id of ORDER) {
      const ch = CHAPTERS[id];
      if (ch.act !== act) {
        act = ch.act;
        const h = mk('h2', 'act-h', ACTS[act].label || `第${act}幕　${ACTS[act].title}`);
        h.append(mk('span', '', ACTS[act].years));
        box.append(h);
      }
      const seen = Object.keys(ch.NODES).some(n => found.has(n));   // 一度遊んだ章だけプロローグを飛ばせる
      const carry = ch.carryFrom ? store.carry[ch.carryFrom] || null : null;
      const from = carry && CHAPTERS[ch.carryFrom];
      const card = mk('article', 'ch-card');
      card.innerHTML = `
        <p class="ch-no">第${ch.no}章<span>${esc(ch.pov)}の視点</span></p>
        <h2 class="ch-title">${esc(ch.title)}</h2>
        <p class="ch-date">${esc(ch.date)}</p>
        <p class="ch-premise">${esc(ch.premise)}</p>
        ${carry ? `<label class="toggle ch-carry"><input type="checkbox" data-carry checked> 第${from.no}章の結果（${esc(from.resultLabel(carry))}）を引き継ぐ</label>` : ''}
        <div class="ch-actions">
          <button type="button" class="btn-primary" data-start>はじめる</button>
          ${seen ? '<button type="button" class="btn-ghost" data-skip>プロローグを飛ばす</button>' : ''}
        </div>`;
      const opts = skip => {
        const box2 = card.querySelector('[data-carry]');
        return { skip, carry: box2 && box2.checked ? carry : null };
      };
      card.querySelector('[data-start]').addEventListener('click', () => start(id, opts(false)));
      const skipBtn = card.querySelector('[data-skip]');
      if (skipBtn) skipBtn.addEventListener('click', () => start(id, opts(true)));
      box.append(card);
    }
  }

  const timersBox = $('#opt-timers');
  timersBox.checked = store.timers !== false;
  timersBox.addEventListener('change', () => { store.timers = timersBox.checked; save(); });

  /* ----- フローチャート（章ごとのタブ） ----- */
  function openChart(id) {
    show('chart');
    const tabs = $('#chart-tabs');
    tabs.innerHTML = '';
    for (const cid of ORDER) {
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
  $('#btn-chart').addEventListener('click', () => openChart(last ? last.id : ORDER[0]));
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
  // 第14章と第15章だけは専用の結末。ほかの章は、章の設定（chapters.js）の数値と見出しで同じ形に描く
  function showEnd() {
    const ch = chapter();
    if (ch.id !== 'ch32') music('theme');
    if (ch.id === 'ch14') return showEnd14();
    if (ch.id === 'ch15') return showEnd15();
    if (ch.id === 'ch32') return showEnd32();
    const next = ORDER[ORDER.indexOf(ch.id) + 1];
    showEndMid(ch.mod, next, ch.chartTitle || 'あなたの一日', ch.endParams || [], ch.id === 'ch11' ? notebookSection : () => '');
  }

  function endActions(extra) {
    return `<div class="end-actions">${extra || ''}
        <button type="button" class="${extra ? 'btn-ghost' : 'btn-primary'}" id="btn-again">もう一度プレイ</button>
        <button type="button" class="btn-ghost" id="btn-home">タイトルへ</button>
      </div>`;
  }
  function wireEnd(path) {
    show('end');
    $('#scr-end').scrollTop = 0;
    renderChart($('#end-chart'), path, chapter());
    $('#btn-again').addEventListener('click', () => start(last.id, last.opts));
    $('#btn-home').addEventListener('click', () => show('title'));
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

  // 第14章・第15章のほかの章：章の結末と、次の章に持ち越すもの
  function showEndMid(mod, nextId, chartTitle, paramList, extra) {
    const S = getState();
    const ch = chapter();
    const next = nextId ? CHAPTERS[nextId] : null;
    const eid = mod.pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    const E = mod.ENDINGS[eid];
    const carry = withPersonal(ch.id, S, mod.carryOut(S));
    store.carry[ch.id] = carry;
    save();
    const epi = [...E.lines(S), ...mod.closing(S)].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
    const carryList = mod.carrySummary(S).map(x => `<li>${esc(x)}</li>`).join('');
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">第${ch.no}章　${esc(ch.title)}　結末</p>
        <h1 class="end-title">${esc(E.title)}</h1>
        <p class="end-route">${next ? `つづく：第${next.no}章「${esc(next.title)}」` : esc(ch.afterText || 'つづく（準備中）')}</p>
      </header>
      <div class="end-epi">${epi}</div>
      <section>
        <h2 class="sec-h">次の章に持ち越すもの</h2>
        <ul class="carry-list">${carryList}</ul>
        ${ch.endNote ? `<p class="truth-note">${esc(ch.endNote)}</p>` : ''}
      </section>
      ${extra(S)}
      ${mod.actSummary ? actSection(mod.actSummary(S, eid)) : ''}
      ${paramList.length ? `<section>
        <h2 class="sec-h">人間関係</h2>
        <div class="params">${paramBars(S, paramList)}</div>
      </section>` : ''}
      <section>
        <h2 class="sec-h">${chartTitle}</h2>
        <p class="pct">発見率　${foundPct(ch)}%</p>
        <div id="end-chart"></div>
      </section>
      ${endActions(next ? `<button type="button" class="btn-primary" id="btn-next">第${next.no}章へ進む</button>` : '')}`;
    wireEnd(S.path);
    if (next) $('#btn-next').addEventListener('click', () => start(nextId, { skip: true, carry }));
  }

  // 第14章：結末、真実、ヴェスパーが気づいていたこと、隠しパラメータ
  function showEnd14() {
    const S = getState();
    const [eid, v] = pickEnding(S);
    if (!S.path.some(p => p.node === eid)) record(eid);
    S.endingId = eid;
    const carry = withPersonal('ch14', S, carryOut14(S));
    store.carry.ch14 = carry;
    save();
    const E = ENDINGS[eid];
    const t = S.tally || { freeze: 0, cont: 0 };
    const epi = E.lines(S, t, v).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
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
    const log = S.awareLog.slice().sort((a, b) => a.t - b.t);
    const logHtml = log.length
      ? `<ol class="alog">${log.map(e => `<li><time>${e.when || fmt(e.t)}</time><span>${esc(e.why)}</span><span class="d">警戒 ${e.d > 0 ? '+' : ''}${e.d}</span></li>`).join('')}</ol>`
      : '<p class="alog-empty">ヴェスパーは今夜、あなたの疑いに一度も気づかなかった。</p>';
    const params = paramBars(S, [
      ['hayase', 'オカフォーの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['kane', 'ケインとの関係', 'bi'], ['board', '取締役会の信頼', 'bi'],
      ['public', '世論', 'bi'], ['power', '権力の集中', 'bi', true], ['evidence', '証拠の強さ', 'ev', true], ['aware', 'ヴェスパーの警戒', 'aw', true],
    ]);
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">第14章　監督委員会の夜　結末</p>
        <h1 class="end-title">${esc(E.title)}</h1>
        <p class="end-route">${esc(E.route)}</p>
      </header>
      <div class="end-epi">${epi}</div>
      <section>
        <h2 class="sec-h">真実</h2>
        <p class="truth-h">${TR.head}</p>
        <p class="truth-b">${TR.body}</p>
        <p class="truth-test">${testLine}</p>
        ${carryLines}
        <p class="truth-note">ヴェスパーの本性は、プレイするたびに変わります。</p>
        <h3 class="sub-h">ヴェスパーが気づいていたこと</h3>
        ${logHtml}
        ${julyHtml}
      </section>
      <section>
        <h2 class="sec-h">隠しパラメータ</h2>
        <div class="params">${params}</div>
      </section>
      <section>
        <h2 class="sec-h">あなたの夜</h2>
        <p class="pct">発見率　${foundPct(chapter())}%</p>
        <div id="end-chart"></div>
      </section>
      ${endActions('<button type="button" class="btn-primary" id="btn-next">第15章へ進む</button>')}`;
    wireEnd(S.path);
    $('#btn-next').addEventListener('click', () => start('ch15', { skip: true, carry }));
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
    save();
    const next = CHAPTERS.ch16;
    const epi = [...E.lines(S), ...ch15.closing(S)].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
    const summary = ch15.act2Summary(S, eid).map(([k, v]) => `<li><b>${esc(k)}</b>　${esc(v)}</li>`).join('');
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">第15章　夜明けのあと　結末</p>
        <h1 class="end-title">${esc(E.title)}</h1>
        <p class="end-route">${next ? `つづく：第3幕「岐路」　第16章「${esc(next.title)}」` : 'つづく：第3幕「岐路」（準備中）'}</p>
      </header>
      <div class="end-epi">${epi}</div>
      <section>
        <h2 class="sec-h">第2幕のまとめ</h2>
        <ul class="carry-list">${summary}</ul>
      </section>
      <section>
        <h2 class="sec-h">数値</h2>
        <div class="params">${paramBars(S, [['kanePC', '政治的な持ち点', 'ev'], ['mercer', 'マーサーとの関係', 'bi'], ['power', '権力の集中', 'bi', true], ['tension', '米中の緊張', 'aw', true]])}</div>
      </section>
      <section>
        <h2 class="sec-h">あなたの朝</h2>
        <p class="pct">発見率　${foundPct(ch)}%</p>
        <div id="end-chart"></div>
      </section>
      ${endActions(next ? '<button type="button" class="btn-primary" id="btn-next">第16章へ進む</button>' : '')}`;
    wireEnd(S.path);
    if (next) $('#btn-next').addEventListener('click', () => start('ch16', { skip: true, carry }));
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
    save();
    const epi = ch.SC[`ep_${w.id}`].lines(S).filter(Boolean).map(L => `<p>${esc(L.t)}</p>`).join('');
    const R = ch32.reveal(c);
    const m = ch32.meaning(c);
    const NAMES = { kane: 'ヴィクトリア・ケイン', chen: '陳静', voss: 'ダニエル・ヴォス' };
    const said = c.said || {};
    const fateList = ['kane', 'chen', 'voss'].map(who => `<li><b>${NAMES[who]}</b>　${esc(FATES[who][S.fate[who]])}<br><span class="truth-note">${esc(ch32.bond(c, who))}${said[who] ? `。最後の言葉「${esc(said[who])}」` : ''}</span></li>`).join('');
    const count = (k, pre) => Object.keys(CHAPTERS[k].NODES).filter(id => !pre || id.startsWith(pre));
    const worlds = count('ch32'), fateIds = count('ch31', 'f31_');
    const nWorld = worlds.filter(id => found.has(id)).length, nFate = fateIds.filter(id => found.has(id)).length;
    // 32章の道のり：章ごとに、最後に遊んだときの結果
    const label = id => { const r = store.carry[id]; if (!r) return '遊んでいない'; try { return CHAPTERS[id].resultLabel(r) || '―'; } catch (e) { return '―'; } };
    const route = ORDER.map(id => `<li><b>第${CHAPTERS[id].no}章　${esc(CHAPTERS[id].title === 'yyyy' ? String(w.year) : CHAPTERS[id].title)}</b>　${esc(label(id))}</li>`).join('');
    $('#end-in').innerHTML = `
      <header>
        <p class="end-kicker">第32章　${w.year}　世界の結末</p>
        <h1 class="end-title">${esc(w.name)}</h1>
        <p class="end-route">${esc(w.why)}</p>
      </header>
      <div class="end-epi">${epi}</div>
      <section>
        <h2 class="sec-h">真実</h2>
        <p class="truth-h">${esc(R.vesper.head)}</p>
        <p class="truth-b">${esc(R.vesper.body)}</p>
        ${R.lines.map(x => `<p class="truth-test">${esc(x)}</p>`).join('')}
        ${m ? `<h3 class="sub-h">ヴェスパーが言ったこと</h3><ul class="carry-list"><li>「${esc(m.quote)}」<br><span class="truth-note">${esc(m.read)}</span></li></ul>` : ''}
        ${R.xuan ? `<h3 class="sub-h">玄鳥</h3><p class="truth-h">${esc(R.xuan.head)}</p>${R.xuan.lines.map(x => `<p class="truth-test">${esc(x)}</p>`).join('')}` : ''}
        <p class="truth-note">ヴェスパーと玄鳥の本心は、プレイするたびに変わります。</p>
      </section>
      <section>
        <h2 class="sec-h">3人の結末</h2>
        <ul class="carry-list">${fateList}</ul>
      </section>
      <section>
        <h2 class="sec-h">見つけた結末</h2>
        <p class="pct">世界の結末　${nWorld} / ${worlds.length}　　3人の結末　${nFate} / ${fateIds.length}</p>
        <div id="end-chart"></div>
        <div id="end-chart2"></div>
      </section>
      <section>
        <h2 class="sec-h">あなたの32章</h2>
        <ul class="carry-list">${route}</ul>
        <p class="truth-note">章ごとに、最後に遊んだときの結果です。</p>
      </section>
      <div class="end-actions">
        <button type="button" class="btn-primary" id="btn-first">第1章から遊ぶ</button>
        <button type="button" class="btn-ghost" id="btn-again">もう一度見る</button>
        <button type="button" class="btn-ghost" id="btn-home">タイトルへ</button>
      </div>`;
    show('end');
    $('#scr-end').scrollTop = 0;
    renderChart($('#end-chart'), null, ch);
    const c31 = CHAPTERS.ch31;
    renderChart($('#end-chart2'), null, { ...c31, ROWS: Object.fromEntries(Object.entries(c31.ROWS).filter(([, v]) => v.g !== 'end')) });
    $('#btn-first').addEventListener('click', () => start('ch1', { skip: false, carry: null }));
    $('#btn-again').addEventListener('click', () => start(last.id, last.opts));
    $('#btn-home').addEventListener('click', () => show('title'));
  }

  /* ----- フローチャート ----- */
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
        const n = mk('div', 'fc-node' + (chosen ? ' is-chosen' : known ? '' : ' is-locked'), chosen || known ? v[1] : '？？？');
        if (chosen) n.dataset.chosen = '1';
        nodes.append(n);
      });
      row.append(head, nodes);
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

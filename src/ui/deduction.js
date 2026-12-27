// コナー式・自力推理ボード（TRACE LINK BOARD）。
// マップ探索で拾い上げた「初期の記録（断片A）」と「後の記録（断片B）」を、
// プレイヤー自身の手で赤い糸で繋いで照合・証明するインタラクティブ推理盤。
import { MYSTERIES, ENDING_TIERS, mysteryState, mysteryStats, linkMystery, resolveAllReady, tierForCount } from '../story/mysteries.js';
import { store, save } from '../story/common.js';
import { sfx } from '../audio/sound.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 断片Bの並び順を固定シャッフル（横に真っ直ぐ押すだけの作業にせず、頭で繋ぐ快感を出す）
const hashOrd = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const msTotal = () => MYSTERIES.length;

export function createDeductionBoard({ onChange } = {}) {
  const modal = document.createElement('div');
  modal.id = 'deduce-modal';
  modal.className = 'modal ded-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', '推理ボード');
  modal.hidden = true;
  modal.innerHTML = `
    <div class="modal-in ded-in">
      <div class="modal-head">
        <div>
          <h2>推理ボード <span class="ded-sub">TRACE LINK</span></h2>
          <p class="ded-lead" id="ded-lead"></p>
        </div>
        <div class="ded-head-actions">
          <label class="ded-auto"><input type="checkbox" id="ded-auto-cb"> 自動照合</label>
          <button type="button" class="btn-ghost" id="ded-close">閉じる</button>
        </div>
      </div>
      <div class="tier-meter ded-meter" id="ded-meter"></div>
      <p class="ded-feedback" id="ded-feedback" aria-live="polite"></p>
      <div class="ded-stage" id="ded-stage">
        <svg class="ded-svg" id="ded-svg" aria-hidden="true"></svg>
        <div class="ded-col" id="ded-col-a"></div>
        <div class="ded-col" id="ded-col-b"></div>
      </div>
      <div class="ded-foot" id="ded-foot"></div>
      <div class="ded-solved" id="ded-solved"></div>
    </div>`;
  document.querySelector('#ui').append(modal);

  const $ = s => modal.querySelector(s);
  const leadEl = $('#ded-lead');
  const meterEl = $('#ded-meter');
  const fbEl = $('#ded-feedback');
  const stageEl = $('#ded-stage');
  const svgEl = $('#ded-svg');
  const colA = $('#ded-col-a');
  const colB = $('#ded-col-b');
  const footEl = $('#ded-foot');
  const solvedEl = $('#ded-solved');
  const autoCb = $('#ded-auto-cb');

  let pickA = null;
  let pickB = null;
  let lastSolvedId = null;

  $('#ded-close').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  autoCb.addEventListener('change', () => {
    store.autoDeduce = autoCb.checked;
    save();
    if (store.autoDeduce) {
      const n = resolveAllReady();
      if (n) sfx('deduce');
      render();
      if (onChange) onChange();
    }
  });

  function setFeedback(text, kind = '') {
    fbEl.textContent = text;
    fbEl.className = 'ded-feedback' + (kind ? ` is-${kind}` : '');
  }

  function drawSnapLine(elA, elB, good) {
    if (!elA || !elB || !stageEl.isConnected) return;
    const box = stageEl.getBoundingClientRect();
    const a = elA.getBoundingClientRect();
    const b = elB.getBoundingClientRect();
    const x1 = a.right - box.left;
    const y1 = a.top + a.height / 2 - box.top;
    const x2 = b.left - box.left;
    const y2 = b.top + b.height / 2 - box.top;
    const mx = (x1 + x2) / 2;
    svgEl.setAttribute('width', box.width);
    svgEl.setAttribute('height', box.height);
    svgEl.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svgEl.innerHTML = `<path class="ded-line ${good ? 'is-ok' : 'is-ng'}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
  }

  function tryLink() {
    if (!pickA || !pickB) return;
    const btnA = colA.querySelector(`[data-id="${pickA}"]`);
    const btnB = colB.querySelector(`[data-id="${pickB}"]`);
    if (pickA === pickB) {
      const id = pickA;
      drawSnapLine(btnA, btnB, true);
      sfx('deduce');
      const prevMax = tierForCount(mysteryStats().resolved).cur.maxEndings;
      linkMystery(id);
      const nextMax = tierForCount(mysteryStats().resolved).cur.maxEndings;
      lastSolvedId = id;
      const def = MYSTERIES.find(m => m.id === id);
      const tierMsg = nextMax > prevMax ? `　▶ 新たな歴史分岐が解放（到達可能結末 ${nextMax}/${msTotal()}）` : '';
      setFeedback(`★ 照合完了：「${def.title}」——点と点が繋がった。${tierMsg}`, 'ok');
      pickA = null;
      pickB = null;
      if (onChange) onChange();
      setTimeout(() => {
        svgEl.innerHTML = '';
        render();
      }, 650);
    } else {
      drawSnapLine(btnA, btnB, false);
      sfx('down');
      if (btnA) { btnA.classList.add('shake'); setTimeout(() => btnA.classList.remove('shake'), 380); }
      if (btnB) { btnB.classList.add('shake'); setTimeout(() => btnB.classList.remove('shake'), 380); }
      setFeedback('この2つの記録に直接の因果は見当たらない。場所と時代をもう一度照らし合わせてみよう。', 'ng');
      pickA = null;
      pickB = null;
      colA.querySelectorAll('.ded-card').forEach(b => b.classList.remove('is-sel'));
      colB.querySelectorAll('.ded-card').forEach(b => b.classList.remove('is-sel'));
      setTimeout(() => { svgEl.innerHTML = ''; }, 550);
    }
  }

  function render() {
    const ms = mysteryStats();
    const tr = tierForCount(ms.resolved);
    autoCb.checked = !!store.autoDeduce;

    leadEl.innerHTML = ms.linkable > 0
      ? `左列と右列から関係する2つの記録を選び、赤い糸で繋いでください（<b>照合可能：${ms.linkable}件</b>）。`
      : ms.resolved >= ms.total
        ? `全${ms.total}件の痕跡がすべて照合済みです。歴史のすべての扉が開かれています。`
        : `照合済み <b>${ms.resolved} / ${ms.total}</b>　｜　到達可能結末 <b>${tr.cur.maxEndings} / 16</b>（探索で対になる断片を見つけるとここに並びます）`;

    meterEl.innerHTML = ENDING_TIERS.map(t => {
      const open = ms.resolved >= t.min;
      const cur = tr.cur.tier === t.tier;
      return `<span class="tier-step${open ? ' is-open' : ''}${cur ? ' is-cur' : ''}"><b>${t.min === 0 ? '0+' : t.min === ms.total ? `全${ms.total}` : `${t.min}+`}</b><i>${t.maxEndings}結末</i></span>`;
    }).join('');

    const openA = MYSTERIES.filter(m => { const s = mysteryState(m.id); return s.seeded && !s.resolved; });
    const openB = MYSTERIES.filter(m => { const s = mysteryState(m.id); return s.pairReady && !s.resolved; })
      .sort((x, y) => hashOrd(x.id) - hashOrd(y.id));
    const solved = MYSTERIES.filter(m => mysteryState(m.id).resolved);

    colA.innerHTML = `<h3 class="ded-col-h">記録の断片 A（発端）</h3>`;
    if (!openA.length) {
      const scanHint = (matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820) ? '視覚スキャン' : '視覚スキャン（Tab）';
      colA.innerHTML += `<p class="ded-empty">${solved.length >= MYSTERIES.length ? 'すべて照合済み' : `未照合の発端断片はまだありません。マップの${scanHint}で部屋を調べてみよう。`}</p>`;
    } else {
      for (const m of openA) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ded-card' + (pickA === m.id ? ' is-sel' : '');
        b.dataset.id = m.id;
        b.innerHTML = `<span class="ded-ch">${esc(m.seedCh)}</span><b>${esc(m.fragA)}</b>`;
        b.addEventListener('click', () => {
          sfx('open');
          pickA = pickA === m.id ? null : m.id;
          colA.querySelectorAll('.ded-card').forEach(x => x.classList.toggle('is-sel', x.dataset.id === pickA));
          if (pickA && pickB) tryLink();
        });
        colA.append(b);
      }
    }

    colB.innerHTML = `<h3 class="ded-col-h">記録の断片 B（呼応）</h3>`;
    if (!openB.length) {
      colB.innerHTML += `<p class="ded-empty">${solved.length >= MYSTERIES.length ? 'すべて照合済み' : '対になる後半の記録はまだ見つかっていません。後の章で同じ手触りのモノを調べると現れます。'}</p>`;
    } else {
      for (const m of openB) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ded-card is-b' + (pickB === m.id ? ' is-sel' : '');
        b.dataset.id = m.id;
        b.innerHTML = `<span class="ded-ch">${esc(m.payoffCh)}</span><b>${esc(m.fragB)}</b>`;
        b.addEventListener('click', () => {
          sfx('open');
          pickB = pickB === m.id ? null : m.id;
          colB.querySelectorAll('.ded-card').forEach(x => x.classList.toggle('is-sel', x.dataset.id === pickB));
          if (pickA && pickB) tryLink();
        });
        colB.append(b);
      }
    }

    footEl.innerHTML = '';
    if (ms.linkable > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ghost ded-all-btn';
      btn.textContent = `照合可能な ${ms.linkable}件 を一括で繋ぐ`;
      btn.addEventListener('click', () => {
        sfx('deduce');
        resolveAllReady();
        setFeedback('照合可能な痕跡をすべて結びつけました。', 'ok');
        render();
        if (onChange) onChange();
      });
      footEl.append(btn);
    }

    if (solved.length) {
      solvedEl.innerHTML = `<h3 class="ded-solved-h">★ 照合済みの真実（${solved.length} / ${MYSTERIES.length}）</h3><div class="ded-solved-grid">${solved.map(m => `
        <article class="ded-solved-card${m.id === lastSolvedId ? ' is-fresh' : ''}">
          <span class="ded-ch">${esc(m.seedCh)} → ${esc(m.payoffCh)}</span>
          <b>${esc(m.title)}</b>
          <p>${esc(m.summary)}</p>
        </article>`).join('')}</div>`;
    } else {
      solvedEl.innerHTML = '';
    }
  }

  function open() {
    pickA = null;
    pickB = null;
    svgEl.innerHTML = '';
    setFeedback('');
    render();
    modal.hidden = false;
    sfx('open');
  }

  function close() {
    modal.hidden = true;
    pickA = null;
    pickB = null;
    svgEl.innerHTML = '';
  }

  return {
    open,
    close,
    isOpen: () => !modal.hidden,
    refresh: () => { if (!modal.hidden) render(); },
  };
}

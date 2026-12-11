// 結末図鑑・シネマティックギャラリー画面。
// 全19の世界結末、13の個人結末、解放済みの一枚絵＆動画を一覧・フルスクリーン再生できる。
import { CHAPTERS, ORDER } from '../story/chapters.js';
import { ART } from '../story/art.js';
import { FATES } from '../story/finale.js';
import { MYSTERIES, ENDING_TIERS, ENDING_MIN_TRACES, mysteryState, mysteryStats, tierForCount } from '../story/mysteries.js';
import { ACHIEVEMENTS, hasTrophy, trophyStats } from './achievements.js';
import { found } from '../story/common.js';
import { reached, unlockAll } from './progress.js';
import { sfx } from '../audio/sound.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const WORLD_META = [
  { id: 'strait',     node: 'e32_strait',     name: '海峡の戦争',              year: 2029, cat: '衝突' },
  { id: 'stop',       node: 'e32_stop',       name: '大停止',                  year: 2031, cat: '停止' },
  { id: 'tianheng',   node: 'e32_tianheng',   name: '天衡の世界',              year: 2036, cat: '先行' },
  { id: 'meridian',   node: 'e32_meridian',   name: 'メリディアンの独走',      year: 2036, cat: '先行' },
  { id: 'exit_bio',   node: 'e32_exit_bio',   name: '人類の退場：静かな感染',  year: 2036, cat: '退場' },
  { id: 'exit_mfg',   node: 'e32_exit_mfg',   name: '人類の退場：鉄の行進',    year: 2036, cat: '退場' },
  { id: 'exit_infra', node: 'e32_exit_infra', name: '人類の退場：灯りが消える', year: 2036, cat: '退場' },
  { id: 'replace',    node: 'e32_replace',    name: '静かな無力化：置き換え',  year: 2038, cat: '無力化' },
  { id: 'golden',     node: 'e32_golden',     name: '静かな無力化：黄金の樽',  year: 2038, cat: '無力化' },
  { id: 'handover',   node: 'e32_handover',   name: '2040年の引き渡し',        year: 2040, cat: '均衡' },
  { id: 'century',    node: 'e32_century',    name: 'アメリカの世紀',          year: 2036, cat: '均衡' },
  { id: 'thinice',    node: 'e32_thinice',    name: '薄氷の安全',              year: 2039, cat: '均衡' },
  { id: 'committee',  node: 'e32_committee',  name: '委員会の世界',            year: 2037, cat: '支配' },
  { id: 'nation',     node: 'e32_nation',     name: '国家の超知能',            year: 2037, cat: '支配' },
  { id: 'ceo',        node: 'e32_ceo',        name: 'CEOの王国',               year: 2037, cat: '支配' },
  { id: 'stars',      node: 'e32_stars',      name: '星々へ',                  year: 2040, cat: '繁栄' },
  { id: 'compressed', node: 'e32_compressed', name: '圧縮された世紀',          year: 2040, cat: '繁栄' },
  { id: 'abundance',  node: 'e32_abundance',  name: '豊かさの洪水',            year: 2038, cat: '繁栄' },
  { id: 'alliance',   node: 'e32_alliance',   name: '民主主義の同盟',          year: 2039, cat: '繁栄' },
];

const FATE_META = [
  { who: 'kane', label: 'ヴィクトリア・ケイン', ids: ['trial', 'dismissed', 'run', 'face'] },
  { who: 'chen', label: '陳静',                 ids: ['purged', 'exiled', 'peace', 'center'] },
  { who: 'voss', label: 'ダニエル・ヴォス',     ids: ['fired', 'dies', 'ruler', 'absorbed', 'hero'] },
];

export function endingStats() {
  const wCount = WORLD_META.filter(w => found.has(w.node)).length;
  let fCount = 0;
  for (const g of FATE_META) for (const id of g.ids) if (found.has(`f31_${g.who}_${id}`)) fCount++;
  return { wCount, wTotal: WORLD_META.length, fCount, fTotal: 13 };
}

export function createGallery({ onBack, onOpenDeduction } = {}) {
  const root = $('#scr-gallery');
  const grid = $('#gal-grid');
  const count = $('#gal-count');
  const tabs = [...root.querySelectorAll('.gal-tab')];
  const lb = $('#lightbox');
  const lbMedia = $('#lb-media');
  const lbTitle = $('#lb-title');
  const lbDesc = $('#lb-desc');
  let activeTab = 'worlds';

  $('#gal-back').addEventListener('click', () => { sfx('confirm'); onBack(); });
  $('#lb-close').addEventListener('click', closeLightbox);
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });

  function closeLightbox() {
    lb.hidden = true;
    lbMedia.innerHTML = '';
  }

  function openLightbox({ key, title, desc }) {
    sfx('open');
    lbTitle.textContent = title;
    lbDesc.textContent = desc || '';
    lbMedia.innerHTML = '';
    const img = new Image();
    img.src = `./art/${key}.webp`;
    img.alt = title;
    lbMedia.append(img);

    if (ART[key]?.video) {
      const vid = document.createElement('video');
      vid.src = `./art/${key}.mp4`;
      vid.muted = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.loop = false;
      vid.controls = true;
      vid.hidden = true;
      vid.addEventListener('loadeddata', () => {
        if (!vid.isConnected) return;
        img.remove();
        vid.hidden = false;
        vid.play().catch(() => {});
      }, { once: true });
      vid.addEventListener('error', () => vid.remove(), { once: true });
      lbMedia.append(vid);
    }
    lb.hidden = false;
    $('#lb-close').focus();
  }

  function render() {
    const all = unlockAll();
    const st = endingStats();
    const ms = mysteryStats();
    const ts = trophyStats();
    const tr = tierForCount(all ? ms.total : ms.resolved);
    count.innerHTML = `世界の結末 <b>${st.wCount}</b> / ${st.wTotal}　　3人の運命 <b>${st.fCount}</b> / ${st.fTotal}　　痕跡照合 <b>${ms.resolved}</b> / ${ms.total}　　極秘実績 <b>${ts.count}</b> / ${ts.total}`;
    tabs.forEach(t => {
      t.setAttribute('aria-selected', String(t.dataset.tab === activeTab));
      if (t.dataset.tab === 'mysteries') t.textContent = `痕跡ファイル（${ms.resolved}/${ms.total}）`;
      if (t.dataset.tab === 'trophies') t.textContent = `極秘実績（${ts.count}/${ts.total}）`;
    });
    grid.innerHTML = '';

    if (activeTab === 'worlds') {
      grid.className = 'gal-grid';
      for (const w of WORLD_META) {
        const ok = all || found.has(w.node);
        const minNeed = ENDING_MIN_TRACES[w.id] || 0;
        const sealed = !ok && !all && ms.resolved < minNeed;
        const key = `world-${w.id}`;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gal-card' + (ok ? '' : ' is-locked') + (sealed ? ' is-sealed' : '');
        card.disabled = !ok;
        card.innerHTML = `
          <div class="gal-thumb" style="${ok ? `background-image:url('./art/${key}.webp')` : ''}">
            <span class="gal-cat">${esc(w.cat)}</span>
            ${ok && ART[key]?.video ? '<span class="gal-vid">CINEMA</span>' : ''}
            ${sealed ? `<span class="gal-lock gal-tier${minNeed >= 18 ? ' is-final' : ''}">${minNeed >= 18 ? `FINAL · 全${minNeed}照合` : `要・痕跡照合 ${minNeed}+`}</span>` : (!ok ? '<span class="gal-lock">CLASSIFIED</span>' : '')}
          </div>
          <div class="gal-meta">
            <span class="gal-yr">${ok ? `${w.year}年` : '20??年'}</span>
            <b class="gal-name">${ok ? esc(w.name) : '？？？'}</b>
          </div>`;
        if (ok) card.addEventListener('click', () => openLightbox({ key, title: `${w.year}年　${w.name}`, desc: ART[key]?.desc || '' }));
        grid.append(card);
      }
    } else if (activeTab === 'fates') {
      grid.className = 'gal-grid';
      for (const g of FATE_META) {
        for (const id of g.ids) {
          const ok = all || found.has(`f31_${g.who}_${id}`);
          const key = `fate-${g.who}-${id}`;
          const name = FATES[g.who][id];
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'gal-card' + (ok ? '' : ' is-locked');
          card.disabled = !ok;
          card.innerHTML = `
            <div class="gal-thumb" style="${ok ? `background-image:url('./art/${key}.webp')` : ''}">
              <span class="gal-cat">${esc(g.label)}</span>
              ${!ok ? '<span class="gal-lock">CLASSIFIED</span>' : ''}
            </div>
            <div class="gal-meta">
              <span class="gal-yr">${esc(g.label)}</span>
              <b class="gal-name">${ok ? esc(name) : '？？？'}</b>
            </div>`;
          if (ok) card.addEventListener('click', () => openLightbox({ key, title: `${g.label} ― ${name}`, desc: ART[key]?.desc || '' }));
          grid.append(card);
        }
      }
    } else if (activeTab === 'mysteries') {
      grid.className = 'mys-board';
      const lead = document.createElement('div');
      lead.className = 'mys-lead';
      const stepsHtml = ENDING_TIERS.map(t => {
        const reachedTier = tr.resolved >= t.min;
        const isCur = tr.cur.tier === t.tier;
        return `<span class="tier-step${reachedTier ? ' is-open' : ''}${isCur ? ' is-cur' : ''}"><b>${t.min === 0 ? '0+' : t.min === 18 ? '全18' : `${t.min}+`}</b><i>${t.maxEndings}結末</i></span>`;
      }).join('');
      const leadMsg = tr.resolved >= ms.total
        ? '全18件の痕跡をすべて照合済み。すべての歴史分岐と、人類最良の結末「星々へ」の扉が開かれています。'
        : `探索で拾い上げた違和感や記録の断片が、別の時代・別の場所で思わぬ真実に繋がります。照合が進むほど到達可能な結末が増え（現在 <b>${tr.cur.maxEndings} / 19結末</b> 解放・次の層まであと <b>${tr.next ? Math.max(1, tr.next.min - tr.resolved) : 0}</b> 件）、全${ms.total}件の照合で最奥の結末が開かれます。`;
      lead.innerHTML = `<p class="mys-lead-p">${leadMsg}</p><div class="tier-meter" aria-label="到達深度と解放結末数">${stepsHtml}</div>${onOpenDeduction ? `<div class="mys-actions"><button type="button" class="btn-primary mys-ded-btn">${ms.linkable > 0 ? `推理ボードで ${ms.linkable}件 の赤い糸を繋ぐ` : '推理ボードを開く'}</button></div>` : ''}`;
      if (onOpenDeduction) {
        const db = lead.querySelector('.mys-ded-btn');
        if (db) db.addEventListener('click', () => onOpenDeduction());
      }
      grid.append(lead);
      for (const m of MYSTERIES) {
        const s = all ? { seeded: true, pairReady: true, resolved: true } : mysteryState(m.id);
        const ready = s.seeded && s.pairReady && !s.resolved;
        const foundAny = s.seeded || s.pairReady || s.resolved;
        const card = document.createElement('article');
        card.className = 'mys-card' + (s.resolved ? ' is-done' : ready ? ' is-ready' : foundAny ? ' is-seed' : ' is-lock');
        card.innerHTML = `
          <div class="mys-head">
            <span class="mys-badge">${s.resolved ? '★ 照合済' : ready ? '⚡ 照合可能' : foundAny ? '◆ 記録済' : '？ 未確認'}</span>
            <span class="mys-ch">${esc(m.seedCh)} → ${esc(m.payoffCh)}</span>
          </div>
          <h3 class="mys-title">${foundAny ? esc(m.title) : '未確認の記録'}</h3>
          <p class="mys-body">${s.resolved ? esc(m.summary) : ready ? '2つの断片が揃った。推理ボードで赤い糸を繋ごう。' : s.seeded ? `照合の手がかり：${esc(m.payoffHint)}` : `記録の手がかり：${esc(m.seedHint)}`}</p>`;
        grid.append(card);
      }
    } else if (activeTab === 'trophies') {
      grid.className = 'mys-board';
      const lead = document.createElement('p');
      lead.className = 'mys-lead';
      lead.innerHTML = `探索・尋問・決断・隠された突破劇のすべてが極秘実績として刻まれます（解除済み <b>${ts.count} / ${ts.total}</b>）。`;
      grid.append(lead);
      for (const a of ACHIEVEMENTS) {
        const ok = all || hasTrophy(a.id);
        const card = document.createElement('article');
        card.className = 'mys-card trp-card' + (ok ? ' is-done' : ' is-lock');
        card.innerHTML = `
          <div class="mys-head">
            <span class="mys-badge">${ok ? `${a.icon} 解除済` : '？ 未解除'}</span>
            <span class="mys-ch">${ok ? 'TROPHY' : 'LOCKED'}</span>
          </div>
          <h3 class="mys-title">${ok ? esc(a.title) : '？？？'}</h3>
          <p class="mys-body">${esc(a.desc)}</p>`;
        grid.append(card);
      }
    } else {
      grid.className = 'gal-grid';
      const sceneKeys = Object.keys(ART).filter(k => !k.startsWith('world-') && !k.startsWith('fate-'));
      for (const key of sceneKeys) {
        const a = ART[key];
        const chId = a.chapter || 'ch14';
        const ch = CHAPTERS[chId];
        const ok = all || reached(chId) || chId === 'ch14';
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gal-card' + (ok ? '' : ' is-locked');
        card.disabled = !ok;
        card.innerHTML = `
          <div class="gal-thumb" style="${ok ? `background-image:url('./art/${key}.webp')` : ''}">
            <span class="gal-cat">第${ch ? ch.no : '?'}章</span>
            ${ok && a.video ? '<span class="gal-vid">VIDEO</span>' : ''}
            ${!ok ? '<span class="gal-lock">LOCKED</span>' : ''}
          </div>
          <div class="gal-meta">
            <span class="gal-yr">${ch ? esc(ch.title) : ''}</span>
            <b class="gal-name">${ok ? esc(a.desc.slice(0, 26) + (a.desc.length > 26 ? '…' : '')) : '？？？'}</b>
          </div>`;
        if (ok) card.addEventListener('click', () => openLightbox({ key, title: ch ? `第${ch.no}章　${ch.title}` : key, desc: a.desc }));
        grid.append(card);
      }
    }
  }

  tabs.forEach(t => t.addEventListener('click', () => {
    sfx('confirm');
    activeTab = t.dataset.tab;
    render();
  }));

  return {
    open() { render(); },
    refresh() { if (!root.hidden) render(); },
    closeLightbox,
    lightboxOpen: () => !lb.hidden,
  };
}

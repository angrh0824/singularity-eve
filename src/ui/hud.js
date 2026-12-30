// 画面上部の帯：今いる場所、時計、章の時間の流れ。それと関係の変化の通知。
// 時間の帯の目盛り（何時に何があるか）は章ごとに src/story/chapters.js の time にある。
import { getState } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { fmt } from '../story/common.js';
import { mysteryStats } from '../story/mysteries.js';
import { sfx } from '../audio/sound.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);

// 上の帯の高さ（隠れているときは0）を --hud-h に入れる。場面の文章・通知・階の表示・地図の大きさが、これを見て帯の下に収まる
function trackHeight(root) {
  let last = null;
  const set = () => {
    const v = root.hidden ? 0 : Math.round(root.offsetHeight);
    if (v === last) return;
    last = v;
    document.documentElement.style.setProperty('--hud-h', `${v}px`);
    window.dispatchEvent(new Event('hud-resize'));   // 地図が、帯の下に収まる大きさに合わせ直す
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(set).observe(root);
  window.addEventListener('resize', set);
  set();
  return set;
}

export function createHud() {
  const el = {
    root: $('#hud'), place: $('#hud-place'), time: $('#hud-time'), left: $('#hud-left'),
    fill: $('#nf'), plan: $('#np'), band: $('#nt'), marks: $('#night-marks'), toasts: $('#toasts'), goalM: $('#hud-goal-m'),
    menuBtn: $('#btn-hud-menu'), menuDot: $('#hud-menu-dot'),
  };
  const measure = trackHeight(el.root);
  let goalEl = null;
  let drawerOpen = false;

  function setDrawer(on) {
    drawerOpen = !!on && !el.root.hidden;
    document.body.classList.toggle('is-hud-open', drawerOpen);
    if (el.menuBtn) el.menuBtn.setAttribute('aria-expanded', String(drawerOpen));
  }
  if (el.menuBtn) {
    el.menuBtn.addEventListener('click', e => {
      e.stopPropagation();
      setDrawer(!drawerOpen);
    });
  }
  // ツールバー内のボタンを押したらドロワーを自動で畳んで邪魔しない
  document.querySelectorAll('#hud .hud-btn').forEach(b => {
    if (b.id !== 'btn-sound') b.addEventListener('click', () => setDrawer(false));
  });
  document.getElementById('game')?.addEventListener('pointerdown', () => {
    if (drawerOpen) setDrawer(false);
  });
  window.addEventListener('keydown', e => {
    if (el.root.hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      setDrawer(!drawerOpen);
    } else if (e.key === 'Escape' && drawerOpen) {
      setDrawer(false);
    }
  });

  // 章の「目的」（章の設定の goal。状態で変わる章は関数）。パソコンでは章の題の下に、スマホでは時間の帯の下に出す
  function setGoal(S) {
    const g = chapter().goal;
    const text = (typeof g === 'function' ? g(S) : g) || '';
    for (const e of [goalEl, el.goalM]) {
      if (!e) continue;
      e.hidden = !text;
      if (e.dataset.text === text) continue;
      e.dataset.text = text;
      e.innerHTML = '';
      const tag = document.createElement('span');
      tag.className = 'gtag';
      tag.textContent = '目的';
      e.append(tag, document.createTextNode(text));
      e.title = text;
    }
  }
  let clockAnim = 0;

  const pct = m => {
    const t = chapter().time;
    return Math.max(0, Math.min(100, (m - t.from) / (t.to - t.from) * 100));
  };

  // 章が変わったら、帯の目盛りを描き直す
  function configure(ch) {
    const title = $('#hud-title');
    title.innerHTML = '';
    const no = document.createElement('span');
    no.className = 'no';
    no.textContent = `第${ch.no}章`;
    const tt = document.createElement('span');
    tt.className = 'tt';
    tt.textContent = ch.title;
    goalEl = document.createElement('span');
    goalEl.className = 'goal';
    title.append(no, tt, goalEl);
    el.goalM.dataset.text = '';
    el.marks.innerHTML = '';
    const last = ch.time.marks.length - 1;
    ch.time.marks.forEach((m, i) => {
      const at = (m.t - ch.time.from) / (ch.time.to - ch.time.from) * 100;
      const mark = document.createElement('span');
      mark.className = 'night-mark';
      mark.style.left = i === last && at >= 100 ? 'calc(100% - 1px)' : at + '%';
      const lab = document.createElement('span');
      lab.className = 'night-lab' + (i === 0 ? ' l0' : i === last && at >= 100 ? ' l1' : '');
      lab.style.left = at + '%';
      lab.textContent = m.label;
      el.marks.append(mark, lab);
    });
  }

  function night() {
    const S = getState();
    if (!S) return;
    el.fill.style.width = pct(S.clock) + '%';
    el.plan.hidden = !S.pend;
    if (S.pend) {
      el.plan.style.left = pct(S.clock) + '%';
      el.plan.style.width = (pct(S.clock + S.pend) - pct(S.clock)) + '%';
    }
    // 待っているもの（第14章のテストの結果など）の帯
    const band = chapter().time.band(S);
    el.band.hidden = !band;
    if (band) {
      el.band.style.left = pct(band[0]) + '%';
      el.band.style.width = (pct(band[1]) - pct(band[0])) + '%';
    }
  }

  function update(prev, place) {
    const S = getState();
    if (!S) return;
    if (place) el.place.textContent = place;
    const to = S.clock;
    const token = ++clockAnim;
    if (prev != null && prev < to && !REDUCE) {
      const t0 = performance.now();
      const len = Math.min(1100, 300 + (to - prev) * 4);
      const f = now => {
        if (token !== clockAnim) return;
        const r = Math.min(1, (now - t0) / len);
        el.time.textContent = fmt(Math.round(prev + (to - prev) * (1 - Math.pow(1 - r, 3))));
        if (r < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      // 画面が隠れていると requestAnimationFrame が動かないので、最後の値は先に入れておく
      setTimeout(() => { if (token === clockAnim) el.time.textContent = fmt(to); }, len + 50);
    } else {
      el.time.textContent = fmt(to);
    }
    el.left.textContent = chapter().time.left(S);
    setGoal(S);
    measure();   // 目的の行が出たり消えたりして、帯の高さが変わったか
    night();
  }

  // 関係の上がり下がり（true/false）、手帳（'note'）、痕跡記録（'clue'）、痕跡照合（'payoff'）、極秘実績（'trophy'）
  function toast(label, up) {
    const note = up === 'note';
    const clue = up === 'clue';
    const payoff = up === 'payoff';
    const trophy = up === 'trophy';
    sfx(trophy ? 'trophy' : payoff ? 'confirm' : clue ? 'lit' : note ? 'open' : up ? 'up' : 'down');
    const t = document.createElement('div');
    t.className = trophy ? 'toast trophy' : payoff ? 'toast payoff' : clue ? 'toast clue' : note ? 'toast note' : 'toast';
    const ar = document.createElement('span');
    ar.className = 'ar ' + (trophy ? 'trophy' : payoff ? 'payoff' : clue ? 'clue' : note ? 'note' : up ? 'up' : 'down');
    ar.textContent = trophy ? '🏆 実績' : payoff ? '★ 照合' : clue ? '◆ 記録' : note ? '手帳' : up ? '▲' : '▼';
    const tx = document.createElement('span');
    tx.textContent = label;
    t.append(ar, tx);
    el.toasts.append(t);
    setTimeout(() => t.remove(), (trophy || payoff) ? 6500 : (clue || note) ? 5500 : 3500);
  }

  // 推理ボードの照合可能バッジと、暗号端末の未読バッジを更新
  const dedBadge = $('#deduce-badge');
  const phBadge = $('#phone-badge');
  function syncBadges(phoneUnread = null) {
    if (dedBadge) {
      const n = mysteryStats().linkable;
      dedBadge.textContent = n > 0 ? String(n) : '';
      dedBadge.hidden = n <= 0;
      dedBadge.parentElement && dedBadge.parentElement.classList.toggle('is-pulse', n > 0);
    }
    if (phBadge && phoneUnread !== null) {
      phBadge.hidden = !phoneUnread;
      phBadge.parentElement && phBadge.parentElement.classList.toggle('is-unread', !!phoneUnread);
    }
    if (el.menuDot) {
      const hasAny = (dedBadge && !dedBadge.hidden) || (phBadge && !phBadge.hidden);
      el.menuDot.hidden = !hasAny;
    }
  }
  window.addEventListener('traces-change', () => syncBadges());
  syncBadges();

  // ヴェスパーの目（見られずに動く章）。v は 0〜1、on は今見られているか、spent はもう数えないか
  const eyeEl = $('#hud-eye');
  const eyeBar = $('#hud-eye-bar');
  function eye(v, on, spent) {
    eyeBar.style.transform = `scaleX(${v})`;
    eyeEl.classList.toggle('is-on', !!on && !spent);
    eyeEl.classList.toggle('is-spent', !!spent);
  }

  return {
    eye,
    syncBadges,
    eyeShow: (on, label) => { eyeEl.hidden = !on; eyeEl.querySelector('.eye-lab').textContent = label || 'ヴェスパーの目'; eye(0, false, false); },
    show: () => { el.root.hidden = false; if (el.menuBtn) el.menuBtn.hidden = false; setDrawer(false); measure(); },
    hide: () => { el.root.hidden = true; if (el.menuBtn) el.menuBtn.hidden = true; setDrawer(false); measure(); },
    closeDrawer: () => setDrawer(false),
    setPlace: t => { el.place.textContent = t; },
    configure,
    update,
    night,
    toast,
  };
}

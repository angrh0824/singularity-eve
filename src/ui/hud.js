// 画面上部の帯：今いる場所、時計、今夜の時間の流れ。それと関係の変化の通知。
import { getState } from '../story/ch14.js';
import { NIGHT0, DEADLINE, VOTE, fmt, dur } from '../story/common.js';
import { sfx } from '../audio/sound.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);

export function createHud() {
  const el = {
    root: $('#hud'), place: $('#hud-place'), time: $('#hud-time'), left: $('#hud-left'),
    fill: $('#nf'), plan: $('#np'), test: $('#nt'), toasts: $('#toasts'),
  };
  let clockAnim = 0;

  const pct = m => Math.max(0, Math.min(100, (m - NIGHT0) / (VOTE - NIGHT0) * 100));

  function night() {
    const S = getState();
    if (!S) return;
    el.fill.style.width = pct(S.clock) + '%';
    el.plan.hidden = !S.pend;
    if (S.pend) {
      el.plan.style.left = pct(S.clock) + '%';
      el.plan.style.width = (pct(S.clock + S.pend) - pct(S.clock)) + '%';
    }
    el.test.hidden = S.testStart === null;
    if (S.testStart !== null) {
      el.test.style.left = pct(S.testStart) + '%';
      el.test.style.width = (pct(S.testStart + 120) - pct(S.testStart)) + '%';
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
    el.left.textContent = to < DEADLINE ? `開会まで ${dur(DEADLINE - to)}` : to < VOTE ? `投票まで ${dur(VOTE - to)}` : '投票';
    night();
  }

  function toast(label, up) {
    sfx(up ? 'up' : 'down');
    const t = document.createElement('div');
    t.className = 'toast';
    const ar = document.createElement('span');
    ar.className = 'ar ' + (up ? 'up' : 'down');
    ar.textContent = up ? '▲' : '▼';
    const tx = document.createElement('span');
    tx.textContent = label;
    t.append(ar, tx);
    el.toasts.append(t);
    setTimeout(() => t.remove(), 3500);
  }

  return {
    show: () => { el.root.hidden = false; },
    hide: () => { el.root.hidden = true; },
    setPlace: t => { el.place.textContent = t; },
    update,
    night,
    toast,
  };
}

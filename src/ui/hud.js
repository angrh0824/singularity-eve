// 画面上部の帯：今いる場所、時計、章の時間の流れ。それと関係の変化の通知。
// 時間の帯の目盛り（何時に何があるか）は章ごとに src/story/chapters.js の time にある。
import { getState } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { fmt } from '../story/common.js';
import { sfx } from '../audio/sound.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);

export function createHud() {
  const el = {
    root: $('#hud'), place: $('#hud-place'), time: $('#hud-time'), left: $('#hud-left'),
    fill: $('#nf'), plan: $('#np'), band: $('#nt'), marks: $('#night-marks'), toasts: $('#toasts'), goalM: $('#hud-goal-m'),
  };
  let goalEl = null;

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
    night();
  }

  // 関係の上がり下がり（up が true / false）と、手帳に書き留めたこと（up が 'note'）
  function toast(label, up) {
    const note = up === 'note';
    sfx(note ? 'open' : up ? 'up' : 'down');
    const t = document.createElement('div');
    t.className = note ? 'toast note' : 'toast';
    const ar = document.createElement('span');
    ar.className = 'ar ' + (note ? 'note' : up ? 'up' : 'down');
    ar.textContent = note ? '手帳' : up ? '▲' : '▼';
    const tx = document.createElement('span');
    tx.textContent = label;
    t.append(ar, tx);
    el.toasts.append(t);
    setTimeout(() => t.remove(), note ? 5500 : 3500);
  }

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
    eyeShow: (on, label) => { eyeEl.hidden = !on; eyeEl.querySelector('.eye-lab').textContent = label || 'ヴェスパーの目'; eye(0, false, false); },
    show: () => { el.root.hidden = false; },
    hide: () => { el.root.hidden = true; },
    setPlace: t => { el.place.textContent = t; },
    configure,
    update,
    night,
    toast,
  };
}

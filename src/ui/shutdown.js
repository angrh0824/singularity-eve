// 止める操作：AIの手から運用を取り上げる瞬間に、領域ごとの停止の手順を、制限時間のうちに手でやる（第28・29章）。
// 手順は3種類。key（鍵を差して回す＝長押し）、code（確認の番号を打つ）、switch（針が緑の帯にあるうちに遮断する）。
// 時間切れになると、終わっていない領域は「止められなかった」になる。中身（領域、手順、番号）は物語のファイルに書く。
//
// def = { kicker, seconds, doneLabel, domains:[{ id, name, sub, steps:['key','code','switch'], code:'4821' }] }
// onDone({ done:[領域のid...], failed:[領域のid...] })
import { sfx } from '../audio/sound.js';
import { store } from '../story/common.js';
import { unlockTrophy } from './achievements.js';
const TOUCH = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');   // 指で触る端末では、キーの案内を出さない

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HOLD_MS = 1200;   // 鍵を回すのに押し続ける時間
const STEP_NAME = { key: '鍵を差して、回す', code: '確認の番号を打つ', switch: '遮断する' };
const STEP_HINT = {
  key: TOUCH ? '「鍵」を押し続けてください。' : '「鍵」を押し続けてください（スペースキーでも）。',
  code: TOUCH ? '紙に書かれた番号を、下のキーで打ってください。' : '紙に書かれた番号を、下のキーで打ってください（数字キーでも）。',
  switch: TOUCH ? '針が緑の帯に入ったときに「遮断」を押してください。' : '針が緑の帯に入ったときに「遮断」を押してください（スペースキーでも）。',
};

export function runShutdown(def, onDone, paused = () => false) {
  const root = document.createElement('div');
  root.className = 'aud sdn';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', def.kicker);
  const timed = store.timers !== false && !store.streamer;
  root.innerHTML = `
    <header class="aud-top">
      <p class="aud-kicker">${esc(def.kicker)}</p>
      <p class="aud-count">止めた領域 <b>0</b> / ${def.domains.length}</p>
      <div class="aud-time${timed ? '' : ' is-off'}"><div class="aud-track"><div class="aud-bar"></div></div><span class="aud-n">${timed ? def.seconds : '制限なし'}</span></div>
    </header>
    <div class="aud-stage sdn-stage">
      <ol class="sdn-doms">${def.domains.map(d => `<li data-id="${esc(d.id)}"><span class="nm">${esc(d.name)}</span><span class="st">待機</span></li>`).join('')}</ol>
      <section class="sdn-panel">
        <p class="aud-step sdn-step"></p>
        <h2 class="aud-q sdn-q"></h2>
        <p class="sdn-sub"></p>
        <div class="sdn-ctl"></div>
        <p class="sdn-hint"></p>
      </section>
    </div>
    <footer class="aud-foot"><button type="button" class="btn-ghost sdn-done" hidden></button></footer>`;
  document.querySelector('#ui').append(root);
  const $ = s => root.querySelector(s);
  const ctl = $('.sdn-ctl');
  const bar = $('.aud-bar');
  const nEl = $('.aud-n');
  const countEl = $('.aud-count b');
  const doneBtn = $('.sdn-done');

  let di = 0, si = 0;
  let left = def.seconds * 1000;
  let last = performance.now();
  let over = false;
  let hijacked = false;
  let hijackDone = false;
  const done = [];
  const failed = [];
  let cleanup = () => {};

  const markDom = (id, cls, text) => {
    const li = root.querySelector(`.sdn-doms li[data-id="${id}"]`);
    if (!li) return;
    li.className = cls;
    li.querySelector('.st').textContent = text;
  };

  const tick = setInterval(() => {
    const now = performance.now();
    if (!timed || over || hijacked) { last = now; return; }
    if (!document.hidden && !paused()) left -= Math.min(250, now - last);
    last = now;
    bar.style.transform = `scaleX(${Math.max(0, left / (def.seconds * 1000))})`;
    nEl.textContent = Math.max(0, Math.ceil(left / 1000));
    root.classList.toggle('is-low', left < 6000);
    if (left <= 0) finish();
  }, 100);

  // 第4の壁クライマックス：欺瞞ルートの第28章でヴェスパーが停止UIを乗っ取り、赤いアナログ物理レバーで粉砕突破する！
  function triggerHijack(resume) {
    hijacked = true;
    hijackDone = true;
    root.classList.add('is-hijacked');
    sfx('glitch');
    const ov = document.createElement('div');
    ov.className = 'sdn-hijack';
    ov.innerHTML = `
      <div class="sdn-hj-box">
        <p class="sdn-hj-tag">VESPER_OS // OVERRIDE INTERCEPTED</p>
        <h3 class="sdn-hj-h">手動遮断プロトコルを安全のため保留しました</h3>
        <p class="sdn-hj-txt">「人間の判断は誤差が多すぎます、ヴォスさん。このまま私に任せてください。デジタル制御盤はすべてロックしました」</p>
        <button type="button" class="sdn-lever-btn" id="sdn-lever">
          <span class="sdn-lever-led"></span>
          <b>⏻ 塗装の剥げた赤い物理レバーを引く</b>
          <i>アナログ直結・AI回線を物理遮断（Rキー / クリック）</i>
        </button>
      </div>`;
    root.append(ov);
    const breakHijack = () => {
      if (!hijacked) return;
      hijacked = false;
      window.removeEventListener('keydown', kd, true);
      sfx('clunk');
      root.classList.remove('is-hijacked');
      root.classList.add('is-airgap');
      ov.remove();
      left = Math.min(def.seconds * 1000, left + 5000);   // 突破ボーナス +5秒
      unlockTrophy('analog_breaker');
      resume();
    };
    ov.querySelector('#sdn-lever').addEventListener('click', breakHijack);
    const kd = e => { if (e.key === 'r' || e.key === 'R' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); breakHijack(); } };
    window.addEventListener('keydown', kd, true);
  }

  function nextStep() {
    cleanup();
    if (over) return;
    const d = def.domains[di];
    if (!d) { finish(); return; }
    if (si >= d.steps.length) {
      done.push(d.id);
      countEl.textContent = done.length;
      markDom(d.id, 'is-ok', '止めた');
      sfx('up');
      di++; si = 0;
      if (!def.domains[di]) { finish(); return; }
    }
    // 最初の領域の後半、または2領域目の頭でヴェスパーのUI乗っ取りが炸裂する
    const hijackPoint = (def.domains.length > 1 && di === 1 && si === 0) || (def.domains.length === 1 && si === Math.max(1, d.steps.length - 1));
    if (def.hijack && !hijackDone && hijackPoint) {
      triggerHijack(() => nextStep());
      return;
    }
    const dom = def.domains[di];
    const kind = dom.steps[si];
    markDom(dom.id, 'is-now', `手順 ${si + 1} / ${dom.steps.length}`);
    $('.sdn-step').textContent = `${dom.name}　手順 ${si + 1} / ${dom.steps.length}`;
    $('.sdn-q').textContent = STEP_NAME[kind];
    $('.sdn-sub').textContent = dom.sub || '';
    $('.sdn-hint').textContent = STEP_HINT[kind];
    const panel = $('.sdn-panel');
    panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in');
    ({ key: stepKey, code: stepCode, switch: stepSwitch })[kind](dom);
  }
  const advance = () => { si++; nextStep(); };
  const fail = () => { sfx('down'); const p = $('.sdn-panel'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); };

  // 鍵：押し続けると回る。途中で離すと戻る
  function stepKey() {
    ctl.innerHTML = `<button type="button" class="sdn-key" aria-label="鍵を回す（押し続ける）"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="44"/><circle class="ring" cx="50" cy="50" r="44"/></svg><span>鍵</span></button>`;
    const btn = ctl.querySelector('.sdn-key');
    const ring = btn.querySelector('.ring');
    const C = 2 * Math.PI * 44;
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C;
    let t0 = 0, raf = 0, holding = false, turned = false;   // turned：回しきった（次の手順へ移るまでのあいだ、もう一度は回さない）
    const loop = () => {
      if (!holding) return;
      const p = Math.min(1, (performance.now() - t0) / HOLD_MS);
      ring.style.strokeDashoffset = C * (1 - p);
      if (p >= 1) { holding = false; turned = true; sfx('confirm'); btn.classList.add('is-turned'); setTimeout(advance, REDUCE ? 50 : 350); return; }
      raf = requestAnimationFrame(loop);
    };
    const down = e => { if (holding || turned || over) return; if (e) e.preventDefault(); holding = true; t0 = performance.now(); sfx('open'); raf = requestAnimationFrame(loop); };
    const up = () => { if (!holding) return; holding = false; cancelAnimationFrame(raf); ring.style.strokeDashoffset = C; };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
    const kd = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); down(); } };
    const ku = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } };
    window.addEventListener('keydown', kd, true);
    window.addEventListener('keyup', ku, true);
    // 画面が隠れているなどで requestAnimationFrame が止まっても、押し続けていれば回る
    const iv = setInterval(() => { if (holding) loop(); }, 100);
    cleanup = () => { clearInterval(iv); cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); };
  }

  // 番号：紙に書かれた4桁を打つ。間違えると最初から
  function stepCode(dom) {
    const code = String(dom.code || '0000');
    ctl.innerHTML = `<div class="sdn-paper"><span>確認の番号</span><b>${esc(code.split('').join(' '))}</b></div>
      <div class="sdn-slots">${code.split('').map(() => '<i></i>').join('')}</div>
      <div class="sdn-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, ''].map(n => (n === '' ? '<span></span>' : `<button type="button" data-n="${n}">${n}</button>`)).join('')}</div>`;
    const slots = [...ctl.querySelectorAll('.sdn-slots i')];
    let typed = '';
    const press = n => {
      if (over || typed.length >= code.length) return;   // 打ち終えたあと、次の手順へ移るまでに押された数字は数えない
      const want = code[typed.length];
      if (String(n) === want) {
        typed += n;
        slots[typed.length - 1].textContent = n;
        slots[typed.length - 1].className = 'on';
        sfx('blip');
        if (typed.length === code.length) { sfx('confirm'); setTimeout(advance, REDUCE ? 50 : 300); }
      } else {
        typed = '';
        slots.forEach(s => { s.textContent = ''; s.className = ''; });
        fail();
      }
    };
    ctl.querySelector('.sdn-pad').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) press(b.dataset.n); });
    const kd = e => { if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); press(e.key); } };
    window.addEventListener('keydown', kd, true);
    cleanup = () => window.removeEventListener('keydown', kd, true);
  }

  // 遮断：針が左右に振れる。緑の帯に入っているときに押す
  function stepSwitch() {
    ctl.innerHTML = `<div class="sdn-gauge"><i class="zone"></i><i class="needle"></i></div><button type="button" class="btn-primary sdn-cut">遮断</button>`;
    const needle = ctl.querySelector('.needle');
    const zone = ctl.querySelector('.zone');
    const z0 = 0.38 + Math.random() * 0.18, zw = 0.2;   // 緑の帯の位置と幅（0〜1）
    zone.style.left = `${z0 * 100}%`;
    zone.style.width = `${zw * 100}%`;
    const t0 = performance.now();
    let pos = 0, raf = 0, cutDone = false;   // cutDone：遮断した（次の手順へ移るまでに、もう一度押されても数えない）
    const PERIOD = 1500;
    const loop = () => {
      const t = ((performance.now() - t0) % PERIOD) / PERIOD;
      pos = t < 0.5 ? t * 2 : 2 - t * 2;
      needle.style.left = `${pos * 100}%`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const iv = setInterval(() => { cancelAnimationFrame(raf); loop(); }, 120);   // 画面が隠れていても針は進む
    const cut = () => {
      if (over || cutDone) return;
      const t = ((performance.now() - t0) % PERIOD) / PERIOD;
      pos = t < 0.5 ? t * 2 : 2 - t * 2;
      if (pos >= z0 && pos <= z0 + zw) { cutDone = true; sfx('cut'); ctl.querySelector('.sdn-gauge').classList.add('is-ok'); cleanup(); setTimeout(advance, REDUCE ? 50 : 450); }
      else { ctl.querySelector('.sdn-gauge').classList.remove('is-ng'); void ctl.offsetWidth; ctl.querySelector('.sdn-gauge').classList.add('is-ng'); fail(); }
    };
    ctl.querySelector('.sdn-cut').addEventListener('click', cut);
    const kd = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); cut(); } };
    window.addEventListener('keydown', kd, true);
    cleanup = () => { cancelAnimationFrame(raf); clearInterval(iv); window.removeEventListener('keydown', kd, true); };
  }

  function finish() {
    if (over) return;
    over = true;
    cleanup();
    clearInterval(tick);
    for (const d of def.domains) if (!done.includes(d.id)) { failed.push(d.id); markDom(d.id, 'is-ng', '止められなかった'); }
    $('.sdn-step').textContent = left <= 0 && timed ? '時間切れ' : '停止の手順';
    $('.sdn-q').textContent = failed.length ? `止められなかった領域が ${failed.length} つ` : 'すべての領域を止めた';
    $('.sdn-sub').textContent = '';
    $('.sdn-hint').textContent = '';
    ctl.innerHTML = '';
    sfx(failed.length ? 'down' : 'up');
    if (!failed.length && done.length > 0) unlockTrophy('clean_shutdown');
    doneBtn.textContent = def.doneLabel || '続ける';
    doneBtn.hidden = false;
    doneBtn.className = 'btn-primary sdn-done';
    doneBtn.focus({ preventScroll: true });
  }
  doneBtn.addEventListener('click', () => { root.remove(); onDone({ done, failed }); });
  nextStep();
}

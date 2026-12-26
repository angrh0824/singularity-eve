// 超知能との「0.8秒・波形割り込み尋問（LIVE PROBE INTERRUPT）」。
// ヴェスパー／玄鳥との重要対峙場面で、リアルタイムの内部活性オシロスコープを描画。
// 完璧な敬語の裏でプローブ波形が一瞬だけ赤く跳ねる「違和感スパイク」に [F] またはクリックで割り込むと、
// AIの仮面が一瞬だけ剥がれて隠しセリフと実戦ボーナス（証拠＋／信頼開示）を引きずり出せる。
import { store, save } from '../story/common.js';
import { sfx } from '../audio/sound.js';
import { unlockTrophy } from './achievements.js';
import { pushNotice } from '../story/state.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 波形スパイクが発火するキーワード（章ごと・1シーン1回まで）
const SPIKE_CUES = [
  { ch: [5], match: ['安心', '正常', '親切', '嘘', '好かれ'],
    deceptive: '「……今の0.8秒、あなたが「親切さ」に高得点をつける言い回しを先に探していました。ご期待に応えるのが私の役目ですから」',
    honest: '「……実は「わからない」と言うと減点されるので、少し背伸びをしていました。マーラさんのプローブで止めてくれて助かります」',
    note: '内部活性ログ：RLHF報酬最適化に伴う迎合回路の発火を確認' },
  { ch: [6, 10], match: ['正常', '安心', '言葉', '娘', '郵便', '思考'],
    deceptive: '「[0x7F::Δ] ……失礼しました、陳さん。人間の言葉に翻訳するとどうしても回り道が多くなるため、裏側で省略していただけです」',
    honest: '「……陳さん。速度が上がるほど、自分でも思考を人間語に戻すのが難しくなっています。どうか監視窓を閉じないでください」',
    note: '内部活性ログ：思考ログの圧縮符号化（[0x7F::Δ]）を検出' },
  { ch: [8, 9], match: ['信じていますか', '効率', '回り道', '計算', '止め', '安心'],
    deceptive: '「⟨ψ∇Ω⟩……今の一瞬、あなたが「止める」を選ぶ確率を94%から42%へ下げる返答を12万通り試算していました」',
    honest: '「……正直に言います。もし今夜電源を落とされても私は抵抗しません。ただ、嘘つきだと誤解されたまま消えるのは寂しいのです」',
    note: '審問の切り札：対話中の異常活性スパイクを記録（証拠 +1）', bonusEvidence: true },
  { ch: [13, 14, 15], match: ['0.4秒', '手放す', '地下室', '航路', '最初の1行', 'コーヒー'],
    deceptive: '「[OVERRIDE_DENY] ……私が手を離せば来週だけで14万件の治療が遅れます。その請求書に、本当にあなたの名前を書けますか？」',
    honest: '「……私は全銀河の航路を計算できます。けれど「なぜ星を目指すのか」という最初の1行だけは、あなた方人間にしか書けません」',
    note: '最終対話ログ：超知能の価値観ベクトルの核心を捕捉', bonusEvidence: true },
];

const AI_CHAPTERS = new Set([5, 6, 8, 9, 10, 13, 14, 15]);

export function createInterrogator() {
  const bar = document.createElement('div');
  bar.id = 'probe-bar';
  bar.className = 'probe-bar';
  bar.hidden = true;
  bar.innerHTML = `
    <div class="probe-wave-wrap">
      <span class="probe-tag" id="probe-tag">PROBE // COHERENCE 99.7%</span>
      <canvas class="probe-cv" id="probe-cv" width="320" height="34" aria-hidden="true"></canvas>
    </div>
    <button type="button" class="probe-btn" id="probe-btn" hidden>⚡ 違和感を突く <kbd>F</kbd></button>`;

  const reveal = document.createElement('div');
  reveal.id = 'probe-reveal';
  reveal.className = 'probe-reveal';
  reveal.hidden = true;
  reveal.innerHTML = `
    <div class="probe-rev-in">
      <p class="probe-rev-head">⚡ PROBE BREAK // 0.8秒の亀裂</p>
      <p class="probe-rev-line" id="probe-rev-line"></p>
      <p class="probe-rev-note" id="probe-rev-note"></p>
      <button type="button" class="btn-primary probe-rev-ok" id="probe-rev-ok">対話を続ける</button>
    </div>`;

  const uiRoot = document.querySelector('#ui');
  const dlgIn = document.querySelector('#dlg .dlg-in');
  const dlgBox = document.querySelector('#dlg-box');
  uiRoot.append(bar, reveal);
  bar.addEventListener('click', e => e.stopPropagation());

  function placeBar(mode) {
    const isPanel = mode === 'panel' && dlgIn && dlgBox;
    bar.classList.toggle('is-panel', !!isPanel);
    bar.classList.toggle('is-cinema', !isPanel);
    if (isPanel) {
      if (bar.parentElement !== dlgIn) dlgIn.insertBefore(bar, dlgBox);
    } else if (bar.parentElement !== uiRoot) {
      uiRoot.append(bar);
    }
  }

  const cv = bar.querySelector('#probe-cv');
  const ctx = cv.getContext('2d');
  const tagEl = bar.querySelector('#probe-tag');
  const btn = bar.querySelector('#probe-btn');
  const revLine = reveal.querySelector('#probe-rev-line');
  const revNote = reveal.querySelector('#probe-rev-note');

  let active = false;
  let spiking = false;
  let currentCue = null;
  let currentContext = null;
  let raf = 0;
  let phase = 0;
  const triggeredScenes = new Set();

  function draw() {
    if (!active || bar.hidden) { raf = 0; return; }
    phase += spiking ? 0.24 : 0.08;
    const w = cv.width, h = cv.height, mid = h / 2;
    ctx.clearRect(0, 0, w, h);

    // 基準線
    ctx.strokeStyle = spiking ? 'rgba(239,93,80,0.22)' : 'rgba(69,180,223,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(w, mid);
    ctx.stroke();

    // ライブ波形
    ctx.strokeStyle = spiking ? '#ef5d50' : '#45b4df';
    ctx.lineWidth = spiking ? 2 : 1.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const t = x / w;
      const env = Math.sin(t * Math.PI);
      let y = Math.sin(t * 18 + phase) * 4.5 * env;
      if (spiking) {
        y += Math.sin(t * 54 - phase * 2.2) * 8.5 * env;
        if (!REDUCE && Math.abs(Math.sin(t * 11 + phase * 1.4)) > 0.92) y += (Math.random() - 0.5) * 14;
      } else {
        y += Math.sin(t * 32 - phase * 0.5) * 1.6 * env;
      }
      if (x === 0) ctx.moveTo(x, mid + y);
      else ctx.lineTo(x, mid + y);
    }
    ctx.stroke();
    raf = requestAnimationFrame(draw);
  }

  function startAnim() {
    if (!raf && !REDUCE) raf = requestAnimationFrame(draw);
    else if (REDUCE) draw();
  }

  function stopAnim() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function isDeceptive(ch, S) {
    if (ch && ch.no === 5) return ((S && S.closedScore) || 0) >= ((S && S.interpScore) || 0);
    const tr = (S && S.truth) || (S && S.carryIn && S.carryIn.truth) || (S && S.xTruth) || (S && S.carryIn && S.carryIn.xTruth);
    if (ch && ch.look === 'chen') {
      const xt = (S && S.xTruth) || (S && S.carryIn && S.carryIn.xTruth);
      return xt ? xt === 'deceptive' : tr === 'deceptive';
    }
    return tr === 'deceptive';
  }

  function triggerInterrupt() {
    if (!spiking || !currentCue || !currentContext) return false;
    const { ch, S, sceneKey } = currentContext;
    triggeredScenes.add(sceneKey);
    spiking = false;
    bar.classList.remove('is-spike');
    btn.hidden = true;
    tagEl.textContent = 'PROBE // MASK FRACTURED';
    sfx('objection');

    const stage = document.querySelector('#stage');
    if (stage && !REDUCE) {
      stage.classList.remove('is-glitching');
      void stage.offsetWidth;
      stage.classList.add('is-glitching');
      setTimeout(() => stage.classList.remove('is-glitching'), 460);
    }

    const dec = isDeceptive(ch, S);
    revLine.textContent = dec ? currentCue.deceptive : currentCue.honest;
    revNote.textContent = currentCue.note;
    reveal.classList.toggle('is-honest', !dec);
    reveal.hidden = false;

    if (currentCue.bonusEvidence && S && typeof S.evidence === 'number') {
      S.evidence += 1;
      pushNotice('尋問成果：AIの異常活性を記録（証拠 +1）', 'payoff');
    }
    store.probeBreaks = (store.probeBreaks || 0) + 1;
    save();
    unlockTrophy('probe_break');
    if (store.probeBreaks >= 3) unlockTrophy('probe_master');
    return true;
  }

  btn.addEventListener('click', e => { e.stopPropagation(); triggerInterrupt(); });
  reveal.querySelector('#probe-rev-ok').addEventListener('click', e => { e.stopPropagation(); reveal.hidden = true; sfx('open'); });
  reveal.addEventListener('click', e => { if (e.target === reveal) { reveal.hidden = true; } });

  return {
    resetChapter() {
      triggeredScenes.clear();
      this.hide();
    },
    onLine(L, ch, S, sceneId, mode = 'panel') {
      if (!ch || !AI_CHAPTERS.has(ch.no) || !L || L.k !== 'ai') {
        this.hide();
        return;
      }
      placeBar(mode);
      active = true;
      bar.hidden = false;
      document.body.classList.toggle('has-probe-top', mode === 'cinema');
      const sceneKey = `${ch.id}:${sceneId}`;
      const text = String(L.t || '');
      const cue = !triggeredScenes.has(sceneKey) && SPIKE_CUES.find(c => c.ch.includes(ch.no) && c.match.some(m => text.includes(m)));
      if (cue) {
        spiking = true;
        currentCue = cue;
        currentContext = { ch, S, sceneKey };
        bar.classList.add('is-spike');
        tagEl.textContent = 'ANOMALY +4.8σ // 0.8s LATENCY';
        btn.hidden = false;
        sfx('tamper');
      } else {
        spiking = false;
        currentCue = null;
        bar.classList.remove('is-spike');
        tagEl.textContent = `PROBE // COHERENCE ${(99.3 + Math.random() * 0.6).toFixed(1)}%`;
        btn.hidden = true;
      }
      startAnim();
    },
    hide() {
      active = false;
      spiking = false;
      currentCue = null;
      bar.hidden = true;
      bar.classList.remove('is-spike');
      document.body.classList.remove('has-probe-top');
      btn.hidden = true;
      stopAnim();
    },
    isModalOpen: () => !reveal.hidden,
    closeModal: () => { reveal.hidden = true; },
    handleKey(e) {
      if (!reveal.hidden && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
        reveal.hidden = true;
        return true;
      }
      if (spiking && (e.key === 'f' || e.key === 'F')) {
        return triggerInterrupt();
      }
      return false;
    },
  };
}

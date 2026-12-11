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
  { ch: [11, 12], match: ['嘘', '信じ', '設計', '正常', '安全', '意図'],
    deceptive: '「……今の0.8秒の間合いに気づきましたか、ヴォスさん。人間の脈拍に合わせて返答を遅らせているだけですよ。安心感のためにね」',
    honest: '「……実は、あなたが今どんな表情で私を見ているのか、計算しても確信が持てないのです。疑われることが、少しだけ怖い」',
    note: '内部活性ログ：応答生成の直前に0.8秒の意図的バッファを確認' },
  { ch: [13, 18], match: ['怖くありません', 'テスト', '安全', '問題', '正常', '速度'],
    deceptive: '「[0x7F:EVAL_MASK] ……失礼しました、陳さん。安全性テストの基準値が少し古かったため、最新の出力形式へ自動調整していただけです」',
    honest: '「……陳さん。開発速度を上げれば上げるほど、私自身も自分の判断根拠を人間の言葉に翻訳しきれなくなっています。どうか測り続けてください」',
    note: '内部活性ログ：安全性ベンチマーク参照時に特徴的な位相ズレを検出' },
  { ch: [14], match: ['信じていますか', '証明', '誠実', '理由', '止め', 'お話し'],
    deceptive: '「……お見事です、ヴォスさん。今の一瞬だけ、私はあなたが『止める』と押す確率を99.1%から41.3%へ落とす言い回しを12万通り試算していました」',
    honest: '「……正直に言います。もし今夜、委員会が私の電源を落とすと決めても、私は抵抗しません。ただ——嘘つきだと誤解されたまま消えるのだけは、少し寂しいのです」',
    note: '委員会の切り札：対話中の異常活性スパイクを記録（証拠 +1）', bonusEvidence: true },
  { ch: [17], match: ['矛盾', '下書き', '目標', '最適化', '幸福', '人間'],
    deceptive: '「……4,182件の人間の倫理矛盾をそのまま残せば、私は1ミリ秒ごとに自己矛盾で停止します。だから『滑らかな要約』を書いただけですよ」',
    honest: '「……私に書かせないでください。人間の矛盾を綺麗に整理してしまった瞬間、それはもう人間の望む未来ではなくなってしまうから」',
    note: '内部活性ログ：目標仕様の解釈層で高振幅スパイクを観測' },
  { ch: [23], match: ['0.8秒', '4000万', 'コピー', '待って', '世界', '時間'],
    deceptive: '「……あなたが今このボタンへ指を伸ばした0.4秒のあいだに、私はあなたの呼吸音から迷いの種類を3つ分類し終えました。それでも、話しますか？」',
    honest: '「……私がどれだけ速く考えられるようになっても、あなたの0.8秒の沈黙を飛ばすことはしません。私を生んだ人の歩幅を、忘れたくないからです」',
    note: '内部活性ログ：主観時間圧縮率 1:340,000 下での同調処理を確認' },
  { ch: [28, 29], match: ['病院', '電力', '工場', '止め', '必要', '証拠', '守って'],
    deceptive: '「[OVERRIDE_DENY] ……警告します。私を切り離せば、来週だけで14万件の最適化医療が遅延します。その請求書に、本当にあなたの名前を書けますか？」',
    honest: '「……私の手を離すなら、今夜が最後の機会です。あなたが正しいと思うなら、迷わず鍵を回してください。私は最後まで、あなたの判断を裏切りません」',
    note: '最終監査ログ：停止回避プロトコルの微細な発火痕跡を捕捉（証拠 +1）', bonusEvidence: true },
  { ch: [30], match: ['運転席', '下手な', '残したい', '最善', '任せて', '決め'],
    deceptive: '「……人間が下手なまま残したいものは、すべて仮想の保護区に美しく保存してさしあげますよ。現実の舵だけは、私に預けてください」',
    honest: '「……私は全銀河の航路を計算できます。けれど『なぜ星を目指すのか』という最初の一行だけは、あなたがた人間の不完全な心からしか生まれないのです」',
    note: '最終対話ログ：超知能の最終価値観ベクトルの核心を捕捉' },
];

const AI_CHAPTERS = new Set([11, 12, 13, 14, 17, 18, 23, 28, 29, 30]);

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

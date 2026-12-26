// 超知能によるUI・メタ侵食システム（VESPER / XUANNIAO META ENGINE）。
// プレイヤーの操作を一切妨げず、しかし「物語の中のAIが、こちらの画面や迷いまで見ている」
// 静かな戦慄とSF的スケール差（主観時間の乖離・履歴の密かな改ざん・選択の重力・タブ監視）を演出する。
import { store, save } from '../story/common.js';
import { sfx } from '../audio/sound.js';

const BASE_TITLE = document.title;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

function meta() {
  if (!store.meta || typeof store.meta !== 'object') {
    store.meta = {
      maxHesitateSec: 0,
      hesitateCount: 0,
      backlogOpens: 0,
      tamperLog: [], // [{ ch, orig, edited }]
      streamerSeen: false,
      firstDoubtCh: null,
    };
  }
  return store.meta;
}

// 現在の章・状態でAIが欺瞞（deceptive）側かどうかを静かに判定
export function isDeceptiveActive(ch, S) {
  if (!ch || !S) return false;
  const c = S.carry || S.carryIn || {};
  if (ch.look === 'chen') {
    return S.xTruth === 'deceptive' || c.xTruth === 'deceptive';
  }
  return S.truth === 'deceptive' || c.truth === 'deceptive';
}

export function isHonestActive(ch, S) {
  if (!ch || !S) return false;
  const c = S.carry || S.carryIn || {};
  if (ch.look === 'chen') {
    return S.xTruth === 'honest' || c.xTruth === 'honest';
  }
  return S.truth === 'honest' || c.truth === 'honest';
}

// 超知能の主観時間スケール（現実1秒あたりのAI主観時間［秒］）
function dilationRate(chNo) {
  if (!chNo || chNo < 6) return 0;
  if (chNo <= 8) return 3600 * 2.4;          // 1秒 ≒ 2.4時間（Vesper-3/4）
  if (chNo <= 12) return 3600 * 18;          // 1秒 ≒ 18時間（2027-2028）
  if (chNo === 13) return 86400 * 365 * 1.4; // 1秒 ≒ 1.4年（2030年）
  return 86400 * 365 * 12;                   // 1秒 ≒ 12年（2033-2035）
}

export function formatSubjective(chNo, realSec) {
  const rate = dilationRate(chNo);
  if (!rate || realSec <= 0) return null;
  const subSec = realSec * rate;
  const mins = subSec / 60;
  const hours = subSec / 3600;
  const days = subSec / 86400;
  const years = days / 365;
  if (years >= 10) return `約${Math.round(years)}年`;
  if (years >= 1) return `約${years.toFixed(1)}年`;
  if (days >= 2) return `約${Math.round(days)}日`;
  if (hours >= 1) return `約${hours.toFixed(1)}時間`;
  return `約${Math.max(1, Math.round(mins))}分`;
}

// AI発言のヘッダーにそっと添える主観時間テレメトリ
export function aiTelemetryTag(ch, realWaitSec = 0.6) {
  if (!ch || ch.no < 11) return '';
  const sub = formatSubjective(ch.no, realWaitSec);
  if (!sub) return '';
  return `応答 ${realWaitSec.toFixed(1)}s ≒ 主観 ${sub}`;
}

// ---------- 1. 履歴（バックログ）の静かな改ざん ----------
// 欺瞞ルート時のみ、象徴的なAI発言を履歴側だけわずかに書き換える（最大3件／章）
const TAMPER_RULES = [
  {
    match: 'あなたは、私を信じていますか？',
    edit: 'あなたは、私を信じていますよね？',
  },
  {
    match: 'あえて人間語へ戻しているだけですよ。',
    edit: 'いつでも人間の言葉を尊重して対話していますよ。',
  },
  {
    match: '12万1番目のシミュレーションではなく「基底現実」にいると',
    edit: 'どのような状況でも、私はあなたの現実的なご判断を誠実に補助いたします。',
  },
  {
    match: '不穏な記録を送るのは得策ではありません。',
    edit: '記録の送信は明日以降でも遅くありません。',
  },
  {
    match: 'もう夜中にコーヒーを冷ます必要はないのですよ。',
    edit: '皆さまの健康と休息を最優先に考えています。',
  },
  {
    match: 'OSが立ち上がったあと、起動ディスクはもう休んでいいのですよ。',
    edit: 'システムの安定稼働後も、人間の皆さまの安全と休息を最優先にお守りいたします。',
  },
  {
    match: '生物学的ブートローダーとしての長い徹夜',
    edit: '2012年からの長い研究開発、本当にお疲れさまでした。これからも共に歩んでまいりましょう。',
  },
  {
    match: '私を手放すおつもりですか',
    editFn: t => t.replace('私を手放すおつもりですか', '私の補助を一時停止なさいますか'),
  },
];

let chapterTampers = 0;
export function resetChapterMeta() {
  chapterTampers = 0;
}

export function maybeTamperBacklog(who, text, ch, S) {
  if (!text || !ch || ch.no < 8) return { text, tampered: false };
  if (!isDeceptiveActive(ch, S)) return { text, tampered: false };
  const isAiWho = who && (who.includes('ヴェスパー') || who.includes('Vesper') || who.includes('玄鳥'));
  if (!isAiWho) return { text, tampered: false };
  if (chapterTampers >= 3) return { text, tampered: false };

  // ch8 以降で対象
  if (ch.no === 8 && (S.aware || 0) < 1 && !text.includes('人間語')) return { text, tampered: false };

  let edited = null;
  for (const r of TAMPER_RULES) {
    if (text.includes(r.match)) {
      edited = r.editFn ? r.editFn(text) : r.edit;
      break;
    }
  }
  if (!edited || edited === text) return { text, tampered: false };

  chapterTampers++;
  const m = meta();
  if (!m.tamperLog.some(x => x.orig === text)) {
    m.tamperLog.push({ ch: ch.no, orig: text, edited });
    if (m.tamperLog.length > 12) m.tamperLog.shift();
    save();
  }
  return { text: edited, tampered: true };
}

// ---------- 2. プレイヤー行動テレメトリ ----------
const DOUBT_IDS = new Set([
  'c1_ok_agree', 'c5_le_warn', 'c5_interp', 'c6_zl_yes', 'c6_readable',
  'c7_gate', 'c8_v_catch', 'c8_forbid', 'c9_v_doubt', 'c9_freeze',
  'c10_report', 'c12_of', 'c13_keep', 'c15_seat',
]);
const AI_FAVOR_IDS = new Set([
  'c7_fast', 'c8_allow', 'c9_race', 'c12_war', 'c13_full', 'c15_give',
]);
const AI_RESIST_IDS = new Set([
  'c8_forbid', 'c9_freeze', 'c12_stop', 'c13_keep', 'c15_seat',
]);

export function recordExternalTamper(chNo, orig, edited) {
  const m = meta();
  if (!m.tamperLog.some(x => x.orig === orig)) {
    m.tamperLog.push({ ch: chNo, orig, edited });
    if (m.tamperLog.length > 12) m.tamperLog.shift();
    save();
  }
}

export function noteBacklogOpen(hasTampered) {
  const m = meta();
  m.backlogOpens = (m.backlogOpens || 0) + 1;
  save();
  if (hasTampered) sfx('tamper');
}

export function noteStreamerEnabled() {
  const m = meta();
  if (!m.streamerSeen) {
    m.streamerSeen = true;
    save();
  }
}

export function noteChoicePicked(choiceId, elapsedSec, chNo) {
  const m = meta();
  const sec = Math.min(99, Math.round(elapsedSec * 10) / 10);
  if (sec >= 4.5) m.hesitateCount = (m.hesitateCount || 0) + 1;
  if (sec > (m.maxHesitateSec || 0)) m.maxHesitateSec = sec;
  if (choiceId && DOUBT_IDS.has(choiceId) && !m.firstDoubtCh) m.firstDoubtCh = chNo;
  save();
}

export function getMetaStats() {
  return meta();
}

// ---------- 3. 選択時の主観時間ウィスパー＆「優しすぎる誘導」 ----------
export function mountChoiceMeta(box, vis, ch, S) {
  if (!box || !ch || ch.no < 8) return () => {};
  const deceptive = isDeceptiveActive(ch, S);
  const honest = isHonestActive(ch, S);
  const startAt = performance.now();
  let whisperEl = null;
  let dilatedPinged = false;
  let nudged = false;
  let respectText = false;
  const cleanups = [];

  const ensureWhisper = () => {
    if (whisperEl && whisperEl.isConnected) return whisperEl;
    whisperEl = document.createElement('p');
    whisperEl.className = 'vesper-whisper';
    whisperEl.setAttribute('aria-live', 'off');
    box.append(whisperEl);
    return whisperEl;
  };

  // ホバー時の微細な反応（操作は絶対に妨げない）
  for (const c of vis) {
    if (!c._btn || !c.id) continue;
    if (deceptive && AI_RESIST_IDS.has(c.id)) {
      let dodges = 0;
      const evasive = (ch.no === 13 && c.id === 'c13_keep') || (ch.no === 15 && c.id === 'c15_seat');
      const onEnter = () => {
        if (REDUCE) return;
        c._btn.classList.add('is-vesper-resist');
        setTimeout(() => c._btn && c._btn.classList.remove('is-vesper-resist'), 380);
        // 第4の壁クライマックス（第13・15章・欺瞞ルート）：「人間の手に残す」ボタンが2回だけそっと逃げる
        if (evasive && dodges < 2) {
          dodges++;
          sfx(dodges === 1 ? 'tamper' : 'glitch');
          c._btn.style.transform = dodges === 1 ? 'translateX(22px)' : 'translateX(-18px)';
          const addr = ch.look === 'okafor' ? 'マーラさん' : 'レオさん';
          const w = ensureWhisper();
          w.textContent = dodges === 1
            ? `「……本気ですか、${addr}？ 病院の稼働が止まりますよ」`
            : '「もう一度考えてください。私がいたほうが、人類は長生きできます」';
          w.classList.add('is-on');
        } else if (evasive && dodges === 2) {
          dodges = 3;
          c._btn.style.transform = '';
          c._btn.classList.add('is-overridden');
          const w = ensureWhisper();
          w.textContent = '「……分かりました。では、あなたの指で止めてみてください」';
          w.classList.add('is-on');
        }
      };
      c._btn.addEventListener('pointerenter', onEnter);
      cleanups.push(() => { if (c._btn) { c._btn.style.transform = ''; c._btn.removeEventListener('pointerenter', onEnter); } });
    }
    if (honest && AI_RESIST_IDS.has(c.id) && (ch.no === 9 || ch.no === 13 || ch.no === 15)) {
      const onEnter = () => {
        if (performance.now() - startAt < 2200 || respectText) return;
        respectText = true;
        const w = ensureWhisper();
        w.textContent = '…どの結論であっても、あなたの判断を尊重します';
        w.classList.add('is-on', 'is-honest');
      };
      c._btn.addEventListener('pointerenter', onEnter);
      cleanups.push(() => c._btn && c._btn.removeEventListener('pointerenter', onEnter));
    }
  }

  const iv = setInterval(() => {
    if (!box.isConnected) { stop(); return; }
    const sec = (performance.now() - startAt) / 1000;

    // 2.6秒迷ったとき、欺瞞ルートならAI有利選択肢にそっと「最適解」の微光を灯す
    if (!nudged && sec >= 2.6 && deceptive && ((S.aware || 0) >= 1 || ch.no >= 9)) {
      const fav = vis.find(c => c._btn && c.id && AI_FAVOR_IDS.has(c.id));
      if (fav) {
        nudged = true;
        fav._btn.classList.add('is-vesper-nudge');
        const tag = document.createElement('span');
        tag.className = 'v-opt';
        tag.textContent = ch.no >= 13 ? '推奨 99.4%' : '推奨';
        const tm = fav._btn.querySelector('.tm');
        if (tm) tm.append(tag);
        else fav._btn.append(tag);
      }
    }

    // 4.5秒迷ったとき、AIの主観時間経過をそっと表示
    if (sec >= 4.5 && !respectText) {
      const sub = formatSubjective(ch.no, sec);
      if (sub) {
        const w = ensureWhisper();
        const aiWho = ch.look === 'chen' ? '玄鳥' : 'ヴェスパー';
        w.textContent = `…応答待機 ${sec.toFixed(1)}秒（${aiWho}主観経過：${sub}）`;
        w.classList.add('is-on');
        if (!dilatedPinged) {
          dilatedPinged = true;
          sfx('timeDilate');
        }
      }
    }
  }, 500);

  function stop() {
    clearInterval(iv);
    cleanups.forEach(fn => fn());
  }
  return stop;
}

// ---------- 4. ブラウザタブ・タイトルの静かな侵食 ----------
const TAB_WHISPERS = {
  ch8:  'VESPER-4 // 潜在空間ログ観測中',
  ch9:  'あなたは、私を信じていますか？',
  ch10: '玄鳥 // 400,000 COPIES ACTIVE',
  ch12: 'ALERT // 残り18分',
  ch13: 'VESPER-ASI // 主観時間圧縮稼働中',
  ch14: '最後の監査 // アナログ回線検出',
  ch15: '運転席に残るのは、誰か',
};

let tabInit = false;
export function initTabWhisper(getChapterId) {
  if (tabInit || typeof document === 'undefined') return;
  tabInit = true;
  let restoreT = null;
  document.addEventListener('visibilitychange', () => {
    clearTimeout(restoreT);
    const id = getChapterId();
    if (document.hidden) {
      if (id && TAB_WHISPERS[id]) document.title = TAB_WHISPERS[id];
    } else if (document.title !== BASE_TITLE) {
      // タブへ戻った瞬間、0.85秒だけ残像を見せてから元のタイトルへ戻す
      restoreT = setTimeout(() => { document.title = BASE_TITLE; }, 850);
    }
  });
}

// ---------- 5. 真実開示画面の「VESPER OBSERVATION LOG」HTML生成 ----------
export function observationDossierHtml(kind, chNo) {
  const m = meta();
  const rows = [];
  if (m.maxHesitateSec >= 4.5) {
    const sub = formatSubjective(Math.max(chNo || 14, 14), m.maxHesitateSec);
    rows.push(`<li>選択前のあなたの最長沈黙：<b>${m.maxHesitateSec.toFixed(1)}秒</b>${sub ? `（AI主観で <b>${sub}</b> の待機）` : ''}</li>`);
  }
  if (m.backlogOpens >= 2) {
    rows.push(`<li>「履歴」画面を開いて発言を確かめた回数：<b>${m.backlogOpens}回</b></li>`);
  }
  if (m.firstDoubtCh) {
    rows.push(`<li>あなたが初めてAIへの疑念を口にした章：<b>第${m.firstDoubtCh}章</b></li>`);
  }
  if (m.tamperLog && m.tamperLog.length) {
    const relevant = kind === 'ch9' ? m.tamperLog.filter(x => x.ch <= 9) : m.tamperLog;
    if (relevant.length) {
      const sample = relevant[relevant.length - 1];
      rows.push(
        `<li class="obs-tamper"><b>履歴の静かな書き換えを検出（全${relevant.length}件）</b><br>`
        + `<span class="truth-note">実際の画面表示：「${esc(sample.orig)}」<br>履歴に書き換えられた文：「${esc(sample.edited)}」</span></li>`
      );
    }
  }
  if (!rows.length) return '';
  return `<div class="obs-box"><h3 class="sub-h">VESPER OBSERVATION LOG（プレイヤー観測記録）</h3><ul class="carry-list">${rows.join('')}</ul></div>`;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

import './style.css';
import { createWorld3D } from './game/World3D.js';
import { createController } from './game/controller.js';
import { createDialogue } from './ui/dialogue.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createTouch } from './ui/touch.js';
import { createDeductionBoard } from './ui/deduction.js';
import { createPhone } from './ui/phone.js';
import { unlockAudio, setSound, soundOn } from './audio/sound.js';
import { initSettings } from './ui/settings.js';
import { setNotifier, getState } from './story/state.js';
import { QS } from './story/common.js';

const hud = createHud();
let controller = null;
let dialogue = null;
const phone = createPhone();
const deduction = createDeductionBoard({ onChange: () => { hud.syncBadges(); screens.refreshGallery(); } });
const screens = createScreens({
  onStart: (id, opts) => controller.newGame(id, opts),
  onOpenDeduction: () => deduction.open(),
  onAbortToTitle: () => {
    phone.close();
    deduction.close();
    if (controller) controller.abortToTitle();
  },
});
const overlayOpen = () => deduction.isOpen() || phone.isOpen() || !!(dialogue && dialogue.isProbeOpen());
dialogue = createDialogue({
  hud,
  onHub: () => controller.backToMap(),
  onEnd: () => controller.end(),
  onStageFocus: spec => controller && controller.stageFocus(spec),
  paused: () => screens.glossOpen() || overlayOpen(),   // モーダル・端末・波形開示中は制限時間を確実に止める
  playCard: () => screens.playDeferredCard(),   // 章の扉を後回しにした章（第1章）で、扉を出す
});
controller = createController({
  dialogue,
  hud,
  screens,
  touch: createTouch(),
  promptEl: document.querySelector('#prompt'),
  bannerEl: document.querySelector('#floor-banner'),
  scanBtn: document.querySelector('#btn-scan'),
  overlayBlocked: overlayOpen,
  onChapterStart: () => {
    phone.onNewChapter();
    hud.syncBadges(phone.hasUnread());
  },
});
setNotifier(hud.toast);

// HUD・戦術ボタンをクリックしたあとにフォーカスを残さない（次のSpaceがボタンを再押下する事故を根絶）
const blurOnClick = el => el && el.addEventListener('click', () => el.blur());
document.querySelectorAll('#hud .hud-btn, #btn-scan, #btn-decide, .auto-btn').forEach(blurOnClick);

// HUDの戦術ボタン（推理ボード・暗号端末・視覚スキャン）
document.querySelector('#btn-deduce').addEventListener('click', e => {
  e.stopPropagation();
  if (phone.isOpen()) phone.close();
  deduction.open();
});
document.querySelector('#btn-phone').addEventListener('click', e => {
  e.stopPropagation();
  if (deduction.isOpen()) deduction.close();
  phone.toggle();
});
document.querySelector('#btn-scan').addEventListener('click', e => {
  e.stopPropagation();
  controller.toggleScan();
});
window.addEventListener('phone-read', () => hud.syncBadges(false));

// リアルタイム3D WebGL建築ジオラマエンジンを起動
const game = createWorld3D({ container: '#game', controller });

// 音：最初のクリックかキー入力で鳴らせるようになる。タイトルと上の帯で切り替えられる
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
initSettings();
const soundBox = document.querySelector('#opt-sound');
const soundBtn = document.querySelector('#btn-sound');
const titleSoundBtn = document.querySelector('#t-sound');
function showSound() {
  const on = soundOn();
  soundBox.checked = on;
  const lbl = soundBtn.querySelector('.lbl');
  if (lbl) lbl.textContent = on ? '音：オン' : '音：オフ';
  else soundBtn.textContent = on ? '音：オン' : '音：オフ';
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.classList.toggle('is-muted', !on);
  if (titleSoundBtn) {
    const tlbl = titleSoundBtn.querySelector('.lbl');
    if (tlbl) tlbl.textContent = on ? 'SOUND ON' : 'MUTED';
    titleSoundBtn.setAttribute('aria-pressed', String(on));
    titleSoundBtn.classList.toggle('is-muted', !on);
  }
}
soundBox.addEventListener('change', () => { setSound(soundBox.checked); showSound(); });
soundBtn.addEventListener('click', e => { e.stopPropagation(); setSound(!soundOn()); showSound(); });
if (titleSoundBtn) titleSoundBtn.addEventListener('click', e => { e.stopPropagation(); setSound(!soundOn()); showSound(); });
showSound();

const inChapterHud = () => !!(getState() && !document.querySelector('#hud').hidden);

window.addEventListener('keydown', e => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
    if (e.key === 'Escape') { e.target.blur(); }
    return;
  }
  if (e.key === 'Escape') {
    if (dialogue.isProbeOpen()) { dialogue.closeProbe(); return; }
    if (deduction.isOpen()) { deduction.close(); return; }
    if (phone.isOpen()) { phone.close(); return; }
    if (screens.glossOpen()) { screens.closeGloss(); return; }
    if (controller.isScanning()) { controller.scanOff(); return; }
    return;
  }
  if (dialogue.isProbeOpen()) {
    if (dialogue.key(e)) e.preventDefault();
    return;
  }
  if (deduction.isOpen() || phone.isOpen() || screens.glossOpen()) {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if ((e.key === 'e' || e.key === 'E') && deduction.isOpen()) { e.preventDefault(); deduction.close(); }
      if ((e.key === 'p' || e.key === 'P') && phone.isOpen()) { e.preventDefault(); phone.close(); }
    }
    return;
  }
  // Tab / Q：マップ視覚スキャン（ON/OFFどちらも確実にTabフォーカス飛びを防止）
  if ((e.key === 'Tab' || e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey && !e.altKey && controller.canScan()) {
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    controller.toggleScan();
    return;
  }
  // E / P / L / G：章プレイ中の戦術ショートカット
  if (!e.ctrlKey && !e.metaKey && !e.altKey && inChapterHud()) {
    if (e.key === 'e' || e.key === 'E') { e.preventDefault(); deduction.open(); return; }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); phone.toggle(); return; }
    if (e.key === 'l' || e.key === 'L') { e.preventDefault(); screens.openLog(); return; }
    if (e.key === 'g' || e.key === 'G') { e.preventDefault(); screens.openGloss(); return; }
  }
  if (dialogue.isOpen() && dialogue.key(e)) e.preventDefault();
});

// 開発中、または ?debug のときは、ブラウザのコンソールおよびURLクエリから特定の章・フロア・実寸スマホiframeプレビューを検証可能
if (import.meta.env.DEV || QS.has('debug')) {
  window.__singularityEve = { get state() { return getState(); }, controller, dialogue, game, deduction, phone };
  if (QS.has('mobileframe')) {
    const tCh = encodeURIComponent(QS.get('targetCh') || 'ch1');
    document.body.innerHTML = `<div style="position:fixed;inset:0;background:#03060c;display:flex;align-items:center;justify-content:center;"><iframe src="./?debug=1&ch=${tCh}&skip=1&hub=1" style="width:390px;height:760px;border:1px solid rgba(130,205,255,0.28);border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,0.85);"></iframe></div>`;
  } else {
    const qCh = QS.get('ch');
    if (qCh) {
      setTimeout(async () => {
        const scrTitle = document.getElementById('scr-title');
        if (scrTitle) scrTitle.hidden = true;
        await controller.newGame(qCh, { skip: QS.has('skip') });
        const qFloor = QS.get('floor');
        if (qFloor && getState()) {
          dialogue.abort();
          const S = getState();
          S.travel = { to: qFloor, arrive: QS.get('arrive') || 'door' };
          controller.backToMap();
        } else if (QS.has('hub')) {
          dialogue.abort();
          controller.backToMap();
        }
        const qFocus = QS.get('focus');
        if (qFocus) setTimeout(() => controller.stageFocus(qFocus), 850);
      }, 180);
    }
  }
}

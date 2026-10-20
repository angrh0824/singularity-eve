import './style.css';
import Phaser from 'phaser';
import { MapScene } from './game/MapScene.js';
import { createController } from './game/controller.js';
import { createDialogue } from './ui/dialogue.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createTouch } from './ui/touch.js';
import { unlockAudio, setSound, soundOn } from './audio/sound.js';
import { initSettings } from './ui/settings.js';
import { setNotifier, getState } from './story/state.js';
import { QS } from './story/common.js';

const hud = createHud();
let controller = null;
const screens = createScreens({ onStart: (id, opts) => controller.newGame(id, opts) });
const dialogue = createDialogue({
  hud,
  onHub: () => controller.backToMap(),
  onEnd: () => controller.end(),
  paused: () => screens.glossOpen(),   // 「人物・用語」を開いている間は制限時間を止める
});
controller = createController({
  dialogue,
  hud,
  screens,
  touch: createTouch(),
  promptEl: document.querySelector('#prompt'),
  bannerEl: document.querySelector('#floor-banner'),
});
setNotifier(hud.toast);

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 544,
  pixelArt: true,
  backgroundColor: '#0c1220',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [MapScene],
  callbacks: { preBoot: g => g.registry.set('controller', controller) },
};
// 開発用：?loop=timeout で、ブラウザの画面が隠れていてもゲームの時間を進める（自動の動作確認用）
if (QS.get('loop') === 'timeout') config.fps = { forceSetTimeOut: true, target: 60 };
const game = new Phaser.Game(config);

// 音：最初のクリックかキー入力で鳴らせるようになる。タイトルと上の帯で切り替えられる
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
initSettings();
const soundBox = document.querySelector('#opt-sound');
const soundBtn = document.querySelector('#btn-sound');
function showSound() {
  soundBox.checked = soundOn();
  soundBtn.textContent = soundOn() ? '音：オン' : '音：オフ';
  soundBtn.setAttribute('aria-pressed', String(soundOn()));
}
soundBox.addEventListener('change', () => { setSound(soundBox.checked); showSound(); });
soundBtn.addEventListener('click', e => { e.stopPropagation(); setSound(!soundOn()); showSound(); });
showSound();

window.addEventListener('keydown', e => {
  if (screens.glossOpen()) {
    if (e.key === 'Escape') screens.closeGloss();
    return;
  }
  if (dialogue.isOpen() && dialogue.key(e)) e.preventDefault();
});

// 開発中、または ?debug のときは、ブラウザのコンソールから状態を見られる
if (import.meta.env.DEV || QS.has('debug')) {
  window.__singularityEve = { get state() { return getState(); }, controller, dialogue, game };
}

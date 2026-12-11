// 読みやすさと音楽の設定。タイトルと、上の帯の「人物・用語」の画面の両方に同じものを置き、どちらで変えてもそろえる。
// 設定はブラウザに保存する（common.js の store）。
import { store, save } from '../story/common.js';
import { musicOn, setMusic, voiceMode, setVoiceMode } from '../audio/sound.js';
import { noteStreamerEnabled } from './vesper-meta.js';

// 文字が1字ずつ出る速さ（ふつうを1とした、1字にかける時間の倍率。0 はすぐ全部出す）
export const TEXT_SPEED = { slow: 1.6, normal: 1, fast: 0.45, instant: 0 };
export const speedFactor = () => (store.textSpeed in TEXT_SPEED ? TEXT_SPEED[store.textSpeed] : 1);

function applyBodyFlags() {
  document.body.classList.toggle('text-large', !!(store.textLarge || store.streamer));
  document.body.classList.toggle('is-streamer', !!store.streamer);
}

export function initSettings() {
  const all = sel => [...document.querySelectorAll(sel)];
  const sync = () => {
    all('[data-opt="music"]').forEach(el => { el.checked = musicOn(); });
    all('[data-opt="voiceMode"]').forEach(el => { el.value = voiceMode(); });
    all('[data-opt="speed"]').forEach(el => { el.value = store.textSpeed in TEXT_SPEED ? store.textSpeed : 'normal'; });
    all('[data-opt="large"]').forEach(el => { el.checked = !!store.textLarge; });
    all('[data-opt="auto"]').forEach(el => { el.checked = !!store.autoRead; });
    all('[data-opt="dpad"]').forEach(el => { el.checked = !!store.dpad; });
    all('[data-opt="streamer"]').forEach(el => { el.checked = !!store.streamer; });
    applyBodyFlags();
  };
  all('[data-opt="music"]').forEach(el => el.addEventListener('change', () => { setMusic(el.checked); sync(); }));
  all('[data-opt="voiceMode"]').forEach(el => el.addEventListener('change', () => { setVoiceMode(el.value); sync(); }));
  all('[data-opt="speed"]').forEach(el => el.addEventListener('change', () => { store.textSpeed = el.value; save(); sync(); }));
  all('[data-opt="large"]').forEach(el => el.addEventListener('change', () => { store.textLarge = el.checked; save(); sync(); }));
  all('[data-opt="auto"]').forEach(el => el.addEventListener('change', () => { store.autoRead = el.checked; save(); sync(); window.dispatchEvent(new Event('auto-change')); }));
  all('[data-opt="streamer"]').forEach(el => el.addEventListener('change', () => { store.streamer = el.checked; if (el.checked) noteStreamerEnabled(); save(); sync(); }));
  window.addEventListener('auto-change', sync);   // 場面の「自動」で切り替えたときも、設定の印をそろえる
  // スマホの方向ボタン（ふだんは出さない。地図をタップするか、なぞって歩く）
  all('[data-opt="dpad"]').forEach(el => el.addEventListener('change', () => { store.dpad = el.checked; save(); sync(); window.dispatchEvent(new Event('opt-change')); }));
  sync();
}

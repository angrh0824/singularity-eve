// 読みやすさと音楽の設定。タイトルと、上の帯の「人物・用語」の画面の両方に同じものを置き、どちらで変えてもそろえる。
// 設定はブラウザに保存する（common.js の store）。
import { store, save } from '../story/common.js';
import { musicOn, setMusic } from '../audio/sound.js';

// 文字が1字ずつ出る速さ（ふつうを1とした、1字にかける時間の倍率。0 はすぐ全部出す）
export const TEXT_SPEED = { slow: 1.6, normal: 1, fast: 0.45, instant: 0 };
export const speedFactor = () => (store.textSpeed in TEXT_SPEED ? TEXT_SPEED[store.textSpeed] : 1);

function applyLarge() { document.body.classList.toggle('text-large', !!store.textLarge); }

export function initSettings() {
  const all = sel => [...document.querySelectorAll(sel)];
  const sync = () => {
    all('[data-opt="music"]').forEach(el => { el.checked = musicOn(); });
    all('[data-opt="speed"]').forEach(el => { el.value = store.textSpeed in TEXT_SPEED ? store.textSpeed : 'normal'; });
    all('[data-opt="large"]').forEach(el => { el.checked = !!store.textLarge; });
    applyLarge();
  };
  all('[data-opt="music"]').forEach(el => el.addEventListener('change', () => { setMusic(el.checked); sync(); }));
  all('[data-opt="speed"]').forEach(el => el.addEventListener('change', () => { store.textSpeed = el.value; save(); sync(); }));
  all('[data-opt="large"]').forEach(el => el.addEventListener('change', () => { store.textLarge = el.checked; save(); sync(); }));
  sync();
}

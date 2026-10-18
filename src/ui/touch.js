// スマホ用の操作ボタン（方向キーと「決定」）。指で触れる端末か、?touch のときだけ出す。
import { QS } from '../story/common.js';

const $ = s => document.querySelector(s);

export function createTouch() {
  const enabled = matchMedia('(pointer: coarse)').matches || QS.has('touch');
  const state = { dir: null, action: false };
  const root = $('#touch');

  if (enabled) {
    root.querySelectorAll('.dp').forEach(b => {
      const dir = b.dataset.dir;
      const on = e => {
        e.preventDefault();
        state.dir = dir;
        b.classList.add('on');
        if (b.setPointerCapture && e.pointerId != null) b.setPointerCapture(e.pointerId);
      };
      const off = () => {
        if (state.dir === dir) state.dir = null;
        b.classList.remove('on');
      };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('lostpointercapture', off);
    });
    $('#touch-a').addEventListener('pointerdown', e => { e.preventDefault(); state.action = true; });
    root.addEventListener('contextmenu', e => e.preventDefault());
  }

  return {
    enabled,
    state,
    show(visible) {
      root.hidden = !(enabled && visible);
      if (!visible) state.dir = null;
    },
  };
}

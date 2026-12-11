// スマホでの操作。ふだんは、地図をタップすれば歩き、なぞればその向きに歩き続けるので、ボタンは出さない。
// 設定で「方向ボタンを出す」にした人だけ、前と同じ方向ボタンと「決定」を出す（指で触れる端末か、?touch のとき）。
// なぞって歩くときのスティック（指を置いた場所に出る輪）も、ここで動かす。
import { QS, store } from '../story/common.js';

const $ = s => document.querySelector(s);

export function createTouch() {
  const device = matchMedia('(pointer: coarse)').matches || QS.has('touch');
  const dpadOn = () => device && !!store.dpad;
  const state = { dir: null, action: false };
  const root = $('#touch');
  const stickEl = $('#stick');
  const knob = stickEl.querySelector('i');
  let visible = false;
  const apply = () => {
    root.hidden = !(dpadOn() && visible);
    if (root.hidden) state.dir = null;
  };

  if (device) {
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
    // 指を離すと、ブラウザはそこを「タップした」ことにする。話しかけた直後は、その場所に会話の窓が開いているので、
    // そのタップで会話が先へ進んだり閉じたりしてしまう。ボタンへのタッチからは、そのタップを作らせない
    const noTap = e => { if (e.cancelable) e.preventDefault(); };
    root.addEventListener('touchstart', noTap, { passive: false });
    root.addEventListener('touchend', noTap, { passive: false });
  }
  // 設定で方向ボタンを出し入れしたら、すぐに反映する
  window.addEventListener('opt-change', apply);

  return {
    enabled: device,
    dpadOn,
    state,
    show(v) {
      visible = v;
      apply();
    },
    // なぞって歩くときのスティック。x, y は画面の位置、dx, dy はつまみのずれ
    stick: {
      show(x, y) {
        stickEl.style.left = `${x}px`;
        stickEl.style.top = `${y}px`;
        knob.style.transform = 'translate(0px, 0px)';
        stickEl.hidden = false;
      },
      move(dx, dy) { knob.style.transform = `translate(${dx}px, ${dy}px)`; },
      hide() { stickEl.hidden = true; },
    },
  };
}

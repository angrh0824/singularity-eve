// タイトルと章の扉に降らせる雨。canvas に細い線を流すだけの軽いもの。
// 「動きを減らす」設定の人には降らせない。見えていないあいだは止める。
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeRain(canvas, { count = 140, color = '170, 190, 220' } = {}) {
  const ctx = canvas.getContext('2d');
  let drops = [];
  let raf = 0;
  let on = false;
  let w = 0, h = 0;

  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(count * Math.min(1.4, (w * h) / (1280 * 800)));
    drops = Array.from({ length: Math.max(30, n) }, () => drop(true));
  }
  // 遠い雨ほど細く、遅く、薄い
  function drop(anywhere) {
    const z = Math.random();
    return { x: Math.random() * (w + 200) - 100, y: anywhere ? Math.random() * h : -40 - Math.random() * h * 0.3, len: 10 + z * 22, v: 9 + z * 16, a: 0.06 + z * 0.22, lw: 0.6 + z * 0.9 };
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const d of drops) {
      ctx.strokeStyle = `rgba(${color}, ${d.a})`;
      ctx.lineWidth = d.lw;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.12, d.y + d.len);
      ctx.stroke();
      d.y += d.v;
      d.x -= d.v * 0.12;
      if (d.y > h + 20) Object.assign(d, drop(false));
    }
    raf = requestAnimationFrame(frame);
  }
  const onResize = () => { if (on) size(); };
  addEventListener('resize', onResize);
  return {
    start() {
      if (REDUCE || on) return;
      on = true;
      size();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      on = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    },
  };
}

// 3D建築ジオラマ用の高精細プロシージャルPBRテクスチャ＆全17フロア照明テーマ。
// 従来の32pxドット絵を完全廃止し、256pxミップマップ付き質感（大理石・織物カーペット・
// 刷毛目コンクリート・紫檀フローリング・発光サーバー・デュアルモニター等）を動的生成する。
import * as THREE from 'three';

const cache = new Map();

function makeCanvasTex(key, w, h, draw, { repeat = 1, srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 17種類の舞台テーマ（床・壁・照明色・霧・昼夜ムード・外景）
export const ROOM_THEMES = {
  f38:    { floor: 'carpet',   fCol: '#1f283d', fAlt: '#293550', wall: '#20293d', cap: '#0d1322', trim: '#c79247', rough: 0.88, metal: 0.05, amb: 0x6f84ad, ambI: 0.72, dir: 0xc2d8ff, dirI: 0.85, fog: 0x070c17, sky: 'city', accent: 0xf3ae4e },
  f22:    { floor: 'labtile',  fCol: '#141c28', fAlt: '#1d293b', wall: '#182233', cap: '#0a101b', trim: '#4cc2ee', rough: 0.42, metal: 0.25, amb: 0x5280a8, ambI: 0.62, dir: 0x89d4ff, dirI: 0.8,  fog: 0x050a14, sky: 'city', accent: 0x4cc2ee },
  f14:    { floor: 'carpet',   fCol: '#1d273c', fAlt: '#273552', wall: '#232e44', cap: '#0d1322', trim: '#4cc2ee', rough: 0.82, metal: 0.08, amb: 0x6b84b2, ambI: 0.78, dir: 0xc9e0ff, dirI: 0.9,  fog: 0x070d19, sky: 'city', accent: 0x4cc2ee },
  f9:     { floor: 'labtile',  fCol: '#243045', fAlt: '#2f3f59', wall: '#2b384e', cap: '#111827', trim: '#64d1f5', rough: 0.36, metal: 0.2,  amb: 0x88a8cc, ambI: 0.88, dir: 0xe2f2ff, dirI: 1.0,  fog: 0x0a1220, sky: 'city', accent: 0x4cc2ee },
  f1:     { floor: 'marble',   fCol: '#2d3442', fAlt: '#434d60', wall: '#293140', cap: '#101520', trim: '#e0a957', rough: 0.22, metal: 0.18, amb: 0x8d95a8, ambI: 0.78, dir: 0xffdfba, dirI: 0.95, fog: 0x080c14, sky: 'city', accent: 0xf3ae4e },
  annex:  { floor: 'concrete', fCol: '#1f2228', fAlt: '#2a2e36', wall: '#272a30', cap: '#0e1014', trim: '#75695a', rough: 0.92, metal: 0.05, amb: 0x6b6052, ambI: 0.5,  dir: 0xffd196, dirI: 0.6,  fog: 0x07080b, sky: 'none', accent: 0xffbe73, flicker: true },
  md:     { floor: 'carpet',   fCol: '#222b38', fAlt: '#2d3a4b', wall: '#242e3b', cap: '#0c1118', trim: '#59db8e', rough: 0.75, metal: 0.12, amb: 0x6b8c80, ambI: 0.76, dir: 0xcfffe0, dirI: 0.88, fog: 0x060f0d, sky: 'city', accent: 0x59db8e },
  tn:     { floor: 'labtile',  fCol: '#1f2928', fAlt: '#293735', wall: '#273231', cap: '#0e1414', trim: '#d9574e', rough: 0.44, metal: 0.18, amb: 0x7a9690, ambI: 0.74, dir: 0xdff0ec, dirI: 0.88, fog: 0x070d0d, sky: 'zone', accent: 0xef5d50 },
  tnroof: { floor: 'snow',     fCol: '#485263', fAlt: '#7e8da3', wall: '#323a47', cap: '#1a202c', trim: '#ef5d50', rough: 0.78, metal: 0.06, amb: 0x8aa2c8, ambI: 0.72, dir: 0xdcecff, dirI: 0.9,  fog: 0x0c1424, sky: 'zone', accent: 0xf3ae4e, outdoor: true },
  ww:     { floor: 'royal',    fCol: '#1f2a47', fAlt: '#2b395e', wall: '#36322d', cap: '#171513', trim: '#d9b56c', rough: 0.82, metal: 0.08, amb: 0x8a95b5, ambI: 0.8,  dir: 0xffe9c8, dirI: 0.92, fog: 0x080c18, sky: 'dc',   accent: 0x9cb4ff },
  wh:     { floor: 'concrete', fCol: '#313339', fAlt: '#3f424a', wall: '#543429', cap: '#221511', trim: '#c7884e', rough: 0.85, metal: 0.08, amb: 0x9c8e7e, ambI: 0.85, dir: 0xffe4bc, dirI: 1.0,  fog: 0x0d0b0a, sky: 'city', accent: 0xf3ae4e },
  whroof: { floor: 'concrete', fCol: '#292c33', fAlt: '#383c45', wall: '#3b3735', cap: '#18191e', trim: '#d69754', rough: 0.9,  metal: 0.05, amb: 0x7c8aa6, ambI: 0.72, dir: 0xffd5a4, dirI: 0.85, fog: 0x0a0d16, sky: 'city', accent: 0xf3ae4e, outdoor: true },
  bj:     { floor: 'wood',     fCol: '#3c2b21', fAlt: '#4f382b', wall: '#382a23', cap: '#1a120e', trim: '#d99a54', rough: 0.42, metal: 0.12, amb: 0x9e846c, ambI: 0.78, dir: 0xffdca8, dirI: 0.92, fog: 0x0f0a08, sky: 'zone', accent: 0xef5d50 },
  hall:   { floor: 'carpet',   fCol: '#121620', fAlt: '#1b2233', wall: '#171c26', cap: '#080b12', trim: '#59db8e', rough: 0.88, metal: 0.08, amb: 0x52647a, ambI: 0.56, dir: 0xe6f8ff, dirI: 0.8,  fog: 0x04070d, sky: 'none', accent: 0x59db8e },
  plaza:  { floor: 'stone',    fCol: '#383d47', fAlt: '#474e5b', wall: '#2a303c', cap: '#121620', trim: '#98a6bd', rough: 0.62, metal: 0.12, amb: 0x7a8ca8, ambI: 0.78, dir: 0xcbe0ff, dirI: 0.9,  fog: 0x080d17, sky: 'city', accent: 0x4cc2ee, outdoor: true },
  gv:     { floor: 'ornate',   fCol: '#3d1f29', fAlt: '#522a37', wall: '#3e362e', cap: '#1c1714', trim: '#e0bd74', rough: 0.76, metal: 0.1,  amb: 0xa68e82, ambI: 0.82, dir: 0xffe9ca, dirI: 0.95, fog: 0x0f090c, sky: 'lake', accent: 0xe0bd74 },
  lake:   { floor: 'grass',    fCol: '#29422b', fAlt: '#355437', wall: '#3d444d', cap: '#1c2026', trim: '#9cb4ff', rough: 0.88, metal: 0.02, amb: 0x89a8c4, ambI: 0.82, dir: 0xdff0ff, dirI: 0.96, fog: 0x0a1320, sky: 'lake', accent: 0x4cc2ee, outdoor: true },
};

export function floorMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const tex = makeCanvasTex(`fl3d_${style}`, 256, 256, (ctx, w, h) => {
    const r = rng(style.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17));
    ctx.fillStyle = th.fCol;
    ctx.fillRect(0, 0, w, h);

    if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      // 微細な織物テクスチャ
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
        ctx.fillRect(0, y, w, 2);
      }
      for (let x = 0; x < w; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(x, 0, 1, h);
      }
      // タイルの継ぎ目（大判オフィスカーペット）
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      if (th.floor === 'royal') {
        ctx.fillStyle = 'rgba(217, 181, 108, 0.24)';
        for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) {
          ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (th.floor === 'ornate') {
        ctx.strokeStyle = 'rgba(224, 189, 116, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w / 2, 24); ctx.lineTo(w - 24, h / 2); ctx.lineTo(w / 2, h - 24); ctx.lineTo(24, h / 2); ctx.closePath();
        ctx.stroke();
      }
    } else if (th.floor === 'labtile') {
      const cells = 2;
      const cw = w / cells;
      for (let gy = 0; gy < cells; gy++) for (let gx = 0; gx < cells; gx++) {
        ctx.fillStyle = (gx + gy) % 2 ? th.fCol : th.fAlt;
        ctx.fillRect(gx * cw + 2, gy * cw + 2, cw - 4, cw - 4);
        const grad = ctx.createLinearGradient(gx * cw, gy * cw, (gx + 1) * cw, (gy + 1) * cw);
        grad.addColorStop(0, 'rgba(255,255,255,0.045)');
        grad.addColorStop(1, 'rgba(0,0,0,0.06)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx * cw + 2, gy * cw + 2, cw - 4, cw - 4);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
    } else if (th.floor === 'marble') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, th.fCol);
      g.addColorStop(0.5, th.fAlt);
      g.addColorStop(1, th.fCol);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // 大理石の脈
      ctx.strokeStyle = 'rgba(235, 228, 214, 0.14)';
      for (let k = 0; k < 5; k++) {
        ctx.lineWidth = 1 + r() * 2;
        ctx.beginPath();
        let x = 0, y = r() * h;
        ctx.moveTo(x, y);
        for (let i = 1; i <= 8; i++) {
          x = (w / 8) * i;
          y += (r() - 0.45) * 44;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    } else if (th.floor === 'wood') {
      const planks = 4;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 ? th.fCol : th.fAlt;
        ctx.fillRect(0, i * ph, w, ph);
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        for (let g = 0; g < 6; g++) {
          const gy = i * ph + 6 + r() * (ph - 12);
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(w * 0.3, gy + (r() - 0.5) * 6, w * 0.7, gy + (r() - 0.5) * 6, w, gy); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(0, (i + 1) * ph - 2, w, 2);
        const seam = Math.floor(r() * (w - 40)) + 20;
        ctx.fillRect(seam, i * ph, 2, ph);
      }
    } else if (th.floor === 'stone') {
      const rows = 4, cols = 4, sw = w / cols, sh = h / rows;
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        const ox = gy % 2 ? sw * 0.5 : 0;
        ctx.fillStyle = r() > 0.5 ? th.fCol : th.fAlt;
        ctx.fillRect((gx * sw + ox) % w, gy * sh, sw - 3, sh - 3);
      }
    } else if (th.floor === 'snow' || th.floor === 'grass') {
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = r() > 0.45 ? th.fAlt : 'rgba(255,255,255,0.08)';
        const sz = 2 + r() * (th.floor === 'snow' ? 14 : 6);
        ctx.fillRect(r() * w, r() * h, sz, sz);
      }
    } else {
      // concrete
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(r() * w, r() * h, 4 + r() * 14, 4 + r() * 14);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    }

    // 微細なノイズ粒子でリアルな質感を追加
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: th.rough, metalness: th.metal });
}

export function serverFrontTex() {
  return makeCanvasTex('server_front_3d', 128, 256, (ctx, w, h) => {
    const r = rng(4049);
    ctx.fillStyle = '#0a0f18';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1d2a3f';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // サーバーブレードの段
    for (let y = 16; y < h - 14; y += 22) {
      ctx.fillStyle = '#121b2b';
      ctx.fillRect(10, y, w - 20, 16);
      // 吸気スリット
      ctx.fillStyle = '#070b12';
      for (let x = 16; x < w - 42; x += 6) ctx.fillRect(x, y + 4, 3, 8);
      // 発光LEDドット（シアン・エメラルド・稀にアンバー）
      for (let k = 0; k < 4; k++) {
        const v = r();
        ctx.fillStyle = v > 0.72 ? '#4cc2ee' : v > 0.36 ? '#59db8e' : v > 0.25 ? '#f3ae4e' : '#1b2a3d';
        ctx.fillRect(w - 34 + k * 6, y + 6, 3, 4);
      }
    }
  });
}

export function monitorScreenTex(accent = '#4cc2ee') {
  return makeCanvasTex(`mon3d_${accent}`, 128, 80, (ctx, w, h) => {
    ctx.fillStyle = '#071320';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22;
    for (let x = 16; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 16; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.globalAlpha = 0.95;
    // 上昇する指数曲線＋下向きの安全曲線
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(8, h - 14);
    ctx.quadraticCurveTo(w * 0.65, h - 18, w - 8, 10);
    ctx.stroke();
    ctx.strokeStyle = '#ef5d50';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(8, h * 0.45);
    ctx.bezierCurveTo(w * 0.45, h * 0.45, w * 0.55, h - 12, w - 8, h - 12);
    ctx.stroke();
    // コード行バー
    ctx.fillStyle = 'rgba(200, 240, 255, 0.45)';
    for (let i = 0; i < 4; i++) ctx.fillRect(10, 10 + i * 8, 22 + (i * 11) % 28, 3);
  });
}

export function whiteboardTex() {
  return makeCanvasTex('wb3d', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dfe6f0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa8bd';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // 手書き風の図式とグラフ
    ctx.strokeStyle = '#255280';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 96); ctx.lineTo(24, 24);
    ctx.moveTo(24, 96); ctx.lineTo(126, 96);
    ctx.stroke();
    ctx.strokeStyle = '#247aa6';
    ctx.beginPath();
    ctx.moveTo(28, 90); ctx.quadraticCurveTo(84, 84, 120, 28);
    ctx.stroke();
    ctx.strokeStyle = '#c43e38';
    ctx.beginPath();
    ctx.moveTo(28, 56); ctx.lineTo(74, 58); ctx.lineTo(90, 90); ctx.lineTo(120, 90);
    ctx.stroke();
    // 右側にノード図
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    for (const [x, y] of [[168, 38], [218, 42], [192, 86]]) {
      ctx.strokeRect(x - 16, y - 10, 32, 20);
    }
    ctx.beginPath();
    ctx.moveTo(184, 38); ctx.lineTo(202, 42);
    ctx.moveTo(176, 48); ctx.lineTo(188, 76);
    ctx.moveTo(212, 52); ctx.lineTo(198, 76);
    ctx.stroke();
  });
}

export function shadowDiscTex() {
  return makeCanvasTex('shadow_disc_3d', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

export function softGlowTex() {
  return makeCanvasTex('soft_glow_3d', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

export function wallPanelTex(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  return makeCanvasTex(`wl3d_${style}`, 128, 128, (ctx, w, h) => {
    const r = rng(style.length * 913 + 7);
    ctx.fillStyle = th.wall;
    ctx.fillRect(0, 0, w, h);
    if (style === 'wh') {
      // レンガ倉庫壁
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 ? 16 : 0;
        for (let x = -16; x < w; x += 32) {
          ctx.fillStyle = r() > 0.5 ? '#5b382c' : '#4a2c22';
          ctx.fillRect(x + off + 1, y + 1, 30, 14);
        }
      }
    } else {
      // 建築パネルの縦シームと上下の微妙な陰影
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.07)');
      g.addColorStop(0.65, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(w / 2, 0, 1, h);
    }
    // 巾木（ベースボード）と細いアクセントライン
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, h - 15, w, 2);
    ctx.globalAlpha = 1;
  });
}

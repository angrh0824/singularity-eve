// 3D建築ジオラマ用の高精細512pxプロシージャルPBRテクスチャ＋バンプマップ・スタジオ環境マップ・全17フロア照明テーマ。
// ドット感・ブロック感を完全排除し、滑らかなコンクリート・繊細なレンガ目地・織りカーペット・
// 鏡面大理石・木目・4種のバリエーション端末画面まで立体質感で描画する。
import * as THREE from 'three';

const cache = new Map();

function makeCanvasTex(key, w, h, draw, { repeat = 1, srgb = true, linear = true } = {}) {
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
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 金属・ガラス・大理石・肌が滑らかに光を拾うスタジオ建築環境マップ
export function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1f2d47);

  const panels = [
    { pos: [0, 11, 0],   rot: [Math.PI / 2, 0, 0],  size: [22, 22], col: 0xe6f0ff },
    { pos: [14, 7, 9],   rot: [0, -Math.PI / 2, 0], size: [14, 9],  col: 0xffe0b2 },
    { pos: [-14, 7, -6], rot: [0, Math.PI / 2, 0],  size: [14, 9],  col: 0x7fdcff },
    { pos: [0, 5, -15],  rot: [0, 0, 0],            size: [24, 9],  col: 0x4574ab },
    { pos: [0, 4, 15],   rot: [0, Math.PI, 0],      size: [22, 8],  col: 0x7b8fb0 },
    { pos: [0, -9, 0],   rot: [-Math.PI / 2, 0, 0], size: [24, 24], col: 0x2c3952 },
  ];
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: p.col }),
    );
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    envScene.add(m);
  }
  const rt = pmrem.fromScene(envScene, 0.045);
  pmrem.dispose();
  envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// 17種類の舞台テーマ（視認性・立体感・ムードを両立した高コントラスト建築配色）
export const ROOM_THEMES = {
  f38:    { floor: 'carpet',   fCol: '#32415c', fAlt: '#3d5070', wall: '#485875', cap: '#1e273a', trim: '#f3ae4e', rough: 0.78, metal: 0.06, bump: 0.025, amb: 0xbcd0f2, ambI: 1.55, dir: 0xfff0d9, dirI: 1.48, fog: 0x0d1526, sky: 'city', accent: 0xf3ae4e },
  f22:    { floor: 'labtile',  fCol: '#24344a', fAlt: '#2e435e', wall: '#344763', cap: '#152033', trim: '#56d0ff', rough: 0.3,  metal: 0.22, bump: 0.02,  amb: 0x98c9ed, ambI: 1.42, dir: 0xd8f2ff, dirI: 1.4,  fog: 0x091322, sky: 'city', accent: 0x4cc2ee },
  f14:    { floor: 'carpet',   fCol: '#314261', fAlt: '#3c5075', wall: '#4a5d7d', cap: '#1e2940', trim: '#56d0ff', rough: 0.76, metal: 0.06, bump: 0.025, amb: 0xbed5f7, ambI: 1.6,  dir: 0xeaf4ff, dirI: 1.52, fog: 0x0d1628, sky: 'city', accent: 0x4cc2ee },
  f9:     { floor: 'labtile',  fCol: '#3b4e6b', fAlt: '#485e80', wall: '#556a8a', cap: '#222e42', trim: '#6ee0ff', rough: 0.28, metal: 0.18, bump: 0.02,  amb: 0xd4e7fc, ambI: 1.72, dir: 0xf7fcff, dirI: 1.55, fog: 0x121d30, sky: 'city', accent: 0x4cc2ee },
  f1:     { floor: 'marble',   fCol: '#485366', fAlt: '#63718a', wall: '#4e5a70', cap: '#222a38', trim: '#f5be6b', rough: 0.2,  metal: 0.2,  bump: 0.015, amb: 0xd2daeb, ambI: 1.62, dir: 0xffebd0, dirI: 1.55, fog: 0x101724, sky: 'city', accent: 0xf3ae4e },
  annex:  { floor: 'concrete', fCol: '#3a404a', fAlt: '#474e59', wall: '#4b5059', cap: '#22252b', trim: '#d6a46c', rough: 0.82, metal: 0.06, bump: 0.035, amb: 0xc2ae96, ambI: 1.32, dir: 0xffe0b8, dirI: 1.3,  fog: 0x101115, sky: 'none', accent: 0xffc67d, flicker: true },
  md:     { floor: 'carpet',   fCol: '#31444e', fAlt: '#3c5460', wall: '#445a66', cap: '#1a272e', trim: '#63f09c', rough: 0.72, metal: 0.1,  bump: 0.025, amb: 0xb0decb, ambI: 1.55, dir: 0xe6ffef, dirI: 1.48, fog: 0x0b1716, sky: 'city', accent: 0x59db8e },
  tn:     { floor: 'labtile',  fCol: '#344543', fAlt: '#415754', wall: '#4a5d5b', cap: '#1f2928', trim: '#f56e64', rough: 0.34, metal: 0.18, bump: 0.02,  amb: 0xbcd8d3, ambI: 1.55, dir: 0xf2fbfa, dirI: 1.48, fog: 0x0e1818, sky: 'zone', accent: 0xef5d50 },
  tnroof: { floor: 'snow',     fCol: '#6c7c94', fAlt: '#a4b5cc', wall: '#4f5d70', cap: '#2c3542', trim: '#f56e64', rough: 0.68, metal: 0.05, bump: 0.03,  amb: 0xc6dcf7, ambI: 1.55, dir: 0xf0f8ff, dirI: 1.5,  fog: 0x142036, sky: 'zone', accent: 0xf3ae4e, outdoor: true },
  ww:     { floor: 'royal',    fCol: '#32446e', fAlt: '#40568a', wall: '#665b4e', cap: '#2b2620', trim: '#ebd08a', rough: 0.74, metal: 0.08, bump: 0.025, amb: 0xcdd8f0, ambI: 1.62, dir: 0xfff2d9, dirI: 1.52, fog: 0x101829, sky: 'dc',   accent: 0x9cb4ff },
  wh:     { floor: 'concrete', fCol: '#505663', fAlt: '#606776', wall: '#84503e', cap: '#3b241c', trim: '#e8a462', rough: 0.62, metal: 0.1,  bump: 0.028, amb: 0xded0be, ambI: 1.68, dir: 0xffeed6, dirI: 1.58, fog: 0x181412, sky: 'city', accent: 0xf3ae4e },
  whroof: { floor: 'concrete', fCol: '#454c57', fAlt: '#555d6b', wall: '#5e5854', cap: '#2a2c33', trim: '#f0b269', rough: 0.76, metal: 0.06, bump: 0.03,  amb: 0xbad0eb, ambI: 1.52, dir: 0xffe6c4, dirI: 1.48, fog: 0x131926, sky: 'city', accent: 0xf3ae4e, outdoor: true },
  bj:     { floor: 'wood',     fCol: '#664938', fAlt: '#7a5944', wall: '#614a3d', cap: '#2b1e18', trim: '#f0b167', rough: 0.34, metal: 0.12, bump: 0.025, amb: 0xe0c8b2, ambI: 1.62, dir: 0xffeac8, dirI: 1.52, fog: 0x1a130f, sky: 'zone', accent: 0xef5d50 },
  hall:   { floor: 'carpet',   fCol: '#242c3d', fAlt: '#303b52', wall: '#313a4d', cap: '#141924', trim: '#63f09c', rough: 0.76, metal: 0.08, bump: 0.025, amb: 0x92aac8, ambI: 1.35, dir: 0xeafcff, dirI: 1.42, fog: 0x0a101c, sky: 'none', accent: 0x59db8e },
  plaza:  { floor: 'stone',    fCol: '#565f6e', fAlt: '#687385', wall: '#475163', cap: '#232936', trim: '#b8c8e0', rough: 0.52, metal: 0.1,  bump: 0.03,  amb: 0xbed4f0, ambI: 1.62, dir: 0xe6f0ff, dirI: 1.52, fog: 0x121b2b, sky: 'city', accent: 0x4cc2ee, outdoor: true },
  gv:     { floor: 'ornate',   fCol: '#633545', fAlt: '#7a4356', wall: '#6b5e50', cap: '#2e2721', trim: '#f0cf84', rough: 0.7,  metal: 0.1,  bump: 0.025, amb: 0xe2cdc2, ambI: 1.65, dir: 0xfff2dc, dirI: 1.52, fog: 0x1c1216, sky: 'lake', accent: 0xe0bd74 },
  lake:   { floor: 'grass',    fCol: '#416c44', fAlt: '#528556', wall: '#5c6673', cap: '#2b313b', trim: '#b0c8ff', rough: 0.82, metal: 0.02, bump: 0.035, amb: 0xc6e0f5, ambI: 1.65, dir: 0xf4fbff, dirI: 1.55, fog: 0x132236, sky: 'lake', accent: 0x4cc2ee, outdoor: true },
};

// 滑らかな多層ソフトブレンディング斑点（ブロック感ゼロの有機的な建築素材表現）
function drawSoftMottle(ctx, w, h, count, minR, maxR, lightAlpha, darkAlpha, r) {
  for (let i = 0; i < count; i++) {
    const cx = r() * w;
    const cy = r() * h;
    const rad = minR + r() * (maxR - minR);
    const bright = r() > 0.5;
    const col = bright ? `rgba(255,255,255,${lightAlpha})` : `rgba(10,14,22,${darkAlpha})`;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    // シームレスにループするよう端をはみ出す円は反対側にも描く
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (cx + ox + rad < 0 || cx + ox - rad > w || cy + oy + rad < 0 || cy + oy - rad > h) continue;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMicroGrain(ctx, w, h, count, alpha, r) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}

export function floorMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const seed = style.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17);

  const map = makeCanvasTex(`fl3d_v3_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = th.fCol;
    ctx.fillRect(0, 0, w, h);

    if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      drawSoftMottle(ctx, w, h, 36, 36, 110, 0.04, 0.045, r);
      // 繊細な織り目リブ
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.032)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 6) {
        ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)';
        ctx.fillRect(x, 0, 1, h);
      }
      // タイルカーペットの繊細なジョイント線
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      if (th.floor === 'royal') {
        ctx.fillStyle = 'rgba(235, 208, 138, 0.28)';
        for (let y = 64; y < h; y += 128) for (let x = 64; x < w; x += 128) {
          ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (th.floor === 'ornate') {
        ctx.strokeStyle = 'rgba(240, 207, 132, 0.26)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(w / 2, 42); ctx.lineTo(w - 42, h / 2); ctx.lineTo(w / 2, h - 42); ctx.lineTo(42, h / 2); ctx.closePath();
        ctx.stroke();
      }
    } else if (th.floor === 'labtile') {
      const cells = 2, cw = w / cells;
      for (let gy = 0; gy < cells; gy++) for (let gx = 0; gx < cells; gx++) {
        const g = ctx.createLinearGradient(gx * cw, gy * cw, (gx + 1) * cw, (gy + 1) * cw);
        g.addColorStop(0, (gx + gy) % 2 ? th.fCol : th.fAlt);
        g.addColorStop(1, (gx + gy) % 2 ? th.fAlt : th.fCol);
        ctx.fillStyle = g;
        ctx.fillRect(gx * cw + 3, gy * cw + 3, cw - 6, cw - 6);
        // タイル縁の滑らかな面取りハイライト
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx * cw + 4, gy * cw + 4, cw - 8, cw - 8);
      }
      drawSoftMottle(ctx, w, h, 24, 30, 90, 0.035, 0.03, r);
      ctx.strokeStyle = 'rgba(6, 12, 20, 0.42)';
      ctx.lineWidth = 4;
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
      drawSoftMottle(ctx, w, h, 30, 40, 130, 0.055, 0.04, r);
      for (let k = 0; k < 7; k++) {
        ctx.strokeStyle = k % 2 ? 'rgba(250, 246, 238, 0.2)' : 'rgba(180, 198, 224, 0.14)';
        ctx.lineWidth = 1.2 + r() * 2.5;
        ctx.beginPath();
        let x = 0, y = r() * h;
        ctx.moveTo(x, y);
        for (let i = 1; i <= 10; i++) {
          const nx = (w / 10) * i;
          const ny = y + (r() - 0.45) * 65;
          ctx.quadraticCurveTo((x + nx) / 2, y + (r() - 0.5) * 28, nx, ny);
          x = nx; y = ny;
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    } else if (th.floor === 'wood') {
      const planks = 6, ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const g = ctx.createLinearGradient(0, i * ph, w, (i + 1) * ph);
        g.addColorStop(0, i % 2 ? th.fCol : th.fAlt);
        g.addColorStop(0.5, i % 2 ? th.fAlt : th.fCol);
        g.addColorStop(1, i % 2 ? th.fCol : th.fAlt);
        ctx.fillStyle = g;
        ctx.fillRect(0, i * ph, w, ph);
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.14)';
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 9; k++) {
          const gy = i * ph + 6 + r() * (ph - 12);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + (r() - 0.5) * 8, w * 0.7, gy + (r() - 0.5) * 8, w, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(12, 8, 4, 0.34)';
        ctx.fillRect(0, (i + 1) * ph - 2, w, 2);
        ctx.fillStyle = 'rgba(255, 232, 200, 0.08)';
        ctx.fillRect(0, i * ph + 1, w, 1.5);
        const seam = Math.floor(r() * (w - 80)) + 40;
        ctx.fillStyle = 'rgba(12, 8, 4, 0.32)';
        ctx.fillRect(seam, i * ph, 2, ph);
      }
    } else if (th.floor === 'stone') {
      const rows = 4, cols = 4, sw = w / cols, sh = h / rows;
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        const ox = gy % 2 ? sw * 0.5 : 0;
        const px = (gx * sw + ox) % w;
        const g = ctx.createLinearGradient(px, gy * sh, px + sw, (gy + 1) * sh);
        g.addColorStop(0, r() > 0.5 ? th.fCol : th.fAlt);
        g.addColorStop(1, th.fCol);
        ctx.fillStyle = g;
        ctx.fillRect(px + 2, gy * sh + 2, sw - 4, sh - 4);
      }
      drawSoftMottle(ctx, w, h, 36, 28, 84, 0.04, 0.045, r);
    } else if (th.floor === 'snow' || th.floor === 'grass') {
      drawSoftMottle(ctx, w, h, 70, 22, 92, th.floor === 'snow' ? 0.14 : 0.06, 0.05, r);
    } else {
      // 磨き建築コンクリート（ドット四角ゼロ！滑らかなコテ仕上げ＋繊細な伸縮目地）
      drawSoftMottle(ctx, w, h, 56, 32, 130, 0.055, 0.055, r);
      drawSoftMottle(ctx, w, h, 42, 12, 42, 0.035, 0.04, r);
      // 1m間隔の繊細な建築目地＋エッジの面取り光
      ctx.strokeStyle = 'rgba(10, 14, 22, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 1.5); ctx.lineTo(w, 1.5);
      ctx.moveTo(1.5, 0); ctx.lineTo(1.5, h);
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(w, 4);
      ctx.moveTo(4, 0); ctx.lineTo(4, h);
      ctx.moveTo(w / 2 + 2.5, 0); ctx.lineTo(w / 2 + 2.5, h);
      ctx.moveTo(0, h / 2 + 2.5); ctx.lineTo(w, h / 2 + 2.5);
      ctx.stroke();
    }
    drawMicroGrain(ctx, w, h, 1400, 0.022, r);
  });

  // 滑らかな立体凹凸用バンプマップ
  const bumpMap = makeCanvasTex(`fl3d_bump_${th.floor}`, 256, 256, (ctx, w, h) => {
    const r = rng(seed + 77);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    drawSoftMottle(ctx, w, h, 36, 14, 52, 0.14, 0.14, r);
    if (th.floor === 'labtile' || th.floor === 'concrete') {
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
    } else if (th.floor === 'wood') {
      const ph = h / 6;
      ctx.fillStyle = '#383838';
      for (let i = 1; i <= 6; i++) ctx.fillRect(0, i * ph - 2, w, 2);
    } else if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, y, w, 1);
      }
    }
  }, { srgb: false });

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: th.bump || 0.025,
    roughness: th.rough,
    metalness: th.metal,
    envMapIntensity: th.floor === 'marble' || th.floor === 'labtile' ? 1.15 : 0.72,
  });
}

// 家具天板・会議テーブル・カウンター用の滑らかな建築ウォルナット木目テクスチャ
export function woodMaterial(hex = '#7a5942') {
  const map = makeCanvasTex(`wood_3d_v3_${hex}`, 256, 256, (ctx, w, h) => {
    const r = rng(hex.charCodeAt(1) * 997 + hex.charCodeAt(3) * 37);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    drawSoftMottle(ctx, w, h, 24, 24, 80, 0.05, 0.06, r);
    for (let y = 0; y < h; y += 4) {
      ctx.strokeStyle = y % 8 === 0 ? 'rgba(20, 10, 4, 0.14)' : 'rgba(255, 224, 190, 0.05)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (r() - 0.5) * 7, w * 0.7, y + (r() - 0.5) * 7, w, y);
      ctx.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0.08, envMapIntensity: 0.85 });
}

export function serverFrontTex() {
  return makeCanvasTex('server_front_3d_v3', 256, 512, (ctx, w, h) => {
    const r = rng(4049);
    ctx.fillStyle = '#121c2e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c567a';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    for (let y = 22; y < h - 22; y += 36) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 26);
      grad.addColorStop(0, '#263854');
      grad.addColorStop(1, '#182538');
      ctx.fillStyle = grad;
      ctx.fillRect(16, y, w - 32, 26);
      // 冷却スリット
      ctx.fillStyle = '#09101c';
      for (let x = 26; x < w - 78; x += 10) ctx.fillRect(x, y + 6, 5, 14);
      // ステータスLED
      for (let k = 0; k < 4; k++) {
        const v = r();
        ctx.fillStyle = v > 0.65 ? '#5ce1ff' : v > 0.32 ? '#68f2a2' : v > 0.18 ? '#ffbe63' : '#283e59';
        ctx.beginPath();
        ctx.arc(w - 62 + k * 12, y + 13, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

// 机ごとに異なる4種の高精細ディスプレイ表示（コピペ感を完全解消！）
export function monitorScreenTex(accent = '#56d0ff', variant = 0) {
  const v = ((variant % 4) + 4) % 4;
  return makeCanvasTex(`mon3d_v3_${accent}_${v}`, 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#09182b';
    ctx.fillRect(0, 0, w, h);
    // 上部ウィンドウバー
    ctx.fillStyle = '#122640';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = '#f06256'; ctx.beginPath(); ctx.arc(12, 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3ae4e'; ctx.beginPath(); ctx.arc(23, 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#68f2a2'; ctx.beginPath(); ctx.arc(34, 9, 3, 0, Math.PI * 2); ctx.fill();

    if (v === 0) {
      // アラインメント評価カーブ
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.2;
      for (let x = 24; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 38; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(14, h - 22);
      ctx.quadraticCurveTo(w * 0.6, h - 26, w - 14, 34);
      ctx.stroke();
      ctx.strokeStyle = '#ff7266';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(14, h * 0.52);
      ctx.bezierCurveTo(w * 0.44, h * 0.52, w * 0.58, h - 20, w - 14, h - 18);
      ctx.stroke();
    } else if (v === 1) {
      // シンタックスハイライト付きコードエディタ
      ctx.fillStyle = '#0d1f36';
      ctx.fillRect(0, 18, 42, h - 18);
      const cols = ['#7adfff', '#ffd479', '#8af0b4', '#c9d7eb', '#ff8e83'];
      for (let row = 0; row < 10; row++) {
        const y = 28 + row * 12;
        const indent = ((row * 3) % 4) * 12;
        ctx.fillStyle = cols[row % cols.length];
        ctx.fillRect(52 + indent, y, 28 + ((row * 37) % 58), 4.5);
        ctx.fillStyle = cols[(row + 2) % cols.length];
        ctx.fillRect(88 + indent + ((row * 19) % 40), y, 24 + ((row * 29) % 48), 4.5);
      }
    } else if (v === 2) {
      // GPUクラスタ＆ニューラル結合ネットワーク図
      const pts = [[46, 54], [46, 114], [124, 44], [124, 88], [124, 130], [204, 62], [204, 114]];
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 2; i++) for (let j = 2; j < 5; j++) { ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); ctx.stroke(); }
      for (let i = 2; i < 5; i++) for (let j = 5; j < 7; j++) { ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[j]); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (const [nx, ny] of pts) {
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(nx, ny, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8fbff';
        ctx.beginPath(); ctx.arc(nx, ny, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // 波形モニター＆システム監査ログ
      ctx.strokeStyle = '#68f2a2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 14; x < w - 14; x += 4) {
        const y = 62 + Math.sin(x * 0.14) * 18 * Math.sin(x * 0.03) + Math.cos(x * 0.27) * 6;
        if (x === 14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === 1 ? '#f3ae4e' : 'rgba(195, 232, 255, 0.65)';
        ctx.fillRect(16, 102 + i * 13, 60 + ((i * 47) % 130), 4.5);
      }
    }
  });
}

export function whiteboardTex() {
  return makeCanvasTex('wb3d_v4', 512, 320, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f7faff');
    bg.addColorStop(1, '#e8effa');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // 薄い方眼グリッド
    ctx.strokeStyle = 'rgba(130, 155, 190, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, h - 12); ctx.stroke(); }
    for (let y = 24; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 12, y); ctx.stroke(); }
    ctx.strokeStyle = '#7e90ad';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // グラフ枠＆指数スケーリング曲線
    ctx.strokeStyle = '#244a75';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(42, 240); ctx.lineTo(42, 54);
    ctx.moveTo(42, 240); ctx.lineTo(252, 240);
    ctx.stroke();
    ctx.strokeStyle = '#1584bd';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(50, 226); ctx.bezierCurveTo(130, 218, 192, 178, 240, 62);
    ctx.stroke();
    ctx.strokeStyle = '#d93d36';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(50, 136); ctx.lineTo(156, 140); ctx.lineTo(190, 222); ctx.lineTo(240, 222);
    ctx.stroke();
    ctx.setLineDash([]);
    // システム構成ボックス
    ctx.strokeStyle = '#2d3b50';
    ctx.lineWidth = 2.8;
    for (const [bx, by, col] of [[336, 86, '#dceeff'], [438, 94, '#fde8d8'], [386, 198, '#dff5ea']]) {
      ctx.fillStyle = col;
      ctx.fillRect(bx - 36, by - 22, 72, 44);
      ctx.strokeRect(bx - 36, by - 22, 72, 44);
    }
    ctx.beginPath();
    ctx.moveTo(372, 86); ctx.lineTo(402, 94);
    ctx.moveTo(350, 108); ctx.lineTo(374, 176);
    ctx.moveTo(424, 116); ctx.lineTo(398, 176);
    ctx.stroke();
    // 付箋（イエロー・シアン・コーラル）
    for (const [sx, sy, col, rot] of [[282, 242, '#ffe580', -0.05], [332, 246, '#9ae5ff', 0.04], [446, 238, '#ffb3a7', -0.04]]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(3, 4, 38, 36);
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, 38, 36);
      ctx.fillStyle = 'rgba(40,55,75,0.45)';
      ctx.fillRect(6, 10, 24, 2.5);
      ctx.fillRect(6, 18, 18, 2.5);
      ctx.restore();
    }
  });
}

// 512px高精細のハルシオン本社エンブレム／壁面プレート用テクスチャ
export function emblemTex(style = 'wh') {
  return makeCanvasTex(`emb3d_v4_${style}`, 512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#13223b');
    bg.addColorStop(0.5, '#0b1526');
    bg.addColorStop(1, '#162846');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // 繊細なヘアライン金属光沢
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // 外枠ダブルゴールドライン
    ctx.strokeStyle = 'rgba(243, 174, 78, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(76, 194, 238, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, w - 76, h - 76);
    // 中央カワセミ／軌道リング紋章
    const cx = w / 2, cy = h * 0.44;
    ctx.strokeStyle = '#4cc2ee';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f3ae4e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 134, 48, -0.38, 0, Math.PI * 2);
    ctx.stroke();
    // 幾何学ウイング（ハルシオン・クレスト）
    ctx.fillStyle = '#f3ae4e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 72);
    ctx.lineTo(cx + 58, cy + 12);
    ctx.lineTo(cx + 14, cy + 4);
    ctx.lineTo(cx, cy + 68);
    ctx.lineTo(cx - 14, cy + 4);
    ctx.lineTo(cx - 58, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8ce8ff';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 16, 0, Math.PI * 2);
    ctx.fill();
    // 社名タイポグラフィ
    ctx.fillStyle = '#f0ece3';
    ctx.font = '700 42px "IBM Plex Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HALCYON', cx, h * 0.80);
    ctx.fillStyle = '#7bd5f5';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText('FRONTIER RESEARCH LABS', cx, h * 0.87);
    // 4隅のスタッド留め具
    for (const [px, py] of [[44, 44], [w - 44, 44], [44, h - 44], [w - 44, h - 44]]) {
      ctx.fillStyle = '#c8d4e6';
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// 配送ダンボール箱テクスチャ（テープ・折り目・バーコードラベル付き）
export function cardboardTex() {
  return makeCanvasTex('cardboard3d_v4', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c89b6e');
    g.addColorStop(1, '#ae8156');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 段ボール波目の微細テクスチャ
    ctx.strokeStyle = 'rgba(90, 56, 28, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // 中央合わせ目＆ガムテープ
    ctx.fillStyle = 'rgba(222, 185, 134, 0.72)';
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
    // 白い配送バーコードラベル
    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(22, 24, 92, 58);
    ctx.fillStyle = '#1e2430';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect(30 + i * 4.2, 48, (i % 3 === 0) ? 2.6 : 1.3, 24);
    }
    ctx.fillRect(30, 32, 48, 5);
    ctx.fillRect(30, 40, 32, 3);
  });
}

export function shadowDiscTex() {
  return makeCanvasTex('shadow_disc_3d', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

export function softGlowTex() {
  return makeCanvasTex('soft_glow_3d', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

// 512px高精細の建築壁パネル＋リアルレンガ目地＋バンプマップ
export function wallMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const isBrick = style === 'wh';
  const map = makeCanvasTex(`wl3d_v3_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(style.length * 913 + style.charCodeAt(0) * 31);
    ctx.fillStyle = isBrick ? '#3c312c' : th.wall;
    ctx.fillRect(0, 0, w, h);

    if (isBrick) {
      // リアルな倉庫赤レンガ（1個ずつ色味・陰影・丸みのある目地を描画）
      const rows = 12, cols = 6;
      const bh = h / rows, bw = w / cols;
      const palette = ['#8f533e', '#7e4836', '#9a5d47', '#734131', '#884e3b', '#6d3e30'];
      for (let gy = 0; gy < rows; gy++) {
        const off = (gy % 2) ? bw * 0.5 : 0;
        for (let gx = -1; gx <= cols; gx++) {
          const x = gx * bw + off + 3;
          const y = gy * bh + 3;
          const col = palette[Math.floor(r() * palette.length)];
          const g = ctx.createLinearGradient(x, y, x, y + bh - 6);
          g.addColorStop(0, col);
          g.addColorStop(1, '#583124');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(x, y, bw - 6, bh - 6, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 220, 190, 0.1)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 1.5);
          ctx.lineTo(x + bw - 9, y + 1.5);
          ctx.stroke();
        }
      }
      drawSoftMottle(ctx, w, h, 30, 26, 95, 0.04, 0.1, r);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.16)');
      g.addColorStop(0.55, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.26)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawSoftMottle(ctx, w, h, 26, 36, 110, 0.035, 0.04, r);
      // 建築パネル目地
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w / 2, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(3, 0, 1.5, h);
      ctx.fillRect(w / 2 + 2, 0, 1.5, h);
    }

    // 天井コーブの明るい光ライン＆床際の巾木（ベースボード）
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.56)';
    ctx.fillRect(0, h - 46, w, 46);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(0, h - 52, w, 7);
    ctx.globalAlpha = 1;
  });

  const bumpMap = makeCanvasTex(`wl3d_bump_${isBrick ? 'brick' : 'panel'}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = isBrick ? '#303030' : '#808080';
    ctx.fillRect(0, 0, w, h);
    if (isBrick) {
      const rows = 12, cols = 6, bh = h / rows, bw = w / cols;
      ctx.fillStyle = '#c8c8c8';
      for (let gy = 0; gy < rows; gy++) {
        const off = (gy % 2) ? bw * 0.5 : 0;
        for (let gx = -1; gx <= cols; gx++) {
          ctx.fillRect(gx * bw + off + 2, gy * bh + 2, bw - 4, bh - 4);
        }
      }
    } else {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(w / 2, 0, 2, h);
    }
  }, { srgb: false });

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: isBrick ? 0.045 : 0.015,
    roughness: isBrick ? 0.78 : 0.62,
    metalness: isBrick ? 0.04 : 0.1,
    envMapIntensity: isBrick ? 0.55 : 0.85,
  });
}

// 室内ガラス間仕切りの腰壁専用マテリアル（レンガ引き伸ばしを防ぎ、モダンな建築腰パネル＆巾木を表現）
export function dadoMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const map = makeCanvasTex(`dado3d_v4_${style}`, 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, style === 'wh' ? '#3d3330' : th.cap);
    g.addColorStop(0.76, style === 'wh' ? '#2c2523' : '#1b2436');
    g.addColorStop(1, '#121722');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // モダン腰パネルの水平モールディング＆巾木ライン
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 14, w, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 20, w, 3);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, h - 42, w, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(8, 11, 18, 0.72)';
    ctx.fillRect(0, h - 36, w, 36);
  });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.56,
    metalness: 0.16,
    envMapIntensity: 0.85,
  });
}

// 既存コード互換用
export function wallPanelTex(style) {
  return wallMaterial(style).map;
}

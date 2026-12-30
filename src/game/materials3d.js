// 3D建築＆映画シネマ探索エンジン用・高精細PBRマテリアル＆タンジェント空間法線／粗さマップシステム（v13.0）。
// Sobel法線変換によるリアルな凹凸（normalMap）と場所ごとに光沢が変化する粗さマップ（roughnessMap）を生成し、
// 濡れた路面・磨き大理石・地下コンクリート・赤レンガ・布地織り目・頭髪ストランドまで立体的な反射を実現する。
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
  if (repeat !== 1) {
    if (Array.isArray(repeat)) tex.repeat.set(repeat[0], repeat[1]);
    else tex.repeat.set(repeat, repeat);
  }
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

// ハイトフィールド描画関数からシームレスなタンジェント空間 normalMap (RGB) をSobelフィルタで一発生成
function heightToNormalTex(key, w, h, drawHeight, strength = 2.6, repeat = 1) {
  if (cache.has(key)) return cache.get(key);
  const hc = document.createElement('canvas');
  hc.width = w;
  hc.height = h;
  const hctx = hc.getContext('2d');
  drawHeight(hctx, w, h);
  const src = hctx.getImageData(0, 0, w, h).data;

  const nc = document.createElement('canvas');
  nc.width = w;
  nc.height = h;
  const nctx = nc.getContext('2d');
  const out = nctx.createImageData(w, h);
  const dst = out.data;

  const hAt = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = hAt(x - 1, y - 1), t = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
      const l  = hAt(x - 1, y),                         r  = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1), b = hAt(x, y + 1), br = hAt(x + 1, y + 1);
      const dx = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
      const dy = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);

  const tex = new THREE.CanvasTexture(nc);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) {
    if (Array.isArray(repeat)) tex.repeat.set(repeat[0], repeat[1]);
    else tex.repeat.set(repeat, repeat);
  }
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 金属・ガラス・濡れた床・肌・瞳が映画的に光を拾う高ダイナミックレンジ建築環境マップ
export function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x162238);

  const panels = [
    { pos: [0, 12, 0],    rot: [Math.PI / 2, 0, 0],  size: [24, 24], col: 0xdcebff },
    { pos: [14, 6.5, 9],  rot: [0, -Math.PI / 2, 0], size: [15, 9],  col: 0xffd9a6 },
    { pos: [-14, 6.5, -6],rot: [0, Math.PI / 2, 0],  size: [15, 9],  col: 0x6dd6ff },
    { pos: [0, 5, -15],   rot: [0, 0, 0],            size: [26, 10], col: 0x4375b0 },
    { pos: [0, 4, 15],    rot: [0, Math.PI, 0],      size: [24, 8],  col: 0x768dad },
    { pos: [5, 8, -4],    rot: [Math.PI / 2, 0, 0],  size: [3, 12],  col: 0xffffff },
    { pos: [-5, 8, 4],    rot: [Math.PI / 2, 0, 0],  size: [3, 12],  col: 0xfff0d4 },
    { pos: [0, -9, 0],    rot: [-Math.PI / 2, 0, 0], size: [26, 26], col: 0x1e283b },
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
  const rt = pmrem.fromScene(envScene, 0.038);
  pmrem.dispose();
  envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// 17種類の舞台テーマ（映画的な空間奥行き・天井照明色・床反射率 refl を定義）
export const ROOM_THEMES = {
  f38:    { floor: 'carpet',   fCol: '#2c3a52', fAlt: '#374866', wall: '#42526e', cap: '#1a2233', trim: '#f3ae4e', rough: 0.76, metal: 0.06, refl: 0.08, amb: 0xb6ccf0, ambI: 1.25, dir: 0xffefd6, dirI: 1.65, fog: 0x0b1220, sky: 'city', accent: 0xf3ae4e, ceil: 'acoustic' },
  f22:    { floor: 'labtile',  fCol: '#1e2c40', fAlt: '#273a54', wall: '#2d3f59', cap: '#121b2b', trim: '#56d0ff', rough: 0.24, metal: 0.24, refl: 0.22, amb: 0x8cc2eb, ambI: 1.15, dir: 0xd6f0ff, dirI: 1.55, fog: 0x07101d, sky: 'city', accent: 0x4cc2ee, ceil: 'industrial' },
  f14:    { floor: 'carpet',   fCol: '#2d3d59', fAlt: '#374b6d', wall: '#455878', cap: '#1b253a', trim: '#56d0ff', rough: 0.72, metal: 0.08, refl: 0.10, amb: 0xbad2f5, ambI: 1.32, dir: 0xe8f3ff, dirI: 1.62, fog: 0x0b1424, sky: 'city', accent: 0x4cc2ee, ceil: 'acoustic' },
  f9:     { floor: 'labtile',  fCol: '#344661', fAlt: '#415675', wall: '#4e6382', cap: '#1e293b', trim: '#6ee0ff', rough: 0.24, metal: 0.20, refl: 0.20, amb: 0xcce2fa, ambI: 1.38, dir: 0xf5fbff, dirI: 1.65, fog: 0x0f192b, sky: 'city', accent: 0x4cc2ee, ceil: 'acoustic' },
  f1:     { floor: 'marble',   fCol: '#424d5e', fAlt: '#5c6a82', wall: '#485469', cap: '#1e2533', trim: '#f5be6b', rough: 0.16, metal: 0.22, refl: 0.26, amb: 0xcad4e8, ambI: 1.32, dir: 0xffead0, dirI: 1.68, fog: 0x0d1420, sky: 'city', accent: 0xf3ae4e, ceil: 'coffered' },
  annex:  { floor: 'concrete', fCol: '#303640', fAlt: '#3e4552', wall: '#424750', cap: '#1c1f24', trim: '#d6a46c', rough: 0.56, metal: 0.10, refl: 0.16, amb: 0xb5a089, ambI: 1.05, dir: 0xffddb2, dirI: 1.48, fog: 0x0b0d11, sky: 'none', accent: 0xffc67d, flicker: true, ceil: 'basement' },
  md:     { floor: 'carpet',   fCol: '#2b3d47', fAlt: '#354c57', wall: '#3e535e', cap: '#172329', trim: '#63f09c', rough: 0.70, metal: 0.10, refl: 0.10, amb: 0xa8d9c5, ambI: 1.28, dir: 0xe6ffef, dirI: 1.58, fog: 0x091313, sky: 'city', accent: 0x59db8e, ceil: 'acoustic' },
  tn:     { floor: 'labtile',  fCol: '#2e3e3c', fAlt: '#3a4f4c', wall: '#435452', cap: '#1b2423', trim: '#f56e64', rough: 0.28, metal: 0.20, refl: 0.20, amb: 0xb4d4ce, ambI: 1.28, dir: 0xf0fafa, dirI: 1.58, fog: 0x0b1414, sky: 'zone', accent: 0xef5d50, ceil: 'acoustic' },
  tnroof: { floor: 'snow',     fCol: '#66768f', fAlt: '#9eb0c7', wall: '#4a5769', cap: '#28303d', trim: '#f56e64', rough: 0.62, metal: 0.06, refl: 0.10, amb: 0xc2daf7, ambI: 1.38, dir: 0xf0f8ff, dirI: 1.65, fog: 0x121d33, sky: 'zone', accent: 0xf3ae4e, outdoor: true },
  ww:     { floor: 'royal',    fCol: '#2c3d63', fAlt: '#394e7d', wall: '#5e5347', cap: '#26211c', trim: '#ebd08a', rough: 0.72, metal: 0.08, refl: 0.08, amb: 0xc6d3ed, ambI: 1.05, dir: 0xfff0d6, dirI: 1.72, fog: 0x0d1524, sky: 'dc',   accent: 0x9cb4ff, ceil: 'coffered' },
  wh12:   { floor: 'concrete', fCol: '#363b45', fAlt: '#434956', wall: '#784535', cap: '#261813', trim: '#d99552', rough: 0.56, metal: 0.08, refl: 0.13, amb: 0xc2b3a3, ambI: 0.92, dir: 0xffe4be, dirI: 1.78, fog: 0x100d0c, sky: 'city', accent: 0xf3ae4e, ceil: 'basement' },
  wh:     { floor: 'concrete', fCol: '#3f4552', fAlt: '#505766', wall: '#784737', cap: '#2e1c16', trim: '#e8a462', rough: 0.54, metal: 0.10, refl: 0.13, amb: 0xcfc0ad, ambI: 0.98, dir: 0xffe8c8, dirI: 1.72, fog: 0x120f0e, sky: 'city', accent: 0xf3ae4e, ceil: 'basement' },
  whroof: { floor: 'concrete', fCol: '#3f4652', fAlt: '#4f5766', wall: '#57514d', cap: '#25272e', trim: '#f0b269', rough: 0.54, metal: 0.10, refl: 0.18, amb: 0xb6cceb, ambI: 1.36, dir: 0xffe4c0, dirI: 1.65, fog: 0x101724, sky: 'city', accent: 0xf3ae4e, outdoor: true },
  bj:     { floor: 'wood',     fCol: '#5c4131', fAlt: '#70503d', wall: '#594337', cap: '#261b15', trim: '#f0b167', rough: 0.30, metal: 0.12, refl: 0.16, amb: 0xd9c0aa, ambI: 1.32, dir: 0xffe8c4, dirI: 1.62, fog: 0x16100c, sky: 'zone', accent: 0xef5d50, ceil: 'acoustic' },
  hall:   { floor: 'carpet',   fCol: '#1f2736', fAlt: '#2b354a', wall: '#2b3345', cap: '#111620', trim: '#63f09c', rough: 0.72, metal: 0.08, refl: 0.12, amb: 0x8ca4c4, ambI: 1.12, dir: 0xe8fcff, dirI: 1.58, fog: 0x080d17, sky: 'none', accent: 0x59db8e, ceil: 'coffered' },
  plaza:  { floor: 'stone',    fCol: '#4c5563', fAlt: '#5e697a', wall: '#414b5c', cap: '#1f2530', trim: '#b8c8e0', rough: 0.36, metal: 0.14, refl: 0.24, amb: 0xb8d0f0, ambI: 1.42, dir: 0xfff2de, dirI: 1.75, fog: 0x101929, sky: 'city', accent: 0x4cc2ee, outdoor: true },
  gv:     { floor: 'ornate',   fCol: '#592f3e', fAlt: '#703c4e', wall: '#63574a', cap: '#29231d', trim: '#f0cf84', rough: 0.68, metal: 0.10, refl: 0.10, amb: 0xdcc6ba, ambI: 1.35, dir: 0xfff0d8, dirI: 1.62, fog: 0x170f13, sky: 'lake', accent: 0xe0bd74, ceil: 'coffered' },
  lake:   { floor: 'stone',    fCol: '#4b5963', fAlt: '#5c6d78', wall: '#555f6b', cap: '#272d36', trim: '#b0c8ff', rough: 0.40, metal: 0.12, refl: 0.22, amb: 0xc2ddf5, ambI: 1.45, dir: 0xf4fbff, dirI: 1.72, fog: 0x112033, sky: 'lake', accent: 0x4cc2ee, outdoor: true },
};

function drawSoftMottle(ctx, w, h, count, minR, maxR, lightAlpha, darkAlpha, r) {
  for (let i = 0; i < count; i++) {
    const cx = r() * w;
    const cy = r() * h;
    const rad = minR + r() * (maxR - minR);
    const bright = r() > 0.5;
    const col = bright ? `rgba(255,255,255,${lightAlpha})` : `rgba(8,12,20,${darkAlpha})`;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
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

export function floorMaterial(style, { useReflector = false } = {}) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const seed = style.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17);

  const map = makeCanvasTex(`fl3d_v5_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = th.fCol;
    ctx.fillRect(0, 0, w, h);

    if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      drawSoftMottle(ctx, w, h, 42, 34, 115, 0.045, 0.05, r);
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.038)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.024)';
        ctx.fillRect(x, 0, 1, h);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      if (th.floor === 'royal') {
        ctx.fillStyle = 'rgba(235, 208, 138, 0.28)';
        for (let y = 64; y < h; y += 128) for (let x = 64; x < w; x += 128) {
          ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (th.floor === 'ornate') {
        ctx.strokeStyle = 'rgba(240, 207, 132, 0.28)';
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
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx * cw + 4, gy * cw + 4, cw - 8, cw - 8);
      }
      drawSoftMottle(ctx, w, h, 28, 28, 92, 0.04, 0.035, r);
      ctx.strokeStyle = 'rgba(5, 10, 18, 0.55)';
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
      drawSoftMottle(ctx, w, h, 34, 40, 140, 0.06, 0.045, r);
      for (let k = 0; k < 8; k++) {
        ctx.strokeStyle = k % 2 ? 'rgba(250, 246, 238, 0.22)' : 'rgba(175, 198, 228, 0.16)';
        ctx.lineWidth = 1.2 + r() * 2.6;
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
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 2.5;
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
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.18)';
        ctx.lineWidth = 1.3;
        for (let k = 0; k < 11; k++) {
          const gy = i * ph + 5 + r() * (ph - 10);
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + (r() - 0.5) * 8, w * 0.7, gy + (r() - 0.5) * 8, w, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(10, 6, 3, 0.42)';
        ctx.fillRect(0, (i + 1) * ph - 2.5, w, 2.5);
        ctx.fillStyle = 'rgba(255, 232, 200, 0.09)';
        ctx.fillRect(0, i * ph + 1, w, 1.5);
        const seam = Math.floor(r() * (w - 80)) + 40;
        ctx.fillStyle = 'rgba(10, 6, 3, 0.38)';
        ctx.fillRect(seam, i * ph, 2.5, ph);
      }
    } else if (th.floor === 'stone') {
      // デトロイト風・雨上がりの都市石畳（レンガ歩道ライン＋濡れた石パネルの自然な色ムラ）
      const rows = 4, cols = 4, sw = w / cols, sh = h / rows;
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        const ox = gy % 2 ? sw * 0.5 : 0;
        for (const wrapX of [-w, 0, w]) {
          const px = gx * sw + ox + wrapX;
          if (px + sw < 0 || px > w) continue;
          const g = ctx.createLinearGradient(px, gy * sh, px + sw, (gy + 1) * sh);
          g.addColorStop(0, r() > 0.45 ? th.fCol : th.fAlt);
          g.addColorStop(1, th.fCol);
          ctx.fillStyle = g;
          ctx.fillRect(px + 2.5, gy * sh + 2.5, sw - 5, sh - 5);
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 3.5, gy * sh + 3.5, sw - 7, sh - 7);
        }
      }
      drawSoftMottle(ctx, w, h, 44, 24, 96, 0.05, 0.07, r);
    } else if (th.floor === 'snow' || th.floor === 'grass') {
      drawSoftMottle(ctx, w, h, 75, 22, 96, th.floor === 'snow' ? 0.16 : 0.07, 0.06, r);
    } else {
      // 磨き＆湿り気のあるリアル地下・倉庫コンクリート（細かなクラック・コテむら・伸縮目地）
      drawSoftMottle(ctx, w, h, 64, 28, 135, 0.065, 0.075, r);
      drawSoftMottle(ctx, w, h, 48, 10, 44, 0.04, 0.05, r);
      // 微細なヘアクラック
      ctx.strokeStyle = 'rgba(12, 15, 22, 0.28)';
      ctx.lineWidth = 1.1;
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        let cx0 = r() * w, cy0 = r() * h;
        ctx.moveTo(cx0, cy0);
        for (let s = 0; s < 5; s++) {
          cx0 += (r() - 0.5) * 46;
          cy0 += (r() - 0.5) * 46;
          ctx.lineTo(cx0, cy0);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(8, 11, 18, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 1.5); ctx.lineTo(w, 1.5);
      ctx.moveTo(1.5, 0); ctx.lineTo(1.5, h);
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(w, 4);
      ctx.moveTo(4, 0); ctx.lineTo(4, h);
      ctx.moveTo(w / 2 + 2.5, 0); ctx.lineTo(w / 2 + 2.5, h);
      ctx.moveTo(0, h / 2 + 2.5); ctx.lineTo(w, h / 2 + 2.5);
      ctx.stroke();
    }
    drawMicroGrain(ctx, w, h, 1800, 0.025, r);
  });

  // タンジェント空間 Sobel 法線マップ
  const normalMap = heightToNormalTex(`fl3d_nrm_v5_${th.floor}`, 512, 512, (ctx, w, h) => {
    const r = rng(seed + 109);
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    drawSoftMottle(ctx, w, h, 46, 16, 68, 0.12, 0.14, r);
    if (th.floor === 'labtile' || th.floor === 'concrete' || th.floor === 'marble') {
      ctx.strokeStyle = '#303030';
      ctx.lineWidth = th.floor === 'marble' ? 3 : 5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      if (th.floor !== 'marble') {
        ctx.beginPath();
        ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
        ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
        ctx.stroke();
      }
    } else if (th.floor === 'stone') {
      const rows = 4, cols = 4, sw = w / cols, sh = h / rows;
      ctx.fillStyle = '#2a2a2a';
      ctx.fillRect(0, 0, w, h);
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        const ox = gy % 2 ? sw * 0.5 : 0;
        for (const wrapX of [-w, 0, w]) {
          const px = gx * sw + ox + wrapX;
          if (px + sw < 0 || px > w) continue;
          ctx.fillStyle = '#d4d4d4';
          ctx.fillRect(px + 3, gy * sh + 3, sw - 6, sh - 6);
        }
      }
      drawSoftMottle(ctx, w, h, 38, 18, 60, 0.10, 0.12, r);
    } else if (th.floor === 'wood') {
      const ph = h / 6;
      ctx.fillStyle = '#282828';
      for (let i = 1; i <= 6; i++) ctx.fillRect(0, i * ph - 3, w, 3);
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, w, 1.5);
      }
    } else if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 3) {
        ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 1.5, h);
      }
    }
    drawMicroGrain(ctx, w, h, 2200, 0.05, r);
  }, th.floor === 'carpet' ? 1.8 : 2.5);

  // 場所ごとに自然なツヤ変化を作る粗さマップ（リピート水玉模様が出ないよう穏やかなコントラストに制御）
  const roughnessMap = makeCanvasTex(`fl3d_rgh_v6_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(seed + 313);
    const baseV = Math.round(THREE.MathUtils.clamp(th.rough, 0.26, 0.92) * 255);
    ctx.fillStyle = `rgb(${baseV},${baseV},${baseV})`;
    ctx.fillRect(0, 0, w, h);
    const wetPatchAlpha = (th.floor === 'concrete' || th.floor === 'stone') ? 0.16 : 0.10;
    drawSoftMottle(ctx, w, h, 36, 48, 160, 0.12, wetPatchAlpha, r);
    if (th.floor === 'labtile' || th.floor === 'concrete' || th.floor === 'stone') {
      ctx.strokeStyle = '#dcdcdc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
    }
    drawMicroGrain(ctx, w, h, 2400, 0.05, r);
  }, { srgb: false });

  const reflAmt = useReflector ? (th.refl || 0.12) : 0;
  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap,
    roughness: 1.0,
    metalness: th.metal,
    envMapIntensity: th.floor === 'marble' || th.floor === 'labtile' || th.floor === 'stone' ? 1.35 : 0.95,
    transparent: reflAmt > 0.01,
    opacity: reflAmt > 0.01 ? (1.0 - reflAmt) : 1.0,
  });
}

// 室内天井用の高精細建築マテリアル（地下コンクリート梁・オフィス吸音グリッド・格天井）
export function ceilingMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const kind = th.ceil || 'acoustic';
  const map = makeCanvasTex(`ceil_v5_${kind}_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(kind.charCodeAt(0) * 571 + style.charCodeAt(0));
    if (kind === 'basement' || kind === 'industrial') {
      ctx.fillStyle = kind === 'basement' ? '#24272e' : '#192230';
      ctx.fillRect(0, 0, w, h);
      drawSoftMottle(ctx, w, h, 44, 30, 120, 0.05, 0.08, r);
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(0, y, w, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(0, y + 6, w, 2);
      }
    } else if (kind === 'coffered') {
      ctx.fillStyle = '#383a42';
      ctx.fillRect(0, 0, w, h);
      const pad = 28;
      ctx.fillStyle = '#2c2e36';
      ctx.fillRect(pad, pad, w / 2 - pad * 1.5, h / 2 - pad * 1.5);
      ctx.fillRect(w / 2 + pad * 0.5, pad, w / 2 - pad * 1.5, h / 2 - pad * 1.5);
      ctx.fillRect(pad, h / 2 + pad * 0.5, w / 2 - pad * 1.5, h / 2 - pad * 1.5);
      ctx.fillRect(w / 2 + pad * 0.5, h / 2 + pad * 0.5, w / 2 - pad * 1.5, h / 2 - pad * 1.5);
      ctx.strokeStyle = 'rgba(255,240,210,0.12)';
      ctx.lineWidth = 3;
      ctx.strokeRect(pad, pad, w / 2 - pad * 1.5, h / 2 - pad * 1.5);
    } else {
      // モダン建築の吸音システム天井タイル（60cmグリッド）
      ctx.fillStyle = '#2f394a';
      ctx.fillRect(0, 0, w, h);
      drawSoftMottle(ctx, w, h, 30, 24, 90, 0.035, 0.035, r);
      const step = w / 4;
      ctx.strokeStyle = 'rgba(12, 17, 26, 0.52)';
      ctx.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(w, i * step); ctx.stroke();
      }
      drawMicroGrain(ctx, w, h, 2000, 0.03, r);
    }
  });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.84,
    metalness: 0.08,
    envMapIntensity: 0.5,
  });
}

// 3D人物の衣服・頭髪・肌を近距離カメラでリアルに見せるマイクロPBRテクスチャ群
export function clothNormalTex() {
  return heightToNormalTex('cloth_weave_nrm_v5', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? '#a8a8a8' : '#5c5c5c';
      ctx.fillRect(0, y, w, 2);
    }
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 2, h);
    }
  }, 1.65, [16, 16]);
}

export function hairNormalTex() {
  return heightToNormalTex('hair_strand_nrm_v5', 128, 128, (ctx, w, h) => {
    const r = rng(8821);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = r() * w;
      ctx.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (r() - 0.5) * 8, h * 0.33, x + (r() - 0.5) * 8, h * 0.66, x, h);
      ctx.stroke();
    }
  }, 2.1, [10, 10]);
}

export function skinRoughTex() {
  return makeCanvasTex('skin_rgh_v5', 128, 128, (ctx, w, h) => {
    const r = rng(5193);
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(0, 0, w, h);
    drawSoftMottle(ctx, w, h, 24, 10, 34, 0.08, 0.08, r);
    drawMicroGrain(ctx, w, h, 900, 0.045, r);
  }, { repeat: [8, 8], srgb: false });
}

// 屋外広場の並木をリアルな紅葉枝葉クラスターで描画するアルファ抜きテクスチャ
export function autumnFoliageTex(variant = 0) {
  return makeCanvasTex(`autumn_foliage_v14_${variant}`, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const r = rng(7319 + variant * 409);
    // 細枝のシルエット
    ctx.strokeStyle = '#2d1e15';
    ctx.lineCap = 'round';
    for (let b = 0; b < 7; b++) {
      ctx.lineWidth = 2.6 - b * 0.22;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + (r() - 0.5) * 26, h * 0.88);
      ctx.quadraticCurveTo(w * (0.25 + r() * 0.5), h * (0.45 + r() * 0.2), w * (0.12 + r() * 0.76), h * (0.10 + r() * 0.42));
      ctx.stroke();
    }
    const palettes = [
      ['#8c3119', '#b84b21', '#d97228', '#e69b35', '#6e2514'],
      ['#782b18', '#a8431f', '#cc6b24', '#de8d2f', '#593318'],
      ['#234a31', '#2f6340', '#467d52', '#1b3b26', '#637a3a'],
    ];
    const pal = palettes[variant % palettes.length];
    // 170枚の立体的な重なり葉を描画（奥は暗く、手前は陽光を浴びて明るく）
    for (let i = 0; i < 175; i++) {
      const ang = r() * Math.PI * 2;
      const rad = Math.pow(r(), 0.62) * (w * 0.43);
      const lx = w * 0.5 + Math.cos(ang) * rad;
      const ly = h * 0.48 + Math.sin(ang) * rad * 0.90;
      const lw = 11 + r() * 14;
      const lh = 7 + r() * 9;
      const rot = r() * Math.PI * 2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = pal[(i + Math.floor(r() * pal.length)) % pal.length];
      ctx.beginPath();
      ctx.moveTo(-lw * 0.5, 0);
      ctx.quadraticCurveTo(0, -lh * 0.75, lw * 0.55, 0);
      ctx.quadraticCurveTo(0, lh * 0.75, -lw * 0.5, 0);
      ctx.fill();
      if (i > 95) {
        ctx.strokeStyle = 'rgba(255, 224, 165, 0.24)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-lw * 0.35, 0);
        ctx.lineTo(lw * 0.38, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  });
}

// 家具天板・会議テーブル・カウンター用の滑らかなウォルナット木目＋法線マップ
export function woodMaterial(hex = '#7a5942') {
  const seed = hex.charCodeAt(1) * 997 + hex.charCodeAt(3) * 37;
  const map = makeCanvasTex(`wood_3d_v5_${hex}`, 256, 256, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);
    drawSoftMottle(ctx, w, h, 24, 24, 80, 0.05, 0.06, r);
    for (let y = 0; y < h; y += 3) {
      ctx.strokeStyle = y % 6 === 0 ? 'rgba(20, 10, 4, 0.16)' : 'rgba(255, 224, 190, 0.06)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (r() - 0.5) * 7, w * 0.7, y + (r() - 0.5) * 7, w, y);
      ctx.stroke();
    }
  });
  const normalMap = heightToNormalTex(`wood_nrm_v5_${hex}`, 256, 256, (ctx, w, h) => {
    const r = rng(seed + 11);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.strokeStyle = y % 6 === 0 ? '#686868' : '#969696';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (r() - 0.5) * 6, w * 0.7, y + (r() - 0.5) * 6, w, y);
      ctx.stroke();
    }
  }, 1.3);
  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughness: 0.30,
    metalness: 0.08,
    envMapIntensity: 1.05,
  });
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
      ctx.fillStyle = '#09101c';
      for (let x = 26; x < w - 78; x += 10) ctx.fillRect(x, y + 6, 5, 14);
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

// 2012年トロント大学地下室専用：AlexNet (ILSVRC-2012 Top-5 Error 15.4%) リアル学習モニター表示
export function alexnetScreenTex(variant = 0) {
  return makeCanvasTex(`alexnet_scr_v5_${variant}`, 320, 200, (ctx, w, h) => {
    ctx.fillStyle = '#07111c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14263b';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = '#9bd4ff';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(variant % 2 === 0 ? 'cuda-convnet // ILSVRC-2012 [GPU0+GPU1]' : 'nvidia-smi // GTX 580 x2 (87C) Dropout=0.5', 10, 15);

    if (variant % 2 === 0) {
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.16)';
      ctx.lineWidth = 1;
      for (let x = 32; x < w - 12; x += 28) { ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x, h - 24); ctx.stroke(); }
      for (let y = 36; y < h - 20; y += 24) { ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(w - 12, y); ctx.stroke(); }
      // 26.2% 従来壁（赤破線）
      ctx.strokeStyle = '#ff6b5e';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(30, 82); ctx.lineTo(w - 16, 82); ctx.stroke();
      ctx.setLineDash([]);
      // 15.4% AlexNet 急降下カーブ（シアン発光）
      ctx.strokeStyle = '#5ce1ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(32, 42);
      ctx.bezierCurveTo(96, 56, 148, 134, w - 18, 154);
      ctx.stroke();
      ctx.fillStyle = '#ffd479';
      ctx.font = '700 20px "IBM Plex Mono", monospace';
      ctx.fillText('ERR: 15.4%', w - 134, 54);
    } else {
      const lines = [
        'Epoch 89/90 | lr=0.0001 | mom=0.9',
        'GPU0: GeForce GTX 580 3GB [84C 99%]',
        'GPU1: GeForce GTX 580 3GB [87C 99%]',
        'Layer5->FC6 Dropout(p=0.50) ACTIVE',
        'Val Top-5 Error: 0.1538  <-- NEW BEST',
        'SIFT+Fisher Baseline: 0.2617 (-10.8%)',
      ];
      lines.forEach((ln, i) => {
        ctx.fillStyle = i === 4 ? '#68f2a2' : i >= 1 && i <= 2 ? '#ffd479' : '#c2e4ff';
        ctx.font = '500 12px "IBM Plex Mono", monospace';
        ctx.fillText(ln, 12, 44 + i * 24);
      });
    }
  });
}

// 机ごとに異なる4種の高精細ディスプレイ表示
export function monitorScreenTex(accent = '#56d0ff', variant = 0) {
  const v = ((variant % 4) + 4) % 4;
  return makeCanvasTex(`mon3d_v3_${accent}_${v}`, 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#09182b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#122640';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = '#f06256'; ctx.beginPath(); ctx.arc(12, 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3ae4e'; ctx.beginPath(); ctx.arc(23, 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#68f2a2'; ctx.beginPath(); ctx.arc(34, 9, 3, 0, Math.PI * 2); ctx.fill();

    if (v === 0) {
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
    ctx.strokeStyle = 'rgba(130, 155, 190, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, h - 12); ctx.stroke(); }
    for (let y = 24; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 12, y); ctx.stroke(); }
    ctx.strokeStyle = '#7e90ad';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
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

export function emblemTex(style = 'wh') {
  return makeCanvasTex(`emb3d_v4_${style}`, 512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#13223b');
    bg.addColorStop(0.5, '#0b1526');
    bg.addColorStop(1, '#162846');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(243, 174, 78, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(76, 194, 238, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, w - 76, h - 76);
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
    ctx.fillStyle = '#f0ece3';
    ctx.font = '700 42px "IBM Plex Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HALCYON', cx, h * 0.80);
    ctx.fillStyle = '#7bd5f5';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText('FRONTIER RESEARCH LABS', cx, h * 0.87);
    for (const [px, py] of [[44, 44], [w - 44, 44], [44, 44], [44, h - 44], [w - 44, h - 44]]) {
      ctx.fillStyle = '#c8d4e6';
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function cardboardTex() {
  return makeCanvasTex('cardboard3d_v4', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c89b6e');
    g.addColorStop(1, '#ae8156');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(90, 56, 28, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(222, 185, 134, 0.72)';
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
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
  return makeCanvasTex('shadow_disc_3d_v5', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 3, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.48, 'rgba(0,0,0,0.32)');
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

// 3.35mフルハイト建築壁用・高精細PBRマテリアル（Sobel法線マップ＋粗さマップ付き）
export function wallMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const isBrick = style === 'wh' || style === 'wh12';
  const isBunker = style === 'annex';
  const map = makeCanvasTex(`wl3d_v5_${style}`, 512, 512, (ctx, w, h) => {
    const r = rng(style.length * 913 + style.charCodeAt(0) * 31);
    ctx.fillStyle = isBrick ? '#332824' : th.wall;
    ctx.fillRect(0, 0, w, h);

    if (isBrick) {
      const rows = 16, cols = 6;
      const bh = h / rows, bw = w / cols;
      const palette = ['#874d39', '#754130', '#945742', '#6a3a2b', '#804835', '#613528'];
      for (let gy = 0; gy < rows; gy++) {
        const off = (gy % 2) ? bw * 0.5 : 0;
        for (let gx = -1; gx <= cols; gx++) {
          const x = gx * bw + off + 2.5;
          const y = gy * bh + 2.5;
          const col = palette[Math.floor(r() * palette.length)];
          const g = ctx.createLinearGradient(x, y, x, y + bh - 5);
          g.addColorStop(0, col);
          g.addColorStop(1, '#4f2b1f');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(x, y, bw - 5, bh - 5, 3);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 220, 190, 0.10)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x + 2, y + 1.2);
          ctx.lineTo(x + bw - 7, y + 1.2);
          ctx.stroke();
        }
      }
      drawSoftMottle(ctx, w, h, 38, 28, 110, 0.04, 0.14, r);
    } else if (isBunker) {
      // 打ち放し地下コンクリート（型枠パネル目地・セパ穴・湿気シミ）
      drawSoftMottle(ctx, w, h, 56, 26, 120, 0.05, 0.12, r);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(2, 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(w / 2 + 2, 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(2, h / 2 + 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(w / 2 + 2, h / 2 + 2, w / 2 - 4, h / 2 - 4);
      ctx.fillStyle = 'rgba(12, 14, 18, 0.55)';
      for (const py of [36, h / 2 - 36, h / 2 + 36, h - 56]) {
        for (const px of [36, w / 2 - 36, w / 2 + 36, w - 36]) {
          ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.14)');
      g.addColorStop(0.55, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawSoftMottle(ctx, w, h, 30, 36, 115, 0.035, 0.045, r);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w / 2, 0, 2.5, h);
      ctx.fillRect(0, h * 0.66, w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(3, 0, 1.5, h);
      ctx.fillRect(w / 2 + 2.5, 0, 1.5, h);
      ctx.fillRect(0, h * 0.66 + 3, w, 1.5);
    }

    // 天井際コーニス陰影＆床際巾木（ベースボード）
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 14, w, 4);
    ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
    ctx.fillRect(0, h - 30, w, 30);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(0, h - 35, w, 5);
    ctx.globalAlpha = 1;
    drawMicroGrain(ctx, w, h, 1400, 0.025, r);
  });

  const normalMap = heightToNormalTex(`wl3d_nrm_v5_${isBrick ? 'brick' : isBunker ? 'bunker' : 'panel'}`, 512, 512, (ctx, w, h) => {
    const r = rng(7741);
    ctx.fillStyle = isBrick ? '#282828' : '#b8b8b8';
    ctx.fillRect(0, 0, w, h);
    if (isBrick) {
      const rows = 16, cols = 6, bh = h / rows, bw = w / cols;
      for (let gy = 0; gy < rows; gy++) {
        const off = (gy % 2) ? bw * 0.5 : 0;
        for (let gx = -1; gx <= cols; gx++) {
          const v = 185 + Math.floor(r() * 45);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(gx * bw + off + 3, gy * bh + 3, bw - 6, bh - 6);
        }
      }
      drawSoftMottle(ctx, w, h, 36, 14, 52, 0.12, 0.12, r);
    } else {
      drawSoftMottle(ctx, w, h, 32, 20, 80, 0.08, 0.08, r);
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w / 2, 0, 3, h);
      ctx.fillRect(0, h * 0.66, w, 3);
    }
  }, isBrick ? 3.2 : 2.0);

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(isBrick ? 0.85 : 0.45, isBrick ? 0.85 : 0.45),
    roughness: isBrick ? 0.80 : isBunker ? 0.74 : 0.56,
    metalness: isBrick ? 0.04 : 0.12,
    envMapIntensity: isBrick ? 0.62 : 0.92,
  });
}

export function dadoMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const map = makeCanvasTex(`dado3d_v5_${style}`, 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, style === 'wh' ? '#382e2b' : th.cap);
    g.addColorStop(0.78, style === 'wh' ? '#27201e' : '#182030');
    g.addColorStop(1, '#0f141e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 12, w, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, 18, w, 3);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(0, h - 38, w, 5);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(6, 9, 15, 0.76)';
    ctx.fillRect(0, h - 33, w, 33);
  });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.22,
    envMapIntensity: 0.95,
  });
}

export function wallPanelTex(style) {
  return wallMaterial(style).map;
}

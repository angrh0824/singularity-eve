// 3D建築ジオラマ用の高精細プロシージャルPBRテクスチャ・スタジオ環境マップ・全17フロア照明テーマ。
// スマホ画面でも一目で空間・家具・人物がくっきり判別できる高コントラスト建築ライティング設計。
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

// 金属・ガラス・大理石が黒つぶれせず美しく反射するためのプロシージャル・スタジオ環境マップ
export function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1b2740);

  // 天井のソフトボックス照明（暖色＋寒色）を周囲に配置して自然なハイライト反射を作る
  const panels = [
    { pos: [0, 10, 0],   rot: [Math.PI / 2, 0, 0],  size: [18, 18], col: 0xd8e6ff },
    { pos: [12, 6, 8],   rot: [0, -Math.PI / 2, 0], size: [12, 8],  col: 0xffd59e },
    { pos: [-12, 6, -6], rot: [0, Math.PI / 2, 0],  size: [12, 8],  col: 0x6fd4f7 },
    { pos: [0, 5, -14],  rot: [0, 0, 0],            size: [22, 8],  col: 0x3b689c },
    { pos: [0, 4, 14],   rot: [0, Math.PI, 0],      size: [20, 7],  col: 0x6a7c9c },
    { pos: [0, -8, 0],   rot: [-Math.PI / 2, 0, 0], size: [22, 22], col: 0x263147 },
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
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// 17種類の舞台テーマ（視認性・立体感・ムードを両立した高コントラスト建築配色）
export const ROOM_THEMES = {
  f38:    { floor: 'carpet',   fCol: '#33425e', fAlt: '#3f5173', wall: '#4a5a78', cap: '#1e273a', trim: '#f3ae4e', rough: 0.78, metal: 0.05, amb: 0xb6ccf0, ambI: 1.55, dir: 0xfff0d9, dirI: 1.45, fog: 0x0d1526, sky: 'city', accent: 0xf3ae4e },
  f22:    { floor: 'labtile',  fCol: '#24344a', fAlt: '#2f4460', wall: '#344763', cap: '#152033', trim: '#56d0ff', rough: 0.36, metal: 0.2,  amb: 0x94c6ea, ambI: 1.4,  dir: 0xd4f0ff, dirI: 1.38, fog: 0x091322, sky: 'city', accent: 0x4cc2ee },
  f14:    { floor: 'carpet',   fCol: '#314261', fAlt: '#3d5278', wall: '#4c5f80', cap: '#1e2940', trim: '#56d0ff', rough: 0.76, metal: 0.06, amb: 0xbad2f5, ambI: 1.6,  dir: 0xe6f2ff, dirI: 1.5,  fog: 0x0d1628, sky: 'city', accent: 0x4cc2ee },
  f9:     { floor: 'labtile',  fCol: '#3b4e6b', fAlt: '#496082', wall: '#556a8a', cap: '#222e42', trim: '#6ee0ff', rough: 0.32, metal: 0.16, amb: 0xd0e4fa, ambI: 1.72, dir: 0xf5fbff, dirI: 1.55, fog: 0x121d30, sky: 'city', accent: 0x4cc2ee },
  f1:     { floor: 'marble',   fCol: '#485366', fAlt: '#63718a', wall: '#4e5a70', cap: '#222a38', trim: '#f5be6b', rough: 0.24, metal: 0.18, amb: 0xcfd7e8, ambI: 1.62, dir: 0xffe8c8, dirI: 1.55, fog: 0x101724, sky: 'city', accent: 0xf3ae4e },
  annex:  { floor: 'concrete', fCol: '#393e47', fAlt: '#484e59', wall: '#4c5059', cap: '#22252b', trim: '#d6a46c', rough: 0.86, metal: 0.05, amb: 0xbda991, ambI: 1.25, dir: 0xffddb0, dirI: 1.25, fog: 0x101115, sky: 'none', accent: 0xffc67d, flicker: true },
  md:     { floor: 'carpet',   fCol: '#31444e', fAlt: '#3e5763', wall: '#445a66', cap: '#1a272e', trim: '#63f09c', rough: 0.72, metal: 0.1,  amb: 0xaad9c8, ambI: 1.55, dir: 0xe2ffec, dirI: 1.45, fog: 0x0b1716, sky: 'city', accent: 0x59db8e },
  tn:     { floor: 'labtile',  fCol: '#344543', fAlt: '#425956', wall: '#4a5d5b', cap: '#1f2928', trim: '#f56e64', rough: 0.4,  metal: 0.16, amb: 0xb8d4cf, ambI: 1.55, dir: 0xf0faf8, dirI: 1.45, fog: 0x0e1818, sky: 'zone', accent: 0xef5d50 },
  tnroof: { floor: 'snow',     fCol: '#69788f', fAlt: '#9fb0c7', wall: '#4f5d70', cap: '#2c3542', trim: '#f56e64', rough: 0.72, metal: 0.05, amb: 0xc2d8f5, ambI: 1.55, dir: 0xedf6ff, dirI: 1.5,  fog: 0x142036, sky: 'zone', accent: 0xf3ae4e, outdoor: true },
  ww:     { floor: 'royal',    fCol: '#32446e', fAlt: '#41588c', wall: '#665b4e', cap: '#2b2620', trim: '#ebd08a', rough: 0.76, metal: 0.08, amb: 0xc9d4ed, ambI: 1.62, dir: 0xfff0d4, dirI: 1.5,  fog: 0x101829, sky: 'dc',   accent: 0x9cb4ff },
  wh:     { floor: 'concrete', fCol: '#4c5059', fAlt: '#5d626e', wall: '#875340', cap: '#3b241c', trim: '#e8a462', rough: 0.82, metal: 0.06, amb: 0xd9cbb8, ambI: 1.68, dir: 0xffebd0, dirI: 1.58, fog: 0x181412, sky: 'city', accent: 0xf3ae4e },
  whroof: { floor: 'concrete', fCol: '#434954', fAlt: '#555d6b', wall: '#5e5854', cap: '#2a2c33', trim: '#f0b269', rough: 0.84, metal: 0.05, amb: 0xb6c6e0, ambI: 1.52, dir: 0xffe4be, dirI: 1.48, fog: 0x131926, sky: 'city', accent: 0xf3ae4e, outdoor: true },
  bj:     { floor: 'wood',     fCol: '#634736', fAlt: '#7a5944', wall: '#614a3d', cap: '#2b1e18', trim: '#f0b167', rough: 0.38, metal: 0.12, amb: 0xdcc4ad, ambI: 1.6,  dir: 0xffe7c4, dirI: 1.5,  fog: 0x1a130f, sky: 'zone', accent: 0xef5d50 },
  hall:   { floor: 'carpet',   fCol: '#242c3d', fAlt: '#313d54', wall: '#313a4d', cap: '#141924', trim: '#63f09c', rough: 0.8,  metal: 0.08, amb: 0x8ea6c4, ambI: 1.32, dir: 0xe6fbff, dirI: 1.4,  fog: 0x0a101c, sky: 'none', accent: 0x59db8e },
  plaza:  { floor: 'stone',    fCol: '#545c6b', fAlt: '#677182', wall: '#475163', cap: '#232936', trim: '#b8c8e0', rough: 0.56, metal: 0.1,  amb: 0xbad0ed, ambI: 1.6,  dir: 0xe2eeff, dirI: 1.52, fog: 0x121b2b, sky: 'city', accent: 0x4cc2ee, outdoor: true },
  gv:     { floor: 'ornate',   fCol: '#633545', fAlt: '#7d4458', wall: '#6b5e50', cap: '#2e2721', trim: '#f0cf84', rough: 0.72, metal: 0.1,  amb: 0xdec9be, ambI: 1.65, dir: 0xfff0d8, dirI: 1.52, fog: 0x1c1216, sky: 'lake', accent: 0xe0bd74 },
  lake:   { floor: 'grass',    fCol: '#3f6942', fAlt: '#518254', wall: '#5c6673', cap: '#2b313b', trim: '#b0c8ff', rough: 0.84, metal: 0.02, amb: 0xc2dcf2, ambI: 1.65, dir: 0xf2faff, dirI: 1.55, fog: 0x132236, sky: 'lake', accent: 0x4cc2ee, outdoor: true },
};

export function floorMaterial(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  const tex = makeCanvasTex(`fl3d_v2_${style}`, 256, 256, (ctx, w, h) => {
    const r = rng(style.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17));
    ctx.fillStyle = th.fCol;
    ctx.fillRect(0, 0, w, h);

    if (th.floor === 'carpet' || th.floor === 'royal' || th.floor === 'ornate') {
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(0, y, w, 2);
      }
      for (let x = 0; x < w; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
        ctx.fillRect(x, 0, 1, h);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      if (th.floor === 'royal') {
        ctx.fillStyle = 'rgba(235, 208, 138, 0.32)';
        for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) {
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (th.floor === 'ornate') {
        ctx.strokeStyle = 'rgba(240, 207, 132, 0.28)';
        ctx.lineWidth = 2;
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
        grad.addColorStop(0, 'rgba(255,255,255,0.07)');
        grad.addColorStop(1, 'rgba(0,0,0,0.05)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx * cw + 2, gy * cw + 2, cw - 4, cw - 4);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.38)';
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
      ctx.strokeStyle = 'rgba(245, 240, 228, 0.22)';
      for (let k = 0; k < 5; k++) {
        ctx.lineWidth = 1.2 + r() * 2;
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
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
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
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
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
        ctx.fillStyle = r() > 0.45 ? th.fAlt : 'rgba(255,255,255,0.12)';
        const sz = 2 + r() * (th.floor === 'snow' ? 14 : 6);
        ctx.fillRect(r() * w, r() * h, sz, sz);
      }
    } else {
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
        ctx.fillRect(r() * w, r() * h, 4 + r() * 14, 4 + r() * 14);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    }

    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: th.rough, metalness: th.metal });
}

export function serverFrontTex() {
  return makeCanvasTex('server_front_3d_v2', 128, 256, (ctx, w, h) => {
    const r = rng(4049);
    ctx.fillStyle = '#152033';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#385073';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    for (let y = 16; y < h - 14; y += 22) {
      ctx.fillStyle = '#1f2e47';
      ctx.fillRect(10, y, w - 20, 16);
      ctx.fillStyle = '#0c1320';
      for (let x = 16; x < w - 42; x += 6) ctx.fillRect(x, y + 4, 3, 8);
      for (let k = 0; k < 4; k++) {
        const v = r();
        ctx.fillStyle = v > 0.65 ? '#5ce1ff' : v > 0.3 ? '#68f2a2' : v > 0.18 ? '#ffbe63' : '#283e59';
        ctx.fillRect(w - 34 + k * 6, y + 5, 4, 6);
      }
    }
  });
}

export function monitorScreenTex(accent = '#56d0ff') {
  return makeCanvasTex(`mon3d_v2_${accent}`, 128, 80, (ctx, w, h) => {
    ctx.fillStyle = '#0b1e33';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.28;
    for (let x = 16; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 16; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, h - 14);
    ctx.quadraticCurveTo(w * 0.65, h - 18, w - 8, 10);
    ctx.stroke();
    ctx.strokeStyle = '#ff6b5e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, h * 0.45);
    ctx.bezierCurveTo(w * 0.45, h * 0.45, w * 0.55, h - 12, w - 8, h - 12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(215, 245, 255, 0.65)';
    for (let i = 0; i < 4; i++) ctx.fillRect(10, 10 + i * 8, 22 + (i * 11) % 28, 3.5);
  });
}

export function whiteboardTex() {
  return makeCanvasTex('wb3d_v2', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#eef3fa';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa8bd';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = '#255280';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(24, 96); ctx.lineTo(24, 24);
    ctx.moveTo(24, 96); ctx.lineTo(126, 96);
    ctx.stroke();
    ctx.strokeStyle = '#1d8ec4';
    ctx.beginPath();
    ctx.moveTo(28, 90); ctx.quadraticCurveTo(84, 84, 120, 28);
    ctx.stroke();
    ctx.strokeStyle = '#d93d36';
    ctx.beginPath();
    ctx.moveTo(28, 56); ctx.lineTo(74, 58); ctx.lineTo(90, 90); ctx.lineTo(120, 90);
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    for (const [x, y] of [[168, 38], [218, 42], [192, 86]]) ctx.strokeRect(x - 16, y - 10, 32, 20);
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

export function wallPanelTex(style) {
  const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
  return makeCanvasTex(`wl3d_v2_${style}`, 128, 128, (ctx, w, h) => {
    const r = rng(style.length * 913 + 7);
    ctx.fillStyle = th.wall;
    ctx.fillRect(0, 0, w, h);
    if (style === 'wh') {
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 ? 16 : 0;
        for (let x = -16; x < w; x += 32) {
          ctx.fillStyle = r() > 0.5 ? '#965c47' : '#7d4a38';
          ctx.fillRect(x + off + 1, y + 1, 30, 14);
        }
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.14)');
      g.addColorStop(0.6, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(w / 2, 0, 1, h);
    }
    // 天井コーブの明るいライン＆床際ベースボード
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = th.trim;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, h - 16, w, 3);
    ctx.globalAlpha = 1;
  });
}

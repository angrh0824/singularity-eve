// マップのドット絵を、コードで描く。
// 見下ろし型（少し斜め上から見る）の約束：
//   ・光は左上から来る。物の上面は明るく、手前の面は暗く、影は右下に落ちる。
//   ・壁は「上面（天板）」と「手前の面」に分ける。下に床がある壁だけ、手前の面が見える。
//   ・横や縦に続く家具（机、窓、サーバー、会議机など）は、となりに同じものがあるかで端の描き方を変え、ひと続きに見せる。
//   ・同じ床が並んでも模様がくり返して見えないよう、床には4通りの描き方を用意して、場所で選ぶ。
// 絵は必要になったときに作る（階を読み込むとき）。キーの名前が同じなら、二度は作らない。
import { TILE } from './maps.js';

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  t.refresh();
  return key;
}

// 毎回同じ模様になる乱数
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
// 位置から決まる数（同じ位置なら、いつも同じ）
const hash = n => { let x = (n | 0) * 374761393; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0); };
const strSeed = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const px = (ctx, c, x, y) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };

// 色を明るく（k>0）・暗く（k<0）する
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join('');
}
// 細かいざらつき。base の上に、少し明るい点と暗い点を散らす
function grain(ctx, x0, y0, w, h, base, amt, density, r) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const v = r();
      if (v < density / 2) px(ctx, shade(base, amt), x, y);
      else if (v < density) px(ctx, shade(base, -amt), x, y);
    }
  }
}
// 右下に落ちる影（家具の下）
function dropShadow(ctx, x, y, w, h, a = 0.3) {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.fillRect(x + 2, y + 2, w, h);
}

/* ================= 床 ================= */

const FLOOR = {
  f38: { kind: 'carpet', base: '#28324a', alt: '#303b56', pat: 'weave' },
  f22: { kind: 'tile', base: '#1d2430', alt: '#232b39', grout: '#121821' },
  f14: { kind: 'carpet', base: '#27314a', alt: '#2f3a55', pat: 'loop' },
  f9: { kind: 'tile', base: '#313d52', alt: '#38455c', grout: '#232c3b' },
  f1: { kind: 'marble', base: '#3a414c', alt: '#454d59', vein: '#57606f' },
  annex: { kind: 'concrete', base: '#26282d', alt: '#2e3036', stain: '#1d1f23' },
  md: { kind: 'carpet', base: '#343d4c', alt: '#3c4656', pat: 'loop' },
  tn: { kind: 'tile', base: '#29312f', alt: '#2f3836', grout: '#1e2524' },
  tnroof: { kind: 'snow', base: '#4a515d', alt: '#58606c', snow: '#9ea8b6' },
  ww: { kind: 'carpet', base: '#2a3554', alt: '#323e60', pat: 'gold', dot: '#9a8550' },
  wh: { kind: 'concrete', base: '#3b3c40', alt: '#444549', stain: '#323337', seam: true },
  whroof: { kind: 'gravel', base: '#2c2d31', alt: '#3a3b40' },
  bj: { kind: 'wood', base: '#3d3128', alt: '#47392e', line: '#29201a' },
  hall: { kind: 'carpet', base: '#191c23', alt: '#1f232c', pat: 'loop' },
  plaza: { kind: 'stone', base: '#4a4d53', alt: '#55585e', line: '#383b40' },
  gv: { kind: 'carpet', base: '#45252c', alt: '#52303a', pat: 'ornate', dot: '#7a4a3a' },
  lake: { kind: 'grass', base: '#395536', alt: '#456540' },
};

function drawFloor(ctx, style, v) {
  const p = FLOOR[style];
  const r = rng(strSeed(style) + v * 977);
  rect(ctx, p.base, 0, 0, TILE, TILE);
  switch (p.kind) {
    case 'carpet': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.06, 0.32, r);
      if (p.pat === 'weave') {
        for (let y = 0; y < TILE; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < TILE; x += 4) px(ctx, p.alt, x, y);
      } else if (p.pat === 'loop') {
        for (let y = 2; y < TILE; y += 8) for (let x = (y / 8) % 2 ? 6 : 2; x < TILE; x += 8) rect(ctx, p.alt, x, y, 2, 2);
      } else if (p.pat === 'gold') {
        for (let y = 3; y < TILE; y += 8) for (let x = (y / 8) % 2 ? 7 : 3; x < TILE; x += 8) { px(ctx, p.dot, x, y); px(ctx, shade(p.dot, -0.3), x + 1, y + 1); }
      } else if (p.pat === 'ornate') {
        for (const [cx, cy] of [[8, 8], [24, 24]]) {
          ctx.fillStyle = p.dot;
          for (let i = -3; i <= 3; i++) { ctx.fillRect(cx + i, cy - (3 - Math.abs(i)), 1, 1); ctx.fillRect(cx + i, cy + (3 - Math.abs(i)), 1, 1); }
          px(ctx, shade(p.dot, 0.25), cx, cy);
        }
      }
      break;
    }
    case 'tile': {
      for (const [sx, sy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
        const t = shade(p.base, (r() - 0.5) * 0.08);
        rect(ctx, t, sx, sy, 16, 16);
        grain(ctx, sx, sy, 16, 16, t, 0.04, 0.12, r);
        px(ctx, shade(t, 0.12), sx + 1, sy + 1);
        rect(ctx, p.grout, sx, sy, 16, 1);
        rect(ctx, p.grout, sx, sy, 1, 16);
      }
      // 照り返し
      if (v === 1) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(6, 4, 10, 2); }
      break;
    }
    case 'marble': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.04, 0.2, r);
      for (let k = 0; k < 2; k++) {
        let y = Math.floor(r() * TILE);
        const slope = (r() - 0.5) * 0.9;
        for (let x = 0; x < TILE; x++) {
          y += slope + (r() - 0.5) * 1.2;
          px(ctx, k ? p.alt : p.vein, x, ((Math.round(y) % TILE) + TILE) % TILE);
        }
      }
      rect(ctx, shade(p.base, -0.25), 0, 0, TILE, 1);
      rect(ctx, shade(p.base, -0.25), 0, 0, 1, TILE);
      break;
    }
    case 'concrete': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.07, 0.3, r);
      // しみ
      ctx.fillStyle = p.stain;
      const sx = Math.floor(r() * 24), sy = Math.floor(r() * 24);
      for (let i = 0; i < 18; i++) ctx.fillRect(sx + Math.floor(r() * 8), sy + Math.floor(r() * 6), 1, 1);
      if (p.seam) rect(ctx, shade(p.base, -0.22), 0, 0, TILE, 1);
      if (v === 0) {
        // 細いひび
        ctx.fillStyle = shade(p.base, -0.3);
        let x = 6 + Math.floor(r() * 20);
        for (let y = 3; y < 22; y++) { if (r() < 0.5) x += r() < 0.5 ? -1 : 1; ctx.fillRect(x, y, 1, 1); }
      }
      break;
    }
    case 'wood': {
      for (let y = 0; y < TILE; y += 8) {
        const t = shade(p.base, (r() - 0.5) * 0.14);
        rect(ctx, t, 0, y, TILE, 8);
        // 木目
        for (let g = 0; g < 2; g++) {
          const gy = y + 2 + Math.floor(r() * 4);
          for (let x = 0; x < TILE; x++) if (r() < 0.7) px(ctx, shade(t, -0.12), x, gy);
        }
        rect(ctx, p.line, 0, y + 7, TILE, 1);
        rect(ctx, shade(t, 0.1), 0, y, TILE, 1);
        const cut = Math.floor(r() * 28) + 2;
        rect(ctx, p.line, cut, y, 1, 7);
      }
      break;
    }
    case 'stone': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.06, 0.25, r);
      const off = v % 2 ? 8 : 0;
      ctx.fillStyle = p.line;
      ctx.fillRect(0, 0, TILE, 1);
      ctx.fillRect(0, 16, TILE, 1);
      ctx.fillRect((off + 12) % TILE, 0, 1, 16);
      ctx.fillRect((off + 28) % TILE, 0, 1, 16);
      ctx.fillRect((off + 4) % TILE, 16, 1, 16);
      ctx.fillRect((off + 20) % TILE, 16, 1, 16);
      break;
    }
    case 'grass': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.12, 0.45, r);
      for (let i = 0; i < 10; i++) {
        const x = Math.floor(r() * TILE), y = Math.floor(r() * (TILE - 3));
        px(ctx, p.alt, x, y); px(ctx, p.alt, x, y + 1); px(ctx, shade(p.alt, 0.2), x, y);
      }
      break;
    }
    case 'gravel': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.25, 0.6, r);
      break;
    }
    case 'snow': {
      grain(ctx, 0, 0, TILE, TILE, p.base, 0.06, 0.25, r);
      ctx.fillStyle = p.snow;
      for (let b = 0; b < 3; b++) {
        const cx = Math.floor(r() * TILE), cy = Math.floor(r() * TILE), rad = 2 + Math.floor(r() * 3);
        for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad && r() < 0.8) ctx.fillRect((cx + x + TILE) % TILE, (cy + y + TILE) % TILE, 1, 1);
      }
      break;
    }
  }
}

/* ================= 壁 ================= */

// 壁の種類ごとの色。cap は上面、face は手前の面、base は幅木
const WALLK = {
  '': { cap: '#090d16', rim: '#4a5a80', face: '#2c3754', face2: '#232d47', base: '#131927', mold: '#3c4a6c' },
  annex: { cap: '#16171b', rim: '#3e4148', face: '#34373d', face2: '#2c2f35', base: '#1e2024', mold: '#40434a' },
  md: { cap: '#1d222c', rim: '#6c7891', face: '#4a5568', face2: '#424c5e', base: '#2a313e', mold: '#5a6680', accent: '#6fdc8c' },
  tn: { cap: '#1a1d21', rim: '#4b525a', face: '#3a3f45', face2: '#33383e', base: '#23272b', mold: '#464c53' },
  ww: { cap: '#4a4436', rim: '#d8d0ba', face: '#b9b09a', face2: '#aca38c', base: '#45322a', mold: '#d2cab4', wains: '#6b4f3a' },
  wh: { cap: '#33201a', rim: '#7c4a3c', face: '#6a3c30', face2: '#4c2a22', base: '#2e1c17', mold: '#7c4a3c', brick: true },
  bj: { cap: '#262d2a', rim: '#6b7872', face: '#4f5a55', face2: '#47514c', base: '#2b322f', mold: '#5f6b65' },
  hall: { cap: '#090b0f', rim: '#262b35', face: '#14171d', face2: '#101318', base: '#0b0d11', mold: '#1e222b', accent: '#6fdc8c' },
  plaza: { cap: '#111924', rim: '#45608a', face: '#1d2a3e', face2: '#2b3d58', base: '#141c2a', mold: '#2b3d58', glass: true },
  gv: { cap: '#5e533f', rim: '#e0d4b6', face: '#cbbf9f', face2: '#bfb291', base: '#3e281c', mold: '#d8ccae', wains: '#5a3a28' },
  lake: { cap: '#22391f', rim: '#4f8046', face: '#2c4a2a', face2: '#3b6136', base: '#1c321b', mold: '#3b6136', hedge: true },
};
export const WALL_OF = { annex: 'annex', md: 'md', tn: 'tn', tnroof: 'tn', ww: 'ww', wh: 'wh', whroof: 'wh', bj: 'bj', hall: 'hall', plaza: 'plaza', gv: 'gv', lake: 'lake' };

const CAP_H = 6;     // 手前の面の上にのぞく、上面の高さ
const FACE_Y = 7;    // 手前の面が始まる高さ
const BASE_Y = 27;   // 幅木

// 上面（天板）。bits：となりが壁でない向きに縁を描く（1=上 2=右 4=下 8=左）
function drawWallTop(ctx, kind, bits) {
  const k = WALLK[kind];
  const r = rng(strSeed(kind) + bits * 31);
  rect(ctx, k.cap, 0, 0, TILE, TILE);
  if (k.hedge) {
    grain(ctx, 0, 0, TILE, TILE, k.cap, 0.25, 0.55, r);
    for (let i = 0; i < 14; i++) rect(ctx, k.face2, Math.floor(r() * 30), Math.floor(r() * 30), 2, 2);
  } else grain(ctx, 0, 0, TILE, TILE, k.cap, 0.05, 0.15, r);
  const edge = shade(k.cap, -0.35);
  if (bits & 1) { rect(ctx, k.rim, 0, 0, TILE, 1); rect(ctx, edge, 0, 1, TILE, 1); }
  if (bits & 2) { rect(ctx, k.rim, TILE - 1, 0, 1, TILE); rect(ctx, edge, TILE - 2, 0, 1, TILE); }
  if (bits & 4) { rect(ctx, k.rim, 0, TILE - 1, TILE, 1); }
  if (bits & 8) { rect(ctx, k.rim, 0, 0, 1, TILE); rect(ctx, edge, 1, 0, 1, TILE); }
}

// 手前の面（下に床がある壁）。上の6段は上面、その下が壁の面、いちばん下が幅木
function drawWallFront(ctx, kind, gx) {
  const k = WALLK[kind];
  const r = rng(strSeed(kind) + gx * 13);
  rect(ctx, k.cap, 0, 0, TILE, CAP_H);
  rect(ctx, k.rim, 0, CAP_H - 1, TILE, 1);
  rect(ctx, k.mold, 0, CAP_H, TILE, 1);
  rect(ctx, k.face, 0, FACE_Y, TILE, BASE_Y - FACE_Y);
  if (k.brick) {
    for (let y = FACE_Y; y < BASE_Y; y += 5) {
      rect(ctx, k.face2, 0, y, TILE, 1);
      for (let x = ((y - FACE_Y) / 5) % 2 ? 4 : 12; x < TILE; x += 16) rect(ctx, k.face2, x, y, 1, 5);
      for (let x = 0; x < TILE; x += 4) if (r() < 0.25) rect(ctx, shade(k.face, (r() - 0.5) * 0.25), x, y + 1, 3, 3);
    }
  } else if (k.glass) {
    for (const x0 of [1, 17]) {
      rect(ctx, k.face2, x0, FACE_Y + 1, 14, BASE_Y - FACE_Y - 2);
      ctx.fillStyle = 'rgba(140,180,230,0.18)';
      for (let i = 0; i < 8; i++) ctx.fillRect(x0 + 2 + i, FACE_Y + 3 + i * 2, 2, 1);
    }
  } else if (k.hedge) {
    grain(ctx, 0, FACE_Y, TILE, BASE_Y - FACE_Y, k.face, 0.3, 0.6, r);
    for (let i = 0; i < 16; i++) rect(ctx, k.face2, Math.floor(r() * 30), FACE_Y + Math.floor(r() * 18), 2, 2);
  } else {
    grain(ctx, 0, FACE_Y, TILE, BASE_Y - FACE_Y, k.face, 0.03, 0.18, r);
    // 上のほうを少し明るく（天井の明かりが当たる）
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, FACE_Y, TILE, 4);
    if (kind === '' || kind === 'md' || kind === 'bj') { rect(ctx, k.face2, 0, FACE_Y, 1, BASE_Y - FACE_Y); rect(ctx, k.face2, 16, FACE_Y, 1, BASE_Y - FACE_Y); }
    if (kind === 'annex') { rect(ctx, '#4a4038', 0, 11, TILE, 2); rect(ctx, '#5a4e44', 0, 11, TILE, 1); if (gx % 3 === 0) rect(ctx, '#3a322c', 10, 13, 2, 14); }
    if (kind === 'tn') { for (const [x, y] of [[7, 11], [23, 11], [7, 21], [23, 21]]) px(ctx, k.face2, x, y); rect(ctx, k.face2, 0, 16, TILE, 1); }
    if (k.wains) {
      rect(ctx, k.wains, 0, 17, TILE, BASE_Y - 17);
      rect(ctx, shade(k.wains, 0.25), 0, 17, TILE, 1);
      rect(ctx, shade(k.wains, -0.2), 0, 22, TILE, 1);
      if (kind === 'gv') for (let x = 3; x < TILE; x += 8) rect(ctx, k.face2, x, FACE_Y, 1, 10);
    }
    if (k.accent) rect(ctx, k.accent, 0, kind === 'hall' ? 22 : 10, TILE, 1);
  }
  rect(ctx, k.base, 0, BASE_Y, TILE, TILE - BASE_Y);
  rect(ctx, shade(k.base, 0.25), 0, BASE_Y, TILE, 1);
}

// 夜景（窓の外）。位置 gx（左から何ピクセル目か）で決まるので、窓が並ぶとひと続きの街になる
function skyline(ctx, gx0, y0, y1, day) {
  for (let x = 0; x < TILE; x++) {
    const gx = gx0 + x;
    const bi = Math.floor(gx / 7);
    const hb = 4 + (hash(bi) % 11) + (hash(bi * 7) % 9 === 0 ? 6 : 0);
    const top = y1 - hb;
    const col = day ? (bi % 2 ? '#7d96aa' : '#8aa2b5') : (bi % 2 ? '#0c1527' : '#101a2e');
    for (let y = Math.max(y0, top); y < y1; y++) {
      px(ctx, col, x, y);
      if (!day && gx % 2 === 0 && (y - top) % 3 === 1 && hash(gx * 31 + y * 17) % 7 === 0) px(ctx, hash(gx + y) % 5 ? '#f1a646' : '#e8e4da', x, y);
      if (day && gx % 2 === 0 && (y - top) % 3 === 1 && hash(gx * 13 + y) % 4 === 0) px(ctx, '#b5c8d6', x, y);
    }
    // 遠くの塔の、青い灯り（夜だけ）
    if (!day && hash(bi * 7) % 9 === 0 && gx % 7 < 5) px(ctx, '#45b4df', x, Math.max(y0, top));
  }
}

function drawWindow(ctx, kind, gx, nl, nr, day) {
  drawWallFront(ctx, kind, gx);
  const k = WALLK[kind];
  const frame = shade(k.face, -0.25);
  const y0 = FACE_Y + 1, y1 = BASE_Y - 2;
  // 空
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0);
    rect(ctx, day ? shade('#9ebbd0', 0.25 - t * 0.25) : shade('#0b1426', t * 0.12), 0, y, TILE, 1);
  }
  skyline(ctx, gx, y0 + 4, y1, day);
  // 雨のすじと、ガラスの照り返し（夜）／光（昼）
  if (!day) {
    ctx.fillStyle = 'rgba(190,215,250,0.16)';
    const r = rng(gx + 5);
    for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 30), y = y0 + Math.floor(r() * 10); ctx.fillRect(x, y, 1, 4 + Math.floor(r() * 5)); }
  }
  ctx.fillStyle = day ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 6; i++) ctx.fillRect(((gx + i * 2) % 40) - 4 + i, y0 + i * 3, 3, 2);
  // 枠：となりも窓なら、縦の桟は2マスに1本
  rect(ctx, frame, 0, y0 - 1, TILE, 1);
  rect(ctx, shade(k.mold, 0.1), 0, y1, TILE, 2);       // 窓台
  if (!nl) rect(ctx, frame, 0, y0 - 1, 2, y1 - y0 + 1);
  else if ((gx / TILE) % 2 === 0) rect(ctx, frame, 0, y0, 1, y1 - y0);
  if (!nr) rect(ctx, frame, TILE - 2, y0 - 1, 2, y1 - y0 + 1);
}

function drawElevator(ctx, kind, gx, nl, nr) {
  drawWallFront(ctx, kind, gx);
  const metal = '#4a5263';
  rect(ctx, '#232937', 0, FACE_Y + 1, TILE, BASE_Y - FACE_Y - 1);
  const x0 = nl ? 0 : 3, x1 = nr ? TILE : TILE - 3;
  rect(ctx, metal, x0, FACE_Y + 3, x1 - x0, BASE_Y - FACE_Y - 3);
  for (let x = x0 + 2; x < x1; x += 5) rect(ctx, shade(metal, 0.12), x, FACE_Y + 4, 1, BASE_Y - FACE_Y - 5);
  // 扉の合わせ目
  if (!nl && nr) rect(ctx, '#11151d', TILE - 1, FACE_Y + 3, 1, BASE_Y - FACE_Y - 3);
  if (nl && !nr) rect(ctx, '#11151d', 0, FACE_Y + 3, 1, BASE_Y - FACE_Y - 3);
  // 階数の表示
  if (!nl) { rect(ctx, '#0b0e13', x0 + 1, FACE_Y - 4, 12, 4); rect(ctx, '#f1a646', x0 + 3, FACE_Y - 3, 2, 2); rect(ctx, '#f1a646', x0 + 6, FACE_Y - 3, 3, 2); }
  if (!nr) { rect(ctx, '#2a303d', TILE - 6, 14, 3, 6); px(ctx, '#f1a646', TILE - 5, 16); }
}

function drawBoard(ctx, kind, gx, nl, nr) {
  drawWallFront(ctx, kind, gx);
  const x0 = nl ? 0 : 2, x1 = nr ? TILE : TILE - 2;
  rect(ctx, '#9aa3b2', x0, FACE_Y + 1, x1 - x0, 18);
  rect(ctx, '#e3e7ee', x0 + (nl ? 0 : 1), FACE_Y + 2, x1 - x0 - (nl ? 0 : 1) - (nr ? 0 : 1), 15);
  const r = rng(gx * 7 + 3);
  const inks = ['#2f6fd0', '#d0503f', '#28344f'];
  const mode = hash(Math.floor(gx / TILE)) % 3;
  if (mode === 0) for (let i = 0; i < 4; i++) { ctx.fillStyle = inks[i % 3]; ctx.fillRect(2 + Math.floor(r() * 6), FACE_Y + 4 + i * 3, 6 + Math.floor(r() * 16), 1); }
  else if (mode === 1) {
    // 右肩上がりのグラフ
    ctx.fillStyle = inks[0];
    let y = FACE_Y + 14;
    for (let x = 2; x < 30; x++) { if (r() < 0.45) y -= 1; if (y < FACE_Y + 4) y = FACE_Y + 4; ctx.fillRect(x, y, 1, 1); }
    rect(ctx, inks[2], 2, FACE_Y + 15, 28, 1);
  } else {
    // 四角と矢印の図
    ctx.strokeStyle = inks[2]; ctx.lineWidth = 1;
    ctx.strokeRect(3.5, FACE_Y + 4.5, 9, 6); ctx.strokeRect(19.5, FACE_Y + 7.5, 9, 6);
    rect(ctx, inks[1], 13, FACE_Y + 9, 6, 1);
  }
  rect(ctx, '#6c7584', x0, FACE_Y + 18, x1 - x0, 2);   // マーカーの受け
}

function drawTv(ctx, kind, gx, nl, nr) {
  drawWallFront(ctx, kind, gx);
  const x0 = nl ? 0 : 2, x1 = nr ? TILE : TILE - 2;
  rect(ctx, '#07090d', x0, FACE_Y + 1, x1 - x0, 18);
  if (kind === 'hall') {
    // 発表会場の大画面：メリディアンの緑
    for (let y = FACE_Y + 2; y < FACE_Y + 18; y++) rect(ctx, shade('#1f6b44', -((y - FACE_Y) / 20) * 0.6), x0 + 1, y, x1 - x0 - 2, 1);
    if ((gx / TILE) % 4 === 1) { rect(ctx, '#6fdc8c', 6, FACE_Y + 8, 20, 2); rect(ctx, '#bff5cf', 10, FACE_Y + 12, 12, 1); }
    return;
  }
  rect(ctx, '#123049', x0 + 1, FACE_Y + 2, x1 - x0 - 2, 16);
  rect(ctx, '#1d4766', x0 + 1, FACE_Y + 2, x1 - x0 - 2, 3);
  // ニュースの帯
  rect(ctx, '#f1a646', x0 + 1, FACE_Y + 13, x1 - x0 - 2, 3);
  rect(ctx, '#ffd59a', x0 + 3, FACE_Y + 14, 10, 1);
  if (!nl) { rect(ctx, '#e7796c', x0 + 3, FACE_Y + 4, 2, 2); rect(ctx, '#e8e4da', x0 + 4, FACE_Y + 8, 10, 3); }
  else rect(ctx, '#2b5d80', 4, FACE_Y + 7, 16, 4);
}

function drawMonitors(ctx, kind, gx) {
  drawWallFront(ctx, kind, gx);
  const r = rng(gx + 3);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = 2 + i * 15, y = FACE_Y + 1 + j * 9;
    rect(ctx, '#0b0e13', x, y, 13, 8);
    rect(ctx, '#1b3344', x + 1, y + 1, 11, 6);
    rect(ctx, '#284a5e', x + 1, y + 5, 11, 2);   // 廊下の床
    if (r() < 0.55) rect(ctx, '#d9e2ea', x + 3 + Math.floor(r() * 6), y + 2, 1, 4);   // 人影
    px(ctx, '#e7796c', x + 11, y + 1);
  }
}

function drawPoster(ctx, kind, gx, logo) {
  drawWallFront(ctx, kind, gx);
  if (logo) {
    // ハルシオンのロゴ（カワセミ）
    ctx.fillStyle = '#45b4df';
    ctx.beginPath(); ctx.ellipse(14, 15, 8, 4.5, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f1a646';
    ctx.beginPath(); ctx.ellipse(13, 18, 5, 2.5, -0.35, 0, Math.PI * 2); ctx.fill();
    rect(ctx, '#e8e4da', 21, 11, 7, 2);
    rect(ctx, '#0b0e13', 18, 12, 2, 2);
    return;
  }
  rect(ctx, '#0b0e13', 7, FACE_Y + 1, 18, 18);
  rect(ctx, '#e8e4da', 8, FACE_Y + 2, 16, 16);
  for (let y = 0; y < 9; y++) rect(ctx, shade('#2f6f98', -y * 0.04), 9, FACE_Y + 3 + y, 14, 1);
  ctx.fillStyle = '#f1a646';
  ctx.beginPath(); ctx.ellipse(16, FACE_Y + 8, 4, 2.2, -0.3, 0, Math.PI * 2); ctx.fill();
  rect(ctx, '#2a3550', 9, FACE_Y + 13, 14, 1);
  rect(ctx, '#2a3550', 9, FACE_Y + 15, 9, 1);
}

function drawFusebox(ctx, kind, gx) {
  drawWallFront(ctx, kind, gx);
  rect(ctx, '#4a4f58', 8, FACE_Y, 16, 18);
  rect(ctx, '#2a2c31', 10, FACE_Y + 2, 12, 14);
  for (let y = FACE_Y + 4; y < FACE_Y + 14; y += 3) rect(ctx, '#8c95a9', 12, y, 8, 2);
  rect(ctx, '#e7796c', 21, FACE_Y + 1, 2, 2);
}

function drawAssistant(ctx, kind, gx) {
  drawWallFront(ctx, kind, gx);
  rect(ctx, '#2a303d', 11, FACE_Y + 4, 10, 10);
  rect(ctx, '#3b4354', 12, FACE_Y + 5, 8, 8);
  rect(ctx, '#6fdc8c', 15, FACE_Y + 8, 2, 2);
}

// 縦の壁の途中にかかった物（上から見ると、壁の上面と、床側の小さなへりだけ見える）
function drawSideMount(ctx, kind, bits, color) {
  drawWallTop(ctx, kind, bits);
  if (bits & 8) rect(ctx, color, 0, 8, 3, 14);
  if (bits & 2) rect(ctx, color, TILE - 3, 8, 3, 14);
}

/* ================= 家具（床の上に重ねる。背景は透明） ================= */

// 場所ごとの、机やソファの色
const MAT = {
  desk: { f38: ['#5a5466', '#38343f'], f14: ['#4a5264', '#2e3440'], f9: ['#c8cdd6', '#8e96a5'], md: ['#d6dbe3', '#9aa2b0'], ww: ['#5b3f2c', '#3e2a1d'], gv: ['#6b4a32', '#4a3222'], bj: ['#5a4232', '#3d2c20'], wh: ['#9a7b55', '#6e5536'], tn: ['#4a5258', '#343a3f'], annex: ['#4a4c50', '#333438'] },
  sofa: { ww: '#6b3a2e', gv: '#7a5a3a', bj: '#4a3a2e', md: '#4a5a6a', wh: '#5a4a3a', tn: '#3f4a4a', plaza: '#6b5038', lake: '#6b5038', f1: '#3a4766', hall: '#2a2f3a' },
  chair: { ww: '#4a2f22', gv: '#5a3a26', bj: '#3a2c22', md: '#6fdc8c', wh: '#2b2f3a', hall: '#2b2f3a' },
};
const matDesk = s => MAT.desk[s] || ['#4a5060', '#2e323d'];

// nb：となりに同じ家具があるか { l, r, u, d }。v：場所で決まる0〜3
function drawFurniture(ctx, ch, style, nb, v, gx) {
  const r = rng(hash(gx * 3 + v * 101 + ch.charCodeAt(0)));
  switch (ch) {
    case 'D': {
      // 机。天板・手前の板・脚。上に置く物は場所で変える
      const [top, front] = matDesk(style);
      const x0 = nb.l ? 0 : 2, x1 = nb.r ? TILE : TILE - 2;
      dropShadow(ctx, x0, 9, x1 - x0, 18, 0.32);
      rect(ctx, top, x0, 8, x1 - x0, 13);
      rect(ctx, shade(top, 0.14), x0, 8, x1 - x0, 1);
      rect(ctx, front, x0, 21, x1 - x0, 5);
      rect(ctx, shade(front, -0.25), x0, 25, x1 - x0, 1);
      if (!nb.l) { rect(ctx, shade(front, -0.3), x0, 26, 2, 4); rect(ctx, shade(top, 0.08), x0, 8, 1, 13); }
      if (!nb.r) rect(ctx, shade(front, -0.3), x1 - 2, 26, 2, 4);
      const item = v % 4;
      if (item === 0) {
        // モニター
        rect(ctx, '#0b0e13', 8, 1, 16, 11);
        rect(ctx, '#123049', 9, 2, 14, 8);
        rect(ctx, '#45b4df', 10, 3, 10, 1); rect(ctx, '#2a6b8a', 10, 5, 7, 1); rect(ctx, '#2a6b8a', 10, 7, 9, 1);
        rect(ctx, '#0b0e13', 15, 12, 2, 2);
        rect(ctx, '#1d2230', 10, 16, 12, 3);   // キーボード
        rect(ctx, '#2b3242', 11, 17, 10, 1);
      } else if (item === 1) {
        // ノートと紙
        rect(ctx, '#2a3040', 6, 10, 12, 8); rect(ctx, '#1b4a66', 7, 10, 10, 5);
        rect(ctx, '#e3e7ee', 21, 11, 7, 9); rect(ctx, '#d0d5dd', 22, 13, 5, 1); rect(ctx, '#d0d5dd', 22, 15, 4, 1);
      } else if (item === 2) {
        // モニターとマグカップ
        rect(ctx, '#0b0e13', 4, 1, 14, 11); rect(ctx, '#0f2a3f', 5, 2, 12, 8); rect(ctx, '#45b4df', 6, 4, 6, 1);
        rect(ctx, '#e8e4da', 23, 13, 4, 4); px(ctx, '#7a4a2a', 24, 13); px(ctx, '#7a4a2a', 25, 13);
      } else {
        // 書類の山と卓上の明かり
        rect(ctx, '#e3e7ee', 5, 11, 9, 7); rect(ctx, '#c9cfd8', 6, 10, 9, 7); rect(ctx, '#e8e4da', 7, 9, 9, 7);
        rect(ctx, '#2a2f3b', 22, 6, 2, 10); rect(ctx, '#f1a646', 19, 5, 7, 3);
      }
      break;
    }
    case 'G': {
      // 会議机：上下左右につながる大きな天板。上の端には椅子の背
      const [top] = style === 'f38' ? ['#3a2c24'] : style === 'ww' || style === 'gv' || style === 'bj' ? ['#4a3324'] : style === 'wh' ? ['#7a6248'] : ['#383d48'];
      const x0 = nb.l ? 0 : 3, x1 = nb.r ? TILE : TILE - 3, y0 = nb.u ? 0 : 7, y1 = nb.d ? TILE : TILE - 7;
      if (!nb.u) for (const cx of [8, 22]) { rect(ctx, '#1b1f29', cx - 4, 0, 9, 6); rect(ctx, '#2a3040', cx - 3, 1, 7, 3); }
      dropShadow(ctx, x0, y0, x1 - x0, y1 - y0 + (nb.d ? 0 : 3), 0.28);
      rect(ctx, top, x0, y0, x1 - x0, y1 - y0);
      grain(ctx, x0, y0, x1 - x0, y1 - y0, top, 0.05, 0.25, r);
      // 木目の流れ
      for (let y = y0 + 3; y < y1; y += 6) rect(ctx, shade(top, 0.06), x0, y, x1 - x0, 1);
      if (!nb.u) rect(ctx, shade(top, 0.25), x0, y0, x1 - x0, 1);
      if (!nb.l) rect(ctx, shade(top, 0.15), x0, y0, 1, y1 - y0);
      if (!nb.r) rect(ctx, shade(top, -0.3), x1 - 1, y0, 1, y1 - y0);
      if (!nb.d) { rect(ctx, shade(top, -0.35), x0, y1, x1 - x0, 4); rect(ctx, shade(top, -0.5), x0, y1 + 3, x1 - x0, 1); }
      // 机の上の物
      if (v === 0) { rect(ctx, '#e3e7ee', 9, 12, 8, 10); rect(ctx, '#c9cfd8', 10, 14, 6, 1); }
      if (v === 1) { rect(ctx, '#bfe3f2', 18, 10, 3, 5); rect(ctx, '#e8e4da', 6, 18, 3, 3); }
      if (v === 2) { rect(ctx, '#2a3040', 12, 14, 9, 6); rect(ctx, '#1b4a66', 13, 15, 7, 3); }
      break;
    }
    case 'S': {
      // サーバーの棚：前面のすき間と、ランプ（点滅はマップの側で足す）
      const x0 = nb.l ? 0 : 2, x1 = nb.r ? TILE : TILE - 2;
      dropShadow(ctx, x0, 3, x1 - x0, 27, 0.35);
      rect(ctx, '#0d1016', x0, 1, x1 - x0, 29);
      rect(ctx, '#232a35', x0, 1, x1 - x0, 3);
      rect(ctx, '#2e3644', x0, 1, x1 - x0, 1);
      for (let y = 6; y < 28; y += 4) {
        rect(ctx, '#181d26', x0 + 2, y, x1 - x0 - 4, 3);
        rect(ctx, '#222935', x0 + 2, y, x1 - x0 - 4, 1);
        for (let x = x0 + 4; x < x1 - 6; x += 3) if (r() < 0.5) px(ctx, '#2b3342', x, y + 1);
      }
      if (!nb.l) rect(ctx, '#1a2029', x0, 1, 2, 29);
      if (!nb.r) rect(ctx, '#05070a', x1 - 2, 1, 2, 29);
      break;
    }
    case '=': {
      // ソファ（横に続く）。背もたれ・座面・ひじかけ
      const c = MAT.sofa[style] || '#3a4766';
      const x0 = nb.l ? 0 : 2, x1 = nb.r ? TILE : TILE - 2;
      dropShadow(ctx, x0, 8, x1 - x0, 20, 0.3);
      rect(ctx, shade(c, -0.2), x0, 6, x1 - x0, 9);
      rect(ctx, shade(c, 0.08), x0, 6, x1 - x0, 2);
      rect(ctx, c, x0, 14, x1 - x0, 11);
      rect(ctx, shade(c, 0.15), x0, 14, x1 - x0, 1);
      rect(ctx, shade(c, -0.35), x0, 25, x1 - x0, 3);
      if (nb.l) rect(ctx, shade(c, -0.25), 0, 15, 1, 10);
      if (!nb.l) { rect(ctx, shade(c, -0.1), x0, 8, 4, 20); rect(ctx, shade(c, 0.2), x0, 8, 4, 1); }
      if (!nb.r) { rect(ctx, shade(c, -0.25), x1 - 4, 8, 4, 20); rect(ctx, shade(c, 0.1), x1 - 4, 8, 4, 1); }
      if (style === 'plaza' || style === 'lake') { rect(ctx, '#2a2c31', x0 + 3, 25, 2, 4); rect(ctx, '#2a2c31', x1 - 5, 25, 2, 4); }
      break;
    }
    case 'R': {
      // 受付カウンター
      const x0 = nb.l ? 0 : 1, x1 = nb.r ? TILE : TILE - 1;
      dropShadow(ctx, x0, 8, x1 - x0, 22, 0.3);
      rect(ctx, '#5a6170', x0, 6, x1 - x0, 6);
      rect(ctx, '#7a8396', x0, 6, x1 - x0, 1);
      rect(ctx, '#252b38', x0, 12, x1 - x0, 17);
      rect(ctx, '#f1a646', x0, 13, x1 - x0, 1);
      rect(ctx, '#1b202b', x0, 28, x1 - x0, 1);
      if (v === 0) { rect(ctx, '#0b0e13', 10, 1, 12, 7); rect(ctx, '#123049', 11, 2, 10, 4); }
      break;
    }
    case 'B': {
      // 実験台：白い天板と、下の戸棚。上の器具は場所で変える
      const x0 = nb.l ? 0 : 1, x1 = nb.r ? TILE : TILE - 1;
      dropShadow(ctx, x0, 9, x1 - x0, 20, 0.28);
      rect(ctx, '#d3d8e0', x0, 8, x1 - x0, 11);
      rect(ctx, '#eef1f5', x0, 8, x1 - x0, 1);
      rect(ctx, '#8e96a5', x0, 19, x1 - x0, 9);
      rect(ctx, '#6c7584', x0 + (nb.l ? 0 : 1), 23, x1 - x0 - 2, 1);
      for (let x = x0 + 6; x < x1; x += 10) rect(ctx, '#c7ccd6', x, 21, 3, 1);
      if (v === 0) { rect(ctx, '#3a4150', 6, 1, 6, 12); rect(ctx, '#596274', 7, 2, 4, 2); rect(ctx, '#2a3040', 5, 12, 8, 2); }    // 顕微鏡
      else if (v === 1) { for (const [x, c] of [[8, '#45b4df'], [14, '#6fdc8c'], [20, '#45b4df']]) { rect(ctx, '#e8eef4', x, 7, 4, 8); rect(ctx, c, x, 11, 4, 4); } }   // フラスコ
      else if (v === 2) { rect(ctx, '#596274', 6, 10, 18, 4); for (let x = 7; x < 23; x += 2) rect(ctx, x % 4 ? '#e7796c' : '#45b4df', x, 7, 1, 4); }   // 試験管立て
      else { rect(ctx, '#0b0e13', 9, 2, 14, 10); rect(ctx, '#123049', 10, 3, 12, 7); rect(ctx, '#6fdc8c', 11, 7, 1, 2); rect(ctx, '#6fdc8c', 13, 5, 1, 4); rect(ctx, '#6fdc8c', 15, 6, 1, 3); }   // 測定の画面
      break;
    }
    case 'T': {
      // 端末：横に広い画面。となりの端末と画面がつながる
      const x0 = nb.l ? 0 : 1, x1 = nb.r ? TILE : TILE - 1;
      dropShadow(ctx, x0, 14, x1 - x0, 15, 0.3);
      rect(ctx, '#05070a', x0, 0, x1 - x0, 15);
      rect(ctx, '#071a28', x0 + (nb.l ? 0 : 1), 1, x1 - x0 - (nb.l ? 0 : 1) - (nb.r ? 0 : 1), 12);
      for (let y = 3; y < 12; y += 2) { const w = 6 + Math.floor(r() * 18); rect(ctx, y === 3 && !nb.l ? '#7fd0ee' : '#2b7da6', nb.l ? 0 : 3, y, Math.min(w, x1 - 3), 1); }
      rect(ctx, '#25242e', x0, 14, x1 - x0, 13);
      rect(ctx, '#3a3946', x0, 14, x1 - x0, 2);
      rect(ctx, '#1b1a22', x0, 26, x1 - x0, 2);
      rect(ctx, '#151820', 6, 18, 20, 4); rect(ctx, '#232838', 7, 19, 18, 1);
      break;
    }
    case 'K': {
      // 給湯スペース：横に続くカウンターと、コーヒーメーカー
      const x0 = nb.l ? 0 : 1, x1 = nb.r ? TILE : TILE - 1;
      dropShadow(ctx, x0, 10, x1 - x0, 18, 0.3);
      rect(ctx, '#454c5c', x0, 9, x1 - x0, 6);
      rect(ctx, '#5c6577', x0, 9, x1 - x0, 1);
      rect(ctx, '#2a2f3b', x0, 15, x1 - x0, 13);
      for (let x = x0 + 4; x < x1; x += 12) rect(ctx, '#3a4150', x, 18, 1, 8);
      if (!nb.l) { rect(ctx, '#15181f', 6, 0, 12, 14); rect(ctx, '#2a2f3b', 7, 1, 10, 3); rect(ctx, '#f1a646', 8, 5, 2, 2); rect(ctx, '#0b0e13', 10, 9, 4, 4); }
      else { rect(ctx, '#e8e4da', 8, 5, 4, 5); rect(ctx, '#e8e4da', 15, 6, 4, 4); rect(ctx, '#596274', 22, 9, 6, 3); }
      break;
    }
    case 'L': {
      // 本棚（縦に続く）
      const y0 = nb.u ? 0 : 2, y1 = nb.d ? TILE : TILE - 2;
      dropShadow(ctx, 2, y0, 28, y1 - y0, 0.3);
      rect(ctx, '#3a2d24', 1, y0, 30, y1 - y0);
      if (!nb.u) rect(ctx, '#5a4636', 1, y0, 30, 2);
      const colors = ['#6b4f7a', '#2f5677', '#8a6a44', '#3f6b4f', '#7a3b3b', '#c9cfd8', '#a07a3a'];
      for (let y = y0 + 2; y < y1 - 3; y += 9) {
        rect(ctx, '#271e18', 2, y + 7, 28, 2);
        let x = 3;
        while (x < 28) {
          const w = 1 + Math.floor(r() * 2), h = 5 + Math.floor(r() * 2);
          if (r() < 0.88) { rect(ctx, colors[Math.floor(r() * colors.length)], x, y + 7 - h, w, h); px(ctx, 'rgba(255,255,255,0.15)', x, y + 7 - h); }
          x += w + (r() < 0.15 ? 2 : 0);
        }
      }
      rect(ctx, '#2a2019', 1, y0, 1, y1 - y0);
      rect(ctx, '#1d1612', 30, y0, 1, y1 - y0);
      break;
    }
    case 'Q': {
      // 段ボール箱
      const boxes = v % 2 ? [[3, 10, 14, 12], [17, 14, 12, 10], [8, 2, 12, 10]] : [[4, 8, 22, 16]];
      for (const [x, y, w, h] of boxes) {
        dropShadow(ctx, x, y, w, h, 0.28);
        rect(ctx, '#8a6a44', x, y + 3, w, h - 3);
        rect(ctx, '#a6845a', x, y, w, 4);
        rect(ctx, '#c8a06c', x + Math.floor(w / 2) - 1, y, 3, 4);
        rect(ctx, '#6e5536', x, y + h - 1, w, 1);
        if (w > 14) rect(ctx, '#e8e4da', x + 3, y + 7, 6, 3);
      }
      break;
    }
    case 'C': {
      // 椅子（上から）
      const c = MAT.chair[style] || '#2b2f3a';
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(18, 22, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      rect(ctx, shade(c, -0.2), 8, 5, 16, 6);
      rect(ctx, shade(c, 0.1), 8, 5, 16, 1);
      rect(ctx, c, 9, 11, 14, 11);
      rect(ctx, shade(c, 0.15), 9, 11, 14, 1);
      rect(ctx, shade(c, -0.3), 9, 21, 14, 1);
      rect(ctx, '#15181f', 15, 22, 2, 5);
      break;
    }
    case 'P': {
      // 観葉植物
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(18, 28, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
      const pot = style === 'lake' || style === 'plaza' ? '#5a5d63' : style === 'tnroof' ? '#4a515d' : '#e2ddd2';
      rect(ctx, pot, 11, 20, 10, 9); rect(ctx, shade(pot, 0.15), 11, 20, 10, 1); rect(ctx, shade(pot, -0.2), 19, 21, 2, 8);
      const leaves = style === 'tnroof' ? ['#5a6b5e', '#7a8c7e', '#9aa8a0'] : ['#2f5f42', '#3f7a52', '#5a9a6a'];
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, d = r() * 9;
        const x = 16 + Math.cos(a) * d, y = 12 + Math.sin(a) * d * 0.85;
        ctx.fillStyle = leaves[y < 10 || x < 13 ? 2 : i % 2];
        ctx.beginPath(); ctx.ellipse(x, y, 3, 1.6, a, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'F': {
      // ウォーターサーバー
      dropShadow(ctx, 10, 10, 12, 19, 0.3);
      rect(ctx, '#d8dde5', 10, 12, 12, 17); rect(ctx, '#f0f3f7', 10, 12, 12, 1); rect(ctx, '#aab2bf', 20, 13, 2, 16);
      rect(ctx, '#45b4df', 11, 1, 10, 12); rect(ctx, '#7fd0ee', 12, 3, 3, 7); rect(ctx, '#2a8ab5', 11, 11, 10, 1);
      rect(ctx, '#2a303d', 14, 17, 4, 3);
      break;
    }
    case 'M': {
      // コピー機
      dropShadow(ctx, 3, 9, 26, 19, 0.3);
      rect(ctx, '#596274', 3, 9, 26, 19); rect(ctx, '#7a8396', 3, 9, 26, 3);
      rect(ctx, '#e8e4da', 7, 4, 16, 6); rect(ctx, '#d0d5dd', 8, 6, 14, 1);
      rect(ctx, '#0b0e13', 21, 14, 6, 4); rect(ctx, '#6fdc8c', 22, 15, 2, 2);
      rect(ctx, '#3b4354', 6, 20, 20, 2);
      break;
    }
    case 'U': {
      // 傘立て
      rect(ctx, '#3b4354', 10, 15, 12, 14); rect(ctx, '#596274', 10, 15, 12, 2);
      for (const [x, c, h] of [[12, '#2f5677', 13], [15, '#7a3b3b', 15], [18, '#3f6b4f', 12]]) { rect(ctx, c, x, 16 - h, 2, h); rect(ctx, '#15181f', x - 1, 16 - h, 3, 2); }
      break;
    }
    case 'Y': {
      // 階段
      rect(ctx, '#15171b', 0, 0, 32, 32);
      for (let y = 2; y < 30; y += 5) { rect(ctx, '#2a2c31', 2, y, 28, 3); rect(ctx, '#3a3c42', 2, y, 28, 1); }
      rect(ctx, '#8c95a9', 1, 0, 1, 32);
      rect(ctx, '#8c95a9', 30, 0, 1, 32);
      break;
    }
    case '~': {
      // 湖の水。夜の湖に、街の灯りが細く揺れる
      rect(ctx, '#1d3a55', 0, 0, 32, 32);
      grain(ctx, 0, 0, 32, 32, '#1d3a55', 0.08, 0.25, r);
      for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 26), y = Math.floor(r() * 30); rect(ctx, '#2f5677', x, y, 4 + Math.floor(r() * 6), 1); }
      if (v === 0) { rect(ctx, '#f1a646', 12, 6, 1, 1); rect(ctx, '#c58a3a', 11, 9, 3, 1); rect(ctx, '#7a5a2a', 10, 12, 5, 1); }
      if (!nb.u) { rect(ctx, '#3a5e78', 0, 0, 32, 1); rect(ctx, '#6f9cc0', 0, 1, 32, 1); }
      break;
    }
    case 'O': {
      // 発表会場の壇
      rect(ctx, '#262a34', 0, 0, 32, 32);
      grain(ctx, 0, 0, 32, 32, '#262a34', 0.05, 0.2, r);
      if (!nb.u) rect(ctx, '#323744', 0, 0, 32, 2);
      if (!nb.d) { rect(ctx, '#15181e', 0, 24, 32, 8); rect(ctx, '#6fdc8c', 0, 24, 32, 1); rect(ctx, '#2a5a3a', 0, 25, 32, 1); }
      break;
    }
    case 'X': {
      if (style === 'annex' || style === 'tn' || style === 'tnroof' || style === 'ww') {
        // 階段
        rect(ctx, '#15171b', 0, 0, 32, 32);
        for (let y = 2; y < 30; y += 5) { rect(ctx, '#2a2c31', 2, y, 28, 3); rect(ctx, '#3a3c42', 2, y, 28, 1); }
        break;
      }
      // 出入口の扉（左右の扉が合わさる）
      rect(ctx, '#101820', 0, 0, 32, 32);
      const x0 = nb.l ? 0 : 3, x1 = nb.r ? 32 : 29;
      rect(ctx, '#1f3a52', x0, 3, x1 - x0, 27);
      rect(ctx, '#2f5677', x0, 3, x1 - x0, 1);
      ctx.fillStyle = 'rgba(140,190,230,0.18)';
      for (let i = 0; i < 6; i++) ctx.fillRect(x0 + 3 + i * 2, 6 + i * 3, 3, 1);
      if (!nb.l) rect(ctx, '#8c95a9', x1 - 4, 15, 2, 6);
      if (!nb.r) rect(ctx, '#8c95a9', x0 + 2, 15, 2, 6);
      if (!nb.l) { rect(ctx, '#0b2a18', x0 + 2, 0, 10, 3); rect(ctx, '#6fdc8c', x0 + 3, 1, 8, 1); }
      break;
    }
  }
}

/* ================= 床の上の飾り ================= */

// r：じゅうたん（となりがじゅうたんでない向きに、縁を描く）。nb は { l, r, u, d }
function drawDecal(ctx, ch, nb, v) {
  const r = rng(v * 41 + ch.charCodeAt(0));
  switch (ch) {
    case 'r': {
      const c = '#2d2a3d', border = '#4a3f60', inner = '#3a3550';
      rect(ctx, c, 0, 0, 32, 32);
      grain(ctx, 0, 0, 32, 32, c, 0.06, 0.3, r);
      if (!nb.u) { rect(ctx, border, 0, 1, 32, 2); rect(ctx, inner, 0, 5, 32, 1); }
      if (!nb.d) { rect(ctx, border, 0, 29, 32, 2); rect(ctx, inner, 0, 26, 32, 1); }
      if (!nb.l) { rect(ctx, border, 1, 0, 2, 32); rect(ctx, inner, 5, 0, 1, 32); }
      if (!nb.r) { rect(ctx, border, 29, 0, 2, 32); rect(ctx, inner, 26, 0, 1, 32); }
      if (!nb.u) rect(ctx, 'rgba(0,0,0,0)', 0, 0, 32, 1);
      break;
    }
    case 'p':
      ctx.save();
      ctx.translate(16, 16); ctx.rotate(0.3 + v * 0.4);
      rect(ctx, 'rgba(0,0,0,0.25)', -7, -5, 12, 9);
      rect(ctx, '#d7dce5', -8, -6, 12, 9);
      ctx.rotate(-0.7);
      rect(ctx, '#c7ccd6', -2, -2, 11, 8);
      rect(ctx, '#8c95a9', 0, 1, 7, 1);
      rect(ctx, '#8c95a9', 0, 3, 5, 1);
      ctx.restore();
      break;
    case 'w':
      ctx.fillStyle = 'rgba(69,180,223,0.16)';
      ctx.beginPath(); ctx.ellipse(16, 18, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(232,228,218,0.2)';
      ctx.fillRect(10, 15, 5, 1);
      ctx.fillRect(19, 20, 3, 1);
      break;
    case 'k':
      ctx.fillStyle = '#0b0e13';
      for (let x = 0; x < 32; x++) ctx.fillRect(x, 13 + Math.round(Math.sin(x / 4) * 2), 1, 2);
      ctx.fillStyle = '#1f3a52';
      for (let x = 0; x < 32; x++) ctx.fillRect(x, 19 + Math.round(Math.cos(x / 5) * 2), 1, 2);
      ctx.fillStyle = '#3a2a1a';
      for (let x = 0; x < 32; x++) if (x % 3) ctx.fillRect(x, 24 + Math.round(Math.sin(x / 6 + 1) * 1), 1, 1);
      break;
  }
}

/* ================= 影 ================= */

function drawShade(ctx, which) {
  if (which === 'n') {
    // 壁の手前の床に落ちる影（上から下へ薄くなる）
    for (let y = 0; y < 12; y++) { ctx.fillStyle = `rgba(0,0,0,${0.42 * (1 - y / 12)})`; ctx.fillRect(0, y, TILE, 1); }
  } else if (which === 'w') {
    // 左の壁が、右の床に落とす細い影
    for (let x = 0; x < 6; x++) { ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - x / 6)})`; ctx.fillRect(x, 0, 1, TILE); }
  }
}

/* ================= 人物 ================= */
// 16×24 の型を2倍で描く（1マスの幅で、高さは1マス半。頭が上のマスにのぞく）。
// h=髪 s=肌 e=目 m=口 t=上着 u=上着の影（腕） a=差し色（シャツ・ネクタイ・スカーフ） b=ズボン v=奥の脚 f=靴
// 輪郭と、左上からの光の陰影は、描くときに自動でつける。

const FRONT = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hhhhhhhh....',
  '....hhsssshh....',
  '....hssssssh....',
  '....sesssses....',
  '....ssssssss....',
  '.....ssmmss.....',
  '......ssss......',
  '.......ss.......',
  '....ttaaaatt....',
  '...tttaaaattt...',
  '...ttttaatttt...',
  '...tttuuuuttt...',
  '...tttttttttt...',
  '...stttttttts...',
  '....tttttttt....',
  '.....bbbbbb.....',
  '.....bb..bb.....',
  '.....bb..bb.....',
  '.....bb..bb.....',
  '.....ff..ff.....',
  '................',
];
const BACK = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hhhhhhhh....',
  '....hhhhhhhh....',
  '....hhhhhhhh....',
  '....shhhhhhs....',
  '....hhhhhhhh....',
  '.....hhhhhh.....',
  '......ssss......',
  '.......ss.......',
  '....tttttttt....',
  '...tttttttttt...',
  '...tttttttttt...',
  '...tttttttttt...',
  '...tttttttttt...',
  '...stttttttts...',
  '....tttttttt....',
  '.....bbbbbb.....',
  '.....bb..bb.....',
  '.....bb..bb.....',
  '.....bb..bb.....',
  '.....ff..ff.....',
  '................',
];
const SIDE = [
  '................',
  '......hhhhh.....',
  '.....hhhhhhh....',
  '.....hhhhhhh....',
  '.....sshhhhh....',
  '....ssshhhhh....',
  '....sesshhhh....',
  '....sssssshh....',
  '.....smssh......',
  '......ssss......',
  '.......ss.......',
  '......atttt.....',
  '......atttt.....',
  '......tuutt.....',
  '......tuutt.....',
  '......tuutt.....',
  '......tsutt.....',
  '......tttt......',
  '......bbbb......',
  '......bbbb......',
  '......bbbb......',
  '......bbbb......',
  '.....fffff......',
  '................',
];
// 歩く足（0=立つ、1=片足、2=立つ、3=もう片足）。18行目から下を差しかえる
const LEGS = {
  front: [
    null,
    ['.....bbbbbb.....', '.....bb..bb.....', '.....bb..bb.....', '.....bb..ff.....', '.....ff.........'],
    null,
    ['.....bbbbbb.....', '.....bb..bb.....', '.....bb..bb.....', '.....ff..bb.....', '.........ff.....'],
  ],
  side: [
    null,
    ['......bbbb......', '.....bbbvv......', '....bbb..vv.....', '....bb....vv....', '...fff.....ff...'],
    null,
    ['......bbbb......', '.....vvvbb......', '....vvv..bb.....', '....vv....bb....', '...ff.....fff...'],
  ],
};

export const LOOKS = {
  voss: { h: '#3b2a20', s: '#e2b896', e: '#1a1410', t: '#2b3140', a: '#f1a646', b: '#1f2430', f: '#0e0f12', style: 'short' },
  okafor: { h: '#16110d', s: '#7a4a2e', e: '#120c08', t: '#dfe3ea', a: '#45b4df', b: '#2b3140', f: '#0e0f12', style: 'puff' },
  gideon: { h: '#c9a25a', s: '#e8c3a6', e: '#1a1410', t: '#5a6170', a: '#8c95a9', b: '#2e4a6b', f: '#0e0f12', style: 'short' },
  ramirez: { h: '#221a15', s: '#b07a55', e: '#120c08', t: '#1f2d4a', a: '#f1a646', b: '#1a2234', f: '#0e0f12', style: 'short' },
  noah: { h: '#8a4b2a', s: '#f0c8aa', e: '#1a1410', t: '#3f6b4f', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  res1: { h: '#2a1d14', s: '#d9a77f', e: '#1a1410', t: '#6b4f7a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  res2: { h: '#5b5b5b', s: '#e8c3a6', e: '#1a1410', t: '#7a5a3a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  guard: { h: '#3a2a1a', s: '#c58c63', e: '#1a1410', t: '#2a3a5a', a: '#dfe3ea', b: '#1a2234', f: '#0e0f12', style: 'short' },
  sysadmin: { h: '#1f1a16', s: '#d6a985', e: '#1a1410', t: '#2f4f4f', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'long' },
  lowe: { h: '#c4c0b8', s: '#e8c3a6', e: '#1a1410', t: '#1f2430', a: '#8c95a9', b: '#1f2430', f: '#0e0f12', style: 'short' },
  kane: { h: '#cdbb94', s: '#ecc9ad', e: '#1a1410', t: '#1d2840', a: '#c9cfd8', b: '#1d2840', f: '#0e0f12', style: 'long' },
  mercer: { h: '#5a3b26', s: '#d9a77f', e: '#1a1410', t: '#3b3f46', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'short' },
  mdsafety: { h: '#1b1410', s: '#b07a55', e: '#120c08', t: '#dfe3ea', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'long' },
  chen: { h: '#0f0c0a', s: '#e0b894', e: '#120c08', t: '#3a3f4a', a: '#c23b36', b: '#2b2f38', f: '#0e0f12', style: 'bob' },
  liming: { h: '#5e5e5e', s: '#d9b08a', e: '#120c08', t: '#1d2330', a: '#b83a3a', b: '#1d2330', f: '#0e0f12', style: 'short' },
  zhoulan: { h: '#0f0c0a', s: '#e6c0a0', e: '#120c08', t: '#dfe3ea', a: '#45b4df', b: '#2b3140', f: '#0e0f12', style: 'long' },
  wanghao: { h: '#14100c', s: '#d9ad85', e: '#120c08', t: '#3f6b4f', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  aide: { h: '#14100c', s: '#dcb08a', e: '#120c08', t: '#22293a', a: '#dfe3ea', b: '#22293a', f: '#0e0f12', style: 'short' },
  cnres1: { h: '#1a1410', s: '#e3bb98', e: '#120c08', t: '#5a6170', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  cnres2: { h: '#1a1410', s: '#d6a985', e: '#120c08', t: '#6b4f3a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  daughter: { h: '#16100c', s: '#ecc6a6', e: '#120c08', t: '#b23a3a', a: '#f2efe8', b: '#2b3140', f: '#0e0f12', style: 'long' },   // 陳の娘（第30章。母と同じ赤を一点）
  price: { h: '#d8d4cc', s: '#ecc9ad', e: '#1a1410', t: '#6b3a4a', a: '#dfe3ea', b: '#2b2f38', f: '#0e0f12', style: 'long' },
  cos: { h: '#6b5a48', s: '#e8c3a6', e: '#1a1410', t: '#2b3140', a: '#c9cfd8', b: '#2b3140', f: '#0e0f12', style: 'short' },
  mercado: { h: '#8a8a8a', s: '#c58c63', e: '#1a1410', t: '#2a3a2a', a: '#c9b458', b: '#2a3a2a', f: '#0e0f12', style: 'short' },
  whitfield: { h: '#6b4a2a', s: '#e8c3a6', e: '#1a1410', t: '#3a4a6b', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  analyst: { h: '#14100c', s: '#c99a74', e: '#120c08', t: '#5a6170', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  nkosi: { h: '#120c08', s: '#6e4228', e: '#120c08', t: '#4a5060', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  acct: { h: '#7a4a2a', s: '#ecc9ad', e: '#1a1410', t: '#4a6b7a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },      // ハルシオンの経理担当
  gongan: { h: '#14100c', s: '#d9ad85', e: '#120c08', t: '#3a4a3a', a: '#c9b458', b: '#2a3328', f: '#0e0f12', style: 'short' },  // 公安の担当者
  cnrep: { h: '#3a2a20', s: '#e3bb98', e: '#120c08', t: '#6b4f3a', a: '#dfe3ea', b: '#2b2f38', f: '#0e0f12', style: 'long' },    // 他社から来た研究者の代表
  lobbyist: { h: '#9a9a9a', s: '#e8c3a6', e: '#1a1410', t: '#4a3a2a', a: '#c9cfd8', b: '#2b2f38', f: '#0e0f12', style: 'short' }, // 業界団体の代表
  officer: { h: '#2a1d14', s: '#c58c63', e: '#1a1410', t: '#2a3a5a', a: '#c9b458', b: '#1a2234', f: '#0e0f12', style: 'short' },  // 国防総省の担当者
  commerce: { h: '#4a3a2a', s: '#ecc9ad', e: '#1a1410', t: '#5a4a6b', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },  // 商務省の担当者
  secdef: { h: '#b8b8b8', s: '#e2b896', e: '#1a1410', t: '#232b38', a: '#c9b458', b: '#232b38', f: '#0e0f12', style: 'short' },   // 国防長官
  president: { h: '#d0ccc4', s: '#ecc9ad', e: '#1a1410', t: '#1d2433', a: '#b83a3a', b: '#1d2433', f: '#0e0f12', style: 'short' }, // 大統領
  elder: { h: '#e0e0e0', s: '#d9b08a', e: '#120c08', t: '#3a3a3a', a: '#dfe3ea', b: '#3a3a3a', f: '#0e0f12', style: 'bald' },      // 引退した党の長老
  protester: { h: '#4a2a1a', s: '#c58c63', e: '#1a1410', t: '#7a3b3b', a: '#e8e4da', b: '#2b3140', f: '#0e0f12', style: 'long' }, // 抗議の人々
  diplomat: { h: '#3a2a20', s: '#e8c3a6', e: '#1a1410', t: '#2a3a4a', a: '#c9cfd8', b: '#2a3a4a', f: '#0e0f12', style: 'short' },  // 国務省の交渉官
  cndiplomat: { h: '#14100c', s: '#dcb08a', e: '#120c08', t: '#2b2f38', a: '#b83a3a', b: '#2b2f38', f: '#0e0f12', style: 'short' }, // 中国代表団の随員
};

const at = (rows, y, x) => (rows[y] && rows[y][x]) || '.';
function setAt(rows, y, x, c, force) {
  const r = [...rows[y]];
  if (force || r[x] === '.') r[x] = c;
  rows[y] = r.join('');
}
function fill(rows, y, x0, x1, c, force) { for (let x = x0; x <= x1; x++) setAt(rows, y, x, c, force); }

// 髪型で、型を少し描きかえる
function styled(base, dir, style) {
  const rows = [...base];
  if (style === 'long') {
    if (dir === 'down') for (let y = 4; y <= 11; y++) { setAt(rows, y, 3, 'h'); setAt(rows, y, 12, 'h'); if (y >= 6 && y <= 9) { setAt(rows, y, 4, 'h', true); setAt(rows, y, 11, 'h', true); } }
    if (dir === 'up') for (let y = 9; y <= 13; y++) fill(rows, y, 4, 11, 'h', true);
    if (dir === 'left') for (let y = 7; y <= 12; y++) { setAt(rows, y, 10, 'h', true); setAt(rows, y, 11, 'h'); setAt(rows, y, 12, 'h'); }
  }
  if (style === 'bob') {
    if (dir === 'down') { fill(rows, 4, 4, 11, 'h', true); for (let y = 5; y <= 8; y++) { setAt(rows, y, 3, 'h'); setAt(rows, y, 12, 'h'); setAt(rows, y, 4, 'h', true); setAt(rows, y, 11, 'h', true); } }
    if (dir === 'up') for (let y = 9; y <= 10; y++) fill(rows, y, 4, 11, 'h', true);
    if (dir === 'left') for (let y = 7; y <= 9; y++) { setAt(rows, y, 9, 'h', true); setAt(rows, y, 10, 'h', true); setAt(rows, y, 11, 'h'); }
  }
  if (style === 'puff') {
    fill(rows, 0, 5, 10, 'h');
    if (dir === 'left') { fill(rows, 1, 4, 12, 'h'); fill(rows, 2, 4, 13, 'h'); fill(rows, 3, 4, 13, 'h'); setAt(rows, 4, 12, 'h'); }
    else { fill(rows, 1, 3, 12, 'h'); fill(rows, 2, 3, 12, 'h'); fill(rows, 3, 3, 12, 'h'); setAt(rows, 4, 3, 'h'); setAt(rows, 4, 12, 'h'); }
  }
  if (style === 'bald') {
    // 頭頂が薄い（上から見ると、肌がのぞく）
    if (dir !== 'left') { fill(rows, 1, 5, 10, 's', true); fill(rows, 2, 6, 9, 's', true); }
    else { fill(rows, 1, 6, 9, 's', true); fill(rows, 2, 6, 8, 's', true); }
  }
  return rows;
}

const OUTLINE = '#06080d';
function drawPerson(ctx, rows, pal, mirror) {
  const W = 16, H = 24;
  const col = {
    ...pal,
    u: shade(pal.t, -0.28), v: shade(pal.b, -0.32), m: shade(pal.s, -0.3),
  };
  ctx.save();
  if (mirror) { ctx.translate(W * 2, 0); ctx.scale(-1, 1); }
  // 足元の影
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(16, 45, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  // 輪郭
  ctx.fillStyle = OUTLINE;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(rows, y, x) !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(rows, y + dy, x + dx) !== '.')) ctx.fillRect(x * 2, y * 2, 2, 2);
  }
  // 中身。左上から光が当たる：右の縁は暗く、左の縁と髪の上は明るく
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = at(rows, y, x);
    if (c === '.') continue;
    let color = col[c];
    if ('hstb'.includes(c)) {
      if (at(rows, y, x + 1) === '.') color = shade(color, -0.22);
      else if (at(rows, y, x - 1) === '.') color = shade(color, 0.1);
    }
    if (c === 'h' && y <= 2 && x >= 5 && x <= 7) color = shade(col.h, 0.28);
    ctx.fillStyle = color;
    ctx.fillRect(x * 2, y * 2, 2, 2);
  }
  ctx.restore();
}

const CH_W = 32, CH_H = 48;
export const CHAR_SIZE = { w: CH_W, h: CH_H };

export function makeCharacter(scene, look) {
  const pal = LOOKS[look];
  const sets = { down: [FRONT, 'front'], up: [BACK, 'front'], left: [SIDE, 'side'] };
  for (const [dir, [base, legKind]] of Object.entries(sets)) {
    for (let i = 0; i < 4; i++) {
      const legs = LEGS[legKind][i];
      const frame = legs ? [...base.slice(0, 18), ...legs, base[23]] : base;
      const rows = styled(frame, dir, pal.style);
      canvasTex(scene, `${look}_${dir}_${i}`, CH_W, CH_H, ctx => drawPerson(ctx, rows, pal, false));
      if (dir === 'left') canvasTex(scene, `${look}_right_${i}`, CH_W, CH_H, ctx => drawPerson(ctx, rows, pal, true));
    }
  }
}

/* ================= 必要になったときに作る ================= */

export const floorTex = (scene, style, v) => canvasTex(scene, `floor_${style}_${v}`, TILE, TILE, ctx => drawFloor(ctx, style, v));
export const wallTopTex = (scene, kind, bits) => canvasTex(scene, `walltop_${kind}_${bits}`, TILE, TILE, ctx => drawWallTop(ctx, kind, bits));
export const sideMountTex = (scene, kind, bits, ch) => canvasTex(scene, `side_${kind}_${bits}_${ch}`, TILE, TILE, ctx => drawSideMount(ctx, kind, bits, { H: '#e3e7ee', V: '#123049', N: '#e8e4da', I: '#1b3344', J: '#4a4f58', A: '#3b4354', W: '#16243d', E: '#4a5263' }[ch] || '#8c95a9'));
// 手前の面が見える壁と、そこに掛かる物。x はマスの列（窓の夜景や、ホワイトボードの中身が、列で変わる）
export function wallFrontTex(scene, kind, ch, x, nl, nr, day, logo) {
  const gx = x * TILE;
  const key = `wf_${kind}_${ch}_${x}_${nl ? 1 : 0}${nr ? 1 : 0}${day ? 'd' : ''}${logo ? 'l' : ''}`;
  return canvasTex(scene, key, TILE, TILE, ctx => {
    switch (ch) {
      case 'W': return drawWindow(ctx, kind, gx, nl, nr, day);
      case 'E': return drawElevator(ctx, kind, gx, nl, nr);
      case 'H': return drawBoard(ctx, kind, gx, nl, nr);
      case 'V': return drawTv(ctx, kind, gx, nl, nr);
      case 'I': return drawMonitors(ctx, kind, gx);
      case 'N': return drawPoster(ctx, kind, gx, logo);
      case 'J': return drawFusebox(ctx, kind, gx);
      case 'A': return drawAssistant(ctx, kind, gx);
      default: return drawWallFront(ctx, kind, gx);
    }
  });
}
export function furnTex(scene, style, ch, nb, v, x) {
  const bits = (nb.l ? 1 : 0) | (nb.r ? 2 : 0) | (nb.u ? 4 : 0) | (nb.d ? 8 : 0);
  return canvasTex(scene, `furn_${style}_${ch.charCodeAt(0)}_${bits}_${v}`, TILE, TILE, ctx => drawFurniture(ctx, ch, style, nb, v, x));
}
export function decalTex(scene, ch, nb, v) {
  const bits = (nb.l ? 1 : 0) | (nb.r ? 2 : 0) | (nb.u ? 4 : 0) | (nb.d ? 8 : 0);
  return canvasTex(scene, `decal_${ch}_${bits}_${v}`, TILE, TILE, ctx => drawDecal(ctx, ch, nb, v));
}
export const shadeTex = (scene, which) => canvasTex(scene, `shade_${which}`, TILE, TILE, ctx => drawShade(ctx, which));

// 最初にまとめて作るもの：雨、雪、明かりの丸い光、窓からこぼれる光、監視カメラ、人物
export function makeTextures(scene) {
  canvasTex(scene, 'raindrop', 2, 8, ctx => { rect(ctx, 'rgba(200,225,255,0.9)', 0, 0, 1, 8); rect(ctx, 'rgba(200,225,255,0.5)', 1, 2, 1, 6); });
  canvasTex(scene, 'snowflake', 2, 2, ctx => rect(ctx, 'rgba(240,245,255,0.95)', 0, 0, 2, 2));
  canvasTex(scene, 'light', 128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  // 窓から床へこぼれる光（上が明るく、下へ消える）
  canvasTex(scene, 'winglow', 32, 64, ctx => {
    for (let y = 0; y < 64; y++) { ctx.fillStyle = `rgba(255,255,255,${0.9 * Math.pow(1 - y / 64, 2)})`; ctx.fillRect(0, y, 32, 1); }
  });
  canvasTex(scene, 'cam', 14, 10, ctx => {
    rect(ctx, '#1a1f29', 0, 0, 12, 10);
    rect(ctx, '#0b0e13', 10, 3, 4, 4);
    rect(ctx, '#e7796c', 2, 2, 2, 2);
  });
  for (const look of Object.keys(LOOKS)) makeCharacter(scene, look);
}

// 会話の窓に出す、胸から上の顔（マップの人物と同じドット絵を、1画素1マスで切り出す。CSS で整数倍に拡大して見せる）
const busts = {};
export function bustUrl(look) {
  if (look in busts) return busts[look];
  const pal = LOOKS[look];
  if (!pal) return (busts[look] = null);
  const big = document.createElement('canvas');
  big.width = CH_W; big.height = CH_H;
  drawPerson(big.getContext('2d'), styled(FRONT, 'down', pal.style), pal, false);
  const c = document.createElement('canvas');
  c.width = 12; c.height = 15;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(big, 4, 0, 24, 30, 0, 0, 12, 15);
  return (busts[look] = c.toDataURL());
}
